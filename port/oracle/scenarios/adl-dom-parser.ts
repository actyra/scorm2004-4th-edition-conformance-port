/**
 * Call scenarios for cp-xml.md section 6 entry 14f: ADL's own DOM parser (org.adl.parsers.dom.ADLDOMParser) and
 * DOMTreeUtility. For oracle/call-oracle.js, replayed by test/adl-dom-parser.test.ts:
 *
 *   node --experimental-strip-types --no-warnings oracle/scenarios/adl-dom-parser.ts > oracle/scenarios/adl-dom-parser.json
 *   npm run oracle -- call oracle/scenarios/adl-dom-parser.json oracle/golden/adl-dom-parser.json
 *
 * test/cp-adl-dom.test.ts runs the parser over the Content Package corpus; here is what no manifest of it reaches, and
 * what the corpus recordings do not hold: every log record and message, the schema locations, the namespaces.
 *
 * Where the branches part:
 * - The file: none, a folder, a name that is null or empty, of 0 to 3 bytes, with each byte order mark or none, held by
 *   another program, or an http: or https: name (of no host or a bad port, so nothing reaches the network).
 * - The parse: a document, a SAXException, an IOException, a second file on a parser that has parsed one already.
 * - The tree: kept as it is or pruned; each namespace of the profile, others and none, on elements and attributes; the
 *   first child removed; texts, CDATA sections, comments, processing instructions, entity references.
 * - The schema locations: several, again, LOM's, an odd number, each protocol, too short a one.
 * - parseForValidation up to the validating parse, which waits for step 7.
 * A text is ASCII; the files with a byte order mark are given as bytes.
 */
import type { Scenario, Step } from "./messages.ts";

const P = "org.adl.parsers.dom.ADLDOMParser";
const U = "org.adl.parsers.dom.DOMTreeUtility";
const LOG = "org.adl.logging.DetailedLogMessageCollection";
const SPE = "org.xml.sax.SAXParseException";
const S = "Ljava/lang/String;";
const NODE = "Lorg/w3c/dom/Node;";
const SPED = "Lorg/xml/sax/SAXParseException;";
const SRC = "Lorg/xml/sax/InputSource;";
const WF = `(${S}ZZ)V`;

type Ref = { ref: string };
const r = (ref: string): Ref => ({ ref });
const call = (ref: string, method: string, desc: string, args: unknown[] = [], as?: string): Step => (as === undefined ? { call: ref, method, desc, args } : { call: ref, method, desc, args, as });
const util = (method: string, desc: string, args: unknown[], as?: string): Step => (as === undefined ? { static: U, method, desc, args } : { static: U, method, desc, args, as });
const at = (name: string): string => "${FILES}\\" + name;
const parser: Step = { new: P, desc: "()V", args: [], as: "p" };
const wellformed = (name: string | null, prune = true, also = false): Step => call("p", "parseForWellformedness", WF, [name, prune, also]);
/** Everything the parser says after a parse: its getters, its other state, and the messages it added. */
const state: Step[] = [
  call("p", "getDocument", "()Lorg/w3c/dom/Document;", [], "d"),
  { tree: "d" },
  call("p", "getIsWellformed", "()Z"),
  call("p", "getIsValidToSchema", "()Z"),
  call("p", "isExtensionsFound", "()Z"),
  call("p", "getSchemaLocExists", "()Z"),
  call("p", "getSchemaLocation", `()${S}`),
  call("p", "getDeclaredNamespaces", "()Ljava/util/List;"),
  { get: "p", field: "mValidFlag" },
  { get: "p", field: "mStateIsValidating" },
  { get: "p", field: "mFirstTimeSchemaLocationFound" },
];
/** The messages added, taken out one at a time: type and text. */
const messages = (n: number): Step[] => [
  { static: LOG, method: "getInstance", desc: `()L${LOG.replaceAll(".", "/")};`, args: [], as: "log" },
  call("log", "getSize", "()I"),
  ...Array.from({ length: n }, (_, k) => [call("log", "getMessage", "()Lorg/adl/util/LogMessage;", [], "m" + k), call("m" + k, "getMessageType", "()I"), call("m" + k, "getMessageText", `()${S}`)]).flat(),
];

