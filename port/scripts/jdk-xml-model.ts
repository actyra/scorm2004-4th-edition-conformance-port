/**
 * What the Xerces slice (scripts/xerces-slice.ts) needs to know of the JDK the original ran on, read from Java 8's
 * rt.jar (jre1.8.0_491, the oracle JVM) into ledger/jdk-xml-model.json, so the slice can be rebuilt where no JRE
 * is installed (CI):
 *
 *  - supers: the superclass and interfaces of every JDK class the suite's xercesImpl.jar and jdom.jar, or ADL's
 *    code (ledger/jdk-surface.json), name, and of their supertypes in turn: virtual dispatch needs to know that
 *    a Xerces ElementImpl, declared to implement org.w3c.dom.Element, is an org.w3c.dom.Node;
 *  - apiClasses: rt.jar's classes in the packages xercesImpl.jar also carries copies of (org.w3c.dom and
 *    below). The JVM loads those from rt.jar (the bootstrap loader is asked first), so the jar's copies of
 *    them never run (oracle/xerces-loaded.json: only org.w3c.dom.ls.DocumentLS, which rt.jar lacks, loads
 *    from xercesImpl.jar);
 *  - bodies: the calls made by each method with code of javax.xml.parsers.SAXParser and DocumentBuilder (and
 *    their factories), in bytecode order. Xerces's SAXParserImpl extends SAXParser and does not override
 *    parse(InputSource, DefaultHandler): the JDK's body of it runs and calls back into Xerces. Only calls are
 *    kept, as [opcode name, owner with dots, name + descriptor].
 *
 *   node --experimental-strip-types --no-warnings scripts/jdk-xml-model.ts           write the model
 *   node --experimental-strip-types --no-warnings scripts/jdk-xml-model.ts --check   exit 1 if it would change
 *
 * Needs the JRE (JAVA8_HOME, default C:\Program Files\Java\jre1.8.0_491); the model records rt.jar's SHA-256.
 */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { readZipSync } from "./lib/zip.ts";
import { parseClass, type ClassInfo } from "./lib/classfile.ts";
import { decode, OP } from "./lib/bytecode.ts";
import { SUITE } from "../ledger/generate.ts";
import { SURFACE_PATH, type Surface } from "./jdk-surface.ts";

export const JDK_XML_MODEL_PATH = fileURLToPath(new URL("../ledger/jdk-xml-model.json", import.meta.url));
const JAVA8 = process.env.JAVA8_HOME ?? "C:\\Program Files\\Java\\jre1.8.0_491";

export interface JdkXmlModel {
  format: 1;
  source: string;
  rtJarSha256: string;
  /** JDK class -> [superclass or null, ...interfaces], dotted, sorted by class. */
  supers: Record<string, (string | null)[]>;
  /** rt.jar's classes under org.w3c.dom, sorted. */
  apiClasses: string[];
  /** "owner#name(desc)" -> its calls in bytecode order: [opcode, owner, name + descriptor]. */
  bodies: Record<string, [string, string, string][]>;
}

/** The JDK classes whose method bodies are recorded. */
const BODY_CLASSES = ["javax.xml.parsers.SAXParser", "javax.xml.parsers.SAXParserFactory", "javax.xml.parsers.DocumentBuilder", "javax.xml.parsers.DocumentBuilderFactory"];
const SHADOWED_PACKAGE = "org/w3c/dom/";

const OP_NAMES: Record<number, string> = { [OP.invokevirtual]: "invokevirtual", [OP.invokespecial]: "invokespecial", [OP.invokestatic]: "invokestatic", [OP.invokeinterface]: "invokeinterface" };

