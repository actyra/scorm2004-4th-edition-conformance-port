/**
 * Call scenarios for XMLEntityManager$EntityScanner (step 2 part (c) of docs/design/cp-xml.md): every member,
 * driven through the manager that owns it. For oracle/call-oracle.js:
 *
 *   node --experimental-strip-types oracle/scenarios/xerces-entity-scanner.ts > oracle/scenarios/xerces-entity-scanner.json
 *   npm run oracle -- call oracle/scenarios/xerces-entity-scanner.json oracle/golden/xerces-entity-scanner.json
 *
 * The scanner reads the manager's current entity, so each scenario starts a document entity (external, a buffer
 * of the manager's input-buffer-size) from a StringReader, and where it says so an internal entity over it (not
 * external, a buffer of 1024). A load reads 64 chars unless the entity may read chunks (a "set" step makes it
 * so), when it reads what the buffer has room for: that is how a small buffer reaches the doubling arms without
 * the original's read(ch, off, 64) running past it. After each scan the scenario reads the entity's position,
 * count, line and column, and the XMLString's text, offset and length, before a later load can overwrite the
 * buffer the XMLString points into. Where the branches part:
 * - peekChar, scanChar, skipChar: '\n', '\r\n' and a lone '\r' in an external entity and an internal one, at a
 *   load edge and not;
 * - scanName, scanNmtoken, scanQName: names that end at a load edge, at the end of the entity (one char), across
 *   loads, as long as the buffer (doubling), with no colon, one, two, and none at all;
 * - scanContent, scanLiteral, scanData: runs of line ends, ones that reach a load edge or the end, starting one
 *   char before the edge, the delimiter whole, split by an edge, partly matched, an invalid char, the quote in a
 *   literal entity and not, '%';
 * - skipSpaces and skipString across edges and at the end of an entity;
 * - load: chunks, a read of 0, the end of an entity going back to the one below, and the end of the document
 *   (EOFException);
 * - setEncoding: no stream, the same encoding, from UTF-16 to each family, and to others;
 * - the locator getters with nothing current, a current entity with and without ids, and stacks whose external
 *   entity is at index 0 (never asked: the loop stops at 1) or above it; and the scanner as the error
 *   reporter's locator.
 */
import type { Scenario, Step } from "./messages.ts";

const EM = "org.apache.xerces.impl.XMLEntityManager";
const ER = "org.apache.xerces.impl.XMLErrorReporter";
const XIS = "org.apache.xerces.xni.parser.XMLInputSource";
const ST = "org.apache.xerces.util.SymbolTable";
const XS = "org.apache.xerces.xni.XMLString";
const QN = "org.apache.xerces.xni.QName";
const S = "Ljava/lang/String;";
const O = "Ljava/lang/Object;";
const IN = "Ljava/io/InputStream;";
const RD = "Ljava/io/Reader;";
const XISD = "Lorg/apache/xerces/xni/parser/XMLInputSource;";
const XSD = "Lorg/apache/xerces/xni/XMLString;";
const QND = "Lorg/apache/xerces/xni/QName;";
const P = "http://apache.org/xml/properties/";
const SYMBOL_TABLE = P + "internal/symbol-table";
const ERROR_REPORTER = P + "internal/error-reporter";
const BUFFER_SIZE = P + "input-buffer-size";
const HANDLER = P + "internal/error-handler";
const CONTINUE = "http://apache.org/xml/features/continue-after-fatal-error";
const SET_PROPERTY = `(${S}${O})V`;
const START_SZ = `(${S}Z)V`;
const START_SOZZ = `(${S}${XISD}ZZ)V`;
const WORK = "C:\\work\\dir";

const i = (text: string): { intern: string } => ({ intern: text });
const call = (on: string, method: string, desc: string, args: unknown[] = [], as?: string): Step => (as === undefined ? { call: on, method, desc, args } : { call: on, method, desc, args, as });
const get = (on: string, field: string, as?: string): Step => (as === undefined ? { get: on, field } : { get: on, field, as });
const set = (on: string, field: string, value: unknown): Step => ({ set: on, field, value });
const hex = (bytes: readonly number[]): string => bytes.map((b) => (b & 0xff).toString(16).padStart(2, "0")).join("");
const ascii = (s: string): number[] => [...s].map((c) => c.charCodeAt(0));

