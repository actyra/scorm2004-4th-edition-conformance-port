/**
 * Call scenarios for cp-xml.md section 6 entries 8 and 9 (#123): org.apache.xerces.impl's XMLScanner,
 * XMLDocumentFragmentScannerImpl (with its ElementStack and FragmentContentDispatcher) and XMLDocumentScannerImpl
 * (with its five dispatchers), the scanner of a whole document. For oracle/call-oracle.js:
 *
 *   node --experimental-strip-types oracle/scenarios/xerces-scanners.ts > oracle/scenarios/xerces-scanners.json
 *   npm run oracle -- call oracle/scenarios/xerces-scanners.json oracle/golden/xerces-scanners.json
 *
 * Each document is scanned as the parser scans it: a real XMLEntityManager (reset by a component manager double of
 * its own, external entities on) reads the document from a StringReader, a real XMLErrorReporter (XMLMessageFormatter for the XML domain,
 * the xmlErrorHandler double, the entity scanner as its locator, continue-after-fatal-error on unless a scenario
 * says otherwise) takes every report, and a component manager double resets the scanner with a ValidationManager
 * and the xmlDTDScanner double as its DTD scanner (part (d) entry 10 translates the real one), whose answers each
 * document lists. The xniSink double is the document handler and prints each event; with "err": true the
 * manager's names, each report, each entity and DTD scanner call and each event are compared in order. System ids
 * are absolute (base http://h/a/), so XMLEntityManager.expandSystemId gives them back unchanged and no working
 * folder reaches the record. External entities come from the xmlEntityResolver double, over a StringReader of
 * their own.
 *
 * Some states repeat without end in the original, as in the port, when a complete scan meets them with
 * continue-after-fatal-error on: a DOCTYPE in content, a reference in the prolog, and a "<" followed by
 * neither a name nor the markup each part allows (in the prolog, in content, after the root) report and leave
 * the state as it is, with nothing read. Those documents, and the states only a set step reaches (switch defaults, the trailing misc's
 * reference and terminated states, the DTD dispatcher's unknown state), are scanned a step at a time.
 *
 * Where the branches part:
 * - The XML declaration: each pseudo-attribute in and out of order, with and without the space before it, each
 *   value wrong, one too many, none, a processing instruction whose target starts with "xml", none at all; the
 *   same for the text declaration of an external entity (version optional, encoding required, standalone not
 *   allowed), and an external entity with no text declaration; each pseudo-attribute's equals sign and quotes
 *   missing, and a value holding a reference, markup, a surrogate pair and an invalid character.
 * - The prolog: comments (a bad start, "--" inside, an invalid character, a surrogate pair, a lone surrogate),
 *   processing instructions (no target, a reserved target in any case, no space, none needed, an invalid
 *   character, a surrogate pair, a lone surrogate), unknown markup, content, a reference, two DOCTYPEs.
 * - The DOCTYPE: no space, no name, SYSTEM and PUBLIC ids (each space and quote missing, markup in the system
 *   literal, the public literal's spaces folded, an invalid character, no quote), an internal subset (the DTD
 *   scanner's answers true, false and end of file, the "]" and ">" missing), the external subset loaded or not
 *   (validation, load-external-dtd, a cached DTD in the validation manager), the DTD scanner's input source
 *   cleared when there is no external subset.
 * - Content: start tags (attributes, "/>", unterminated, no space between attributes, a repeated attribute, no
 *   equals sign), end tags (the wrong name, unterminated, none open), character data (an invalid character, a
 *   surrogate pair, a lone surrogate, "]]>", "]" runs), CDATA sections (extra "]", "]]" not ending it, an invalid
 *   character, a surrogate pair, a lone surrogate), comments and processing instructions, unknown markup, a
 *   DOCTYPE, end of file inside markup; character references (decimal, hex, a supplementary character, no ";",
 *   an invalid value, with and without notify-char-refs); entity references (the five built in, with and
 *   without notify-builtin-refs, no name, no ";", undeclared with and without an external DTD, standalone or
 *   not, validating or not, unparsed, internal, external, nested past the entity stack's four, an entity whose
 *   markup does not match, "\r" in an internal entity); attribute values (each reference kind, an external
 *   entity, an undeclared one, "<", "%", "]", line ends, tabs, a surrogate pair, a lone surrogate, an invalid
 *   character, no quote, a reference inside an entity); namespaces off; no document handler.
 * - After the root: comments, processing instructions, unknown markup, content, the end of the input, end of
 *   file inside markup.
 * - reset, setFeature, setProperty and the recognized lists of all three classes: each feature and property
 *   not recognized (the defaults), of another class, and left out; getScannerStateName for every state.
 */
import type { Scenario, Step } from "./messages.ts";

const DS = "org.apache.xerces.impl.XMLDocumentScannerImpl";
const ER = "org.apache.xerces.impl.XMLErrorReporter";
const MF = "org.apache.xerces.impl.msg.XMLMessageFormatter";
const EM = "org.apache.xerces.impl.XMLEntityManager";
const ST = "org.apache.xerces.util.SymbolTable";
const VM = "org.apache.xerces.impl.validation.ValidationManager";
const SR = "java.io.StringReader";
const IS = "org.apache.xerces.xni.parser.XMLInputSource";

