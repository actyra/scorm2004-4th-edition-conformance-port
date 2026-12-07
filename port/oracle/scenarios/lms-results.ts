/**
 * Call scenarios for LMSTestCase, the LMS util classes Results and FailedResult, and the validator's
 * ResultCollection, for oracle/call-oracle.js.
 *
 *   node --experimental-strip-types oracle/scenarios/lms-results.ts > oracle/scenarios/lms-results.json
 *   npm run oracle -- call oracle/scenarios/lms-results.json oracle/golden/lms-results.json
 *
 * The LMS classes run with the LMS test applet's jars ("archive": "lms"); ResultCollection with the default
 * list, which has adlvalidator.jar. The map an LMSTestCase reads is a Hashtable and its list a Vector (both
 * a java.util.Map and List), as the scenario steps can build them.
 * - LMSTestCase: the no-argument constructor (null map and list); three activities walked by
 *   getCurrentUserInstructions past the end and reset; every instructions key, present and missing, and a
 *   null key; an empty list; a null name; a null map and list given; an element that is not an Activity and
 *   a map value that is not a String (ClassCastException); the index stepped past Integer.MAX_VALUE.
 * - Results: an empty list (the last-result getters ask for index -1); results added and read by index and
 *   last, out of range on both sides; the iterator and the list itself; a null result.
 * - FailedResult: the code "-999", the message, Result's defaults; a null message.
 * - ResultCollection: an empty collection; results found by name (the first of two with one name, checked
 *   with same steps), not found (a new Result on every call), a null name asked for; a result without a name
 *   before and after a match; isAllCheckerPassed stopping at the first failure before a null result.
 * - Both lists also get something that is not a Result, through the list the class hands out ("addTo"
 *   steps): the getters that cast it throw ClassCastException.
 */
import type { Scenario, Step } from "./messages.ts";

const S = "Ljava/lang/String;";
const TC = "org.adl.testsuite.rte.lms.testcase.LMSTestCase";
const ACT = "org.adl.testsuite.rte.lms.testcase.Activity";
const LR = "org.adl.testsuite.rte.lms.util.Result";
const LRD = "Lorg/adl/testsuite/rte/lms/util/Result;";
const RS = "org.adl.testsuite.rte.lms.util.Results";
const FR = "org.adl.testsuite.rte.lms.util.FailedResult";
const VR = "org.adl.validator.util.Result";
const VRD = "Lorg/adl/validator/util/Result;";
const RC = "org.adl.validator.util.ResultCollection";
const DLMC = "org.adl.logging.DetailedLogMessageCollection";
const LM = "org.adl.util.LogMessage";
const ACT5 = `(${S}${S}${S}Ljava/util/List;${S})V`;
const TC3 = `(${S}Ljava/util/Map;Ljava/util/List;)V`;

const call = (ref: string, method: string, desc: string, args: unknown[] = [], as?: string): Step => (as === undefined ? { call: ref, method, desc, args } : { call: ref, method, desc, args, as });
const ref = (r: string): { ref: string } => ({ ref: r });

/** Every getter of an LMSTestCase that does not move it, and its fields. */
const look = (t: string): Step[] => [
  call(t, "getName", `()${S}`),
  call(t, "getActivityName", `()${S}`),
  call(t, "getUIQuestionsKey", `()${S}`),
  call(t, "getUIAnswers", `()${S}`),
  call(t, "getCommandsKey", "()Ljava/util/Iterator;"),
  call(t, "isDone", "()Z"),
  { get: t, field: "mIndex" },
  { get: t, field: "mDone" },
];
const instructions = (t: string): Step[] => [
  call(t, "getInstructionsUIR", `()${S}`),
  call(t, "getInstructionsStart", `()${S}`),
  call(t, "getInstructionsPurpose", `()${S}`),
  call(t, "getInstructionsRTDInit", `()${S}`),
  call(t, "getInstructionsSeqInfo", `()${S}`),
  call(t, "getInstructionsTestType", `()${S}`),
  call(t, "getInstructionsEnd", `()${S}`),
];
const next = (t: string): Step => call(t, "getCurrentUserInstructions", `()${S}`);

const scenarios: Scenario[] = [];
const lms = (name: string, steps: Step[]): void => {
  scenarios.push({ name, archive: "lms", steps });
};

lms("LMSTestCase: the no-argument constructor", [
  { new: TC, desc: "()V", args: [], as: "t" },
  { get: "t", field: "mAct" },
  { get: "t", field: "mName" },
  { get: "t", field: "mActivities" },
  { get: "t", field: "mInstructionsKey" },
  ...look("t"),
  ...instructions("t"),
  call("t", "getKey", `(${S})${S}`, ["start"]),
  next("t"),
  call("t", "resetState", "()V"),
  { get: "t", field: "mIndex" },
  { get: "t", field: "mDone" },
  call("t", "setIsDone", "()V"),
  call("t", "isDone", "()Z"),
]);

