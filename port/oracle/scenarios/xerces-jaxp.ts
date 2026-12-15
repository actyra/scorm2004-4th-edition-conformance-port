/**
 * Scenarios for the JAXP classes of Xerces (docs/design/cp-xml.md section 6 entry 13c): SAXParserFactoryImpl,
 * SAXParserImpl and DefaultValidationErrorHandler, and the JDK classes over them (src/java/jaxp.ts), whose own code
 * runs here: SAXParserFactory.newInstance, SAXParser.parse and DefaultHandler. Run by oracle/call-oracle.js on Java 8,
 * replayed by test/xerces-jaxp.test.ts.
 *
 *   node --experimental-strip-types --no-warnings oracle/scenarios/xerces-jaxp.ts > oracle/scenarios/xerces-jaxp.json
 *
 * - newInstance: the factory's class, found through xercesImpl.jar's service entry; its flags; the parser it makes.
 * - SAXParserImpl's constructor for each pair of flags, and with features: none, one known, one not, two.
 * - newSAXParser when the constructor throws: the ParserConfigurationException. The features are put in the
 *   factory's field, since setFeature, their one writer, is outside the slice.
 * - setProperty: the schema language set, refused and taken back, and a name passed on to the parser.
 * - parse(InputSource, DefaultHandler): a null source, no handler, a DefaultHandler; a fatal error; and a validating
 *   parser's own handler, over more errors than it prints.
 * - DefaultValidationErrorHandler alone: the notice, the limit, a null system id and message, a null exception.
 */
import type { Scenario, Step } from "./messages.ts";

const S = "Ljava/lang/String;";
const O = "Ljava/lang/Object;";
const SPF = "javax.xml.parsers.SAXParserFactory";
const FACTORY = "org.apache.xerces.jaxp.SAXParserFactoryImpl";
const IMPL = "org.apache.xerces.jaxp.SAXParserImpl";
const DVEH = "org.apache.xerces.jaxp.DefaultValidationErrorHandler";
const DH = "org.xml.sax.helpers.DefaultHandler";
const SR = "java.io.StringReader";
const IS = "org.xml.sax.InputSource";
const SPE = "org.xml.sax.SAXParseException";
const ISD = "Lorg/xml/sax/InputSource;";
const DHD = "Lorg/xml/sax/helpers/DefaultHandler;";
const SPED = "Lorg/xml/sax/SAXParseException;";
const FEATURE = "http://xml.org/sax/features/";
const VALIDATION = FEATURE + "validation";
const CAFE = "http://apache.org/xml/features/continue-after-fatal-error";
const SCHEMA = "http://apache.org/xml/features/validation/schema";
const LANG = "http://java.sun.com/xml/jaxp/properties/schemaLanguage";
const XSD = "http://www.w3.org/2001/XMLSchema";

type Ref = { ref: string };
const r = (ref: string): Ref => ({ ref });
const call = (ref: string, method: string, desc: string, args: unknown[] = [], as?: string): Step =>
  as === undefined ? { call: ref, method, desc, args } : { call: ref, method, desc, args, as };
const get = (ref: string, field: string, as?: string): Step => (as === undefined ? { get: ref, field } : { get: ref, field, as });
const set = (ref: string, field: string, value: unknown): Step => ({ set: ref, field, value });

const scenarios: Scenario[] = [];
/** The parser's configuration is named by the system property, so nothing but the class path is read (13b). */
const add = (name: string, steps: Step[]): void => {
  scenarios.push({ name, err: true, props: { "org.apache.xerces.xni.parser.XMLParserConfiguration": "org.apache.xerces.parsers.StandardParserConfiguration" }, steps: [{ contextLoader: "scenario" } as Step, ...steps] } as Scenario);
};