const S = "Ljava/lang/String;";
const O = "Ljava/lang/Object;";
const MGRD = "(Lorg/apache/xerces/xni/parser/XMLComponentManager;)V";
const ISD = `(${S}${S}${S}Ljava/io/Reader;${S})V`;

const XML = "http://www.w3.org/TR/1998/REC-xml-19980210";
const PP = "http://apache.org/xml/properties/";
const FF = "http://apache.org/xml/features/";
const F_VALIDATION = "http://xml.org/sax/features/validation";
const F_NAMESPACES = "http://xml.org/sax/features/namespaces";
const F_CHARREFS = FF + "scanner/notify-char-refs";
const F_BUILTIN = FF + "scanner/notify-builtin-refs";
const F_LOADDTD = FF + "nonvalidating/load-external-dtd";
const F_CONTINUE = FF + "continue-after-fatal-error";
const F_EXT_GE = "http://xml.org/sax/features/external-general-entities";
const F_EXT_PE = "http://xml.org/sax/features/external-parameter-entities";
const P_ST = PP + "internal/symbol-table";
const P_ER = PP + "internal/error-reporter";
const P_EM = PP + "internal/entity-manager";
const P_DTD = PP + "internal/dtd-scanner";
const P_VM = PP + "internal/validation-manager";
const P_RES = PP + "internal/entity-resolver";
const P_HANDLER = PP + "internal/error-handler";
const BASE = "http://h/a/";

type Ref = { ref: string };
type Feature = boolean | "xce";
type Property = Ref | null | "xce";
const r = (ref: string): Ref => ({ ref });
const call = (ref: string, method: string, desc: string, args: unknown[] = [], as?: string): Step =>
  as === undefined ? { call: ref, method, desc, args } : { call: ref, method, desc, args, as };
const get = (ref: string, field: string, as?: string): Step => (as === undefined ? { get: ref, field } : { get: ref, field, as });
const set = (ref: string, field: string, value: unknown): Step => ({ set: ref, field, value });

interface Opts {
  /** Features over the defaults: validation off, namespaces, both notify features and load-external-dtd on. */
  features?: Record<string, Feature>;
  /** Properties over the defaults: the parts made here, by name. */
  properties?: Record<string, Property>;
  /** The xmlDTDScanner double's answers. */
  internal?: (boolean | "eof")[];
  external?: (boolean | "eof")[];
  /** false: no document handler. */
  handler?: boolean;
  /** false: the first fatal report throws. */
  continueAfterFatal?: boolean;
  /** Calls on the entity manager "m<x>" before the scan (the declarations a DTD would make). */
  entities?: (m: string) => Step[];
  /** An external entity's text: the xmlEntityResolver double answers an input source over it. */
  resolverText?: string;
  /** A cached DTD in the validation manager. */
  cachedDTD?: boolean;
}

/**
 * The parts, the scanner "s<x>" reset and given "doc" as its input. The entity scanner is the error reporter's
 * locator, so each report carries its line and column.
 */
