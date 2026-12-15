/**
 * What step 2 must translate of Xerces (docs/design/cp-xml.md section 6): the methods the SAX parse ran
 * (oracle/sax-touched.json) and, to a fixpoint, every Xerces method their bytecode can call, so that each
 * translated method is whole (translation-conventions.md section 2), with the fields those methods read or
 * write. A static or special call resolves to the class that declares the body; a virtual or interface call
 * resolves only in the classes the parse instantiates or that the required code creates (`new`), so an
 * interface with no such implementation is left to a call double. A call on a JDK owner is virtual too, so a
 * Xerces override runs (UTF8Reader's read, through java.io.Reader), with what the JDK's body calls in turn
 * (JDK_CALLBACKS: a Hashtable key's hashCode and equals) and through the JDK's superclasses (JDK_SUPERS), #119.
 * A class whose method runs, whose static
 * member is used, or that is created brings its static initializer and its superclasses'. The held arm
 * (StandardParserConfiguration's configurePipeline building the schema validator, translation-conventions.md
 * "Held arms") is cut. Only members of the slice (ledger/xerces-slice.json) count.
 *
 * saxRequired() is the whole set, translated members included: a split Xerces class's tags are held to it
 * (test/xerces-split.test.ts). The command prints what is still open, per class: the methods to translate,
 * how many of them the parse ran, and the class's open members in the slice. -v lists the methods added
 * beyond those the parse ran.
 *
 *   npm run sax-frontier [-- -v] [-- --dom]    --dom: step 3's, from oracle/dom-touched.json
 * Deterministic: classes and members sorted.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { decode, OP } from "./lib/bytecode.ts";
import { loadXercesClasses } from "./xerces-slice.ts";

const ACC_ABSTRACT = 0x0400;
const ACC_STATIC = 0x0008;
const ALOAD_0 = 0x2a;
const dots = (s: string): string => s.replace(/\//g, ".");

/** Whether an instruction of `cls`'s method `sig` that names `target` lies in a held arm. */
function held(cls: string, sig: string, target: string): boolean {
  return cls === "org.apache.xerces.parsers.StandardParserConfiguration" && sig === "configurePipeline()V" && target.startsWith("org.apache.xerces.impl.xs.");
}

const OBJECT = "java.lang.Object";
const HASH = "java.lang.Object#hashCode()I";
const EQUALS = "java.lang.Object#equals(Ljava/lang/Object;)Z";
const TO_STRING = "java.lang.Object#toString()Ljava/lang/String;";
const LOCALIZED = "java.lang.Throwable#getLocalizedMessage()Ljava/lang/String;";
const MESSAGE = "java.lang.Throwable#getMessage()Ljava/lang/String;";
const ARRAY_CLONE = "java.lang.Object#clone()Ljava/lang/Object;";
/**
 * The JDK's own calls into methods a Xerces class may override (#119), "owner#signature" to the virtual calls
 * the JDK's body makes, followed in turn. A Xerces call on a JDK owner is a virtual call like any other (an
 * override in a class the parse instantiates or the required code creates runs); these are the calls the
 * JDK then makes on its own. DFAContentModel.buildDFA keys a Hashtable with CMStateSet, so the Hashtable runs
 * CMStateSet's hashCode and equals; a StringBuffer appending an object runs its toString, and Throwable's
 * toString runs getLocalizedMessage, which runs getMessage (DatatypeException's). Java 8's bodies (the JDK
 * oracle's), as far as the required code calls them.
 */
const JDK_CALLBACKS: Readonly<Record<string, readonly string[]>> = {
  "java.util.Hashtable#get(Ljava/lang/Object;)Ljava/lang/Object;": [HASH, EQUALS],
  "java.util.Hashtable#put(Ljava/lang/Object;Ljava/lang/Object;)Ljava/lang/Object;": [HASH, EQUALS],
  "java.util.Hashtable#containsKey(Ljava/lang/Object;)Z": [HASH, EQUALS],
  "java.util.Hashtable#remove(Ljava/lang/Object;)Ljava/lang/Object;": [HASH, EQUALS],
  "java.util.Vector#contains(Ljava/lang/Object;)Z": [EQUALS],
  "java.util.Vector#indexOf(Ljava/lang/Object;)I": [EQUALS],
  "java.util.Vector#removeElement(Ljava/lang/Object;)Z": [EQUALS],
  "java.lang.StringBuffer#append(Ljava/lang/Object;)Ljava/lang/StringBuffer;": [TO_STRING],
  "java.lang.String#valueOf(Ljava/lang/Object;)Ljava/lang/String;": [TO_STRING],
  "java.io.PrintStream#println(Ljava/lang/Object;)V": [TO_STRING],
  "java.io.PrintStream#print(Ljava/lang/Object;)V": [TO_STRING],
  "java.io.PrintWriter#println(Ljava/lang/Object;)V": [TO_STRING],
  "java.io.PrintWriter#print(Ljava/lang/Object;)V": [TO_STRING],
  [TO_STRING]: [LOCALIZED],
  "java.lang.Throwable#toString()Ljava/lang/String;": [LOCALIZED],
  [LOCALIZED]: [MESSAGE],
  "java.lang.Throwable#printStackTrace()V": [TO_STRING, "java.lang.Throwable#getCause()Ljava/lang/Throwable;"],
  "java.lang.Throwable#printStackTrace(Ljava/io/PrintStream;)V": [TO_STRING, "java.lang.Throwable#getCause()Ljava/lang/Throwable;"],
  "java.lang.Throwable#printStackTrace(Ljava/io/PrintWriter;)V": [TO_STRING, "java.lang.Throwable#getCause()Ljava/lang/Throwable;"],
};
/**
 * The JDK superclasses and interfaces of the JDK classes that Xerces classes extend, as far as a call the
 * required code makes is declared on them, so that a call on Throwable or on a SAX interface resolves in a
 * Xerces subclass. Every chain ends at java.lang.Object without being listed (supers below).
 */
