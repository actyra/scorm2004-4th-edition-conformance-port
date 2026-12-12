/**
 * Call scenarios for cp-xml.md section 6 entry 11 (#126): org.apache.xerces.impl.XMLNamespaceBinder, the document
 * filter that binds namespaces between the document scanner and the next handler. For oracle/call-oracle.js:
 *
 *   node --experimental-strip-types oracle/scenarios/xerces-namespace-binder.ts > oracle/scenarios/xerces-namespace-binder.json
 *   npm run oracle -- call oracle/scenarios/xerces-namespace-binder.json oracle/golden/xerces-namespace-binder.json
 *
 * The parts are the parser's: a real XMLErrorReporter (XMLMessageFormatter for the XML and the xml-names domains,
 * the xmlErrorHandler double, continue-after-fatal-error on unless a scenario says otherwise) and SymbolTable, the
 * xmlComponentManager double resetting the binder, and the xniSink double as its document handler, printing each
 * event it is passed (so with "err": true each report and each event are compared in order). The sink prints an
 * element's QName with its URI but each attribute only by its raw name and value, so after each start or empty
 * element the scenarios read every attribute's prefix, local part and URI, and the element QName's prefix and URI.
 * Every name the scanner would pass as a symbol (each QName's prefix, local part and raw name, and the prefixes and
 * URIs of a NamespaceSupport handed to the constructor) is given as {"intern": ...}: the binder compares them by ==.
 *
 * Where the branches part:
 * - reset: the namespaces feature on, off and not recognized (the default, on); the constructor's NamespaceContext,
 *   a NamespaceSupport with two contexts and with three (its array exactly full, so reading past a level's count
 *   would overrun it), a prefix declared at more than one level (reset skips it once bound), never reset (its
 *   context 0 not passed on) and reset first (xml and xmlns in it, already bound); a property of another class
 *   (ClassCastException).
 * - setProperty: another prefix, another internal property, each of the two, another class, a null name.
 * - Every event passed through with a handler, without one, and with fOnlyPassPrefixMappingEvents set (its setter
 *   is outside the slice, so the field is set directly): the prefix-mapping events still pass, the others do not.
 * - Elements with the namespaces feature on: unprefixed with and without a default namespace; the default
 *   namespace declared and undeclared (xmlns=""); a prefix bound and used by the element and its attributes;
 *   nested elements redeclaring a prefix, and two prefixes declared on one element (endPrefixMapping last first);
 *   an empty element's end (its endPrefixMapping events but no endElement); xml:lang; each error in an element of
 *   its own: ElementXMLNSPrefix, both CantBindXMLNS routes (xmlns:xmlns, and a prefix bound to the xmlns URI), both
 *   CantBindXML routes (xml bound elsewhere, another prefix bound to xml's URI), xml bound to its own URI (no
 *   error), EmptyPrefixedAttName, ElementPrefixUnbound, AttributePrefixUnbound, AttributeNSNotUnique (two
 *   prefixes on one URI, three attributes so both loops run past their first pass).
 * - With the namespaces feature off: the element events passed through unchanged.
 * - No reset: the symbol table and error reporter null, so an xmlns attribute and an error report are each a
 *   NullPointerException; continue-after-fatal-error off, so the first report throws.
 * - The real XMLDocumentScannerImpl (with the real DTD scanner) as the binder's document source, over a document
 *   with a default namespace, prefixes, nested redeclarations, an empty element and an unbound prefix: the
 *   evidence that the scanner's names are the symbols the binder's == expects.
 */
import type { Scenario, Step } from "./messages.ts";

const NB = "org.apache.xerces.impl.XMLNamespaceBinder";
const ER = "org.apache.xerces.impl.XMLErrorReporter";
const MF = "org.apache.xerces.impl.msg.XMLMessageFormatter";
const ST = "org.apache.xerces.util.SymbolTable";
const NS = "org.apache.xerces.util.NamespaceSupport";
const XAI = "org.apache.xerces.util.XMLAttributesImpl";
const QN = "org.apache.xerces.xni.QName";
const XSTR = "org.apache.xerces.xni.XMLString";
const EM = "org.apache.xerces.impl.XMLEntityManager";
const VM = "org.apache.xerces.impl.validation.ValidationManager";
const DS = "org.apache.xerces.impl.XMLDocumentScannerImpl";
const DT = "org.apache.xerces.impl.XMLDTDScannerImpl";
const SR = "java.io.StringReader";
const IS = "org.apache.xerces.xni.parser.XMLInputSource";

