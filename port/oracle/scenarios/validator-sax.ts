/**
 * Call scenarios for cp-xml.md section 6 step 4, first part: how the Content Package validator opens and parses a
 * manifest with SAX. FileHandler, ValidatorSaxParser (through its two subclasses here), WellformednessSaxParser,
 * UniqueIDSaxParser and WellformednessChecker, for oracle/call-oracle.js (the default jar list, which holds
 * adlvalidator.jar).
 *
 *   node --experimental-strip-types oracle/scenarios/validator-sax.ts > oracle/scenarios/validator-sax.json
 *   npm run oracle -- call oracle/scenarios/validator-sax.json oracle/golden/validator-sax.json
 *
 * - FileHandler: files with each byte order mark and none, cut off inside a mark, of no, one and two bytes; names that
 *   are no file; http: and https: names that fail before the network; a file another program holds.
 * - The parsers: every message, its type and line, for each kind of error; the flag that is never set back; a parse
 *   with no source; the callbacks called directly, with null too.
 * - UniqueIDSaxParser: each element and namespace it looks at and their neighbors, repeats, names of files.
 * - WellformednessChecker: passed, failed, warned, run twice, made before its file is named.
 */
import type { Scenario, Step } from "./messages.ts";

const V = "org.adl.validator.";
const FH = V + "util.processor.FileHandler";
const WP = V + "packagechecker.parsers.WellformednessSaxParser";
const UP = V + "packagechecker.parsers.UniqueIDSaxParser";
const WC = V + "packagechecker.checks.WellformednessChecker";
const CSD = V + "util.CheckerStateData";
const SPE = "org.xml.sax.SAXParseException";
const S = "Ljava/lang/String;";
const SRC = "Lorg/xml/sax/InputSource;";
const SPED = "Lorg/xml/sax/SAXParseException;";
const LIST = "()Ljava/util/List;";
const START = `(${S}${S}${S}Lorg/xml/sax/Attributes;)V`;

type Ref = { ref: string };
const r = (ref: string): Ref => ({ ref });
const call = (ref: string, method: string, desc: string, args: unknown[] = [], as?: string): Step => (as === undefined ? { call: ref, method, desc, args } : { call: ref, method, desc, args, as });
const make = (cls: string, as: string): Step => ({ new: cls, desc: "()V", args: [], as });
const at = (name: string): string => "${FILES}\\" + name;
const hex = (b: readonly number[]): { hex: string } => ({ hex: b.map((x) => x.toString(16).padStart(2, "0")).join("") });
const ascii = (s: string): number[] => [...s].map((c) => c.charCodeAt(0));
const utf16 = (s: string, little: boolean): number[] => ascii(s).flatMap((c) => (little ? [c, 0] : [0, c]));

const IMSCP = "http://www.imsglobal.org/xsd/imscp_v1p1";
const IMSSS = "http://www.imsglobal.org/xsd/imsss";

const scenarios: Scenario[] = [];
type Seed = NonNullable<Scenario["seed"]>;
const add = (name: string, seed: Seed, steps: Step[]): void => void scenarios.push({ name, files: true, userDir: "${FILES}", osName: "Windows 7", seed, steps });

// ---- The files, used by FileHandler and by the parsers.
const LINES = `<?xml version="1.0"?>\r\n<manifest xmlns="${IMSCP}"\r\n a="1">\n<title>two\rwords\nand more</title>\r\n\r\n</manifest>`;
const BROKEN = "<a>\n\n  <b>\n</a>";
const FILES: Seed = {
  "plain.xml": LINES,
  "utf8.xml": hex([0xef, 0xbb, 0xbf, ...ascii(LINES)]),
  "be.xml": hex([0xfe, 0xff, ...utf16(LINES, false)]),
  "le.xml": hex([0xff, 0xfe, ...utf16(LINES, true)]),
  "empty.xml": hex([]),
  "one.xml": hex([0x3c]),
  "two.xml": hex([0x3c, 0x61]),
  "three.xml": hex([0x3c, 0x61, 0x3e]),
  "four.xml": "<a/>",
  "mark8.xml": hex([0xef, 0xbb, 0xbf]),
  "part8.xml": hex([0xef, 0xbb]),
  "mark8and1.xml": hex([0xef, 0xbb, 0xbf, 0x3c]),
  "near8.xml": hex([0xef, 0xbb, 0x3c, 0x61]),
  "near8b.xml": hex([0xef, 0x3c, 0xbf, 0x61]),
  "mark16be.xml": hex([0xfe, 0xff]),
  "mark16le.xml": hex([0xff, 0xfe]),
  "near16be.xml": hex([0xfe, 0x3c, 0x61, 0x2f]),
  "near16le.xml": hex([0xff, 0x3c, 0x61, 0x2f]),
  "odd16.xml": hex([0xff, 0xfe, 0x3c]),
  "bytes.xml": hex([...ascii("<a>"), 0xe9, 0x93, ...ascii("</a>")]),
  "broken.xml": BROKEN,
  "broken8.xml": hex([0xef, 0xbb, 0xbf, ...ascii(BROKEN)]),
  "joined8.xml": hex([0xef, 0xbb, 0xbf, ...ascii('<a\nb="1"/>')]),
  "folder/": null,
};
const NAMES = Object.keys(FILES).filter((n) => !n.endsWith("/"));

