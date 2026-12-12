/**
 * Call scenarios for cp-xml.md section 6 entry 12a (#127): org.apache.xerces.util.ErrorHandlerWrapper (with its
 * anonymous XMLLocator, ErrorHandlerWrapper$1) and EntityResolverWrapper, and the org.xml.sax types they use as
 * the port shims them (src/java/sax.ts). For oracle/call-oracle.js:
 *
 *   node --experimental-strip-types oracle/scenarios/xerces-sax-wrappers.ts > oracle/scenarios/xerces-sax-wrappers.json
 *   npm run oracle -- call oracle/scenarios/xerces-sax-wrappers.json oracle/golden/xerces-sax-wrappers.json
 *
 * The SAX side is the saxErrorHandler and saxEntityResolver doubles (call-oracle.js header): each prints what it
 * is handed to System.err, so with "err": true each call and its argument are compared, and then returns,
 * answers its InputSource ref, or throws the exception ref it is given. What a wrapper throws back is kept with
 * thrownAs and read: the XMLParseException's ids, position, message and wrapped exception (its literal and base
 * system ids as fields, which ErrorHandlerWrapper$1 gives as null), or the XNIException's.
 *
 * Where the branches part:
 * - SAXException: each constructor, a message or none, a wrapped exception with a message, without one, or
 *   none; getMessage's fallback to the wrapped exception's; toString with and without a wrapped exception.
 * - SAXParseException: the six-argument constructor with ids and position set and unset, a wrapped exception or
 *   none, a message or none.
 * - InputSource: both constructors, every setter and getter.
 * - ErrorHandlerWrapper: each report with a handler that returns, over an XMLParseException with every id, with
 *   null ids, with a wrapped exception and with no message; each report with a handler that throws a
 *   SAXParseException (with ids, position and a wrapped exception, and with none), a SAXException with a
 *   wrapped exception and one without, and an exception that is not a SAXException (passed through); a null
 *   handler, and a null XMLParseException (NullPointerException); the handler replaced.
 * - EntityResolverWrapper: no public id and no expanded system id (null, the resolver not asked); a public id
 *   only, an expanded system id only, both, the literal system id differing from the expanded one; a null
 *   resolver; a resolver answering null, an empty InputSource and a full one (byte stream, character stream,
 *   encoding, both ids); one throwing a SAXException with a wrapped exception, one without (the XNIException
 *   wraps the SAXException itself), a SAXParseException, and an exception that is not a SAXException; a null
 *   identifier (NullPointerException); the resolver replaced.
 */
import type { Scenario, Step } from "./messages.ts";

const EHW = "org.apache.xerces.util.ErrorHandlerWrapper";
const ERW = "org.apache.xerces.util.EntityResolverWrapper";
const XPE = "org.apache.xerces.xni.parser.XMLParseException";
const XNI = "org.apache.xerces.xni.XNIException";
const XRI = "org.apache.xerces.util.XMLResourceIdentifierImpl";
const SE = "org.xml.sax.SAXException";
const SPE = "org.xml.sax.SAXParseException";
const IS = "org.xml.sax.InputSource";
const SR = "java.io.StringReader";

const S = "Ljava/lang/String;";
const EX = "Ljava/lang/Exception;";
const LOC = "Lorg/apache/xerces/xni/XMLLocator;";
const XPED = "Lorg/apache/xerces/xni/parser/XMLParseException;";
const RID = "Lorg/apache/xerces/xni/XMLResourceIdentifier;";

type Ref = { ref: string };
const r = (ref: string): Ref => ({ ref });
const call = (ref: string, method: string, desc: string, args: unknown[] = [], extra: Partial<Step> = {}): Step => ({ call: ref, method, desc, args, ...extra });
const get = (ref: string, field: string): Step => ({ get: ref, field });
const same = (a: string, b: string): Step => ({ same: [a, b] });