const S = "Ljava/lang/String;";
const O = "Ljava/lang/Object;";
const AUG = "Lorg/apache/xerces/xni/Augmentations;";
const XS = "Lorg/apache/xerces/xni/XMLString;";
const QND = "Lorg/apache/xerces/xni/QName;";
const XAD = "Lorg/apache/xerces/xni/XMLAttributes;";
const MGRD = "Lorg/apache/xerces/xni/parser/XMLComponentManager;";
const ISD = `(${S}${S}${S}Ljava/io/Reader;${S})V`;
const ISRC = "(Lorg/apache/xerces/xni/parser/XMLInputSource;)V";

const XML = "http://www.w3.org/TR/1998/REC-xml-19980210";
const XMLNS = "http://www.w3.org/TR/1999/REC-xml-names-19990114";
const PP = "http://apache.org/xml/properties/";
const FF = "http://apache.org/xml/features/";
const F_NAMESPACES = "http://xml.org/sax/features/namespaces";
const F_VALIDATION = "http://xml.org/sax/features/validation";
const F_CONTINUE = FF + "continue-after-fatal-error";
const F_CHARREFS = FF + "scanner/notify-char-refs";
const F_BUILTIN = FF + "scanner/notify-builtin-refs";
const F_LOADDTD = FF + "nonvalidating/load-external-dtd";
const F_EXT_GE = "http://xml.org/sax/features/external-general-entities";
const F_EXT_PE = "http://xml.org/sax/features/external-parameter-entities";
const P_ST = PP + "internal/symbol-table";
const P_ER = PP + "internal/error-reporter";
const P_EM = PP + "internal/entity-manager";
const P_DTD = PP + "internal/dtd-scanner";
const P_VM = PP + "internal/validation-manager";
const P_HANDLER = PP + "internal/error-handler";
const BASE = "http://h/a/";
const XML_URI = "http://www.w3.org/XML/1998/namespace";
const XMLNS_URI = "http://www.w3.org/2000/xmlns/";

type Ref = { ref: string };
const r = (ref: string): Ref => ({ ref });
const i = (text: string): { intern: string } => ({ intern: text });
const part = (p: string | null): { intern: string } | null => (p === null ? null : i(p));
const call = (ref: string, method: string, desc: string, args: unknown[] = [], as?: string): Step =>
  as === undefined ? { call: ref, method, desc, args } : { call: ref, method, desc, args, as };
const get = (ref: string, field: string): Step => ({ get: ref, field });
const set = (ref: string, field: string, value: unknown): Step => ({ set: ref, field, value });
const codes = (s: string): number[] => [...s].map((c) => c.charCodeAt(0));

let serial = 0;
const next = (): string => String(serial++);

/** A QName as the scanner makes it: no prefix (null) without a colon, the URI null. */
const qn = (as: string, raw: string): Step => {
  const colon = raw.indexOf(":");
  return { new: QN, desc: `(${S}${S}${S}${S})V`, args: [colon < 0 ? null : i(raw.slice(0, colon)), i(colon < 0 ? raw : raw.slice(colon + 1)), i(raw), null], as };
};
const xstr = (as: string, text: string): Step[] => [{ new: XSTR, desc: "()V", args: [], as }, call(as, "setValues", "([CII)V", [codes(text), 0, text.length])];

interface Opts {
  /** The namespaces feature: true, false, or "xce" (not recognized). Default true. */
  namespaces?: boolean | "xce";
  /** false: the first fatal report throws. */
  continueAfterFatal?: boolean;
  /** No handler set. */
  noHandler?: boolean;
  /** Constructor steps: the ref of a NamespaceContext to pass, the steps that make it run first. */
  context?: { ref: string; steps: Step[] };
  /** No reset at all. */
  noReset?: boolean;
}