/** What a reader gives in three reads of up to 250 characters, more than the longest file here, into an XMLStringBuffer's char[], read back whole. */
const read = (reader: string): Step[] => [
  { new: "org.apache.xerces.util.XMLStringBuffer", desc: "(I)V", args: [250], as: "b" },
  { get: "b", field: "ch", as: "c" },
  ...[0, 1, 2].flatMap((): Step[] => [call(reader, "read", "([CII)I", [r("c"), 0, 250]), { get: "b", field: "ch", canon: "chars" }]),
];
/** A source as far as it can be seen: its ids, its encoding, and the text its reader gives. */
const source = (name: string | null, n: string): Step[] => [
  call("h", "setupFileSource", `(${S})${SRC}`, [name], n),
  call(n, "getEncoding", `()${S}`),
  call(n, "getSystemId", `()${S}`),
  call(n, "getPublicId", `()${S}`),
  call(n, "getCharacterStream", "()Ljava/io/Reader;", [], n + "r"),
  call(n, "getByteStream", "()Ljava/io/InputStream;"),
  ...read(n + "r"),
  call("h", "getErrorMessages", LIST),
];
for (const f of NAMES) add(`FileHandler: ${f}`, FILES, [make(FH, "h"), call("h", "getErrorMessages", LIST), ...source(at(f), "s")]);
add("FileHandler: names that are no file", FILES, [
  make(FH, "h"),
  ...[null, "", at("none.xml"), at("folder"), "http:", "http:/", "https:", "https:x", "ftp://h/m.xml", "HTTP:abcdef", "httpx:abcdef", " http:abcdef", "a\u0000b"].map((n) => call("h", "setupFileSource", `(${S})${SRC}`, [n])),
  call("h", "getErrorMessages", LIST),
  // A relative name starts from the working folder.
  ...source("four.xml", "s"),
]);
add("FileHandler: http: and https: names, with no host or a bad port", {}, [
  make(FH, "h"),
  ...["http:abcdef", "https:abcdef", "http:ab", "https:a", "http://h:x/m.xml", "https://h:x/m.xml"].flatMap((n) => [call("h", "setupFileSource", `(${S})${SRC}`, [n]), call("h", "getErrorMessages", LIST)]),
]);
add("FileHandler: a file another program holds", FILES, [make(FH, "h"), { ...call("h", "setupFileSource", `(${S})${SRC}`, [at("four.xml")]), locked: at("four.xml") }, call("h", "getErrorMessages", LIST), ...source(at("four.xml"), "s")]);

// ---- The constants, which nothing here reads: the checkers of 15b use some, and the rest are for no one.
const VP = V + "packagechecker.parsers.ValidatorSaxParser";
add("the constants of FileHandler and ValidatorSaxParser", {}, [
  ...["ONE", "TWO", "THREE", "FOUR", "FIVE", "SIX", "EF", "BB", "FE", "FF", "BF"].map((field): Step => ({ get: FH, field })),
  ...["BASE_ONE", "BASE_TWO", "BASE_THREE", "BASE_SIZE", "MANIFEST", "RESOURCES", "RESOURCE", "LOCATION", "FILE", "HREF", "IMSCP", "ADLCP", "ADLSEQ", "IMSSS", "ADLNAV", "XML", "XSI"].map((field): Step => ({ get: VP, field })),
]);