function setup(x: string, doc: string, o: Opts = {}): Step[] {
  const steps: Step[] = [
    { new: ER, desc: "()V", args: [], as: "er" + x },
    { double: "xmlErrorHandler", as: "h" + x },
    { new: MF, desc: "()V", args: [], as: "mf" + x },
    call("er" + x, "putMessageFormatter", `(${S}Lorg/apache/xerces/util/MessageFormatter;)V`, [XML, r("mf" + x)]),
    call("er" + x, "setProperty", `(${S}${O})V`, [P_HANDLER, r("h" + x)]),
    call("er" + x, "setFeature", `(${S}Z)V`, [F_CONTINUE, o.continueAfterFatal !== false]),
    { new: EM, desc: "()V", args: [], as: "m" + x },
    { new: ST, desc: "()V", args: [], as: "st" + x },
    call("m" + x, "getEntityScanner", "()Lorg/apache/xerces/impl/XMLEntityScanner;", [], "es" + x),
    call("er" + x, "setDocumentLocator", "(Lorg/apache/xerces/xni/XMLLocator;)V", [r("es" + x)]),
    { new: VM, desc: "()V", args: [], as: "vm" + x },
  ];
  if (o.cachedDTD) steps.push(call("vm" + x, "setCachedDTD", "(Z)V", [true]));
  const dtd: Step = { double: "xmlDTDScanner", as: "d" + x };
  if (o.internal !== undefined) dtd.internal = o.internal;
  if (o.external !== undefined) dtd.external = o.external;
  steps.push(dtd);
  if (o.resolverText !== undefined) {
    steps.push(
      { new: SR, desc: `(${S})V`, args: [o.resolverText], as: "erd" + x },
      { new: IS, desc: ISD, args: [null, "e.xml", BASE, r("erd" + x), null], as: "ein" + x },
      { double: "xmlEntityResolver", resolves: r("ein" + x), as: "res" + x },
    );
  }
  // The entity manager reset as the parser resets it, with external entities on, before the declarations.
  steps.push(
    {
      double: "xmlComponentManager",
      as: "cme" + x,
      features: { [F_VALIDATION]: o.features?.[F_VALIDATION] === true, [F_EXT_GE]: true, [F_EXT_PE]: true, [FF + "allow-java-encodings"]: false, [FF + "warn-on-duplicate-entitydef"]: false },
      properties: { [P_ST]: r("st" + x), [P_ER]: r("er" + x), [P_RES]: o.resolverText === undefined ? null : r("res" + x), [P_VM]: r("vm" + x) },
    },
    call("m" + x, "reset", MGRD, [r("cme" + x)]),
  );
  if (o.entities !== undefined) steps.push(...o.entities("m" + x));
  steps.push(
    {
      double: "xmlComponentManager",
      as: "cm" + x,
      features: {
        [F_VALIDATION]: false,
        [F_NAMESPACES]: true,
        [F_CHARREFS]: true,
        [F_BUILTIN]: true,
        [F_LOADDTD]: true,
        ...o.features,
      },
      properties: {
        [P_ST]: r("st" + x),
        [P_ER]: r("er" + x),
        [P_EM]: r("m" + x),
        [P_DTD]: r("d" + x),
        [P_VM]: r("vm" + x),
        ...o.properties,
      },
    },
    { new: DS, desc: "()V", args: [], as: "s" + x },
    call("s" + x, "reset", MGRD, [r("cm" + x)]),
  );
  if (o.handler !== false) {
    steps.push({ double: "xniSink", as: "k" + x }, call("s" + x, "setDocumentHandler", "(Lorg/apache/xerces/xni/XMLDocumentHandler;)V", [r("k" + x)]));
  }
  steps.push(
    { new: SR, desc: `(${S})V`, args: [doc], as: "rd" + x },
    { new: IS, desc: ISD, args: [null, BASE + "doc.xml", BASE, r("rd" + x), null], as: "in" + x },
    call("s" + x, "setInputSource", "(Lorg/apache/xerces/xni/parser/XMLInputSource;)V", [r("in" + x)]),
  );
  return steps;
}

const scan = (x: string, complete = true): Step => call("s" + x, "scanDocument", "(Z)Z", [complete]);
/** The scanner's state after a scan: the markup and entity depths, the scanner state. */
const state = (x: string): Step[] => [get("s" + x, "fMarkupDepth"), get("s" + x, "fEntityDepth"), get("s" + x, "fScannerState")];
/** A whole document: set up, scanned complete, its end state. */
const doc = (x: string, text: string, o: Opts = {}): Step[] => [...setup(x, text, o), scan(x), ...state(x)];
/** A document scanned a step at a time, n steps. */
const steps = (x: string, text: string, n: number, o: Opts = {}): Step[] => {
  const out = setup(x, text, o);
  for (let i = 0; i < n; i++) out.push(scan(x, false), get("s" + x, "fScannerState"));
  return out;
};
let serial = 0;
/** Each document of a list, scanned whole. */
const docs = (texts: string[], o: Opts = {}): Step[] => texts.flatMap((t) => doc(String(serial++), t, o));
/** An external entity "e" referred to from the root's content, its text the given one. */
const ext = (text: string, o: Opts = {}): Step[] =>
  doc(String(serial++), "<a>&e;</a>", {
    ...o,
    resolverText: text,
    entities: (m) => [call(m, "addExternalEntity", `(${S}${S}${S}${S})V`, ["e", null, "e.xml", BASE + "doc.xml"])],
  });

const internal = (pairs: [string, string][]) => (m: string): Step[] => pairs.map(([n, v]) => call(m, "addInternalEntity", `(${S}${S})V`, [n, v]));

const scenarios: Scenario[] = [];
const add = (name: string, stepList: Step[]): void => {
  scenarios.push({ name, err: true, steps: stepList });
};

// ---- A well-formed document ---------------------------------------------------------------------------------

add("a document with each construct of the prolog, the content and after the root", [
  ...setup(
    "w",
    "<?xml version='1.0' encoding='UTF-8' standalone='yes'?>\n<!-- c --><?pi data?>\n<!DOCTYPE a>\n" +
      "<a x='1' y=\"2\">t&amp;&lt;&gt;&quot;&apos;&#65;&#x42;<b/><![CDATA[c]]><![CDATA[d]]]]><![CDATA[e]]f]]>\r\n" +
      "<c>\u00e9</c>]x</a>\n<!--t--><?p?>  ",
  ),
  get("sw", "fScannerState"),
  scan("w"),
  ...state("w"),
  get("sw", "fStandalone"),
  get("sw", "fSeenDoctypeDecl"),
  get("sw", "fDoctypeName"),
  get("sw", "fHasExternalDTD"),
  get("sw", "fDocumentSystemId"),
  scan("w"),
  ...state("w"),
]);

