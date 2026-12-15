/**
 * Call scenarios for cp-xml.md section 6 entry 13a: org.apache.xerces.parsers' BasicParserConfiguration,
 * DTDConfiguration and StandardParserConfiguration, the parts of the parser joined and run as the parser runs
 * them. For oracle/call-oracle.js:
 *
 *   node --experimental-strip-types oracle/scenarios/xerces-parser-configurations.ts > oracle/scenarios/xerces-parser-configurations.json
 *   npm run oracle -- call oracle/scenarios/xerces-parser-configurations.json oracle/golden/xerces-parser-configurations.json
 *
 * Nothing between the configuration and its handlers is a double: the entity manager, the scanners, the DTD
 * processor and validator, the namespace binder and the error reporter are the ones the constructor makes. The
 * xniSink double is the document, DTD and content model handler, the xmlErrorHandler double the error handler and
 * the xmlEntityResolver double the entity resolver (external entities come from StringReaders, so no file or URL
 * is opened but in the scenario that says so). With "err": true every event and report is compared in order.
 *
 * Where the branches part:
 * - The constructors: StandardParserConfiguration(), and DTDConfiguration with every argument null, with a symbol
 *   table and a grammar pool, and with a parent manager that answers or refuses what the settings do not know.
 * - The names: every feature and property the three checkFeature and checkProperty methods name, set and read, one
 *   with each prefix they do not name, one with no known prefix, and null, on both classes.
 * - The handlers set before a reset (no last component yet), after it, and between two steps of a pull parse.
 * - The parses: no DTD, an internal and an external subset, validation on and off, entities, namespaces on and off,
 *   a well-formedness error with continue-after-fatal-error off and on, a validity error, a second parse on the
 *   same configuration after a good one and after a failed one.
 * - Each exception kind (XNIException, IOException, RuntimeException) out of each of parse(boolean)'s two tries,
 *   through parse(boolean) and through parse(XMLInputSource), with fParseInProgress and the input source after it.
 * - FWK005, with fParseInProgress left as it was.
 *
 * Not here: the schema feature on, which the port holds for step 7 (ledger/held-arms.json); its refusal has a
 * unit test. Here the feature is set and read, on a configuration that does not then parse.
 */
import type { Scenario, Step } from "./messages.ts";

const STD = "org.apache.xerces.parsers.StandardParserConfiguration";
const DTD = "org.apache.xerces.parsers.DTDConfiguration";
const ST = "org.apache.xerces.util.SymbolTable";
const VM = "org.apache.xerces.impl.validation.ValidationManager";
const SR = "java.io.StringReader";
const IS = "org.apache.xerces.xni.parser.XMLInputSource";
const LOC = "java.util.Locale";

const S = "Ljava/lang/String;";
const O = "Ljava/lang/Object;";
const ISO = "Lorg/apache/xerces/xni/parser/XMLInputSource;";
const CTOR3 = "(Lorg/apache/xerces/util/SymbolTable;Lorg/apache/xerces/xni/grammars/XMLGrammarPool;Lorg/apache/xerces/xni/parser/XMLComponentManager;)V";
const IS_IDS = `(${S}${S}${S})V`;
const IS_READER = `(${S}${S}${S}Ljava/io/Reader;${S})V`;
const IS_STREAM = `(${S}${S}${S}Ljava/io/InputStream;${S})V`;

const SAXF = "http://xml.org/sax/features/";
const SAXP = "http://xml.org/sax/properties/";
const FF = "http://apache.org/xml/features/";
const PP = "http://apache.org/xml/properties/";
const JAXP = "http://java.sun.com/xml/jaxp/properties/";
const F_VALIDATION = SAXF + "validation";
const F_NAMESPACES = SAXF + "namespaces";
const F_CONTINUE = FF + "continue-after-fatal-error";
const F_LOADDTD = FF + "nonvalidating/load-external-dtd";
const P_ST = PP + "internal/symbol-table";
const P_POOL = PP + "internal/grammar-pool";
const P_RES = PP + "internal/entity-resolver";
const P_HANDLER = PP + "internal/error-handler";
const BASE = "http://h/a/";

