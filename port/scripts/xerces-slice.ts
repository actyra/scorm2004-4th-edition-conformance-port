/**
 * The Xerces slice: which members of lib/xercesImpl.jar (Xerces-J 2.1.0) the port's Content Package test can
 * execute, by Rapid Type Analysis over the original bytecode (scripts/lib/rta.ts; docs/design/cp-xml.md
 * sections 2 and 5). The port translates this slice. lib/jdom.jar is analysed with it and reported apart: the
 * port shims JDOM (cp-xml.md section 4), and the shim makes the same calls into Xerces that JDOM made, so
 * JDOM's code is a route into Xerces; its reached members are also the members the shim must cover.
 *
 *   npm run xerces-slice              writes ledger/xerces-slice.json (deterministic)
 *   npm run xerces-slice -- --check   exit 1 if ledger/xerces-slice.json is not what the jars give
 *   npm run xerces-slice -- --report  totals and the largest classes
 *
 * Entry points: every member ADL's code refers to (ledger/jdk-surface.json) on a Xerces or JDOM class, or on
 * the JDK's XML API types through which ADL reaches Xerces objects: javax.xml.parsers, org.xml.sax and
 * org.w3c.dom. Saxon is not an entry: the port replaces it (cp-xml.md, S1), so its parses never run on the
 * port's Xerces.
 *
 * The rules beyond the Joda slice's, each with its source:
 *  - A String constant naming a Xerces class runs its no-argument constructor: ObjectFactory.createObject
 *    makes the parser configuration and its components by newInstance().
 *  - Service lookups: the JDK's SAXParserFactory.newInstance(), DocumentBuilderFactory.newInstance() and
 *    XMLReaderFactory.createXMLReader() find the class named in the jar's META-INF/services entry and run its
 *    no-argument constructor. oracle/xerces-loaded.json shows the original got Xerces's SAXParserFactoryImpl
 *    from xercesImpl.jar this way.
 *  - JDK bodies (ledger/jdk-xml-model.json, from Java 8's rt.jar): javax.xml.parsers.SAXParser's
 *    parse(InputSource, DefaultHandler), which Xerces's SAXParserImpl does not override, calls getXMLReader()
 *    and the reader's set*Handler and parse; it is followed as code.
 *  - JDOM's reflection (REFLECTION below, each read from jdom.jar's bytecode).
 *  - The JDK's supertypes from the model; xercesImpl.jar's copies of org.w3c.dom types that rt.jar also has
 *    are not analysed: the JVM loads rt.jar's.
 *
 * Every reached method that reflects (Class.forName, Class.newInstance, Constructor.newInstance,
 * Method.invoke) is listed in the slice's "reflection" with how it is handled, so one with no rule shows.
 */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { readZipSync } from "./lib/zip.ts";
import { parseClass, type ClassInfo, type MemberInfo } from "./lib/classfile.ts";
import { decode, OP } from "./lib/bytecode.ts";
import { rta, type RtaActions } from "./lib/rta.ts";
import { SUITE } from "../ledger/generate.ts";
import { SURFACE_PATH, type Surface } from "./jdk-surface.ts";
import { loadModel } from "./jdk-xml-model.ts";

export const XERCES_SLICE_PATH = fileURLToPath(new URL("../ledger/xerces-slice.json", import.meta.url));
export const XERCES_JAR = "xercesImpl.jar";
export const JDOM_JAR = "jdom.jar";

const ACC_INTERFACE = 0x0200;

/** The JDK API packages whose members ADL calls on Xerces objects. */
const API_ENTRY = /^(javax\/xml\/parsers\/|org\/xml\/sax\/|org\/w3c\/dom\/)/;

