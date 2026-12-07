/**
 * Call scenarios for org.adl.validator.packagechecker.parsers.SchematronResultContentHandler, for
 * oracle/call-oracle.js (the SCO pages' jar list, which holds adlvalidator.jar).
 *
 *   node --experimental-strip-types oracle/scenarios/schematron-handler.ts > oracle/scenarios/schematron-handler.json
 *   npm run oracle -- call oracle/scenarios/schematron-handler.json oracle/golden/schematron-handler.json
 *
 * The handler's SAX callbacks called directly, as a parser would, with Attributes built by attributes
 * steps; the message list (getResultMessages, recorded by its toString: each ValidatorMessage's
 * "<TYPE> : <text>") is read after each call.
 * - startElement: the svrl:successful-assert qualified name with "result" attributes of each message type
 *   (passed, failed, warning, info in any case, and an unknown one), several in one element, mixed with other
 *   attributes, a "result" with no "~", with nothing after it ("ERROR~", whose trailing empty string split
 *   drops), with an empty type ("~text"), with more than two parts, empty; other qualified names (another
 *   element, a different case, the local name only), null attributes, no attributes; a null qualified name,
 *   a null attribute name and a null "result" value (NullPointerException).
 * - The list is the handler's own (the same object each time), and an exception leaves what was added.
 * - warning, error and fatalError with a SAXParseException from each constructor (its toString recorded
 *   when made), and with null.
 */
import type { Scenario, Step } from "./messages.ts";

const H = "org.adl.validator.packagechecker.parsers.SchematronResultContentHandler";
const S = "Ljava/lang/String;";
const START = `(${S}${S}${S}Lorg/xml/sax/Attributes;)V`;
const LIST = "()Ljava/util/List;";
const SPE = "org.xml.sax.SAXParseException";

let n = 0;
/** startElement(uri, local, qName, attributes) with the pairs given (null: a null Attributes), then the list. */
const start = (qName: string | null, pairs: [string | null, string | null][] | null, h = "h"): Step[] => {
  const steps: Step[] = [];
  let arg: unknown = null;
  if (pairs !== null) {
    const a = `a${n++}`;
    steps.push({ attributes: pairs, as: a });
    arg = { ref: a };
  }
  steps.push({ call: h, method: "startElement", desc: START, args: ["http://purl.oclc.org/dsdl/svrl", "successful-assert", qName, arg] });
  steps.push({ call: h, method: "getResultMessages", desc: LIST, args: [] });
  return steps;
};

const SA = "svrl:successful-assert";
const scenarios: Scenario[] = [
  {
    name: "successful-assert results",
    steps: [
      { new: H, desc: "()V", args: [], as: "h" },
      { call: "h", method: "getResultMessages", desc: LIST, args: [], as: "l0" },
      ...start(SA, [["result", "PASSED~all good"]]),
      ...start(SA, [["result", "failed~not good"]]),
      ...start(SA, [["result", "Warning~careful"]]),
      ...start(SA, [["result", "info~note"]]),
      ...start(SA, [["result", "ERROR~unknown type"]]),
      ...start(SA, [["result", "~empty type"]]),
      ...start(SA, [["result", "INFO~a~b~c"]]),
      ...start(SA, [["result", "INFO~"]]),
      ...start(SA, [["id", "x"], ["result", "PASSED~first"], ["role", "r"], ["result", "FAILED~second"], ["Result", "INFO~not read"]]),
      ...start(SA, [["svrl:result", "INFO~prefixed, not read"]]),
      ...start(SA, []),
      ...start(SA, null),
      ...start("svrl:failed-assert", [["result", "FAILED~another element"]]),
      ...start("SVRL:successful-assert", [["result", "FAILED~another case"]]),
      ...start("successful-assert", [["result", "FAILED~local name only"]]),
      { call: "h", method: "getResultMessages", desc: LIST, args: [], as: "l1" },
      { same: ["l0", "l1"] },
    ],
  },
  {
    name: "results that throw",
    steps: [
      { new: H, desc: "()V", args: [], as: "h" },
      ...start(SA, [["result", "PASSED~kept"]]),
      ...start(SA, [["result", "no separator"]]),
      ...start(SA, [["result", "INFO~before"], ["result", "PASSED"], ["result", "INFO~after"]]),
      ...start(SA, [["result", "ERROR~"]]),
      ...start(SA, [["result", ""]]),
      ...start(SA, [["result", null]]),
      ...start(SA, [["id", "x"], [null, "INFO~null name"]]),
      ...start(null, [["result", "INFO~null qName"]]),
      ...start(null, null),
    ],
  },
  {
    name: "warning, error and fatalError",
    steps: [
      { new: H, desc: "()V", args: [], as: "h" },
      { new: SPE, desc: `(${S}Lorg/xml/sax/Locator;)V`, args: ["bad element", null], as: "e1" },
      { new: SPE, desc: `(${S}Lorg/xml/sax/Locator;)V`, args: [null, null], as: "e2" },
      { new: SPE, desc: `(${S}${S}${S}II)V`, args: ["bad", "pub", "sys", 3, 7], as: "e3" },
      { new: SPE, desc: `(${S}${S}${S}II)V`, args: [null, null, "file:/x.xml", -1, 0], as: "e4" },
      { new: SPE, desc: `(${S}${S}${S}II)V`, args: ["first line", "pub", null, 0, -1], as: "e5" },
      ...["warning", "error", "fatalError"].flatMap((m): Step[] => [
        { call: "h", method: m, desc: `(L${SPE.replace(/\./g, "/")};)V`, args: [{ ref: "e1" }] },
        { call: "h", method: m, desc: `(L${SPE.replace(/\./g, "/")};)V`, args: [{ ref: "e3" }] },
        { call: "h", method: m, desc: `(L${SPE.replace(/\./g, "/")};)V`, args: [null] },
      ]),
      { call: "h", method: "getResultMessages", desc: LIST, args: [] },
    ],
  },
];

console.log(JSON.stringify(scenarios, null, 2));