/** The parts and the binder "b<x>", reset, its handler the sink "k<x>". */
function setup(x: string, o: Opts = {}): Step[] {
  const steps: Step[] = [
    { new: ER, desc: "()V", args: [], as: "er" + x },
    { double: "xmlErrorHandler", as: "h" + x },
    { new: MF, desc: "()V", args: [], as: "mf" + x },
    call("er" + x, "putMessageFormatter", `(${S}Lorg/apache/xerces/util/MessageFormatter;)V`, [XML, r("mf" + x)]),
    call("er" + x, "putMessageFormatter", `(${S}Lorg/apache/xerces/util/MessageFormatter;)V`, [XMLNS, r("mf" + x)]),
    call("er" + x, "setProperty", `(${S}${O})V`, [P_HANDLER, r("h" + x)]),
    call("er" + x, "setFeature", `(${S}Z)V`, [F_CONTINUE, o.continueAfterFatal !== false]),
    { new: ST, desc: "()V", args: [], as: "st" + x },
    ...(o.context?.steps ?? []),
    o.context === undefined
      ? { new: NB, desc: "()V", args: [], as: "b" + x }
      : { new: NB, desc: "(Lorg/apache/xerces/xni/NamespaceContext;)V", args: [r(o.context.ref)], as: "b" + x },
  ];
  if (o.noReset !== true) {
    const ns = o.namespaces ?? true;
    steps.push(
      {
        double: "xmlComponentManager",
        as: "cm" + x,
        features: ns === "xce" ? { [F_NAMESPACES]: "xce" } : { [F_NAMESPACES]: ns },
        properties: { [P_ST]: r("st" + x), [P_ER]: r("er" + x) },
      },
      call("b" + x, "reset", `(${MGRD})V`, [r("cm" + x)]),
    );
  }
  steps.push({ double: "xniSink", as: "k" + x });
  if (o.noHandler !== true) steps.push(call("b" + x, "setDocumentHandler", "(Lorg/apache/xerces/xni/XMLDocumentHandler;)V", [r("k" + x)]));
  return steps;
}

/** Each attribute's prefix, local part and URI, and the element QName's prefix and URI. */
const inspect = (q: string, a: string, n: number): Step[] => [
  get(q, "prefix"),
  get(q, "uri"),
  call(a, "getLength", "()I"),
  ...[...Array(n).keys()].flatMap((k) => [call(a, "getPrefix", `(I)${S}`, [k]), call(a, "getLocalName", `(I)${S}`, [k]), call(a, "getURI", `(I)${S}`, [k])]),
];

/** startElement (or emptyElement) of raw with the attributes [raw, value], on the binder "b<x>", then inspect. */
function start(x: string, raw: string, attrs: [string, string][] = [], empty = false): Step[] {
  const k = next();
  const q = `q${x}_${k}`;
  const a = `a${x}_${k}`;
  const steps: Step[] = [qn(q, raw), { new: XAI, desc: "()V", args: [], as: a }];
  attrs.forEach(([name, value], j) => {
    steps.push(qn(`${a}n${j}`, name), call(a, "addAttribute", `(${QND}${S}${S})I`, [r(`${a}n${j}`), i("CDATA"), value]));
  });
  steps.push(call("b" + x, empty ? "emptyElement" : "startElement", `(${QND}${XAD}${AUG})V`, [r(q), r(a), null]), ...inspect(q, a, attrs.length));
  return steps;
}
/** endElement of raw (a new QName, as the scanner passes one), then its prefix and URI. */
function end(x: string, raw: string): Step[] {
  const q = `e${x}_${next()}`;
  return [qn(q, raw), call("b" + x, "endElement", `(${QND}${AUG})V`, [r(q), null]), get(q, "prefix"), get(q, "uri")];
}