const JDK_SUPERS: Readonly<Record<string, readonly string[]>> = {
  "java.lang.Exception": ["java.lang.Throwable"],
  "java.lang.RuntimeException": ["java.lang.Exception"],
  "java.lang.IllegalArgumentException": ["java.lang.RuntimeException"],
  "java.lang.Error": ["java.lang.Throwable"],
  "java.io.IOException": ["java.lang.Exception"],
  "org.xml.sax.SAXException": ["java.lang.Exception"],
  "org.xml.sax.SAXParseException": ["org.xml.sax.SAXException"],
  "org.xml.sax.helpers.DefaultHandler": ["org.xml.sax.EntityResolver", "org.xml.sax.DTDHandler", "org.xml.sax.ContentHandler", "org.xml.sax.ErrorHandler"],
  "org.xml.sax.helpers.XMLFilterImpl": ["org.xml.sax.XMLFilter", "org.xml.sax.XMLReader", "org.xml.sax.EntityResolver", "org.xml.sax.DTDHandler", "org.xml.sax.ContentHandler", "org.xml.sax.ErrorHandler"],
  "org.xml.sax.XMLFilter": ["org.xml.sax.XMLReader"],
  "org.xml.sax.helpers.LocatorImpl": ["org.xml.sax.Locator"],
  "org.xml.sax.ext.Locator2": ["org.xml.sax.Locator"],
};

export interface SaxRequired {
  /** class -> member keys ("name(desc)ret" for methods, "name:desc" for fields), sorted; slice members only. */
  members: Map<string, string[]>;
  /** class -> the methods the parse ran (oracle/sax-touched.json). */
  ran: Map<string, string[]>;
}

/** What step 2 needs: the SAX parse. */
export const saxRequired = (): SaxRequired => required("sax-touched.json");
/** What step 3 needs: ADL's DOM parse and its calls on the Document (scripts/dom-touched.ts). */
export const domRequired = (): SaxRequired => required("dom-touched.json");

function required(trace: string): SaxRequired {
  const touched = (JSON.parse(readFileSync(new URL(`../oracle/${trace}`, import.meta.url), "utf8")) as { executed: Record<string, string[]> }).executed;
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
      if (!ci) {
        for (const s of JDK_SUPERS[x] ?? []) walk(s);
        return;
      }
      walk(ci.superName === null ? null : dots(ci.superName));
      for (const i of ci.interfaces) walk(dots(i));
    };
    walk(c);
    // Every class is an Object, whichever JDK class ends its chain within the slice.
    if (!out.includes(OBJECT)) out.push(OBJECT);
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
  /** A virtual call on a JDK owner, "owner#signature", and the calls the JDK's body makes in turn. */
  const jdkCall = (k: string): void => {
    if (virtual.has(k)) return;
    const h = k.indexOf("#");
    virtual.set(k, [k.slice(0, h), k.slice(h + 1)]);
    for (const n of JDK_CALLBACKS[k] ?? []) jdkCall(n);
  };
  for (;;) {
    while (work.length > 0) {
      const [c, sig] = work.pop()!;
      const ci = info.get(c);
      if (!ci) continue;
      initialize(c);
      const m = ci.methods.find((mm) => mm.name + mm.descriptor === sig);
      if (!m || m.code === null) continue;
      const code = decode(m.code);
      for (const [at, ins] of code.entries()) {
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
        if (!info.has(owner) && r.kind !== "field") {
          // A call on a JDK owner: an instance call is virtual, resolved in the Xerces classes that override it;
          // and the JDK's body calls back (JDK_CALLBACKS), static calls too (String.valueOf).
          const k = `${owner}#${r.name}${r.descriptor}`;
          // Object.clone is an array's where the instruction before reads a field of an array type (the 14 of the
          // SAX parse are a getstatic String[], #119). On `this` (aload_0) it is the class's own, and runs the
          // override of any subclass: NodeImpl.cloneNode's. Any other receiver is refused, to be looked at.
          if (k === ARRAY_CLONE) {
            const before = code[at - 1];
            const field = before?.cp === undefined ? null : ci.pool.memberRef(before.cp);
            if (field?.kind === "field" && field.descriptor.startsWith("[")) continue;
            if (before?.op !== ALOAD_0 || (m.access & ACC_STATIC) !== 0) throw new Error(`${c}#${sig}: a clone() whose receiver is not known`);
            virtual.set(`${c}#clone`, [c, r.name + r.descriptor]);
            continue;
          }
          if (ins.op !== OP.invokestatic && ins.op !== OP.invokespecial) jdkCall(k);
          else for (const n of JDK_CALLBACKS[k] ?? []) jdkCall(n);
        }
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
  const { members, ran } = process.argv.includes("--dom") ? domRequired() : saxRequired();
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