/** The current entity's name, position, count, line and column. */
const state = (): Step[] => [get("m", "fCurrentEntity", "cur"), get("cur", "name"), get("cur", "position"), get("cur", "count"), get("cur", "lineNumber"), get("cur", "columnNumber")];
/** The XMLString's text, offset and length. */
const text = (): Step[] => [call("xs", "toString", `()${S}`), get("xs", "offset"), get("xs", "length")];
/** The QName's parts. */
const qname = (): Step[] => [get("q", "prefix"), get("q", "localpart"), get("q", "rawname"), get("q", "uri")];

// The scanner's methods, each followed by the entity's state (and the XMLString's or QName's).
const peek = (): Step[] => [call("sc", "peekChar", "()I"), ...state()];
const scanChar = (): Step[] => [call("sc", "scanChar", "()I"), ...state()];
const skipChar = (c: number): Step[] => [call("sc", "skipChar", "(I)Z", [c]), ...state()];
const name = (): Step[] => [call("sc", "scanName", `()${S}`), ...state()];
const nmtoken = (): Step[] => [call("sc", "scanNmtoken", `()${S}`), ...state()];
const qName = (): Step[] => [call("sc", "scanQName", `(${QND})Z`, [{ ref: "q" }]), ...qname(), ...state()];
const content = (): Step[] => [call("sc", "scanContent", `(${XSD})I`, [{ ref: "xs" }]), ...text(), ...state()];
const literal = (quote: number): Step[] => [call("sc", "scanLiteral", `(I${XSD})I`, [quote, { ref: "xs" }]), ...text(), ...state()];
const data = (delim: string | null): Step[] => [call("sc", "scanData", `(${S}${XSD})Z`, [delim, { ref: "xs" }]), ...text(), ...state()];
const spaces = (): Step[] => [call("sc", "skipSpaces", "()Z"), ...state()];
const skipString = (s: string | null): Step[] => [call("sc", "skipString", `(${S})Z`, [s]), ...state()];
const load = (n: number, end: boolean): Step[] => [call("sc", "load", "(IZ)Z", [n, end]), ...state()];
const locator = (): Step[] => [
  call("sc", "getPublicId", `()${S}`),
  call("sc", "getLiteralSystemId", `()${S}`),
  call("sc", "getBaseSystemId", `()${S}`),
  call("sc", "getExpandedSystemId", `()${S}`),
  call("sc", "getLineNumber", "()I"),
  call("sc", "getColumnNumber", "()I"),
  call("sc", "isExternal", "()Z"),
];

/**
 * A manager "m" with a symbol table and an error reporter "er" (to the error handler double), its scanner "sc",
 * an XMLString "xs" and a QName "q", and a document entity read from text (ids -//D, doc.xml, http://h/a/).
 * buffer: the input-buffer-size; chunks: the document may read chunks.
 */
const scanner = (doc: string, opts: { buffer?: number; chunks?: boolean; ids?: (string | null)[] } = {}): Step[] => [
  { new: ER, desc: "()V", args: [], as: "er" },
  { double: "xmlErrorHandler", as: "h" },
  call("er", "setProperty", SET_PROPERTY, [HANDLER, { ref: "h" }]),
  call("er", "setFeature", `(${S}Z)V`, [CONTINUE, true]),
  { new: EM, desc: "()V", args: [], as: "m" },
  call("m", "setProperty", SET_PROPERTY, [ERROR_REPORTER, { ref: "er" }]),
  { new: ST, desc: "()V", args: [], as: "st" },
  call("m", "setProperty", SET_PROPERTY, [SYMBOL_TABLE, { ref: "st" }]),
  ...(opts.buffer === undefined ? [] : [call("m", "setProperty", SET_PROPERTY, [BUFFER_SIZE, opts.buffer])]),
  { new: "java.io.StringReader", desc: `(${S})V`, args: [doc], as: "docText" },
  { new: XIS, desc: `(${S}${S}${S}${RD}${S})V`, args: [...(opts.ids ?? ["-//D", "doc.xml", "http://h/a/"]), { ref: "docText" }, null], as: "doc" },
  call("m", "startDocumentEntity", `(${XISD})V`, [{ ref: "doc" }]),
  call("m", "getEntityScanner", "()Lorg/apache/xerces/impl/XMLEntityScanner;", [], "sc"),
  { new: XS, desc: "()V", args: [], as: "xs" },
  { new: QN, desc: "()V", args: [], as: "q" },
  ...(opts.chunks === true ? [get("m", "fCurrentEntity", "cur"), set("cur", "mayReadChunks", true)] : []),
];
/** An internal entity over the current one, declared and started (literal or not). */
const internal = (nm: string, value: string, lit = false): Step[] => [
  call("m", "addInternalEntity", `(${S}${S})V`, [i(nm), value]),
  call("m", "startEntity", START_SZ, [i(nm), lit]),
];