/** Every event but the element ones, on the binder "b<x>". */
function others(x: string): Step[] {
  const c = `c${x}_${next()}`;
  return [
    call("b" + x, "startDocument", `(Lorg/apache/xerces/xni/XMLLocator;${S}${AUG})V`, [null, "UTF-8", null]),
    call("b" + x, "xmlDecl", `(${S}${S}${S}${AUG})V`, ["1.0", "UTF-8", "no", null]),
    call("b" + x, "doctypeDecl", `(${S}${S}${S}${AUG})V`, [i("root"), "pub", "sys", null]),
    ...xstr(c, "text"),
    call("b" + x, "comment", `(${XS}${AUG})V`, [r(c), null]),
    call("b" + x, "processingInstruction", `(${S}${XS}${AUG})V`, [i("pi"), r(c), null]),
    call("b" + x, "startGeneralEntity", `(${S}Lorg/apache/xerces/xni/XMLResourceIdentifier;${S}${AUG})V`, [i("ent"), null, "UTF-8", null]),
    call("b" + x, "textDecl", `(${S}${S}${AUG})V`, ["1.0", "UTF-8", null]),
    call("b" + x, "endGeneralEntity", `(${S}${AUG})V`, [i("ent"), null]),
    call("b" + x, "characters", `(${XS}${AUG})V`, [r(c), null]),
    call("b" + x, "ignorableWhitespace", `(${XS}${AUG})V`, [r(c), null]),
    call("b" + x, "startCDATA", `(${AUG})V`, [null]),
    call("b" + x, "endCDATA", `(${AUG})V`, [null]),
    call("b" + x, "startPrefixMapping", `(${S}${S}${AUG})V`, [i("p"), i("http://p/"), null]),
    call("b" + x, "endPrefixMapping", `(${S}${AUG})V`, [i("p"), null]),
    call("b" + x, "endDocument", `(${AUG})V`, [null]),
    call("b" + x, "setDocumentSource", "(Lorg/apache/xerces/xni/parser/XMLDocumentSource;)V", [null]),
  ];
}

const scenarios: Scenario[] = [];
const add = (name: string, steps: Step[]): void => {
  scenarios.push({ name, err: true, steps });
};
/** One binder, set up with o, then the steps body makes for it. */
const one = (o: Opts, body: (x: string) => Step[]): Step[] => {
  const x = next();
  return [...setup(x, o), ...body(x)];
};

// ---- The component's methods ----------------------------------------------------------------------------------

add("the recognized features and properties, each list a new array", one({}, (x) => [
  call("b" + x, "getRecognizedFeatures", `()[${S}`, [], "f1"),
  call("b" + x, "getRecognizedFeatures", `()[${S}`, [], "f2"),
  { same: ["f1", "f2"] },
  { element: "f1", index: 0 },
  call("b" + x, "getRecognizedProperties", `()[${S}`, [], "p1"),
  call("b" + x, "getRecognizedProperties", `()[${S}`, [], "p2"),
  { same: ["p1", "p2"] },
  { element: "p1", index: 0 },
  { element: "p1", index: 1 },
  call("b" + x, "setFeature", `(${S}Z)V`, [F_NAMESPACES, false]),
  get("b" + x, "fNamespaces"),
]));

add("reset: the namespaces feature on, off and not recognized", [
  ...one({ namespaces: true }, (x) => [get("b" + x, "fNamespaces")]),
  ...one({ namespaces: false }, (x) => [get("b" + x, "fNamespaces")]),
  ...one({ namespaces: "xce" }, (x) => [get("b" + x, "fNamespaces")]),
]);

add("reset: a property of another class", (() => {
  const x = next();
  return [
    { new: ST, desc: "()V", args: [], as: "st" + x },
    { new: NB, desc: "()V", args: [], as: "b" + x },
    { double: "xmlComponentManager", as: "cm" + x, features: { [F_NAMESPACES]: true }, properties: { [P_ST]: r("st" + x), [P_ER]: r("st" + x) } },
    call("b" + x, "reset", `(${MGRD})V`, [r("cm" + x)]),
    qn("wrong" + x, "w"),
    { double: "xmlComponentManager", as: "cn" + x, features: { [F_NAMESPACES]: true }, properties: { [P_ST]: r("wrong" + x), [P_ER]: null } },
    call("b" + x, "reset", `(${MGRD})V`, [r("cn" + x)]),
  ];
})());

add("setProperty: another prefix, another property, each of the two, another class, a null name", one({ noReset: true }, (x) => [
  call("b" + x, "setProperty", `(${S}${O})V`, ["http://xml.org/sax/properties/lexical-handler", r("st" + x)]),
  call("b" + x, "setProperty", `(${S}${O})V`, [PP + "internal/entity-manager", r("st" + x)]),
  get("b" + x, "fSymbolTable"),
  call("b" + x, "setProperty", `(${S}${O})V`, [P_ST, r("st" + x)]),
  get("b" + x, "fSymbolTable"),
  call("b" + x, "setProperty", `(${S}${O})V`, [P_ER, r("er" + x)]),
  get("b" + x, "fErrorReporter"),
  call("b" + x, "setProperty", `(${S}${O})V`, [P_ST, r("er" + x)]),
  call("b" + x, "setProperty", `(${S}${O})V`, [P_ER, r("st" + x)]),
  call("b" + x, "setProperty", `(${S}${O})V`, [P_ST, null]),
  get("b" + x, "fSymbolTable"),
  call("b" + x, "setProperty", `(${S}${O})V`, [null, null]),
]));

