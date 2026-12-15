/**
 * Call scenarios for cp-xml.md section 6 entry 14e: org.apache.xerces.parsers' AbstractDOMParser and DOMParser, and
 * the PSVI nodes a PSVIDocumentImpl makes: whole documents as trees, and the methods called alone. For
 * oracle/call-oracle.js, replayed by test/xerces-dom-parser.test.ts:
 *
 *   node --experimental-strip-types --no-warnings oracle/scenarios/xerces-dom-parser.ts > oracle/scenarios/xerces-dom-parser.json
 *   npm run oracle -- call oracle/scenarios/xerces-dom-parser.json oracle/golden/xerces-dom-parser.json
 *
 * The parser is DOMParser with the configuration its own constructor finds. A tree step records the whole document:
 * every node with its flags and the fields the parser sets (test/lib/dom-tree.ts).
 *
 * Where the branches part:
 * - Nodes deferred (a DeferredDocumentImpl's tables) or built at once: every callback has an arm for each, so every
 *   scenario that can runs both ways.
 * - The features: namespaces, entity reference nodes, comments, CDATA nodes, ignorable whitespace, validation.
 * - Entities: their declarations (again, internal, external, unparsed, parameter), the copy of a reference's content
 *   under its declaration, and their content in place of the reference, with the base URI it brings.
 * - The document class: DocumentImpl, CoreDocumentImpl and PSVIDocumentImpl by name, and names that give no document.
 * - A document that is not a CoreDocumentImpl, which no class of the suite's jars is: fDocumentImpl set to null.
 * - The filter of a DOM Level 3 builder, which nothing in the suite sets: a double, with each answer for each node.
 * - What schema validation adds (step 7): PSVI doubles, as in xerces-sax-parser.ts.
 * - parse's two catches, each with no cause, a SAXException, an IOException and another exception as the cause.
 */
import type { Scenario, Step } from "./messages.ts";

const DP = "org.apache.xerces.parsers.DOMParser";
const ADP = "org.apache.xerces.parsers.AbstractDOMParser";
const STD = "org.apache.xerces.parsers.StandardParserConfiguration";
const CONFIG = "org.apache.xerces.xni.parser.XMLParserConfiguration";
const ST = "org.apache.xerces.util.SymbolTable";
const XAI = "org.apache.xerces.util.XMLAttributesImpl";
const AI = "org.apache.xerces.util.AugmentationsImpl";
const QN = "org.apache.xerces.xni.QName";
const XSTR = "org.apache.xerces.xni.XMLString";
const RIDI = "org.apache.xerces.util.XMLResourceIdentifierImpl";
const XIS = "org.apache.xerces.xni.parser.XMLInputSource";
const SR = "java.io.StringReader";
const IS = "org.xml.sax.InputSource";
const SE = "org.xml.sax.SAXException";
const SPE = "org.xml.sax.SAXParseException";
const XNI = "org.apache.xerces.xni.XNIException";
const DOM = "org.apache.xerces.dom.";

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
const NODE = "Lorg/w3c/dom/Node;";

const SAXF = "http://xml.org/sax/features/";
const FF = "http://apache.org/xml/features/";
const PP = "http://apache.org/xml/properties/";
const F_NS = SAXF + "namespaces";
const F_VALIDATION = SAXF + "validation";
const F_NORMALIZED = FF + "validation/schema/normalized-value";
const F_DEFER = FF + "dom/defer-node-expansion";
const F_REFS = FF + "dom/create-entity-ref-nodes";
const F_SPACE = FF + "dom/include-ignorable-whitespace";
const F_COMMENTS = FF + "include-comments";
const F_CDATA = FF + "create-cdata-nodes";
const P_CLASS = PP + "dom/document-class-name";
const P_RES = PP + "internal/entity-resolver";
const P_ST = PP + "internal/symbol-table";
const P_POOL = PP + "internal/grammar-pool";
const P_ERR = PP + "internal/error-handler";
const BASE = "http://h/a/";
const XML = "http://www.w3.org/XML/1998/namespace";

type Ref = { ref: string };
const r = (ref: string): Ref => ({ ref });
const i = (text: string): { intern: string } => ({ intern: text });
const part = (p: string | null): { intern: string } | null => (p === null ? null : i(p));
const call = (ref: string, method: string, desc: string, args: unknown[] = [], as?: string): Step => (as === undefined ? { call: ref, method, desc, args } : { call: ref, method, desc, args, as });
const get = (ref: string, field: string, as?: string): Step => (as === undefined ? { get: ref, field } : { get: ref, field, as });
const set = (ref: string, field: string, value: unknown): Step => ({ set: ref, field, value });
const same = (a: string, b: string): Step => ({ same: [a, b] });
const codes = (s: string): number[] => [...s].map((c) => c.charCodeAt(0));
const make = (cls: string, desc: string, args: unknown[], as: string): Step => ({ new: cls, desc, args, as });

const scenarios: Scenario[] = [];
const add = (name: string, steps: Step[], more: Partial<Scenario> = {}): void => {
  if (scenarios.some((s) => s.name === name)) throw new Error("two scenarios named " + name);
  scenarios.push({ name, err: true, nodes: true, props: { [CONFIG]: STD }, ...more, steps: [{ contextLoader: "scenario" } as Step, ...steps] } as Scenario);
};
/** The scenario with the nodes deferred, and built at once. */
const both = (name: string, steps: (defer: boolean) => Step[]): void => {
  for (const defer of [true, false]) add(`${name}: ${defer ? "deferred" : "built"}`, steps(defer));
};

const parser = (p = "p"): Step => make(DP, "()V", [], p);
const setF = (f: string | null, v: boolean, p = "p"): Step => call(p, "setFeature", `(${S}Z)V`, [f, v]);
const setP = (n: string | null, v: unknown, p = "p"): Step => call(p, "setProperty", `(${S}${O})V`, [n, v]);
const parse = (x: string, extra: Partial<Step> = {}, p = "p"): Step => ({ ...call(p, "parse", `(${ISD})V`, [r("in" + x)]), ...extra }) as Step;
/** The document, its class, and its whole tree. */
const result = (p = "p", d = "d"): Step[] => [call(p, "getDocument", "()Lorg/w3c/dom/Document;", [], d), { tree: d }];
const source = (x: string, s: string): Step[] => [
  make(SR, `(${S})V`, [s], "rd" + x),
  make(IS, "()V", [], "in" + x),
  call("in" + x, "setCharacterStream", "(Ljava/io/Reader;)V", [r("rd" + x)]),
  call("in" + x, "setSystemId", `(${S})V`, [`${BASE}${x}.xml`]),
];
/** An XNI resolver, given by its property, answering each literal system id with a text whose own base is sub/. */
const resolver = (texts: Record<string, string>, p = "p"): Step[] => {
  const byId: Record<string, Ref> = {};
  const steps: Step[] = [];
  Object.entries(texts).forEach(([id, s], n) => {
    steps.push(make(SR, `(${S})V`, [s], `xr${n}`), make(XIS, `(${S}${S}${S}Ljava/io/Reader;${S})V`, [null, id, BASE, r(`xr${n}`), null], `xi${n}`));
    byId[id] = r(`xi${n}`);
  });
  return [...steps, { double: "xmlEntityResolver", byId, as: "res" }, setP(P_RES, r("res"), p)];
};
const errors = (throws?: Record<string, Ref>, p = "p"): Step[] => [
  { double: "saxErrorHandler", ...(throws === undefined ? {} : { throws }), as: "eh" + p } as Step,
  call(p, "setErrorHandler", "(Lorg/xml/sax/ErrorHandler;)V", [r("eh" + p)]),
];
const ioException = (as: string): Step[] => [make(SR, `(${S})V`, [""], as + "rd"), call(as + "rd", "close", "()V"), { ...call(as + "rd", "read", "([CII)I", [[0], 0, 1]), thrownAs: as } as Step];
/** A NullPointerException as the ref: setDocumentClassName's of a parser with no name set asked for a document. */
const nullPointer = (as: string): Step[] => [parser(as + "p"), set(as + "p", "fDeferNodeExpansion", false), { ...call(as + "p", "startDocument", `(${LOC}${S}${AUG})V`, [null, null, null]), thrownAs: as } as Step];