const scenarios: Scenario[] = [];

scenarios.push({
  name: "peekChar, scanChar and skipChar: line ends in an external entity and an internal one",
  userDir: WORK,
  err: true,
  steps: [
    ...scanner("a\r\nb\rc\nd\r"),
    ...peek(),
    ...scanChar(),
    ...peek(),
    ...scanChar(),
    ...scanChar(),
    ...peek(),
    ...scanChar(),
    ...skipChar(99),
    ...skipChar(10),
    ...skipChar(100),
    ...peek(),
    ...skipChar(10),
    // An internal entity: '\r' is a char like any other.
    ...internal("e", "\r\n\rx\n"),
    ...peek(),
    ...skipChar(10),
    ...scanChar(),
    ...scanChar(),
    ...skipChar(13),
    ...skipChar(120),
    ...scanChar(),
    // Its end: back to the document, which is at its end too, so the document's end: EOFException.
    call("sc", "peekChar", "()I"),
    get("m", "fCurrentEntity"),
  ],
});

/** n chars of filler that are content and not names: spaces would be skipped, names scanned. */
const fill = (n: number): string => "-".repeat(n);

scenarios.push({
  name: "scanChar and skipChar at a load edge (64 chars a load)",
  userDir: WORK,
  err: true,
  steps: [
    ...scanner(fill(63) + "\n" + "x" + fill(62) + "\r\n" + "y" + fill(62) + "\r" + "z"),
    ...skipString(fill(63)),
    // '\n' as the last char of a load: it is kept in ch[0] and one more char loaded after it.
    ...scanChar(),
    ...scanChar(),
    ...skipString(fill(62)),
    // '\r' as the last char of a load, then its '\n'.
    ...scanChar(),
    ...scanChar(),
    ...skipString(fill(62)),
    // skipChar('\n') at a '\r' that ends a load.
    ...skipChar(10),
    ...scanChar(),
  ],
});

scenarios.push({
  name: "names: scanName, scanNmtoken and scanQName",
  userDir: WORK,
  err: true,
  steps: [
    ...scanner("abc def:ghi a:b:c 12ab :x? .5 x"),
    ...name(),
    ...spaces(),
    ...qName(),
    ...spaces(),
    ...qName(),
    ...skipChar(58),
    ...name(),
    ...spaces(),
    ...name(),
    ...nmtoken(),
    ...spaces(),
    ...qName(),
    ...skipChar(63),
    ...qName(),
    ...name(),
    ...nmtoken(),
    ...skipChar(46),
    ...nmtoken(),
    ...spaces(),
    // The last char of the entity: one char, then the load that finds the end.
    ...name(),
  ],
});

scenarios.push({
  name: "names at the end of the entity and across loads",
  userDir: WORK,
  err: true,
  steps: [
    ...scanner("q"),
    ...qName(),
    ...scanner("n"),
    ...nmtoken(),
    ...scanner(fill(63) + "abcdefgh " + fill(55) + "pq:rstuvw " + fill(53) + "k" + "1234567 "),
    ...skipString(fill(63)),
    ...name(),
    ...spaces(),
    ...skipString(fill(55)),
    ...qName(),
    ...spaces(),
    ...skipString(fill(53)),
    ...nmtoken(),
    ...scanner(fill(62) + "a:" + "bc "),
    ...skipString(fill(62)),
    ...qName(),
    ...scanner(fill(63) + "z"),
    ...skipString(fill(63)),
    ...name(),
    ...scanner(fill(63) + "z"),
    ...skipString(fill(63)),
    ...qName(),
  ],
});