const IMSCP = "http://www.imsglobal.org/xsd/imscp_v1p1";
const ADLCP = "http://www.adlnet.org/xsd/adlcp_v1p3";
const ADLSEQ = "http://www.adlnet.org/xsd/adlseq_v1p3";
const ADLNAV = "http://www.adlnet.org/xsd/adlnav_v1p3";
const IMSSS = "http://www.imsglobal.org/xsd/imsss";
const LOM = "http://ltsc.ieee.org/xsd/LOM";
const XSI = "http://www.w3.org/2001/XMLSchema-instance";
const XML = "http://www.w3.org/XML/1998/namespace";
const PROFILE: [string, string][] = [["cp", IMSCP], ["adlcp", ADLCP], ["seq", ADLSEQ], ["nav", ADLNAV], ["ss", IMSSS], ["lom", LOM], ["xsi", XSI]];
const NAMES = PROFILE.map(([p, u]) => `xmlns:${p}="${u}"`).join(" ");
const hex = (b: readonly number[]): { hex: string } => ({ hex: b.map((x) => x.toString(16).padStart(2, "0")).join("") });
const ascii = (s: string): number[] => [...s].map((c) => c.charCodeAt(0));
const utf16 = (s: string, little: boolean): number[] => ascii(s).flatMap((c) => (little ? [c, 0] : [0, c]));

const scenarios: Scenario[] = [];
type Seed = NonNullable<Scenario["seed"]>;
/** A seed's text may hold no tab (call-oracle.js seedFiles), so a text with one is given as its bytes. */
const seeded = (seed: Seed): Seed => Object.fromEntries(Object.entries(seed).map(([k, v]) => [k, typeof v === "string" && v.includes("\t") ? hex(ascii(v)) : v]));
const add = (name: string, seed: Seed, steps: Step[]): void => void scenarios.push({ name, files: true, userDir: "${FILES}", seed: seeded(seed), steps });
/** One manifest, parsed and pruned by a new parser, and all it says. */
const one = (name: string, text: string | { hex: string }, after: Step[] = [], prune = true): void => add(name, { "m.xml": text }, [parser, wellformed(at("m.xml"), prune), ...state, ...after]);

// ---- A new parser, and its setters.
add("a new parser", {}, [parser, ...state, { get: "p", field: "mParser" }, ...messages(0), call("p", "setSchemaLocation", `(${S})V`, ["a b"]), call("p", "getSchemaLocation", `()${S}`), call("p", "setSchemaLocation", `(${S})V`, [null]), call("p", "getSchemaLocation", `()${S}`)]);

