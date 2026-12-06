/**
 * The Joda-Time slice: which members of lib/joda-time-1.1.jar ADL's code can execute, by Rapid Type
 * Analysis over the original bytecode. The port translates exactly this slice (docs/design/joda-slice.md).
 *
 *   npm run joda-slice              writes ledger/joda-slice.json (deterministic)
 *   npm run joda-slice -- --check   exit 1 if ledger/joda-slice.json is not what the jars give
 *   npm run joda-slice -- --report  totals and the largest classes
 *   npm run joda-slice -- --order   translation order (dependency cycles grouped)
 *
 * Entry points: every org/joda member an ADL ledger unit refers to (ledger/jdk-surface.json). From there:
 *  - a static call, static field access or `new` initializes the declaring class and its superclasses
 *    (their <clinit>);
 *  - `new` instantiates the class; a String constant that names an org.joda class counts as instantiating
 *    it too, as Joda loads its default providers by Class.forName;
 *  - static and special calls reach the method they resolve to; a virtual or interface call reaches the
 *    override in every instantiated class that is a subtype of the declared owner, including calls
 *    declared on JDK types (Object.equals, Comparable.compareTo, ...);
 *  - JDK code that calls back into Joda objects is modelled: hash collections call hashCode and equals,
 *    sorting calls compareTo and compare, string conversion calls toString, and the oracle records an
 *    exception's message (Throwable.getMessage).
 * A field is in the slice when reached code reads or writes it. Every in-jar supertype of a class in the
 * slice is in it too (interfaces and abstract classes, needed as types).
 *
 * RTA over-approximates (it cannot see that a branch never runs), so the slice is a superset of what
 * runs. scripts/joda-loaded.ts checks it against a real run: every Joda class the JVM loads while the
 * original DateTimeValidator works through a corpus must be in the slice (oracle/joda-loaded.json).
 */
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { readZipSync } from "./lib/zip.ts";
import { memberRefKey, parseClass, type ClassInfo, type MemberInfo } from "./lib/classfile.ts";
import { decode, OP } from "./lib/bytecode.ts";
import { SUITE } from "../ledger/generate.ts";
import { SURFACE_PATH, type Surface } from "./jdk-surface.ts";

export const SLICE_PATH = fileURLToPath(new URL("../ledger/joda-slice.json", import.meta.url));
export const JODA_JAR = "joda-time-1.1.jar";

const ACC_STATIC = 0x0008;
const ACC_NATIVE = 0x0100;
const ACC_INTERFACE = 0x0200;
const ACC_ABSTRACT = 0x0400;

export interface SliceClass {
  super: string | null;
  interfaces: string[];
  interface: boolean;
  /** A `new` of it (or a Class.forName constant naming it) is reachable. */
  instantiated: boolean;
  /** Its static initializer can run. */
  initialized: boolean;
  /** Reached members: methods "name(desc)ret" as the ledger keys them, fields "name:desc". Sorted. */
  members: string[];
  /** How many members the class declares in all (methods, constructors, static initializer, fields). */
  declared: number;
  /** Bytecode instructions in the reached methods. */
  instructions: number;
  /** SHA-256 of the class file. */
  sha256: string;
  /** The non-Joda members its reached methods refer to (jdk-surface key format), sorted. */
  jdkRefs: string[];
  /**
   * The other slice classes it needs: its superclass and interfaces, and every Joda class its reached
   * methods name (member owners, `new`, casts and instanceof, array types). Sorted.
   */
  jodaDeps: string[];
}

export interface Slice {
  format: 1;
  source: string;
  /** The org/joda members ADL's code refers to, as jdk-surface keys. */
  entries: string[];
  /** The ADL ledger units those references come from. */
  entryUnits: string[];
  classes: Record<string, SliceClass>;
  /** Every non-Joda member the reached Joda code refers to (jdk-surface key format) -> reached methods using it. */
  jdkRefs: Record<string, number>;
  /**
   * The jar's non-class entries the slice can open, path -> SHA-256: every entry under a directory (at any
   * depth) that a String constant of a slice class names (`ZoneInfoProvider` opens `<dir>/ZoneInfoMap` and `<dir>/<zone
   * id>`, with `<dir>` the constant "org/joda/time/tz/data" in `DateTimeZone.getDefaultProvider`). Which
   * zone file opens depends on the host's zone, so the whole directory is in the slice. Sorted by path.
   */
  resources: Record<string, string>;
  totals: { classes: number; interfaces: number; members: number; methods: number; instructions: number; jarClasses: number; jarMethods: number; jarInstructions: number };
}