// ---- Events passed through ------------------------------------------------------------------------------------

add("every other event, with a handler", one({}, others));
add("every other event, with no handler", one({ noHandler: true }, others));
add("every other event, with only prefix-mapping events passed", one({}, (x) => [set("b" + x, "fOnlyPassPrefixMappingEvents", true), ...others(x)]));

// ---- Elements -------------------------------------------------------------------------------------------------

add("unprefixed elements, with and without a default namespace, declared and undeclared", one({}, (x) => [
  ...start(x, "root"),
  ...start(x, "a", [["xmlns", "http://d/"], ["x", "1"]]),
  ...start(x, "b"),
  ...start(x, "c", [["xmlns", ""]]),
  ...end(x, "c"),
  ...end(x, "b"),
  ...end(x, "a"),
  ...end(x, "root"),
]));

add("prefixes bound, used, redeclared, two on one element, ended last first", one({}, (x) => [
  ...start(x, "p:root", [["xmlns:p", "http://p/"], ["xmlns:q", "http://q/"], ["p:x", "1"], ["q:y", "2"], ["z", "3"]]),
  ...start(x, "p:in", [["xmlns:p", "http://p2/"], ["p:x", "4"]]),
  ...end(x, "p:in"),
  ...start(x, "q:e", [["xmlns:r", "http://r/"], ["r:a", "5"]], true),
  ...start(x, "e2", [], true),
  ...start(x, "x:l", [["xml:lang", "en"], ["xmlns:x", "http://x/"]]),
  ...end(x, "x:l"),
  ...end(x, "p:root"),
]));

add("the namespace errors, an element each", one({}, (x) => [
  ...start(x, "xmlns:a", [], true),
  ...start(x, "b", [["xmlns:xmlns", "http://n/"]], true),
  ...start(x, "c", [["xmlns:p", XMLNS_URI]], true),
  ...start(x, "d", [["xmlns", XMLNS_URI]], true),
  ...start(x, "e", [["xmlns:xml", "http://other/"]], true),
  ...start(x, "f", [["xmlns:xml", XML_URI]], true),
  ...start(x, "g", [["xmlns:p", XML_URI]], true),
  ...start(x, "h", [["xmlns", XML_URI]], true),
  ...start(x, "i", [["xmlns:p", ""]], true),
  ...start(x, "u:j", [], true),
  ...start(x, "k", [["u:a", "1"]], true),
  ...start(x, "l", [["xmlns:a", "http://same/"], ["xmlns:b", "http://same/"], ["a:x", "1"], ["b:x", "2"], ["c", "3"]], true),
  ...start(x, "m", [["xmlns:a", "http://same/"], ["a:x", "1"], ["y", "2"], ["xmlns:b", "http://same/"], ["b:x", "3"]], true),
]));

add("the namespaces feature off: the element events unchanged", one({ namespaces: false }, (x) => [
  ...start(x, "p:root", [["xmlns:p", "http://p/"], ["p:x", "1"]]),
  ...start(x, "xmlns:e", [["xmlns:xmlns", "v"]], true),
  ...end(x, "p:root"),
]));

add("the namespaces feature off, no handler", one({ namespaces: false, noHandler: true }, (x) => [
  ...start(x, "p:root", [["xmlns:p", "http://p/"]]),
  ...start(x, "e", [], true),
  ...end(x, "p:root"),
]));

add("elements with no handler: the bindings made all the same", one({ noHandler: true }, (x) => [
  ...start(x, "p:root", [["xmlns:p", "http://p/"], ["p:x", "1"]]),
  ...start(x, "u:e", [["xmlns:q", "http://q/"]], true),
  ...end(x, "p:root"),
]));

add("elements with only prefix-mapping events passed", one({}, (x) => [
  set("b" + x, "fOnlyPassPrefixMappingEvents", true),
  ...start(x, "p:root", [["xmlns:p", "http://p/"], ["p:x", "1"]]),
  ...start(x, "e", [["xmlns:q", "http://q/"]], true),
  ...end(x, "p:root"),
]));

// ---- The constructor's context --------------------------------------------------------------------------------