const xni = (as: string, message: string | null): Step => ({ new: XNI, desc: `(${S})V`, args: [message], as });
const sax = (as: string, message: string | null | undefined, inner: string | null | undefined): Step => {
  if (message === undefined && inner === undefined) return { new: SE, desc: "()V", args: [], as };
  if (inner === undefined) return { new: SE, desc: `(${S})V`, args: [message], as };
  if (message === undefined) return { new: SE, desc: `(${EX})V`, args: [inner === null ? null : r(inner)], as };
  return { new: SE, desc: `(${S}${EX})V`, args: [message, inner === null ? null : r(inner)], as };
};
const spe = (as: string, message: string | null, publicId: string | null, systemId: string | null, line: number, column: number, inner: string | null): Step => ({
  new: SPE,
  desc: `(${S}${S}${S}II${EX})V`,
  args: [message, publicId, systemId, line, column, inner === null ? null : r(inner)],
  as,
});
/** An exception's state as SAX gives it. */
const saxLook = (e: string): Step[] => [call(e, "getMessage", `()${S}`), call(e, "getException", `()${EX}`), call(e, "toString", `()${S}`)];
const speLook = (e: string): Step[] => [
  ...saxLook(e),
  call(e, "getPublicId", `()${S}`),
  call(e, "getSystemId", `()${S}`),
  call(e, "getLineNumber", "()I"),
  call(e, "getColumnNumber", "()I"),
];
/** An XMLParseException's state: its ids (the literal and base ones as fields), position, message and exception. */
const xpeLook = (e: string): Step[] => [
  call(e, "getPublicId", `()${S}`),
  call(e, "getExpandedSystemId", `()${S}`),
  get(e, "fLiteralSystemId"),
  get(e, "fBaseSystemId"),
  call(e, "getLineNumber", "()I"),
  call(e, "getColumnNumber", "()I"),
  call(e, "getMessage", `()${S}`),
  call(e, "getException", `()${EX}`),
  call(e, "toString", `()${S}`),
];

const scenarios: Scenario[] = [];
const add = (name: string, steps: Step[]): void => {
  scenarios.push({ name, err: true, steps });
};

// ---- The SAX types, as the port shims them ------------------------------------------------------------------

add("SAXException: each constructor, getMessage, getException and toString", [
  xni("in", "inner"),
  xni("in0", null),
  sax("e1", "m", undefined),
  ...saxLook("e1"),
  sax("e2", undefined, "in"),
  ...saxLook("e2"),
  sax("e3", undefined, "in0"),
  ...saxLook("e3"),
  sax("e4", "m", "in"),
  ...saxLook("e4"),
  sax("e5", null, undefined),
  ...saxLook("e5"),
  sax("e6", undefined, undefined),
  ...saxLook("e6"),
  sax("e7", undefined, null),
  ...saxLook("e7"),
  sax("e8", null, "in"),
  ...saxLook("e8"),
  sax("e9", "", "in"),
  ...saxLook("e9"),
]);

add("SAXParseException: the six-argument constructor and its getters", [
  xni("in", "inner"),
  spe("p1", "m", "-//P", "file:///s.xml", 3, 9, "in"),
  ...speLook("p1"),
  spe("p2", null, null, null, -1, -1, null),
  ...speLook("p2"),
  spe("p3", null, "-//P", null, 0, -1, "in"),
  ...speLook("p3"),
  spe("p4", "m", null, "s.xml", -1, 4, null),
  ...speLook("p4"),
]);

