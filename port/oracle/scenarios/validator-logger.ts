/**
 * Call scenarios for org.adl.testsuite.contentpackage.util.logging.ValidatorLogger, for oracle/call-oracle.js.
 *
 *   node --experimental-strip-types oracle/scenarios/validator-logger.ts > oracle/scenarios/validator-logger.json
 *   npm run oracle -- call oracle/scenarios/validator-logger.json oracle/golden/validator-logger.json
 *
 * What the logger writes is read back two ways: through a ValidatorMessageWriter, whose two lists are read
 * with get steps (its summary list keeps bare strings for the (int, String) form), and through the plain
 * ValidatorWriter, whose messages land on the summary and detailed message queues, drained here with
 * getMessage (a step past the last throws NoSuchElementException, which is recorded too; hasMessages() is
 * never called, as it waits on an empty queue). No writer thread runs, so nothing else drains the queues.
 * - Both writers: the header (content aggregation or resource, manifest or content package), every result's
 *   overall status and checker messages, a skipped checker, a checker with no messages, the outcome (passed,
 *   failed, stopped in SUBMANIFEST, in RESOURCE_HREF, in another checker).
 * - logMDResultCollectionMessages, and URLs with "~" (split by the plain writer) and null.
 * - Failures: a null collection (after the header), a null type, a null writer, a stopped result with no
 *   name (and one that is not stopped), a null result, a null status list, a status message that is not a
 *   ValidatorMessage, and a results list holding something that is not a Result (both put in with addTo);
 *   an overall list holding one empty string, whose text is "[]".
 * - The URL field after each failure, which shows whether the method had stored it before it failed.
 */
import type { Scenario, Step } from "./messages.ts";

const S = "Ljava/lang/String;";
const VL = "org.adl.testsuite.contentpackage.util.logging.ValidatorLogger";
const VMW = "org.adl.testsuite.contentpackage.util.logging.ValidatorMessageWriter";
const VMWD = "Lorg/adl/testsuite/contentpackage/util/logging/ValidatorMessageWriter;";
const VR = "org.adl.validator.util.Result";
const VRD = "Lorg/adl/validator/util/Result;";
const VM = "org.adl.validator.util.ValidatorMessage";
const VMD = "Lorg/adl/validator/util/ValidatorMessage;";
const RC = "org.adl.validator.util.ResultCollection";
const RCD = "Lorg/adl/validator/util/ResultCollection;";
const SUM = "org.adl.logging.SummaryLogMessageCollection";
const DET = "org.adl.logging.DetailedLogMessageCollection";
const LMD = "Lorg/adl/util/LogMessage;";
const LOG = `(${RCD}Z${S}${S})V`;
const LOGMD = `(${RCD}${S}${S})V`;

let seq = 0;
const fresh = (p: string): string => `${p}${seq++}`;
const call = (ref: string, method: string, desc: string, args: unknown[] = [], as?: string): Step => (as === undefined ? { call: ref, method, desc, args } : { call: ref, method, desc, args, as });
const ref = (r: string): { ref: string } => ({ ref: r });