// ---- The file.
const LINES = `<?xml version="1.0"?>\r\n<manifest xmlns="${IMSCP}"\r\n a="1">\n<title>two\rwords\nand more</title>\r\n\r\n</manifest>`;
one("no byte order mark", LINES);
one("a UTF-8 mark: the lines joined with nothing between", hex([0xef, 0xbb, 0xbf, ...ascii(LINES)]));
one("a UTF-16 mark, big-endian", hex([0xfe, 0xff, ...utf16(LINES, false)]));
one("a UTF-16 mark, little-endian", hex([0xff, 0xfe, ...utf16(LINES, true)]));
const BROKEN = `<a>\n\n  <b>\n</a>`;
one("an error, no mark: its line", BROKEN, messages(1));
one("an error, a mark: always line 1", hex([0xef, 0xbb, 0xbf, ...ascii(BROKEN)]), messages(1));
one("lines that run together into an error", hex([0xef, 0xbb, 0xbf, ...ascii(`<a\nb="1"/>`)]), messages(1));
for (const [name, bytes] of [["no bytes", []], ["one byte", [0x3c]], ["two bytes", [0x3c, 0x61]], ["three bytes", [0x3c, 0x61, 0x3e]], ["four bytes, a document", ascii("<a/>")], ["a UTF-8 mark alone", [0xef, 0xbb, 0xbf]], ["two bytes of a UTF-8 mark", [0xef, 0xbb]], ["a UTF-8 mark and one byte", [0xef, 0xbb, 0xbf, 0x3c]], ["a UTF-16 mark alone", [0xfe, 0xff]], ["a UTF-16 mark and one byte", [0xff, 0xfe, 0x3c]], ["the first byte of each mark, then another", [0xfe, 0x3c]], ["FF and another", [0xff, 0x3c]], ["EF and another", [0xef, 0x3c, 0x3c]], ["EF BB and another", [0xef, 0xbb, 0x3c]], ["a mark read whole, then the rest", [0xef, 0xbb, 0xbf, ...ascii("<a>" + "x".repeat(30) + "</a>")]]] as [string, number[]][]) {
  one(`a file of ${name}`, hex(bytes), messages(0));
}
add("names that are no file", { "folder/": null, "a b/m.xml": "<a/>" }, [
  parser,
  ...[null, "", at("none.xml"), at("folder"), "http:", "https:x", "http:/", "a\u0000b"].flatMap((n) => [wellformed(n), call("p", "searchFile", `(${S}${S})${S}`, [n, "xml"]), call("p", "setupFileSource", `(${S})${SRC}`, [n], "s"), call("s", "getSystemId", `()${S}`), call("s", "getEncoding", `()${S}`)]),
  ...state,
  // A relative name starts from the working folder.
  call("p", "searchFile", `(${S}${S})${S}`, ["a b\\m.xml", null]),
  wellformed("a b/m.xml"),
  ...state,
]);
add("a file another program holds", { "m.xml": "<a/>" }, [parser, { ...wellformed(at("m.xml")), locked: at("m.xml") }, ...state, wellformed(at("m.xml")), ...state]);
add("http: and https: names, with no host or a bad port", {}, [
  parser,
  ...["http:abcdef", "https:abcdef", "http://h:x/m.xml", "https://h:x/m.xml", "https:///a", "httpx:abcdef", "HTTP:abcdef"].flatMap((n) => [call("p", "searchFile", `(${S}${S})${S}`, [n, "xml"]), wellformed(n), call("p", "setUpInputSource", `(${S})${SRC}`, [n], "s"), call("s", "getSystemId", `()${S}`)]),
  ...state,
]);

// ---- The parse.
add("an IOException, then the state a parser keeps", { "gone.xml": `<!DOCTYPE a SYSTEM "none.dtd"><a/>`, "good.xml": `<a xmlns="${IMSCP}"/>`, "bad.xml": "<a>" }, [
  parser, wellformed(at("gone.xml")), ...state,
  wellformed(at("good.xml")), ...state,
  wellformed(at("gone.xml")), ...state,
  wellformed(at("bad.xml")), ...state,
  wellformed(at("none.xml")), ...state,
  ...messages(1),
]);
add("pruned when either flag is set", { "m.xml": `<a xmlns="${IMSCP}"> <!--c--> <b/></a>` }, [
  ...([[true, false], [false, true], [true, true], [false, false]] as [boolean, boolean][]).flatMap(([x, y]) => [parser, wellformed(at("m.xml"), x, y), ...state]),
]);
add("the parse of a URL", { "m.xml": `<a xmlns="${IMSCP}" xmlns:x="urn:x" x:y="1"> <b/></a>`, "bad.xml": "<a>" }, [
  { new: "java.net.URL", desc: `(${S})V`, args: ["file:/" + at("m.xml")], as: "good" },
  { new: "java.net.URL", desc: `(${S})V`, args: ["file:/" + at("bad.xml")], as: "bad" },
  { new: "java.net.URL", desc: `(${S})V`, args: ["file:/" + at("none.xml")], as: "none" },
  { new: "java.net.URL", desc: `(${S})V`, args: ["http:abcdef"], as: "hostless" },
  ...["good", "bad", "none", "hostless"].flatMap((u) => [parser, call("p", "parseForWellformedness", "(Ljava/net/URL;ZZ)V", [r(u), true, false]), ...state]),
  parser, call("p", "parseForWellformedness", "(Ljava/net/URL;ZZ)V", [r("good"), false, false]), ...state,
  call("p", "parseForWellformedness", "(Ljava/net/URL;ZZ)V", [null, false, true]),
  ...messages(1),
]);
add("the handler methods, when parsing for well-formedness and when validating", {}, [
  parser,
  { new: SPE, desc: `(${S}${S}${S}II)V`, args: ["text", "pub", "sys", 3, 7], as: "e" },
  { new: SPE, desc: `(${S}${S}${S}II)V`, args: [null, null, null, -1, -1], as: "bare" },
  ...["warning", "error", "fatalError"].flatMap((m) => [false, true].flatMap((validating): Step[] => [
    { set: "p", field: "mIsXMLWellformed", value: true },
    { set: "p", field: "mValidFlag", value: true },
    { set: "p", field: "mStateIsValidating", value: validating },
    call("p", m, `(${SPED})V`, [r("e")]),
    { get: "p", field: "mIsXMLWellformed" },
    { get: "p", field: "mValidFlag" },
    call("p", m, `(${SPED})V`, [r("bare")]),
    call("p", m, `(${SPED})V`, [null]),
  ])),
  ...messages(12),
]);