/** JDK supertypes of the JDK classes Joda's classes extend (only the ones the jar uses). */
const JDK_SUPERS: Record<string, string[]> = {
  "java.lang.IllegalArgumentException": ["java.lang.RuntimeException"],
  "java.lang.RuntimeException": ["java.lang.Exception"],
  "java.lang.Exception": ["java.lang.Throwable"],
  "java.lang.Throwable": ["java.lang.Object", "java.io.Serializable"],
  "java.security.BasicPermission": ["java.security.Permission", "java.io.Serializable"],
  "java.security.Permission": ["java.lang.Object", "java.security.Guard", "java.io.Serializable"],
};

/** JDK classes whose methods call back into the objects handed to them: [owner pattern, [declared type, signature][]]. */
const CALLBACKS: [RegExp, [string, string][]][] = [
  [/^java\/util\/(HashMap|Hashtable|HashSet|TreeMap|TreeSet|WeakHashMap|Map|Set)$/, [["java.lang.Object", "hashCode()I"], ["java.lang.Object", "equals(Ljava/lang/Object;)Z"], ["java.lang.Comparable", "compareTo(Ljava/lang/Object;)I"], ["java.util.Comparator", "compare(Ljava/lang/Object;Ljava/lang/Object;)I"]]],
  [/^java\/util\/(Arrays|Collections)$/, [["java.lang.Comparable", "compareTo(Ljava/lang/Object;)I"], ["java.util.Comparator", "compare(Ljava/lang/Object;Ljava/lang/Object;)I"]]],
  [/^java\/lang\/(StringBuffer|StringBuilder|String)$/, [["java.lang.Object", "toString()Ljava/lang/String;"]]],
];

