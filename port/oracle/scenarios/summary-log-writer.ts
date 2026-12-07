/**
 * Call scenarios for org.adl.logging.SummaryLogWriter and LmsSummaryLogWriter and their writer thread, for
 * oracle/call-oracle.js.
 *
 *   node --experimental-strip-types oracle/scenarios/summary-log-writer.ts > oracle/scenarios/summary-log-writer.json
 *   npm run oracle -- call oracle/scenarios/summary-log-writer.json oracle/golden/summary-log-writer.json
 *
 * As lms-detailed-log-writer.ts: every scenario has its own folder ("files": true), is captured with the wait
 * for the writer thread ("threads": true), gives osName (XMLLogMessageProcessor reads the test home) and runs
 * with the LMS test applet's jars ("archive": "lms"). The clock is pinned, since the summary file's name
 * carries the date. The LogFileGenerator is given its folder with setTestLogFolder, so getLogName makes no
 * folder and copies nothing (log-file-generator.ts covers those). The page is the jsobject double, made the
 * window of the applet registered as "logInterface"; a calls step reads back each writeLogEntry.
 * - SummaryLogWriter: the page and the file; backlogs of 1 to 5 messages before the type 7 (the loop that
 *   drains floor(n / 2) + 1 of them); a second type 7 (NullPointerException on the null backlog); a type 7
 *   with a null name and with no LogFileGenerator; a folder the file cannot be made in (IOException, the
 *   backlog kept); no window (NullPointerException at the page call); a null applet's window; a null message
 *   (the handler throws again, the thread dies); writeToFile, addClosing and closeFile called again after
 *   the close; run() called on the main thread on a writer made without arguments (its formatter made
 *   there); a second writer, which neither starts a thread nor asks for a window, nor keeps the
 *   LogFileGenerator (its createSummaryLogFile fails); a null text first (the handler prints the text local's
 *   ""); a file made by an Lms writer's createSummaryLogFile, which sets the static flag, so the page writer
 *   writes to its own null file.
 * - LmsSummaryLogWriter: both constructors; messages with no file open; the file named "LMS"; addClosing
 *   called directly (written and flushed at once); a null message; the shared thread, either class first.
 * Every threaded scenario ends its writer with a type 8, or with the handler, so no thread is left waiting.
 */
import type { Scenario, Step } from "./messages.ts";

const SLW = "org.adl.logging.SummaryLogWriter";
const LSLW = "org.adl.logging.LmsSummaryLogWriter";
const COL = "org.adl.logging.SummaryLogMessageCollection";
const LFG = "org.adl.logging.LogFileGenerator";
const AL = "org.adl.testsuite.util.AppletList";
const LM = "org.adl.util.LogMessage";
const S = "Ljava/lang/String;";
const LMD = "Lorg/adl/util/LogMessage;";
const LFGD = "Lorg/adl/logging/LogFileGenerator;";
const WIN = "Windows 11";
/** 2009-02-13 18:31:30.123 in New York: "2009-02-13_18.31.30123". */
const CLOCK = "1234567890123";

let seq = 0;
const fresh = (p: string): string => `${p}${seq++}`;
const ref = (r: string): { ref: string } => ({ ref: r });
const path = (name: string): string => "${FILES}\\" + name;

const col: Step = { static: COL, method: "getInstance", desc: `()L${COL.replace(/\./g, "/")};`, as: "c" };
/** A LogMessage (type, text) added to the summary queue. */
function add(type: number, text: string | null): Step[] {
  const m = fresh("m");
  return [{ new: LM, desc: `(I${S})V`, args: [type, text], as: m }, { call: "c", method: "addMessage", desc: `(${LMD})V`, args: [ref(m)] }];
}
const addNull: Step = { call: "c", method: "addMessage", desc: `(${LMD})V`, args: [null] };
const size: Step = { call: "c", method: "getSize", desc: "()I" };
const created: Step = { static: SLW, method: "isLogFileCreated", desc: "()Z" };
const running = (w = "w"): Step => ({ get: w, field: "mTestIsRunning" });
/** An applet registered as "logInterface", and a page made its window. */
const page = (applet: string | null = "a"): Step[] => [
  ...(applet === null ? [] : [{ new: "java.applet.Applet", desc: "()V", args: [], as: applet }, { static: AL, method: "register", desc: `(${S}Ljava/applet/Applet;)V`, args: ["logInterface", ref(applet)] }]),
  { double: "jsobject", answers: [], otherwise: null, as: "p" },
  { window: applet, page: "p" },
];
/** A LogFileGenerator whose folder is the scenario's own (or the one given). */
const generator = (folder = "${FILES}\\"): Step[] => [
  { new: LFG, desc: "()V", as: "g" },
  { call: "g", method: "setTestLogFolder", desc: `(${S})V`, args: [folder] },
];
const writer = (g: string | null = "g", as = "w", cls = SLW): Step => ({ new: cls, desc: `(${LFGD})V`, args: [g === null ? null : ref(g)], as });
const calls: Step = { calls: "p" };

