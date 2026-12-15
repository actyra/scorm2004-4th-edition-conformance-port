/**
 * The TypeScript name of every member of every ADL class, decided once for the whole code base so that no
 * translator (person or agent) chooses names, and overriding still works after translation.
 *
 *   node --experimental-strip-types scripts/ts-names.ts      writes ledger/ts-names.json
 *
 * Needs the ADL jars (legacy/) and a Java 8 rt.jar (JAVA8_HOME, default C:\Program Files\Java\jre1.8.0_491)
 * for the methods ADL classes inherit from JDK supertypes. The rules (docs/design/translation-conventions.md):
 *
 *   Family    ADL classes and interfaces joined by extends/implements form one family.
 *   Methods   A method name used with more than one parameter list anywhere in the family (static and
 *             instance counted separately, JDK supertypes' public/protected methods included) is
 *             `name$<letters>` in every class of the family; otherwise `name`. Letters: S String, I int,
 *             J long, D double, Z boolean, C char, B byte, F float, H short, O other object; a leading A
 *             per array dimension. Two lists whose simple names would still be the same use qualified names
 *             (dots and $ as _). Two lists that would get the same letters use simple class names for
 *             their object parameters instead of O.
 *   Private   A private instance method whose name would collide with another class's instance method in
 *             the family (Java does not dispatch private methods; a prototype chain would) is
 *             `<name>$$<SimpleClass>`.
 *   Fields    An instance field whose name is declared by more than one class of the family, or equals an
 *             instance method's TypeScript name in the family, is `<name>$$<SimpleClass>` (Java keeps one
 *             slot per declaring class; a JavaScript object has one property per name).
 *   Ctors     Every constructor is `init$<letters>` (instance body) with factory `new$<letters>` (static).
 *   <clinit>  `$clinit`.
 *   Synthetic Synthetic members (bridges, access$NNN, this$0) take no name: they are @port-inlined.
 *
 * Only names that differ from the Java name are written out (ledger/ts-names.ts applies the defaults). A
 * suffix that would fall on a name a JDK supertype declares is reported under "conflicts": the shim's
 * JDK classes keep bare names, so such a case needs a decision written into this script.
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { parseClass } from "./lib/classfile.ts";
import type { ClassInfo, MemberInfo } from "./lib/classfile.ts";
import { readZipSync } from "./lib/zip.ts";
import { ADL_JARS, SUITE } from "../ledger/generate.ts";
import { JODA_JAR } from "./joda-slice.ts";
import { XERCES_JAR, loadXercesClasses } from "./xerces-slice.ts";
import { PORT_ROOT } from "../ledger/check.ts";

const ACC_PUBLIC = 0x0001;
const ACC_PRIVATE = 0x0002;
const ACC_PROTECTED = 0x0004;
const ACC_STATIC = 0x0008;

const JAVA8 = process.env.JAVA8_HOME ?? "C:\\Program Files\\Java\\jre1.8.0_491";
const OUT = join(PORT_ROOT, "ledger", "ts-names.json");

// ---- class sources -------------------------------------------------------------------------------------

// The translated code base: ADL's classes, and every class of the Joda-Time 1.1 jar the suite ships
// (docs/design/joda-slice.md). All of Joda's classes take part, not only the slice's, so that a name
// follows from Java's own overloads and never from which members the slice happens to reach. No ADL class
// extends or implements a Joda type, so the two never share a family and ADL's names do not change.
const adl = new Map<string, ClassInfo>();
for (const jar of ADL_JARS) {
  for (const e of readZipSync(readFileSync(join(SUITE, "lib", jar + ".jar")), (n) => n.endsWith(".class"))) {
    const info = parseClass(e.data);
    if (info.name.startsWith("org.adl.") && !adl.has(info.name)) adl.set(info.name, info);
  }
}
for (const e of readZipSync(readFileSync(join(SUITE, "lib", JODA_JAR)), (n) => n.endsWith(".class"))) {
  const info = parseClass(e.data);
  if (!info.name.startsWith("org.joda.")) continue;
  if (adl.has(info.name)) throw new Error(`ts-names: ${info.name} found twice`);
  adl.set(info.name, info);
}
// Every class of xercesImpl.jar the slice analyses (docs/design/cp-xml.md section 2): all of them, not only
// the slice's, for the reason given for Joda; the API types rt.jar also has are the JDK's, as in the slice.
// ADL uses Xerces by composition only (ADLDOMParser holds a DOMParser), so no family joins the two.
const xercesKept = loadXercesClasses();
for (const e of readZipSync(readFileSync(join(SUITE, "lib", XERCES_JAR)), (n) => n.endsWith(".class"))) {
  const info = parseClass(e.data);
  if (!xercesKept.has(info.name)) continue;
  if (adl.has(info.name)) throw new Error(`ts-names: ${info.name} found twice`);
  adl.set(info.name, info);
}
const library = (n: string) => (n.startsWith("org.adl.") ? "adl" : n.startsWith("org.joda.") ? "joda" : "xerces");
for (const c of adl.values()) {
  for (const s of [c.superName, ...c.interfaces]) {
    if (s !== null && adl.has(s) && library(s) !== library(c.name)) {
      throw new Error(`ts-names: ${c.name} extends or implements ${s}; ${library(c.name)} and ${library(s)} would share a family`);
    }
  }
}

const rtPath = join(JAVA8, "lib", "rt.jar");
if (!existsSync(rtPath)) throw new Error(`no rt.jar at ${rtPath}; set JAVA8_HOME`);
const rtBytes = readFileSync(rtPath);
const jdkCache = new Map<string, ClassInfo | null>();
/** A JDK class from rt.jar (read one entry at a time). */
function jdk(name: string): ClassInfo | null {
  if (jdkCache.has(name)) return jdkCache.get(name)!;
  const entry = name.replace(/\./g, "/") + ".class";
  const found = readZipSync(rtBytes, (n) => n === entry)[0];
  const info = found ? parseClass(found.data) : null;
  jdkCache.set(name, info);
  return info;
}