const dots = (s: string) => s.replace(/\//g, ".");

/** SHA-256 of each class file in the jar, by class name. */
export const jodaClassHashes = new Map<string, string>();

export function loadJodaClasses(): Map<string, ClassInfo> {
  const entries = readZipSync(readFileSync(join(SUITE, "lib", JODA_JAR)), (n) => n.endsWith(".class"));
  const out = new Map<string, ClassInfo>();
  for (const e of entries) {
    const c = parseClass(e.data);
    out.set(c.name, c);
    jodaClassHashes.set(c.name, createHash("sha256").update(e.data).digest("hex"));
  }
  return out;
}

export function buildSlice(): Slice {
  const info = loadJodaClasses();
  const surface = JSON.parse(readFileSync(SURFACE_PATH, "utf8")) as Surface;
  const sig = (m: MemberInfo) => m.name + m.descriptor;
  const method = (c: string, s: string) => info.get(c)?.methods.find((m) => sig(m) === s);
  const field = (c: string, s: string) => info.get(c)?.fields.find((f) => `${f.name}:${f.descriptor}` === s);

  const supersCache = new Map<string, string[]>();
  const supers = (c: string): string[] => {
    const hit = supersCache.get(c);
    if (hit) return hit;
    const out: string[] = [];
    const stack = [c];
    while (stack.length) {
      const x = stack.pop()!;
      if (out.includes(x)) continue;
      out.push(x);
      const i = info.get(x);
      if (i) stack.push(...(i.superName ? [i.superName] : []), ...i.interfaces);
      else stack.push(...(JDK_SUPERS[x] ?? []));
    }
    supersCache.set(c, out);
    return out;
  };
  /** The class whose method a call on c with signature s executes (walking up superclasses), if it has code. */
  const resolve = (c: string, s: string): string | null => {
    for (let x: string | null = c; x !== null && info.has(x); x = info.get(x)!.superName) {
      const m = method(x, s);
      if (m && (m.access & ACC_ABSTRACT) === 0) return x;
    }
    return null;
  };
  /** The class declaring field s as seen from c (superclasses, then interfaces for constants). */
  const fieldOwner = (c: string, s: string): string | null => {
    for (const x of supers(c)) if (field(x, s)) return x;
    return null;
  };

  const reached = new Set<string>(); // "cls#sig"
  const reachedFields = new Set<string>(); // "cls#name:desc"
  const instantiated = new Set<string>();
  const initialized = new Set<string>();
  const virtualCalls: { cls: string; sig: string }[] = [];
  const virtualSeen = new Set<string>();
  const jdkRefs = new Map<string, number>();
  const classJdkRefs = new Map<string, Set<string>>();
  const classJodaDeps = new Map<string, Set<string>>();
  const dep = (from: string, to: string) => {
    if (from === to) return;
    if (!classJodaDeps.has(from)) classJodaDeps.set(from, new Set());
    classJodaDeps.get(from)!.add(to);
  };
  const work: [string, string][] = [];

  const reach = (c: string, s: string) => {
    const k = c + "#" + s;
    if (reached.has(k)) return;
    reached.add(k);
    work.push([c, s]);
  };
  const dispatch = (declared: string, s: string, only?: string) => {
    for (const c of only !== undefined ? [only] : [...instantiated]) {
      if (!supers(c).includes(declared)) continue;
      const r = resolve(c, s);
      if (r) reach(r, s);
    }
  };
  const virtual = (declared: string, s: string) => {
    const k = declared + "#" + s;
    if (virtualSeen.has(k)) return;
    virtualSeen.add(k);
    virtualCalls.push({ cls: declared, sig: s });
    dispatch(declared, s);
  };
  const init = (c: string) => {
    for (let x: string | null = c; x !== null && info.has(x); x = info.get(x)!.superName) {
      if (initialized.has(x)) continue;
      initialized.add(x);
      if (method(x, "<clinit>()V")) reach(x, "<clinit>()V");
    }
  };
  const instantiate = (c: string) => {
    if (instantiated.has(c) || !info.has(c)) return;
    instantiated.add(c);
    init(c);
    for (const v of virtualCalls) dispatch(v.cls, v.sig, c);
  };

  const entries = [...new Set(Object.values(surface.units).flat().filter((k) => k.startsWith("org/joda/")))].sort();
  const entryUnits = Object.keys(surface.units).filter((id) => surface.units[id].some((k) => k.startsWith("org/joda/"))).sort();
  for (const key of entries) {
    const dot = key.indexOf(".");
    const colon = key.indexOf(":", dot);
    const owner = dots(key.slice(0, dot));
    const name = key.slice(dot + 1, colon);
    const desc = key.slice(colon + 1);
    if (!desc.startsWith("(")) {
      const o = fieldOwner(owner, `${name}:${desc}`);
      if (o === null) throw new Error(`entry ${key}: no such field`);
      reachedFields.add(`${o}#${name}:${desc}`);
      init(o);
      continue;
    }
    const s = name + desc;
    if (name === "<init>") {
      instantiate(owner);
      reach(owner, s);
      continue;
    }
    const r = resolve(owner, s);
    const m = r === null ? undefined : method(r, s);
    if (m !== undefined && (m.access & ACC_STATIC) !== 0) {
      init(r!);
      reach(r!, s);
    } else virtual(owner, s);
  }
  virtual("java.lang.Throwable", "getMessage()Ljava/lang/String;");

  while (work.length) {
    const [c, s] = work.pop()!;
    const cls = info.get(c)!;
    const m = method(c, s)!;
    if (m.code === null) continue;
    for (const insn of decode(m.code)) {
      if (insn.cp === undefined) continue;
      const op = insn.op;
      if (op === OP.ldc || op === OP.ldc_w) {
        const str = cls.pool.string(insn.cp);
        if (str !== undefined && info.has(str)) instantiate(str);
        continue;
      }
      if (op === OP.new || op === OP.checkcast || op === OP.instanceof || op === OP.anewarray) {
        const n = cls.pool.className(insn.cp)!.replace(/^\[+L?|;$/g, "");
        if (n.startsWith("org/joda/")) {
          dep(c, dots(n));
          if (op === OP.new) instantiate(dots(n));
        }
        continue;
      }
      const isField = op === OP.getstatic || op === OP.putstatic || op === OP.getfield || op === OP.putfield;
      const isCall = op === OP.invokevirtual || op === OP.invokespecial || op === OP.invokestatic || op === OP.invokeinterface;
      if (!isField && !isCall) continue;
      const ref = cls.pool.memberRef(insn.cp)!;
      if (!ref.owner.startsWith("org/joda/")) {
        const k = memberRefKey(ref);
        jdkRefs.set(k, (jdkRefs.get(k) ?? 0) + 1);
        if (!classJdkRefs.has(c)) classJdkRefs.set(c, new Set());
        classJdkRefs.get(c)!.add(k);
        if (op === OP.invokevirtual || op === OP.invokeinterface) virtual(dots(ref.owner.replace(/^\[.*/, "java/lang/Object")), ref.name + ref.descriptor);
        for (const [re, cbs] of CALLBACKS) if (re.test(ref.owner)) for (const [d, cs] of cbs) virtual(d, cs);
        continue;
      }
      const owner = dots(ref.owner);
      dep(c, owner);
      if (isField) {
        const fs = `${ref.name}:${ref.descriptor}`;
        const o = fieldOwner(owner, fs);
        if (o === null) throw new Error(`${c}#${s}: no field ${owner}.${fs}`);
        reachedFields.add(`${o}#${fs}`);
        if (op === OP.getstatic || op === OP.putstatic) init(o);
        continue;
      }
      const ms = ref.name + ref.descriptor;
      if (op === OP.invokestatic) {
        const r = resolve(owner, ms);
        if (r === null) throw new Error(`${c}#${s}: no static ${owner}.${ms}`);
        init(r);
        reach(r, ms);
      } else if (op === OP.invokespecial) {
        const r = resolve(owner, ms);
        if (r === null) throw new Error(`${c}#${s}: no method for invokespecial ${owner}.${ms}`);
        reach(r, ms);
      } else virtual(owner, ms);
    }
  }

  // Classes in the slice: those with reached members or that are initialized or instantiated, and all
  // their in-jar supertypes.
  const members = new Map<string, Set<string>>();
  const add = (c: string, k: string) => {
    if (!members.has(c)) members.set(c, new Set());
    members.get(c)!.add(k);
  };
  for (const k of reached) add(k.slice(0, k.indexOf("#")), k.slice(k.indexOf("#") + 1));
  for (const k of reachedFields) add(k.slice(0, k.indexOf("#")), k.slice(k.indexOf("#") + 1));
  const inSlice = new Set<string>([...members.keys(), ...instantiated, ...initialized]);
  for (const c of [...inSlice]) for (const x of supers(c)) if (info.has(x)) inSlice.add(x);

  const insnCount = (m: MemberInfo) => (m.code === null ? 0 : decode(m.code).length);
  const classes: Record<string, SliceClass> = {};
  let nMembers = 0;
  let nMethods = 0;
  let nInsns = 0;
  for (const c of [...inSlice].sort()) {
    const i = info.get(c)!;
    const ms = [...(members.get(c) ?? [])].sort();
    const insns = ms.filter((k) => k.includes("(")).reduce((a, k) => a + insnCount(method(c, k)!), 0);
    classes[c] = {
      super: i.superName,
      interfaces: i.interfaces,
      interface: (i.access & ACC_INTERFACE) !== 0,
      instantiated: instantiated.has(c),
      initialized: initialized.has(c),
      members: ms,
      declared: i.methods.length + i.fields.length,
      instructions: insns,
      sha256: jodaClassHashes.get(c)!,
      jdkRefs: [...(classJdkRefs.get(c) ?? [])].sort(),
      jodaDeps: [...new Set([...(classJodaDeps.get(c) ?? []), ...(i.superName && info.has(i.superName) ? [i.superName] : []), ...i.interfaces.filter((x) => info.has(x))])].filter((x) => x !== c && inSlice.has(x)).sort(),
    };
    nMembers += ms.length;
    nMethods += ms.filter((k) => k.includes("(")).length;
    nInsns += insns;
  }
  const allMethods = [...info.values()].flatMap((i) => i.methods);
  const dirs = new Set<string>();
  for (const c of Object.keys(classes)) for (const s of info.get(c)!.strings) dirs.add(s.replace(/\/$/, "") + "/");
  const resources: Record<string, string> = {};
  const files = readZipSync(readFileSync(join(SUITE, "lib", JODA_JAR)), (n) => !n.endsWith(".class") && !n.endsWith("/"));
  for (const file of files.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))) {
    if ([...dirs].some((d) => d.length > 1 && file.name.startsWith(d))) resources[file.name] = createHash("sha256").update(file.data).digest("hex");
  }
  const sortedRefs: Record<string, number> = {};
  for (const k of [...jdkRefs.keys()].sort()) sortedRefs[k] = jdkRefs.get(k)!;
  return {
    format: 1,
    source: `RTA over lib/${JODA_JAR} from the org/joda references in ledger/jdk-surface.json (scripts/joda-slice.ts)`,
    entries,
    entryUnits,
    classes,
    jdkRefs: sortedRefs,
    resources,
    totals: {
      classes: Object.keys(classes).length,
      interfaces: Object.values(classes).filter((x) => x.interface).length,
      members: nMembers,
      methods: nMethods,
      instructions: nInsns,
      jarClasses: info.size,
      jarMethods: allMethods.length,
      jarInstructions: allMethods.reduce((a, m) => a + insnCount(m), 0),
    },
  };
}

/** Methods marked native or abstract never reach the work list body; listed for the report. */
export function nativeMembers(slice: Slice): string[] {
  const info = loadJodaClasses();
  const out: string[] = [];
  for (const [c, x] of Object.entries(slice.classes))
    for (const k of x.members) {
      const m = info.get(c)!.methods.find((mm) => mm.name + mm.descriptor === k);
      if (m && (m.access & ACC_NATIVE) !== 0) out.push(`${c}#${k}`);
    }
  return out;
}

export function serializeSlice(s: Slice): string {
  return JSON.stringify(s, null, 1) + "\n";
}

/**
 * Translation order: the strongly connected components of the jodaDeps graph (Tarjan), each listed after
 * every component it depends on. A component of several classes is a cycle; its classes are translated
 * together.
 */
export function translationOrder(slice: Slice): string[][] {
  const index = new Map<string, number>();
  const low = new Map<string, number>();
  const stack: string[] = [];
  const onStack = new Set<string>();
  const out: string[][] = [];
  let next = 0;
  const visit = (v: string) => {
    index.set(v, next);
    low.set(v, next);
    next++;
    stack.push(v);
    onStack.add(v);
    for (const w of slice.classes[v].jodaDeps) {
      if (!index.has(w)) {
        visit(w);
        low.set(v, Math.min(low.get(v)!, low.get(w)!));
      } else if (onStack.has(w)) low.set(v, Math.min(low.get(v)!, index.get(w)!));
    }
    if (low.get(v) === index.get(v)) {
      const comp: string[] = [];
      let w: string;
      do {
        w = stack.pop()!;
        onStack.delete(w);
        comp.push(w);
      } while (w !== v);
      // Inside a cycle only extends/implements must be ready when a module loads (other references
      // resolve at call time), so order by inheritance depth within the slice, then by name.
      const depth = (n: string): number => {
        const k = slice.classes[n];
        const ups = [k.super, ...k.interfaces].filter((x): x is string => x !== null && x in slice.classes);
        return ups.length === 0 ? 0 : 1 + Math.max(...ups.map(depth));
      };
      out.push(comp.sort((a, b) => depth(a) - depth(b) || (a < b ? -1 : a > b ? 1 : 0)));
    }
  };
  for (const v of Object.keys(slice.classes).sort()) if (!index.has(v)) visit(v);
  return out; // Tarjan emits a component only after all components it reaches: dependencies first
}

if (process.argv[1]?.endsWith("joda-slice.ts")) {
  const s = buildSlice();
  const text = serializeSlice(s);
  if (process.argv.includes("--check")) {
    if (readFileSync(SLICE_PATH, "utf8") !== text) {
      console.error("ledger/joda-slice.json is stale: run npm run joda-slice");
      process.exit(1);
    }
    console.log(`ledger/joda-slice.json is current (${s.totals.classes} classes, ${s.totals.members} members)`);
  } else if (process.argv.includes("--order")) {
    const order = translationOrder(s);
    order.forEach((comp, k) => {
      const insns = comp.reduce((a, c) => a + s.classes[c].instructions, 0);
      console.log(`${String(k + 1).padStart(3)}. [${comp.length} class${comp.length === 1 ? "" : "es"}, ${insns} insns] ${comp.map((c) => c.replace("org.joda.time.", "")).join(", ")}`);
    });
  } else if (process.argv.includes("--report")) {
    console.log(s.totals);
    console.log("native members:", nativeMembers(s));
    const rows = Object.entries(s.classes).sort((a, b) => b[1].instructions - a[1].instructions).slice(0, 25);
    for (const [c, x] of rows) console.log(`  ${String(x.instructions).padStart(5)}  ${String(x.members.length).padStart(3)}/${String(x.declared).padEnd(3)}  ${c}`);
  } else {
    writeFileSync(SLICE_PATH, text);
    console.log("wrote ledger/joda-slice.json", s.totals);
  }
}
