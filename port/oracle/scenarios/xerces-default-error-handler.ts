/**
 * Call scenarios for Xerces's DefaultErrorHandler (step 2 part (b) of docs/design/cp-xml.md), with System.err
 * recorded per step (the scenario flag "err", oracle/call-oracle.js header). For oracle/call-oracle.js:
 *
 *   node --experimental-strip-types oracle/scenarios/xerces-default-error-handler.ts > oracle/scenarios/xerces-default-error-handler.json
 *   npm run oracle -- call oracle/scenarios/xerces-default-error-handler.json oracle/golden/xerces-default-error-handler.json
 *
 * Where the branches part: each severity (fatalError also rethrows, recorded by XMLParseException.toString);
 * the expanded system id with a "/" (only the text after the last one), without one (whole) and null (left
 * out); a null message ("null"); a null exception (NullPointerException after "[Warning] " is in the
 * PrintWriter's buffer and before its flush, so the next report's flush brings it out); two handlers, each
 * with its own PrintWriter.
 */
import type { Scenario, Step } from "./messages.ts";

const DEH = "org.apache.xerces.util.DefaultErrorHandler";
const XPE = "org.apache.xerces.xni.parser.XMLParseException";
const S = "Ljava/lang/String;";
const PE_INIT = `(Lorg/apache/xerces/xni/XMLLocator;${S})V`;
const REPORT = `(${S}${S}L${XPE.replace(/\./g, "/")};)V`;
const DOMAIN = "http://www.w3.org/TR/1998/REC-xml-19980210";

const report = (h: string, method: "warning" | "error" | "fatalError", key: string, e: string | null): Step => ({
  call: h,
  method,
  desc: REPORT,
  args: [DOMAIN, key, e === null ? null : { ref: e }],
});

const scenarios: Scenario[] = [
  {
    name: "DefaultErrorHandler: each severity, to System.err",
    err: true,
    steps: [
      { double: "xmlLocator", as: "loc" },
      { double: "xmlLocatorBare", as: "bare" },
      { new: XPE, desc: PE_INIT, args: [{ ref: "loc" }, "Element type \"x\" must be declared."], as: "pe" },
      { new: XPE, desc: PE_INIT, args: [{ ref: "bare" }, "The markup in the document following the root element must be well-formed."], as: "peBare" },
      { new: XPE, desc: PE_INIT, args: [null, null], as: "peNone" },
      { new: DEH, desc: "()V", args: [], as: "h" },
      report("h", "warning", "MSG_ELEMENT_NOT_DECLARED", "pe"),
      report("h", "error", "MSG_ELEMENT_NOT_DECLARED", "pe"),
      report("h", "fatalError", "MSG_ELEMENT_NOT_DECLARED", "pe"),
      report("h", "warning", "MarkupNotRecognizedInMisc", "peBare"),
      report("h", "error", "MarkupNotRecognizedInMisc", "peBare"),
      report("h", "fatalError", "MarkupNotRecognizedInMisc", "peBare"),
      report("h", "warning", "k", "peNone"),
      report("h", "fatalError", "k", "peNone"),
    ],
  },
  {
    name: "DefaultErrorHandler: a null exception leaves its start in the buffer",
    err: true,
    steps: [
      { double: "xmlLocator", as: "loc" },
      { new: XPE, desc: PE_INIT, args: [{ ref: "loc" }, "msg"], as: "pe" },
      { new: DEH, desc: "()V", args: [], as: "h" },
      { new: DEH, desc: "()V", args: [], as: "h2" },
      report("h", "warning", "k", null),
      report("h", "error", "k", null),
      // h2's PrintWriter is its own: nothing of h's comes out with it.
      report("h2", "warning", "k", "pe"),
      report("h", "fatalError", "k", null),
      // The three starts h left in its buffer come out ahead of this report.
      report("h", "warning", "k", "pe"),
    ],
  },
];

process.stdout.write(JSON.stringify(scenarios, null, 1) + "\n");
