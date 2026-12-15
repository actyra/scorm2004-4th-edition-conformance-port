/**
 * Drafts the TypeScript of Xerces classes from their decompiled Java (`npm run draft-ts -- <out> <class>...`, a class
 * without "org.apache.xerces."; `--cfr` takes CFR's text instead of Vineflower's,
 * which compiles with far fewer errors: CFR leaves out the casts of constants to short).
 *
 * scripts/draft/JavaDraft.java does the writing with javac's compiler API, which a JDK has and a JRE does not
 * (JDK_HOME, else the java on PATH). It takes the members the step needs from the fixpoint (scripts/sax-frontier.ts)
 * and their names from ledger/ts-names.json. The draft is where a translation starts, not the translation: it is read
 * against the Java, the TODO$ calls are decided, and the scenarios recorded on Java 8 are what shows it right.
 *
 * What this script checks itself: each drafted method refers to the methods and fields its bytecode refers to, the
 * same number of times. A decompiler's text that resolves to another overload, or leaves something out, is listed.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { loadLedger } from "../ledger/check.ts";
import { tsName } from "../ledger/ts-names.ts";
import { decode } from "./lib/bytecode.ts";
import { domRequired } from "./sax-frontier.ts";
import { loadXercesClasses, XERCES_SLICE_PATH, type XercesSlice } from "./xerces-slice.ts";

const port = fileURLToPath(new URL("..", import.meta.url));
const argv = process.argv.slice(2);
const tree = argv.includes("--cfr") ? "cfr" : "vineflower";
const [out, ...classes] = argv.filter((a) => a !== "--cfr");
if (out === undefined || classes.length === 0) throw new Error("usage: draft-ts <out folder> <class>...");
mkdirSync(out, { recursive: true });

const info = loadXercesClasses();
const slice = JSON.parse(readFileSync(XERCES_SLICE_PATH, "utf8")) as XercesSlice;
const required = domRequired().members;
const rows: string[] = [];
for (const u of loadLedger().units) {
  if (!u.id.startsWith("java:org.apache.xerces.")) continue;
  // An interface declares no code, so the fixpoint does not name it: it has what the slice has.
  const codeless = info.get(u.id.slice(5))?.methods.every((m) => m.code === null) ?? false;
  const need = new Set(required.get(u.id.slice(5)) ?? (codeless ? slice.classes[u.id.slice(5)]?.members : undefined) ?? []);
  for (const m of u.members) {
    const need1 = need.has(m.key);
    // A constructor outside the slice, and one javac made for a nested class's private one, have no recorded name.
    const name = m.key === "<clinit>()V" ? "$clinit" : m.key.startsWith("<init>") && (!need1 || /\$\d+;\)V$/.test(m.key)) ? "init$TODO$" : tsName(u.id, m.key);
    rows.push([u.id, m.key, need1 ? "required" : "-", name].join("\t"));
  }
}
writeFileSync(`${out}/members.tsv`, rows.join("\n"));

const retype = JSON.parse(readFileSync(new URL("draft/retype.json", import.meta.url), "utf8")) as Record<string, { type: string; locals: string[] }>;
const sources = classes.map((c) => {
  const path = `org/apache/xerces/${c.replace(/\./g, "/")}.java`;
  let text = readFileSync(`${port}decompiled/${tree}/xercesImpl/${path}`, "utf8");
  const fix = tree === "cfr" ? undefined : retype[`org.apache.xerces.${c}`];
  for (const l of fix?.locals ?? []) {
    const re = new RegExp(`\\bObject ${l.replace(/[.()]/g, "\\$&")}(?!\\w)`, "g");
    if (!re.test(text)) throw new Error(`retype.json: ${c} has no "Object ${l}"`);
    text = text.replace(re, `${fix!.type} ${l}`);
  }
  const copy = `${out}/java/${path}`;
  mkdirSync(dirname(copy), { recursive: true });
  writeFileSync(copy, text);
  return copy;
});
const jar = fileURLToPath(new URL("../../legacy/extracted/PrimaryVolumePath/ADL/SCORM_2004_4th_Ed_TS_V1.0_ST/lib/xercesImpl.jar", import.meta.url));
const home = process.env.JDK_HOME;
const java = home === undefined ? "java" : `${home}/bin/java`;
process.stdout.write(execFileSync(java, [`-Ddraft.header=${port}src/org/apache/xerces/util/XMLChar.ts`, `${port}scripts/draft/JavaDraft.java`, `${out}/members.tsv`, out, jar, ...sources], { encoding: "utf8", maxBuffer: 1 << 26 }));

// The references of each drafted method, beside its bytecode's. Both are "name:descriptor": the bytecode names the
// class of the receiver as owner, javac's symbol the class that declares the member.
const drafted = new Map<string, string[]>();
for (const line of readFileSync(`${out}/refs.tsv`, "utf8").split("\n").filter(Boolean)) {
  const [method, ref] = line.split("\t");
  if (ref.startsWith("StringBuffer.")) continue;
  if (!drafted.has(method)) drafted.set(method, []);
  drafted.get(method)!.push(ref);
}
const count = (refs: string[]): string => {
  const n = new Map<string, number>();
  for (const r of refs) n.set(r, (n.get(r) ?? 0) + 1);
  return JSON.stringify([...n].sort());
};
let methods = 0;
let differ = 0;
for (const [cls, members] of required) {
  if (!classes.includes(cls.slice("org.apache.xerces.".length).replace(/\$.*/, ""))) continue;
  const ci = info.get(cls)!;
  for (const key of members) {
    const m = ci.methods.find((x) => x.name + x.descriptor === key);
    if (!m?.code) continue;
    methods++;
    const want: string[] = [];
    for (const ins of decode(m.code)) {
      const r = ins.cp === undefined ? null : ci.pool.memberRef(ins.cp);
      // javac makes a StringBuffer for a concatenation, so neither side's are counted (a TODO$ shows a missing one).
      if (r == null || r.owner === "java/lang/StringBuffer") continue;
      want.push(`${r.name}:${r.descriptor}`);
    }
    // A constructor's super() that the source does not write.
    const has = drafted.get(`${cls}#${key}`) ?? [];
    const less = [...want];
    const extra = has.filter((h) => { const i = less.indexOf(h); if (i >= 0) less.splice(i, 1); return i < 0; });
    if (count(want) !== count(has) && !(extra.length === 0 && less.length === 1 && less[0] === "<init>:()V")) {
      differ++;
      console.log(`references: ${cls}#${key}\n    only in the bytecode: ${less.join(" ")}\n    only in the draft: ${extra.join(" ")}`);
    }
  }
}
console.log(`${methods} methods drafted; ${methods - differ} refer to exactly what their bytecode refers to`);