/** As the Joda slice: JDK classes whose methods call back into the objects handed to them. */
const CALLBACKS: [RegExp, [string, string][]][] = [
  [/^java\/util\/(HashMap|Hashtable|HashSet|TreeMap|TreeSet|WeakHashMap|Map|Set)$/, [["java.lang.Object", "hashCode()I"], ["java.lang.Object", "equals(Ljava/lang/Object;)Z"], ["java.lang.Comparable", "compareTo(Ljava/lang/Object;)I"], ["java.util.Comparator", "compare(Ljava/lang/Object;Ljava/lang/Object;)I"]]],
  [/^java\/util\/(Arrays|Collections)$/, [["java.lang.Comparable", "compareTo(Ljava/lang/Object;)I"], ["java.util.Comparator", "compare(Ljava/lang/Object;Ljava/lang/Object;)I"]]],
  [/^java\/lang\/(StringBuffer|StringBuilder|String)$/, [["java.lang.Object", "toString()Ljava/lang/String;"]]],
  // AccessController.doPrivileged runs the action it is given. Missed until #93: the JDI record of the SAX parse
  // (oracle/sax-touched.json) showed SecuritySupport12's four actions run, and the slice did not hold them.
  [/^java\/security\/AccessController$/, [["java.security.PrivilegedAction", "run()Ljava/lang/Object;"], ["java.security.PrivilegedExceptionAction", "run()Ljava/lang/Object;"]]],
  // An InputStreamReader reads its InputStream through Java 8's StreamDecoder, which calls read(byte[], int,
  // int), available() and close() on it. Missed until #114: XMLEntityManager.createReader hands it a
  // RewindableInputStream, whose available() the slice did not hold (the port's InputStreamReader, #110, calls it).
  [/^java\/io\/InputStreamReader$/, [["java.io.InputStream", "read([BII)I"], ["java.io.InputStream", "available()I"], ["java.io.InputStream", "close()V"]]],
];

/** JDK methods that make the class a META-INF/services entry names, and that entry. */
const SERVICE_LOOKUPS: Record<string, string> = {
  "javax.xml.parsers.SAXParserFactory#newInstance()Ljavax/xml/parsers/SAXParserFactory;": "javax.xml.parsers.SAXParserFactory",
  "javax.xml.parsers.DocumentBuilderFactory#newInstance()Ljavax/xml/parsers/DocumentBuilderFactory;": "javax.xml.parsers.DocumentBuilderFactory",
  "org.xml.sax.helpers.XMLReaderFactory#createXMLReader()Lorg/xml/sax/XMLReader;": "org.xml.sax.driver",
};

/**
 * JDOM's reflective calls, method -> what it does, as its bytecode shows (Class.forName of a constant, then
 * getMethod and invoke):
 *  - SAXBuilder.createParser: Class.forName("org.jdom.input.JAXPParserFactory").getMethod("createParser", ...)
 *    .invoke(null, ...), a static call;
 *  - SAXOutputter.createParser: Class.forName("javax.xml.parsers.SAXParserFactory"), then by reflection
 *    newInstance(), newSAXParser() and getXMLReader();
 *  - XPath.newInstance: the class named by the property org.jdom.xpath.class or the constant
 *    "org.jdom.xpath.JaxenXPath", constructed with the expression (getConstructor(String)).
 */
const REFLECTION: Record<string, (a: RtaActions) => void> = {
  "org.jdom.input.SAXBuilder#createParser()Lorg/xml/sax/XMLReader;": (a) => a.callStatic("org.jdom.input.JAXPParserFactory", "createParser(ZLjava/util/Map;Ljava/util/Map;)Lorg/xml/sax/XMLReader;"),
  "org.jdom.output.SAXOutputter#createParser()Lorg/xml/sax/XMLReader;": (a) => {
    a.callStatic("javax.xml.parsers.SAXParserFactory", "newInstance()Ljavax/xml/parsers/SAXParserFactory;");
    a.virtual("javax.xml.parsers.SAXParserFactory", "newSAXParser()Ljavax/xml/parsers/SAXParser;");
    a.virtual("javax.xml.parsers.SAXParser", "getXMLReader()Lorg/xml/sax/XMLReader;");
  },
  "org.jdom.xpath.XPath#newInstance(Ljava/lang/String;)Lorg/jdom/xpath/XPath;": (a) => {
    a.instantiate("org.jdom.xpath.JaxenXPath");
    a.reach("org.jdom.xpath.JaxenXPath", "<init>(Ljava/lang/String;)V");
  },
};

/**
 * Reached methods that reflect without making an analysed class run: why no rule is needed. A reached
 * reflecting method in neither list fails the build.
 */
