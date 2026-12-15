/**
 * Call scenarios for cp-xml.md section 6 entry 13b: org.apache.xerces.parsers' XMLParser, AbstractXMLDocumentParser,
 * AbstractSAXParser (with AttributesProxy and LocatorProxy) and SAXParser: whole documents as SAX events, and the
 * four classes' methods called alone. For oracle/call-oracle.js:
 *
 *   node --experimental-strip-types oracle/scenarios/xerces-sax-parser.ts > oracle/scenarios/xerces-sax-parser.json
 *   npm run oracle -- call oracle/scenarios/xerces-sax-parser.json oracle/golden/xerces-sax-parser.json
 *
 * The parser is SAXParser with the configuration its own constructor finds. The doubles are the application's
 * side only: the five handlers (saxHandler), the error handler and the entity resolver. With "err": true every
 * event is recorded with its arguments as they are at the call.
 *
 * Where the branches part:
 * - The constructors: the configuration by its system property and by the fallback (no property, no properties file,
 *   no service entry), a configuration that cannot be made, a symbol table and a grammar pool.
 * - The handlers: none, each alone, all five together; the SAX1 DocumentHandler, whose setter is outside the slice,
 *   by setting the field.
 * - namespaces and namespace-prefixes, each on and off, on a document with xmlns attributes.
 * - A SAXException and a RuntimeException out of every callback of every handler.
 * - parse's two catches, each with no cause, a SAXException, an IOException and another exception as the cause: the
 *   error handler's exception decides which (ErrorHandlerWrapper).
 * - Every feature and property name the getters and setters test, with both types of refusal.
 * - Schema-normalized values, which only a schema validator gives (step 7), from PSVI doubles.
 * - Every callback called alone with null arguments, with each handler set and not.
 */
import type { Scenario, Step } from "./messages.ts";

const SP = "org.apache.xerces.parsers.SAXParser";
const STD = "org.apache.xerces.parsers.StandardParserConfiguration";
const CONFIG = "org.apache.xerces.xni.parser.XMLParserConfiguration";
const ST = "org.apache.xerces.util.SymbolTable";
const XAI = "org.apache.xerces.util.XMLAttributesImpl";
const AI = "org.apache.xerces.util.AugmentationsImpl";
const QN = "org.apache.xerces.xni.QName";
const XSTR = "org.apache.xerces.xni.XMLString";
const RIDI = "org.apache.xerces.util.XMLResourceIdentifierImpl";
const LPROXY = "org.apache.xerces.parsers.AbstractSAXParser$LocatorProxy";
const SR = "java.io.StringReader";
const IS = "org.xml.sax.InputSource";
const XIS = "org.apache.xerces.xni.parser.XMLInputSource";
const SE = "org.xml.sax.SAXException";
const XNI = "org.apache.xerces.xni.XNIException";
const SPE = "org.xml.sax.SAXParseException";

const S = "Ljava/lang/String;";
const O = "Ljava/lang/Object;";
const E = "Ljava/lang/Exception;";
const AUG = "Lorg/apache/xerces/xni/Augmentations;";
const XS = "Lorg/apache/xerces/xni/XMLString;";
const RID = "Lorg/apache/xerces/xni/XMLResourceIdentifier;";
const QND = "Lorg/apache/xerces/xni/QName;";
const XAD = "Lorg/apache/xerces/xni/XMLAttributes;";
const LOC = "Lorg/apache/xerces/xni/XMLLocator;";
const ISD = "Lorg/xml/sax/InputSource;";

const SAXF = "http://xml.org/sax/features/";
const SAXP = "http://xml.org/sax/properties/";
const FF = "http://apache.org/xml/features/";
const PP = "http://apache.org/xml/properties/";
const F_NS = SAXF + "namespaces";
const F_NSP = SAXF + "namespace-prefixes";
const F_VALIDATION = SAXF + "validation";
const F_NORMALIZED = FF + "validation/schema/normalized-value";
const P_LEX = SAXP + "lexical-handler";
const P_DECL = SAXP + "declaration-handler";
const P_RES = PP + "internal/entity-resolver";
const P_ERR = PP + "internal/error-handler";
const P_ST = PP + "internal/symbol-table";
const P_POOL = PP + "internal/grammar-pool";
const BASE = "http://h/a/";

type Ref = { ref: string };
const r = (ref: string): Ref => ({ ref });
const i = (text: string): { intern: string } => ({ intern: text });
const part = (p: string | null): { intern: string } | null => (p === null ? null : i(p));
const call = (ref: string, method: string, desc: string, args: unknown[] = [], as?: string): Step =>
  as === undefined ? { call: ref, method, desc, args } : { call: ref, method, desc, args, as };
const get = (ref: string, field: string, as?: string): Step => (as === undefined ? { get: ref, field } : { get: ref, field, as });
const set = (ref: string, field: string, value: unknown): Step => ({ set: ref, field, value });
const same = (a: string, b: string): Step => ({ same: [a, b] });
const codes = (s: string): number[] => [...s].map((c) => c.charCodeAt(0));

/** An IOException "Stream closed" as the ref: a closed StringReader read. */
const ioException = (as: string): Step[] => [
  { new: SR, desc: `(${S})V`, args: [""], as: as + "rd" },
  call(as + "rd", "close", "()V"),
  { ...call(as + "rd", "read", "([CII)I", [[0], 0, 1]), thrownAs: as } as Step,
];
/** A NullPointerException as the ref: a new AttributesProxy, which has no attributes, asked for their number. */
const nullPointer = (as: string): Step[] => [
  { new: SP, desc: "()V", args: [], as: as + "p" },
  get(as + "p", "fAttributesProxy", as + "x"),
  { ...call(as + "x", "getLength", "()I"), thrownAs: as } as Step,
];

const scenarios: Scenario[] = [];
/** A scenario whose parser's configuration is named by the system property, so nothing but the class path is read. */
const add = (name: string, steps: Step[], more: Partial<Scenario> = {}): void => {
  scenarios.push({ name, err: true, props: { [CONFIG]: STD }, ...more, steps: [{ contextLoader: "scenario" } as Step, ...steps] } as Scenario);
};

