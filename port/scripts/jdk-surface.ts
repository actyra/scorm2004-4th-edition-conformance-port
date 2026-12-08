/**
 * The non-ADL surface of ADL's code: every JDK, plugin and third-party library member each ledger unit
 * refers to, read from the constant pools of the original classes (scripts/lib/classfile.ts memberRefs).
 *
 *   npm run jdk-surface              writes ledger/jdk-surface.json (deterministic)
 *   npm run jdk-surface -- --check   exit 1 if ledger/jdk-surface.json is not what the jars give
 *   npm run jdk-surface -- --report  which untranslated classes can be handed out, and the shim worklist
 *   npm run jdk-surface -- --near [n]  untranslated classes blocked only by unported JDK members, fewest first
 *
 * ledger/jdk-shims.json (written by hand) lists the references the port covers, each with how it is
 * ported and what shows it is right. test/jdk-surface.test.ts requires every reference of a translated
 * unit to be listed there. A class is ready to hand out when all its references are listed and every
 * ADL class it refers to is translated.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { readZipSync } from "./lib/zip.ts";
import { memberRefKey, parseClass } from "./lib/classfile.ts";
import { SUITE } from "../ledger/generate.ts";
import { loadLedger, measure } from "../ledger/check.ts";

export const SURFACE_PATH = fileURLToPath(new URL("../ledger/jdk-surface.json", import.meta.url));
export const SHIMS_PATH = fileURLToPath(new URL("../ledger/jdk-shims.json", import.meta.url));

export type Category = "jdk" | "plugin" | "library";

export interface Surface {
  format: 1;
  source: string;
  /** unit id -> sorted member keys ("java/lang/String.indexOf:(I)I") of non-ADL owners */
  units: Record<string, string[]>;
  /** member key -> where it comes from and how many units use it */
  refs: Record<string, { category: Category; units: number }>;
}