const xstr = (as: string, s: string, offset = 0, length = s.length - offset): Step[] => [make(XSTR, "()V", [], as), call(as, "setValues", "([CII)V", [codes(s), offset, length])];
const qn = (as: string, prefix: string | null, local: string | null, raw: string | null, uri: string | null): Step => make(QN, `(${S}${S}${S}${S})V`, [part(prefix), part(local), part(raw), part(uri)], as);
const rid = (as: string, pub: string | null, lit: string | null, base: string | null, exp: string | null): Step => make(RIDI, `(${S}${S}${S}${S})V`, [pub, lit, base, exp], as);
type Att = [prefix: string | null, local: string, uri: string | null, type: string, value: string | null];
const attrs = (as: string, list: readonly Att[]): Step[] => [
  make(XAI, "()V", [], as),
  ...list.flatMap(([prefix, local, uri, type, value], n) => [qn(`${as}q${n}`, prefix, local, prefix === null ? local : `${prefix}:${local}`, uri), call(as, "addAttribute", `(${QND}${S}${S})I`, [r(`${as}q${n}`), i(type), value])]),
];
/** Puts the pair in an AugmentationsImpl as putItem would (the port translates no putItem yet). */
const put = (aug: string, name: string, value: Ref): Step[] => [get(aug, "fAugmentationsContainer", aug + "c"), set(aug + "c", "fAugmentations", [name, value, ...new Array<null>(18).fill(null)]), set(aug + "c", "fNumEntries", 1)];
const augs = (as: string): Step => make(AI, "()V", [], as);

// ---- The constructors, and what the parser tells its configuration ----------------------------------------

const FLAGS = ["fInDTD", "fCreateEntityRefNodes", "fIncludeIgnorableWhitespace", "fIncludeComments", "fCreateCDATANodes", "fNormalizeData", "fStorePSVI", "fDeferNodeExpansion", "fNamespaceAware", "fInDTDExternalSubset", "fInDocument", "fInCDATASection", "fFirstChunk", "fFilterReject"];
const INDEXES = ["fDeferredEntityDecl", "fDocumentIndex", "fDocumentTypeIndex", "fCurrentNodeIndex", "fCurrentCDATASectionIndex"];
const OBJECTS = ["fDocumentClassName", "fDocument", "fDocumentImpl", "fDocumentType", "fCurrentNode", "fCurrentCDATASection", "fCurrentEntityDecl", "fDeferredDocumentImpl", "fSkippedElemStack", "fDOMFilter"];
const fields = (names: readonly string[], p = "p"): Step[] => names.map((f) => get(p, f));
/** The two buffers' text, and how many base URIs are stacked. */
const buffers = (p = "p"): Step[] => [get(p, "fStringBuffer", "sb"), { text: "sb" }, get(p, "fBaseURIStack", "stack"), call("stack", "size", "()I")];
const subset = (p = "p"): Step[] => [get(p, "fInternalSubset", "is"), { text: "is" }];
const state = (p = "p"): Step[] => [...fields([...FLAGS, ...INDEXES, ...OBJECTS], p), ...buffers(p)];
const configured = (p = "p"): Step[] => [
  get(p, "fConfiguration", p + "cfg"),
  ...[F_REFS, F_SPACE, F_DEFER, F_COMMENTS, F_CDATA, F_NS, F_VALIDATION].map((f) => call(p + "cfg", "getFeature", `(${S})Z`, [f])),
  call(p + "cfg", "getFeature", `(${S})Z`, [F_NORMALIZED]),
  call(p + "cfg", "getProperty", `(${S})${O}`, [P_CLASS]),
  call(p + "cfg", "getProperty", `(${S})${O}`, [PP + "dom/current-element-node"]),
  ...["fDocumentHandler", "fDTDHandler", "fDTDContentModelHandler"].flatMap((f, n) => [get(p + "cfg", f, p + "h" + n), same(p, p + "h" + n)]),
];
add("DOMParser(): the configuration the system property names", [parser(), ...state(), ...configured()]);
add("DOMParser(): the fallback, with no property, no properties file and no service entry", [parser(), ...source("f", "<a>t</a>"), parse("f"), ...result()], { files: true, props: { [CONFIG]: null }, javaHome: "${FILES}" });
add("DOMParser(): a configuration that is not there", [parser("q")], { props: { [CONFIG]: "absent.Configuration" } });
add("DOMParser(): the property names a class that is no configuration", [parser("q")], { props: { [CONFIG]: ST } });
add("DOMParser(SymbolTable, XMLGrammarPool): each given and null", [
  make(ST, "()V", [], "st"),
  { double: "xmlGrammarPool", initial: null, retrieves: null, as: "gp" },
  ...([[r("st"), r("gp")], [r("st"), null], [null, r("gp")], [null, null]] as [Ref | null, Ref | null][]).flatMap(([st, gp], n): Step[] => [
    make(DP, "(Lorg/apache/xerces/util/SymbolTable;Lorg/apache/xerces/xni/grammars/XMLGrammarPool;)V", [st, gp], "p" + n),
    get("p" + n, "fConfiguration", "c" + n),
    call("c" + n, "getProperty", `(${S})${O}`, [P_ST], "t" + n),
    same("st", "t" + n),
    call("c" + n, "getProperty", `(${S})${O}`, [P_POOL]),
  ]),
]);
add("AbstractDOMParser itself, on a DTDConfiguration", [
  make("org.apache.xerces.parsers.DTDConfiguration", "(Lorg/apache/xerces/util/SymbolTable;Lorg/apache/xerces/xni/grammars/XMLGrammarPool;Lorg/apache/xerces/xni/parser/XMLComponentManager;)V", [null, null, null], "cfg"),
  make(ADP, "(Lorg/apache/xerces/xni/parser/XMLParserConfiguration;)V", [r("cfg")], "p"), ...state(),
  make(SR, `(${S})V`, ["<a b='c'>t<d/></a>"], "rd"), make(XIS, `(${S}${S}${S}Ljava/io/Reader;${S})V`, [null, "a.xml", BASE, r("rd"), null], "xis"),
  call("p", "parse", "(Lorg/apache/xerces/xni/parser/XMLInputSource;)V", [r("xis")]), ...state(), ...result(), make(ADP, "(Lorg/apache/xerces/xni/parser/XMLParserConfiguration;)V", [null], "q"),
]);
add("the recognized names of both classes", ([[ADP, "RECOGNIZED_FEATURES", 7], [ADP, "RECOGNIZED_PROPERTIES", 2], [DP, "RECOGNIZED_PROPERTIES", 2]] as [string, string, number][]).flatMap(([cls, f, n], k): Step[] => [get(cls, f, "a" + k), ...Array.from({ length: n }, (_, j): Step => ({ element: "a" + k, index: j }))]));

// ---- Whole documents --------------------------------------------------------------------------------------