add("the same document a step at a time", steps("st", "<?xml version='1.0'?><!--c--><a><b>t</b><?p?><!--d--></a><!--e-->", 16));

// ---- The XML declaration --------------------------------------------------------------------------------

add("XML declarations: each pseudo-attribute and its errors", docs([
  "<?xml?><a/>",
  "<?xml encoding='UTF-8'?><a/>",
  "<?xml standalone='yes'?><a/>",
  "<?xml version='1.1'?><a/>",
  "<?xml version='1.0'encoding='UTF-8'?><a/>",
  "<?xml version='1.0' standalone='maybe'?><a/>",
  "<?xml version='1.0'standalone='no'?><a/>",
  "<?xml version='1.0' encoding='UTF-8'standalone='no'?><a/>",
  "<?xml version='1.0' encoding='UTF-8' standalone='x'?><a/>",
  "<?xml version='1.0' foo='x'?><a/>",
  "<?xml version='1.0' encoding='UTF-8' foo='x'?><a/>",
  "<?xml version='1.0' standalone='yes' x='1'?><a/>",
  "<?xml foo='1'version='1.0'?><a/>",
  "<?xml foo='1'encoding='UTF-8'?><a/>",
  "<?xml version='1.0'><a/>",
  "<?xml version='1.0'?<a/>",
  "<?xml version '1.0'?><a/>",
  "<?xml version=1.0'?><a/>",
  "<?xml version='1&amp;0'?><a/>",
  "<?xml version='1<0%]'?><a/>",
  "<?xml version='1\ud83d\ude000'?><a/>",
  "<?xml version='1\u00010'?><a/>",
  "<?xml version='1\ud800x'?><a/>",
  "<?xml 'x'?><a/>",
  "<?xml-stylesheet href='x'?><a/>",
  "<?xml version=\"1.0\" encoding=\"US-ASCII\"?><a/>",
  "<a/>",
  "",
  "<?xml version='1.0'",
]));

add("XML declarations with continue-after-fatal-error off", docs(["<?xml version='1.1'?><a/>", "<?xml?><a/>"], { continueAfterFatal: false }));

// ---- The text declaration -------------------------------------------------------------------------------

add("text declarations of an external entity: each pseudo-attribute and its errors", [
  ...ext("<?xml encoding='UTF-8'?>t"),
  ...ext("<?xml version='1.0' encoding='UTF-8'?>t"),
  ...ext("<?xml?>t"),
  ...ext("<?xml version='1.0'?>t"),
  ...ext("<?xml version='1.0'encoding='UTF-8'?>t"),
  ...ext("<?xml foo='1'encoding='UTF-8'?>t"),
  ...ext("<?xml foo='1'version='1.0' encoding='UTF-8'?>t"),
  ...ext("<?xml version='1.0' standalone='yes'?>t"),
  ...ext("<?xml encoding='UTF-8' x='1'?>t"),
  ...ext("<?xml encoding 'UTF-8'?>t"),
  ...ext("<?xml encoding=UTF-8'?>t"),
  ...ext("<?xml encoding='U\u0001'?>t"),
  ...ext("<?xml-pi data?>t"),
  ...ext("t<b/>"),
  ...ext("<?xml encoding='UTF-8'?><b>&amp;</b><?p?><!--c-->"),
]);

// ---- The prolog -----------------------------------------------------------------------------------------

add("comments and processing instructions in the prolog", docs([
  "<!-x--><a/>",
  "<!--a\u0001b--><a/>",
  "<!--c\ud83d\ude00d--><a/>",
  "<!--c\ud800d--><a/>",
  "<? x?><a/>",
  "<!--c--><?XmL x?><a/>",
  "<?xMl?><a/>",
  "<?pi\"x\"?><a/>",
  "<?pi?><a/>",
  "<?pi a\u0001b?><a/>",
  "<?pi a\ud83d\ude00b?><a/>",
  "<?pi a\ud800b?><a/>",
  "<?pi a?b?><a/>",
  "<?pi ab><a/>",
  "<!x><a/>",
  "x<a/>",
  "xy",
]));

add("a reference in the prolog, a step at a time (a complete scan repeats it without end)", steps("ref", "&x;<a/>", 3));

add("markup that is not a name, a step at a time (each case leaves the state as it is, so a complete scan repeats it without end)", [
  ...steps("nn1", "<1><a/>", 3),
  ...steps("nn4", "</b>", 3),
  ...steps("nn2", "<a><1></a>", 4),
  ...steps("nn3", "<a/><x/>", 4),
]);

add("a DOCTYPE in content, a step at a time (a complete scan repeats it without end)", steps("dic", "<a><!DOCTYPE b></a>", 5));