// Three activities: the first with the detailed log queue as its command list (a LinkedList, which the
// replay can iterate), the others with null lists.
lms("LMSTestCase: three activities walked past the end, then reset", [
  { static: DLMC, method: "getInstance", desc: `()L${DLMC.replace(/\./g, "/")};`, args: [], as: "dc" },
  { get: "dc", field: "mMessages", as: "l" },
  { new: LM, desc: `(I${S})V`, args: [1, "cmd"], as: "m" },
  call("dc", "addMessage", "(Lorg/adl/util/LogMessage;)V", [ref("m")]),
  { new: ACT, desc: ACT5, args: ["Act 1", "Q1", "A1", ref("l"), "Do 1"], as: "a1" },
  { new: ACT, desc: ACT5, args: ["Act 2", "Q2", "A2", null, "Do 2"], as: "a2" },
  { new: ACT, desc: ACT5, args: ["Act 3", null, "", null, null], as: "a3" },
  { vector: [ref("a1"), ref("a2"), ref("a3")], as: "v" },
  { hashtable: [["UserInterAct", "uir"], ["start", "go"], ["purpose", "why"], ["RTDInit", "init"], ["seqInfo", "seq"], ["TT", "type"], ["other", "x"]], as: "h" },
  { new: TC, desc: TC3, args: ["Case A", ref("h"), ref("v")], as: "t" },
  ...instructions("t"),
  call("t", "getKey", `(${S})${S}`, ["other"]),
  call("t", "getKey", `(${S})${S}`, ["missing"]),
  call("t", "getKey", `(${S})${S}`, [""]),
  call("t", "getKey", `(${S})${S}`, [null]),
  ...look("t"),
  next("t"),
  ...look("t"),
  next("t"),
  ...look("t"),
  next("t"),
  ...look("t"),
  next("t"),
  ...look("t"),
  call("t", "setIsDone", "()V"),
  call("t", "resetState", "()V"),
  ...look("t"),
  call("t", "setIsDone", "()V"),
  ...look("t"),
  next("t"),
  ...look("t"),
]);

lms("LMSTestCase: an empty list and a null name", [
  { vector: [], as: "v" },
  { hashtable: [], as: "h" },
  { new: TC, desc: TC3, args: [null, ref("h"), ref("v")], as: "t" },
  ...look("t"),
  ...instructions("t"),
  next("t"),
  ...look("t"),
  call("t", "resetState", "()V"),
  ...look("t"),
]);

lms("LMSTestCase: a null map and list", [
  { new: TC, desc: TC3, args: ["n", null, null], as: "t" },
  { hashtable: [], as: "h" },
  { new: TC, desc: TC3, args: ["n", ref("h"), null], as: "u" },
  { vector: [], as: "v" },
  { new: TC, desc: TC3, args: ["n", null, ref("v")], as: "w" },
  ...look("w"),
  call("w", "getInstructionsStart", `()${S}`),
]);

lms("LMSTestCase: values of the wrong type", [
  { new: ACT, desc: ACT5, args: ["Act", "Q", "A", null, "Do"], as: "a" },
  { vector: ["not an activity"], as: "v1" },
  { hashtable: [], as: "h1" },
  { new: TC, desc: TC3, args: ["bad list", ref("h1"), ref("v1")], as: "t1" },
  { vector: [ref("a"), "second"], as: "v2" },
  { new: TC, desc: TC3, args: ["bad second", ref("h1"), ref("v2")], as: "t2" },
  ...look("t2"),
  next("t2"),
  ...look("t2"),
  { hashtable: [["start", ref("a")], ["end", "fine"]], as: "h3" },
  { vector: [ref("a")], as: "v3" },
  { new: TC, desc: TC3, args: ["bad map", ref("h3"), ref("v3")], as: "t3" },
  call("t3", "getInstructionsStart", `()${S}`),
  call("t3", "getInstructionsEnd", `()${S}`),
]);

lms("LMSTestCase: the index past Integer.MAX_VALUE", [
  { new: ACT, desc: ACT5, args: ["Act", "Q", "A", null, "Do"], as: "a" },
  { vector: [ref("a")], as: "v" },
  { hashtable: [], as: "h" },
  { new: TC, desc: TC3, args: ["wrap", ref("h"), ref("v")], as: "t" },
  { set: "t", field: "mIndex", value: 2147483646 },
  next("t"),
  ...look("t"),
  next("t"),
  ...look("t"),
  next("t"),
  ...look("t"),
  { set: "t", field: "mIndex", value: -1 },
  { set: "t", field: "mDone", value: false },
  next("t"),
  ...look("t"),
]);

