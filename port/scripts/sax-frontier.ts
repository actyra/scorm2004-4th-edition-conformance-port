/**
 * What step 2 must translate of Xerces (docs/design/cp-xml.md section 6): the methods the SAX parse ran
 * (oracle/sax-touched.json) and, to a fixpoint, every Xerces method their bytecode can call, so that each
 * translated method is whole (translation-conventions.md section 2), with the fields those methods read or
 * write. A static or special call resolves to the class that declares the body; a virtual or interface call
 * resolves only in the classes the parse instantiates or that the required code creates (`new`), so an
 * interface with no such implementation is left to a call double. A class whose method runs, whose static
 * member is used, or that is created brings its static initializer and its superclasses'. The held arm
 * (StandardParserConfiguration's configurePipeline building the schema validator, translation-conventions.md
 * "Held arms") is cut. Only members of the slice (ledger/xerces-slice.json) count.
 *
 * saxRequired() is the whole set, translated members included: a split Xerces class's tags are held to it
 * (test/xerces-split.test.ts). The command prints what is still open, per class: the methods to translate,
 * how many of them the parse ran, and the class's open members in the slice. -v lists the methods added
 * beyond those the parse ran.
 *
 *   npm run sax-frontier [-- -v]
 * Deterministic: classes and members sorted.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { decode, OP } from "./lib/bytecode.ts";
import { loadXercesClasses } from "./xerces-slice.ts";

const ACC_ABSTRACT = 0x0400;
const dots = (s: string): string => s.replace(/\//g, ".");

/** Whether an instruction of `cls`'s method `sig` that names `target` lies in a held arm. */
function held(cls: string, sig: string, target: string): boolean {
  return cls === "org.apache.xerces.parsers.StandardParserConfiguration" && sig === "configurePipeline()V" && target.startsWith("org.apache.xerces.impl.xs.");
}

export interface SaxRequired {
  /** class -> member keys ("name(desc)ret" for methods, "name:desc" for fields), sorted; slice members only. */
  members: Map<string, string[]>;
  /** class -> the methods the parse ran (oracle/sax-touched.json). */
  ran: Map<string, string[]>;
}