add("states only a set step reaches: each dispatcher's default, the trailing misc's states 8 and 14, the DTD dispatcher's unknown states", [
  ...setup("x1", "<a>t</a>"),
  scan("x1", false),
  get("sx1", "fScannerState"),
  set("sx1", "fScannerState", 9),
  scan("x1", false),
  get("sx1", "fScannerState"),
  set("sx1", "fScannerState", 5),
  scan("x1", false),
  get("sx1", "fScannerState"),
  set("sx1", "fScannerState", 99),
  scan("x1", false),
  get("sx1", "fScannerState"),
  set("sx1", "fScannerState", 6),
  scan("x1", false),
  scan("x1", false),
  scan("x1", false),
  get("sx1", "fScannerState"),
  set("sx1", "fScannerState", 8),
  scan("x1", false),
  get("sx1", "fScannerState"),
  set("sx1", "fScannerState", 4),
  scan("x1", false),
  get("sx1", "fScannerState"),
  set("sx1", "fScannerState", 14),
  scan("x1", false),
  scan("x1", true),
  ...setup("x2", "<!DOCTYPE a [ ]><a/>", { internal: [true] }),
  scan("x2", false),
  scan("x2", false),
  get("sx2", "fScannerState"),
  set("sx2", "fScannerState", 13),
  scan("x2", false),
  set("sx2", "fScannerState", 0),
  scan("x2", false),
  set("sx2", "fScannerState", 99),
  scan("x2", false),
  set("sx2", "fScannerState", 5),
  scan("x2", false),
]);

// ---- The DOCTYPE and the DTD -------------------------------------------------------------------------------

add("DOCTYPE declarations and their external ids", docs([
  "<!DOCTYPEa><a/>",
  "<!DOCTYPE ><a/>",
  "<!DOCTYPE a x><a/>",
  "<!DOCTYPE a><!DOCTYPE a><a/>",
  "<!DOCTYPE a SYSTEM 'http://h/a/a.dtd'><a/>",
  "<!DOCTYPE a SYSTEM\"http://h/a/a.dtd\"><a/>",
  "<!DOCTYPE a SYSTEM xhttp://h/a/a.dtdx><a/>",
  "<!DOCTYPE a SYSTEM 'http://h/a/a<b&c%d]e.dtd'><a/>",
  "<!DOCTYPE a PUBLIC '-//A//B' 'http://h/a/a.dtd'><a/>",
  "<!DOCTYPE a PUBLIC'-//A//B' 'http://h/a/a.dtd'><a/>",
  "<!DOCTYPE a PUBLIC '-//A//B''http://h/a/a.dtd'><a/>",
  "<!DOCTYPE a PUBLIC '  -//A  //\n\rB  ' 'http://h/a/a.dtd'><a/>",
  "<!DOCTYPE a PUBLIC ' ' 'http://h/a/a.dtd'><a/>",
  "<!DOCTYPE a PUBLIC '' 'http://h/a/a.dtd'><a/>",
  "<!DOCTYPE a PUBLIC '-//A{B' 'http://h/a/a.dtd'><a/>",
  "<!DOCTYPE a PUBLIC x 'http://h/a/a.dtd'><a/>",
  "<!DOCTYPE a PUBLIC '-//A//B'><a/>",
  "<!DOCTYPE a PUBLIC '-//A//B",
  "<!DOCTYPE a SYSTEM 'http://h/a/a.dtd",
  "<!DOCTYPE",
]));

add("the internal subset: the DTD scanner's answers, the brackets", [
  ...doc("i1", "<!DOCTYPE a [ ]><a/>", { internal: [true, false] }),
  ...doc("i2", "<!DOCTYPE a [x<a/>", { internal: [false] }),
  ...doc("i3", "<!DOCTYPE a []x<a/>", { internal: [false] }),
  ...doc("i4", "<!DOCTYPE a []<a/>", { internal: ["eof"] }),
  ...doc("i5", "<!DOCTYPE a [", { internal: [false] }),
  ...doc("i6", "<!DOCTYPE a []><a/>", { internal: [false], handler: false }),
]);

add("the external subset: loaded or not by validation, load-external-dtd and a cached DTD", [
  ...doc("e1", "<!DOCTYPE a SYSTEM 'http://h/a/a.dtd' []><a/>", { internal: [false], external: [true, false] }),
  ...doc("e2", "<!DOCTYPE a SYSTEM 'http://h/a/a.dtd' []><a/>", { internal: [false], features: { [F_LOADDTD]: false } }),
  ...doc("e3", "<!DOCTYPE a SYSTEM 'http://h/a/a.dtd' []><a/>", { internal: [false], features: { [F_LOADDTD]: false, [F_VALIDATION]: true } }),
  ...doc("e4", "<!DOCTYPE a SYSTEM 'http://h/a/a.dtd' []><a/>", { internal: [false], cachedDTD: true }),
  ...doc("e5", "<!DOCTYPE a SYSTEM 'http://h/a/a.dtd' []><a/>", { internal: [false], properties: { [P_VM]: "xce" } }),
  ...doc("e6", "<!DOCTYPE a SYSTEM 'http://h/a/a.dtd'><a/>", { external: [false] }),
  ...doc("e7", "<!DOCTYPE a SYSTEM 'http://h/a/a.dtd'><a/>", { features: { [F_LOADDTD]: false } }),
  ...doc("e8", "<!DOCTYPE a SYSTEM 'http://h/a/a.dtd'><a/>", { features: { [F_LOADDTD]: false, [F_VALIDATION]: true }, external: [false] }),
  ...doc("e9", "<!DOCTYPE a SYSTEM 'http://h/a/a.dtd'><a/>", { cachedDTD: true }),
  ...doc("e10", "<!DOCTYPE a SYSTEM 'http://h/a/a.dtd'><a/>", { properties: { [P_VM]: "xce" }, external: [false] }),
  ...doc("e11", "<!DOCTYPE a SYSTEM 'http://h/a/a.dtd'><a/>", { external: ["eof"] }),
  ...doc("e12", "<?xml version='1.0' standalone='yes'?><!DOCTYPE a PUBLIC '-//A//B' 'http://h/a/a.dtd' []><a/>", { internal: [false], external: [false] }),
  ...setup("e13", "<!DOCTYPE a SYSTEM 'http://h/a/a.dtd' []><a/>", { internal: [true, false], external: [true, false] }),
  scan("e13", false),
  scan("e13", false),
  scan("e13", false),
  get("se13", "fScannerState"),
  scan("e13", false),
  get("se13", "fScannerState"),
  scan("e13", false),
  scan("e13", false),
  get("se13", "fScannerState"),
  scan("e13", false),
  get("se13", "fScannerState"),
]);