// ---- families ------------------------------------------------------------------------------------------

const parent = new Map<string, string>();
const find = (x: string): string => {
  let r = x;
  while (parent.get(r) !== r) r = parent.get(r)!;
  parent.set(x, r);
  return r;
};
for (const n of adl.keys()) parent.set(n, n);
for (const c of adl.values()) {
  for (const s of [c.superName, ...c.interfaces]) if (s !== null && adl.has(s)) parent.set(find(c.name), find(s));
}
const families = new Map<string, ClassInfo[]>();
for (const c of adl.values()) {
  const r = find(c.name);
  families.set(r, [...(families.get(r) ?? []), c]);
}

/** Public/protected methods a class gets from its JDK supertypes (superclass chain and interfaces). */
function jdkMethods(c: ClassInfo): MemberInfo[] {
  const out: MemberInfo[] = [];
  const seen = new Set<string>();
  const visit = (name: string | null): void => {
    if (name === null || seen.has(name)) return;
    seen.add(name);
    if (adl.has(name)) {
      const a = adl.get(name)!;
      visit(a.superName);
      a.interfaces.forEach(visit);
      return;
    }
    const j = jdk(name);
    if (j === null) throw new Error(`JDK class ${name} not found in rt.jar`);
    for (const m of j.methods) {
      if (m.name.startsWith("<") || m.synthetic) continue;
      if ((m.access & (ACC_PUBLIC | ACC_PROTECTED)) === 0) continue;
      out.push(m);
    }
    visit(j.superName);
    j.interfaces.forEach(visit);
  };
  visit(c.superName);
  c.interfaces.forEach(visit);
  return out;
}

// ---- naming --------------------------------------------------------------------------------------------

function params(desc: string): string[] {
  const inner = desc.slice(1, desc.indexOf(")"));
  const out: string[] = [];
  let i = 0;
  while (i < inner.length) {
    let j = i;
    while (inner[j] === "[") j++;
    if (inner[j] === "L") j = inner.indexOf(";", j);
    out.push(inner.slice(i, j + 1));
    i = j + 1;
  }
  return out;
}

const PRIM: Record<string, string> = { I: "I", J: "J", D: "D", Z: "Z", C: "C", B: "B", F: "F", S: "H" };

function letter(p: string, simple: boolean | "qualified"): string {
  let dims = 0;
  while (p[dims] === "[") dims++;
  const t = p.slice(dims);
  let l: string;
  if (t === "Ljava/lang/String;") l = "S";
  else if (t.startsWith("L")) l = simple === "qualified" ? t.slice(1, -1).replace(/[/$]/g, "_") : simple ? t.slice(t.lastIndexOf("/") + 1, -1).replace(/\$/g, "_") : "O";
  else l = PRIM[t];
  return "A".repeat(dims) + l;
}