scenarios.push({
  name: "a name as long as the buffer doubles it",
  userDir: WORK,
  err: true,
  steps: [
    // A buffer of 8 read in chunks: the first load fills it; a name that fills it doubles it.
    ...scanner("abcdefghij k", { buffer: 8, chunks: true }),
    get("m", "fBufferSize"),
    ...name(),
    get("m", "fBufferSize"),
    { get: "cur", field: "ch", canon: "chars" },
    ...scanner("abc:efghij k", { buffer: 8, chunks: true }),
    ...qName(),
    get("m", "fBufferSize"),
    ...scanner("12345678901 k", { buffer: 8, chunks: true }),
    ...nmtoken(),
    get("m", "fBufferSize"),
    // The default buffer, 64 chars a load: a name of 2100 chars.
    ...scanner("n" + "a".repeat(2099) + " k"),
    ...name(),
    get("m", "fBufferSize"),
    get("cur", "ch", "chArr"),
  ],
});

scenarios.push({
  name: "scanContent: line ends, load edges, the end, and what it stops at",
  userDir: WORK,
  err: true,
  steps: [
    ...scanner("abc<d\n\nef&g\r\nh\ri]j"),
    ...content(),
    ...skipChar(60),
    ...content(),
    ...skipChar(38),
    ...content(),
    ...skipChar(93),
    ...content(),
    // An internal entity: '\r' does not start a run of line ends, and is not returned as '\n'.
    ...internal("e", "\r\nab\rc<"),
    ...content(),
    ...skipChar(60),
    // Starting one char before a load edge.
    ...scanner(fill(62) + "ab<"),
    ...skipString(fill(62)),
    ...content(),
    // A run of line ends that reaches a load edge, and one that reaches the end.
    ...scanner(fill(60) + "\n\n\n\n\nab<"),
    ...skipString(fill(60)),
    ...content(),
    ...scanner(fill(60) + "\r\r\r\r\rab<"),
    ...skipString(fill(60)),
    ...content(),
    ...scanner("x\n\n"),
    ...skipChar(120),
    ...content(),
    ...scanner("x\r\n\r\n"),
    ...skipChar(120),
    ...content(),
    ...scanner("x\n\nab"),
    ...skipChar(120),
    ...content(),
    ...scanner("x\r"),
    ...skipChar(120),
    ...content(),
  ],
});

scenarios.push({
  name: "scanLiteral: quotes, '%', line ends and load edges",
  userDir: WORK,
  err: true,
  steps: [
    ...scanner("ab'c\"d%e\n\r\nf<g"),
    ...literal(39),
    ...skipChar(39),
    ...literal(34),
    ...skipChar(34),
    ...literal(39),
    ...skipChar(37),
    ...literal(39),
    // A literal entity: its quote does not stop the scan, and one next is returned as -1.
    ...internal("lit", "x'y\"z", true),
    ...literal(39),
    ...internal("lit2", "x'", true),
    ...literal(39),
    ...internal("plain", "u'v", false),
    ...literal(39),
    ...scanner(fill(62) + "ab'"),
    ...skipString(fill(62)),
    ...literal(39),
    ...scanner(fill(60) + "\n\n\n\n\nab'"),
    ...skipString(fill(60)),
    ...literal(39),
    ...scanner(fill(60) + "\r\r\r\r\rab'"),
    ...skipString(fill(60)),
    ...literal(39),
    ...scanner("x\r\n\r\n"),
    ...skipChar(120),
    ...literal(39),
    ...scanner("x\n\nab"),
    ...skipChar(120),
    ...literal(39),
    ...scanner("x\r\r"),
    ...skipChar(120),
    ...literal(39),
  ],
});