const parser = (p = "p"): Step => ({ new: SP, desc: "()V", args: [], as: p });
const setF = (f: string | null, v: boolean, p = "p"): Step => call(p, "setFeature", `(${S}Z)V`, [f, v]);
const getF = (f: string | null, p = "p"): Step => call(p, "getFeature", `(${S})Z`, [f]);
const setP = (n: string | null, v: unknown, p = "p"): Step => call(p, "setProperty", `(${S}${O})V`, [n, v]);
const parse = (src: string, extra: Partial<Step> = {}, p = "p"): Step => ({ ...call(p, "parse", `(${ISD})V`, [r(src)]), ...extra }) as Step;

type Kind = "content" | "document" | "dtd" | "lexical" | "decl";
const KINDS: readonly Kind[] = ["content", "document", "dtd", "lexical", "decl"];
const handler = (kind: Kind, as: string, throws?: Record<string, Ref>): Step => ({ double: "saxHandler", kind, ...(throws === undefined ? {} : { throws }), as }) as unknown as Step;
/** The step that gives the parser the handler. */
const give = (kind: Kind, h: string | null, p = "p"): Step => {
  const v = h === null ? null : r(h);
  if (kind === "content") return call(p, "setContentHandler", "(Lorg/xml/sax/ContentHandler;)V", [v]);
  if (kind === "dtd") return call(p, "setDTDHandler", "(Lorg/xml/sax/DTDHandler;)V", [v]);
  if (kind === "lexical") return setP(P_LEX, v, p);
  if (kind === "decl") return setP(P_DECL, v, p);
  return set(p, "fDocumentHandler", v);
};
const handlers = (kinds: readonly Kind[] = KINDS, p = "p"): Step[] => kinds.flatMap((k) => [handler(k, k + p), give(k, k + p, p)]);
const errors = (throws?: Record<string, Ref>, p = "p"): Step[] => [
  { double: "saxErrorHandler", ...(throws === undefined ? {} : { throws }), as: "eh" + p } as Step,
  call(p, "setErrorHandler", "(Lorg/xml/sax/ErrorHandler;)V", [r("eh" + p)]),
];
/** The InputSource "in<x>" over the text, its system id http://h/a/<x>.xml. */
const source = (x: string, s: string, pub: string | null = null): Step[] => [
  { new: SR, desc: `(${S})V`, args: [s], as: "rd" + x },
  { new: IS, desc: "()V", args: [], as: "in" + x },
  call("in" + x, "setCharacterStream", "(Ljava/io/Reader;)V", [r("rd" + x)]),
  call("in" + x, "setSystemId", `(${S})V`, [`${BASE}${x}.xml`]),
  ...(pub === null ? [] : [call("in" + x, "setPublicId", `(${S})V`, [pub])]),
];
/** An XNI resolver, given by its property, answering each literal system id with a text. */
const resolver = (texts: Record<string, string>, p = "p"): Step[] => {
  const byId: Record<string, Ref> = {};
  const steps: Step[] = [];
  Object.entries(texts).forEach(([id, s], n) => {
    steps.push(
      { new: SR, desc: `(${S})V`, args: [s], as: `xr${n}` },
      { new: XIS, desc: `(${S}${S}${S}Ljava/io/Reader;${S})V`, args: [null, id, BASE, r(`xr${n}`), null], as: `xi${n}` },
    );
    byId[id] = r(`xi${n}`);
  });
  return [...steps, { double: "xmlEntityResolver", byId, as: "res" }, setP(P_RES, r("res"), p)];
};

const xstr = (as: string, s: string, offset = 0, length = s.length - offset): Step[] => [{ new: XSTR, desc: "()V", args: [], as }, call(as, "setValues", "([CII)V", [codes(s), offset, length])];
const qn = (as: string, prefix: string | null, local: string | null, raw: string | null, uri: string | null): Step => ({ new: QN, desc: `(${S}${S}${S}${S})V`, args: [part(prefix), part(local), part(raw), part(uri)], as });
const rid = (as: string, pub: string | null, lit: string | null, base: string | null, exp: string | null): Step => ({ new: RIDI, desc: `(${S}${S}${S}${S})V`, args: [pub, lit, base, exp], as });
type Att = [prefix: string | null, local: string, uri: string | null, type: string, value: string | null];
const attrs = (as: string, list: readonly Att[]): Step[] => [
  { new: XAI, desc: "()V", args: [], as },
  ...list.flatMap(([prefix, local, uri, type, value], n) => [
    qn(`${as}q${n}`, prefix, local, prefix === null ? local : `${prefix}:${local}`, uri),
    call(as, "addAttribute", `(${QND}${S}${S})I`, [r(`${as}q${n}`), i(type), value]),
  ]),
];
/** Puts the pair in an AugmentationsImpl as putItem would (the port translates no putItem yet). */
const put = (aug: string, name: string, value: Ref): Step[] => [
  get(aug, "fAugmentationsContainer", aug + "c"),
  set(aug + "c", "fAugmentations", [name, value, ...new Array<null>(18).fill(null)]),
  set(aug + "c", "fNumEntries", 1),
];

// ---- The constructors -----------------------------------------------------------------------------------