// ---- The tree.
const inEach = (f: (p: string) => string): string => [...PROFILE.map(([p]) => p), "x"].map(f).join("");
one("elements of each namespace: the profile's stay, others go with all they hold", `<cp:m ${NAMES} xmlns:x="urn:x"><cp:first/>${inEach((p) => `<${p}:e><cp:in><x:out><cp:gone/></x:out></cp:in></${p}:e>`)}<none/></cp:m>`);
one("attributes of each namespace", `<cp:m ${NAMES} xmlns:x="urn:x" xml:lang="en" plain="1" ${inEach((p) => ` ${p}:a="${p}" ${p}:b="2"`)}><x:e x:a="1"/></cp:m>`);
one("an element with no namespace keeps its parent's, one that has none is an exception", `<cp:m xmlns:cp="${IMSCP}"><e a="1"/></cp:m>`);
one("a document with no namespace: no attribute", "<m><!--c--></m>");
one("a document with no namespace: an attribute", `<m a="1"/>`);
one("a document of another namespace: its own attributes", `<x:m xmlns:x="urn:x" a="1" x:b="2" xmlns:cp="${IMSCP}"><cp:e/></x:m>`);
one("the first child is an extension element, with no node after it", `<cp:m xmlns:cp="${IMSCP}"><x:e xmlns:x="urn:x"/></cp:m>`);
one("the first child is an extension element, another after it", `<cp:m xmlns:cp="${IMSCP}"><x:e xmlns:x="urn:x"/><cp:e/></cp:m>`);
one("extension elements after others", `<cp:m xmlns:cp="${IMSCP}" xmlns:x="urn:x"><cp:e/><x:e/><x:f/>text<x:g/><?pi?><x:h/></cp:m>`);
one("a comment before an extension element", `<cp:m xmlns:cp="${IMSCP}" xmlns:x="urn:x"><cp:e/><!--a--><!--b--><x:e/><!--c--></cp:m>`);
one("texts, CDATA sections, comments and processing instructions", `<!--out--><cp:m xmlns:cp="${IMSCP}"> \n<cp:e> x </cp:e>\t<cp:f><![CDATA[ ]]></cp:f><cp:g><![CDATA[ y ]]><!--c--> </cp:g><?pi data?>&#160;<!--d--><!--e--></cp:m><!--after-->`);
one("the same, not pruned", `<!--out--><cp:m xmlns:cp="${IMSCP}"> \n<cp:e> x </cp:e>\t<cp:f><![CDATA[ ]]></cp:f><cp:g><![CDATA[ y ]]><!--c--> </cp:g><?pi data?>&#160;<!--d--></cp:m>`, [], false);
one("ignorable whitespace, which a DTD tells", `<!DOCTYPE m [<!ELEMENT m (e*)><!ATTLIST m xmlns CDATA #FIXED "${IMSCP}"><!ELEMENT e (#PCDATA)><!ENTITY t "<e> in </e>">]><m> <e> </e>\n&t;</m>`);
add("the tree pruned from each kind of node", { "m.xml": `<!DOCTYPE m [<!ENTITY t "<e xmlns='${IMSCP}'> <!--c--> <f/></e><!--d-->">]><m xmlns="${IMSCP}">x<!--c--><?pi?><![CDATA[ ]]>&t;</m>` }, [
  parser, wellformed(at("m.xml"), false), ...state,
  call("d", "getDocumentElement", "()Lorg/w3c/dom/Element;", [], "m"),
  call("m", "getFirstChild", `()${NODE}`, [], "n0"),
  ...[1, 2, 3, 4].map((k) => call("n" + (k - 1), "getNextSibling", `()${NODE}`, [], "n" + k)),
  ...[0, 1, 2, 3, 4].flatMap((k) => [call("n" + k, "getNodeType", "()S"), call("p", "pruneTree", `(${NODE}${S})V`, [r("n" + k), at("m.xml")])]),
  call("p", "pruneTree", `(${NODE}${S})V`, [null, at("m.xml")]),
  { tree: "d" },
  call("p", "pruneTree", `(${NODE}${S})V`, [r("m"), at("m.xml")]),
  { tree: "d" },
]);