scenarios.push({
  name: "scanData: the delimiter whole, partly, split by a load edge, and what else stops it",
  userDir: WORK,
  err: true,
  steps: [
    ...scanner("ab]]>cd]]x]]>e\nf\rg\u0001h]"),
    ...data("]]>"),
    ...data("]]>"),
    ...data("]]>"),
    ...skipChar(10),
    ...data("]]>"),
    ...skipChar(10),
    ...data("]]>"),
    ...skipChar(1),
    ...data("]]>"),
    // The delimiter's first char at the end of the entity.
    ...data("]]>"),
    ...internal("e", "x\ry?>"),
    ...data("?>"),
    // Near a load edge (within the delimiter's length of it): the rest moved to the start and loaded after it.
    ...scanner(fill(62) + "ab]]>"),
    ...skipString(fill(62)),
    ...data("]]>"),
    // The delimiter split by a load edge.
    ...scanner(fill(58) + "abcd]" + "]>ef"),
    ...skipString(fill(58)),
    ...data("]]>"),
    ...data("]]>"),
    // Runs of line ends, one reaching a load edge, and one reaching the end.
    ...scanner("\n\n\nab]]>"),
    ...data("]]>"),
    ...scanner("\r\n\r\nab]]>"),
    ...data("]]>"),
    ...scanner(fill(59) + "\n\n\n\n\n\nab]]>"),
    ...skipString(fill(59)),
    ...data("]]>"),
    ...scanner(fill(59) + "\r\r\r\r\r\rab]]>"),
    ...skipString(fill(59)),
    ...data("]]>"),
    ...scanner("x\n\n"),
    ...skipChar(120),
    ...data("]]>"),
    ...scanner("x\r\r"),
    ...skipChar(120),
    ...data("]]>"),
    ...scanner("ab"),
    ...data("b"),
    call("sc", "scanData", `(${S}${XSD})Z`, ["", { ref: "xs" }]),
    call("sc", "scanData", `(${S}${XSD})Z`, [null, { ref: "xs" }]),
  ],
});

scenarios.push({
  name: "skipSpaces and skipString: across load edges and at the end of an entity",
  userDir: WORK,
  err: true,
  steps: [
    ...scanner("  \t\r\n \r x abc abd ab"),
    ...spaces(),
    ...spaces(),
    ...skipChar(120),
    ...spaces(),
    ...skipString("abc"),
    ...skipString("abd"),
    ...spaces(),
    ...skipString("abd"),
    ...skipString("x"),
    ...skipString("abc"),
    ...skipString(""),
    call("sc", "skipString", `(${S})Z`, [null]),
    // A line end as the last char of a load, then more spaces; and one as the last char of the entity.
    ...scanner(fill(62) + " \n  x"),
    ...skipString(fill(62)),
    ...spaces(),
    ...scanner(fill(62) + " \r\n x"),
    ...skipString(fill(62)),
    ...spaces(),
    ...scanner(fill(62) + " \r" + "x"),
    ...skipString(fill(62)),
    ...spaces(),
    ...scanner("x"),
    ...internal("e", " \n"),
    ...spaces(),
    ...scanner("x"),
    ...internal("e", "  "),
    ...spaces(),
    // A string that crosses a load edge, matched and not, and one cut off by the end.
    ...scanner(fill(62) + "abcd"),
    ...skipString(fill(62)),
    ...skipString("abcd"),
    ...scanner(fill(62) + "abcd"),
    ...skipString(fill(62)),
    ...skipString("abxd"),
    ...scanner(fill(62) + "ab"),
    ...skipString(fill(62)),
    ...skipString("abc"),
  ],
});

scenarios.push({
  name: "load: chunks, a read of 0, and the ends of entities",
  userDir: WORK,
  err: true,
  steps: [
    ...scanner("abcdef", { buffer: 4, chunks: true }),
    ...load(0, false),
    ...load(2, false),
    ...load(1, false),
    // A stream that gives no bytes once: the reader gives 0 chars, and load changes nothing.
    { double: "inputStream", bytes: hex(ascii("xyz")), reads: [0], as: "zero" },
    { new: XIS, desc: `(${S}${S}${S}${IN}${S})V`, args: [null, "z.xml", null, { ref: "zero" }, "US-ASCII"], as: "zs" },
    call("m", "startEntity", START_SOZZ, [i("z"), { ref: "zs" }, false, false]),
    ...state(),
    ...load(0, false),
    ...load(0, false),
    // An internal entity's end goes back to the document, loading it if it is at its end.
    ...scanner("XY"),
    ...internal("e", "ab"),
    ...scanChar(),
    ...scanChar(),
    ...scanChar(),
    ...scanner("XY"),
    ...scanChar(),
    ...internal("e", ""),
    ...scanChar(),
    // The document's end, with an entity handler to print it.
    { double: "xmlEntityHandler", as: "eh" },
    call("m", "setEntityHandler", "(Lorg/apache/xerces/impl/XMLEntityHandler;)V", [{ ref: "eh" }]),
    call("sc", "scanChar", "()I"),
    get("m", "fCurrentEntity"),
  ],
});