const DTD = [
  "<!ELEMENT r (a|b|e|x)*>", "<!ELEMENT a (#PCDATA|z)*>", "<!ELEMENT b EMPTY>", "<!ELEMENT e (a,(b|a)?,b+)>", "<!ELEMENT x ANY>", "<!ELEMENT z ANY>",
  "<!NOTATION gif PUBLIC 'pgif' 'gif.exe'>", "<!NOTATION png SYSTEM 'png.exe'>", "<!NOTATION pub PUBLIC 'ponly'>", "<!NOTATION gif SYSTEM 'again'>",
  "<!ATTLIST a id ID #IMPLIED kind (x|y|z) 'x' n NOTATION (gif|png) #IMPLIED t NMTOKENS #IMPLIED f CDATA #FIXED 'fix' q CDATA #REQUIRED>",
  "<!ATTLIST b id ID 'bid' p:w CDATA \"it's\" xmlns:p CDATA #FIXED 'urn:p'>", "<!ATTLIST b late CDATA 'l'>",
  "<!ENTITY in 'in &lt;side&gt;'>", "<!ENTITY in 'in again'>", "<!ENTITY quote \"it's\">", "<!ENTITY ex PUBLIC 'pex' 'ex.ent'>", "<!ENTITY ex SYSTEM 'again.ent'>",
  "<!ENTITY pic SYSTEM 'pic.gif' NDATA gif>", "<!ENTITY pic PUBLIC 'ppic' 'again.gif' NDATA png>", "<!ENTITY % pe '<!ELEMENT y ANY>'>", "%pe;", "<!ENTITY % pex PUBLIC 'ppe' 'pe.ent'>", "%pex;",
].join("\n");
const DOC = [
  "<?xml version='1.0' encoding='UTF-8' standalone='yes'?>", "<!-- before -->", "<?target some data?>", "<!DOCTYPE r PUBLIC 'pub' 'r.dtd' [", "<!-- in the subset -->", "<?inner pi?>", "<!ENTITY own 'mine'>",
  "<!ENTITY nest '<a q=\"n\">&own;<b/></a> and &own;'>", "]>", "<r xmlns='urn:d' xmlns:p='urn:p'>", "  <a q='1' kind='y' p:w='2' id='one'>text &in; &own; &amp; &#65;</a>", "  <b/>", "  <e><a q=' 3  4 '/><b id='two'></b></e>",
  "  <a q=''>&ex;<![CDATA[ <raw> ]]><![CDATA[more]]></a>", "  <x>&nest;tail<!--c-->&quote;&own;</x>", "  <!-- inside --><?late?>", "</r>", "<!-- after -->",
].join("\n");
const TEXTS = {
  "r.dtd": `<?xml version='1.0' encoding='UTF-8'?>${DTD}<![INCLUDE[<!ENTITY cond 'c'>]]><![IGNORE[<!ENTITY no 'n'>]]>`,
  "pe.ent": "<!ENTITY deep SYSTEM 'deep.ent'>",
  "ex.ent": "<?xml version='1.0' encoding='UTF-8'?>external <!-- in ex --> text<z>in z</z><z xml:base='own'/><?pi in ex?>",
};
const WHOLE: readonly [string, Readonly<Record<string, boolean>>][] = [
  ["as it comes", {}],
  ["namespaces off", { [F_NS]: false }],
  ["no entity reference nodes", { [F_REFS]: false }],
  ["no entity reference nodes, namespaces off", { [F_REFS]: false, [F_NS]: false }],
  ["no comments", { [F_COMMENTS]: false }],
  ["no CDATA nodes", { [F_CDATA]: false }],
  ["validation on", { [F_VALIDATION]: true }],
  ["validation on, no ignorable whitespace", { [F_VALIDATION]: true, [F_SPACE]: false }],
  ["schema-normalized values off", { [F_NORMALIZED]: false }],
];
for (const [name, features] of WHOLE) {
  both(`a whole document, ${name}`, (defer) => [
    parser(), setF(F_NS, true), setF(F_DEFER, defer), ...Object.entries(features).map(([f, v]) => setF(f, v)), ...errors(), ...resolver(TEXTS), ...source("doc", DOC), parse("doc"), ...result(), ...state(), ...subset(),
  ]);
}

const SMALL: readonly [string, string][] = [
  ["an element alone", "<a/>"],
  ["text in chunks", "<a>one &amp; two &lt; three<b/>four &gt; five</a>"],
  ["an entity that is an element, at the start, between text and at the end", "<!DOCTYPE a [<!ENTITY e '<b/>'><!ENTITY t 'txt'>]><a>&e;x&e;y&t;z&e;</a>"],
  ["entities that begin and end with text", "<!DOCTYPE a [<!ENTITY t 'one'><!ENTITY m 'two<b/>three'>]><a>x&t;&t;y&m;&m;<b/>&t;</a>"],
  ["an empty entity", "<!DOCTYPE a [<!ENTITY n ''>]><a>&n;x&n;<b/>&n;</a>"],
  ["an entity in an attribute", "<!DOCTYPE a [<!ENTITY t 'one'>]><a k='x&t;y'/>"],
  ["an entity inside another", "<!DOCTYPE a [<!ENTITY i '<c/>deep'><!ENTITY o '<b>&i;</b>&i;'>]><a>&o;&i;</a>"],
  ["CDATA beside text and in an entity", "<!DOCTYPE a [<!ENTITY c '<![CDATA[in]]>'>]><a>x<![CDATA[one]]>y<![CDATA[]]><![CDATA[a]b]]>&c;</a>"],
  ["comments and processing instructions between text", "<a>x<!--c-->y<?p d?>z&amp;<!--e--></a>"],
  ["a doctype with a name alone", "<!DOCTYPE a><a/>"],
  ["an empty subset", "<!DOCTYPE a []><a/>"],
  ["attribute defaults and IDs, one element before its second list", "<!DOCTYPE a [<!ATTLIST a i ID #IMPLIED k CDATA 'd'><!ATTLIST a l CDATA 'e'><!ATTLIST b xmlns CDATA 'urn:b' xmlns:q CDATA 'urn:q' q:z ID 'zz'>]><a i='x'><b/><a k='own' i='y'/></a>"],
  ["xml:base on the document's elements", "<a xml:base='http://h/b/'><b xml:base='c/'/></a>"],
  ["not well-formed", "<a><b></a>"],
  ["not well-formed, with an entity open", "<!DOCTYPE a [<!ENTITY e '<b>'>]><a>x&e;</b></a>"],
  ["an undeclared prefix", "<a><p:b p:c='d'/></a>"],
];
for (const [name, text] of SMALL) {
  both(name, (defer) => [true, false].flatMap((refs): Step[] => {
    const p = refs ? "p" : "q";
    return [parser(p), setF(F_NS, true, p), setF(F_DEFER, defer, p), setF(F_REFS, refs, p), ...source(p, text), parse(p, {}, p), ...result(p, "d" + p), ...fields(["fCurrentNodeIndex", "fCurrentNode", "fFirstChunk", "fDeferredEntityDecl"], p), ...buffers(p)];
  }));
}
both("external entities, whose content brings its base", (defer) => [true, false].flatMap((ns): Step[] => {
  const p = ns ? "p" : "q";
  return [parser(p), setF(F_NS, ns, p), setF(F_DEFER, defer, p), setF(F_REFS, false, p),
    ...resolver({ "e.ent": "<b/><b xml:base='x'/><?pi d?>t<!--c-->", "f.ent": "t<?pi d?><b>&e;</b>" }, p),
    ...source(p, "<!DOCTYPE a [<!ENTITY e SYSTEM 'e.ent'><!ENTITY f PUBLIC 'pf' 'f.ent'>]><a>&e;-&f;</a>"), parse(p, {}, p), ...result(p, "d" + p)];
}));
both("parses on one parser: a document, one that fails, another", (defer) => [
  parser(), setF(F_DEFER, defer), ...source("one", "<!DOCTYPE a [<!ENTITY e 'x'>]><a><!--c-->&e;</a>"), parse("one"), ...result("p", "d1"),
  ...source("two", "<a>text<![CDATA[x]]><b></a>"), parse("two"), ...result("p", "d2"), ...state(),
  ...source("three", "<x y='z'/>"), parse("three"), ...result("p", "d3"), ...state(), ...subset(), { tree: "d1" },
]);
add("parse: a null source, and an XNI source of null", [parser(), call("p", "parse", `(${ISD})V`, [null]), ...result(), call("p", "parse", "(Lorg/apache/xerces/xni/parser/XMLInputSource;)V", [null]), ...result()]);
add("parse: a byte stream, its encoding, and the ids", [
  parser(),
  { double: "inputStream", bytes: "3c613ee93c2f613e", as: "latin" } as Step,
  make(IS, `(${S})V`, [BASE + "l.xml"], "inl"),
  call("inl", "setByteStream", "(Ljava/io/InputStream;)V", [r("latin")]),
  call("inl", "setEncoding", `(${S})V`, ["ISO-8859-1"]),
  call("inl", "setPublicId", `(${S})V`, ["publ"]),
  parse("l"),
  ...result(),
  ...source("bad", "<a>\n<b></a>"),
  call("inbad", "setPublicId", `(${S})V`, ["pubbad"]),
  parse("bad", { thrownAs: "t" }),
  ...["getMessage", "getPublicId", "getSystemId"].map((m) => call("t", m, `()${S}`)),
  call("t", "getLineNumber", "()I"),
  call("t", "getColumnNumber", "()I"),
  call("t", "getException", `()${E}`),
]);