// ---- The schema locations and the namespaces.
const located = (value: string, rest = ""): string => `<cp:m xmlns:cp="${IMSCP}" xmlns:xsi="${XSI}" xsi:schemaLocation="${value}">${rest}</cp:m>`;
one("schema locations: names, each protocol, again, LOM's", located(`${IMSCP} imscp_v1p1.xsd ${ADLCP} http://h/a.xsd urn:s https://h/b.xsd urn:f ftp://h/c.xsd urn:g ftps://h/d.xsd ${IMSCP} again.xsd ${LOM} lom.xsd\n\t${LOM}   lom2.xsd`));
one("schema locations on several elements, one an extension", located("urn:a a/a.xsd", `<cp:e xsi:schemaLocation="urn:b longer.xsd urn:a other.xsd"/><x:e xmlns:x="urn:x" xsi:schemaLocation="urn:c c/c.xsd"><cp:f xsi:schemaLocation="urn:d d/d.xsd"/></x:e>`));
one("LOM's schema location again on another element, where another's is not taken again", located(`${LOM} lom/a.xsd urn:a a/a.xsd`, `<cp:e xsi:schemaLocation="${LOM} lom/b.xsd urn:a a/b.xsd"/>`));
one("an odd number of schema locations", located("urn:a a/a.xsd urn:b"));
one("an odd number, the last one there already", located("urn:a a/a.xsd", `<cp:e xsi:schemaLocation="urn:a"/>`));
for (const short of ["a.xsd", "abcd", "http:", "https:", "ftp:", "ftps:", "ftp:ab", "ftps:a"]) one(`a schema location of "${short}"`, located(`urn:a ${short}`));
one("an empty schema location", located(" "));
one("a schemaLocation with no namespace", `<cp:m xmlns:cp="${IMSCP}" schemaLocation="urn:a a.xsd"/>`);
one("a schemaLocation of another namespace", `<cp:m xmlns:cp="${IMSCP}" cp:schemaLocation="urn:a long.xsd" xmlns:xsi="${XSI}" xsi:noNamespaceSchemaLocation="long.xsd"/>`);
one("the namespaces declared, the element's again for each attribute with none", `<cp:m xmlns:cp="${IMSCP}" a="1" b="2"><cp:e/><cp:f c="3"/><q:g xmlns:q="${ADLCP}" d="4" q:e="5" xml:lang="en"/></cp:m>`);
add("schema locations set before, and a folder with spaces", { "a b/c d/m.xml": located("urn:a a/a.xsd urn:b b/b.xsd"), "a b/c d/n.xml": located("urn:b b2/b.xsd urn:e e/e.xsd") }, [
  parser, call("p", "setSchemaLocation", `(${S})V`, ["urn:a before.xsd "]),
  wellformed(at("a b\\c d\\m.xml")), ...state, wellformed(at("a b\\c d\\n.xml")), ...state,
]);
add("a location added alone", { "m.xml": "<a/>" }, [
  parser,
  ...([["urn:a a/a.xsd", at("m.xml")], ["urn:a b/b.xsd urn:c c/c.xsd", null], ["urn:d d/d.xsd", "http:abcdef"], ["urn:c", at("m.xml")], ["urn:e", at("none.xml")], ["urn:Qq Q/Q.xsd", at("m.xml")], ["urn:t\ttab.xsd urn:n\nline.xsd", at("m.xml")], [null, at("m.xml")], ["", at("m.xml")]] as [string | null, string | null][]).flatMap(([l, f]) => [call("p", "addSchemaLocationToList", `(${S}${S})V`, [l, f]), call("p", "getSchemaLocation", `()${S}`)]),
  ...["urn:a", "a/a.xsd", "urn:Qq", "urn:", "urn:z", null, ""].map((n) => call("p", "isSchemaLocationPresent", `(${S})Z`, [n])),
]);