type Ref = { ref: string };
const r = (ref: string): Ref => ({ ref });
const call = (ref: string, method: string, desc: string, args: unknown[] = [], as?: string): Step =>
  as === undefined ? { call: ref, method, desc, args } : { call: ref, method, desc, args, as };
const get = (ref: string, field: string, as?: string): Step => (as === undefined ? { get: ref, field } : { get: ref, field, as });
const set = (ref: string, field: string, value: unknown): Step => ({ set: ref, field, value });

const getF = (c: string, f: string | null): Step => call(c, "getFeature", `(${S})Z`, [f]);
const setF = (c: string, f: string | null, v: boolean): Step => call(c, "setFeature", `(${S}Z)V`, [f, v]);
const getP = (c: string, p: string | null, as?: string): Step => call(c, "getProperty", `(${S})${O}`, [p], as);
const setP = (c: string, p: string | null, v: unknown): Step => call(c, "setProperty", `(${S}${O})V`, [p, v]);
const docH = (c: string, k: Ref | null): Step => call(c, "setDocumentHandler", "(Lorg/apache/xerces/xni/XMLDocumentHandler;)V", [k]);
const dtdH = (c: string, k: Ref | null): Step => call(c, "setDTDHandler", "(Lorg/apache/xerces/xni/XMLDTDHandler;)V", [k]);
const cmH = (c: string, k: Ref | null): Step => call(c, "setDTDContentModelHandler", "(Lorg/apache/xerces/xni/XMLDTDContentModelHandler;)V", [k]);
const setIn = (c: string, v: Ref | null): Step => call(c, "setInputSource", `(${ISO})V`, [v]);
const parse = (c: string, v: Ref | null): Step => call(c, "parse", `(${ISO})V`, [v]);
const pull = (c: string, complete = false): Step => call(c, "parse", "(Z)Z", [complete]);
/** What a parse leaves in the configuration. */
const after = (c: string): Step[] => [get(c, "fParseInProgress"), get(c, "fInputSource")];

const std = (c: string): Step => ({ new: STD, desc: "()V", args: [], as: c });
const dtd = (c: string, st: Ref | null = null, pool: Ref | null = null, parent: Ref | null = null): Step => ({ new: DTD, desc: CTOR3, args: [st, pool, parent], as: c });
/** The doubles "k<c>" and "h<c>" as every handler and the error handler of the configuration "c". */
const handlers = (c: string): Step[] => [
  { double: "xniSink", as: "k" + c },
  { double: "xmlErrorHandler", as: "h" + c },
  docH(c, r("k" + c)),
  dtdH(c, r("k" + c)),
  cmH(c, r("k" + c)),
  setP(c, P_HANDLER, r("h" + c)),
];
/** The input source "in<x>" over the text, its system id http://h/a/<x>.xml. */
const text = (x: string, s: string): Step[] => [
  { new: SR, desc: `(${S})V`, args: [s], as: "rd" + x },
  { new: IS, desc: IS_READER, args: [null, `${BASE}${x}.xml`, BASE, r("rd" + x), null], as: "in" + x },
];
/** The resolver "res<c>" of the configuration "c", answering each system id with a text. */
const resolver = (c: string, texts: Record<string, string>): Step[] => {
  const steps: Step[] = [];
  const byId: Record<string, Ref> = {};
  Object.entries(texts).forEach(([id, s], n) => {
    const x = `${c}e${n}`;
    steps.push(
      { new: SR, desc: `(${S})V`, args: [s], as: "rd" + x },
      { new: IS, desc: IS_READER, args: [null, id, BASE, r("rd" + x), null], as: "in" + x },
    );
    byId[id] = r("in" + x);
  });
  steps.push({ double: "xmlEntityResolver", byId, as: "res" + c }, setP(c, P_RES, r("res" + c)));
  return steps;
};

const scenarios: Scenario[] = [];
const add = (name: string, steps: Step[], more: Partial<Scenario> = {}): void => {
  scenarios.push({ name, err: true, ...more, steps } as Scenario);
};