add("InputSource: both constructors, every setter and getter", [
  { new: IS, desc: "()V", args: [], as: "i1" },
  call("i1", "getPublicId", `()${S}`),
  call("i1", "getSystemId", `()${S}`),
  call("i1", "getByteStream", "()Ljava/io/InputStream;"),
  call("i1", "getCharacterStream", "()Ljava/io/Reader;"),
  call("i1", "getEncoding", `()${S}`),
  { new: IS, desc: `(${S})V`, args: ["file:///e.xml"], as: "i2" },
  call("i2", "getSystemId", `()${S}`),
  call("i2", "getPublicId", `()${S}`),
  { double: "inputStream", bytes: "3c612f3e", as: "bs" },
  { new: SR, desc: `(${S})V`, args: ["<b/>"], as: "cs" },
  call("i1", "setPublicId", `(${S})V`, ["-//P"]),
  call("i1", "setSystemId", `(${S})V`, ["s.xml"]),
  call("i1", "setByteStream", "(Ljava/io/InputStream;)V", [r("bs")]),
  call("i1", "setCharacterStream", "(Ljava/io/Reader;)V", [r("cs")]),
  call("i1", "setEncoding", `(${S})V`, ["UTF-16"]),
  call("i1", "getPublicId", `()${S}`),
  call("i1", "getSystemId", `()${S}`),
  call("i1", "getByteStream", "()Ljava/io/InputStream;", [], { as: "bs2" }),
  same("bs", "bs2"),
  call("i1", "getCharacterStream", "()Ljava/io/Reader;", [], { as: "cs2" }),
  same("cs", "cs2"),
  call("i1", "getEncoding", `()${S}`),
  call("i1", "setSystemId", `(${S})V`, [null]),
  call("i1", "getSystemId", `()${S}`),
]);

// ---- ErrorHandlerWrapper -------------------------------------------------------------------------------------

/** The XMLParseExceptions each report is given: every id, null ids, a wrapped exception, no message. */
const xpes: Step[] = [
  xni("in", "inner"),
  { double: "xmlLocator", as: "loc" },
  { double: "xmlLocatorBare", as: "bare" },
  { new: XPE, desc: `(${LOC}${S})V`, args: [r("loc"), "message"], as: "x1" },
  { new: XPE, desc: `(${LOC}${S}${EX})V`, args: [r("bare"), "bare message", r("in")], as: "x2" },
  { new: XPE, desc: `(${LOC}${S}${EX})V`, args: [r("loc"), null, r("in")], as: "x3" },
  { new: XPE, desc: `(${LOC}${S})V`, args: [r("bare"), null], as: "x4" },
];
const report = (w: string, method: string, x: string | null, thrownAs?: string): Step =>
  call(w, method, `(${S}${S}${XPED})V`, ["http://dom", "Key", x === null ? null : r(x)], thrownAs === undefined ? {} : { thrownAs });

add("ErrorHandlerWrapper: each report through a handler that returns", [
  ...xpes,
  { double: "saxErrorHandler", as: "h" },
  { new: EHW, desc: "(Lorg/xml/sax/ErrorHandler;)V", args: [r("h")], as: "w" },
  ...["x1", "x2", "x3", "x4"].flatMap((x) => ["warning", "error", "fatalError"].map((m) => report("w", m, x))),
]);

add("ErrorHandlerWrapper: a handler that throws a SAXParseException, from each report", [
  ...xpes,
  spe("t1", "thrown", "-//T", "file:///t.xml", 11, 22, "in"),
  spe("t2", null, null, null, -1, -1, null),
  { double: "saxErrorHandler", throws: { warning: r("t1"), error: r("t2"), fatalError: r("t1") }, as: "h" },
  { new: EHW, desc: "(Lorg/xml/sax/ErrorHandler;)V", args: [r("h")], as: "w" },
  report("w", "warning", "x1", "y1"),
  ...xpeLook("y1"),
  report("w", "error", "x2", "y2"),
  ...xpeLook("y2"),
  report("w", "fatalError", "x3", "y3"),
  ...xpeLook("y3"),
  call("y1", "getException", `()${EX}`, [], { as: "y1e" }),
  same("y1e", "in"),
]);