const lastAndIndex = (r: string): Step[] => [
  call(r, "getResultsValue", `()${S}`),
  call(r, "getResultsErrorCode", `()${S}`),
  call(r, "getResultsValue", `(I)${S}`, [0]),
  call(r, "getResultsErrorCode", `(I)${S}`, [0]),
  call(r, "getResult", `(I)${LRD}`, [0]),
  call(r, "getResults", "()Ljava/util/List;"),
  call(r, "iterator", "()Ljava/util/Iterator;"),
];
lms("Results: empty, then results added and read", [
  { new: RS, desc: "()V", args: [], as: "r" },
  ...lastAndIndex("r"),
  { new: LR, desc: `(${S}${S})V`, args: ["true", "0"], as: "r1" },
  call("r", "addResult", `(${LRD})V`, [ref("r1")]),
  ...lastAndIndex("r"),
  { new: FR, desc: `(${S})V`, args: ["boom"], as: "f" },
  call("r", "addResult", `(${LRD})V`, [ref("f")]),
  ...lastAndIndex("r"),
  { new: LR, desc: `(${S}${S}${S})V`, args: ["v3", "301", "SetValue"], as: "r3" },
  call("r", "addResult", `(${LRD})V`, [ref("r3")]),
  ...lastAndIndex("r"),
  call("r", "getResultsValue", `(I)${S}`, [1]),
  call("r", "getResultsErrorCode", `(I)${S}`, [1]),
  call("r", "getResultsValue", `(I)${S}`, [2]),
  call("r", "getResultsErrorCode", `(I)${S}`, [2]),
  call("r", "getResult", `(I)${LRD}`, [1], "g1"),
  { same: ["g1", "f"] },
  call("r", "getResult", `(I)${LRD}`, [2], "g2"),
  { same: ["g2", "r3"] },
  call("r", "getResult", `(I)${LRD}`, [3]),
  call("r", "getResult", `(I)${LRD}`, [-1]),
  call("r", "getResultsValue", `(I)${S}`, [3]),
  call("r", "getResultsErrorCode", `(I)${S}`, [-2]),
  call("r", "getResults", "()Ljava/util/List;", [], "list"),
  { get: "r", field: "mResults", as: "field" },
  { same: ["list", "field"] },
  // Something that is not a Result, put in through the list getResults() hands out.
  { addTo: "list", value: "not a result" },
  call("r", "getResult", `(I)${LRD}`, [3]),
  call("r", "getResultsValue", `()${S}`),
  call("r", "getResultsErrorCode", `()${S}`),
  call("r", "getResultsValue", `(I)${S}`, [3]),
  call("r", "getResultsErrorCode", `(I)${S}`, [3]),
  call("r", "getResultsValue", `(I)${S}`, [2]),
  call("r", "iterator", "()Ljava/util/Iterator;"),
]);

lms("Results: a null result", [
  { new: RS, desc: "()V", args: [], as: "r" },
  { new: LR, desc: "()V", args: [], as: "r0" },
  call("r", "addResult", `(${LRD})V`, [ref("r0")]),
  call("r", "addResult", `(${LRD})V`, [null]),
  call("r", "getResult", `(I)${LRD}`, [1]),
  call("r", "getResultsValue", `()${S}`),
  call("r", "getResultsErrorCode", `()${S}`),
  call("r", "getResultsValue", `(I)${S}`, [1]),
  call("r", "getResultsErrorCode", `(I)${S}`, [1]),
  call("r", "getResultsValue", `(I)${S}`, [0]),
  call("r", "getResultsErrorCode", `(I)${S}`, [0]),
  call("r", "iterator", "()Ljava/util/Iterator;"),
  call("r", "getResults", "()Ljava/util/List;"),
]);

const failed = (f: string): Step[] => [
  call(f, "getMessage", `()${S}`),
  call(f, "getValue", `()${S}`),
  call(f, "getErrorCode", `()${S}`),
  call(f, "getType", `()${S}`),
  call(f, "getIndex", "()I"),
  { get: f, field: "failureMessage" },
  { get: f, field: "mValue" },
  { get: f, field: "mErrorCode" },
  { get: f, field: "mType" },
  { get: f, field: "mIndex" },
];
lms("FailedResult: the code, the message and Result's defaults", [
  { new: FR, desc: `(${S})V`, args: ["the call failed"], as: "f" },
  ...failed("f"),
  { new: FR, desc: `(${S})V`, args: [null], as: "g" },
  ...failed("g"),
  { new: FR, desc: `(${S})V`, args: [""], as: "h" },
  ...failed("h"),
]);