// ---- parse's two catches, and the features and properties -------------------------------------------------

const CAUSES: readonly [string, Step[]][] = [
  ["none", []],
  ["sax", [make(SE, `(${S})V`, ["inner"], "csax")]],
  ["io", ioException("cio")],
  ["npe", nullPointer("cnpe")],
  ["xni", [make(XNI, `(${S})V`, ["state"], "cxni")]],
];
for (const [kind, cls, desc, before] of [["XMLParseException", SPE, `(${S}${S}${S}II${E})V`, ["outer", "pub", "sys", 3, 4]], ["XNIException", SE, `(${S}${E})V`, ["outer"]]] as [string, string, string, unknown[]][]) {
  add(`parse: an ${kind} whose cause is none, a SAXException, an IOException and another exception`, CAUSES.flatMap(([c, steps]): Step[] => {
    const p = "p" + c;
    return [
      ...steps, make(cls, desc, [...before, c === "none" ? null : r("c" + c)], "x" + c), parser(p), ...errors({ fatalError: r("x" + c) }, p), ...source("bad" + c, "<a>"), parse("bad" + c, { thrownAs: "t" + c }, p),
      ...(c === "none" ? [] : [same("c" + c, "t" + c)]), call("t" + c, "getMessage", `()${S}`), ...(c === "io" ? [] : [call("t" + c, "getException", `()${E}`)]),
    ];
  }));
}
const FEATURES = [F_NS, F_VALIDATION, F_NORMALIZED, F_DEFER, F_REFS, F_SPACE, F_COMMENTS, F_CDATA, FF + "continue-after-fatal-error", FF + "validation/default-attribute-values", SAXF + "other", FF + "other", "urn:other", "", null];
add("setFeature: every name, on and off", [parser(), get("p", "fConfiguration", "cfg"), ...FEATURES.flatMap((f) => [true, false].flatMap((v) => [setF(f, v), call("cfg", "getFeature", `(${S})Z`, [f])]))]);
add("setProperty: every name, with null and a String", [parser(), get("p", "fConfiguration", "cfg"), ...[P_CLASS, PP + "dom/current-element-node", P_ERR, "http://xml.org/sax/properties/xml-string", "http://xml.org/sax/properties/other", PP + "other", "urn:other", "", null].flatMap((n) => [setP(n, null), ...(n === P_ERR ? [] : [setP(n, "a String"), call("cfg", "getProperty", `(${S})${O}`, [n])])])]);
add("setErrorHandler: one that returns, and null", [parser(), ...errors(), ...source("b1", "<a>\n<b></a>"), parse("b1"), ...result("p", "d1"), call("p", "setErrorHandler", "(Lorg/xml/sax/ErrorHandler;)V", [null]), ...source("b2", "<a>\n<b></a>"), parse("b2"), ...result("p", "d2")]);

// ---- The document class -----------------------------------------------------------------------------------

const CLASSES: readonly (string | null)[] = [null, DOM + "DocumentImpl", DOM + "CoreDocumentImpl", DOM + "PSVIDocumentImpl", ST, "absent.Document"];
for (const [k, cls] of CLASSES.entries()) {
  add(`the document class ${cls}`, [
    parser(), setF(F_NS, true), setP(P_CLASS, cls), ...fields(["fDocumentClassName", "fDeferNodeExpansion"]), ...source("c", "<a b='1' xmlns:p='urn:p' p:c='2'><p:d/>t<![CDATA[c]]></a>"), parse("c"), ...fields(["fDocumentClassName", "fDeferNodeExpansion", "fStorePSVI"]), ...result(),
    // The next parse takes the deferred nodes the feature still asks for, or not, by the class it finds.
    setP(P_CLASS, k === 1 ? DOM + "PSVIDocumentImpl" : DOM + "DocumentImpl"), ...source("n", "<a/>"), parse("n"), ...fields(["fDocumentClassName", "fDeferNodeExpansion", "fStorePSVI"]), ...result("p", "d2"),
  ]);
}
add("the document class: a value that is no String", [parser(), make(ST, "()V", [], "st"), setP(P_CLASS, r("st")), ...source("c", "<a/>"), parse("c"), ...result()]);
const nameClass = (n: string | null): Step => call("p", "setDocumentClassName", `(${S})V`, [n]);
add("setDocumentClassName alone, and startDocument with the class it leaves", [
  parser(), { double: "xmlLocator", as: "loc" },
  ...CLASSES.flatMap((c): Step[] => [set("p", "fDeferNodeExpansion", true), nameClass(c), ...fields(["fDocumentClassName", "fDeferNodeExpansion"]),
    ...[r("loc"), null].flatMap((l): Step[] => [set("p", "fDocument", null), set("p", "fDocumentImpl", null), set("p", "fStorePSVI", false), call("p", "startDocument", `(${LOC}${S}${AUG})V`, [l, "enc", null]), ...fields(["fDocument", "fDocumentImpl", "fStorePSVI", "fInDocument", "fCurrentNode"]), get("p", "fDocument", "dx"), { tree: "dx" } as Step])]),
]);
add("startDocument: a class name set past its check", [
  parser(), { double: "xmlLocator", as: "loc" }, set("p", "fDeferNodeExpansion", false),
  ...["absent.Document", ST, null].flatMap((c): Step[] => [set("p", "fDocumentClassName", c), set("p", "fDocument", null), call("p", "startDocument", `(${LOC}${S}${AUG})V`, [r("loc"), "enc", null]), ...fields(["fDocument", "fDocumentImpl", "fCurrentNode"])]),
]);

// ---- The callbacks alone ---------------------------------------------------------------------------------