scenarios.push({
  name: "setEncoding: no stream, the same encoding, and from UTF-16 to each family",
  userDir: WORK,
  err: true,
  steps: [
    ...scanner("ab"),
    get("m", "fCurrentEntity", "cur"),
    call("sc", "setEncoding", `(${S})V`, ["UTF-8"]),
    get("cur", "reader"),
    ...[
      ["UTF-16BE", "UTF-16"],
      ["UTF-16BE", "ISO-10646-UCS-4"],
      ["UTF-16LE", "iso-10646-ucs-4"],
      ["UTF-16BE", "ISO-10646-UCS-2"],
      ["UTF-16LE", "ISO-10646-UCS-2"],
      ["UTF-16BE", "UTF-8"],
      ["UTF-16BE", "UTF-16BE"],
      ["UTF-8", "US-ASCII"],
      ["UTF-8", "bogus!"],
    ].flatMap(([enc, to], k): Step[] => [
      { double: "inputStream", bytes: hex([0x31, 0x32, 0x33, 0x34]), as: "in" + k },
      { new: XIS, desc: `(${S}${S}${S}${IN}${S})V`, args: [null, "s.xml", null, { ref: "in" + k }, enc], as: "src" + k },
      call("m", "startEntity", START_SOZZ, [i("s" + k), { ref: "src" + k }, false, false]),
      get("m", "fCurrentEntity", "cur"),
      call("sc", "setEncoding", `(${S})V`, [to]),
      get("cur", "reader"),
      get("cur", "encoding"),
      // What the reader gives: a UCS reader's byte order shows in the char.
      ...scanChar(),
    ]),
    // An entity with a stream and no encoding.
    { double: "inputStream", bytes: hex([0x61]), as: "inN" },
    { new: XIS, desc: `(${S}${S}${S}${IN}${S})V`, args: [null, "n.xml", null, { ref: "inN" }, "UTF-8"], as: "srcN" },
    call("m", "startEntity", START_SOZZ, [i("sN"), { ref: "srcN" }, false, false]),
    get("m", "fCurrentEntity", "cur"),
    set("cur", "encoding", null),
    call("sc", "setEncoding", `(${S})V`, ["US-ASCII"]),
    get("cur", "reader"),
    call("sc", "setEncoding", `(${S})V`, [null]),
    get("cur", "reader"),
    set("cur", "encoding", "UTF-16"),
    call("sc", "setEncoding", `(${S})V`, [null]),
  ],
});

scenarios.push({
  name: "the locator: ids, lines and columns down the stack, and the error reporter's locator",
  userDir: WORK,
  err: true,
  steps: [
    ...scanner("ab\ncd"),
    ...locator(),
    ...skipString("ab"),
    ...skipChar(10),
    ...scanChar(),
    ...locator(),
    // Internal entities over the document: the document is at index 0, so the loop (i > 0) never asks it.
    ...internal("e1", "x"),
    ...locator(),
    ...internal("e2", "y"),
    ...locator(),
    // An external entity above index 0: its line and column are found.
    ...scanner("ab"),
    ...internal("e1", "x"),
    { new: "java.io.StringReader", desc: `(${S})V`, args: ["p\nq"], as: "extText" },
    { new: XIS, desc: `(${S}${S}${S}${RD}${S})V`, args: ["-//X", "ext.xml", "http://h/b/", { ref: "extText" }, null], as: "ext" },
    call("m", "startEntity", START_SOZZ, [i("x"), { ref: "ext" }, false, true]),
    ...skipString("p"),
    ...skipChar(10),
    ...locator(),
    ...internal("e2", "y"),
    ...locator(),
    // Ids from below when the current entity has none, and none anywhere.
    ...scanner("ab", { ids: [null, null, null] }),
    ...locator(),
    ...internal("e1", "x"),
    ...locator(),
    get("m", "fCurrentEntity", "cur"),
    set("cur", "entityLocation", null),
    ...locator(),
    // No current entity.
    { new: EM, desc: "()V", args: [], as: "m2" },
    call("m2", "getEntityScanner", "()Lorg/apache/xerces/impl/XMLEntityScanner;", [], "sc2"),
    call("sc2", "getPublicId", `()${S}`),
    call("sc2", "getLiteralSystemId", `()${S}`),
    call("sc2", "getBaseSystemId", `()${S}`),
    call("sc2", "getExpandedSystemId", `()${S}`),
    call("sc2", "getLineNumber", "()I"),
    call("sc2", "getColumnNumber", "()I"),
    call("sc2", "isExternal", "()Z"),
    // The scanner as the error reporter's locator: a report carries its ids, line and column.
    ...scanner("ab\ncd"),
    call("er", "setDocumentLocator", "(Lorg/apache/xerces/xni/XMLLocator;)V", [{ ref: "sc" }]),
    ...skipString("ab"),
    ...skipChar(10),
    ...scanChar(),
    call("er", "reportError", `(${S}${S}[${O}S)V`, ["http://www.w3.org/TR/1998/REC-xml-19980210", "EncodingDeclInvalid", ["zz"], 1]),
  ],
});