const ctx = (x: string): { ref: string; steps: Step[] } => ({
  ref: "ctx" + x,
  steps: [
    { new: NS, desc: "()V", args: [], as: "ctx" + x },
    call("ctx" + x, "declarePrefix", `(${S}${S})Z`, [i("p"), i("http://outer-p/")]),
    call("ctx" + x, "declarePrefix", `(${S}${S})Z`, [i("o"), i("http://outer-o/")]),
    call("ctx" + x, "pushContext", "()V"),
    call("ctx" + x, "declarePrefix", `(${S}${S})Z`, [i("p"), i("http://inner-p/")]),
    call("ctx" + x, "declarePrefix", `(${S}${S})Z`, [i(""), i("http://inner-default/")]),
  ],
});
add("the constructor's NamespaceContext: two contexts, a prefix in both, xml and xmlns already bound", (() => {
  const x = next();
  return [
    ...setup(x, { context: ctx(x) }),
    ...start(x, "p:a", [["o:x", "1"], ["xml:lang", "en"]]),
    ...start(x, "b", [], true),
    ...end(x, "p:a"),
    call("b" + x, "reset", `(${MGRD})V`, [r("cm" + x)]),
    ...start(x, "o:c", [], true),
  ];
})());

// Three contexts, its array exactly full (xml and xmlns and 14 declarations, 32 entries): reset reads each level's
// declared prefixes, the parent levels through NamespaceSupport$Context, whose getURI searches the whole stack.
const DEEP: [string, string][][] = [
  [["p", "http://outer-p/"], ["o", "http://o/"], ["a1", "http://a1/"], ["a2", "http://a2/"], ["a3", "http://a3/"], ["a4", "http://a4/"]],
  [["m", "http://m/"], ["p", "http://mid-p/"], ["b1", "http://b1/"], ["b2", "http://b2/"], ["b3", "http://b3/"]],
  [["p", "http://inner-p/"], ["", "http://inner-default/"], ["c1", "http://c1/"]],
];
const deep = (x: string, reset = false): { ref: string; steps: Step[] } => ({
  ref: "ctx" + x,
  steps: [
    { new: NS, desc: "()V", args: [], as: "ctx" + x },
    ...(reset ? [call("ctx" + x, "reset", "()V")] : []),
    ...DEEP.flatMap((level, k) => [
      ...(k === 0 ? [] : [call("ctx" + x, "pushContext", "()V")]),
      ...level.map(([p, u]) => call("ctx" + x, "declarePrefix", `(${S}${S})Z`, [i(p), i(u)])),
    ]),
  ],
});
const deepScenario = (reset: boolean): Step[] => {
  const x = next();
  return [
    ...setup(x, { context: deep(x, reset) }),
    ...start(x, "p:a", [["a1:x", "1"], ["a4:y", "2"], ["b1:z", "3"], ["b3:w", "4"], ["c1:v", "5"], ["m:u", "6"], ["o:t", "7"]]),
    ...start(x, "e", [], true),
    ...end(x, "p:a"),
  ];
};
// Never reset, the support's first declarations are in context 0, which getParentContext never reaches (it stops
// at 1), so they are not passed on; reset first, context 1 begins at 0 (reset leaves fContext[1] as it was) and
// holds xml and xmlns, which the binder's reset finds already bound.
add("the constructor's NamespaceContext three contexts deep, its array full, never reset", deepScenario(false));
add("the constructor's NamespaceContext three contexts deep, reset first", deepScenario(true));

add("one local name in two namespaces, and unprefixed", one({}, (x) => [
  ...start(x, "e", [["xmlns:a", "http://1/"], ["xmlns:b", "http://2/"], ["a:x", "1"], ["b:x", "2"], ["x", "3"]], true),
]));

// ---- Without reset, and with continue-after-fatal-error off ---------------------------------------------------

add("no reset: the namespaces flag false, then set, the symbol table and error reporter null", one({ noReset: true }, (x) => [
  get("b" + x, "fNamespaces"),
  ...start(x, "p:a", [["xmlns:p", "http://p/"]]),
  set("b" + x, "fNamespaces", true),
  ...start(x, "b", [["xmlns:p", "http://p/"]]),
  ...start(x, "xmlns:c", []),
  ...start(x, "u:d", []),
  call("b" + x, "setProperty", `(${S}${O})V`, [P_ST, r("st" + x)]),
  ...start(x, "e", [["xmlns:p", "http://p/"]]),
  ...start(x, "f", [["xmlns:p", ""]]),
]));