const suffixOf = (desc: string, simple: boolean | "qualified" = false): string => params(desc).map((p) => letter(p, simple)).join("");
const paramKey = (desc: string): string => desc.slice(0, desc.indexOf(")") + 1);
const simpleName = (cls: string): string => cls.slice(cls.lastIndexOf(".") + 1);
const isStatic = (m: MemberInfo): boolean => (m.access & ACC_STATIC) !== 0;

const names: Record<string, string> = {};
const conflicts: string[] = [];

/**
 * The conflicts decided: for a name, the suffix of each parameter list JDK classes declare, "" the bare name.
 * As the shims name them (src/java/io.ts: JavaInputStream, JavaReader).
 */
const JDK_OVERLOADS: Record<string, Record<string, string>> = {
  // java.io.InputStream's and java.io.Reader's (#109).
  read: { "()": "", "([B)": "B", "([BII)": "BII", "([C)": "C", "([CII)": "CII", "(Ljava/nio/CharBuffer;)": "CharBuffer" },
  // org.xml.sax.Attributes's and AttributeList's, which AbstractSAXParser$AttributesProxy implements: by index the
  // bare name, as the JavaAttributes shim has it (src/java/sax.ts) and ADL's handlers call it.
  getValue: { "(I)": "", "(Ljava/lang/String;)": "S", "(Ljava/lang/String;Ljava/lang/String;)": "SS" },
  getType: { "(I)": "", "(Ljava/lang/String;)": "S", "(Ljava/lang/String;Ljava/lang/String;)": "SS" },
  // org.xml.sax.XMLReader's and Parser's, which AbstractSAXParser implements. DocumentBuilderImpl's family declares
  // 13 lists more, so it stays a conflict.
  parse: { "(Lorg/xml/sax/InputSource;)": "", "(Ljava/lang/String;)": "S" },
};