export function saxRequired(): SaxRequired {
  const touched = (JSON.parse(readFileSync(new URL("../oracle/sax-touched.json", import.meta.url), "utf8")) as { executed: Record<string, string[]> }).executed;
  const slice = (JSON.parse(readFileSync(new URL("../ledger/xerces-slice.json", import.meta.url), "utf8")) as { classes: Record<string, { members: string[] }> }).classes;
  const info = loadXercesClasses();

  const ancestors = new Map<string, string[]>();
  const supers = (c: string): string[] => {
    const known = ancestors.get(c);
    if (known) return known;
    const out: string[] = [];
    const walk = (x: string | null | undefined): void => {
      if (!x || out.includes(x)) return;
      out.push(x);
      const ci = info.get(x);
      if (!ci) return;
      walk(ci.superName === null ? null : dots(ci.superName));
      for (const i of ci.interfaces) walk(dots(i));
    };
    walk(c);
    ancestors.set(c, out);
    return out;
  };
  /** The class whose declaration of a method `sig` a call on `c` runs, walking up the superclasses. */
  const resolveMethod = (c: string, sig: string): string | undefined => {
    for (let x: string | undefined = c; x !== undefined; ) {
      const ci = info.get(x);
      if (!ci) return undefined;
      const m = ci.methods.find((mm) => mm.name + mm.descriptor === sig);
      if (m && (m.code !== null || (m.access & ACC_ABSTRACT) === 0)) return x;
      x = ci.superName === null ? undefined : dots(ci.superName);
    }
    return undefined;
  };
  /** The class that declares a field `key` named on `c`: c, its superclasses, or their interfaces. */
  const resolveField = (c: string, key: string): string | undefined => supers(c).find((x) => info.get(x)?.fields.some((f) => `${f.name}:${f.descriptor}` === key));

  const need = new Map<string, Set<string>>();
  const work: [string, string][] = [];
  const add = (c: string, k: string): void => {
    if (!need.has(c)) need.set(c, new Set());
    const s = need.get(c)!;
    if (s.has(k)) return;
    s.add(k);
    if (k.includes("(")) work.push([c, k]);
  };
  const initialized = new Set<string>();
  const initialize = (c: string): void => {
    for (let x: string | undefined = c; x !== undefined && !initialized.has(x); ) {
      initialized.add(x);
      const ci = info.get(x);
      if (!ci) return;
      if (ci.methods.some((m) => m.name === "<clinit>")) add(x, "<clinit>()V");
      x = ci.superName === null ? undefined : dots(ci.superName);
    }
  };
  const inst = new Set<string>();
  for (const [c, ms] of Object.entries(touched)) {
    if (ms.some((m) => m.startsWith("<init>("))) inst.add(c);
    for (const m of ms) add(c, m);
  }
  /** Virtual and interface calls, [declared owner, signature], resolved again whenever inst grows. */
  const virtual = new Map<string, [string, string]>();
  for (;;) {
    while (work.length > 0) {
      const [c, sig] = work.pop()!;
      const ci = info.get(c);
      if (!ci) continue;
      initialize(c);
      const m = ci.methods.find((mm) => mm.name + mm.descriptor === sig);
      if (!m || m.code === null) continue;
      for (const ins of decode(m.code)) {
        if (ins.cp === undefined) continue;
        if (ins.op === OP.new) {
          const n = dots(ci.pool.className(ins.cp) ?? "");
          if (info.has(n) && !held(c, sig, n)) {
            inst.add(n);
            initialize(n);
          }
          continue;
        }
        const r = ci.pool.memberRef(ins.cp);
        if (!r) continue;
        const owner = dots(r.owner);
        if (!info.has(owner) || held(c, sig, owner)) continue;
        if (r.kind === "field") {
          const d = resolveField(owner, `${r.name}:${r.descriptor}`);
          if (d) {
            add(d, `${r.name}:${r.descriptor}`);
            if (ins.op === OP.getstatic || ins.op === OP.putstatic) initialize(d);
          }
          continue;
        }
        const s = r.name + r.descriptor;
        if (ins.op === OP.invokestatic || ins.op === OP.invokespecial) {
          const d = resolveMethod(owner, s);
          if (d) {
            add(d, s);
            if (ins.op === OP.invokestatic) initialize(d);
          }
        } else virtual.set(`${owner}#${s}`, [owner, s]);
      }
    }
    for (const [owner, s] of virtual.values()) {
      for (const x of inst) {
        if (!supers(x).includes(owner)) continue;
        const d = resolveMethod(x, s);
        if (d) add(d, s);
      }
    }
    if (work.length === 0) break;
  }

  const members = new Map<string, string[]>();
  for (const c of [...need.keys()].sort()) {
    const sl = new Set(slice[c]?.members ?? []);
    const ks = [...need.get(c)!].filter((k) => sl.has(k)).sort();
    if (ks.length > 0) members.set(c, ks);
  }
  const ran = new Map<string, string[]>(Object.entries(touched).map(([c, ms]) => [c, [...ms].sort()]));
  return { members, ran };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { loadLedger, measure, XERCES_LIBRARY } = await import("../ledger/check.ts");
  const verbose = process.argv.includes("-v");
  const ledger = loadLedger();
  const marks = measure(ledger).marks;
  const done = (c: string, k: string): boolean => marks.has(`java:${c}#${k}`);
  const slice = new Map(ledger.units.filter((u) => u.library === XERCES_LIBRARY && u.kind === "java-class").map((u) => [u.id.slice(5), u.members.map((m) => m.key)]));
  const { members, ran } = saxRequired();
  const rows: { cls: string; now: string[]; ran: number; open: number; total: number }[] = [];
  for (const [c, ks] of members) {
    const now = ks.filter((k) => k.includes("(") && !done(c, k));
    if (now.length === 0) continue;
    const all = slice.get(c) ?? [];
    rows.push({ cls: c, now, ran: now.filter((k) => (ran.get(c) ?? []).includes(k)).length, open: all.filter((k) => !done(c, k)).length, total: all.length });
  }
  rows.sort((a, b) => b.now.length - a.now.length || (a.cls < b.cls ? -1 : 1));
  console.log(`${rows.reduce((n, r) => n + r.now.length, 0)} methods to translate, in ${rows.length} classes (the fields they use come with them)`);
  console.log(" now  ran  open total  class");
  for (const r of rows) {
    console.log(`${String(r.now.length).padStart(4)} ${String(r.ran).padStart(4)} ${String(r.open).padStart(5)} ${String(r.total).padStart(5)}  ${r.cls.replace("org.apache.xerces.", "")}`);
    if (verbose) for (const k of r.now) if (!(ran.get(r.cls) ?? []).includes(k)) console.log("            + " + k);
  }
}