/** An external entity "w" over the current one, read from a stream double in chunks: reads gives each read's bytes. */
const chunked = (bytes: string, reads: number[]): Step[] => [
  { double: "inputStream", bytes: hex(ascii(bytes)), reads, as: "ws" },
  { new: XIS, desc: `(${S}${S}${S}${IN}${S})V`, args: [null, "w.xml", null, { ref: "ws" }, "US-ASCII"], as: "wsrc" },
  call("m", "startEntity", START_SOZZ, [i("w"), { ref: "wsrc" }, false, true]),
  get("m", "fCurrentEntity", "cur"),
  set("cur", "mayReadChunks", true),
];

scenarios.push({
  name: "the ends of entities: names, line ends one char before the end, a literal external entity, and a read of 0",
  userDir: WORK,
  err: true,
  steps: [
    // Names that end the entity exactly at a load edge: the load after them finds the end.
    ...scanner(fill(60) + "abcd"),
    ...skipString(fill(60)),
    ...name(),
    ...scanner(fill(60) + "ab:c"),
    ...skipString(fill(60)),
    ...qName(),
    ...scanner(fill(60) + "1234"),
    ...skipString(fill(60)),
    ...nmtoken(),
    // A line end as the entity's last char, scanned from one char before it.
    ...scanner("x\n"),
    ...skipChar(120),
    ...content(),
    ...scanner("x\r"),
    ...skipChar(120),
    ...literal(39),
    ...scanner("x\n"),
    ...skipChar(120),
    ...literal(39),
    ...scanner("x\r"),
    ...skipChar(120),
    ...data("]]>"),
    ...scanner("x\n"),
    ...skipChar(120),
    ...data("]]>"),
    // Content that stops at a '\r' in an external entity: returned as '\n'.
    ...scanner("ab\rc"),
    ...content(),
    // A literal external entity: its quote stops the scan and is returned as -1.
    ...scanner("d"),
    { new: "java.io.StringReader", desc: `(${S})V`, args: ["ab'c"], as: "xlText" },
    { new: XIS, desc: `(${S}${S}${S}${RD}${S})V`, args: [null, "xl.xml", null, { ref: "xlText" }, null], as: "xl" },
    call("m", "startEntity", START_SOZZ, [i("xl"), { ref: "xl" }, true, true]),
    ...literal(39),
    // A read of 0 from a stream read in chunks: load changes nothing.
    ...scanner("d"),
    ...chunked("xyz", [0]),
    ...load(0, false),
    ...load(0, false),
    // skipChar('\n') at a '\r' with nothing loaded: a read of 0 (a byte still to come: the double gives -1 once its
    // bytes are used up) leaves position at count, over a '\r' an earlier load left in the buffer; the char after
    // it, also left from that load, a '\r' and then a '\n'.
    ...scanner("d"),
    ...chunked("x\r\rzq", [3, 1, 0]),
    ...skipString("x\r\r"),
    ...skipChar(122),
    ...skipChar(10),
    ...scanner("d"),
    ...chunked("x\r\nzq", [3, 1, 0]),
    ...skipString("x\r\n"),
    ...skipChar(122),
    ...skipChar(10),
    // skipChar('\n') at a "\r\n" in an external entity.
    ...scanner("a\r\nb"),
    ...skipChar(97),
    ...skipChar(10),
    ...peek(),
  ],
});