interface Spec {
  name: string | null;
  passed?: boolean;
  skipped?: boolean;
  stopped?: boolean;
  overall?: [number, string | null][];
  checker?: [number, string | null][];
}
/** A validator Result from a spec, added to collection c. */
function result(c: string, r: Spec): Step[] {
  const as = fresh("r");
  const steps: Step[] = [{ new: VR, desc: "()V", args: [], as }];
  if (r.name !== null) steps.push(call(as, "setPackageCheckerName", `(${S})V`, [r.name]));
  if (r.passed !== undefined) steps.push(call(as, "setPackageCheckerPassed", "(Z)V", [r.passed]));
  if (r.skipped !== undefined) steps.push(call(as, "setCheckerSkipped", "(Z)V", [r.skipped]));
  if (r.stopped !== undefined) steps.push(call(as, "setTestStopped", "(Z)V", [r.stopped]));
  for (const [type, text] of r.overall ?? []) {
    const m = fresh("v");
    steps.push({ new: VM, desc: `(I${S})V`, args: [type, text], as: m }, call(as, "addOverallStatusMessage", `(${VMD})V`, [ref(m)]));
  }
  for (const [type, text] of r.checker ?? []) {
    const m = fresh("v");
    steps.push({ new: VM, desc: `(I${S})V`, args: [type, text], as: m }, call(as, "addPackageCheckerMessage", `(${VMD})V`, [ref(m)]));
  }
  steps.push(call(c, "addPackageResult", `(${VRD})V`, [ref(as)]));
  return steps;
}
const collection = (c: string, specs: Spec[]): Step[] => [{ new: RC, desc: "()V", args: [], as: c }, ...specs.flatMap((r) => result(c, r))];
/** The two lists of a ValidatorMessageWriter. */
const lists = (w: string): Step[] => [{ get: w, field: "mSummaryMessages" }, { get: w, field: "mDetailedMessages" }];
/** Up to n messages taken off a queue, each read whole. */
function drain(q: string, n: number): Step[] {
  const steps: Step[] = [call(q, "getSize", "()I")];
  for (let i = 0; i < n; i++) {
    const m = fresh("q");
    steps.push(call(q, "getMessage", `()${LMD}`, [], m), call(m, "getMessageType", "()I"), call(m, "getMessageText", `()${S}`), call(m, "getTestID", `()${S}`));
  }
  return steps;
}
const queues: Step[] = [
  { static: SUM, method: "getInstance", desc: `()L${SUM.replace(/\./g, "/")};`, args: [], as: "sq" },
  { static: DET, method: "getInstance", desc: `()L${DET.replace(/\./g, "/")};`, args: [], as: "dq" },
];
const withWriter = (w: string, l: string): Step[] => [{ new: VMW, desc: "()V", args: [], as: w }, { new: VL, desc: `(${VMWD})V`, args: [ref(w)], as: l }];

const mixed: Spec[] = [
  { name: "MANIFEST", passed: true, overall: [[2, "overall one"], [1, "overall two"]], checker: [[0, "check one"], [3, "check two"]] },
  { name: "METADATA", passed: false, skipped: true, overall: [[4, "skipped overall"]], checker: [[0, "never read"]] },
  { name: "SCHEMA", passed: true },
];

const scenarios: Scenario[] = [];
const scenario = (name: string, steps: Step[]): void => {
  scenarios.push({ name, steps });
};

scenario("constructors", [
  { new: VL, desc: "()V", args: [], as: "a" },
  { get: "a", field: "mDetailedLogFileURL" },
  { get: "a", field: "mLinespace" },
  { get: "a", field: "mValidatorWriter" },
  ...withWriter("w", "b"),
  { get: "b", field: "mLinespace" },
  { get: "b", field: "mValidatorWriter", as: "bw" },
  { same: ["bw", "w"] },
  { new: VL, desc: `(${VMWD})V`, args: [null], as: "c" },
  { get: "c", field: "mValidatorWriter" },
]);

scenario("through a ValidatorMessageWriter: messages, a skipped checker, a checker with none", [
  ...collection("rc", mixed),
  ...withWriter("w", "l"),
  call("l", "logResultCollectionMessages", LOG, [ref("rc"), true, "contentaggregation", "detail.xml"]),
  ...lists("w"),
  { get: "l", field: "mDetailedLogFileURL" },
  ...withWriter("w2", "l2"),
  call("l2", "logResultCollectionMessages", LOG, [ref("rc"), false, "resource", "d.xml"]),
  ...lists("w2"),
  ...withWriter("w3", "l3"),
  call("l3", "logResultCollectionMessages", LOG, [ref("rc"), true, "other", null]),
  ...lists("w3"),
  ...withWriter("w4", "l4"),
  call("l4", "logMDResultCollectionMessages", LOGMD, [ref("rc"), "md.xml", "md-id"]),
  ...lists("w4"),
  { get: "l4", field: "mDetailedLogFileURL" },
]);