const REFLECTION_NO_RULE: Record<string, string> = {
  "org.jdom.input.SAXBuilder#class$(Ljava/lang/String;)Ljava/lang/Class;": "javac's helper for a class literal (Class.forName of its argument); the literals are java.util.Map",
  "org.jdom.output.SAXOutputter#class$(Ljava/lang/String;)Ljava/lang/Class;": "javac's helper for a class literal",
  "org.jdom.xpath.XPath#class$(Ljava/lang/String;)Ljava/lang/Class;": "javac's helper for a class literal",
  "org.jdom.JDOMException#getNestedException(Ljava/lang/Throwable;Ljava/lang/String;Ljava/lang/String;)Ljava/lang/Throwable;": "calls a getter by name on a JDK exception class (getException, getRootCause and the like), only to find a cause for a message",
  "org.apache.xerces.impl.xs.XMLSchemaLoader#class$(Ljava/lang/String;)Ljava/lang/Class;": "javac's helper for a class literal; its one literal is java.lang.Object (processJAXPSchemaSource)",
  "org.apache.xerces.util.SecuritySupport#<clinit>()V": "Class.forName(\"java.security.AccessController\") only tests for Java 2; then a plain new SecuritySupport12(), which the analysis follows",
  "org.jdom.output.Format#class$(Ljava/lang/String;)Ljava/lang/Class;": "javac's helper for a class literal; its literal is java.lang.String (Format$DefaultEscapeStrategy)",
  "org.jdom.output.Format$DefaultEscapeStrategy#<init>(Lorg/jdom/output/Format;Ljava/lang/String;)V": "reflects on java.nio.charset.Charset and CharsetEncoder (forName, newEncoder) to test encodability: JDK classes",
  "org.jdom.output.Format$DefaultEscapeStrategy#shouldEscape(C)Z": "invokes the CharsetEncoder.canEncode found by its constructor: a JDK method",
};

export interface XercesSliceClass {
  jar: string;
  super: string | null;
  interfaces: string[];
  interface: boolean;
  instantiated: boolean;
  initialized: boolean;
  members: string[];
  declared: number;
  instructions: number;
  sha256: string;
  jdkRefs: string[];
  /** The other analysed classes (either jar) it needs. */
  deps: string[];
}

export interface XercesSlice {
  format: 1;
  source: string;
  /** rt.jar's SHA-256, from ledger/jdk-xml-model.json. */
  jdkModel: string;
  entries: string[];
  entryUnits: string[];
  /** The services entries the lookups used: service -> class. */
  services: Record<string, string>;
  /** xercesImpl.jar classes not analysed because rt.jar's copy loads instead. */
  shadowed: string[];
  /** JDK bodies followed. */
  jdkBodies: string[];
  /** Reached methods that reflect: method -> "rule" or the reason none is needed. */
  reflection: Record<string, string>;
  classes: Record<string, XercesSliceClass>;
  jdkRefs: Record<string, number>;
  /**
   * The xercesImpl.jar resources the slice can open, path -> SHA-256: each non-class entry whose path is a
   * String constant of a slice class from that jar, either as written or as a ResourceBundle base name
   * (dots to slashes, plus ".properties"; Xerces ships base bundles only). Joda's rule names directories
   * (scripts/joda-slice.ts); Xerces opens its message bundles by base name (XMLMessageFormatter's
   * "org.apache.xerces.impl.msg.XMLMessages").
   */
  resources: Record<string, string>;
  totals: Record<string, { classes: number; interfaces: number; members: number; methods: number; instructions: number; jarClasses: number; jarInstructions: number }>;
}

const REFLECTING = /^java\/lang\/(Class\.(forName|newInstance)|reflect\/(Method\.invoke|Constructor\.newInstance))$/;

/**
 * The slice. For tests only: extraEntries adds entry points, and noServices turns the service lookups off,
 * to show what each changes.
 */
/**
 * The classes the slice analyses, by dotted name: xercesImpl.jar's and jdom.jar's, without the API types
 * rt.jar also has (section 2 "Shadowed types"). A reference to any other class is a JDK reference.
 */
export function loadXercesClasses(): Map<string, ClassInfo> {
  const shadowed = new Set(loadModel().apiClasses);
  const out = new Map<string, ClassInfo>();
  for (const jar of [XERCES_JAR, JDOM_JAR]) {
    for (const e of readZipSync(readFileSync(join(SUITE, "lib", jar)), (n) => n.endsWith(".class"))) {
      const c = parseClass(e.data);
      if (!shadowed.has(c.name)) out.set(c.name, c);
    }
  }
  return out;
}

