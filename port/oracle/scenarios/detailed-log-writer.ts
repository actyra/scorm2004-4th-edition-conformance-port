/**
 * Call scenarios for org.adl.logging.DetailedLogWriter and its writer thread, for oracle/call-oracle.js.
 *
 *   node --experimental-strip-types oracle/scenarios/detailed-log-writer.ts > oracle/scenarios/detailed-log-writer.json
 *   npm run oracle -- call oracle/scenarios/detailed-log-writer.json oracle/golden/detailed-log-writer.json
 *
 * Every scenario has its own folder ("files": true, "${FILES}" in paths), so each step records the text the
 * log files gained (UTF-16, decoded), and is captured with the wait for the writer thread ("threads": true):
 * a step's records include what the thread did with the messages the step queued. The java.util.logging
 * records are kept by thread ("main", "DetailedLogWriter"). XMLLogMessageProcessor, built by every
 * constructor, reads the test home through cmd.exe, so every scenario gives osName.
 * - The file constructor: the header, a message of every type that is written (all but 7 and 8; the three
 *   link types twice), the closing on type 8, then a message with no log open (dropped); an empty name (no
 *   file until a type 7); a null name (NullPointerException after the thread is stored, so a later
 *   constructor's message is never written); a second constructor (queues a sublog); names the file system
 *   refuses (a missing folder, "?", a NUL, the folder itself).
 * - Sublogs (type 7): opened in the second writer, back to the first on its type 8; a sublog over an open
 *   one (the first is never closed); a null name.
 * - stopLogWritingThread: the waiting writer keeps writing.
 * - A null message: run()'s outer catch, then the flush, the closing and the close after the loop; the same
 *   with no log open (the flush fails on null).
 * - The OutputStreamWriter constructor: no header; the writer closed by the closing (a write to it after
 *   fails); a writer closed from outside (write, flush and closing fail with "Stream closed"), also before
 *   a null message; a null writer; a second such constructor (its writer left untouched and open).
 * - The methods called directly on an instance made with the no-argument constructor (no thread).
 * - Texts: a surrogate pair and a lone surrogate (U+FFFD in the file), and one longer than the encoder's
 *   8192-byte buffer.
 */
import type { Scenario, Step } from "./messages.ts";

const DLW = "org.adl.logging.DetailedLogWriter";
const COL = "org.adl.logging.DetailedLogMessageCollection";
const LM = "org.adl.util.LogMessage";
const S = "Ljava/lang/String;";
const LMD = "Lorg/adl/util/LogMessage;";
const OSW = "Ljava/io/OutputStreamWriter;";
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
const byName = (name: string | null, as = "d"): Step => ({ new: DLW, desc: `(${S})V`, args: [name], as });
const byWriter = (w: string | null, as = "d"): Step => ({ new: DLW, desc: `(${OSW})V`, args: [w === null ? null : ref(w)], as });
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
  scenarios.push({ name, osName: WIN, files: true, threads: true, steps: withArgs });
};

// Every type the writer formats (all but 7 and 8), the link types 17, 18 and 24 twice.
const written: Step[] = [];
for (let t = 0; t <= 27; t++) if (t !== 7 && t !== 8) written.push(...add(t, `type ${t} & <text>`));
for (const t of [17, 18, 24]) written.push(...add(t, `again ${t}`));
scenario("file log: header, every written type, closing, then nothing open", [
  byName(path("a_DetailedLog.xml")),
  ...state(),
  ...written,
  ...add(8, "close"),
  ...state(),
  ...add(1, "after the close"),
  size,
  ...state(),
]);