const cb = {
  doc: (l: unknown = r("loc"), enc: string | null = "enc"): Step => call("p", "startDocument", `(${LOC}${S}${AUG})V`, [l, enc, null]),
  decl: (v: string | null, e: string | null, s: string | null): Step => call("p", "xmlDecl", `(${S}${S}${S}${AUG})V`, [v, e, s, null]),
  doctype: (n: string | null, p: string | null, s: string | null): Step => call("p", "doctypeDecl", `(${S}${S}${S}${AUG})V`, [n, p, s, null]),
  start: (q: string, a: string, aug: string | null = null): Step => call("p", "startElement", `(${QND}${XAD}${AUG})V`, [r(q), r(a), aug === null ? null : r(aug)]),
  empty: (q: string, a: string): Step => call("p", "emptyElement", `(${QND}${XAD}${AUG})V`, [r(q), r(a), null]),
  end: (q: string, aug: string | null = null): Step => call("p", "endElement", `(${QND}${AUG})V`, [r(q), aug === null ? null : r(aug)]),
  chars: (x: string, aug: string | null = null): Step => call("p", "characters", `(${XS}${AUG})V`, [r(x), aug === null ? null : r(aug)]),
  space: (x: string): Step => call("p", "ignorableWhitespace", `(${XS}${AUG})V`, [r(x), null]),
  cdata: (on: boolean): Step => call("p", on ? "startCDATA" : "endCDATA", `(${AUG})V`, [null]),
  entity: (n: string | null, id = "id", enc: string | null = "enc"): Step => call("p", "startGeneralEntity", `(${S}${RID}${S}${AUG})V`, [n, r(id), enc, null]),
  endEntity: (n: string | null): Step => call("p", "endGeneralEntity", `(${S}${AUG})V`, [n, null]),
  textDecl: (v: string | null, e: string | null): Step => call("p", "textDecl", `(${S}${S}${AUG})V`, [v, e, null]),
  comment: (x: string): Step => call("p", "comment", `(${XS}${AUG})V`, [r(x), null]),
  pi: (t: string | null, x: string): Step => call("p", "processingInstruction", `(${S}${XS}${AUG})V`, [t, r(x), null]),
  dtd: (l: unknown = r("loc")): Step => call("p", "startDTD", `(${LOC}${AUG})V`, [l, null]),
  endDtd: (): Step => call("p", "endDTD", `(${AUG})V`, [null]),
  external: (on: boolean, id = "id"): Step => (on ? call("p", "startExternalSubset", `(${RID}${AUG})V`, [r(id), null]) : call("p", "endExternalSubset", `(${AUG})V`, [null])),
  param: (on: boolean): Step => (on ? call("p", "startParameterEntity", `(${S}${RID}${S}${AUG})V`, ["%pe", r("id"), "enc", null]) : call("p", "endParameterEntity", `(${S}${AUG})V`, ["%pe", null])),
  internalEntity: (n: string | null, x: string | null, y: string | null): Step => call("p", "internalEntityDecl", `(${S}${XS}${XS}${AUG})V`, [n, x === null ? null : r(x), y === null ? null : r(y), null]),
  externalEntity: (n: string | null, id = "id"): Step => call("p", "externalEntityDecl", `(${S}${RID}${AUG})V`, [n, r(id), null]),
  unparsed: (n: string | null, id = "id", no: string | null = "gif"): Step => call("p", "unparsedEntityDecl", `(${S}${RID}${S}${AUG})V`, [n, r(id), no, null]),
  notation: (n: string | null, id = "id"): Step => call("p", "notationDecl", `(${S}${RID}${AUG})V`, [n, r(id), null]),
  element: (n: string | null, c: string | null): Step => call("p", "elementDecl", `(${S}${S}${AUG})V`, [n, c, null]),
  attribute: (e: string, a: string, type: string, list: string[] | null, dt: string | null, x: string | null): Step => call("p", "attributeDecl", `(${S}${S}${S}[${S}${S}${XS}${XS}${AUG})V`, [i(e), a, type, list, dt, x === null ? null : r(x), null, null]),
  endDoc: (): Step => call("p", "endDocument", `(${AUG})V`, [null]),
};
const given: Step[] = [
  { double: "xmlLocator", as: "loc" },
  qn("q", "p", "el", "p:el", "urn:p"), qn("q2", null, "in", "in", null),
  ...attrs("at", [[null, "a", null, "CDATA", "1"], ["p", "b", "urn:p", "ID", "two"]]), ...attrs("none", []),
  ...xstr("x", "<<some text>>", 2, 9), ...xstr("y", "more"), ...xstr("apos", "it's"), ...xstr("zero", "zzz", 1, 0), ...xstr("sp", "  "),
  rid("id", "pub", "lit", BASE, BASE + "lit"), rid("ids", null, "lit2", BASE + "2/", BASE + "2/lit2"), rid("idp", "only", null, null, null), rid("idn", null, null, null, null),
];
/** A new parser that has been told its features, the document started. */
const started = (defer: boolean, ns = true, refs = true): Step[] => [parser(), setF(F_NS, ns), setF(F_REFS, refs), setF(F_DEFER, defer), call("p", "reset", "()V"), ...given, cb.doc()];
const where: Step[] = fields(["fCurrentNodeIndex", "fCurrentNode", "fCurrentCDATASectionIndex", "fCurrentCDATASection", "fFirstChunk", "fInCDATASection"]);

both("the callbacks of a document, one by one", (defer) => [
  ...started(defer), ...state(), cb.decl("1.0", "UTF-8", "true"), cb.comment("x"), cb.pi("t", "x"), cb.doctype("el", "pub", "sys"), ...where,
  call("p", "startPrefixMapping", `(${S}${S}${AUG})V`, ["p", "urn:p", null]), cb.start("q", "at"), ...where, cb.chars("x"), ...buffers(), ...where, cb.chars("y"), ...buffers(), ...where, cb.chars("y"), ...buffers(), cb.chars("zero"), ...buffers(),
  cb.empty("q2", "none"), ...buffers(), ...where, cb.space("sp"), cb.space("sp"), cb.comment("y"), cb.pi("u", "zero"), cb.pi("u", "y"), cb.chars("y"),
  cb.cdata(true), ...where, cb.chars("x"), ...where, cb.chars("y"), cb.cdata(false), ...where, cb.cdata(true), cb.cdata(false), ...where,
  cb.start("q2", "none"), cb.space("sp"), cb.end("q2"), cb.end("q"), ...where, call("p", "endPrefixMapping", `(${S}${AUG})V`, ["p", null]), cb.endDoc(), ...state(), ...result(),
]);
both("xmlDecl: what is the word for standalone", (defer) => [...started(defer), ...["true", "yes", "no", null].flatMap((s): Step[] => [cb.decl("1.1", null, s), ...result("p", "d")])]);
both("a declaration's entity content: the first reference's copy, and a later one's", (defer) => [
  ...started(defer), cb.doctype("el", null, null), cb.dtd(), cb.internalEntity("e", "x", "y"), cb.externalEntity("f"), cb.unparsed("g"), cb.endDtd(), cb.start("q2", "none"),
  cb.entity("e"), ...fields(["fDeferredEntityDecl", "fCurrentEntityDecl"]), cb.textDecl("1.0", "T1"), cb.chars("x"), cb.empty("q2", "at"), cb.chars("y"), cb.endEntity("e"), ...fields(["fDeferredEntityDecl", "fCurrentEntityDecl", "fCurrentNodeIndex"]),
  cb.entity("e", "ids", "enc2"), cb.chars("y"), cb.endEntity("e"), cb.entity("f", "ids", null), cb.textDecl(null, "T2"), cb.endEntity("f"), cb.textDecl("1.0", "late"),
  cb.entity("undeclared"), cb.textDecl("1.0", "T3"), cb.chars("x"), cb.endEntity("undeclared"), cb.end("q2"), cb.endDoc(), ...result(),
]);
both("entities with no doctype, and their content in place of the reference", (defer) => [false, true].flatMap((ns): Step[] => [
  ...started(defer, ns, false), cb.start("q2", "none"), cb.chars("x"), cb.entity("e"), cb.chars("y"), cb.empty("q2", "at"), cb.pi("t", "x"), cb.endEntity("e"), cb.chars("y"),
  cb.entity("f", "ids"), cb.empty("q2", "none"), cb.chars("y"), cb.endEntity("f"), cb.entity("n"), cb.endEntity("n"), cb.entity("idless", "idn"), cb.empty("q2", "none"), cb.pi("u", "y"), cb.endEntity("idless"), cb.end("q2"), cb.endDoc(), ...result(),
]));
both("textDecl with no entity open", (defer) => [...started(defer), ...fields(["fDeferredEntityDecl"]), set("p", "fDeferredEntityDecl", -1), cb.textDecl("1.0", "T"), ...result()]);
both("the internal subset as text", (defer) => [
  ...started(defer), cb.element("before", "ANY"), cb.notation("early"), cb.dtd(), cb.doctype("el", "pub", null), ...buffers(), ...subset(),
  cb.comment("x"), cb.pi("t", "y"), cb.pi(null, "y"), cb.element("e", "(a|b)*"), cb.element(null, null), cb.chars("x"), cb.space("sp"),
  cb.attribute("e", "a", "CDATA", null, "#REQUIRED", null), cb.attribute("e", "k", "ENUMERATION", ["x", "y", "z"], null, "x"), cb.attribute("e", "k1", "ENUMERATION", ["x"], "#FIXED", "apos"), cb.attribute("e", "k0", "ENUMERATION", [], null, null), cb.attribute("e", "i", "ID", null, null, "y"),
  cb.internalEntity("ie", "x", "y"), cb.internalEntity("ia", "x", "apos"), cb.internalEntity("%ip", "x", "y"), cb.internalEntity("ie", "y", "x"),
  cb.externalEntity("ee"), cb.externalEntity("es", "ids"), cb.externalEntity("%ep", "ids"), cb.externalEntity("%eq", "idp"), cb.externalEntity("ee", "ids"), cb.unparsed("ue"), cb.unparsed("us", "ids", "png"), cb.unparsed("up", "idp"), cb.unparsed("ue", "ids"),
  cb.notation("n"), cb.notation("ns", "ids"), cb.notation("np", "idp"), cb.notation("n", "ids"), ...subset(),
  // In the external subset nothing is written.
  cb.external(true), ...buffers(), ...fields(["fInDTDExternalSubset"]), cb.comment("x"), cb.pi("t", "y"), cb.element("xe", "ANY"), cb.attribute("xe", "a", "CDATA", null, null, "x"), cb.internalEntity("xi", "x", "y"), cb.externalEntity("xx"), cb.unparsed("xu"), cb.notation("xn"), cb.param(true), ...buffers(), cb.internalEntity("inpe", "x", "y"), cb.param(false), cb.external(false), ...buffers(), ...subset(),
  call("p", "startConditional", `(S${AUG})V`, [0, null]), call("p", "ignoredCharacters", `(${XS}${AUG})V`, [r("x"), null]), call("p", "endConditional", `(${AUG})V`, [null]), call("p", "startAttlist", `(${S}${AUG})V`, ["e", null]), call("p", "endAttlist", `(${AUG})V`, [null]),
  cb.endDtd(), ...fields(["fInDTD"]), ...buffers(), ...result(),
]);
both("startDTD and endDTD: no locator, and no stack", (defer) => [...started(defer), cb.doctype("el", null, null), cb.dtd(null), ...buffers(), cb.endDtd(), ...subset(), cb.external(false), cb.param(false), cb.endDtd(), cb.dtd(null), cb.internalEntity("e", "x", "y"), cb.internalEntity("%e", "x", "y"), ...result()]);
both("startDTD and endDTD: no doctype, and nothing declared", (defer) => [...started(defer), cb.dtd(), ...subset(), cb.endDtd(), ...subset(), ...result()]);
/** Every field reset sets, given something else first: a parser keeps nothing of a parse that stopped half way. */
both("reset: every field, after something else in each", (defer) => [
  ...started(defer), setF(F_REFS, false), setF(F_SPACE, false), setF(F_COMMENTS, false), setF(F_CDATA, false), setF(F_NS, false), setF(F_NORMALIZED, false),
  cb.doctype("el", null, null), cb.dtd(), cb.external(true), set("p", "fInDTD", false), cb.start("q2", "none"), cb.chars("x"), cb.chars("y"),
  ...FLAGS.filter((f) => f !== "fFilterReject" && f !== "fDeferNodeExpansion").map((f) => set("p", f, true)), ...["fDocumentTypeIndex", "fCurrentCDATASectionIndex", "fDocumentIndex", "fCurrentNodeIndex"].map((f) => set("p", f, 7)),
  get("p", "fDocument", "d0"), set("p", "fCurrentNode", r("d0")), call("d0", "createCDATASection", `(${S})Lorg/w3c/dom/CDATASection;`, ["cd"], "cd0"), set("p", "fCurrentCDATASection", r("cd0")),
  ...state(), call("p", "reset", "()V"), ...state(),
]);
add("endGeneralEntity: the copy under a declaration, with the document checking", [
  ...started(false), cb.doctype("el", null, null), cb.dtd(), cb.internalEntity("e", "x", "y"), cb.endDtd(), cb.start("q2", "none"), cb.entity("e"), cb.chars("x"), cb.empty("q2", "none"), get("p", "fDocumentImpl", "dx"), call("dx", "setStrictErrorChecking", "(Z)V", [true]), cb.endEntity("e"), ...result(),
]);
both("attributeDecl: namespaces off, and xmlns names", (defer) => [true, false].flatMap((ns): Step[] => [
  ...started(defer, ns), cb.doctype("el", null, null), cb.dtd(), ...["plain", "xmlns", "xmlns:p", "p:q", "xmlnsx"].map((a) => cb.attribute("e", a, a === "p:q" ? "ID" : "CDATA", null, null, "y")), cb.attribute("f", "plain", "ID", null, null, "x"), cb.attribute("e", "plain", "CDATA", null, null, "x"), cb.endDtd(), cb.start("q2", "none"), ...result(),
]));