// ---- Content ----------------------------------------------------------------------------------------------

add("start and end tags, attributes, unknown markup", docs([
  "<a x='1'y='2'/>",
  "<a x='1' x='2'/>",
  "<a x '1'/>",
  "<a/x>",
  "<a x='1' =>t</a>",
  "<a><b></c></a>",
  "<a><b></b </a>",
  "<a></a",
  "<a><!x></a>",
  "<a><!x></x></a></b>",
  "<a><!-x--></a>",
  "<a><!--a--b--></a>",
  "<a><?pi x?><?xml x?></a>",
  "<a><b><c><d><e><f><g><h><i><j><k>t</k></j></i></h></g></f></e></d></c></b></a>",
  "<a>t",
  "<a><b",
  "<a><!--c",
]));

add("character data and CDATA sections: invalid characters, surrogates, brackets", docs([
  "<a>x\u0001y</a>",
  "<a>x\ud83d\ude00y</a>",
  "<a>x\ud800y</a>",
  "<a>x]]>y</a>",
  "<a>]</a>",
  "<a>]]]</a>",
  "<a><![CDATA[x\u0001y]]></a>",
  "<a><![CDATA[x\ny]]></a>",
  "<a><![CDATA[x\ud83d\ude00y]]></a>",
  "<a><![CDATA[x\ud800y]]></a>",
  "<a><![CDATA[]]></a>",
  "<a><![CDATA[x]]]]]></a>",
  "<a><![CDATA[x]]y]]></a>",
  "<a><![CDATA[x",
  "<a>a\r\nb\rc\n</a>",
]));

add("character references", [
  ...docs(["<a>&#65;&#x42;&#x1F600;&#97</a>", "<a>&#0;</a>", "<a>&#x0;</a>", "<a>&#xd800;</a>", "<a b='&#65;&#x1F600;&#0;'/>"]),
  ...docs(["<a>&#65;&#x1F600;</a>"], { features: { [F_CHARREFS]: false } }),
  ...docs(["<a>&#;</a>"]),
  ...docs(["<a>&#x;</a>"]),
  ...docs(["<a>&#x80000000;</a>"]),
]);

add("entity references in content", [
  ...docs(["<a>&amp;&lt;&gt;&quot;&apos;</a>"], { features: { [F_BUILTIN]: false } }),
  ...docs(["<a>& x</a>", "<a>&amp x</a>", "<a>&x;</a>"]),
  ...docs(["<a>&u;</a>"], { entities: (m) => [call(m, "addUnparsedEntity", `(${S}${S}${S}${S}${S})V`, ["u", null, "u.gif", BASE, "gif"])] }),
  ...docs(["<a>&i;</a>", "<a>&n1;</a>", "<a>&o;</a></b>", "<a><b>&c;</a>", "<a>&cr;</a>", "<a>&br;]></a>", "<a>&m;</b></a>", "<a><b><x/>&eb;</a>"], {
    entities: internal([
      ["i", "x<b>y</b>z"],
      ["n1", "1&n2;"],
      ["n2", "2&n3;"],
      ["n3", "3&n4;"],
      ["n4", "4&n5;"],
      ["n5", "5&n6;"],
      ["n6", "6"],
      ["o", "<b>"],
      ["c", "</b><c/>"],
      ["cr", "x\ry\r\nz"],
      ["br", "]"],
      ["m", "<b>"],
      ["eb", "</b>"],
    ]),
  }),
  ...docs(["<!DOCTYPE a SYSTEM 'http://h/a/a.dtd'><a>&x;</a>"], { features: { [F_VALIDATION]: true }, external: [false] }),
  ...docs(["<!DOCTYPE a SYSTEM 'http://h/a/a.dtd'><a>&x;</a>"], { features: { [F_LOADDTD]: false } }),
  ...docs(["<?xml version='1.0' standalone='yes'?><!DOCTYPE a SYSTEM 'http://h/a/a.dtd'><a>&x;</a>"], { external: [false] }),
  ...docs(["<?xml version='1.0' standalone='no'?><!DOCTYPE a SYSTEM 'http://h/a/a.dtd'><a>&x;</a>"], { external: [false] }),
]);

