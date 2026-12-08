/**
 * The Xerces slice gate (scripts/xerces-slice.ts, docs/design/cp-xml.md sections 2 and 5):
 *  - ledger/xerces-slice.json is what the RTA over the original jars gives, on the JDK model it names;
 *  - every class the original loaded from xercesImpl.jar while its Content Package validator worked through
 *    the 188 LMS test packages (oracle/xerces-loaded.json, scripts/xerces-loaded.ts) is in the slice, and every
 *    class it loaded from jdom.jar is in it or is reached only by Saxon, which the port replaces; with the
 *    verifier on, the few more it loads are only named by classes in the slice (oracle/xerces-loaded-verify.json);
 *  - each rule beyond the Joda slice's is needed: without the service lookups the JAXP route is lost, and
 *    Saxon's one call makes the three JDOM classes reachable;
 *  - no reached method reflects without a rule or a recorded reason.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildXercesSlice, serializeXercesSlice, XERCES_SLICE_PATH, XERCES_JAR, JDOM_JAR, type XercesSlice } from "../scripts/xerces-slice.ts";
import { XERCES_LOADED_PATH, XERCES_LOADED_VERIFY_PATH, XML_XSD_SHA256, type XercesLoaded } from "../scripts/xerces-loaded.ts";
import { loadModel } from "../scripts/jdk-xml-model.ts";
import { join } from "node:path";
import { readZipSync } from "../scripts/lib/zip.ts";
import { parseClass } from "../scripts/lib/classfile.ts";
import { decode } from "../scripts/lib/bytecode.ts";
import { SUITE } from "../ledger/generate.ts";

let built: XercesSlice | undefined;
const getSlice = (): XercesSlice => (built ??= buildXercesSlice());
const loaded = JSON.parse(readFileSync(XERCES_LOADED_PATH, "utf8")) as XercesLoaded;

/**
 * Classes the original loaded from jdom.jar that the slice does not hold, and why. JDOMSource (which ADL hands
 * to Saxon's Transformer) builds a DocumentReader, a SAXOutputter, only in getXMLReader and setXMLReader, and
 * the reader makes a JDOMLocator; ADL calls neither, Saxon calls getXMLReader. The test below shows that call
 * reaches all three.
 */
const SAXON_ROUTE: Readonly<Record<string, string>> = {
  "org.jdom.output.JDOMLocator": "made by SAXOutputter for the documentLocator event",
  "org.jdom.output.SAXOutputter": "the superclass of JDOMSource$DocumentReader",
  "org.jdom.transform.JDOMSource$DocumentReader": "built by JDOMSource.getXMLReader, which Saxon calls",
};
const SAXON_CALL = "javax/xml/transform/sax/SAXSource.getXMLReader:()Lorg/xml/sax/XMLReader;";

test("ledger/xerces-slice.json is current, on the JDK model it names", () => {
  const s = getSlice();
  assert.ok(readFileSync(XERCES_SLICE_PATH, "utf8") === serializeXercesSlice(s), "stale: run npm run xerces-slice");
  assert.equal(s.jdkModel, loadModel().rtJarSha256);
});

test("the oracle run is the pinned one, and every checker passed every package", () => {
  assert.equal(loaded.xmlXsd.sha256, XML_XSD_SHA256);
  assert.equal(loaded.packages, 188);
  assert.equal(loaded.xmlXsd.served, 188);
  assert.deepEqual(loaded.refused, []);
  assert.ok(loaded.flags.includes("-J-Xverify:none"));
  for (const [name, c] of Object.entries(loaded.checkers)) assert.deepEqual(c, { passed: 188, failed: 0, skipped: 0 }, name);
  assert.deepEqual(loaded.saxParserFactory, { saxParserFactory: "org.apache.xerces.jaxp.SAXParserFactoryImpl", from: XERCES_JAR });
});

test("every Xerces class the original loaded is in the slice", () => {
  const s = getSlice();
  const missing = loaded.classes[XERCES_JAR].filter((c) => !(c in s.classes));
  assert.deepEqual(missing, []);
  assert.ok(loaded.classes[XERCES_JAR].length > 250, `${loaded.classes[XERCES_JAR].length} loaded`);
});

test("every JDOM class the original loaded is in the slice or reached only by Saxon", () => {
  const s = getSlice();
  const missing = loaded.classes[JDOM_JAR].filter((c) => !(c in s.classes));
  assert.deepEqual(missing, Object.keys(SAXON_ROUTE).sort());
  const withSaxon = buildXercesSlice({ extraEntries: [SAXON_CALL] });
  for (const c of Object.keys(SAXON_ROUTE)) assert.ok(c in withSaxon.classes, `${c}: not reached even with Saxon's call`);
});

/**
 * With the verifier on, the original also loads classes the slice does not hold: the verifier checks every
 * method of a loaded class, run or not, and loads the types it must compare. Each is named, in an instruction
 * or a descriptor, by a method of a class in the slice, and no code of it runs (the run without the verifier
 * does not load it). ShadowedSymbolTable is a field type: CoreDocumentImpl's constructor, which runs, stores
 * null into a field of that type.
 */