export function buildXercesSlice(opts: { extraEntries?: string[]; noServices?: boolean } = {}): XercesSlice {
  const model = loadModel();
  const shadowed = new Set(model.apiClasses);
  const info = new Map<string, ClassInfo>();
  const jarOf = new Map<string, string>();
  const hashes = new Map<string, string>();
  const services: Record<string, string> = {};
  const shadowedHere: string[] = [];
  /** xercesImpl.jar's non-class files, path -> SHA-256 (the candidates for resources, below). */
  const xercesFiles = new Map<string, string>();
  for (const jar of [XERCES_JAR, JDOM_JAR]) {
    for (const e of readZipSync(readFileSync(join(SUITE, "lib", jar)), () => true)) {
      if (jar === XERCES_JAR && e.name.startsWith("META-INF/services/")) {
        const first = new TextDecoder().decode(e.data).split(/\r?\n/).map((l) => l.trim()).find((l) => l !== "" && !l.startsWith("#"));
        if (first !== undefined) services[e.name.slice("META-INF/services/".length)] = first;
      }
      if (jar === XERCES_JAR && !e.name.endsWith(".class") && !e.name.endsWith("/")) xercesFiles.set(e.name, createHash("sha256").update(e.data).digest("hex"));
      if (!e.name.endsWith(".class")) continue;
      const c = parseClass(e.data);
      if (shadowed.has(c.name)) {
        shadowedHere.push(c.name);
        continue;
      }
      info.set(c.name, c);
      jarOf.set(c.name, jar);
      hashes.set(c.name, createHash("sha256").update(e.data).digest("hex"));
    }
  }

  const surface = JSON.parse(readFileSync(SURFACE_PATH, "utf8")) as Surface;
  const isEntry = (k: string) => info.has(k.slice(0, k.indexOf(".")).replace(/\//g, ".")) || API_ENTRY.test(k);
  const entries = [...new Set([...Object.values(surface.units).flat().filter(isEntry), ...(opts.extraEntries ?? [])])].sort();
  const entryUnits = Object.keys(surface.units).filter((id) => surface.units[id].some(isEntry)).sort();

  const r = rta({
    info,
    jdkSupers: (c) => model.supers[c],
    callbacks: CALLBACKS,
    rootVirtuals: [["java.lang.Throwable", "getMessage()Ljava/lang/String;"]],
    entries,
    namedConstructor: true,
    jdkBodies: model.bodies,
    onCall(owner, sig, a) {
      const service = SERVICE_LOOKUPS[`${owner}#${sig}`];
      if (service === undefined || opts.noServices === true) return;
      const impl = services[service];
      if (impl === undefined || !info.has(impl)) return;
      a.instantiate(impl);
      a.reach(impl, "<init>()V");
    },
    onReach(cls, sig, a) {
      REFLECTION[`${cls}#${sig}`]?.(a);
    },
  });

  // The members of each class, and the classes: reached, initialized or instantiated, and their in-jar supertypes.
  const members = new Map<string, Set<string>>();
  const add = (c: string, k: string) => {
    if (!members.has(c)) members.set(c, new Set());
    members.get(c)!.add(k);
  };
  for (const k of r.reached) add(k.slice(0, k.indexOf("#")), k.slice(k.indexOf("#") + 1));
  for (const k of r.reachedFields) add(k.slice(0, k.indexOf("#")), k.slice(k.indexOf("#") + 1));
  const inSlice = new Set<string>([...members.keys(), ...r.instantiated, ...r.initialized]);
  // Type only: a class reached code names (new, checkcast, instanceof, an array of it, a member owner) is
  // needed as a type even when nothing of it runs: a translated cast to XMLGrammarPool needs the interface.
  // The JVM loads it too, to resolve the cast or make the array class (oracle/xerces-loaded.json).
  const typeOnly = new Set<string>();
  for (const ds of r.classDeps.values()) for (const d of ds) if (!inSlice.has(d)) typeOnly.add(d);
  for (const d of typeOnly) inSlice.add(d);
  for (const c of [...inSlice]) for (const x of r.supers(c)) if (info.has(x)) inSlice.add(x);

  // Reflection in reached methods.
  const reflection: Record<string, string> = {};
  for (const k of [...r.reached].sort()) {
    const [c, s] = [k.slice(0, k.indexOf("#")), k.slice(k.indexOf("#") + 1)];
    const m = r.method(c, s)!;
    if (m.code === null) continue;
    const cls = info.get(c)!;
    const reflects = decode(m.code).some((i) => i.cp !== undefined && (i.op === OP.invokestatic || i.op === OP.invokevirtual) && REFLECTING.test(`${cls.pool.memberRef(i.cp)?.owner}.${cls.pool.memberRef(i.cp)?.name}`));
    if (!reflects) continue;
    if (k in REFLECTION) reflection[k] = "rule";
    else if (k in REFLECTION_NO_RULE) reflection[k] = REFLECTION_NO_RULE[k];
    else if (cls.strings.some((x) => info.has(x))) reflection[k] = "names analysed classes by String constants (the constructor rule)";
    else reflection[k] = "UNMODELLED";
  }

  const insnCount = (m: MemberInfo) => (m.code === null ? 0 : decode(m.code).length);
  const classes: Record<string, XercesSliceClass> = {};
  const totals: XercesSlice["totals"] = {};
  for (const jar of [XERCES_JAR, JDOM_JAR]) {
    const all = [...info.values()].filter((c) => jarOf.get(c.name) === jar);
    totals[jar] = { classes: 0, interfaces: 0, members: 0, methods: 0, instructions: 0, jarClasses: all.length, jarInstructions: all.flatMap((c) => c.methods).reduce((a, m) => a + insnCount(m), 0) };
  }
  for (const c of [...inSlice].sort()) {
    const i = info.get(c)!;
    const jar = jarOf.get(c)!;
    const ms = [...(members.get(c) ?? [])].sort();
    const insns = ms.filter((k) => k.includes("(")).reduce((a, k) => a + insnCount(r.method(c, k)!), 0);
    classes[c] = {
      jar,
      super: i.superName,
      interfaces: i.interfaces,
      interface: (i.access & ACC_INTERFACE) !== 0,
      instantiated: r.instantiated.has(c),
      initialized: r.initialized.has(c),
      members: ms,
      declared: i.methods.length + i.fields.length,
      instructions: insns,
      sha256: hashes.get(c)!,
      jdkRefs: [...(r.classJdkRefs.get(c) ?? [])].sort(),
      deps: [...new Set([...(r.classDeps.get(c) ?? []), ...(i.superName && info.has(i.superName) ? [i.superName] : []), ...i.interfaces.filter((x) => info.has(x))])].filter((x) => x !== c && inSlice.has(x)).sort(),
    };
    const t = totals[jar];
    t.classes++;
    if (classes[c].interface) t.interfaces++;
    t.members += ms.length;
    t.methods += ms.filter((k) => k.includes("(")).length;
    t.instructions += insns;
  }
  const jdkRefs: Record<string, number> = {};
  for (const k of [...r.jdkRefs.keys()].sort()) jdkRefs[k] = r.jdkRefs.get(k)!;
  // The resources the slice can open (XercesSlice.resources): a slice class's String constant naming a
  // file of its jar, as a path or as a bundle base name.
  const found = new Set<string>();
  for (const c of inSlice) {
    if (jarOf.get(c) !== XERCES_JAR) continue;
    for (const s of info.get(c)!.strings) {
      for (const path of [s, s.replace(/\./g, "/") + ".properties"]) if (xercesFiles.has(path)) found.add(path);
    }
  }
  const resources: Record<string, string> = {};
  for (const path of [...found].sort()) resources[path] = xercesFiles.get(path)!;
  return {
    format: 1,
    source: `RTA over lib/${XERCES_JAR} and lib/${JDOM_JAR} from ADL's references in ledger/jdk-surface.json (scripts/xerces-slice.ts)`,
    jdkModel: model.rtJarSha256,
    entries,
    entryUnits,
    services,
    shadowed: shadowedHere.sort(),
    jdkBodies: [...r.jdkBodiesReached].sort(),
    reflection,
    classes,
    jdkRefs,
    resources,
    totals,
  };
}

export function serializeXercesSlice(s: XercesSlice): string {
  return JSON.stringify(s, null, 1) + "\n";
}

if (process.argv[1]?.endsWith("xerces-slice.ts")) {
  const s = buildXercesSlice();
  const text = serializeXercesSlice(s);
  const unmodelled = Object.entries(s.reflection).filter(([, v]) => v === "UNMODELLED");
  if (process.argv.includes("--check")) {
    if (readFileSync(XERCES_SLICE_PATH, "utf8") !== text) {
      console.error("ledger/xerces-slice.json is stale: run npm run xerces-slice");
      process.exit(1);
    }
    console.log(`ledger/xerces-slice.json is current`, s.totals);
  } else if (process.argv.includes("--report")) {
    console.log(s.totals);
    console.log("reflection:", s.reflection);
    const rows = Object.entries(s.classes).filter(([, x]) => x.jar === XERCES_JAR).sort((a, b) => b[1].instructions - a[1].instructions).slice(0, 25);
    for (const [c, x] of rows) console.log(`  ${String(x.instructions).padStart(5)}  ${String(x.members.length).padStart(3)}/${String(x.declared).padEnd(3)}  ${c}`);
  } else {
    writeFileSync(XERCES_SLICE_PATH, text);
    console.log("wrote ledger/xerces-slice.json", s.totals);
  }
  if (unmodelled.length > 0) {
    console.error("reached methods that reflect with no rule:\n  " + unmodelled.map(([k]) => k).join("\n  "));
    process.exit(1);
  }
}