// ---- parseForValidation, up to the validating parse.
add("parseForValidation", { "good.xml": "<a/>", "bad.xml": "<a>", "gone.xml": `<!DOCTYPE a SYSTEM "none.dtd"><a/>`, "one.xml": "<" }, [
  ...[null, at("none.xml"), at("bad.xml"), at("gone.xml"), at("one.xml"), at("good.xml")].flatMap((n) => [parser, call("p", "parseForValidation", `(${S})V`, [n]), ...state]),
  ...messages(3),
]);
add("parseForValidation with a schema location, on a file that gives no source", { "one.xml": "<", "good.xml": `<a xmlns="${IMSCP}"/>` }, [
  parser, wellformed(at("good.xml")), call("p", "setSchemaLocation", `(${S})V`, ["urn:a a.xsd"]),
  call("p", "parseForValidation", `(${S})V`, [at("one.xml")]), ...state, ...messages(2),
  // The parser now keeps validating: set up again without a location.
  call("p", "setSchemaLocation", `(${S})V`, [null]), call("p", "configureParser", "()V"), ...state, ...messages(2),
]);

/** What configureParser asked of the parser it made, read from the parser's configuration. */
const asked: Step[] = [
  { get: "p", field: "mParser", as: "x" },
  { get: "x", field: "fConfiguration", as: "c" },
  ...["http://xml.org/sax/features/validation", "http://apache.org/xml/features/validation/schema", "http://xml.org/sax/features/namespaces", "http://apache.org/xml/features/continue-after-fatal-error"].map((f) => call("c", "getFeature", `(${S})Z`, [f])),
  ...["http://apache.org/xml/properties/schema/external-schemaLocation", "http://apache.org/xml/properties/internal/error-handler"].map((f) => call("c", "getProperty", `(${S})Ljava/lang/Object;`, [f])),
];
add("how the parser is set up, for each of the two parses", {}, [
  parser, call("p", "configureParser", "()V"), ...asked,
  { set: "p", field: "mStateIsValidating", value: true },
  call("p", "configureParser", "()V"), ...asked,
  call("p", "setSchemaLocation", `(${S})V`, ["urn:a a.xsd"]), call("p", "configureParser", "()V"), ...asked,
]);

// ---- printNodeInfo, which nothing calls.
add("printNodeInfo", { "m.xml": `<a>short<!--a longer text than ten--><averyverylongname/></a>` }, [
  parser, wellformed(at("m.xml"), false), call("p", "getDocument", "()Lorg/w3c/dom/Document;", [], "d"),
  call("d", "getDocumentElement", "()Lorg/w3c/dom/Element;", [], "m"),
  call("m", "getFirstChild", `()${NODE}`, [], "t"), call("t", "getNextSibling", `()${NODE}`, [], "c"), call("c", "getNextSibling", `()${NODE}`, [], "e"),
  ...([[null, null], ["label", null], [null, "m"], ["label", "d"], ["", "t"], ["x".repeat(41), "c"], ["x".repeat(42), "e"], ["x".repeat(50), "t"]] as [string | null, string | null][]).map(([l, n]) => call("p", "printNodeInfo", `(${S}${NODE})V`, [l, n === null ? null : r(n)])),
]);