const COMPONENT_FIELDS = ["fSymbolTable", "fLocale", "fDocumentHandler", "fDTDHandler", "fDTDContentModelHandler", "fLastComponent", "fGrammarPool", "fDatatypeValidatorFactory", "fErrorReporter", "fEntityManager", "fScanner", "fInputSource", "fDTDScanner", "fDTDProcessor", "fDTDValidator", "fNamespaceBinder", "fValidationManager", "fParseInProgress"];
const INTERNAL = ["error-reporter", "entity-manager", "document-scanner", "dtd-scanner", "dtd-processor", "validator/dtd", "namespace-binder", "grammar-pool", "datatype-validator-factory", "validation-manager", "symbol-table", "error-handler", "entity-resolver"];
const FEATURES = [
  F_VALIDATION, F_NAMESPACES, SAXF + "external-general-entities", SAXF + "external-parameter-entities",
  FF + "validation/warn-on-duplicate-attdef", FF + "validation/warn-on-undeclared-elemdef", FF + "allow-java-encodings", F_CONTINUE, F_LOADDTD,
  FF + "scanner/notify-builtin-refs", FF + "scanner/notify-char-refs", FF + "warn-on-duplicate-entitydef",
  FF + "validation/dynamic", FF + "validation/default-attribute-values", FF + "validation/validate-content-models", FF + "nonvalidating/load-dtd-grammar", FF + "validation/validate-datatypes",
  FF + "validation/schema", FF + "validation/schema-full-checking", FF + "validation/schema/normalized-value", FF + "validation/schema/element-default",
];

for (const [c, make, name] of [["s", std("s"), "StandardParserConfiguration()"], ["d", dtd("d"), "DTDConfiguration(null, null, null)"]] as [string, Step, string][]) {
  add(`${name}: the parts, the settings and the recognized names in order`, [
    make,
    ...COMPONENT_FIELDS.map((f) => get(c, f)),
    // Each vector is recorded with every element in order.
    ...["fComponents", "fRecognizedFeatures", "fRecognizedProperties"].map((f) => get(c, f)),
    ...FEATURES.map((f) => getF(c, f)),
    ...INTERNAL.map((p) => getP(c, PP + "internal/" + p)),
    ...(c === "s" ? [get(c, "fSchemaValidator"), getP(c, PP + "internal/validator/schema")] : []),
  ]);
}

add("the settings hold the parts themselves, the error reporter the entity scanner and one formatter for two domains", [
  std("s"),
  ...(["fSymbolTable", "fErrorReporter", "fEntityManager", "fScanner", "fDTDScanner", "fDTDProcessor", "fDTDValidator", "fNamespaceBinder", "fDatatypeValidatorFactory", "fValidationManager"] as const).flatMap((f, n) => {
    const p = ["symbol-table", "error-reporter", "entity-manager", "document-scanner", "dtd-scanner", "dtd-processor", "validator/dtd", "namespace-binder", "datatype-validator-factory", "validation-manager"][n];
    return [get("s", f, "f" + n), getP("s", PP + "internal/" + p, "p" + n), { same: ["f" + n, "p" + n] } as Step];
  }),
  call("f2", "getEntityScanner", "()Lorg/apache/xerces/impl/XMLEntityScanner;", [], "es"),
  get("f1", "fLocator", "lo"),
  { same: ["es", "lo"] },
  call("f1", "getMessageFormatter", `(${S})Lorg/apache/xerces/util/MessageFormatter;`, ["http://www.w3.org/TR/1998/REC-xml-19980210"], "m1"),
  call("f1", "getMessageFormatter", `(${S})Lorg/apache/xerces/util/MessageFormatter;`, ["http://www.w3.org/TR/1999/REC-xml-names-19990114"], "m2"),
  { same: ["m1", "m2"] },
  call("f1", "getMessageFormatter", `(${S})Lorg/apache/xerces/util/MessageFormatter;`, ["http://www.w3.org/TR/xml-schema-1"]),
]);