for (const [label, specs] of [
  ["all passed", [{ name: "A", passed: true }, { name: "B", passed: true }]],
  ["one failed", [{ name: "A", passed: true }, { name: "B", passed: false }, { name: "C", passed: true }]],
  ["stopped in SUBMANIFEST", [{ name: "A", passed: true }, { name: "SUBMANIFEST", passed: true, stopped: true }]],
  ["stopped in RESOURCE_HREF", [{ name: "RESOURCE_HREF", passed: false, stopped: true }, { name: "B", passed: true }]],
  ["stopped in another checker", [{ name: "SCHEMA", passed: true, stopped: true }]],
  ["SUBMANIFEST and RESOURCE_HREF not stopped", [{ name: "SUBMANIFEST", passed: true, stopped: false }, { name: "RESOURCE_HREF", passed: true, stopped: false }]],
  ["no results", []],
] as [string, Spec[]][]) {
  scenario(`outcome: ${label}`, [
    ...collection("rc", specs),
    ...withWriter("w", "l"),
    call("l", "logResultCollectionMessages", LOG, [ref("rc"), true, "contentaggregation", "x.xml"]),
    ...lists("w"),
  ]);
}

scenario("through the plain ValidatorWriter: the summary and detailed queues", [
  ...queues,
  ...collection("rc", mixed),
  { new: VL, desc: "()V", args: [], as: "l" },
  call("l", "logResultCollectionMessages", LOG, [ref("rc"), false, "contentaggregation", "detail.xml"]),
  ...drain("sq", 10),
  ...drain("dq", 9),
  call("l", "logResultCollectionMessages", LOG, [ref("rc"), true, "resource", "a~b"]),
  ...drain("sq", 9),
  call("l", "logMDResultCollectionMessages", LOGMD, [ref("rc"), "md.xml", "id~more"]),
  call("l", "logMDResultCollectionMessages", LOGMD, [ref("rc"), "md.xml", "id"]),
  call("l", "logMDResultCollectionMessages", LOGMD, [ref("rc"), null, null]),
  ...drain("sq", 9),
  ...drain("dq", 1),
  // Stopped results: their summary types (26 for SUBMANIFEST and RESOURCE_HREF, 4 for the rest) show only here.
  ...collection("st", [
    { name: "SUBMANIFEST", passed: true, stopped: true },
    { name: "RESOURCE_HREF", passed: false, stopped: true },
    { name: "SCHEMA", passed: true, stopped: true },
    { name: "SUBMANIFEST", passed: true, stopped: false },
  ]),
  call("l", "logMDResultCollectionMessages", LOGMD, [ref("st"), "st.xml", "st"]),
  ...drain("sq", 5),
  // The outcome's type (26 for a stop) shows only on the detailed queue: drained to its end.
  call("l", "logResultCollectionMessages", LOG, [ref("st"), true, "resource", "st.xml"]),
  ...drain("dq", 34),
]);

scenario("failures: null collection, type and writer", [
  ...withWriter("w", "l"),
  call("l", "logResultCollectionMessages", LOG, [null, true, "contentaggregation", "x.xml"]),
  ...lists("w"),
  { get: "l", field: "mDetailedLogFileURL" },
  call("l", "logMDResultCollectionMessages", LOGMD, [null, "md.xml", "id"]),
  { get: "l", field: "mDetailedLogFileURL" },
  ...collection("rc", [{ name: "A", passed: true }]),
  ...withWriter("w2", "l2"),
  call("l2", "logResultCollectionMessages", LOG, [ref("rc"), true, null, "x.xml"]),
  ...lists("w2"),
  { get: "l2", field: "mDetailedLogFileURL" },
  { new: VL, desc: `(${VMWD})V`, args: [null], as: "n" },
  call("n", "logResultCollectionMessages", LOG, [ref("rc"), true, "contentaggregation", "x.xml"]),
  call("n", "logMDResultCollectionMessages", LOGMD, [ref("rc"), "x.xml", "id"]),
  { new: RC, desc: "()V", args: [], as: "empty" },
  call("n", "logMDResultCollectionMessages", LOGMD, [ref("empty"), "x.xml", "id"]),
]);