const FIELDS = ["fConfiguration", "fInDTD", "fNamespaces", "fNamespacePrefixes", "fNormalizeData", "fContentHandler", "fDocumentHandler", "fDTDHandler", "fDeclHandler", "fLexicalHandler", "fQName", "fParseInProgress", "fAttributesProxy", "fAugmentations"];
/** What a new parser holds, and what its constructors told the configuration. */
const state = (p = "p"): Step[] => [
  ...FIELDS.map((f) => get(p, f)),
  { ...get(p, "fCharBuffer"), canon: "chars" } as Step,
  get(p, "fConfiguration", p + "cfg"),
  get(p + "cfg", "fRecognizedFeatures"),
  get(p + "cfg", "fRecognizedProperties"),
  get(p + "cfg", "fDocumentHandler", p + "h1"),
  get(p + "cfg", "fDTDHandler", p + "h2"),
  get(p + "cfg", "fDTDContentModelHandler", p + "h3"),
  same(p, p + "h1"),
  same(p, p + "h2"),
  same(p, p + "h3"),
  getF(FF + "scanner/notify-builtin-refs", p),
];
add("SAXParser(): the configuration the system property names", [parser(), ...state()]);
add("SAXParser(): the fallback, with no property, no properties file and no service entry", [parser(), ...state(), ...handlers(["content"]), ...source("f", "<a>t</a>"), parse("inf")], {
  files: true,
  props: { [CONFIG]: null },
  javaHome: "${FILES}",
});
add("SAXParser(): a configuration that is not there, and one of another class", [parser("q")], { props: { [CONFIG]: "absent.Configuration" } });
add("SAXParser(): the property names a class that is no configuration", [parser("q")], { props: { [CONFIG]: ST } });
add("SAXParser(SymbolTable, XMLGrammarPool): each given and null", [
  { new: ST, desc: "()V", args: [], as: "st" },
  { double: "xmlGrammarPool", initial: null, retrieves: null, as: "gp" },
  ...([[r("st"), r("gp")], [r("st"), null], [null, r("gp")], [null, null]] as [Ref | null, Ref | null][]).flatMap(([st, gp], n): Step[] => [
    { new: SP, desc: "(Lorg/apache/xerces/util/SymbolTable;Lorg/apache/xerces/xni/grammars/XMLGrammarPool;)V", args: [st, gp], as: "p" + n },
    get("p" + n, "fConfiguration", "c" + n),
    call("c" + n, "getProperty", `(${S})${O}`, [P_ST], "t" + n),
    same("st", "t" + n),
    call("c" + n, "getProperty", `(${S})${O}`, [P_POOL]),
  ]),
]);
add("the recognized names of each class", [
  ...[["org.apache.xerces.parsers.XMLParser", ["RECOGNIZED_PROPERTIES"]], ["org.apache.xerces.parsers.AbstractSAXParser", ["RECOGNIZED_FEATURES", "RECOGNIZED_PROPERTIES"]], [SP, ["RECOGNIZED_FEATURES", "RECOGNIZED_PROPERTIES"]]].flatMap(([cls, fields], c) =>
    (fields as string[]).flatMap((f, n): Step[] => {
      const len = c === 0 ? 2 : c === 1 ? (n === 0 ? 4 : 3) : n === 0 ? 1 : 2;
      return [get(cls as string, f, `a${c}${n}`), ...Array.from({ length: len }, (_, k): Step => ({ element: `a${c}${n}`, index: k }))];
    }),
  ),
]);

// ---- Whole documents --------------------------------------------------------------------------------------

const DTD = [
  "<!ELEMENT r (a|b|e)*>", "<!ELEMENT a (#PCDATA)>", "<!ELEMENT b EMPTY>", "<!ELEMENT e (a,(b|a)?,b+)>",
  "<!NOTATION gif PUBLIC 'pgif' 'gif.exe'>", "<!NOTATION png SYSTEM 'png.exe'>",
  "<!ATTLIST a id ID #IMPLIED kind (x|y|z) 'x' n NOTATION (gif|png) #IMPLIED t NMTOKENS #IMPLIED f CDATA #FIXED 'fix' q CDATA #REQUIRED>",
  "<!ENTITY in 'in &lt;side&gt;'>", "<!ENTITY ex PUBLIC 'pex' 'ex.ent'>", "<!ENTITY pic SYSTEM 'pic.gif' NDATA gif>",
  "<!ENTITY % pe '<!ELEMENT z ANY>'>", "%pe;",
].join("\n");
const DOC = [
  "<?xml version='1.0' encoding='UTF-8' standalone='no'?>", "<!-- before -->", "<?target some data?>", "<!DOCTYPE r PUBLIC 'pub' 'r.dtd' [", "<!-- in the subset -->", "<?inner pi?>", "<!ENTITY own 'mine'>", "]>",
  "<r xmlns='urn:d' xmlns:p='urn:p'>", "  <a q='1' kind='y' p:w='2'>text &in; &own; &amp; &#65;</a>", "  <b/>", "  <e><a q=' 3  4 '/><b></b></e>", "  <a q=''>&ex;<![CDATA[ <raw> ]]></a>", "  <!-- inside --><?late?>", "</r>", "<!-- after -->",
].join("\n");
const ENTITIES = { "r.dtd": `<?xml version='1.0' encoding='UTF-8'?>${DTD}<![INCLUDE[<!ENTITY cond 'c'>]]><![IGNORE[<!ENTITY no 'n'>]]>`, "ex.ent": "<?xml version='1.0' encoding='UTF-8'?>external <!-- in ex --> text" };

add("a whole document, every handler", [parser(), ...handlers(), ...errors(), ...resolver(ENTITIES), ...source("doc", DOC, "pubdoc"), parse("indoc"), get("p", "fInDTD"), get("p", "fNamespaces"), get("p", "fNormalizeData")]);
for (const k of KINDS) add(`a whole document, the ${k} handler alone`, [parser(), ...handlers([k]), ...resolver(ENTITIES), ...source("doc", DOC), parse("indoc")]);
add("a whole document, no handler", [parser(), ...resolver(ENTITIES), ...source("doc", DOC), parse("indoc")]);
add("a whole document, validation on", [parser(), ...handlers(), ...errors(), setF(F_VALIDATION, true), ...resolver(ENTITIES), ...source("doc", DOC), parse("indoc")]);