add("DTDConfiguration with a symbol table, a grammar pool and a parent manager", [
  { new: ST, desc: "()V", args: [], as: "st" },
  { double: "xmlGrammarPool", initial: null, retrieves: null, as: "gp" },
  { double: "xmlComponentManager", features: { "urn:known": true, "urn:refused": "xce" }, properties: { "urn:p": r("st"), "urn:refused": "xce" }, as: "cm" } as Step,
  dtd("d", r("st"), r("gp"), r("cm")),
  get("d", "fSymbolTable", "st2"),
  { same: ["st", "st2"] },
  getP("d", P_ST, "st3"),
  { same: ["st", "st3"] },
  get("d", "fGrammarPool", "gp2"),
  { same: ["gp", "gp2"] },
  getP("d", P_POOL),
  getF("d", "urn:known"),
  setF("d", "urn:known", true),
  getF("d", "urn:known"),
  getF("d", "urn:refused"),
  setF("d", "urn:refused", true),
  getF("d", "urn:other"),
  getP("d", "urn:p"),
  setP("d", "urn:p", "v"),
  getP("d", "urn:p"),
  getP("d", "urn:refused"),
  setP("d", "urn:refused", "v"),
]);

add("StandardParserConfiguration with a symbol table, a grammar pool and a parent manager", [
  { new: ST, desc: "()V", args: [], as: "st" },
  { double: "xmlGrammarPool", initial: null, retrieves: null, as: "gp" },
  { double: "xmlComponentManager", features: { "urn:known": true }, properties: {}, as: "cm" } as Step,
  { new: STD, desc: CTOR3, args: [r("st"), r("gp"), r("cm")], as: "s" },
  getP("s", P_ST, "st2"),
  { same: ["st", "st2"] },
  getP("s", P_POOL, "gp2"),
  { same: ["gp", "gp2"] },
  getF("s", "urn:known"),
  get("s", "fRecognizedFeatures"),
  getF("s", FF + "validation/schema/element-default"),
]);

const PROPS = [SAXP + "xml-string", SAXP + "other", SAXP, PP + "internal/dtd-scanner", PP + "internal/other", PP + "schema/external-schemaLocation", PP + "schema/external-noNamespaceSchemaLocation", JAXP + "schemaSource", JAXP + "schemaLanguage", "urn:other", "", null];
const NAMES = [...FEATURES, FF + "other", FF, SAXF + "other", "urn:other", "", null];
for (const [c, make, name] of [["s", std("s"), "StandardParserConfiguration"], ["d", dtd("d"), "DTDConfiguration"]] as [string, Step, string][]) {
  add(`${name}: every feature name, set on, read, set off, read`, [make, ...NAMES.flatMap((f) => [getF(c, f), setF(c, f, true), getF(c, f), setF(c, f, false), getF(c, f)])]);
  add(`${name}: every property name, read, set, read`, [make, { new: VM, desc: "()V", args: [], as: "v" }, ...PROPS.flatMap((p) => [getP(c, p), setP(c, p, p === PP + "internal/dtd-scanner" ? null : "v"), getP(c, p)])]);
}

/** The call again, what it throws kept, and the type its toString leaves out: 0 not recognized, 1 not supported. */
const typed = (step: Step, as: string): Step[] => [{ ...step, thrownAs: as } as Step, call(as, "getType", "()S")];
add("the type of each refusal: not supported, not recognized", [
  std("s"),
  dtd("d"),
  ...["s", "d"].flatMap((c) => [
    ...["validation/default-attribute-values", "validation/validate-content-models", "validation/validate-datatypes", "validation/other"].flatMap((f, n) => typed(getF(c, FF + f), `xf${c}${n}`)),
    ...typed(setP(c, SAXP + "xml-string", "v"), "xp" + c),
    ...typed(getP(c, SAXP + "other"), "xo" + c),
  ]),
]);