const VERIFIER_ONLY = ["org.apache.xerces.impl.xs.psvi.ObjectList", "org.apache.xerces.util.ShadowedSymbolTable", "org.jdom.DataConversionException"];

test("with the verifier on, every extra class is only named by a class in the slice", () => {
  const s = getSlice();
  const verify = JSON.parse(readFileSync(XERCES_LOADED_VERIFY_PATH, "utf8")) as XercesLoaded;
  assert.ok(!verify.flags.includes("-J-Xverify:none"));
  const extra = [XERCES_JAR, JDOM_JAR].flatMap((j) => verify.classes[j].filter((c) => !(c in s.classes) && !(c in SAXON_ROUTE)));
  assert.deepEqual(extra.sort(), VERIFIER_ONLY);
  const slashed = new Set(VERIFIER_ONLY.map((c) => c.replace(/\./g, "/")));
  const namedBy = new Map<string, string>();
  for (const jar of [XERCES_JAR, JDOM_JAR]) {
    for (const e of readZipSync(readFileSync(join(SUITE, "lib", jar)), (n) => n.endsWith(".class"))) {
      const c = parseClass(e.data);
      if (!(c.name in s.classes)) continue;
      const note = (t: string, m: string) => namedBy.has(t) || namedBy.set(t, `${c.name}#${m}`);
      for (const m of [...c.methods, ...c.fields]) {
        for (const t of slashed) if (m.descriptor.includes(`L${t};`)) note(t, m.name);
        if (!("code" in m) || m.code === null) continue;
        for (const i of decode(m.code)) {
          if (i.cp === undefined) continue;
          const cn = c.pool.className(i.cp);
          const r = c.pool.memberRef(i.cp);
          for (const t of slashed) if (cn === t || r?.owner === t || r?.descriptor.includes(`L${t};`) === true) note(t, m.name);
        }
      }
    }
  }
  for (const t of slashed) assert.ok(namedBy.has(t), `${t}: named by no class in the slice`);
  for (const c of VERIFIER_ONLY) assert.ok(!loaded.classes[c.startsWith("org.jdom.") ? JDOM_JAR : XERCES_JAR].includes(c), `${c} loads without the verifier`);
});

test("the JAXP route needs the service lookups", () => {
  const s = getSlice();
  assert.equal(s.services["javax.xml.parsers.SAXParserFactory"], "org.apache.xerces.jaxp.SAXParserFactoryImpl");
  const impl = s.classes["org.apache.xerces.jaxp.SAXParserFactoryImpl"];
  assert.ok(impl.instantiated && impl.members.includes("<init>()V") && impl.members.includes("newSAXParser()Ljavax/xml/parsers/SAXParser;"));
  // The JDK's SAXParser.parse(InputSource, DefaultHandler) runs, and asks Xerces's SAXParserImpl for its reader.
  assert.ok(s.jdkBodies.includes("javax.xml.parsers.SAXParser#parse(Lorg/xml/sax/InputSource;Lorg/xml/sax/helpers/DefaultHandler;)V"));
  assert.ok(s.classes["org.apache.xerces.jaxp.SAXParserImpl"].members.includes("getXMLReader()Lorg/xml/sax/XMLReader;"));

  const without = buildXercesSlice({ noServices: true });
  assert.ok(!("org.apache.xerces.jaxp.SAXParserFactoryImpl" in without.classes), "the factory is in the slice without the service lookups");
  const lost = loaded.classes[XERCES_JAR].filter((c) => !(c in without.classes));
  assert.ok(lost.includes("org.apache.xerces.jaxp.SAXParserFactoryImpl") && lost.includes("org.apache.xerces.jaxp.SAXParserImpl"), `lost without the lookups: ${lost.join(", ")}`);
});

test("no reached method reflects without a rule or a reason", () => {
  const s = getSlice();
  const unmodelled = Object.entries(s.reflection).filter(([, v]) => v === "UNMODELLED");
  assert.deepEqual(unmodelled, []);
  assert.equal(s.reflection["org.jdom.input.SAXBuilder#createParser()Lorg/xml/sax/XMLReader;"], "rule");
  // JDOM's SAXBuilder reaches the JAXP route through its reflective call.
  assert.ok(s.classes["org.jdom.input.JAXPParserFactory"].members.includes("createParser(ZLjava/util/Map;Ljava/util/Map;)Lorg/xml/sax/XMLReader;"));
});

test("xercesImpl.jar's copies of rt.jar's org.w3c.dom types are not analysed; the ones rt.jar lacks are", () => {
  const s = getSlice();
  const api = new Set(loadModel().apiClasses);
  assert.ok(s.shadowed.length > 0 && s.shadowed.every((c) => api.has(c)));
  assert.ok(Object.keys(s.classes).every((c) => !api.has(c)));
  // The original loaded org.w3c.dom.ls.DocumentLS from xercesImpl.jar: rt.jar has no such class.
  assert.equal(loaded.apis["org.w3c.dom.ls.DocumentLS"], XERCES_JAR);
  assert.ok("org.w3c.dom.ls.DocumentLS" in s.classes);
});