const NSDOC = "<p:r xmlns:p='urn:p' a='1' p:b='2' xmlns='urn:d'><c xmlns='' xmlns:q='urn:q' q:z='3' y='4'/><d/></p:r>";
for (const ns of [true, false]) {
  for (const prefixes of [true, false]) {
    add(`namespaces ${ns}, namespace-prefixes ${prefixes}`, [parser(), ...handlers(["content", "document"]), setF(F_NS, ns), setF(F_NSP, prefixes), getF(F_NS), getF(F_NSP), ...source("ns", NSDOC), parse("inns"), get("p", "fNamespaces"), get("p", "fNamespacePrefixes")]);
  }
}
add("the features set on the configuration are read at the next parse", [
  parser(),
  ...handlers(["content"]),
  get("p", "fConfiguration", "cfg"),
  call("cfg", "setFeature", `(${S}Z)V`, [F_NS, false]),
  call("cfg", "setFeature", `(${S}Z)V`, [F_NSP, true]),
  call("cfg", "setFeature", `(${S}Z)V`, [F_NORMALIZED, false]),
  ...["fNamespaces", "fNamespacePrefixes", "fNormalizeData"].map((f) => get("p", f)),
  set("p", "fInDTD", true),
  call("p", "reset", "()V"),
  ...["fNamespaces", "fNamespacePrefixes", "fNormalizeData", "fInDTD", "fAugmentations"].map((f) => get("p", f)),
  ...source("ns", NSDOC),
  parse("inns"),
]);
add("a second parse on the same parser, after a good one and after a failed one", [
  parser(),
  ...handlers(["content", "lexical"]),
  ...source("one", "<a><!--c--></a>"),
  parse("inone"),
  ...source("two", "<a><b></a>"),
  parse("intwo"),
  ...source("three", "<x y='z'/>"),
  parse("inthree"),
  give("content", null),
  give("lexical", null),
  ...source("four", "<a/>"),
  parse("infour"),
]);

const UTF16 = "fffe" + [..."<a>\u00e9</a>"].map((c) => c.charCodeAt(0).toString(16).padStart(2, "0") + "00").join("");
add("parse(InputSource): a byte stream, an encoding, the ids, and a null source", [
  parser(),
  ...handlers(["content"]),
  { double: "inputStream", bytes: UTF16, as: "bytes" } as Step,
  { new: IS, desc: `(${S})V`, args: [BASE + "b.xml"], as: "in1" },
  call("in1", "setByteStream", "(Ljava/io/InputStream;)V", [r("bytes")]),
  parse("in1"),
  { double: "inputStream", bytes: "3c613ee93c2f613e", as: "latin" } as Step,
  { new: IS, desc: `(${S})V`, args: [BASE + "l.xml"], as: "in2" },
  call("in2", "setByteStream", "(Ljava/io/InputStream;)V", [r("latin")]),
  call("in2", "setEncoding", `(${S})V`, ["ISO-8859-1"]),
  parse("in2"),
  call("p", "parse", `(${ISD})V`, [null]),
  call("p", "parse", "(Lorg/apache/xerces/xni/parser/XMLInputSource;)V", [null]),
]);
add("parse(InputSource): an IOException from the stream passes through", [
  parser(),
  ...handlers(["content"]),
  ...ioException("ioe"),
  { double: "saxEntityResolver", throws: r("ioe"), as: "sr" } as Step,
  call("p", "setEntityResolver", "(Lorg/xml/sax/EntityResolver;)V", [r("sr")]),
  ...source("x", "<!DOCTYPE a [<!ENTITY e SYSTEM 'e.ent'>]><a>&e;</a>"),
  parse("inx", { thrownAs: "t" }),
  same("ioe", "t"),
]);
add("setEntityResolver: an answer, null, and the exceptions it throws", [
  ...source("ans", "<!ELEMENT a ANY>"),
  ...["ans", "null", "se", "rte"].flatMap((k): Step[] => [
    parser("p" + k),
    ...handlers(["content", "decl"], "p" + k),
    ...(k === "se" ? [{ new: SE, desc: `(${S})V`, args: ["refused"], as: "xse" }] : k === "rte" ? nullPointer("xrte") : []),
    (k === "ans" || k === "null" ? { double: "saxEntityResolver", source: k === "ans" ? r("inans") : null, as: "r" + k } : { double: "saxEntityResolver", throws: r("x" + k), as: "r" + k }) as Step,
    call("p" + k, "setEntityResolver", "(Lorg/xml/sax/EntityResolver;)V", [r("r" + k)]),
    ...(k === "null" ? [] : [...source("d" + k, "<!DOCTYPE a SYSTEM 'a.dtd'><a/>"), parse("ind" + k, {}, "p" + k)]),
  ]),
  call("pans", "setEntityResolver", "(Lorg/xml/sax/EntityResolver;)V", [null]),
]);

// ---- What the handlers throw ------------------------------------------------------------------------------

const CALLBACKS: Readonly<Record<Kind, readonly string[]>> = {
  content: ["setDocumentLocator", "startDocument", "endDocument", "startPrefixMapping", "endPrefixMapping", "startElement", "endElement", "characters", "ignorableWhitespace", "processingInstruction"],
  document: ["setDocumentLocator", "startDocument", "endDocument", "startElement", "endElement", "characters", "ignorableWhitespace", "processingInstruction"],
  dtd: ["notationDecl", "unparsedEntityDecl"],
  lexical: ["startDTD", "endDTD", "startEntity", "endEntity", "startCDATA", "endCDATA", "comment"],
  decl: ["elementDecl", "attributeDecl", "internalEntityDecl", "externalEntityDecl"],
};
const SHORT = "<!DOCTYPE r [<!ELEMENT r (a)*><!ELEMENT a ANY><!ATTLIST a k CDATA 'v'><!NOTATION n SYSTEM 'n'><!ENTITY i 'x'><!ENTITY e SYSTEM 'e'><!ENTITY u SYSTEM 'u' NDATA n>]><r xmlns:p='urn:p'> <a>t&i;<![CDATA[c]]><!--m--><?pi d?></a></r>";
for (const k of KINDS) {
  add(`a SAXException and a RuntimeException from each callback of the ${k} handler`, [
    { new: SE, desc: `(${S})V`, args: ["thrown"], as: "se" },
    ...nullPointer("rte"),
    // setDocumentLocator declares no exception, so no handler can throw a SAXException from it.
    ...CALLBACKS[k].flatMap((m, n): Step[] =>
      (m === "setDocumentLocator" ? ["rte"] : ["se", "rte"]).flatMap((x): Step[] => {
        const p = `p${n}${x}`;
        return [parser(p), setF(F_VALIDATION, true, p), handler(k, "h" + p, { [m]: r(x) }), give(k, "h" + p, p), ...source("s" + p, SHORT), parse("ins" + p, { thrownAs: "t" + p }, p), same(x, "t" + p)];
      }),
    ),
  ]);
}