add("a refused name reaches the components first; a set feature and property reach them all", [
  std("s"),
  get("s", "fErrorReporter", "er"),
  get("s", "fScanner", "sc"),
  get("s", "fDTDScanner", "ds"),
  setF("s", F_CONTINUE, true),
  get("er", "fContinueAfterFatalError"),
  setF("s", FF + "scanner/notify-char-refs", true),
  get("sc", "fNotifyCharRefs"),
  get("ds", "fNotifyCharRefs"),
  { double: "xmlErrorHandler", as: "h" },
  setP("s", P_HANDLER, r("h")),
  get("er", "fErrorHandler"),
  { new: ST, desc: "()V", args: [], as: "st" },
  setP("s", P_ST, r("st")),
  get("sc", "fSymbolTable", "st2"),
  { same: ["st", "st2"] },
  get("s", "fSymbolTable", "st3"),
  { same: ["st", "st3"] },
  // The entity manager casts the symbol table, so the settings keep the one they had.
  setP("s", P_ST, "not a symbol table"),
  getP("s", P_ST, "st4"),
  { same: ["st", "st4"] },
]);

add("addComponent: one already there adds nothing, null", [
  std("s"),
  get("s", "fErrorReporter", "er"),
  call("s", "addComponent", "(Lorg/apache/xerces/xni/parser/XMLComponent;)V", [r("er")]),
  get("s", "fComponents"),
  get("s", "fRecognizedFeatures"),
  { new: "org.apache.xerces.impl.XMLErrorReporter", desc: "()V", args: [], as: "er2" },
  call("s", "addComponent", "(Lorg/apache/xerces/xni/parser/XMLComponent;)V", [r("er2")]),
  get("s", "fComponents"),
  get("s", "fRecognizedFeatures"),
  call("s", "addComponent", "(Lorg/apache/xerces/xni/parser/XMLComponent;)V", [null]),
  get("s", "fComponents"),
]);

add("setLocale goes to the error reporter", [
  std("s"),
  get("s", "fErrorReporter", "er"),
  get("er", "fLocale"),
  { new: LOC, desc: `(${S}${S})V`, args: ["fr", "FR"], as: "fr" },
  call("s", "setLocale", "(Ljava/util/Locale;)V", [r("fr")]),
  get("s", "fLocale"),
  get("er", "fLocale"),
  call("s", "setLocale", "(Ljava/util/Locale;)V", [null]),
  get("s", "fLocale"),
  get("er", "fLocale"),
]);

const NS = "<?xml version='1.0'?><?pi data?><m:a xmlns:m='urn:m' xmlns='urn:d' id=\"1\" m:b='&lt;x&#65;'><!--c--><e/>text &amp; more<![CDATA[<cd>]]><f xmlns=''>t</f></m:a><!--end-->";
const INTERNAL_DTD = "<!DOCTYPE a [<!ELEMENT a (b,c?)><!ELEMENT b (#PCDATA)*><!ELEMENT c EMPTY><!ATTLIST b k (x|y) 'x' i ID #IMPLIED><!ENTITY e 'ent &#38;amp; <c/>'><!NOTATION n SYSTEM 'n'><!ENTITY u SYSTEM 'u.gif' NDATA n>]>";
const EXTERNAL_DTD = "<!ELEMENT a (b)*><!ELEMENT b EMPTY><!ATTLIST b z NMTOKEN 'q'><!ENTITY % p '<!ENTITY g \"from p\">'>%p;";

for (const [c, make, name] of [["s", std("s"), "StandardParserConfiguration"], ["d", dtd("d"), "DTDConfiguration"]] as [string, Step, string][]) {
  add(`${name}: a document with namespaces and no DTD, the pipeline joined, then a second parse`, [
    make,
    ...handlers(c),
    ...text("one", NS),
    parse(c, r("inone")),
    ...after(c),
    get(c, "fScanner", "sc"),
    get(c, "fDTDValidator", "va"),
    get(c, "fNamespaceBinder", "nb"),
    get(c, "fLastComponent", "lc"),
    { same: ["nb", "lc"] },
    get("sc", "fDocumentHandler", "h1"),
    { same: ["h1", "va"] },
    get("va", "fDocumentHandler", "h2"),
    { same: ["h2", "nb"] },
    get("nb", "fDocumentHandler"),
    get("va", "fDocumentSource", "s1"),
    { same: ["s1", "sc"] },
    get("nb", "fDocumentSource", "s2"),
    { same: ["s2", "va"] },
    get(c, "fDTDScanner", "ds"),
    get(c, "fDTDProcessor", "dp"),
    get("ds", "fDTDHandler", "h3"),
    { same: ["h3", "dp"] },
    get("ds", "fDTDContentModelHandler", "h4"),
    { same: ["h4", "dp"] },
    ...text("two", "<a><b/></a>"),
    parse(c, r("intwo")),
    ...after(c),
  ]);
}