/** JDK: in Java SE (rt.jar). Plugin: the browser's Java plug-in (netscape.javascript). Library: bundled jars. */
export function category(owner: string): Category {
  const o = owner.replace(/^\[+L?/, "");
  if (/^(java|javax|sun|org\/w3c|org\/xml|org\/ietf|org\/omg)\//.test(o) || /^\[*[BCDFIJSZ]$/.test(owner)) return "jdk";
  if (o.startsWith("netscape/")) return "plugin";
  return "library";
}

export function buildSurface(): Surface {
  const ledger = loadLedger();
  const units: Record<string, string[]> = {};
  const counts = new Map<string, number>();
  const byJar = new Map<string, string[]>();
  for (const u of ledger.units) {
    // ADL's units only: a library slice's JDK references come from its reached methods (joda-slice.json).
    if (u.kind !== "java-class" || u.library !== undefined) continue;
    const jar = u.locations[0];
    if (!byJar.has(jar)) byJar.set(jar, []);
    byJar.get(jar)!.push(u.id);
  }
  for (const [jar, ids] of [...byJar].sort(([a], [b]) => (a < b ? -1 : 1))) {
    const want = new Set(ids.map((id) => id.slice("java:".length).replace(/\./g, "/") + ".class"));
    const entries = new Map(readZipSync(readFileSync(join(SUITE, "lib", jar)), (name) => want.has(name)).map((e) => [e.name, e.data]));
    for (const id of ids) {
      const path = id.slice("java:".length).replace(/\./g, "/") + ".class";
      const bytes = entries.get(path);
      if (bytes === undefined) throw new Error(`${jar}: no ${path}`);
      const keys = [...new Set(parseClass(bytes).memberRefs.filter((r) => !r.owner.startsWith("org/adl/")).map(memberRefKey))].sort();
      units[id] = keys;
      for (const k of keys) counts.set(k, (counts.get(k) ?? 0) + 1);
    }
  }
  const refs: Surface["refs"] = {};
  for (const k of [...counts.keys()].sort()) refs[k] = { category: category(k.slice(0, k.indexOf("."))), units: counts.get(k)! };
  const sortedUnits: Record<string, string[]> = {};
  for (const id of Object.keys(units).sort()) sortedUnits[id] = units[id];
  return { format: 1, source: "constant pools of the ledger's java-class units (legacy/ jars)", units: sortedUnits, refs };
}

export function serializeSurface(s: Surface): string {
  return JSON.stringify(s, null, 1) + "\n";
}

export function loadShims(): Record<string, string> {
  return JSON.parse(readFileSync(SHIMS_PATH, "utf8")) as Record<string, string>;
}

function report(s: Surface): void {
  const ledger = loadLedger();
  const started = new Set(measure(ledger).unitsStarted.keys());
  const shims = loadShims();
  const unitById = new Map(ledger.units.map((u) => [u.id, u]));
  const need = new Map<string, number>();
  const ready: string[] = [];
  const blocked: string[] = [];
  for (const [id, keys] of Object.entries(s.units)) {
    if (started.has(id)) continue;
    if (!unitById.has(id)) continue;
    const u = unitById.get(id)!;
    const missing = keys.filter((k) => !(k in shims));
    const deps = (u.references ?? []).filter((r) => r.startsWith("org.adl.") && !started.has(`java:${r}`) && unitById.has(`java:${r}`));
    for (const k of missing) need.set(k, (need.get(k) ?? 0) + 1);
    const line = `${id.slice(5)}  [${u.tests.join(",")}]  members=${u.members.length}  unported JDK refs=${missing.length}  untranslated ADL deps=${deps.length}`;
    (missing.length === 0 && deps.length === 0 ? ready : blocked).push(line);
  }
  console.log(`translated units: ${started.size}`);
  console.log(`\nready to hand out (${ready.length}):`);
  for (const l of ready) console.log("  " + l);
  console.log(`\nblocked (${blocked.length}); first 40 by name:`);
  for (const l of blocked.slice(0, 40)) console.log("  " + l);
  console.log(`\nshim worklist: unported references by number of untranslated units needing them (top 60 of ${need.size}):`);
  for (const [k, n] of [...need].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 60)) {
    console.log(`  ${String(n).padStart(3)}  ${s.refs[k].category.padEnd(7)}  ${k}`);
  }
}

/**
 * --near [n]: which shims would free whole units. The untranslated units with no untranslated ADL
 * dependency, fewest unported JDK references first (the first n, default 25), each with those references;
 * then the units with one untranslated ADL dependency and at most two references. The same inputs as
 * --report (ledger/jdk-surface.json, ledger/jdk-shims.json and the ledger).
 */
function near(s: Surface, limit: number): void {
  const ledger = loadLedger();
  const started = new Set(measure(ledger).unitsStarted.keys());
  const shims = loadShims();
  const unitById = new Map(ledger.units.map((u) => [u.id, u]));
  const rows: { id: string; members: number; missing: string[]; deps: string[] }[] = [];
  for (const [id, keys] of Object.entries(s.units)) {
    if (started.has(id) || !unitById.has(id)) continue;
    const u = unitById.get(id)!;
    const missing = keys.filter((k) => !(k in shims));
    const deps = (u.references ?? []).filter((r) => r.startsWith("org.adl.") && !started.has(`java:${r}`) && unitById.has(`java:${r}`));
    rows.push({ id: id.slice(5), members: u.members.length, missing, deps });
  }
  const free = rows.filter((r) => r.deps.length === 0).sort((a, b) => a.missing.length - b.missing.length || (a.id < b.id ? -1 : 1));
  console.log(`untranslated units with no untranslated ADL dependency: ${free.length}; by unported JDK references (first ${limit}):`);
  for (const r of free.slice(0, limit)) console.log(`${r.missing.length}  ${r.id} (${r.members} members)${r.missing.map((m) => "\n     " + m).join("")}`);
  const oneDep = rows.filter((r) => r.deps.length === 1 && r.missing.length <= 2).sort((a, b) => (a.id < b.id ? -1 : 1));
  console.log(`\nunits with one untranslated ADL dependency and at most 2 unported references: ${oneDep.length}`);
  for (const r of oneDep) console.log(`  ${r.id} (${r.members} members) needs ${r.deps[0]}${r.missing.length > 0 ? "; " + r.missing.join(", ") : ""}`);
}

if (process.argv[1]?.endsWith("jdk-surface.ts")) {
  const s = buildSurface();
  const text = serializeSurface(s);
  if (process.argv.includes("--check")) {
    const cur = readFileSync(SURFACE_PATH, "utf8");
    if (cur !== text) {
      console.error("ledger/jdk-surface.json is stale: run npm run jdk-surface");
      process.exit(1);
    }
    console.log(`ledger/jdk-surface.json is current (${Object.keys(s.refs).length} references)`);
  } else if (process.argv.includes("--report")) {
    report(s);
  } else if (process.argv.includes("--near")) {
    const n = Number(process.argv[process.argv.indexOf("--near") + 1]);
    near(s, Number.isInteger(n) && n > 0 ? n : 25);
  } else {
    writeFileSync(SURFACE_PATH, text);
    const cats = Object.values(s.refs).reduce<Record<string, number>>((a, r) => ((a[r.category] = (a[r.category] ?? 0) + 1), a), {});
    console.log(`wrote ledger/jdk-surface.json: ${Object.keys(s.units).length} units, ${Object.keys(s.refs).length} references`, cats);
  }
}