// ---- parse(InputSource)'s two catches ---------------------------------------------------------------------

const CAUSES: readonly [string, Step[]][] = [
  ["none", []],
  ["sax", [{ new: SE, desc: `(${S})V`, args: ["inner"], as: "csax" }]],
  ["spe", [{ new: SPE, desc: `(${S}${S}${S}II)V`, args: ["innermost", null, "in", 5, 6], as: "cspe" }]],
  ["io", ioException("cio")],
  ["npe", nullPointer("cnpe")],
  ["xni", [{ new: XNI, desc: `(${S})V`, args: ["state"], as: "cxni" }]],
];
for (const [kind, cls, desc, before] of [["XMLParseException", SPE, `(${S}${S}${S}II${E})V`, ["outer", "pub", "sys", 3, 4]], ["XNIException", SE, `(${S}${E})V`, ["outer"]]] as [string, string, string, unknown[]][]) {
  add(`parse: an ${kind} whose cause is none, a SAXException, an IOException and another exception`, [
    ...CAUSES.flatMap(([c, make]): Step[] => {
      const p = "p" + c;
      return [
        ...make,
        { new: cls, desc, args: [...before, c === "none" ? null : r("c" + c)], as: "x" + c },
        parser(p),
        ...errors({ fatalError: r("x" + c) }, p),
        ...source("bad" + c, "<a>"),
        parse("inbad" + c, { thrownAs: "t" + c }, p),
        ...(c === "none" ? [] : [same("c" + c, "t" + c)]),
        call("t" + c, "getMessage", `()${S}`),
        ...(c === "io" ? [] : [call("t" + c, "getException", `()${E}`)]),
        ...(kind === "XMLParseException" && c === "none" ? [call("t" + c, "getPublicId", `()${S}`), call("t" + c, "getSystemId", `()${S}`), call("t" + c, "getLineNumber", "()I"), call("t" + c, "getColumnNumber", "()I")] : []),
      ];
    }),
  ]);
}
add("parse: a well-formedness error with no error handler, with one that returns, and with a null one", [
  parser(),
  ...source("bad", "<a>\n<b></a>", "pubbad"),
  parse("inbad", { thrownAs: "t" }),
  ...["getMessage", "getPublicId", "getSystemId"].map((m) => call("t", m, `()${S}`)),
  call("t", "getLineNumber", "()I"),
  call("t", "getColumnNumber", "()I"),
  call("t", "getException", `()${E}`),
  ...errors(),
  ...source("bad2", "<a>\n<b></a>"),
  parse("inbad2"),
  call("p", "setErrorHandler", "(Lorg/xml/sax/ErrorHandler;)V", [null]),
  ...source("bad3", "<a>\n<b></a>"),
  parse("inbad3"),
]);

// ---- org.xml.sax's own classes, as the parser makes them ---------------------------------------------------

const LI = "org.xml.sax.helpers.LocatorImpl";
const spe = (loc: Ref | null, as: string): Step[] => [
  { new: SPE, desc: `(${S}Lorg/xml/sax/Locator;)V`, args: ["said", loc], as },
  ...["getPublicId", "getSystemId", "getMessage"].map((m) => call(as, m, `()${S}`)),
  call(as, "getLineNumber", "()I"),
  call(as, "getColumnNumber", "()I"),
  call(as, "getException", `()${E}`),
  call(as, "toString", `()${S}`),
];
add("LocatorImpl, new and set, and SAXParseException(String, Locator) over it and over null", [
  { new: LI, desc: "()V", args: [], as: "li" },
  ...["getPublicId", "getSystemId"].map((m) => call("li", m, `()${S}`)),
  ...["getLineNumber", "getColumnNumber"].map((m) => call("li", m, "()I")),
  ...spe(r("li"), "e1"),
  call("li", "setPublicId", `(${S})V`, ["pub"]),
  call("li", "setSystemId", `(${S})V`, ["sys"]),
  call("li", "setLineNumber", "(I)V", [7]),
  call("li", "setColumnNumber", "(I)V", [-1]),
  ...["getPublicId", "getSystemId"].map((m) => call("li", m, `()${S}`)),
  ...["getLineNumber", "getColumnNumber"].map((m) => call("li", m, "()I")),
  ...spe(r("li"), "e2"),
  ...spe(null, "e3"),
  // The exception keeps what the locator said when it was made.
  call("li", "setSystemId", `(${S})V`, [null]),
  call("e2", "getSystemId", `()${S}`),
]);
add("SAXNotRecognizedException and SAXNotSupportedException: a message and none", [
  ...["org.xml.sax.SAXNotRecognizedException", "org.xml.sax.SAXNotSupportedException"].flatMap((cls, c) =>
    ["said", null].flatMap((m, n): Step[] => [
      { new: cls, desc: `(${S})V`, args: [m], as: `e${c}${n}` },
      call(`e${c}${n}`, "getMessage", `()${S}`),
      call(`e${c}${n}`, "getException", `()${E}`),
      call(`e${c}${n}`, "toString", `()${S}`),
    ]),
  ),
]);

// ---- The names --------------------------------------------------------------------------------------------

