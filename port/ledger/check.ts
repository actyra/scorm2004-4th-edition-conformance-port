/**
 * Ledger coverage: matches the @port tags in the port's sources against ledger.json.
 *
 * Tags (in comments, one per line, anywhere in a source file under port/src/):
 *   @port <unit-id>                         this file translates the unit (Java class, JS file, XSL file)
 *   @port <unit-id>#<member-key>            this member is translated here
 *   @port-host <unit-id>#<member-key> -> <host member>
 *                                           the member's browser/applet/JVM plumbing is replaced by the named
 *                                           member of a host interface in port/src/host/
 *   @port-inlined <unit-id>#<member-key> -> <where>
 *                                           compiler artefact or code merged into another translated member
 *   @port-resource <unit-id> -> <path>      a jar resource carried as data at <path> (relative to port/)
 *
 * Rules (violations are errors):
 *   R1 every tag names a unit / member that exists in the ledger
 *   R2 no member (and no resource) is accounted for twice
 *   R3 @port-host / @port-inlined / @port-resource name a target after "->"; resource targets exist
 *   R4 a unit with a unit-level @port tag has every member accounted for (no half-translated units)
 *   R5 every unit of a test listed in ledger/completed.json is fully accounted for
 */
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import type { Ledger, LedgerUnit, TestId } from "./generate.ts";

export const PORT_ROOT = fileURLToPath(new URL("../", import.meta.url));
const SRC = join(PORT_ROOT, "src");

export type Status = "translated" | "host" | "inlined" | "resource";

export interface Mark {
  status: Status;
  file: string;
  line: number;
  target?: string;
}

export interface Coverage {
  errors: string[];
  /** "<unit-id>#<member-key>" (or "<unit-id>#content" for resources) -> mark */
  marks: Map<string, Mark>;
  /** units with a unit-level @port tag, -> file */
  unitsStarted: Map<string, string>;
}

function walk(dir: string): string[] {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else if (/\.(ts|js|xsl|json)$/.test(name)) out.push(p);
  }
  return out.sort();
}

/** A library slice member key as a ledger member: a key without a parameter list is a field. */
function libraryMember(key: string): { key: string; kind: "field" | "constructor" | "static-init" | "method" } {
  return { key, kind: !key.includes("(") ? "field" : key.startsWith("<init>(") ? "constructor" : key.startsWith("<clinit>(") ? "static-init" : "method" };
}

const TAG = /@(port|port-host|port-inlined|port-resource)\s+(\S+)(?:\s+->\s+(.+?))?\s*(?:\*\/)?\s*$/;

/**
 * ledger.json (ADL's code) plus the library units: each class of ledger/joda-slice.json as a java-class
 * unit with only the slice's members, marked library "joda-time-1.1", and assigned to the tests of the
 * ADL units that call into Joda.
 */
export function loadLedger(): Ledger {
  const ledger = JSON.parse(readFileSync(join(PORT_ROOT, "ledger/ledger.json"), "utf8")) as Ledger;
  const slice = JSON.parse(readFileSync(join(PORT_ROOT, "ledger/joda-slice.json"), "utf8")) as {
    entryUnits: string[];
    classes: Record<string, { super: string | null; members: string[]; sha256: string }>;
    resources: Record<string, string>;
  };
  const byId = new Map(ledger.units.map((u) => [u.id, u]));
  const tests = [...new Set(slice.entryUnits.flatMap((id) => byId.get(id)?.tests ?? []))].sort();
  for (const [name, c] of Object.entries(slice.classes)) {
    ledger.units.push({
      id: `java:${name}`,
      kind: "java-class",
      library: "joda-time-1.1",
      tests,
      sha256: c.sha256,
      locations: ["joda-time-1.1.jar"],
      superName: c.super,
      members: c.members.map(libraryMember),
    });
  }
  // The jar resources the slice can open (the zone data), carried byte for byte like ADL's.
  for (const [path, sha256] of Object.entries(slice.resources)) {
    ledger.units.push({
      id: `resource:${path}`,
      kind: "resource",
      library: "joda-time-1.1",
      tests,
      sha256,
      locations: ["joda-time-1.1.jar"],
      references: [],
      members: [{ key: "content", kind: "content" }],
    });
  }
  // The Xerces slice's classes from xercesImpl.jar (ledger/xerces-slice.json; docs/design/cp-xml.md), the same
  // way: each with only the members the slice reaches, assigned to the tests of the ADL units that call into
  // it. The slice's JDOM classes are not added: whether JDOM is translated is not settled (cp-xml.md section 7).
  const xerces = JSON.parse(readFileSync(join(PORT_ROOT, "ledger/xerces-slice.json"), "utf8")) as {
    entryUnits: string[];
    classes: Record<string, { jar: string; super: string | null; members: string[]; sha256: string }>;
    resources: Record<string, string>;
  };
  const xercesTests = [...new Set(xerces.entryUnits.flatMap((id) => byId.get(id)?.tests ?? []))].sort();
  for (const [name, c] of Object.entries(xerces.classes)) {
    if (c.jar !== "xercesImpl.jar") continue;
    ledger.units.push({
      id: `java:${name}`,
      kind: "java-class",
      library: XERCES_LIBRARY,
      tests: xercesTests,
      sha256: c.sha256,
      locations: ["xercesImpl.jar"],
      superName: c.super,
      members: c.members.map(libraryMember),
    });
  }
  // The jar resources the Xerces slice can open (its message bundles), carried byte for byte like Joda's.
  for (const [path, sha256] of Object.entries(xerces.resources)) {
    ledger.units.push({
      id: `resource:${path}`,
      kind: "resource",
      library: XERCES_LIBRARY,
      tests: xercesTests,
      sha256,
      locations: ["xercesImpl.jar"],
      references: [],
      members: [{ key: "content", kind: "content" }],
    });
  }
  return ledger;
}

