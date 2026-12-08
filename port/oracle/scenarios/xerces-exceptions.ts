/**
 * Call scenarios for Xerces's XNIException and XMLParseException (step 2 part (b) of docs/design/cp-xml.md):
 * the members the SAX parse runs. For oracle/call-oracle.js:
 *
 *   node --experimental-strip-types oracle/scenarios/xerces-exceptions.ts > oracle/scenarios/xerces-exceptions.json
 *   npm run oracle -- call oracle/scenarios/xerces-exceptions.json oracle/golden/xerces-exceptions.json
 *
 * Where the branches part: XMLParseException(XMLLocator, String) with a locator (the xmlLocator double,
 * a distinct value per getter, so each field is told apart) and with null (the fields keep their
 * initializers: nulls and -1); each field and getter read back; a null message. XNIException(String) with a
 * message and with null; getException() on both classes, which no executed constructor sets.
 */
import type { Scenario, Step } from "./messages.ts";

const XNI = "org.apache.xerces.xni.XNIException";
const XPE = "org.apache.xerces.xni.parser.XMLParseException";
const S = "Ljava/lang/String;";
const PE_INIT = `(Lorg/apache/xerces/xni/XMLLocator;${S})V`;

const FIELDS = ["fPublicId", "fLiteralSystemId", "fExpandedSystemId", "fBaseSystemId", "fLineNumber", "fColumnNumber"];
const GETTERS: [string, string][] = [
  ["getPublicId", `()${S}`],
  ["getExpandedSystemId", `()${S}`],
  ["getLineNumber", "()I"],
  ["getColumnNumber", "()I"],
  ["getException", "()Ljava/lang/Exception;"],
];
const readBack = (e: string): Step[] => [
  ...FIELDS.map((field): Step => ({ get: e, field })),
  ...GETTERS.map(([method, desc]): Step => ({ call: e, method, desc, args: [] })),
];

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
      { call: "x1", method: "getException", desc: "()Ljava/lang/Exception;", args: [] },
      { new: XNI, desc: `(${S})V`, args: [null], as: "x2" },
      { call: "x2", method: "getException", desc: "()Ljava/lang/Exception;", args: [] },
    ],
  },
];

process.stdout.write(JSON.stringify(scenarios, null, 1) + "\n");