const FEATURES = [F_NS, F_NSP, SAXF + "string-interning", F_VALIDATION, SAXF + "other", SAXF, F_NORMALIZED, FF + "continue-after-fatal-error", FF + "validation/default-attribute-values", FF + "other", "urn:other", "", null];
const PROPERTIES = [P_LEX, P_DECL, SAXP + "dom-node", SAXP + "xml-string", SAXP + "other", SAXP, P_ERR, PP + "other", "urn:other", "", null];
add("setFeature and getFeature: every name, on and off", [parser(), ...FEATURES.flatMap((f) => [getF(f), setF(f, true), getF(f), setF(f, false), getF(f)]), ...["fNamespaces", "fNamespacePrefixes"].map((f) => get("p", f))]);
// The parser keeps the two namespace settings at once, not at the next reset; string-interning never reaches the
// configuration, whose own value stays unset.
add("setFeature: what the parser and its configuration hold after each call", [
  parser(),
  get("p", "fConfiguration", "cfg"),
  ...[F_NS, F_NSP, SAXF + "string-interning"].flatMap((f) =>
    [false, true, false].flatMap((v) => [setF(f, v), get("p", "fNamespaces"), get("p", "fNamespacePrefixes"), call("cfg", "getFeature", `(${S})Z`, [f])]),
  ),
]);
add("setProperty: every name, with null, a String, and its handler", [
  parser(),
  ...PROPERTIES.flatMap((n) => [setP(n, null), ...(n === P_ERR ? [] : [setP(n, "a String")])]),
  handler("lexical", "lex"),
  handler("decl", "dec"),
  setP(P_LEX, r("lex")),
  get("p", "fLexicalHandler"),
  setP(P_DECL, r("dec")),
  get("p", "fDeclHandler"),
  // A refused value leaves the handler that was there.
  setP(P_LEX, "a String"),
  get("p", "fLexicalHandler"),
  setP(P_DECL, "a String"),
  get("p", "fDeclHandler"),
  setP(P_LEX, null),
  get("p", "fLexicalHandler"),
  setP(P_DECL, null),
  get("p", "fDeclHandler"),
]);
add("a parse in progress refuses the lexical and declaration handlers", [
  parser(),
  handler("lexical", "lex"),
  handler("decl", "dec"),
  set("p", "fParseInProgress", true),
  setP(P_LEX, r("lex")),
  setP(P_DECL, r("dec")),
  get("p", "fLexicalHandler"),
  get("p", "fDeclHandler"),
  set("p", "fParseInProgress", false),
  call("p", "setLexicalHandler", "(Lorg/xml/sax/ext/LexicalHandler;)V", [r("lex")]),
  call("p", "setDeclHandler", "(Lorg/xml/sax/ext/DeclHandler;)V", [r("dec")]),
  get("p", "fLexicalHandler"),
  get("p", "fDeclHandler"),
]);
add("setDTDHandler refuses null; setContentHandler takes it", [parser(), ...handlers(["dtd", "content"]), give("dtd", null), get("p", "fDTDHandler"), give("content", null), get("p", "fContentHandler")]);

// ---- Schema-normalized values -----------------------------------------------------------------------------

const psvi = (as: string, item: "element" | "attribute", attempted: number, normalized: string | null): Step => ({ double: "psvi", item, attempted, normalized, as }) as unknown as Step;
const chars = (x: string, a: string | null, method = "characters"): Step => call("p", method, `(${XS}${AUG})V`, [r(x), a === null ? null : r(a)]);
add("characters: the schema-normalized value in place of the text", [
  parser(),
  ...handlers(["content", "document"]),
  ...xstr("x", "--text--", 2, 4),
  { new: AI, desc: "()V", args: [], as: "none" },
  chars("x", null),
  chars("x", "none"),
  // Nineteen characters fit the buffer of twenty; twenty make a new one of twice the length, kept afterwards.
  ...[null, "", "short", "n".repeat(19), "m".repeat(20), "again", "k".repeat(41)].flatMap((v, n): Step[] => [
    { new: AI, desc: "()V", args: [], as: "g" + n },
    psvi("v" + n, "element", 2, v),
    ...put("g" + n, "ELEMENT_PSVI", r("v" + n)),
    chars("x", "g" + n),
    get("p", "fCharBuffer"),
  ]),
  set("p", "fNormalizeData", false),
  chars("x", "g2"),
  set("p", "fNormalizeData", true),
  give("content", null),
  chars("x", "g2"),
  ...xstr("empty", ""),
  chars("empty", "g2"),
]);
const startEl = (q: string | null, a: string | null, aug: string | null = null): Step => call("p", "startElement", `(${QND}${XAD}${AUG})V`, [q, a, aug].map((v) => (v === null ? null : r(v))));
const ATTS: readonly Att[] = [[null, "a", null, "CDATA", " one "], ["p", "b", "urn:p", "ID", " two "], [null, "c", null, "(x|y)", " three "], [null, "d", null, "CDATA", " four "]];
add("startElement: an attribute's schema-normalized value when validation was full", [
  parser(),
  ...handlers(["content"]),
  qn("q", "p", "el", "p:el", "urn:p"),
  ...attrs("at", ATTS),
  get("at", "fAugmentations", "augs"),
  ...([[2, "ONE"], [1, "TWO"], [2, null]] as [number, string | null][]).flatMap(([attempted, v], n): Step[] => [{ element: "augs", index: n, as: "ag" + n }, psvi("v" + n, "attribute", attempted, v), ...put("ag" + n, "ATTRIBUTE_PSVI", r("v" + n))]),
  set("p", "fNormalizeData", false),
  startEl("q", "at"),
  set("p", "fNormalizeData", true),
  startEl("q", "at"),
]);

// ---- Each callback alone ----------------------------------------------------------------------------------

const XMLNS: readonly Att[] = [["xmlns", "p", "http://www.w3.org/2000/xmlns/", "CDATA", "urn:p"], [null, "a", null, "CDATA", "1"], [null, "xmlns", null, "CDATA", "urn:d"], ["xmlnsx", "b", "urn:x", "CDATA", "2"]];
for (const ns of [true, false]) {
  for (const prefixes of [true, false]) {
    add(`startElement alone: xmlns attributes, fNamespaces ${ns}, fNamespacePrefixes ${prefixes}`, [
      parser(),
      ...handlers(["document", "content"]),
      set("p", "fNamespaces", ns),
      set("p", "fNamespacePrefixes", prefixes),
      qn("q", null, "el", "el", null),
      ...attrs("at", XMLNS),
      { new: AI, desc: "()V", args: [], as: "aug" },
      startEl("q", "at", "aug"),
      get("p", "fAugmentations", "kept"),
      same("aug", "kept"),
      call("at", "getLength", "()I"),
      ...["prefix", "localpart", "rawname", "uri"].map((f) => {
        return get("q", f);
      }),
      get("p", "fQName", "fq"),
      ...["prefix", "localpart", "rawname", "uri"].map((f) => get("fq", f)),
      call("p", "endElement", `(${QND}${AUG})V`, [r("q"), null]),
      get("p", "fAugmentations"),
    ]);
  }
}