const scenarios: Scenario[] = [];
const scenario = (name: string, steps: Step[]): void => {
  // A call, static or new step always lists its arguments, [] for none (as call-oracle.js reads them).
  const withArgs = [col, ...steps].map((s) => (s.call ?? s.static ?? s.new) !== undefined && s.args === undefined ? { ...s, args: [] } : s);
  scenarios.push({ name, osName: WIN, files: true, threads: true, archive: "lms", clock: CLOCK, steps: withArgs });
};

scenario("page and file: no backlog, then the written messages to both", [
  ...page(),
  ...generator(),
  created,
  writer(),
  running(),
  ...add(7, "first test"),
  created,
  ...add(1, "type 1 & <text>"),
  ...add(2, "type 2"),
  ...add(3, "type 3"),
  ...add(4, "type 4"),
  ...add(5, "type 5"),
  calls,
  ...add(8, "end"),
  running(),
  calls,
  ...add(1, "after the end"),
  size,
  calls,
]);

// Every other type, each in its own scenario: the XML formatter fails on some (type 6 throws
// NullPointerException there), which ends the thread.
for (let t = 0; t <= 27; t++) {
  if (t >= 1 && t <= 5) continue;
  if (t === 7 || t === 8) continue;
  scenario(`type ${t} to the page and the file`, [...page(), ...generator(), writer(), ...add(7, "test"), ...add(t, `type ${t} & <text>`), running(), calls, ...add(8, "end"), running(), size]);
}

for (let n = 1; n <= 5; n++) {
  const backlog: Step[] = [];
  for (let i = 1; i <= n; i++) backlog.push(...add(1 + (i % 3), `backlog ${i} of ${n}`));
  scenario(`backlog of ${n} before the file`, [
    ...page(),
    ...generator(),
    writer(),
    ...backlog,
    calls,
    created,
    ...add(7, "test"),
    created,
    ...add(2, "after the file"),
    ...add(8, "end"),
    running(),
  ]);
}

scenario("second type 7: the backlog is null", [
  ...page(),
  ...generator(),
  writer(),
  ...add(1, "into the backlog"),
  ...add(7, "first"),
  ...add(1, "into the file"),
  ...add(7, "second"),
  running(),
  ...add(1, "never read"),
  size,
  calls,
]);

scenario("type 7 with a null name", [...page(), ...generator(), writer(), ...add(1, "into the backlog"), ...add(7, null), running(), created, calls]);

scenario("type 7 with no LogFileGenerator", [...page(), writer(null), ...add(7, "test"), running(), created]);

scenario("a folder the file cannot be made in: IOException, the backlog kept", [
  ...page(),
  ...generator(path("missing\\")),
  writer(),
  ...add(1, "into the backlog"),
  ...add(7, "test"),
  created,
  ...add(2, "still into the backlog"),
  ...add(8, "end"),
  running(),
  calls,
]);

scenario("no window: the page call is a NullPointerException", [
  { new: "java.applet.Applet", desc: "()V", args: [], as: "a" },
  { static: AL, method: "register", desc: `(${S}Ljava/applet/Applet;)V`, args: ["logInterface", ref("a")] },
  ...generator(),
  writer(),
  ...add(7, "test"),
  ...add(1, "to no page"),
  running(),
  created,
]);

scenario("no applet registered: the null applet's window", [...page(null), ...generator(), writer(), ...add(1, "to the page"), ...add(8, "end"), running(), calls]);

scenario("null message: the handler throws again and the thread dies", [
  ...page(),
  ...generator(),
  writer(),
  ...add(7, "test"),
  ...add(1, "before"),
  addNull,
  running(),
  ...add(1, "never read"),
  size,
  calls,
]);