scenario("failures: results without a name", [
  ...collection("rc", [{ name: null, passed: true }, { name: "A", passed: true }]),
  ...withWriter("w", "l"),
  call("l", "logMDResultCollectionMessages", LOGMD, [ref("rc"), "x.xml", "id"]),
  ...lists("w"),
  ...withWriter("w2", "l2"),
  call("l2", "logResultCollectionMessages", LOG, [ref("rc"), true, "contentaggregation", "x.xml"]),
  ...lists("w2"),
  ...collection("rs", [{ name: "A", passed: true }, { name: null, passed: true, stopped: true }]),
  ...withWriter("w3", "l3"),
  call("l3", "logMDResultCollectionMessages", LOGMD, [ref("rs"), "rs.xml", "id"]),
  ...lists("w3"),
  { get: "l3", field: "mDetailedLogFileURL" },
]);

scenario("failures: a null result, a null message, a message of another class", [
  { new: RC, desc: "()V", args: [], as: "rc" },
  ...result("rc", { name: "A", passed: true }),
  call("rc", "addPackageResult", `(${VRD})V`, [null]),
  ...withWriter("w", "l"),
  call("l", "logMDResultCollectionMessages", LOGMD, [ref("rc"), "x.xml", "id"]),
  ...lists("w"),
  { new: RC, desc: "()V", args: [], as: "rm" },
  { new: VR, desc: "()V", args: [], as: "r" },
  call("r", "setPackageCheckerName", `(${S})V`, ["M"]),
  call("r", "addOverallStatusMessage", `(${VMD})V`, [null]),
  call("rm", "addPackageResult", `(${VRD})V`, [ref("r")]),
  ...withWriter("w2", "l2"),
  call("l2", "logMDResultCollectionMessages", LOGMD, [ref("rm"), "x.xml", "id"]),
  ...lists("w2"),
  { new: RC, desc: "()V", args: [], as: "rx" },
  { new: VR, desc: "()V", args: [], as: "x" },
  call("x", "getOverallStatusMessage", "()Ljava/util/List;", [], "xl"),
  { addTo: "xl", value: "not a message" },
  call("rx", "addPackageResult", `(${VRD})V`, [ref("x")]),
  ...withWriter("w3", "l3"),
  call("l3", "logMDResultCollectionMessages", LOGMD, [ref("rx"), "x.xml", "id"]),
  ...lists("w3"),
  // An overall list holding one empty string prints as "[]", and is still walked: equals("[]") is a List
  // against a String.
  { new: RC, desc: "()V", args: [], as: "re" },
  { new: VR, desc: "()V", args: [], as: "e" },
  call("e", "getOverallStatusMessage", "()Ljava/util/List;", [], "el"),
  { addTo: "el", value: "" },
  call("e", "getOverallStatusMessage", "()Ljava/util/List;"),
  call("re", "addPackageResult", `(${VRD})V`, [ref("e")]),
  ...withWriter("w6", "l6"),
  call("l6", "logMDResultCollectionMessages", LOGMD, [ref("re"), "x.xml", "id"]),
  ...lists("w6"),
  { new: RC, desc: "()V", args: [], as: "ry" },
  { new: VR, desc: "()V", args: [], as: "y" },
  call("y", "getPackageCheckerMessages", "()Ljava/util/List;", [], "yl"),
  { addTo: "yl", value: "not a message" },
  call("ry", "addPackageResult", `(${VRD})V`, [ref("y")]),
  ...withWriter("w4", "l4"),
  call("l4", "logMDResultCollectionMessages", LOGMD, [ref("ry"), "x.xml", "id"]),
  ...lists("w4"),
  // Something that is not a Result in the results list itself.
  { new: RC, desc: "()V", args: [], as: "rz" },
  ...result("rz", { name: "A", passed: true }),
  call("rz", "getPackageResultsCollection", "()Ljava/util/List;", [], "zl"),
  { addTo: "zl", value: "not a result" },
  ...withWriter("w5", "l5"),
  call("l5", "logMDResultCollectionMessages", LOGMD, [ref("rz"), "x.xml", "id"]),
  ...lists("w5"),
]);

console.log(JSON.stringify(scenarios, null, 1));