add("reset: the augmentations, fInDTD and the features", [
  parser(),
  ...handlers(["content"]),
  qn("q", null, "el", "el", null),
  ...attrs("at", []),
  { new: AI, desc: "()V", args: [], as: "aug" },
  startEl("q", "at", "aug"),
  ...["fInDTD", "fNamespacePrefixes"].map((f) => set("p", f, true)),
  ...["fNamespaces", "fNormalizeData"].map((f) => set("p", f, false)),
  call("p", "reset", "()V"),
  ...["fAugmentations", "fInDTD", "fNamespaces", "fNamespacePrefixes", "fNormalizeData"].map((f) => get("p", f)),
]);
add("startDTD and endDTD alone: fInDTD", [
  parser(),
  call("p", "startDTD", `(${LOC}${AUG})V`, [null, null]),
  get("p", "fInDTD"),
  call("p", "endDTD", `(${AUG})V`, [null]),
  get("p", "fInDTD"),
]);

/** Every callback with the arguments given: the descriptor, the arguments, and the same call with nulls. */
const ALONE: readonly [string, string, unknown[]][] = [
  ["startDocument", `(${LOC}${S}${AUG})V`, [r("loc"), "UTF-8", null]],
  ["xmlDecl", `(${S}${S}${S}${AUG})V`, ["1.0", "UTF-8", "yes", null]],
  ["doctypeDecl", `(${S}${S}${S}${AUG})V`, ["r", "pub", "sys", null]],
  ["startPrefixMapping", `(${S}${S}${AUG})V`, ["p", "urn:p", null]],
  ["startElement", `(${QND}${XAD}${AUG})V`, [r("q"), r("at"), null]],
  ["emptyElement", `(${QND}${XAD}${AUG})V`, [r("q"), r("at"), null]],
  ["characters", `(${XS}${AUG})V`, [r("x"), null]],
  ["ignorableWhitespace", `(${XS}${AUG})V`, [r("x"), null]],
  ["endElement", `(${QND}${AUG})V`, [r("q"), null]],
  ["endPrefixMapping", `(${S}${AUG})V`, ["p", null]],
  ["startCDATA", `(${AUG})V`, [null]],
  ["endCDATA", `(${AUG})V`, [null]],
  ["endDocument", `(${AUG})V`, [null]],
  ["startGeneralEntity", `(${S}${RID}${S}${AUG})V`, ["ge", r("id"), "UTF-8", null]],
  ["textDecl", `(${S}${S}${AUG})V`, ["1.0", "UTF-8", null]],
  ["endGeneralEntity", `(${S}${AUG})V`, ["ge", null]],
  ["comment", `(${XS}${AUG})V`, [r("x"), null]],
  ["processingInstruction", `(${S}${XS}${AUG})V`, ["pi", r("x"), null]],
  ["startDTD", `(${LOC}${AUG})V`, [r("loc"), null]],
  ["startExternalSubset", `(${RID}${AUG})V`, [r("id"), null]],
  ["endExternalSubset", `(${AUG})V`, [null]],
  ["startParameterEntity", `(${S}${RID}${S}${AUG})V`, ["%pe", r("id"), "UTF-8", null]],
  ["endParameterEntity", `(${S}${AUG})V`, ["%pe", null]],
  ["ignoredCharacters", `(${XS}${AUG})V`, [r("x"), null]],
  ["elementDecl", `(${S}${S}${AUG})V`, ["el", "(a|b)", null]],
  ["startAttlist", `(${S}${AUG})V`, ["el", null]],
  ["attributeDecl", `(${S}${S}${S}[${S}${S}${XS}${XS}${AUG})V`, ["el", "at", "CDATA", null, "#IMPLIED", r("x"), r("y"), null]],
  ["endAttlist", `(${AUG})V`, [null]],
  ["internalEntityDecl", `(${S}${XS}${XS}${AUG})V`, ["ie", r("x"), r("y"), null]],
  ["externalEntityDecl", `(${S}${RID}${AUG})V`, ["ee", r("id"), null]],
  ["unparsedEntityDecl", `(${S}${RID}${S}${AUG})V`, ["ue", r("id"), "gif", null]],
  ["notationDecl", `(${S}${RID}${AUG})V`, ["no", r("id"), null]],
  ["startConditional", `(S${AUG})V`, [0, null]],
  ["endConditional", `(${AUG})V`, [null]],
  ["endDTD", `(${AUG})V`, [null]],
  ["startContentModel", `(${S}${AUG})V`, ["el", null]],
  ["any", `(${AUG})V`, [null]],
  ["empty", `(${AUG})V`, [null]],
  ["startGroup", `(${AUG})V`, [null]],
  ["pcdata", `(${AUG})V`, [null]],
  ["element", `(${S}${AUG})V`, ["a", null]],
  ["separator", `(S${AUG})V`, [0, null]],
  ["occurrence", `(S${AUG})V`, [2, null]],
  ["endGroup", `(${AUG})V`, [null]],
  ["endContentModel", `(${AUG})V`, [null]],
];
const given: Step[] = [
  { double: "xmlLocator", as: "loc" },
  qn("q", "p", "el", "p:el", "urn:p"),
  ...attrs("at", ATTS.slice(0, 1)),
  // Text that does not start its buffer: a comment is reported from the buffer's start.
  ...xstr("x", "<<some text>>", 2, 9),
  // The non-normalized value of an attribute's default or an entity, which no handler is given.
  ...xstr("y", "not normalized"),
  rid("id", "pub", "lit", BASE, BASE + "lit"),
];
const alone = (nulls: boolean): Step[] =>
  ALONE.flatMap(([m, desc, args]) => [call("p", m, desc, nulls ? args.map((a) => (typeof a === "number" ? a : null)) : args), ...(/DTD|doctype/.test(m) ? [get("p", "fInDTD")] : [])]);