add("continue-after-fatal-error off: the first report throws", one({ continueAfterFatal: false }, (x) => [
  ...start(x, "u:a", [["xmlns:p", "http://p/"]]),
  ...start(x, "b", [["xmlns:q", "http://q/"]]),
]));

// ---- Through the real scanner -----------------------------------------------------------------------------------

/** The document scanner over doc, its document handler the binder "b<x>", scanned whole. */
function scanned(doc: string): Step[] {
  const x = next();
  return [
    ...setup(x, {}),
    { new: EM, desc: "()V", args: [], as: "m" + x },
    call("m" + x, "getEntityScanner", "()Lorg/apache/xerces/impl/XMLEntityScanner;", [], "es" + x),
    call("er" + x, "setDocumentLocator", "(Lorg/apache/xerces/xni/XMLLocator;)V", [r("es" + x)]),
    { new: VM, desc: "()V", args: [], as: "vm" + x },
    { double: "xmlEntityResolver", byId: {}, as: "res" + x },
    {
      double: "xmlComponentManager",
      as: "cme" + x,
      features: { [F_VALIDATION]: false, [F_EXT_GE]: true, [F_EXT_PE]: true, [FF + "allow-java-encodings"]: false, [FF + "warn-on-duplicate-entitydef"]: false },
      properties: { [P_ST]: r("st" + x), [P_ER]: r("er" + x), [PP + "internal/entity-resolver"]: r("res" + x), [P_VM]: r("vm" + x) },
    },
    call("m" + x, "reset", `(${MGRD})V`, [r("cme" + x)]),
    {
      double: "xmlComponentManager",
      as: "cmt" + x,
      features: { [F_VALIDATION]: false, [F_CHARREFS]: true },
      properties: { [P_ST]: r("st" + x), [P_ER]: r("er" + x), [P_EM]: r("m" + x) },
    },
    { new: DT, desc: "()V", args: [], as: "t" + x },
    call("t" + x, "reset", `(${MGRD})V`, [r("cmt" + x)]),
    {
      double: "xmlComponentManager",
      as: "cmd" + x,
      features: { [F_VALIDATION]: false, [F_NAMESPACES]: true, [F_CHARREFS]: true, [F_BUILTIN]: true, [F_LOADDTD]: true },
      properties: { [P_ST]: r("st" + x), [P_ER]: r("er" + x), [P_EM]: r("m" + x), [P_DTD]: r("t" + x), [P_VM]: r("vm" + x) },
    },
    { new: DS, desc: "()V", args: [], as: "s" + x },
    call("s" + x, "reset", `(${MGRD})V`, [r("cmd" + x)]),
    call("s" + x, "setDocumentHandler", "(Lorg/apache/xerces/xni/XMLDocumentHandler;)V", [r("b" + x)]),
    { new: SR, desc: `(${S})V`, args: [doc], as: "rd" + x },
    { new: IS, desc: ISD, args: [null, BASE + "doc.xml", BASE, r("rd" + x), null], as: "in" + x },
    call("s" + x, "setInputSource", ISRC, [r("in" + x)]),
    call("s" + x, "scanDocument", "(Z)Z", [true]),
  ];
}

add("a document through the real scanner, its names the scanner's symbols", scanned(
  "<?xml version='1.0'?><!DOCTYPE r [<!ATTLIST r xmlns:d CDATA 'http://dtd/'>]>" +
    "<r xmlns='http://d/' xmlns:p='http://p/' p:a='1' b='2'><p:c xmlns:p='http://p2/' p:x='3'/><d:e/>" +
    "<f xmlns=''><g/></f><xml:h xml:lang='en'/><u:i/><j u:k='4' xmlns:m='http://p/' p:y='5' m:y='6'/></r>",
));
add("a document through the real scanner, each namespace error", scanned(
  "<r><xmlns:a/><b xmlns:xmlns='http://n/'/><c xmlns:p='http://www.w3.org/2000/xmlns/'/><e xmlns:xml='http://o/'/>" +
    "<g xmlns:p='http://www.w3.org/XML/1998/namespace'/><i xmlns:p=''/></r>",
));

console.log(JSON.stringify(scenarios, null, 1));