const factory: Step = { static: SPF, method: "newInstance", desc: "()Ljavax/xml/parsers/SAXParserFactory;", args: [], as: "f" };
const flags = (validating: boolean, aware: boolean): Step[] => [call("f", "setValidating", "(Z)V", [validating]), call("f", "setNamespaceAware", "(Z)V", [aware])];
const newParser = (as = "p", extra: Partial<Step> = {}): Step => ({ ...call("f", "newSAXParser", "()Ljavax/xml/parsers/SAXParser;", [], as), ...extra }) as Step;
/** The parser's reader, and the features its constructor set. */
const reader = (p = "p"): Step[] => [
  call(p, "getXMLReader", "()Lorg/xml/sax/XMLReader;", [], p + "r"),
  ...["validation", "namespaces", "namespace-prefixes"].map((f) => call(p + "r", "getFeature", `(${S})Z`, [FEATURE + f])),
];
/** The feature's value held as a Boolean in the ref yes or no, for a Hashtable's values. */
const booleans: Step[] = [call("f", "isValidating", "()Z", [], "no"), call("f", "setValidating", "(Z)V", [true]), call("f", "isValidating", "()Z", [], "yes"), call("f", "setValidating", "(Z)V", [false])];
const table = (as: string, pairs: [string, Ref][]): Step => ({ hashtable: pairs, as }) as Step;
/** The InputSource "in<x>" over the text. */
const source = (x: string, text: string, systemId: string | null = `http://h/a/${x}.xml`): Step[] => [
  { new: SR, desc: `(${S})V`, args: [text], as: "rd" + x },
  { new: IS, desc: "()V", args: [], as: "in" + x },
  call("in" + x, "setCharacterStream", "(Ljava/io/Reader;)V", [r("rd" + x)]),
  call("in" + x, "setSystemId", `(${S})V`, [systemId]),
];
/** The wrappers the configuration holds over the error handler and the entity resolver. */
const wrappers = (): Step[] => ["error-handler", "entity-resolver"].map((p) => call("cfg", "getProperty", `(${S})${O}`, ["http://apache.org/xml/properties/internal/" + p]));
const parse = (src: string | null, handler: string | null, p = "p"): Step => call(p, "parse", `(${ISD}${DHD})V`, [src === null ? null : r(src), handler === null ? null : r(handler)]);