add("ErrorHandlerWrapper: a handler that throws a SAXException, with a wrapped exception and without", [
  ...xpes,
  sax("s1", "said", "in"),
  sax("s2", "said", undefined),
  sax("s3", undefined, "in"),
  { double: "saxErrorHandler", throws: { warning: r("s1"), error: r("s2"), fatalError: r("s3") }, as: "h" },
  { new: EHW, desc: "(Lorg/xml/sax/ErrorHandler;)V", args: [r("h")], as: "w" },
  report("w", "warning", "x1", "y1"),
  call("y1", "getMessage", `()${S}`),
  call("y1", "getException", `()${EX}`, [], { as: "y1e" }),
  same("y1e", "in"),
  report("w", "error", "x1", "y2"),
  call("y2", "getMessage", `()${S}`),
  call("y2", "getException", `()${EX}`),
  report("w", "fatalError", "x4", "y3"),
  call("y3", "getMessage", `()${S}`),
  call("y3", "getException", `()${EX}`, [], { as: "y3e" }),
  same("y3e", "in"),
  { double: "saxErrorHandler", throws: { warning: r("s3"), error: r("s1"), fatalError: r("s2") }, as: "h2" },
  call("w", "setErrorHandler", "(Lorg/xml/sax/ErrorHandler;)V", [r("h2")]),
  report("w", "warning", "x2", "y4"),
  call("y4", "getMessage", `()${S}`),
  report("w", "error", "x3", "y5"),
  call("y5", "getMessage", `()${S}`),
  report("w", "fatalError", "x1", "y6"),
  call("y6", "getMessage", `()${S}`),
]);

add("ErrorHandlerWrapper: an exception that is not a SAXException passes through", [
  ...xpes,
  xni("n1", "not SAX"),
  { double: "saxErrorHandler", throws: { warning: r("n1"), error: r("n1"), fatalError: r("n1") }, as: "h" },
  { new: EHW, desc: "(Lorg/xml/sax/ErrorHandler;)V", args: [r("h")], as: "w" },
  report("w", "warning", "x1", "y1"),
  same("y1", "n1"),
  report("w", "error", "x2", "y2"),
  same("y2", "n1"),
  report("w", "fatalError", "x3", "y3"),
  same("y3", "n1"),
]);

add("ErrorHandlerWrapper: a null handler, a null XMLParseException, the handler replaced", [
  ...xpes,
  { new: EHW, desc: "(Lorg/xml/sax/ErrorHandler;)V", args: [null], as: "w" },
  report("w", "warning", "x1"),
  report("w", "error", "x1"),
  report("w", "fatalError", "x1"),
  { double: "saxErrorHandler", as: "h" },
  call("w", "setErrorHandler", "(Lorg/xml/sax/ErrorHandler;)V", [r("h")]),
  report("w", "warning", "x1"),
  report("w", "warning", null),
  report("w", "error", null),
  report("w", "fatalError", null),
  call("w", "setErrorHandler", "(Lorg/xml/sax/ErrorHandler;)V", [null]),
  report("w", "error", "x2"),
]);

// ---- EntityResolverWrapper -----------------------------------------------------------------------------------

const rid = (as: string, publicId: string | null, literal: string | null, base: string | null, expanded: string | null): Step => ({
  new: XRI,
  desc: `(${S}${S}${S}${S})V`,
  args: [publicId, literal, base, expanded],
  as,
});
const ids: Step[] = [
  rid("none", null, "lit.xml", "file:///base/", null),
  rid("pub", "-//P", null, "file:///base/", null),
  rid("exp", null, "lit.xml", "file:///base/", "file:///base/exp.xml"),
  rid("both", "-//P", "lit.xml", null, "file:///base/exp.xml"),
];
const resolve = (w: string, id: string | null, extra: Partial<Step> = {}): Step => call(w, "resolveEntity", `(${RID})Lorg/apache/xerces/xni/parser/XMLInputSource;`, [id === null ? null : r(id)], extra);
/** An XMLInputSource's state. */
const xisLook = (x: string): Step[] => [
  call(x, "getPublicId", `()${S}`),
  call(x, "getSystemId", `()${S}`),
  call(x, "getBaseSystemId", `()${S}`),
  call(x, "getEncoding", `()${S}`),
  call(x, "getByteStream", "()Ljava/io/InputStream;"),
  call(x, "getCharacterStream", "()Ljava/io/Reader;"),
];

add("EntityResolverWrapper: which identifiers ask the resolver, and a resolver answering null", [
  ...ids,
  { double: "saxEntityResolver", source: null, as: "res" },
  { new: ERW, desc: "(Lorg/xml/sax/EntityResolver;)V", args: [r("res")], as: "w" },
  resolve("w", "none"),
  resolve("w", "pub"),
  resolve("w", "exp"),
  resolve("w", "both"),
  resolve("w", null),
]);

