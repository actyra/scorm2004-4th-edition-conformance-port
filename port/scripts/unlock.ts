/**
 * What a shim would unlock: the untranslated ADL units that become translatable, transitively, if the JDK
 * and library references under some prefixes were ported. Counts in ledger/jdk-surface.json's "ready" sense
 * only see units whose every ADL dependency is already translated; this follows the chain: a group of
 * units that need each other (a strongly connected component of their ADL references) is translatable when
 * every ADL unit it references outside itself is translated or translatable, and every JDK reference it
 * makes is shimmed (ledger/jdk-shims.json) or under an assumed prefix.
 *
 * Run from port/:
 *   node --experimental-strip-types --no-warnings scripts/unlock.ts --assume org/w3c/dom,org/xml/sax --assume java/io/ObjectOutputStream
 * Each --assume is one scenario (a comma-separated list of prefixes, matched with startsWith against
 * "java/io/File.delete:()Z"-style references); the baseline (nothing assumed) and the union of all the
 * scenarios are reported too. For each scenario: the units and members it makes translatable, and the
 * references most often left blocking the units whose ADL dependencies would all be met (the next shims
 * to weigh). --list prints the unlocked units.
 */
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { loadLedger, measure } from "../ledger/check.ts";
import { loadShims, SURFACE_PATH } from "./jdk-surface.ts";

interface Group {
  units: string[];
  members: number;
  /** Untranslated ADL units this group references outside itself. */
  outside: string[];
  /** JDK and library references not in jdk-shims.json. */
  missing: string[];
}

/** The untranslated java-class units, grouped into strongly connected components, dependencies first. */
export function loadGroups(): Group[] {
  const ledger = loadLedger();
  const started = new Set(measure(ledger).unitsStarted.keys());
  const shims = loadShims();
  const surface = JSON.parse(readFileSync(SURFACE_PATH, "utf8")) as { units: Record<string, string[]> };
  // ADL's units only: a library slice's classes (Joda's, Xerces's) are translated by their own plans.
  const units = new Map(ledger.units.filter((u) => u.kind === "java-class" && u.library === undefined && !started.has(u.id)).map((u) => [u.id, u]));
  const edges = new Map<string, string[]>();
  for (const [id, u] of units) {
    edges.set(id, [...new Set((u.references ?? []).map((r: string) => `java:${r}`).filter((r: string) => units.has(r) && r !== id))]);
  }
  // Tarjan's algorithm, iterative (the reference graph is deep enough to matter for recursion): it emits a
  // component only after every component reachable from it, so the list comes out dependencies first.
  let index = 0;
  const idx = new Map<string, number>();
  const low = new Map<string, number>();
  const onStack = new Set<string>();
  const stack: string[] = [];
  const comps: string[][] = [];
  for (const root of units.keys()) {
    if (idx.has(root)) continue;
    const work: [string, number][] = [[root, 0]];
    idx.set(root, index);
    low.set(root, index);
    index++;
    stack.push(root);
    onStack.add(root);
    while (work.length > 0) {
      const top = work[work.length - 1];
      const [v, i] = top;
      const out = edges.get(v)!;
      if (i < out.length) {
        top[1] = i + 1;
        const w = out[i];
        if (!idx.has(w)) {
          idx.set(w, index);
          low.set(w, index);
          index++;
          stack.push(w);
          onStack.add(w);
          work.push([w, 0]);
        } else if (onStack.has(w)) {
          low.set(v, Math.min(low.get(v)!, idx.get(w)!));
        }
        continue;
      }
      work.pop();
      if (work.length > 0) {
        const parent = work[work.length - 1][0];
        low.set(parent, Math.min(low.get(parent)!, low.get(v)!));
      }
      if (low.get(v) === idx.get(v)) {
        const c: string[] = [];
        let w: string;
        do {
          w = stack.pop()!;
          onStack.delete(w);
          c.push(w);
        } while (w !== v);
        comps.push(c);
      }
    }
  }
  // The single pass in unlock() relies on this order: check it rather than trust the traversal.
  const seen = new Set<string>();
  for (const c of comps) {
    for (const v of c) {
      for (const w of edges.get(v)!) {
        if (!seen.has(w) && !c.includes(w)) throw new Error(`unlock: ${v} references ${w}, which comes in a later group`);
      }
    }
    for (const v of c) seen.add(v);
  }
  return comps.map((c) => {
    const inside = new Set(c);
    return {
      units: c.sort(),
      members: c.reduce((n, v) => n + units.get(v)!.members.length, 0),
      outside: [...new Set(c.flatMap((v) => edges.get(v)!.filter((w) => !inside.has(w))))].sort(),
      missing: [...new Set(c.flatMap((v) => (surface.units[v] ?? []).filter((k) => !(k in shims))))].sort(),
    };
  });
}

export interface Unlock {
  units: string[];
  members: number;
  /** References left blocking groups whose ADL dependencies would all be met, with how many groups each blocks. */
  blockers: [string, number][];
}

/** The units translatable if every reference under the prefixes were ported (groups dependencies first). */
export function unlock(groups: readonly Group[], prefixes: readonly string[]): Unlock {
  const ok = new Set<string>();
  const units: string[] = [];
  let members = 0;
  const blockers = new Map<string, number>();
  for (const g of groups) {
    if (!g.outside.every((w) => ok.has(w))) continue;
    const left = g.missing.filter((k) => !prefixes.some((p) => k.startsWith(p)));
    if (left.length > 0) {
      for (const k of left) blockers.set(k, (blockers.get(k) ?? 0) + 1);
      continue;
    }
    for (const v of g.units) ok.add(v);
    units.push(...g.units);
    members += g.members;
  }
  return { units, members, blockers: [...blockers].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)) };
}

function main(argv: string[]): void {
  const scenarios: string[][] = [];
  let list = false;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--assume" && i + 1 < argv.length) scenarios.push(argv[++i].split(",").filter((p) => p !== ""));
    else if (argv[i] === "--list") list = true;
    else throw new Error(`unlock: unknown argument ${argv[i]} (--assume <prefix,...> ..., --list)`);
  }
  const groups = loadGroups();
  const total = groups.reduce((n, g) => n + g.units.length, 0);
  const base = unlock(groups, []);
  const rows: [string, string[]][] = [["baseline (nothing assumed)", []], ...scenarios.map((s): [string, string[]] => [s.join(","), s])];
  if (scenarios.length > 1) rows.push(["union of the above", scenarios.flat()]);
  console.log(`untranslated java-class units: ${total} in ${groups.length} groups`);
  for (const [name, prefixes] of rows) {
    const r = unlock(groups, prefixes);
    const gained = r.units.length - base.units.length;
    console.log(`\n${name}: ${r.units.length} units, ${r.members} members translatable (${gained >= 0 ? "+" : ""}${gained} units over the baseline)`);
    if (list) for (const u of r.units.filter((v) => !base.units.includes(v))) console.log("  " + u.slice(5));
    console.log("  most blocking references left:");
    for (const [k, n] of r.blockers.slice(0, 12)) console.log(`    ${n}  ${k}`);
  }
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv.slice(2));