add("newInstance: the class the service entry names, and its flags", [
  factory,
  get("f", "features"),
  call("f", "isValidating", "()Z"),
  call("f", "isNamespaceAware", "()Z"),
  ...flags(true, false),
  call("f", "isValidating", "()Z"),
  call("f", "isNamespaceAware", "()Z"),
  ...flags(false, true),
  call("f", "isValidating", "()Z"),
  call("f", "isNamespaceAware", "()Z"),
  { new: FACTORY, desc: "()V", args: [], as: "g" },
  call("g", "isNamespaceAware", "()Z"),
]);
for (const validating of [false, true]) {
  for (const aware of [false, true]) {
    add(`newSAXParser: validating ${validating}, namespace-aware ${aware}`, [
      factory,
      ...flags(validating, aware),
      newParser(),
      get("p", "schemaLanguage"),
      ...reader(),
      get("pr", "fConfiguration", "cfg"),
      call("cfg", "getProperty", `(${S})${O}`, ["http://apache.org/xml/properties/internal/error-handler"], "eh"),
    ]);
  }
}
add("SAXParserImpl's constructor: its features", [
  factory,
  ...booleans,
  table("none", []),
  table("known", [[CAFE, r("yes")]]),
  table("two", [[VALIDATION, r("yes")], [CAFE, r("no")]]),
  table("unknown", [["urn:other", r("yes")]]),
  table("refused", [[FEATURE + "string-interning", r("no")]]),
  ...["none", "known", "two", "unknown", "refused"].flatMap((t): Step[] => [
    { new: IMPL, desc: "(Ljavax/xml/parsers/SAXParserFactory;Ljava/util/Hashtable;)V", args: [r("f"), r(t)], as: "p" + t },
    call("p" + t, "getXMLReader", "()Lorg/xml/sax/XMLReader;", [], "r" + t),
    ...[VALIDATION, CAFE].map((f) => call("r" + t, "getFeature", `(${S})Z`, [f])),
  ]),
  { new: IMPL, desc: "(Ljavax/xml/parsers/SAXParserFactory;Ljava/util/Hashtable;)V", args: [null, null], as: "q" },
]);
add("newSAXParser: what the constructor throws as a ParserConfigurationException", [
  factory,
  ...booleans,
  table("unknown", [["urn:other", r("yes")]]),
  set("f", "features", r("unknown")),
  newParser("p", { thrownAs: "e" }),
  call("e", "getMessage", `()${S}`),
  table("refused", [[FEATURE + "string-interning", r("no")]]),
  set("f", "features", r("refused")),
  newParser("p2"),
  set("f", "features", null),
  newParser("p3"),
]);
const setP = (name: string | null, value: unknown): Step => call("p", "setProperty", `(${S}${O})V`, [name, value]);
const language: Step[] = [get("p", "schemaLanguage"), call("pr", "getFeature", `(${S})Z`, [SCHEMA])];
add("setProperty: the schema language, and other names", [
  factory,
  newParser(),
  ...reader(),
  ...language,
  setP(LANG, XSD),
  ...language,
  setP(LANG, "http://relaxng.org/ns/structure/1.0"),
  setP(LANG, r("f")),
  ...language,
  setP(LANG, null),
  ...language,
  setP("http://xml.org/sax/properties/lexical-handler", "a String"),
  setP("http://xml.org/sax/properties/lexical-handler", null),
  setP("urn:other", null),
  setP(null, XSD),
]);
add("parse: a null source, no handler, and a DefaultHandler", [
  factory,
  ...flags(false, true),
  newParser(),
  ...reader(),
  { new: DH, desc: "()V", args: [], as: "h" },
  parse(null, null),
  parse(null, "h"),
  ...source("a", "<a><b c='1'/>t</a>"),
  parse("ina", null),
  ...["fContentHandler", "fDTDHandler"].map((f) => get("pr", f)),
  get("pr", "fConfiguration", "cfg"),
  ...wrappers(),
  ...source("b", "<!DOCTYPE a [<!NOTATION n SYSTEM 'n'><!ENTITY u SYSTEM 'u' NDATA n><!ELEMENT a (b)><!ELEMENT b EMPTY>]><?pi d?><x:a xmlns:x='urn:x'> <b/> t</x:a>"),
  parse("inb", "h"),
  get("pr", "fContentHandler", "ch"),
  get("pr", "fDTDHandler", "dh"),
  { same: ["h", "ch"] },
  { same: ["h", "dh"] },
  ...wrappers(),
  ...source("c", "<a>"),
  parse("inc", "h"),
  ...source("d", "<a></b>"),
  parse("ind", null),
]);
add("parse: a validating parser's own handler prints ten errors", [
  factory,
  ...flags(true, true),
  newParser(),
  ...reader(),
  ...source("v", `<!DOCTYPE r [<!ELEMENT r EMPTY>]><r>${"<x/>\n".repeat(13)}</r>`),
  parse("inv", null),
  ...source("w", "<r/>", null),
  parse("inw", null),
  // A handler given to parse takes its place.
  { new: DH, desc: "()V", args: [], as: "h" },
  ...source("z", "<r/>"),
  parse("inz", "h"),
]);
const report = (e: string | null, kind = "error"): Step => call("h", kind, `(${SPED})V`, [e === null ? null : r(e)]);
const exception = (as: string, message: string | null, systemId: string | null, line: number): Step => ({ new: SPE, desc: `(${S}${S}${S}II)V`, args: [message, "pub", systemId, line, 7], as });
add("DefaultValidationErrorHandler: the notice, the limit, and nulls", [
  { new: DVEH, desc: "()V", args: [], as: "h" },
  get(DVEH, "ERROR_COUNT_LIMIT"),
  get("h", "errorCount"),
  report(null),
  get("h", "errorCount"),
  exception("e", "said", "http://h/s.xml", 3),
  exception("n", null, null, -1),
  report("e", "warning"),
  report("e", "fatalError"),
  report(null, "warning"),
  report(null, "fatalError"),
  get("h", "errorCount"),
  report("e"),
  report("n"),
  get("h", "errorCount"),
  ...Array.from({ length: 10 }, () => report("e")),
  get("h", "errorCount"),
  report(null),
]);
add("DefaultHandler: the error callbacks and resolveEntity", [
  { new: DH, desc: "()V", args: [], as: "h" },
  exception("e", "said", "http://h/s.xml", 3),
  ...["warning", "error", "fatalError"].flatMap((k) => [report("e", k), report(null, k)]),
  call("h", "resolveEntity", `(${S}${S})${ISD}`, ["pub", "sys"]),
]);

process.stdout.write(JSON.stringify(scenarios, null, 1) + "\n");