for (const fam of families.values()) {
  // name -> distinct parameter lists, per namespace; and which names a JDK supertype declares
  const sigs = new Map<string, Set<string>>();
  const jdkNames = new Set<string>();
  const jdkSigs = new Set<string>(); // "<ns name> <param list>" a JDK supertype declares
  const ns = (stat: boolean, name: string): string => (stat ? "static " : "") + name;
  const add = (stat: boolean, name: string, desc: string): void => {
    const k = ns(stat, name);
    sigs.set(k, (sigs.get(k) ?? new Set()).add(paramKey(desc)));
  };
  for (const c of fam) {
    for (const m of c.methods) if (!m.name.startsWith("<") && !m.synthetic) add(isStatic(m), m.name, m.descriptor);
    for (const m of jdkMethods(c)) {
      add(isStatic(m), m.name, m.descriptor);
      jdkNames.add(ns(isStatic(m), m.name));
      jdkSigs.add(ns(isStatic(m), m.name) + " " + paramKey(m.descriptor));
    }
  }

  // Only names an ADL class of the family declares are named here; JDK-only overloads (Object.wait) are not.
  const adlDeclared = new Set<string>();
  for (const c of fam) for (const m of c.methods) if (!m.name.startsWith("<") && !m.synthetic) adlDeclared.add(ns(isStatic(m), m.name));

  // letters per (namespace, name, param list), with simple names where letters collide
  const letters = new Map<string, string>();
  for (const [k, set] of sigs) {
    if (set.size < 2 || !adlDeclared.has(k)) continue;
    const plain = [...set].map((p) => [p, suffixOf(p + "V")] as const);
    const counts = new Map<string, number>();
    plain.forEach(([, s]) => counts.set(s, (counts.get(s) ?? 0) + 1));
    const simpleCounts = new Map<string, number>();
    for (const [p, s] of plain) {
      const chosen = counts.get(s)! > 1 ? suffixOf(p + "V", true) : s;
      letters.set(k + " " + p, chosen);
      simpleCounts.set(chosen, (simpleCounts.get(chosen) ?? 0) + 1);
    }
    // Simple names can collide too: Xerces 2.1.0's draft DOM Level 3 types share simple names with JDK 8's
    // (org.apache.xerces.dom3.UserDataHandler, org.w3c.dom.UserDataHandler). Those lists use qualified names.
    for (const [p] of plain) {
      if (simpleCounts.get(letters.get(k + " " + p)!)! > 1) letters.set(k + " " + p, suffixOf(p + "V", "qualified"));
    }
    const all = [...set].map((p) => letters.get(k + " " + p)!);
    if (new Set(all).size !== all.length) throw new Error(`overloads of ${k} in family of ${fam[0].name} still collide: ${all.join(", ")}`);
    // A parameter list a JDK supertype declares keeps the bare name, so the shim (which uses bare JDK
    // names, e.g. javaEquals calling equals(o)) dispatches to the ADL override. Only one may.
    if (jdkNames.has(k)) {
      const jdkLists = [...set].filter((p) => jdkSigs.has(k + " " + p));
      const decided = JDK_OVERLOADS[k];
      if (jdkLists.length > 1 && decided !== undefined && jdkLists.every((p) => decided[p] !== undefined)) {
        for (const p of jdkLists) {
          if (decided[p] === "") letters.delete(k + " " + p);
          else letters.set(k + " " + p, decided[p]);
        }
        continue;
      }
      for (const p of jdkLists) letters.delete(k + " " + p);
      if (jdkLists.length > 1) conflicts.push(`${k}: ${jdkLists.length} JDK-declared parameter lists in the family of ${fam[0].name} would all need the bare name`);
    }
  }

  const methodTs = (m: MemberInfo): string => {
    const l = letters.get(ns(isStatic(m), m.name) + " " + paramKey(m.descriptor));
    return l === undefined ? m.name : `${m.name}$${l}`;
  };

  // instance method TypeScript names per class, for the private-method and field rules
  const instanceNames = new Map<string, Set<string>>(); // tsName -> declaring classes
  for (const c of fam) {
    for (const m of c.methods) {
      if (m.name.startsWith("<") || m.synthetic || isStatic(m)) continue;
      const t = methodTs(m);
      instanceNames.set(t, (instanceNames.get(t) ?? new Set()).add(c.name));
    }
  }

  const fieldDeclarers = new Map<string, number>();
  for (const c of fam) for (const f of c.fields) if (!f.synthetic && !isStatic(f)) fieldDeclarers.set(f.name, (fieldDeclarers.get(f.name) ?? 0) + 1);

  for (const c of fam) {
    const unit = `java:${c.name}`;
    const simple = simpleName(c.name);
    for (const m of c.methods) {
      if (m.synthetic) continue;
      const key = `${unit}#${m.name}${m.descriptor}`;
      if (m.name === "<clinit>") {
        names[key] = "$clinit";
        continue;
      }
      if (m.name === "<init>") {
        names[key] = `init$${suffixOf(m.descriptor)}`;
        continue;
      }
      let t = methodTs(m);
      if ((m.access & ACC_PRIVATE) !== 0 && !isStatic(m) && [...(instanceNames.get(t) ?? [])].some((d) => d !== c.name)) t = `${t}$$${simple}`;
      if (t !== m.name) names[key] = t;
    }
    for (const f of c.fields) {
      if (f.synthetic || isStatic(f)) continue;
      if ((fieldDeclarers.get(f.name) ?? 0) > 1 || instanceNames.has(f.name)) names[`${unit}#${f.name}:${f.descriptor}`] = `${f.name}$$${simple}`;
    }
  }
}

// Constructors whose letters collide within one class (e.g. (LFoo;) and (LBar;)) use simple names.
for (const c of adl.values()) {
  const ctors = c.methods.filter((m) => m.name === "<init>" && !m.synthetic);
  const plain = ctors.map((m) => suffixOf(m.descriptor));
  if (new Set(plain).size === plain.length) continue;
  for (const m of ctors) names[`java:${c.name}#<init>${m.descriptor}`] = `init$${suffixOf(m.descriptor, true)}`;
  const fixed = ctors.map((m) => names[`java:${c.name}#<init>${m.descriptor}`]);
  if (new Set(fixed).size !== fixed.length) throw new Error(`constructors of ${c.name} still collide: ${fixed.join(", ")}`);
}

const sorted = Object.fromEntries(Object.entries(names).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
writeFileSync(OUT, JSON.stringify({ generator: "scripts/ts-names.ts", families: families.size, conflicts: conflicts.sort(), names: sorted }, null, 1) + "\n");
console.log(`${adl.size} classes in ${families.size} families; ${Object.keys(sorted).length} names differ from Java; ${conflicts.length} conflicts -> ${OUT}`);
for (const c of conflicts) console.log("  conflict: " + c);