// ---- The parse.
const parse = (name: string | null): Step[] => [call("p", "performParse", `(${S})Z`, [name]), call("p", "getParseMessages", LIST), { get: "p", field: "mFileName" }, { get: "p", field: "mParseSuccess" }];
add("a new WellformednessSaxParser", {}, [make(WP, "p"), call("p", "getParseMessages", LIST), ...["mXMLFile", "mFileName", "mParseSuccess", "mParserFactory", "mParser"].map((field): Step => ({ get: "p", field }))]);
for (const f of NAMES) add(`performParse: ${f}`, FILES, [make(WP, "p"), ...parse(at(f)), ...parse(at("four.xml"))]);
const ERRORS: [string, string][] = [
  ["a warning: an element declared twice", '<!DOCTYPE a [<!ELEMENT a ANY><!ATTLIST a b CDATA "1"><!ATTLIST a b CDATA "2">]><a/>'],
  ["an error: a prefix with no namespace", "<a>\n <x:b/>\n <y:c/></a>"],
  ["a fatal error: an undeclared entity", "<a>&none;</a>"],
  ["a fatal error after an error", "<a><x:b/>\n&none;</a>"],
  ["no file for a document type", '<!DOCTYPE a SYSTEM "none.dtd"><a/>'],
  ["an encoding it does not know", '<?xml version="1.0" encoding="nope"?><a/>'],
  ["nothing but space", "   \n "],
];
for (const [name, text] of ERRORS) add(`performParse: ${name}`, { "m.xml": text, "good.xml": "<a/>" }, [make(WP, "p"), ...parse(at("m.xml")), ...parse(at("good.xml"))]);
// Xerces reports every error of its own to the handler before it throws, which sets the flag; a handler's exception does not.
add("performParse: a SAXException with no error reported", { "m.xml": "<a><!--c--></a>", "good.xml": "<a/>" }, [
  make(WP, "p"),
  { get: "p", field: "mParser", as: "x" },
  { new: "org.xml.sax.SAXException", desc: `(${S})V`, args: ["from a handler"], as: "t" },
  { double: "saxHandler", kind: "lexical", throws: { comment: r("t") }, as: "l" } as unknown as Step,
  call("x", "setProperty", `(${S}Ljava/lang/Object;)V`, ["http://xml.org/sax/properties/lexical-handler", r("l")]),
  ...parse(at("m.xml")),
  ...parse(at("good.xml")),
]);
add("performParse: names", { "a b/m.xml": "<a/>", "c%20d/m.xml": "<a/>", "c d/m.xml": "<a>" }, [
  make(WP, "p"),
  ...["a b/m.xml", at("a b\\m.xml"), "a b//m.xml", "c%20d/m.xml"].flatMap(parse),
  ...[null, "", "a%", "%zz", "none.xml", "http:abcdef", "http://h:x/m.xml"].flatMap((n) => [make(WP, "p"), ...parse(n)]),
]);
add("the callbacks, called directly", {}, [
  make(WP, "p"),
  { new: SPE, desc: `(${S}${S}${S}II)V`, args: ["text", "pub", "sys", 7, 9], as: "e" },
  { new: SPE, desc: `(${S}${S}${S}II)V`, args: [null, null, null, -1, -1], as: "n" },
  ...["warning", "error", "fatalError"].flatMap((m) => [make(WP, "p"), ...[r("e"), r("n"), null].flatMap((x) => [call("p", m, `(${SPED})V`, [x]), call("p", "getParseMessages", LIST), { get: "p", field: "mParseSuccess" } as Step])]),
]);

