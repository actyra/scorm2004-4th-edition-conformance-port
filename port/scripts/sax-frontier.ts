/**
 * What part (d) of step 2 must translate (docs/design/cp-xml.md section 6): the methods the SAX parse ran
 * (oracle/sax-touched.json) and, to a fixpoint, every Xerces method their bytecode can call, so that each
 * translated method is whole. A static or special call resolves to the declaring class; a virtual or interface
 * call resolves only in the classes the parse instantiates or that the added code creates (`new`), so an
 * interface with no such implementation is left to a call double. The held arm (StandardParserConfiguration's
 * configurePipeline building the schema validator, translation-conventions.md "Held arms") is cut. Members
 * already translated count as done.
 *
 * Prints per class: methods to translate now, how many of them the parse ran, and the class's open members in
 * the slice. -v lists the methods added beyond those the parse ran.
 *
 *   npm run sax-frontier [-- -v]
 */
import { readFileSync } from "node:fs";
import { loadXercesClasses } from "./xerces-slice.ts";
import { decode, OP } from "./lib/bytecode.ts";
import { loadLedger, measure, XERCES_LIBRARY } from "../ledger/check.ts";
const verbose = process.argv.includes("-v");
const touched = JSON.parse(readFileSync("oracle/sax-touched.json", "utf8")).executed as Record<string, string[]>;
const l = loadLedger();
const cov = measure(l);
const done = (c: string, k: string) => cov.marks.has(`java:${c}#${k}`);
const slice = new Map(l.units.filter((u) => u.library === XERCES_LIBRARY && u.kind === "java-class").map((u) => [u.id.slice(5), new Set(u.members.map((m) => m.key))]));
const info = loadXercesClasses();
const HELD = (c: string, sig: string, target: string) => c === "org.apache.xerces.parsers.StandardParserConfiguration" && sig === "configurePipeline()V" && target.startsWith("org.apache.xerces.impl.xs.");

const supers = (c: string): string[] => {
  const out: string[] = [];
  const walk = (x: string | null | undefined) => {
    if (!x || out.includes(x)) return;
    out.push(x);
    const ci = info.get(x);
    if (!ci) return;
    walk(ci.superName?.replace(/\//g, "."));
    for (const i of ci.interfaces) walk(i.replace(/\//g, "."));
  };
  walk(c);
  return out;
};
/** The class whose declaration of sig a call on c runs (walking superclasses), or undefined. */
const resolve = (c: string, sig: string): string | undefined => {
  let x: string | undefined = c;
  while (x) {
    const ci = info.get(x);
    if (!ci) return undefined;
    const m = ci.methods.find((mm) => mm.name + mm.descriptor === sig);
    if (m && m.code !== null) return x;
    if (m && (m.access & 0x0400) === 0 && m.code === null) return x; // native
    x = ci.superName?.replace(/\//g, ".");
  }
  return undefined;
};

const inst = new Set<string>();
for (const [c, ms] of Object.entries(touched)) if (ms.includes("<init>()V") || ms.some((m) => m.startsWith("<init>("))) inst.add(c);
const need = new Map<string, Set<string>>(); // class -> members to translate now
const add = (c: string, k: string): boolean => {
  if (done(c, k)) return false;
  if (!need.has(c)) need.set(c, new Set());
  if (need.get(c)!.has(k)) return false;
  need.get(c)!.add(k);
  return true;
};
const work: [string, string][] = [];
for (const [c, ms] of Object.entries(touched)) for (const m of ms) if (add(c, m)) work.push([c, m]);
/** Virtual and interface calls, [declared owner, signature], resolved again whenever inst grows. */
const pending: [string, string][] = [];
let changed = true;
while (changed) {
  changed = false;
  while (work.length) {
    const [c, sig] = work.pop()!;
    const ci = info.get(c);
    if (!ci) continue;
    if (ci.methods.some((m) => m.name === "<clinit>") && add(c, "<clinit>()V")) work.push([c, "<clinit>()V"]);
    const m = ci.methods.find((mm) => mm.name + mm.descriptor === sig);
    if (!m || m.code === null) continue;
    for (const ins of decode(m.code)) {
      if (ins.cp === undefined) continue;
      if (ins.op === OP.new) {
        const n = ci.pool.className(ins.cp)?.replace(/\//g, ".");
        if (n && info.has(n) && !HELD(c, sig, n) && !inst.has(n)) {
          inst.add(n);
          changed = true;
        }
        continue;
      }
      const r = ci.pool.memberRef(ins.cp);
      if (!r || r.kind === "field") continue;
      const owner = r.owner.replace(/\//g, ".");
      if (!info.has(owner) || HELD(c, sig, owner)) continue;
      const s = r.name + r.descriptor;
      if (ins.op === OP.invokestatic || ins.op === OP.invokespecial) {
        const d = resolve(owner, s);
        if (d && add(d, s)) work.push([d, s]);
      } else {
        pending.push([owner, s]);
      }
    }
  }
  for (const [owner, s] of pending) {
    for (const x of inst) {
      if (!supers(x).includes(owner)) continue;
      const d = resolve(x, s);
      if (d && add(d, s)) {
        work.push([d, s]);
        changed = true;
      }
    }
  }
  if (work.length) changed = true;
}
const rows: [string, number, number, number, number][] = [];
for (const [c, ks] of need) {
  const sl = slice.get(c);
  if (!sl) continue;
  const now = [...ks].filter((k) => sl.has(k)).length;
  if (now === 0) continue;
  const ran = (touched[c] ?? []).filter((k) => !done(c, k)).length;
  const open = [...sl].filter((k) => !done(c, k)).length;
  rows.push([c.replace("org.apache.xerces.", ""), now, ran, open, sl.size]);
}
rows.sort((a, b) => b[1] - a[1]);
console.log(`${rows.reduce((n, r) => n + r[1], 0)} members to translate now (methods; fields and interface declarations come with them), in ${rows.length} classes`);
console.log(" now  ran  open total  class");
for (const r of rows) {
  console.log(`${String(r[1]).padStart(4)} ${String(r[2]).padStart(4)} ${String(r[3]).padStart(5)} ${String(r[4]).padStart(5)}  ${r[0]}`);
  if (verbose) for (const k of [...need.get("org.apache.xerces." + r[0])!].sort()) if (!(touched["org.apache.xerces." + r[0]] ?? []).includes(k)) console.log("            + " + k);
}