add("attribute values: references, markup, line ends, surrogates, invalid characters, quotes", [
  ...docs([
    "<a x='a&amp;b&lt;c&gt;d&quot;e&apos;f'/>",
    "<a x='a<b'/>",
    "<a x='a%b]c'/>",
    "<a x='a\nb\rc\td\r\ne'/>",
    "<a x='a\tb'/>",
    "<a x='a\ud83d\ude00b'/>",
    "<a x='a\ud800b'/>",
    "<a x='a\u0001b'/>",
    "<a x=1abc1/>",
    "<a x='& y'/>",
    "<a x='&amp y'/>",
    "<a x='&u;'/>",
  ]),
  ...docs(["<a x='&i;' y='&j;' z='&e;'/>", "<a x='&k;'/>"], {
    entities: (m) => [
      call(m, "addInternalEntity", `(${S}${S})V`, ["i", "p&amp;q%r]s\nt\ru\ud83d\ude00v\u0001w&#65;&j;"]),
      call(m, "addInternalEntity", `(${S}${S})V`, ["j", "J"]),
      call(m, "addInternalEntity", `(${S}${S})V`, ["k", "a<b"]),
      call(m, "addExternalEntity", `(${S}${S}${S}${S})V`, ["e", null, "e.xml", BASE + "doc.xml"]),
    ],
  }),
  ...docs(["<!DOCTYPE a SYSTEM 'http://h/a/a.dtd'><a x='&u;'/>"], { features: { [F_VALIDATION]: true }, external: [false] }),
  ...docs(["<!DOCTYPE a SYSTEM 'http://h/a/a.dtd'><a x='&u;'/>"], { external: [false] }),
]);

add("namespaces off, and no document handler", [
  ...docs(["<p:a xmlns:p='u' p:x='1'><p:b/></p:a>"], { features: { [F_NAMESPACES]: false } }),
  ...docs(
    [
      "<?xml version='1.0' encoding='UTF-8'?><!--c--><?p x?><!DOCTYPE a><a x='1'>t&amp;&#65;&i;<b/><![CDATA[c]]]x\ud83d\ude00\ud800]]>\ud83d\ude00\ud800<!--d--><?q?></a><!--e-->",
    ],
    { handler: false, entities: internal([["i", "<c/>"]]) },
  ),
  ...ext("<?xml encoding='UTF-8'?>t", { handler: false }),
]);

// ---- After the root ------------------------------------------------------------------------------------

add("after the root: comments, processing instructions, unknown markup, content, the end", docs([
  "<a/><?p x?><!--c-->  ",
  "<a/><!x-->",
  "<a/>t",
  "<a/>&x;",
  "<a></a>\n",
  "<a/><?p",
  "<a/><!--c",
]));

// ---- reset, features, properties ----------------------------------------------------------------------

add("reset: each feature not recognized, each property not recognized, of another class, or left out", [
  ...setup("r1", "<a/>", { features: { [F_VALIDATION]: "xce", [F_NAMESPACES]: "xce", [F_CHARREFS]: "xce", [F_BUILTIN]: "xce", [F_LOADDTD]: "xce" }, properties: { [P_VM]: "xce" } }),
  get("sr1", "fValidation"),
  get("sr1", "fNamespaces"),
  get("sr1", "fNotifyCharRefs"),
  get("sr1", "fNotifyBuiltInRefs"),
  get("sr1", "fLoadExternalDTD"),
  get("sr1", "fValidationManager"),
  scan("r1"),
  ...setup("r2", "<a/>", { features: { [F_VALIDATION]: true, [F_NAMESPACES]: false, [F_CHARREFS]: false, [F_BUILTIN]: false, [F_LOADDTD]: false }, properties: { [P_VM]: null } }),
  get("sr2", "fValidation"),
  get("sr2", "fNamespaces"),
  get("sr2", "fNotifyCharRefs"),
  get("sr2", "fNotifyBuiltInRefs"),
  get("sr2", "fLoadExternalDTD"),
  { new: DS, desc: "()V", args: [], as: "bad" },
  { double: "xmlComponentManager", as: "cmb1", features: {}, properties: { [P_ST]: r("er" + "r2") } },
  call("bad", "reset", MGRD, [r("cmb1")]),
  { double: "xmlComponentManager", as: "cmb2", features: {}, properties: { [P_ST]: r("str2"), [P_ER]: r("str2") } },
  call("bad", "reset", MGRD, [r("cmb2")]),
  { double: "xmlComponentManager", as: "cmb3", features: {}, properties: { [P_ST]: r("str2"), [P_ER]: r("err2"), [P_EM]: r("str2") } },
  call("bad", "reset", MGRD, [r("cmb3")]),
  { double: "xmlComponentManager", as: "cmb4", features: {}, properties: { [P_ST]: r("str2"), [P_ER]: r("err2"), [P_EM]: r("mr2") } },
  call("bad", "reset", MGRD, [r("cmb4")]),
  { double: "xmlComponentManager", as: "cmb5", features: {}, properties: { [P_ST]: r("str2"), [P_ER]: r("err2"), [P_EM]: r("mr2"), [P_DTD]: r("str2") } },
  call("bad", "reset", MGRD, [r("cmb5")]),
  { double: "xmlComponentManager", as: "cmb6", features: {}, properties: { [P_ST]: r("str2"), [P_ER]: r("err2"), [P_EM]: r("mr2"), [P_DTD]: "xce" } },
  call("bad", "reset", MGRD, [r("cmb6")]),
  { double: "xmlComponentManager", as: "cmb7", features: {}, properties: { [P_ST]: r("str2"), [P_ER]: r("err2"), [P_EM]: r("mr2"), [P_DTD]: r("dr2"), [P_VM]: r("str2") } },
  call("bad", "reset", MGRD, [r("cmb7")]),
  call("bad", "reset", MGRD, [null]),
]);