add("namespaces off: no prefix mappings, no URIs", [std("s"), ...handlers("s"), setF("s", F_NAMESPACES, false), ...text("n", NS), parse("s", r("inn"))]);
add("an internal subset, not validating: declarations, default attributes, entities", [std("s"), ...handlers("s"), ...text("i", INTERNAL_DTD + "<a><b i='q'>t</b>&e;</a>"), parse("s", r("ini"))]);
add("an internal subset, validating: a valid document, then one with validity errors", [
  std("s"),
  ...handlers("s"),
  setF("s", F_VALIDATION, true),
  ...text("v", INTERNAL_DTD + "<a><b k='y' i='q'>t</b><c/></a>"),
  parse("s", r("inv")),
  ...text("w", INTERNAL_DTD + "<a><c/><b k='z'/><d/></a>"),
  parse("s", r("inw")),
  ...after("s"),
]);
add("validating with no DTD", [std("s"), ...handlers("s"), setF("s", F_VALIDATION, true), ...text("v", "<a><b/></a>"), parse("s", r("inv"))]);
add("an external subset and an external entity from the resolver", [
  std("s"),
  ...handlers("s"),
  ...resolver("s", { "a.dtd": EXTERNAL_DTD, "x.ent": "<?xml encoding='UTF-8'?><b z='r'/>" }),
  ...text("x", "<!DOCTYPE a SYSTEM 'a.dtd' [<!ENTITY x SYSTEM 'x.ent'>]><a><b/>&x;&g;</a>"),
  parse("s", r("inx")),
  ...after("s"),
]);
add("an external subset validating, and with load-external-dtd off", [
  std("s"),
  ...handlers("s"),
  ...resolver("s", { "a.dtd": EXTERNAL_DTD }),
  setF("s", F_VALIDATION, true),
  ...text("x", "<!DOCTYPE a SYSTEM 'a.dtd'><a><b/><b z='1 2'/></a>"),
  parse("s", r("inx")),
  setF("s", F_VALIDATION, false),
  setF("s", F_LOADDTD, false),
  ...text("y", "<!DOCTYPE a SYSTEM 'a.dtd'><a><b/></a>"),
  parse("s", r("iny")),
]);
add("a grammar pool: asked at the reset, given the grammar at the end", [
  { double: "xmlGrammarPool", initial: [], retrieves: null, as: "gp" },
  dtd("d", null, r("gp")),
  ...handlers("d"),
  setF("d", F_VALIDATION, true),
  ...text("v", INTERNAL_DTD + "<a><b/></a>"),
  parse("d", r("inv")),
]);

add("no handler at all, and the document handler only", [
  std("s"),
  ...text("a", INTERNAL_DTD + "<a><b/></a>"),
  parse("s", r("ina")),
  { double: "xniSink", as: "k" },
  docH("s", r("k")),
  ...text("b", INTERNAL_DTD + "<a><b/></a>"),
  parse("s", r("inb")),
  docH("s", null),
  dtdH("s", r("k")),
  ...text("c", INTERNAL_DTD + "<a><b/></a>"),
  parse("s", r("inc")),
  dtdH("s", null),
  cmH("s", r("k")),
  ...text("d", INTERNAL_DTD + "<a><b/></a>"),
  parse("s", r("ind")),
]);