add("every callback alone, every handler set", [parser(), ...handlers(), ...given, ...alone(false)]);
add("every callback alone, no handler", [parser(), ...given, ...alone(false)]);
add("every callback with null arguments, no handler", [parser(), ...alone(true)]);
for (const k of KINDS) add(`every callback with null arguments, the ${k} handler`, [parser(), ...handlers([k]), ...alone(true)]);

add("attributeDecl: an enumeration and a notation type, and the default value", [
  parser(),
  ...handlers(["decl"]),
  ...xstr("x", "dflt"),
  ...([["ENUMERATION", ["a", "b", null]], ["ENUMERATION", ["only"]], ["ENUMERATION", []], ["ENUMERATION", null], ["NOTATION", ["gif", "png"]], ["NOTATION", []], ["NOTATION", null], ["IDREFS", ["ignored"]]] as [string, (string | null)[] | null][]).flatMap(([type, list]) =>
    [r("x"), null].map((v) => call("p", "attributeDecl", `(${S}${S}${S}[${S}${S}${XS}${XS}${AUG})V`, ["el", "at", type, list, "#IMPLIED", v, null, null])),
  ),
]);
add("a resource identifier's literal and expanded system ids", [
  parser(),
  ...handlers(["decl", "dtd"]),
  rid("id", null, "lit", null, null),
  rid("id2", null, null, null, "exp"),
  ...["id", "id2"].flatMap((x) => [
    call("p", "externalEntityDecl", `(${S}${RID}${AUG})V`, ["e", r(x), null]),
    call("p", "unparsedEntityDecl", `(${S}${RID}${S}${AUG})V`, ["u", r(x), "n", null]),
    call("p", "notationDecl", `(${S}${RID}${AUG})V`, ["n", r(x), null]),
  ]),
]);

// ---- The proxies, and XMLAttributesImpl's getters ---------------------------------------------------------

const READERS = ["getQName", "getURI", "getLocalName", "getType", "getValue"];
add("AttributesProxy: each getter, inside and outside the range, and with no attributes", [
  parser(),
  get("p", "fAttributesProxy", "made"),
  get("made", "fAttributes"),
  ...["made"].flatMap((x) => [call(x, "getLength", "()I"), ...READERS.map((m) => call(x, m, `(I)${S}`, [0])), call(x, "getValue", `(${S})${S}`, ["a"])]),
  ...attrs("at", ATTS),
  call("made", "setAttributes", `(${XAD})V`, [r("at")]),
  call("made", "getLength", "()I"),
  ...[-1, 0, 1, 2, 3, 4].flatMap((n) => READERS.map((m) => call("made", m, `(I)${S}`, [n]))),
  ...["a", "p:b", "b", "none", null].map((n) => call("made", "getValue", `(${S})${S}`, [n])),
  get("made", "fAttributes", "held"),
  same("at", "held"),
]);
add("XMLAttributesImpl: getType of a list, getValue by name", [
  ...attrs("at", [[null, "a", null, "(x|y)", "1"], ["p", "b", "urn:p", "(x", "2"], [null, "c", "urn:p", "x)", "3"], [null, "d", null, "y(x)", "4"], [null, "e", null, "()", null], [null, "f", null, "(a) b", "6"], [null, "g", null, ")(", "7"], [null, "h", null, "", "8"]]),
  ...[-1, 0, 1, 2, 3, 4, 5, 6, 7, 8].map((n) => call("at", "getType", `(I)${S}`, [n])),
  ...["a", "p:b", "b", "e", "none", null].map((n) => call("at", "getValue", `(${S})${S}`, [n])),
  ...([["urn:p", "b"], ["urn:p", "c"], ["urn:q", "b"], [null, "a"], ["urn:p", "a"], [null, null]] as [string | null, string | null][]).map(([u, l]) => call("at", "getValue", `(${S}${S})${S}`, [part(u), part(l)])),
  // An attribute with no type.
  get("at", "fAttributes", "arr"),
  { element: "arr", index: 0, as: "at0" },
  set("at0", "type", null),
  call("at", "getType", `(I)${S}`, [0]),
]);
add("XMLAttributesImpl: more attributes than its first four, one removed, a non-normalized value", [
  ...attrs("at", [..."abcdefghi"].map((c, n): Att => [null, c, null, "CDATA", String(n)])),
  call("at", "getLength", "()I"),
  ...[0, 3, 4, 7, 8].map((n) => call("at", "getValue", `(I)${S}`, [n])),
  call("at", "setNonNormalizedValue", `(I${S})V`, [1, "raw"]),
  call("at", "setNonNormalizedValue", `(I${S})V`, [2, null]),
  ...[1, 2].flatMap((n) => [call("at", "getNonNormalizedValue", `(I)${S}`, [n]), call("at", "getValue", `(I)${S}`, [n])]),
  call("at", "removeAttributeAt", "(I)V", [0]),
  call("at", "removeAttributeAt", "(I)V", [7]),
  call("at", "getLength", "()I"),
  ...[0, 6, 7].map((n) => call("at", "getQName", `(I)${S}`, [n])),
  // The same uri and local part under another prefix is the same attribute.
  ...attrs("re", [["p", "c", "urn:u", "CDATA", "1"], ["q", "c", "urn:u", "CDATA", "2"]]),
  call("re", "getLength", "()I"),
  call("re", "getQName", `(I)${S}`, [0]),
  // With no attributes, index -1 is the length less one: only the length changes.
  { new: XAI, desc: "()V", args: [], as: "none" },
  call("none", "removeAttributeAt", "(I)V", [-1]),
  call("none", "getLength", "()I"),
]);
add("LocatorProxy: the expanded system id, live, and none", [
  { double: "xmlLocator", as: "loc" },
  { double: "xmlLocatorBare", as: "bare" },
  { new: LPROXY, desc: `(${LOC})V`, args: [r("loc")], as: "lp" },
  call("lp", "getSystemId", `()${S}`),
  set("lp", "fLocator", r("bare")),
  call("lp", "getSystemId", `()${S}`),
  { new: LPROXY, desc: `(${LOC})V`, args: [null], as: "ln" },
  call("ln", "getSystemId", `()${S}`),
]);

process.stdout.write(JSON.stringify(scenarios, null, 1) + "\n");