export function buildModel(rtJarPath: string): JdkXmlModel {
  const rtBytes = readFileSync(rtJarPath);
  const rt = new Map<string, Uint8Array>();
  for (const e of readZipSync(rtBytes, (n) => n.endsWith(".class"))) rt.set(e.name.slice(0, -6).replace(/\//g, "."), e.data);
  const parsed = new Map<string, ClassInfo>();
  const rtClass = (n: string): ClassInfo | undefined => {
    if (!parsed.has(n)) {
      const b = rt.get(n);
      if (b === undefined) return undefined;
      parsed.set(n, parseClass(b));
    }
    return parsed.get(n);
  };

  // The JDK names the suite's two jars and ADL's code use.
  const named = new Set<string>();
  for (const jar of ["xercesImpl.jar", "jdom.jar"]) {
    for (const e of readZipSync(readFileSync(join(SUITE, "lib", jar)), (n) => n.endsWith(".class"))) {
      const c = parseClass(e.data);
      for (const r of [c.superName, ...c.interfaces, ...c.references]) if (r !== null && rt.has(r)) named.add(r);
    }
  }
  const surface = JSON.parse(readFileSync(SURFACE_PATH, "utf8")) as Surface;
  for (const k of new Set(Object.values(surface.units).flat())) {
    const owner = k.slice(0, k.indexOf(".")).replace(/\//g, ".");
    if (rt.has(owner)) named.add(owner);
  }
  for (const b of BODY_CLASSES) named.add(b);

  const supers: Record<string, (string | null)[]> = {};
  const stack = [...named];
  while (stack.length) {
    const n = stack.pop()!;
    if (n in supers) continue;
    const c = rtClass(n);
    if (c === undefined) continue;
    supers[n] = [c.superName, ...c.interfaces];
    for (const s of supers[n]) if (s !== null && !(s in supers)) stack.push(s);
  }
  const sortedSupers: Record<string, (string | null)[]> = {};
  for (const k of Object.keys(supers).sort()) sortedSupers[k] = supers[k];

  const bodies: Record<string, [string, string, string][]> = {};
  for (const b of BODY_CLASSES) {
    const c = rtClass(b)!;
    for (const m of [...c.methods].sort((x, y) => (x.name + x.descriptor < y.name + y.descriptor ? -1 : 1))) {
      if (m.code === null) continue;
      const calls: [string, string, string][] = [];
      for (const insn of decode(m.code)) {
        const op = OP_NAMES[insn.op];
        if (op === undefined || insn.cp === undefined) continue;
        const r = c.pool.memberRef(insn.cp)!;
        calls.push([op, r.owner.replace(/\//g, "."), r.name + r.descriptor]);
      }
      bodies[`${b}#${m.name}${m.descriptor}`] = calls;
    }
  }

  return {
    format: 1,
    source: "lib/rt.jar of jre1.8.0_491 (scripts/jdk-xml-model.ts)",
    rtJarSha256: createHash("sha256").update(rtBytes).digest("hex"),
    supers: sortedSupers,
    apiClasses: [...rt.keys()].filter((n) => n.startsWith(SHADOWED_PACKAGE.replace(/\//g, "."))).sort(),
    bodies,
  };
}

export function loadModel(): JdkXmlModel {
  return JSON.parse(readFileSync(JDK_XML_MODEL_PATH, "utf8")) as JdkXmlModel;
}

if (process.argv[1]?.endsWith("jdk-xml-model.ts")) {
  const text = JSON.stringify(buildModel(join(JAVA8, "lib", "rt.jar")), null, 1) + "\n";
  if (process.argv.includes("--check")) {
    if (readFileSync(JDK_XML_MODEL_PATH, "utf8") !== text) {
      console.error("ledger/jdk-xml-model.json is not what rt.jar gives: run scripts/jdk-xml-model.ts");
      process.exit(1);
    }
    console.log("ledger/jdk-xml-model.json is current");
  } else {
    writeFileSync(JDK_XML_MODEL_PATH, text);
    const m = JSON.parse(text) as JdkXmlModel;
    console.log(`wrote ledger/jdk-xml-model.json: ${Object.keys(m.supers).length} classes' supertypes, ${m.apiClasses.length} rt.jar org.w3c.dom classes, ${Object.keys(m.bodies).length} bodies`);
  }
}
