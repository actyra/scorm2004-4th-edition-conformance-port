/**
 * Call scenarios for org.adl.logging.CurrentDetailedLog, for oracle/call-oracle.js, with the LMS test applet's
 * jars ("archive": "lms"; LMSTestDriver.viewLog is its caller). Each scenario has its own folder ("files":
 * true), whose currentLog.xml the steps record as it is written, and gives osName (XMLLogMessageProcessor
 * reads the test home).
 *
 *   node --experimental-strip-types oracle/scenarios/current-detailed-log.ts > oracle/scenarios/current-detailed-log.json
 *   npm run oracle -- call oracle/scenarios/current-detailed-log.json oracle/golden/current-detailed-log.json
 *
 * The list viewLog reads is the detailed message queue itself (DetailedLogMessageCollection's mMessages, a
 * LinkedList), filled with addMessage, as the LMS driver passes it. No writer thread runs, so nothing drains it.
 * - Each type alone, in a file of its own (types 6 and 8 have no name in XMLMessageFormatter's msgTypes, and
 *   the null name throws NullPointerException there); several messages with a type 7 among them (left out);
 *   an empty queue; two views of one queue, the second over the first file.
 * - A folder that does not exist: the IOException is caught and the path still returned.
 * - Failures: a null list, a null message, something that is not a LogMessage (put in with an addTo step).
 */
import type { Scenario, Step } from "./messages.ts";

const CDL = "org.adl.logging.CurrentDetailedLog";
const COL = "org.adl.logging.DetailedLogMessageCollection";
const LM = "org.adl.util.LogMessage";
const S = "Ljava/lang/String;";
const LMD = "Lorg/adl/util/LogMessage;";
const LL = "Ljava/util/LinkedList;";
const WIN = "Windows 11";

let seq = 0;
const fresh = (p: string): string => `${p}${seq++}`;

const queue: Step[] = [
  { static: COL, method: "getInstance", desc: `()L${COL.replace(/\./g, "/")};`, args: [], as: "c" },
  { get: "c", field: "mMessages", as: "q" },
];
/** A LogMessage (type, text[, test ID]) added to the queue. */
function add(type: number, text: string | null, id?: string): Step[] {
  const m = fresh("m");
  const make: Step = id === undefined ? { new: LM, desc: `(I${S})V`, args: [type, text], as: m } : { new: LM, desc: `(I${S}${S})V`, args: [type, text, id], as: m };
  return [make, { call: "c", method: "addMessage", desc: `(${LMD})V`, args: [{ ref: m }] }];
}
const view = (folder: string | null, list: { ref: string } | null = { ref: "q" }, v = "v"): Step => ({ call: v, method: "viewLog", desc: `(${S}${LL})${S}`, args: [folder, list] });
const make = (v = "v"): Step => ({ new: CDL, desc: "()V", args: [], as: v });

const scenarios: Scenario[] = [];
const scenario = (name: string, steps: Step[]): void => {
  scenarios.push({ name, osName: WIN, files: true, archive: "lms", steps: [...queue, ...steps] });
};

scenario("each type alone, one file each", [
  make(),
  { get: "v", field: "proc" },
  // Each message has a test ID: the formatter puts it into types 16, 17, 18, 19 and 24.
  ...Array.from({ length: 27 }, (_, t): Step[] => [
    ...add(t, `message of type ${t}`, `ID-${t}`),
    view("${FILES}\\t" + t + "-"),
    { call: "c", method: "getMessage", desc: `()${LMD}`, args: [] },
  ]).flat(),
]);

scenario("an empty queue, and two views of one queue", [
  make(),
  view("${FILES}\\"),
  ...add(0, "one"),
  ...add(7, "a sublog, left out", "sub.xml"),
  ...add(3, "three", "RTE-3"),
  ...add(9, "<HR>"),
  make("w"),
  view("${FILES}\\", { ref: "q" }, "w"),
  view("${FILES}\\again-", { ref: "q" }, "w"),
  // A forward slash, which File turns into a backslash in the path returned.
  view("${FILES}/fwd-", { ref: "q" }, "w"),
]);

scenario("a folder that does not exist", [
  ...add(0, "kept"),
  make(),
  view("${FILES}\\missing\\"),
  view("${FILES}\\"),
]);

scenario("failures: a null list, a null message, a message of another class", [
  make(),
  view("${FILES}\\", null),
  ...add(0, "before the null"),
  { call: "c", method: "addMessage", desc: `(${LMD})V`, args: [null] },
  ...add(0, "after the null"),
  view("${FILES}\\a-"),
  { call: "c", method: "getMessage", desc: `()${LMD}`, args: [] },
  { call: "c", method: "getMessage", desc: `()${LMD}`, args: [] },
  { call: "c", method: "getMessage", desc: `()${LMD}`, args: [] },
  ...add(1, "before the string"),
  { addTo: "q", value: "not a message" },
  ...add(7, "a type 7 after it"),
  view("${FILES}\\b-"),
]);

console.log(JSON.stringify(scenarios, null, 1));
