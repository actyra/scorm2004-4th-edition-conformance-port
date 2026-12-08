/**
 * Call scenarios for Xerces's XNIException and XMLParseException (step 2 part (b) of docs/design/cp-xml.md):
 * every member the slice reaches. For oracle/call-oracle.js:
 *
 *   node --experimental-strip-types oracle/scenarios/xerces-exceptions.ts > oracle/scenarios/xerces-exceptions.json
 *   npm run oracle -- call oracle/scenarios/xerces-exceptions.json oracle/golden/xerces-exceptions.json
 *
 * Where the branches part: XMLParseException(XMLLocator, String) with a locator (the xmlLocator double,
 * a distinct value per getter, so each field is told apart) and with null (the fields keep their
 * initializers: nulls and -1); each field and reached getter read back; a null message. XNIException(String) with a
 * message and with null; getException() on both classes. The constructors that take an Exception, with an
 * XNIException as the exception (so no JDK object is built): XNIException(Exception) with one that has a
 * message, one that has none and null (NullPointerException before super(...) runs);
 * XNIException(String, Exception); XMLParseException(XMLLocator, String, Exception) with a null locator
 * (NullPointerException: it has no null check). toString() where its last branch parts: a message; none and
 * no exception; none and an exception with a message; none and an exception without one.
 */
import type { Scenario, Step } from "./messages.ts";

const XNI = "org.apache.xerces.xni.XNIException";
const XPE = "org.apache.xerces.xni.parser.XMLParseException";
const S = "Ljava/lang/String;";
const E = "Ljava/lang/Exception;";
const PE_INIT = `(Lorg/apache/xerces/xni/XMLLocator;${S})V`;
const PE_INIT3 = `(Lorg/apache/xerces/xni/XMLLocator;${S}${E})V`;

const FIELDS = ["fPublicId", "fLiteralSystemId", "fExpandedSystemId", "fBaseSystemId", "fLineNumber", "fColumnNumber"];
const GETTERS: [string, string][] = [
  ["getPublicId", `()${S}`],
  ["getExpandedSystemId", `()${S}`],
  ["getLineNumber", "()I"],
  ["getColumnNumber", "()I"],
  ["getException", `()${E}`],
  ["toString", `()${S}`],
];
const readBack = (e: string): Step[] => [
  ...FIELDS.map((field): Step => ({ get: e, field })),
  ...GETTERS.map(([method, desc]): Step => ({ call: e, method, desc, args: [] })),
];
const toString = (e: string): Step => ({ call: e, method: "toString", desc: `()${S}`, args: [] });
// An XNIException's message, read as the original can read it: XMLParseException.toString() with no message
// of its own ends with its exception's (the replay calls only translated members, and XNIException inherits
// Throwable.toString()).
const messageOf = (x: string): Step[] => [
  { new: XPE, desc: PE_INIT3, args: [{ ref: "loc" }, null, { ref: x }], as: "w" + x },
  toString("w" + x),
];
const getException = (e: string, as: string): Step => ({ call: e, method: "getException", desc: `()${E}`, args: [], as });

const scenarios: Scenario[] = [
  {
    name: "XMLParseException: from a locator and from none",
    steps: [
      { double: "xmlLocator", as: "loc" },
      { new: XPE, desc: PE_INIT, args: [{ ref: "loc" }, "Premature end of file."], as: "e1" },
      ...readBack("e1"),
      { new: XPE, desc: PE_INIT, args: [null, "no locator"], as: "e2" },
      ...readBack("e2"),
      { new: XPE, desc: PE_INIT, args: [{ ref: "loc" }, null], as: "e3" },
      ...readBack("e3"),
    ],
  },
  {
    name: "XNIException: a message and none",
    steps: [
      { new: XNI, desc: `(${S})V`, args: ["something failed"], as: "x1" },
      { call: "x1", method: "getException", desc: `()${E}`, args: [] },
      { new: XNI, desc: `(${S})V`, args: [null], as: "x2" },
      { call: "x2", method: "getException", desc: `()${E}`, args: [] },
    ],
  },
  {
    name: "XNIException: built from an exception",
    steps: [
      { double: "xmlLocator", as: "loc" },
      { new: XNI, desc: `(${S})V`, args: ["inner message"], as: "inner" },
      { new: XNI, desc: `(${S})V`, args: [null], as: "silent" },
      // XNIException(Exception): the message is the exception's.
      { new: XNI, desc: `(${E})V`, args: [{ ref: "inner" }], as: "x3" },
      ...messageOf("x3"),
      getException("x3", "x3e"),
      { same: ["x3e", "inner"] },
      { new: XNI, desc: `(${E})V`, args: [{ ref: "silent" }], as: "x4" },
      ...messageOf("x4"),
      { new: XNI, desc: `(${E})V`, args: [null], as: "x5" },
      // XNIException(String, Exception): its own message, the exception kept.
      { new: XNI, desc: `(${S}${E})V`, args: ["outer", { ref: "inner" }], as: "x6" },
      ...messageOf("x6"),
      getException("x6", "x6e"),
      { same: ["x6e", "inner"] },
      { new: XNI, desc: `(${S}${E})V`, args: [null, null], as: "x7" },
      ...messageOf("x7"),
      getException("x7", "x7e"),
    ],
  },
  {
    name: "XMLParseException: toString and the constructor with an exception",
    steps: [
      { double: "xmlLocator", as: "loc" },
      { new: XNI, desc: `(${S})V`, args: ["inner message"], as: "inner" },
      { new: XNI, desc: `(${S})V`, args: [null], as: "silent" },
      // A message: it ends the text.
      { new: XPE, desc: PE_INIT3, args: [{ ref: "loc" }, "own", { ref: "inner" }], as: "p1" },
      ...readBack("p1"),
      getException("p1", "p1e"),
      { same: ["p1e", "inner"] },
      // No message, and an exception with one: the exception's message ends it.
      { new: XPE, desc: PE_INIT3, args: [{ ref: "loc" }, null, { ref: "inner" }], as: "p2" },
      toString("p2"),
      // No message, and an exception without one: nothing after the last ':'.
      { new: XPE, desc: PE_INIT3, args: [{ ref: "loc" }, null, { ref: "silent" }], as: "p3" },
      toString("p3"),
      // No message and no exception.
      { new: XPE, desc: PE_INIT3, args: [{ ref: "loc" }, null, null], as: "p4" },
      ...readBack("p4"),
      { new: XPE, desc: PE_INIT, args: [null, null], as: "p5" },
      toString("p5"),
      // No null check in this constructor.
      { new: XPE, desc: PE_INIT3, args: [null, "x", { ref: "inner" }], as: "p6" },
    ],
  },
];

process.stdout.write(JSON.stringify(scenarios, null, 1) + "\n");