scenario("empty name: no file until a sublog", [
  byName(""),
  ...state(),
  ...add(1, "dropped"),
  ...add(7, path("sub.xml")),
  ...add(1, "into the sublog"),
  ...add(8, "close the sublog"),
  ...add(1, "dropped again"),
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

scenario("second constructor queues a sublog", [
  byName(path("main.xml")),
  ...add(1, "into main"),
  byName(path("second.xml"), "e"),
  ...add(2, "into second"),
  ...state(),
  ...state("e"),
  ...add(8, "close second"),
  ...add(3, "into main again"),
  ...add(8, "close main"),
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
    ...add(1, "dropped: the second writer is empty"),
    ...add(8, "close: nothing open"),
    ...add(1, "into main"),
    ...add(8, "close main"),
    ...state(),
  ]);
}

scenario("sublog: second writer, back to the first", [
  byName(path("main.xml")),
  ...add(1, "into main"),
  ...add(7, path("sub.xml")),
  ...state(),
  ...add(2, "into sub"),
  ...add(8, "close sub"),
  ...state(),
  ...add(3, "into main"),
  ...add(8, "close main"),
  ...state(),
]);

scenario("sublog over an open sublog", [
  byName(path("main.xml")),
  ...add(7, path("sub1.xml")),
  ...add(1, "into sub1"),
  ...add(7, path("sub2.xml")),
  ...state(),
  ...add(1, "into sub2"),
  ...add(8, "close sub2"),
  ...add(8, "close main"),
  ...state(),
]);

scenario("sublog with a null name", [
  byName(path("main.xml")),
  ...add(7, null),
  ...state(),
  ...add(1, "dropped"),
  ...add(8, "close: nothing open"),
  ...add(1, "into main"),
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

scenario("null message with no log open: the flush fails on null", [
  byName(path("main.xml")),
  ...add(8, "close"),
  addNull,
  ...state(),
]);

scenario("writer given: no header", [
  { outputStreamWriter: path("given.xml"), as: "w" },
  byWriter("w"),
  ...state(),
  ...add(1, "into given"),
  ...add(8, "close"),
  ...state(),
  // closeFile closed the writer it was given: Stream closed.
  { writeTo: "w", value: "after the close" },
]);

scenario("writer given, closed outside", [
  { outputStreamWriter: path("given.xml"), as: "w" },
  byWriter("w"),
  { closeWriter: "w" },
  ...add(1, "write fails"),
  ...add(8, "closing fails"),
  ...state(),
  ...add(1, "dropped"),
]);

scenario("writer given, closed outside, then a null message", [
  { outputStreamWriter: path("given.xml"), as: "w" },
  byWriter("w"),
  { closeWriter: "w" },
  addNull,
  ...state(),
]);

scenario("writer given: null, then a second writer constructor", [
  byWriter(null),
  ...state(),
  ...add(1, "dropped"),
  { outputStreamWriter: path("unused.xml"), as: "w" },
  byWriter("w", "e"),
  ...state("e"),
  ...add(1, "dropped too"),
  size,
  // The second constructor ignored this writer: still open, and empty until now.
  { writeTo: "w", value: "written by the scenario" },
]);

scenario("no-argument constructor: the methods called directly", [
  { new: DLW, desc: "()V", as: "d" },
  ...state(),
  size,
  { call: "d", method: "initializeDetailedFile", desc: `(${S})${S}`, args: [path("direct.xml")] },
  ...state(),
  { call: "d", method: "addClosing", desc: "()V" },
  { call: "d", method: "closeFile", desc: "()V" },
  { call: "d", method: "closeFile", desc: "()V" },
  { call: "d", method: "addClosing", desc: "()V" },
  ...state(),
  { call: "d", method: "initializeSubLog", desc: `(${S})V`, args: [path("direct-sub.xml")] },
  ...state(),
  { call: "d", method: "initializeSubLog", desc: `(${S})V`, args: [path("direct-sub2.xml")] },
  ...state(),
  { call: "d", method: "closeFile", desc: "()V" },
  ...state(),
  { call: "d", method: "initializeDetailedFile", desc: `(${S})${S}`, args: [path("missing\\x.xml")] },
  ...state(),
  { call: "d", method: "stopLogWritingThread", desc: "()V" },
  ...state(),
]);

scenario("texts: surrogates and a long message", [
  byName(path("main.xml")),
  ...add(1, "pair 😀 lone \ud800 end"),
  ...add(1, "high at the end \ud83d"),
  ...add(1, "x".repeat(9000)),
  ...add(8, "close"),
]);

console.log(JSON.stringify(scenarios, null, 1));