add("EntityResolverWrapper: a null resolver, then one set", [
  ...ids,
  { new: ERW, desc: "(Lorg/xml/sax/EntityResolver;)V", args: [null], as: "w" },
  resolve("w", "both"),
  resolve("w", "none"),
  resolve("w", null),
  { new: IS, desc: "()V", args: [], as: "empty" },
  { double: "saxEntityResolver", source: r("empty"), as: "res" },
  call("w", "setEntityResolver", "(Lorg/xml/sax/EntityResolver;)V", [r("res")]),
  resolve("w", "both", { as: "x" }),
  ...xisLook("x"),
  call("w", "setEntityResolver", "(Lorg/xml/sax/EntityResolver;)V", [null]),
  resolve("w", "both"),
]);

add("EntityResolverWrapper: a full InputSource becomes the XMLInputSource", [
  ...ids,
  { double: "inputStream", bytes: "3c612f3e", as: "bs" },
  { new: SR, desc: `(${S})V`, args: ["<b/>"], as: "cs" },
  { new: IS, desc: `(${S})V`, args: ["file:///answer.xml"], as: "src" },
  call("src", "setPublicId", `(${S})V`, ["-//ANSWER"]),
  call("src", "setByteStream", "(Ljava/io/InputStream;)V", [r("bs")]),
  call("src", "setCharacterStream", "(Ljava/io/Reader;)V", [r("cs")]),
  call("src", "setEncoding", `(${S})V`, ["ISO-8859-1"]),
  { double: "saxEntityResolver", source: r("src"), as: "res" },
  { new: ERW, desc: "(Lorg/xml/sax/EntityResolver;)V", args: [r("res")], as: "w" },
  resolve("w", "exp", { as: "x1" }),
  ...xisLook("x1"),
  call("x1", "getByteStream", "()Ljava/io/InputStream;", [], { as: "x1b" }),
  same("x1b", "bs"),
  call("x1", "getCharacterStream", "()Ljava/io/Reader;", [], { as: "x1c" }),
  same("x1c", "cs"),
  resolve("w", "pub", { as: "x2" }),
  ...xisLook("x2"),
  resolve("w", "both", { as: "x3" }),
  ...xisLook("x3"),
]);

add("EntityResolverWrapper: a resolver that throws", [
  ...ids,
  xni("in", "inner"),
  sax("s1", "said", "in"),
  sax("s2", "said", undefined),
  spe("s3", "parse", "-//P", "s.xml", 1, 2, null),
  xni("n1", "not SAX"),
  { double: "saxEntityResolver", throws: r("s1"), as: "r1" },
  { new: ERW, desc: "(Lorg/xml/sax/EntityResolver;)V", args: [r("r1")], as: "w" },
  resolve("w", "both", { thrownAs: "y1" }),
  call("y1", "getMessage", `()${S}`),
  call("y1", "getException", `()${EX}`, [], { as: "y1e" }),
  same("y1e", "in"),
  { double: "saxEntityResolver", throws: r("s2"), as: "r2" },
  call("w", "setEntityResolver", "(Lorg/xml/sax/EntityResolver;)V", [r("r2")]),
  resolve("w", "pub", { thrownAs: "y2" }),
  call("y2", "getMessage", `()${S}`),
  call("y2", "getException", `()${EX}`, [], { as: "y2e" }),
  same("y2e", "s2"),
  { double: "saxEntityResolver", throws: r("s3"), as: "r3" },
  call("w", "setEntityResolver", "(Lorg/xml/sax/EntityResolver;)V", [r("r3")]),
  resolve("w", "exp", { thrownAs: "y3" }),
  call("y3", "getMessage", `()${S}`),
  call("y3", "getException", `()${EX}`, [], { as: "y3e" }),
  same("y3e", "s3"),
  { double: "saxEntityResolver", throws: r("n1"), as: "r4" },
  call("w", "setEntityResolver", "(Lorg/xml/sax/EntityResolver;)V", [r("r4")]),
  resolve("w", "both", { thrownAs: "y4" }),
  same("y4", "n1"),
]);

console.log(JSON.stringify(scenarios, null, 1));