/** Every callback given nulls, after a document and a doctype. */
const NULLS: readonly [string, string][] = [
  ["startGeneralEntity", `(${S}${RID}${S}${AUG})V`], ["textDecl", `(${S}${S}${AUG})V`], ["comment", `(${XS}${AUG})V`], ["processingInstruction", `(${S}${XS}${AUG})V`], ["xmlDecl", `(${S}${S}${S}${AUG})V`], ["startPrefixMapping", `(${S}${S}${AUG})V`],
  ["startElement", `(${QND}${XAD}${AUG})V`], ["emptyElement", `(${QND}${XAD}${AUG})V`], ["characters", `(${XS}${AUG})V`], ["ignorableWhitespace", `(${XS}${AUG})V`], ["endElement", `(${QND}${AUG})V`], ["startCDATA", `(${AUG})V`], ["endCDATA", `(${AUG})V`],
  ["endGeneralEntity", `(${S}${AUG})V`], ["endPrefixMapping", `(${S}${AUG})V`], ["startDTD", `(${LOC}${AUG})V`], ["startExternalSubset", `(${RID}${AUG})V`], ["endExternalSubset", `(${AUG})V`], ["startParameterEntity", `(${S}${RID}${S}${AUG})V`], ["endParameterEntity", `(${S}${AUG})V`],
  ["elementDecl", `(${S}${S}${AUG})V`], ["startAttlist", `(${S}${AUG})V`], ["attributeDecl", `(${S}${S}${S}[${S}${S}${XS}${XS}${AUG})V`], ["endAttlist", `(${AUG})V`], ["internalEntityDecl", `(${S}${XS}${XS}${AUG})V`], ["externalEntityDecl", `(${S}${RID}${AUG})V`], ["unparsedEntityDecl", `(${S}${RID}${S}${AUG})V`], ["notationDecl", `(${S}${RID}${AUG})V`],
  ["ignoredCharacters", `(${XS}${AUG})V`], ["endConditional", `(${AUG})V`], ["comment", `(${XS}${AUG})V`], ["processingInstruction", `(${S}${XS}${AUG})V`], ["characters", `(${XS}${AUG})V`], ["endDTD", `(${AUG})V`], ["endDocument", `(${AUG})V`],
];
const nulls = (desc: string): null[] => (desc.slice(1, desc.indexOf(")")).match(/\[?L[^;]+;/g) ?? []).map(() => null);
both("every callback with null arguments", (defer) => [...started(defer), cb.doctype("el", null, null), cb.start("q2", "none"), ...NULLS.map(([m, desc]) => call("p", m, desc, nulls(desc))), ...fields([...FLAGS, ...INDEXES])]);
both("every callback with null arguments, before the document", (defer) => [parser(), set("p", "fDeferNodeExpansion", defer), ...NULLS.map(([m, desc]) => call("p", m, desc, nulls(desc))), cb.doctype(null, null, null), call("p", "startDocument", `(${LOC}${S}${AUG})V`, [null, null, null]), ...fields([...FLAGS, ...INDEXES])]);

// ---- A document that is not a CoreDocumentImpl -------------------------------------------------------------

for (const ns of [true, false]) {
  add(`a document that is no CoreDocumentImpl, namespaces ${ns}`, [
    ...started(false, ns, false), set("p", "fDocumentImpl", null), cb.decl("1.0", "UTF-8", "true"), cb.doctype("el", null, null), ...fields(["fDocumentType"]), cb.dtd(), get("p", "fInternalSubset"), cb.notation("n"), cb.attribute("e", "a", "CDATA", null, null, "x"), cb.endDtd(),
    get("p", "fDocument", "dx"), cb.start("q", "at"), cb.chars("x"), cb.chars("y"), ...buffers(), { tree: "dx" } as Step, cb.chars("y"), cb.empty("q2", "none"), cb.space("sp"), cb.chars("y"), cb.entity("e"), cb.empty("q2", "none"), cb.chars("x"), cb.endEntity("e"), cb.end("q"), cb.endDoc(), ...result(),
  ]);
}
add("a document that is no CoreDocumentImpl: entity declarations need one", [...started(false), cb.doctype("el", null, null), set("p", "fDocumentImpl", null), cb.dtd(), cb.internalEntity("e", "x", "y"), cb.externalEntity("f"), cb.unparsed("g"), cb.notation("n"), cb.entity("e"), cb.endEntity("e"), ...result()]);

// ---- handleBaseURI ----------------------------------------------------------------------------------------

const baseNode = (n: string): Step => call("p", "handleBaseURI", `(${NODE})V`, [r(n)]);
for (const ns of [true, false]) {
  add(`handleBaseURI(Node), namespaces ${ns}: each kind of node, with a base of its own and not`, [
    ...started(false, ns, false), get("p", "fDocument", "d"),
    call("d", "createElement", `(${S})Lorg/w3c/dom/Element;`, ["e0"], "e0"), call("d", "createElement", `(${S})Lorg/w3c/dom/Element;`, ["e1"], "e1"), call("e1", "setAttribute", `(${S}${S})V`, ["xml:base", "own"]),
    call("d", "createElement", `(${S})Lorg/w3c/dom/Element;`, ["e2"], "e2"), call("e2", "setAttributeNS", `(${S}${S}${S})V`, [XML, "base", "own"]), call("d", "createElement", `(${S})Lorg/w3c/dom/Element;`, ["e3"], "e3"), call("d", "createElement", `(${S})Lorg/w3c/dom/Element;`, ["e4"], "e4"),
    call("d", "createTextNode", `(${S})Lorg/w3c/dom/Text;`, ["t"], "t"), call("d", "createProcessingInstruction", `(${S}${S})Lorg/w3c/dom/ProcessingInstruction;`, ["t", "d"], "pi"),
    cb.start("q2", "none"), baseNode("e0"), cb.entity("e"), ...["e0", "e1", "e2", "t", "pi"].map(baseNode), cb.endEntity("e"), { tree: "e0" }, { tree: "e1" }, { tree: "e2" }, { tree: "pi" },
    // A reference whose base is the document's own, and one with none.
    call("d", "setDocumentURI", `(${S})V`, [BASE + "lit"]), cb.entity("same"), baseNode("e3"), { tree: "e3" }, cb.entity("without", "idn"), baseNode("e4"), baseNode("pi"), { tree: "e4" }, { tree: "pi" },
    call("p", "handleBaseURI", `(${NODE})V`, [null]), set("p", "fDocumentImpl", null), baseNode("e4"), { tree: "e4" },
  ]);
}
add("handleBaseURI(int): each kind of node", [
  ...started(true, true, false), get("p", "fDeferredDocumentImpl", "d"), cb.doctype("el", null, null), cb.dtd(), cb.externalEntity("e"), cb.externalEntity("n", "idn"), cb.endDtd(), cb.start("q2", "none"), cb.entity("e", "ids"), cb.empty("q2", "none"), cb.pi("t", "x"), cb.comment("x"), ...fields(INDEXES),
  ...[1, 3, 5, 6, 7, 8, 9, 10, 11].map((n) => call("p", "handleBaseURI", "(I)V", [n])), cb.endEntity("e"), cb.entity("n", "idn"), cb.empty("q2", "none"), cb.pi("u", "y"), cb.endEntity("n"), cb.entity("e", "idn"), cb.empty("q2", "none"), cb.pi("v", "y"), cb.endEntity("e"), cb.end("q2"), cb.endDoc(), ...result(),
]);

// ---- What schema validation adds ----------------------------------------------------------------------------

const psvi = (as: string, item: "element" | "attribute", attempted: number, normalized: string | null, returns?: Record<string, unknown>): Step => ({ double: "psvi", item, attempted, normalized, ...(returns === undefined ? {} : { returns }), as }) as unknown as Step;
const item = (as: string, is: string, more: Partial<Step> = {}): Step => ({ double: "xsItem", is, ...more, as }) as Step;
const ITEMS: Step[] = [
  item("idt", "XSSimpleType", { id: true }), item("text", "XSSimpleType", { id: false }), item("decId", "XSAttributeDeclaration", { of: r("idt") }), item("decText", "XSAttributeDeclaration", { of: r("text") }), item("decNone", "XSAttributeDeclaration", { of: null }),
  item("type", "XSTypeDefinition"), item("member", "XSSimpleTypeDefinition"), item("codes", "StringList"), item("eldec", "XSElementDeclaration"), item("nota", "XSNotationDeclaration"), item("model", "XSModel"),
];
const ATTS: readonly Att[] = [[null, "a", null, "CDATA", " one "], ["p", "b", "urn:p", "CDATA", " two "], [null, "c", null, "CDATA", " three "], [null, "d", null, "CDATA", " four "], [null, "e", null, "CDATA", " five "]];
const attributePSVI: Step[] = [
  ...ITEMS, ...attrs("sat", ATTS), get("sat", "fAugmentations", "augs"),
  ...([["decId", 2, "ONE"], ["decText", 2, null], ["decNone", 1, "THREE"], [null, 2, "FOUR"]] as [string | null, number, string | null][]).flatMap(([dec, attempted, v], n): Step[] => [
    { element: "augs", index: n, as: "ag" + n } as Step,
    psvi("v" + n, "attribute", attempted, v, { ...(dec === null ? {} : { getAttributeDeclaration: r(dec) }), getTypeDefinition: r("type"), getMemberTypeDefinition: r("member"), getErrorCodes: r("codes"), getValidity: n, getValidationContext: "ctx" + n, getIsSchemaSpecified: n % 2 === 0 }),
    ...put("ag" + n, "ATTRIBUTE_PSVI", r("v" + n)),
  ]),
];
both("startElement: an attribute's schema-normalized value, and an ID by its schema type", (defer) => [
  ...started(defer), ...attributePSVI, cb.empty("q2", "sat"),
  // decNone's type is null, which the parser does not expect: the element is left half made.
  { element: "augs", index: 2, as: "ag2" } as Step, ...put("ag2", "OTHER", r("v2")), cb.start("q2", "sat"), cb.empty("q", "sat"), set("p", "fNormalizeData", false), cb.empty("q", "sat"), cb.end("q2"), ...result(),
]);
both("characters: the schema-normalized value in place of the text", (defer) => [
  ...started(defer), cb.start("q2", "none"), augs("plain"), cb.chars("x", "plain"), cb.comment("y"),
  ...[null, "", "NORMAL"].flatMap((v, n): Step[] => [augs("g" + n), psvi("ev" + n, "element", 2, v), ...put("g" + n, "ELEMENT_PSVI", r("ev" + n)), cb.chars("x", "g" + n), cb.chars("y", "g" + n), cb.comment("y")]),
  set("p", "fNormalizeData", false), cb.chars("x", "g2"), cb.end("q2"), ...result(),
]);
const G_BOTH = [["getSchemaNormalizedValue", S], ["getIsSchemaSpecified", "Z"], ["getValidationAttempted", "S"], ["getValidity", "S"], ["getErrorCodes", "Lorg/apache/xerces/impl/xs/psvi/StringList;"], ["getValidationContext", S], ["getTypeDefinition", "Lorg/apache/xerces/impl/xs/psvi/XSTypeDefinition;"], ["getMemberTypeDefinition", "Lorg/apache/xerces/impl/xs/psvi/XSSimpleTypeDefinition;"]] as const;
const G_ATTR = [...G_BOTH, ["getAttributeDeclaration", "Lorg/apache/xerces/impl/xs/psvi/XSAttributeDeclaration;"]] as const;
const G_ELEM = [...G_BOTH, ["getNotation", "Lorg/apache/xerces/impl/xs/psvi/XSNotationDeclaration;"], ["getElementDeclaration", "Lorg/apache/xerces/impl/xs/psvi/XSElementDeclaration;"], ["getSchemaInformation", "Lorg/apache/xerces/impl/xs/psvi/XSModel;"]] as const;
const SOURCE: Record<string, string> = { getErrorCodes: "codes", getTypeDefinition: "type", getMemberTypeDefinition: "member", getAttributeDeclaration: "decId", getNotation: "nota", getElementDeclaration: "eldec", getSchemaInformation: "model" };
/** Every getter of a PSVI node; once the node was given a PSVI, also whether each object is the one the double gave. */
const getters = (node: string, list: readonly (readonly [string, string])[], given = false): Step[] =>
  list.flatMap(([g, ret]) => (given && SOURCE[g] !== undefined ? [call(node, g, `()${ret}`, [], `${node}${g}`), same(`${node}${g}`, SOURCE[g])] : [call(node, g, `()${ret}`)]));
add("PSVI nodes: what startElement and endElement put on them", [
  parser(), setF(F_NS, true), setP(P_CLASS, DOM + "PSVIDocumentImpl"), call("p", "reset", "()V"), ...given, cb.doc(), ...fields(["fStorePSVI", "fDeferNodeExpansion"]), ...attributePSVI, ...put("ag2", "OTHER", r("v2")),
  augs("plain"), augs("ga"), psvi("ev", "element", 2, "EL", { getElementDeclaration: r("eldec"), getNotation: r("nota"), getSchemaInformation: r("model"), getTypeDefinition: r("type"), getMemberTypeDefinition: r("member"), getErrorCodes: r("codes"), getValidity: 2, getValidationContext: "ectx", getIsSchemaSpecified: false }), ...put("ga", "ELEMENT_PSVI", r("ev")),
  cb.start("q", "sat"), get("p", "fCurrentNode", "e1"), ...getters("e1", G_ELEM), get("e1", "fNil"), cb.start("q2", "none"), get("p", "fCurrentNode", "e2"), cb.end("q2", "plain"), ...getters("e2", G_ELEM), cb.start("q2", "none"), cb.end("q2"), cb.end("q", "ga"), ...getters("e1", G_ELEM, true), get("e1", "fNil"),
  call("e1", "getAttributes", "()Lorg/w3c/dom/NamedNodeMap;", [], "m"), ...["a", "p:b", "c"].flatMap((n) => [call("m", "getNamedItem", `(${S})${NODE}`, [n], "a" + n), ...getters("a" + n, G_ATTR, n === "a")]),
  cb.endDoc(), ...result(),
]);
add("PSVI nodes: the document's own methods, and null", [
  make(DOM + "PSVIDocumentImpl", "()V", [], "d"),
  call("d", "createElementNS", `(${S}${S})Lorg/w3c/dom/Element;`, ["urn:p", "p:a"], "e1"), call("d", "createElementNS", `(${S}${S}${S})Lorg/w3c/dom/Element;`, ["urn:p", "p:a", "other"], "e2"),
  call("d", "createAttributeNS", `(${S}${S})Lorg/w3c/dom/Attr;`, ["urn:p", "p:b"], "a1"), call("d", "createAttributeNS", `(${S}${S}${S})Lorg/w3c/dom/Attr;`, ["urn:p", "p:b", "other"], "a2"),
  ...["e1", "e2"].flatMap((e) => [...getters(e, G_ELEM), get(e, "fNil"), { tree: e } as Step]), ...["a1", "a2"].flatMap((a) => [...getters(a, G_ATTR), { tree: a } as Step]),
  call("d", "createElementNS", `(${S}${S})Lorg/w3c/dom/Element;`, [null, "p:a"], "refused"), { tree: "refused" } as Step, call("d", "createAttributeNS", `(${S}${S})Lorg/w3c/dom/Attr;`, [null, "p:a"]), call("d", "createElement", `(${S})Lorg/w3c/dom/Element;`, ["plain"], "e3"), call("d", "createAttribute", `(${S})Lorg/w3c/dom/Attr;`, ["plain"], "a3"),
  call("e1", "setPSVI", "(Lorg/apache/xerces/xni/psvi/ElementPSVI;)V", [null]), call("a1", "setPSVI", "(Lorg/apache/xerces/xni/psvi/AttributePSVI;)V", [null]),
]);

// ---- The filter --------------------------------------------------------------------------------------------

const SHOW = { element: 1, text: 4, cdata: 8, entity: 16, pi: 64, comment: 128 };
const ALL = Object.values(SHOW).reduce((a, b) => a + b, 0);
const FILTERED = "<!DOCTYPE r [<!ENTITY g 'ge<i/>ge'>]><r>one<a k='1'>two<b/>&amp;three</a><!--c1-->four<!--c2--><?p d?>five<a><a>six</a></a><![CDATA[cd]]>seven&g;eight<c>nine</c></r>";
type Answers = { starts?: Record<string, number>; accepts?: Record<string, number> };
const filtered = (name: string, show: number, answers: Answers, text = FILTERED, refs = true, texts: Record<string, string> = {}): void =>
  add(`a filter: ${name}`, [
    parser(), setF(F_NS, true), setF(F_DEFER, false), setF(F_REFS, refs), { double: "domBuilderFilter", show, ...answers, as: "flt" } as Step, set("p", "fDOMFilter", r("flt")), { new: "java.util.Stack", desc: "()V", args: [], as: "skipped" }, set("p", "fSkippedElemStack", r("skipped")),
    ...(Object.keys(texts).length === 0 ? [] : resolver(texts)), ...source("f", text), parse("f"), ...result(), ...fields(["fFilterReject", "fFirstChunk", "fCurrentNode"]), ...buffers(), call("skipped", "size", "()I"),
  ]);
filtered("accepting everything", ALL, {});
filtered("accepting everything, no entity reference nodes", ALL, {}, FILTERED, false);
filtered("shown nothing", 0, { accepts: { a: 2, "#text": 2, "#comment": 2, p: 2, "#cdata-section": 2, g: 2 } });
for (const [answer, word] of [[2, "rejected"], [3, "skipped"], [4, "interrupting"], [1, "accepted"], [9, "answered with no known word"]] as [number, string][]) {
  for (const n of ["a", "b", "r"]) filtered(`an element ${word} at its start: ${n}`, ALL, { starts: { [n]: answer } });
  for (const [n, what] of [["a", "an element"], ["b", "an empty element"], ["r", "the root"], ["#text", "text"], ["#comment", "a comment"], ["p", "a processing instruction"], ["#cdata-section", "a CDATA section"], ["g", "an entity reference"]]) filtered(`${what} ${word} at its end`, ALL, { accepts: { [n]: answer } });
}
for (const [what, bit] of Object.entries(SHOW)) filtered(`shown only its ${what} nodes, rejecting them`, bit, { accepts: { a: 2, b: 2, c: 2, i: 2, "#text": 2, "#comment": 2, p: 2, "#cdata-section": 2, g: 2 } });
filtered("an entity reference skipped, at the start and beside text", ALL, { accepts: { g: 3 } }, "<!DOCTYPE r [<!ENTITY g 'ge<i/>ge'><!ENTITY n ''>]><r>&g;<a/>&g;t&g;&n;</r>");
for (const [n, what] of [["#comment", "comments"], ["p", "processing instructions"]] as [string, string][]) filtered(`${what} rejected, with text on both sides`, ALL, { accepts: { [n]: 2 } }, "<r>one<!--c-->two<?p d?>three&amp;four<!--c-->five<?p d?>six</r>");
filtered("a rejected element with everything inside it", ALL, { starts: { a: 2 } }, "<!DOCTYPE r [<!ENTITY g 'ge<a/>'>]><r>x<a>t<a/><!--c--><?p d?><![CDATA[cd]]>&g;<b><a/></b></a>y<a/>z</r>");
for (const [answer, word] of [[2, "rejected"], [3, "skipped"]] as [number, string][]) filtered(`two CDATA sections ${word}, with text between and after`, ALL, { accepts: { "#cdata-section": answer } }, "<r><a><![CDATA[one]]>x<![CDATA[two]]>y</a>z</r>");
filtered("a rejected entity's declaration", ALL, { starts: { a: 2 } }, "<!DOCTYPE r [<!ENTITY g SYSTEM 'g'>]><r><a>&g;</a>&g;</r>", true, { g: "<?xml version='1.0' encoding='UTF-8'?>in g" });
add("a filter and no stack for the elements it skips", [parser(), setF(F_DEFER, false), { double: "domBuilderFilter", show: ALL, starts: { a: 3 }, as: "flt" } as Step, set("p", "fDOMFilter", r("flt")), ...source("f", "<r><a/></r>"), parse("f"), ...result()]);
add("a filter: the callbacks while an element is rejected", [...started(false), cb.start("q2", "none"), set("p", "fFilterReject", true), ...fields(["fCurrentEntityDecl"]), cb.entity("e"), cb.textDecl("1.0", "T"), cb.comment("x"), cb.pi("t", "x"), cb.start("q", "at"), cb.chars("x"), cb.space("sp"), cb.cdata(true), cb.cdata(false), cb.endEntity("e"), ...where, set("p", "fFilterReject", false), ...result()]);

for (const s of scenarios) for (const st of s.steps) if ((st.new !== undefined || st.call !== undefined || st.static !== undefined) && st.args === undefined) st.args = [];

process.stdout.write(JSON.stringify(scenarios) + "\n");