/** The library name of the Xerces slice's units in the ledger. */
export const XERCES_LIBRARY = "xerces-j-2.1.0";

export function loadCompleted(): TestId[] {
  const p = join(PORT_ROOT, "ledger/completed.json");
  if (!existsSync(p)) return [];
  return (JSON.parse(readFileSync(p, "utf8")) as { tests: TestId[] }).tests;
}

export function measure(ledger: Ledger, files = walk(SRC), completed = loadCompleted()): Coverage {
  const units = new Map<string, LedgerUnit>(ledger.units.map((u) => [u.id, u]));
  const errors: string[] = [];
  const marks = new Map<string, Mark>();
  const unitsStarted = new Map<string, string>();

  for (const abs of files) {
    const file = relative(PORT_ROOT, abs).split("\\").join("/");
    const lines = readFileSync(abs, "utf8").split(/\r?\n/);
    lines.forEach((text, i) => {
      const m = TAG.exec(text);
      if (!m) return;
      const [, kind, ref, target] = m;
      const where = `${file}:${i + 1}`;
      const hash = ref.indexOf("#");
      const unitId = hash < 0 ? ref : ref.slice(0, hash);
      const memberKey = hash < 0 ? null : ref.slice(hash + 1);
      const unit = units.get(unitId);
      if (!unit) {
        errors.push(`R1 ${where}: unknown unit ${unitId}`);
        return;
      }
      if (kind === "port-resource") {
        if (unit.kind !== "resource") errors.push(`R1 ${where}: ${unitId} is not a resource`);
        if (!target) errors.push(`R3 ${where}: @port-resource needs "-> <path>"`);
        else if (!existsSync(join(PORT_ROOT, target))) errors.push(`R3 ${where}: resource target ${target} does not exist`);
        const key = `${unitId}#content`;
        if (marks.has(key)) errors.push(`R2 ${where}: ${unitId} already carried at ${marks.get(key)!.file}:${marks.get(key)!.line}`);
        else marks.set(key, { status: "resource", file, line: i + 1, target });
        return;
      }
      if (memberKey === null) {
        if (kind !== "port") errors.push(`R1 ${where}: @${kind} needs a member (#key)`);
        else if (unitsStarted.has(unitId)) errors.push(`R2 ${where}: unit ${unitId} already claimed by ${unitsStarted.get(unitId)}`);
        else unitsStarted.set(unitId, file);
        return;
      }
      if (!unit.members.some((mm) => mm.key === memberKey)) {
        errors.push(`R1 ${where}: ${unitId} has no member ${memberKey}`);
        return;
      }
      const status: Status = kind === "port" ? "translated" : kind === "port-host" ? "host" : "inlined";
      if (status !== "translated" && !target) errors.push(`R3 ${where}: @${kind} needs "-> <target>"`);
      const key = `${unitId}#${memberKey}`;
      if (marks.has(key)) {
        const prev = marks.get(key)!;
        errors.push(`R2 ${where}: ${key} already accounted for at ${prev.file}:${prev.line}`);
        return;
      }
      marks.set(key, { status, file, line: i + 1, ...(target ? { target } : {}) });
    });
  }

  for (const [unitId, file] of unitsStarted) {
    const u = units.get(unitId)!;
    const missing = u.members.filter((mm) => !marks.has(`${unitId}#${mm.key}`)).map((mm) => mm.key);
    if (missing.length) errors.push(`R4 ${file}: ${unitId} is started but ${missing.length} member(s) are unaccounted for: ${missing.join(", ")}`);
  }
  for (const t of completed) {
    for (const u of ledger.units) {
      if (!u.tests.includes(t)) continue;
      const open = u.members.filter((mm) => !marks.has(`${u.id}#${mm.key}`));
      if (open.length) errors.push(`R5 test "${t}" is declared complete but ${u.id} has ${open.length} unaccounted member(s)`);
    }
  }
  return { errors, marks, unitsStarted };
}

export interface Row {
  scope: string;
  total: number;
  translated: number;
  host: number;
  inlined: number;
  resource: number;
  open: number;
}

export function summarize(ledger: Ledger, cov: Coverage): Row[] {
  const scopes = new Map<string, Row>();
  const row = (s: string) => {
    if (!scopes.has(s)) scopes.set(s, { scope: s, total: 0, translated: 0, host: 0, inlined: 0, resource: 0, open: 0 });
    return scopes.get(s)!;
  };
  for (const u of ledger.units) {
    // A library slice is counted on its own, not in ADL's totals.
    const keys = u.library !== undefined ? [`library:${u.library}`] : [`all`, `kind:${u.kind}`, ...(u.tests.length ? u.tests.map((t) => `test:${t}`) : ["test:shared"])];
    for (const mm of u.members) {
      const mark = cov.marks.get(`${u.id}#${mm.key}`);
      for (const k of keys) {
        const r = row(k);
        r.total++;
        if (mark) r[mark.status]++;
        else r.open++;
      }
    }
  }
  return [...scopes.values()].sort((a, b) => (a.scope < b.scope ? -1 : 1));
}