scenario("after the close: writeToFile, addClosing and closeFile again", [
  ...page(),
  ...generator(),
  writer(),
  ...add(7, "test"),
  ...add(8, "end"),
  ...add(1, "queued"),
  { call: "w", method: "writeToFile", desc: `(${LMD})V`, args: [ref("m" + (seq - 1))] },
  { call: "w", method: "addClosing", desc: "()V" },
  { call: "w", method: "closeFile", desc: "()V" },
  { call: "w", method: "stopLogWritingThread", desc: "()V" },
]);

scenario("run() on the main thread, on a writer made without arguments", [
  { new: SLW, desc: "()V", as: "w" },
  running(),
  ...add(8, "end"),
  { call: "w", method: "run", desc: "()V" },
  running(),
  { new: SLW, desc: "()V", as: "e" },
  ...add(1, "to no page"),
  { call: "e", method: "run", desc: "()V" },
  running("e"),
  ...add(7, "no generator"),
  { new: SLW, desc: "()V", as: "f" },
  { call: "f", method: "run", desc: "()V" },
  running("f"),
  created,
]);

scenario("a second writer: no thread, no window", [
  ...page(),
  ...generator(),
  writer(),
  writer("g", "e"),
  ...add(7, "test"),
  ...add(1, "written once"),
  { call: "e", method: "writeToFile", desc: `(${LMD})V`, args: [ref("m" + (seq - 1))] },
  ...add(8, "end"),
  running(),
  running("e"),
  calls,
]);

scenario("a null text first: the handler prints the text local as it started", [...page(), ...generator(), writer(), ...add(1, null), running(), calls, created]);

scenario("a second writer's createSummaryLogFile: it has no LogFileGenerator", [
  ...page(),
  ...generator(),
  writer(),
  writer("g", "e"),
  { call: "e", method: "createSummaryLogFile", desc: `(${S})V`, args: ["second"] },
  created,
  ...add(8, "end"),
  running(),
]);

scenario("an Lms writer's file sets the static flag for the page writer, whose own file is null", [
  ...page(),
  ...generator(),
  writer(),
  writer("g", "e", LSLW),
  { call: "e", method: "createSummaryLogFile", desc: `(${S})V`, args: ["lms file"] },
  created,
  ...add(1, "to the page, then to no file"),
  running(),
  calls,
  size,
]);

// LmsSummaryLogWriter.

scenario("Lms: the file named LMS, then the written messages", [
  ...generator(),
  writer("g", "w", LSLW),
  running(),
  ...add(7, "ignored name"),
  created,
  ...add(1, "type 1 & <text>"),
  ...add(2, "type 2"),
  ...add(8, "end"),
  running(),
  ...add(1, "after the end"),
  size,
]);

scenario("Lms: a message with no file open is a NullPointerException", [...generator(), writer("g", "w", LSLW), ...add(1, "no file"), running(), ...add(7, "never read"), size, created]);

scenario("Lms: type 7 with no LogFileGenerator", [writer(null, "w", LSLW), ...add(7, "test"), running(), created]);

scenario("Lms: the given writer", [
  { outputStreamWriter: path("given.xml"), as: "o" },
  { new: LSLW, desc: "(Ljava/io/OutputStreamWriter;)V", args: [ref("o")], as: "w" },
  ...add(1, "into the given writer"),
  ...add(2, "type 2"),
  { call: "w", method: "addClosing", desc: "()V" },
  ...add(8, "end"),
  running(),
  created,
]);

scenario("Lms: a null given writer", [{ new: LSLW, desc: "(Ljava/io/OutputStreamWriter;)V", args: [null], as: "w" }, ...add(8, "end"), running()]);

scenario("Lms: null message", [...generator(), writer("g", "w", LSLW), ...add(7, "x"), ...add(1, "before"), addNull, running(), size]);

scenario("shared thread: a SummaryLogWriter first, then an Lms writer", [
  ...page(),
  ...generator(),
  writer(),
  writer("g", "e", LSLW),
  ...add(1, "to the page"),
  ...add(7, "test"),
  ...add(8, "end"),
  running(),
  running("e"),
  calls,
]);

scenario("shared thread: an Lms writer first, then a SummaryLogWriter", [
  ...page(),
  ...generator(),
  writer("g", "w", LSLW),
  writer("g", "e"),
  ...add(7, "test"),
  ...add(1, "into the file"),
  ...add(8, "end"),
  running(),
  running("e"),
  calls,
]);

console.log(JSON.stringify(scenarios, null, 1));