// ---- UniqueIDSaxParser.
const ids: Step[] = [call("p", "getIdentiferList", LIST), call("p", "getIDList", LIST), { get: "p", field: "mIdentiferList" }, { get: "p", field: "mIDList" }];
const el = (n: string, id: string, attribute = "identifier"): string => `<${n} ${attribute}="${id}"/>`;
const NS = `xmlns="${IMSCP}" xmlns:ss="${IMSSS}" xmlns:o="urn:other" xmlns:x="urn:x"`;
const MANIFEST = [
  `<manifest ${NS} identifier="M">`,
  ...["manifest", "organization", "item", "resource", "organizations", "resources", "file"].flatMap((n) => [el(n, n), el(n, "M"), el(n, n), el(n, n), `<${n}/>`, el("o:" + n, "M"), el("o:" + n, "o" + n), el(n, "x" + n, "x:identifier"), el(n, "ID" + n, "ID")]),
  ...[el("ss:sequencing", "S1", "ID"), el("ss:sequencing", "S2", "ID"), el("ss:sequencing", "S1", "ID"), el("ss:sequencing", "S1", "ID"), el("ss:sequencing", "M", "ID"), el("ss:sequencing", "S1"), "<ss:sequencing/>", el("sequencing", "S1", "ID"), el("o:sequencing", "S2", "ID"), el("ss:rules", "S2", "ID"), el("ss:item", "M"), el("ss:manifest", "M"), el("ss:organization", "M"), el("ss:resource", "M"), el("ss:sequencing", "S2", "x:ID")],
  "</manifest>",
].join("\n");
add("UniqueIDSaxParser: a manifest", { "imsmanifest.xml": MANIFEST, "ximsmanifest.xmlx": MANIFEST, "IMSMANIFEST.XM": MANIFEST, "other.xml": MANIFEST, "broken/imsmanifest.xml": MANIFEST.replace("</manifest>", "") }, [
  make(UP, "p"),
  ...ids,
  ...["other.xml", "IMSMANIFEST.XM", "imsmanifest.xml", "imsmanifest.xml", "ximsmanifest.xmlx"].flatMap((n) => [...parse(at(n)), ...ids]),
  make(UP, "p"),
  ...parse(at("broken\\imsmanifest.xml")),
  ...ids,
]);
const attrs: Step = { attributes: [["identifier", "A"], ["ID", "B"]], as: "a" } as unknown as Step;
add("UniqueIDSaxParser: startElement, called directly", { "imsmanifest.xml": "<a/>" }, [
  make(UP, "p"),
  attrs,
  call("p", "startElement", START, [IMSCP, "item", "item", r("a")]),
  ...parse(at("imsmanifest.xml")),
  ...([[null, "item"], [IMSCP, null], [null, "none"], [null, "sequencing"], ["", "item"], ...["manifest", "organization", "resource"].map((n) => [null, n])] as [string | null, string | null][]).map(([u, l]) => call("p", "startElement", START, [u, l, null, r("a")])),
  call("p", "startElement", START, [IMSCP, "item", null, null]),
  call("p", "startElement", START, [IMSSS, "sequencing", null, null]),
  call("p", "startElement", START, [IMSCP, "other", null, null]),
  ...ids,
]);

// ---- WellformednessChecker.
const state = (m: string, desc: string, args: unknown[], as?: string): Step => call("c", m, desc, args, as);
const clear: Step[] = [
  { static: CSD, method: "getInstance", desc: `()L${CSD.replaceAll(".", "/")};`, args: [], as: "c" },
  state("clearCollection", "()V", []),
  { static: CSD, method: "getInstance", desc: `()L${CSD.replaceAll(".", "/")};`, args: [], as: "c" },
];
const set = (k: string, v: string): Step => state("setObject", `(${S}Ljava/lang/Object;)Z`, [k, v]);
const result: Step[] = [
  call("k", "check", `()L${V.replaceAll(".", "/")}util/Result;`, [], "r"),
  call("r", "getPackageCheckerName", `()${S}`),
  call("r", "isPackageCheckerPassed", "()Z"),
  call("r", "isTestStopped", "()Z"),
  call("r", "isCheckerSkipped", "()Z"),
  call("r", "getPackageCheckerMessages", LIST),
  call("r", "getOverallStatusMessage", LIST),
];
const checked = (name: string, text: string | { hex: string } | undefined, after: Step[] = []): void =>
  add(`WellformednessChecker: ${name}`, text === undefined ? {} : { "imsmanifest.xml": text }, [...clear, set("rootDirectory", "${FILES}\\"), set("xmlFileName", "imsmanifest.xml"), make(WC, "k"), ...result, ...after]);
checked("a manifest", LINES, [call("r", "setCheckerSkipped", "(Z)V", [true]), ...result]);
checked("broken, twice", BROKEN, result);
for (const [name, text] of ERRORS) checked(name, text);
checked("broken, then mended", BROKEN, [{ outputStreamWriter: at("imsmanifest.xml"), as: "w" }, { writeTo: "w", value: "<a/>" }, { closeWriter: "w" }, ...result]);
checked("no file", undefined);
checked("a file of one byte: an exception out of check", hex([0x3c]), [{ get: "k", field: "mResult", as: "r" } as unknown as Step, ...result.slice(1)]);
add("WellformednessChecker: names not set", {}, [...clear, make(WC, "k"), set("rootDirectory", "${FILES}\\"), make(WC, "k"), ...clear, set("xmlFileName", "imsmanifest.xml"), make(WC, "k")]);

// Java reads its clock when an https: URL is opened, before it looks at the host (call-oracle.js header, "clock").
for (const s of scenarios) if (JSON.stringify(s.steps).includes("https:")) s.clock = "1000000000000";
// The parser looks its configuration up with the applet's loader, as in the suite.
for (const s of scenarios) s.steps.unshift({ contextLoader: "scenario" });

console.log(JSON.stringify(scenarios, null, 1));