add("a pull parse: one step at a time, the document handler changed and taken away on the way, cleanup", [
  std("s"),
  ...handlers("s"),
  { double: "xniSink", as: "k2" },
  get("s", "fLastComponent"),
  ...text("p", "<a><b>one</b><c>two</c><d/></a>"),
  setIn("s", r("inp")),
  get("s", "fInputSource"),
  pull("s"),
  get("s", "fInputSource"),
  get("s", "fParseInProgress"),
  pull("s"),
  docH("s", null),
  pull("s"),
  docH("s", r("k2")),
  pull("s"),
  pull("s"),
  pull("s", true),
  call("s", "cleanup", "()V"),
  ...text("q", "<z/>"),
  setIn("s", r("inq")),
  pull("s", true),
  call("s", "cleanup", "()V"),
]);

add("a well-formedness error ends the parse; the next parse starts anew", [
  std("s"),
  ...handlers("s"),
  ...text("b", "<a><b></a>"),
  parse("s", r("inb")),
  ...after("s"),
  ...text("g", "<a/>"),
  parse("s", r("ing")),
  ...after("s"),
]);
add("a well-formedness error with continue-after-fatal-error on, and with no error handler", [
  std("s"),
  ...handlers("s"),
  setF("s", F_CONTINUE, true),
  ...text("b", "<a x='1' x='2'><p:b/></a>"),
  parse("s", r("inb")),
  std("t"),
  ...text("c", "<a x='1' x='2'/>"),
  parse("t", r("inc")),
]);

/** An input source "in<x>" whose stream holds UCS-4 in an octet order the entity manager reports as a fatal error. */
const ucs4 = (x: string): Step[] => [
  { double: "inputStream", bytes: "00003c0000006100", as: "st" + x } as Step,
  { new: IS, desc: IS_STREAM, args: [null, `${BASE}${x}.xml`, BASE, r("st" + x), null], as: "in" + x },
];
/** An input source "in<x>" whose reader is closed, so the first read of the scan throws IOException. */
const closed = (x: string): Step[] => [...text(x, "<a/>"), call("rd" + x, "close", "()V")];
add("XNIException from the first try: the entity manager's fatal error", [
  std("s"),
  ...handlers("s"),
  ...ucs4("a"),
  parse("s", r("ina")),
  ...after("s"),
  ...ucs4("b"),
  setIn("s", r("inb")),
  pull("s"),
  ...after("s"),
]);
add("IOException from the first try: a file that is not there", [
  std("s"),
  ...handlers("s"),
  { new: IS, desc: IS_IDS, args: [null, "absent.xml", null], as: "in" },
  parse("s", r("in")),
  ...after("s"),
  setIn("s", r("in")),
  pull("s"),
  ...after("s"),
], { files: true, userDir: "${FILES}" } as Partial<Scenario>);
add("RuntimeException from the first try: a grammar pool of another class, cast at the validator's reset", [
  std("s"),
  ...handlers("s"),
  setP("s", P_POOL, "pool"),
  ...text("a", "<a/>"),
  get("s", "fLastComponent"),
  parse("s", r("ina")),
  // The pipeline was joined before the components were reset, so the last component is set though the reset threw.
  get("s", "fLastComponent"),
  ...after("s"),
  setIn("s", r("ina")),
  pull("s"),
  ...after("s"),
]);
add("IOException from the second try: the reader closed under the scanner", [
  std("s"),
  ...handlers("s"),
  ...closed("a"),
  parse("s", r("ina")),
  ...after("s"),
  ...closed("b"),
  setIn("s", r("inb")),
  pull("s"),
  ...after("s"),
]);
add("RuntimeException from the second try: no input source, the scanner never reset", [std("s"), ...handlers("s"), pull("s"), parse("s", null), ...after("s")]);
add("XNIException from the second try, a step at a time", [std("s"), ...handlers("s"), ...text("a", "<a></b>"), setIn("s", r("ina")), pull("s"), pull("s"), pull("s"), pull("s"), ...after("s")]);

add("FWK005: a parse while one runs, refused before the try, so the flag stays", [
  std("s"),
  ...handlers("s"),
  set("s", "fParseInProgress", true),
  ...text("a", "<a/>"),
  parse("s", r("ina")),
  ...after("s"),
  parse("s", r("ina")),
  set("s", "fParseInProgress", false),
  parse("s", r("ina")),
  ...after("s"),
]);

process.stdout.write(JSON.stringify(scenarios, null, 1) + "\n");