// ---- DOMTreeUtility.
const TREE = `<cp:m ${NAMES} xmlns:x="urn:x"><cp:Title> a  <!--c--> <![CDATA[ b ]]><cp:in>no</cp:in></cp:Title>text<x:title/><cp:other/><none/></cp:m>`;
const nodes: Step[] = [parser, wellformed(at("m.xml"), false), call("p", "getDocument", "()Lorg/w3c/dom/Document;", [], "d"), call("d", "getDocumentElement", "()Lorg/w3c/dom/Element;", [], "m")];
scenarios.push({
  name: "DOMTreeUtility: children by name, and texts", files: true, userDir: "${FILES}", nodes: true, seed: { "m.xml": TREE },
  steps: [
    { new: U, desc: "()V", args: [] }, ...nodes,
    ...["IMSCP_NAMESPACE", "ADLCP_NAMESPACE", "ADLSEQ_NAMESPACE", "ADLNAV_NAMESPACE", "IMSSS_NAMESPACE", "IEEE_LOM_NAMESPACE"].map((f): Step => ({ get: U, field: f })),
    util("getNode", `(${NODE}${S})${NODE}`, [r("m"), "title"], "t"),
    ...["TITLE", "cp:Title", "other", "none", "zzz", "", null].map((n) => util("getNode", `(${NODE}${S})${NODE}`, [r("m"), n])),
    util("getNode", `(${NODE}${S})${NODE}`, [null, "title"]),
    util("getNode", `(${NODE}${S})${NODE}`, [r("d"), "M"]),
    ...["title", "other", "zzz", null].map((n) => util("getNodes", `(${NODE}${S})Ljava/util/Vector;`, [r("m"), n])),
    util("getNodes", `(${NODE}${S})Ljava/util/Vector;`, [null, "title"]),
    ...["m", "t", "d"].map((n) => util("getNodeValue", `(${NODE})${S}`, [r(n)])),
    util("getNodeValue", `(${NODE})${S}`, [null]),
    call("t", "getNextSibling", `()${NODE}`, [], "text"),
    util("getNode", `(${NODE}${S})${NODE}`, [r("text"), "title"]),
    util("getNodes", `(${NODE}${S})Ljava/util/Vector;`, [r("text"), "title"]),
    util("getNodeValue", `(${NODE})${S}`, [r("text")]),
    util("getAttribute", `(${NODE}${S})Lorg/w3c/dom/Attr;`, [r("text"), "a"]),
    util("removeAttribute", `(${NODE}${S})V`, [r("text"), "a"]),
  ],
});
const ATTRS = ["identifier", "identifiier", "default", "other", "xml:lang", "ID"];
add("DOMTreeUtility: attributes, and the values it cleans", { "m.xml": `<m xmlns="${IMSCP}" ${ATTRS.map((n) => `${n}=" a%20 b   c "`).join(" ")}/>` }, [
  ...nodes,
  ...["other", "OTHER", "Identifiier", "identifier", "lang", "xml:lang", "zzz", "id", null].flatMap((n) => [util("getAttributeValue", `(${NODE}${S})${S}`, [r("m"), n]), util("getAttribute", `(${NODE}${S})Lorg/w3c/dom/Attr;`, [r("m"), n], "a"), call("a", "getValue", `()${S}`)]),
  { tree: "d" },
  // These two are written back to the tree.
  util("getAttribute", `(${NODE}${S})Lorg/w3c/dom/Attr;`, [r("m"), "identifiier"], "a"), { tree: "d" },
  util("getAttributeValue", `(${NODE}${S})${S}`, [r("m"), "default"]), { tree: "d" },
  util("getAttribute", `(${NODE}${S})Lorg/w3c/dom/Attr;`, [null, "a"]),
  util("getAttributeValue", `(${NODE}${S})${S}`, [null, "a"]),
  util("removeAttribute", `(${NODE}${S})V`, [r("m"), "other"]), { tree: "d" },
  util("removeAttribute", `(${NODE}${S})V`, [r("m"), "other"]),
  util("removeAttribute", `(${NODE}${S})V`, [r("m"), null]),
  util("removeAttribute", `(${NODE}${S})V`, [null, "a"]),
]);
add("DOMTreeUtility.getAttribute: two attributes of one local name", { "m.xml": `<m xmlns="${IMSCP}" xmlns:x="urn:x" a="first" x:a="second"/>` }, [
  ...nodes,
  util("getAttributeValue", `(${NODE}${S})${S}`, [r("m"), "a"]),
]);
const BOTH = `(${NODE}${S}${S})Z`;
add("DOMTreeUtility.isAppropriateElement", { "m.xml": `<cp:m xmlns:cp="${IMSCP}" a="1" cp:b="2"><e c="3"/></cp:m>` }, [
  ...nodes,
  util("getNode", `(${NODE}${S})${NODE}`, [r("m"), "e"], "e"),
  util("getAttribute", `(${NODE}${S})Lorg/w3c/dom/Attr;`, [r("m"), "a"], "a"),
  util("getAttribute", `(${NODE}${S})Lorg/w3c/dom/Attr;`, [r("m"), "b"], "b"),
  util("getAttribute", `(${NODE}${S})Lorg/w3c/dom/Attr;`, [r("e"), "c"], "c"),
  ...([["m", "m", IMSCP], ["m", "M", IMSCP], ["m", "m", ADLCP], ["m", null, IMSCP], ["m", "m", null], ["e", "e", IMSCP], ["e", "f", IMSCP], ["a", "a", IMSCP], ["a", "a", ADLCP], ["a", "b", IMSCP], ["b", "b", IMSCP], ["b", "b", ADLCP], ["b", "a", IMSCP], ["c", "c", IMSCP], ["c", "d", IMSCP], ["d", "m", IMSCP]] as [string, string | null, string | null][]).map(([n, l, u]) => util("isAppropriateElement", BOTH, [r(n), l, u])),
  util("isAppropriateElement", BOTH, [null, "m", IMSCP]),
]);
const PAIR = `(${NODE}${NODE})Z`;
const ALL: [string, string][] = [...PROFILE, ["y", XML + "/"], ["x", "urn:x"]];
add("DOMTreeUtility.isSCORMAppProfileNode", { "m.xml": `<m ${ALL.map(([p, u]) => `xmlns:${p}="${u}"`).join(" ")} xml:lang="en">${ALL.map(([p]) => `<${p}:${p}/>`).join("")}<none/></m>` }, [
  ...nodes,
  ...[...ALL.map(([p]) => p), "none"].map((p) => util("getNode", `(${NODE}${S})${NODE}`, [r("m"), p], "e_" + p)),
  util("getAttribute", `(${NODE}${S})Lorg/w3c/dom/Attr;`, [r("m"), "lang"], "lang"),
  util("getAttribute", `(${NODE}${S})Lorg/w3c/dom/Attr;`, [r("m"), "cp"], "xmlns"),
  ...[...ALL.map(([p]) => "e_" + p), "lang", "xmlns"].flatMap((n) => [util("isSCORMAppProfileNode", PAIR, [r(n), r("m")]), util("isSCORMAppProfileNode", PAIR, [r("e_none"), r(n)])]),
  util("isSCORMAppProfileNode", PAIR, [r("e_none"), r("m")]),
  util("isSCORMAppProfileNode", PAIR, [null, r("m")]),
  util("isSCORMAppProfileNode", PAIR, [r("e_cp"), null]),
]);

// Java reads its clock when an https: URL is opened, before it looks at the host (call-oracle.js header, "clock").
for (const s of scenarios) if (JSON.stringify(s.steps).includes("https:")) s.clock = "1000000000000";
// The parser looks its configuration up with the applet's loader, as in the suite.
for (const s of scenarios) s.steps.unshift({ contextLoader: "scenario" });

console.log(JSON.stringify(scenarios, null, 1));
