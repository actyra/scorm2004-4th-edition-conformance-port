/**
 * Call scenarios for org.adl.logging.LmsDetailedLogWriter and its writer thread, for oracle/call-oracle.js.
 *
 *   node --experimental-strip-types oracle/scenarios/lms-detailed-log-writer.ts > oracle/scenarios/lms-detailed-log-writer.json
 *   npm run oracle -- call oracle/scenarios/lms-detailed-log-writer.json oracle/golden/lms-detailed-log-writer.json
 *
 * As detailed-log-writer.ts: every scenario has its own folder ("files": true), is captured with the wait for
 * the writer thread ("threads": true), and gives osName (XMLLogMessageProcessor reads the test home). Each
 * runs with the LMS test applet's jars ("archive": "lms"), where the class is used.
 * - The constructor: the header, every written type (all but 7 and 8), the closing on type 8; then a message
 *   to the closed writer, which closeFile() left in its slot, and a second type 8; an empty name (writes and
 *   a type 8 with no log open fail in the catches, then a sublog); a null name (NullPointerException after
 *   the thread is stored); a second constructor (queues a sublog, which replaces the first writer); names
 *   the file system refuses, in the constructor and in a sublog.
 * - Sublogs (type 7): the first writer replaced; a sublog over a sublog; a null name.
 * - stopLogWritingThread: the waiting writer keeps writing.
 * - A null message: run()'s outer catch, then the flush, the closing and the close after the loop; the same
 *   after a type 8 (all three on the closed writer) and with no log open (the flush fails on null).
 * - The shared thread: a DetailedLogWriter first, whose thread opens the Lms writer's sublog its own way; an
 *   Lms writer first, whose thread opens a DetailedLogWriter's sublog its way.
 * - initializeSubLog and closeFile called directly on a second instance (no thread of its own).
 */
import type { Scenario, Step } from "./messages.ts";

const LMS = "org.adl.logging.LmsDetailedLogWriter";
const DLW = "org.adl.logging.DetailedLogWriter";
const COL = "org.adl.logging.DetailedLogMessageCollection";
const LM = "org.adl.util.LogMessage";
const S = "Ljava/lang/String;";
const LMD = "Lorg/adl/util/LogMessage;";
const WIN = "Windows 11";

let seq = 0;
const fresh = (p: string): string => `${p}${seq++}`;
const ref = (r: string): { ref: string } => ({ ref: r });

const col: Step = { static: COL, method: "getInstance", desc: `()L${COL.replace(/\./g, "/")};`, as: "c" };
/** A LogMessage (type, text) added to the detailed queue. */
function add(type: number, text: string | null): Step[] {
  const m = fresh("m");
  return [{ new: LM, desc: `(I${S})V`, args: [type, text], as: m }, { call: "c", method: "addMessage", desc: `(${LMD})V`, args: [ref(m)] }];
}
const addNull: Step = { call: "c", method: "addMessage", desc: `(${LMD})V`, args: [null] };
const size: Step = { call: "c", method: "getSize", desc: "()I" };
const byName = (name: string | null, as = "d", cls = LMS): Step => ({ new: cls, desc: `(${S})V`, args: [name], as });
/** The instance's state: the current writer, the file name, and isRunning(). */
const state = (d = "d"): Step[] => [
  { get: d, field: "mCurrentLogWriter" },
  { get: d, field: "mDetailedFileName" },
  { get: d, field: "mTestIsRunning" },
  { call: d, method: "isRunning", desc: "()Z" },
];
const path = (name: string): string => "${FILES}\\" + name;

const scenarios: Scenario[] = [];
const scenario = (name: string, steps: Step[]): void => {
  // A call, static or new step always lists its arguments, [] for none (as call-oracle.js reads them).
  const withArgs = [col, ...steps].map((s) => (s.call ?? s.static ?? s.new) !== undefined && s.args === undefined ? { ...s, args: [] } : s);
  scenarios.push({ name, osName: WIN, files: true, threads: true, archive: "lms", steps: withArgs });
};

// Every type the writer formats (all but 7 and 8).
const written: Step[] = [];
for (let t = 0; t <= 27; t++) if (t !== 7 && t !== 8) written.push(...add(t, `type ${t} & <text>`));
scenario("file log: header, every written type, closing, then the closed writer", [
  byName(path("a_DetailedLog.xml")),
  ...state(),
  ...written,
  ...add(8, "close"),
  ...state(),
  ...add(1, "to the closed writer"),
  ...add(8, "close again"),
  size,
  ...state(),
]);