/**
 * An external UTF-16BE entity "u" over the current one, read in chunks from a stream of n chars 'a': the
 * InputStreamReader reads ahead of what the scanner has taken, so a reader made again would start further on.
 */
const utf16 = (n: number): Step[] => [
  { double: "inputStream", bytes: "0061".repeat(n), as: "us" },
  { new: XIS, desc: `(${S}${S}${S}${IN}${S})V`, args: [null, "u.xml", null, { ref: "us" }, "UTF-16BE"], as: "usrc" },
  call("m", "startEntity", START_SOZZ, [i("u"), { ref: "usrc" }, false, true]),
  get("m", "fCurrentEntity", "cur"),
  set("cur", "mayReadChunks", true),
];

scenarios.push({
  name: "what only the buffer, the count or the reader keeps",
  userDir: WORK,
  err: true,
  steps: [
    // scanChar at a line end that ends a load keeps it in ch[0] before the load (a buffer of 128 to read it whole).
    ...scanner(fill(63) + "\n" + fill(70), { buffer: 128 }),
    ...skipString(fill(63)),
    ...scanChar(),
    { get: "cur", field: "ch", canon: "chars" },
    // skipChar('\n') at a '\r' after a read of 0 (position at count): the '\r' is kept in ch[0] before the load.
    ...scanner("d", { buffer: 128 }),
    ...chunked("x\r\rzq", [3, 1, 0]),
    ...skipString("x\r\r"),
    ...skipChar(122),
    ...skipChar(10),
    { get: "cur", field: "ch", canon: "chars" },
    // A string cut off by the end, or not matched after a load: the part matched is moved to the start, and the
    // next scan reads it there.
    ...scanner(fill(62) + "ab"),
    ...skipString(fill(62)),
    ...skipString("abc"),
    ...content(),
    ...scanner(fill(62) + "abcd"),
    ...skipString(fill(62)),
    ...skipString("abxd"),
    ...content(),
    // A '\r' as the last char of an internal entity: not a line end, so no run, and the char is returned.
    ...scanner("x"),
    ...internal("e", "\r"),
    ...content(),
    ...scanner("x"),
    ...internal("e", "\r"),
    ...literal(39),
    ...scanner("x"),
    ...internal("e", "\r"),
    ...data("]]>"),
    ...scanner("x"),
    ...internal("e", " \r x"),
    ...spaces(),
    // An external entity ending in " \r" over a document at "\n\nX": the '\r' at the edge loads with end true,
    // so its "\r\n" test reads the document's next char.
    ...scanner("d\n\nX"),
    ...skipChar(100),
    { new: "java.io.StringReader", desc: `(${S})V`, args: [" \r"], as: "crText" },
    { new: XIS, desc: `(${S}${S}${S}${RD}${S})V`, args: [null, "cr.xml", null, { ref: "crText" }, null], as: "cr" },
    call("m", "startEntity", START_SOZZ, [i("cr"), { ref: "cr" }, false, true]),
    ...spaces(),
    // scanData starting at a '\n' that is the last char of an entity's buffer (reached when the internal entity
    // over it ends), where the next read gives 0: the count is set to the line ends' count first.
    ...scanner("d"),
    ...chunked("x\nyz", [2, 0]),
    ...scanChar(),
    ...internal("e", "q"),
    ...scanChar(),
    ...data("]]>"),
    // The same at a '\r' in an external entity: that arm does not set the count (kept from the original).
    ...scanner("d"),
    ...chunked("x\ryz", [2, 0]),
    ...scanChar(),
    ...internal("e", "q"),
    ...scanChar(),
    ...data("]]>"),
    // setEncoding with the entity's own encoding, and with UTF-16 for UTF-16BE, keeps the reader that has read
    // ahead: the scanner goes on with the stream's chars after the ones it has taken.
    ...scanner("d"),
    ...utf16(2100),
    ...scanChar(),
    call("sc", "setEncoding", `(${S})V`, ["UTF-16BE"]),
    ...content(),
    ...scanChar(),
    ...scanner("d"),
    ...utf16(2100),
    ...scanChar(),
    call("sc", "setEncoding", `(${S})V`, ["UTF-16"]),
    ...content(),
    ...scanChar(),
  ],
});

process.stdout.write(JSON.stringify(scenarios, null, 1) + "\n");