/** scanExternalID called as the DTD scanner (part (d) entry 10) calls it for a notation, a public id alone allowed. */
const externalId = (x: string, text: string): Step[] => [
  ...setup(x, text),
  get("s" + x, "fStrings", "arr" + x),
  call("s" + x, "scanExternalID", "([Ljava/lang/String;Z)V", [r("arr" + x), true]),
  { element: "arr" + x, index: 0 },
  { element: "arr" + x, index: 1 },
];

add("scanExternalID with a public id alone allowed, called directly", [
  ...externalId("n1", "PUBLIC '-//A//B'>"),
  ...externalId("n2", "PUBLIC '-//A//B''http://h/a/s.dtd'>"),
  ...externalId("n3", "PUBLIC '-//A//B' 'http://h/a/s.dtd'>"),
  ...externalId("n4", "SYSTEM 'http://h/a/s.dtd'>"),
  ...externalId("n5", "x"),
  ...externalId("n6", "PUBLIC '-//A//B'"),
]);

add("setFeature, setProperty, the recognized lists and the state names", [
  ...setup("f", "<a/>"),
  call("sf", "setFeature", `(${S}Z)V`, [F_LOADDTD, false]),
  get("sf", "fLoadExternalDTD"),
  call("sf", "setFeature", `(${S}Z)V`, [F_BUILTIN, false]),
  get("sf", "fNotifyBuiltInRefs"),
  call("sf", "setFeature", `(${S}Z)V`, [F_BUILTIN, true]),
  get("sf", "fNotifyBuiltInRefs"),
  call("sf", "setFeature", `(${S}Z)V`, [F_CHARREFS, false]),
  get("sf", "fNotifyCharRefs"),
  call("sf", "setFeature", `(${S}Z)V`, [F_VALIDATION, true]),
  get("sf", "fValidation"),
  call("sf", "setFeature", `(${S}Z)V`, [FF + "other", true]),
  call("sf", "setFeature", `(${S}Z)V`, [F_NAMESPACES, false]),
  get("sf", "fNamespaces"),
  get("sf", "fLoadExternalDTD"),
  call("sf", "setFeature", `(${S}Z)V`, [null, true]),
  call("sf", "setProperty", `(${S}${O})V`, [P_DTD, r("df")]),
  call("sf", "setProperty", `(${S}${O})V`, [P_DTD, r("stf")]),
  call("sf", "setProperty", `(${S}${O})V`, [P_EM, r("mf")]),
  call("sf", "setProperty", `(${S}${O})V`, [P_EM, r("stf")]),
  call("sf", "setProperty", `(${S}${O})V`, [P_ST, r("stf")]),
  call("sf", "setProperty", `(${S}${O})V`, [P_ST, r("erf")]),
  call("sf", "setProperty", `(${S}${O})V`, [P_ER, r("erf")]),
  call("sf", "setProperty", `(${S}${O})V`, [P_ER, r("stf")]),
  call("sf", "setProperty", `(${S}${O})V`, [PP + "other", r("stf")]),
  call("sf", "setProperty", `(${S}${O})V`, ["http://example.com/p", r("stf")]),
  call("sf", "setProperty", `(${S}${O})V`, [null, r("stf")]),
  call("sf", "getRecognizedFeatures", `()[${S}`, [], "rf"),
  ...[0, 1, 2, 3, 4].map((n) => ({ element: "rf", index: n }) as Step),
  call("sf", "getRecognizedProperties", `()[${S}`, [], "rp"),
  ...[0, 1, 2, 3, 4].map((n) => ({ element: "rp", index: n }) as Step),
  ...Array.from({ length: 22 }, (_, n) => call("sf", "getScannerStateName", `(I)${S}`, [n - 1])),
]);

process.stdout.write(JSON.stringify(scenarios, null, 1) + "\n");