/** A validator Result with a checker name (null: none set) and whether it passed. */
const vr = (as: string, name: string | null, passed: boolean): Step[] => [
  { new: VR, desc: "()V", args: [], as },
  ...(name === null ? [] : [call(as, "setPackageCheckerName", `(${S})V`, [name])]),
  call(as, "setPackageCheckerPassed", "(Z)V", [passed]),
];
const find = (c: string, name: string | null, as: string): Step[] => [
  call(c, "getPackageResult", `(${S})${VRD}`, [name], as),
  call(as, "getPackageCheckerName", `()${S}`),
  call(as, "isPackageCheckerPassed", "()Z"),
];
scenarios.push({
  name: "ResultCollection: found by name, not found, no name, all passed",
  steps: [
    { new: RC, desc: "()V", args: [], as: "c" },
    call("c", "getPackageResultsCollection", "()Ljava/util/List;"),
    call("c", "isAllCheckerPassed", "()Z"),
    ...find("c", "A", "e1"),
    ...find("c", "A", "e2"),
    { same: ["e1", "e2"] },
    ...vr("a1", "A", true),
    ...vr("b", "B", false),
    ...vr("a2", "A", true),
    call("c", "addPackageResult", `(${VRD})V`, [ref("a1")]),
    call("c", "isAllCheckerPassed", "()Z"),
    call("c", "addPackageResult", `(${VRD})V`, [ref("b")]),
    call("c", "isAllCheckerPassed", "()Z"),
    call("c", "addPackageResult", `(${VRD})V`, [ref("a2")]),
    ...find("c", "A", "fa"),
    { same: ["fa", "a1"] },
    { same: ["fa", "a2"] },
    ...find("c", "B", "fb"),
    { same: ["fb", "b"] },
    ...find("c", "C", "fc"),
    { same: ["fc", "a1"] },
    ...find("c", null, "fn"),
    ...find("c", "a", "fl"),
    ...vr("none", null, false),
    call("c", "addPackageResult", `(${VRD})V`, [ref("none")]),
    ...find("c", "B", "fb2"),
    { same: ["fb2", "b"] },
    call("c", "getPackageResult", `(${S})${VRD}`, ["C"]),
    call("c", "getPackageResult", `(${S})${VRD}`, [null]),
    call("c", "isAllCheckerPassed", "()Z"),
    call("c", "getPackageResultsCollection", "()Ljava/util/List;", [], "l"),
    { get: "c", field: "mPackageResultsCollection", as: "lf" },
    { same: ["l", "lf"] },
  ],
});
scenarios.push({
  name: "ResultCollection: a result without a name first, and a null result",
  steps: [
    { new: RC, desc: "()V", args: [], as: "c" },
    ...vr("none", null, true),
    call("c", "addPackageResult", `(${VRD})V`, [ref("none")]),
    call("c", "isAllCheckerPassed", "()Z"),
    call("c", "getPackageResult", `(${S})${VRD}`, ["A"]),
    { new: RC, desc: "()V", args: [], as: "d" },
    ...vr("ok", "OK", true),
    ...vr("bad", "BAD", false),
    call("d", "addPackageResult", `(${VRD})V`, [ref("ok")]),
    call("d", "addPackageResult", `(${VRD})V`, [null]),
    call("d", "isAllCheckerPassed", "()Z"),
    ...find("d", "OK", "fo"),
    { same: ["fo", "ok"] },
    call("d", "getPackageResult", `(${S})${VRD}`, ["BAD"]),
    { new: RC, desc: "()V", args: [], as: "e" },
    call("e", "addPackageResult", `(${VRD})V`, [ref("bad")]),
    call("e", "addPackageResult", `(${VRD})V`, [null]),
    call("e", "isAllCheckerPassed", "()Z"),
    call("e", "getPackageResultsCollection", "()Ljava/util/List;"),
    // Something that is not a Result, put in through the list getPackageResultsCollection() hands out.
    { new: RC, desc: "()V", args: [], as: "x" },
    call("x", "getPackageResultsCollection", "()Ljava/util/List;", [], "xl"),
    { addTo: "xl", value: "not a result" },
    call("x", "getPackageResult", `(${S})${VRD}`, ["A"]),
    call("x", "isAllCheckerPassed", "()Z"),
    { new: RC, desc: "()V", args: [], as: "y" },
    call("y", "addPackageResult", `(${VRD})V`, [ref("ok")]),
    call("y", "getPackageResultsCollection", "()Ljava/util/List;", [], "yl"),
    { addTo: "yl", value: { ref: "bad" } },
    { addTo: "yl", value: "after the failure" },
    call("y", "isAllCheckerPassed", "()Z"),
    ...find("y", "OK", "fy"),
    call("y", "getPackageResult", `(${S})${VRD}`, ["BAD"]),
    call("y", "getPackageResult", `(${S})${VRD}`, ["missing"]),
  ],
});

console.log(JSON.stringify(scenarios, null, 1));