scenario("empty name: no log open, then a sublog", [
  byName(""),
  ...state(),
  ...add(1, "no log open"),
  ...add(8, "close with no log open"),
  ...add(7, path("sub.xml")),
  ...add(1, "into the sublog"),
  ...add(8, "close the sublog"),
  ...state(),
]);

scenario("null name: the thread is stored but never started", [
  byName(null),
  byName(path("second.xml"), "e"),
  size,
  ...add(1, "never written"),
  size,
  ...state("e"),
]);

scenario("second constructor queues a sublog over the first log", [
  byName(path("main.xml")),
  ...add(1, "into main"),
  byName(path("second.xml"), "e"),
  ...add(2, "into second"),
  ...state(),
  ...state("e"),
  ...add(8, "close second"),
  ...add(3, "to the closed second"),
  ...state(),
]);

for (const [label, name] of [
  ["a missing folder", path("missing\\a.xml")],
  ["a question mark", path("a?.xml")],
  ["a NUL", path("a\u0000.xml")],
  ["the folder itself", "${FILES}"],
] as const) {
  scenario(`refused name in the constructor: ${label}`, [byName(name), ...state(), ...add(1, "after"), size, ...state()]);
  scenario(`refused name in a sublog: ${label}`, [
    byName(path("main.xml")),
    ...add(7, name),
    ...state(),
    ...add(1, "still into main"),
    ...add(8, "close main"),
    ...state(),
  ]);
}

scenario("sublog over a sublog", [
  byName(path("main.xml")),
  ...add(1, "into main"),
  ...add(7, path("sub1.xml")),
  ...add(1, "into sub1"),
  ...add(7, path("sub2.xml")),
  ...state(),
  ...add(1, "into sub2"),
  ...add(8, "close sub2"),
  ...state(),
]);

scenario("sublog with a null name", [
  byName(path("main.xml")),
  ...add(7, null),
  ...state(),
  ...add(1, "still into main"),
  ...add(8, "close main"),
  ...state(),
]);

scenario("stopLogWritingThread: the writer keeps writing", [
  byName(path("main.xml")),
  { call: "d", method: "stopLogWritingThread", desc: "()V" },
  ...state(),
  ...add(1, "still written"),
  ...add(8, "close"),
  ...state(),
]);

scenario("null message: outer catch, then flush, closing, close", [
  byName(path("main.xml")),
  ...add(1, "before"),
  addNull,
  ...state(),
  ...add(1, "never written"),
  size,
]);

scenario("null message after a close: flush and closing fail on the closed writer", [
  byName(path("main.xml")),
  ...add(8, "close"),
  addNull,
  ...state(),
]);

scenario("null message with no log open: the flush fails on null", [
  byName(""),
  addNull,
  ...state(),
]);

scenario("a DetailedLogWriter first: its thread opens the Lms writer's sublog", [
  byName(path("main.xml"), "d", DLW),
  byName(path("lms.xml"), "e"),
  ...add(1, "into lms"),
  ...state(),
  ...state("e"),
  ...add(8, "close lms"),
  ...add(1, "into main"),
  ...state(),
]);

scenario("an Lms writer first: its thread opens a DetailedLogWriter's sublog", [
  byName(path("main.xml")),
  byName(path("dlw.xml"), "e", DLW),
  ...add(1, "into dlw"),
  ...state(),
  ...state("e"),
  ...add(8, "close dlw"),
  ...add(1, "to the closed dlw"),
  ...state(),
]);

scenario("initializeSubLog and closeFile called directly on a second instance", [
  byName(path("main.xml")),
  byName(path("queued.xml"), "e"),
  ...state("e"),
  { call: "e", method: "initializeSubLog", desc: `(${S})V`, args: [path("direct.xml")] },
  ...state("e"),
  { call: "e", method: "closeFile", desc: "()V" },
  { call: "e", method: "closeFile", desc: "()V" },
  { call: "e", method: "addClosing", desc: "()V" },
  ...state("e"),
  ...add(1, "into the thread's log"),
  ...add(8, "close it"),
  ...state(),
]);

console.log(JSON.stringify(scenarios, null, 1));
