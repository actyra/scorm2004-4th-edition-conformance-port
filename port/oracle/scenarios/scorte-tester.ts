/**
 * Call scenarios for org.adl.testsuite.rte.sco.SCORTETester, the SCO test's API adapter, and its Timer thread,
 * for oracle/call-oracle.js.
 *
 *   node --experimental-strip-types --no-warnings oracle/scenarios/scorte-tester.ts > oracle/scenarios/scorte-tester.json
 *   npm run oracle -- call oracle/scenarios/scorte-tester.json oracle/golden/scorte-tester.json
 *
 * Every scenario has its own folder ("files": true), is captured with the wait for the writer threads
 * ("threads": true; the tester's constructor starts the SummaryLogWriter, initializeSCOTester the
 * DetailedLogWriter), gives osName (XMLLogMessageProcessor reads the test home), runs with the SCO test pages'
 * jars and pins the clock at 2009-02-13 18:31:30.123 New York (the log names carry the date; the Timer reads
 * the clock). A LogFileGenerator is given the scenario's folder first with setTestLogFolder: the folder is a
 * static, so the tester's own generator names its logs there and makes and copies nothing
 * (log-file-generator.ts covers that). Three jsobject doubles stand for the pages: the window of the applet
 * registered as "logInterface" (the summary writer's), the window of the one registered as "APIImplementation"
 * (launchSCO's), and the root the page hands initializeSCOTester (abortTest, endTest, the Timer); each is
 * called from one thread at a time, so its log of calls has one order. Every scenario ends with a type 8 on
 * each queue (endTest's finally queues the detailed one): it ends the summary writer's thread and closes the
 * detailed log. The DetailedLogWriter thread is left waiting, as in detailed-log-writer.ts: only a message
 * its loop cannot read ends it, and that path is covered there.
 *
 * The Timer (call-oracle.js header): after each step it makes one pass of its loop. A pass before the
 * time-out with no Initialize only sleeps and records nothing; the pass after a clock step past the time-out
 * records the time-out (or, for an asset in a content package, the endTest("true") call).
 *
 * Covered: construction; initializeSCOTester's test name from paths with "/", "\", several dots, no
 * separator, no dot, null, and a second call; validateSCO with a timeout that is not an int, and with a root
 * page missing; the 12 initialization values (short Vectors, a non-String value, comments, objectives and
 * data map in their bracket syntax, and malformed ones); every API method before Initialize, after
 * Terminate, with the wrong argument count, with null and "null" arguments, and on each data model answer
 * the adapter tells apart (0, 401 for cmi., adl. and other names and for a name under four characters, 403,
 * and the rest); endTest's branches (detailed or summary report, an asset never initialized, a SCO in a
 * content package that failed, the root page missing); writeLogEntry; the private helpers the public API
 * cannot reach with every value; the message copy loop of the three setValue...Data methods with
 * MessageCollection filled (nothing in the suite fills it); the Timer: a time-out for a SCO and for an asset in a content package, an
 * asset outside one, Initialize in time, endTest in time, a second launch on the same tester (after
 * Initialize, and after endTest), the period and the start time read once at its
 * start, a negative period, the boundary second, and elapsed seconds past 2^31 narrowed to an int.
 * Not covered: run() called on the main thread (it sleeps there; the port refuses), and two Timers alive at
 * once (validateSCO twice without Initialize; the oracle refuses it, as their records share one name).
 */
import type { Scenario, Step } from "./messages.ts";

const T = "org.adl.testsuite.rte.sco.SCORTETester";
const LFG = "org.adl.logging.LogFileGenerator";
const AL = "org.adl.testsuite.util.AppletList";
const LM = "org.adl.util.LogMessage";
const SUM = "org.adl.logging.SummaryLogMessageCollection";
const DET = "org.adl.logging.DetailedLogMessageCollection";
const S = "Ljava/lang/String;";
const LMD = "Lorg/adl/util/LogMessage;";
const WIN = "Windows 11";
/** 2009-02-13 18:31:30.123 in New York: the start time's second is 30. */
const CLOCK = 1234567890123;
const at = (ms: number): Step => ({ clock: String(ms) });

const ref = (r: string): { ref: string } => ({ ref: r });
let seq = 0;
const fresh = (p: string): string => `${p}${seq++}`;

/** The scenario's folder for the logs, then the pages: "logInterface" (pl), "APIImplementation" (pa), the root (r). */
const prelude = (root = true): Step[] => [
  { new: LFG, desc: "()V", args: [], as: "g" },
  { call: "g", method: "setTestLogFolder", desc: `(${S})V`, args: ["${FILES}\\"] },
  { new: "java.applet.Applet", desc: "()V", args: [], as: "a1" },
  { static: AL, method: "register", desc: `(${S}Ljava/applet/Applet;)V`, args: ["logInterface", ref("a1")] },
  { double: "jsobject", answers: [], otherwise: null, as: "pl" },
  { window: "a1", page: "pl" },
  { new: "java.applet.Applet", desc: "()V", args: [], as: "a2" },
  { static: AL, method: "register", desc: `(${S}Ljava/applet/Applet;)V`, args: ["APIImplementation", ref("a2")] },
  { double: "jsobject", answers: [], otherwise: null, as: "pa" },
  { window: "a2", page: "pa" },
  ...(root ? [{ double: "jsobject", answers: [], otherwise: null, as: "r" } as Step] : []),
];
const make = (home: string | null = "${FILES}"): Step => ({ new: T, desc: `(${S})V`, args: [home], as: "t" });
const call = (method: string, desc: string, args: unknown[] = []): Step => ({ call: "t", method, desc, args });
const init = (path: string | null = "C:/course/sco01.htm", inPackage = false, root: string | null = "r"): Step =>
  call("initializeSCOTester", `(Lnetscape/javascript/JSObject;${S}Z)V`, [root === null ? null : ref(root), path, inPackage]);
const type = (t: string | null): Step => call("setResourceType", `(${S})V`, [t]);
/** The 12 initialization values (SCORTEDriver reads them from the page), with any replaced. */
const VALUES = ["learner-1", "Doe, Jane", "credit", "normal", "launch data", "", "", "", "0.8", "PT1H", "continue,no message", "0.75"];
const vector = (values: unknown[] = VALUES, as = "v"): Step => ({ vector: values, as });
const validate = (timeout: string | null = "5", v = "v", launch: string | null = "sco01.htm"): Step => call("validateSCO", `(${S}${S}Ljava/util/Vector;)V`, [launch, timeout, ref(v)]);
const api = {
  Initialize: (a: string | null = "", ok = true): Step => call("Initialize", `(${S}Z)${S}`, [a, ok]),
  Terminate: (a: string | null = "", ok = true): Step => call("Terminate", `(${S}Z)${S}`, [a, ok]),
  GetValue: (e: string | null, ok = true): Step => call("GetValue", `(${S}Z)${S}`, [e, ok]),
  SetValue: (e: string | null, v: string | null, ok = true): Step => call("SetValue", `(${S}${S}Z)${S}`, [e, v, ok]),
  Commit: (a: string | null = "", ok = true): Step => call("Commit", `(${S}Z)${S}`, [a, ok]),
  GetLastError: (): Step => call("GetLastError", `()${S}`),
  GetErrorString: (c: string | null, ok = true): Step => call("GetErrorString", `(${S}Z)${S}`, [c, ok]),
  GetDiagnostic: (c: string | null, ok = true): Step => call("GetDiagnostic", `(${S}Z)${S}`, [c, ok]),
};
const endTest = (detailed: boolean, checkFinish = true): Step => call("endTest", "(ZZ)V", [detailed, checkFinish]);
const compliant: Step = call("isTestCompliant", "()Z");
const field = (name: string): Step => ({ get: "t", field: name });
const calls = (p: string): Step => ({ calls: p });
/** A type 8 on a queue: the end of that writer's log. */
const endLog = (cls: string): Step[] => {
  const q = fresh("q");
  const m = fresh("m");
  return [
    { static: cls, method: "getInstance", desc: `()L${cls.replace(/\./g, "/")};`, args: [], as: q },
    { new: LM, desc: `(I${S})V`, args: [8, ""], as: m },
    { call: q, method: "addMessage", desc: `(${LMD})V`, args: [ref(m)] },
  ];
};
/** The pages' calls, then both logs ended. */
const finish = (detailedEnded = false, root = true): Step[] => [...(root ? [calls("r")] : []), calls("pa"), calls("pl"), ...(detailedEnded ? [] : endLog(DET)), ...endLog(SUM), calls("pl")];

const scenarios: Scenario[] = [];
const scenario = (name: string, steps: Step[]): void => {
  scenarios.push({ name, osName: WIN, files: true, threads: true, clock: String(CLOCK), steps });
};
/** A tester set up and launched: prelude, constructor, initializeSCOTester, the resource type, validateSCO. */
const launched = (opts: { type?: string | null; inPackage?: boolean; timeout?: string | null; values?: unknown[] } = {}): Step[] => [
  ...prelude(),
  make(),
  init("C:/course/sco01.htm", opts.inPackage ?? false),
  type(opts.type === undefined ? "sco" : opts.type),
  vector(opts.values ?? VALUES),
  validate(opts.timeout === undefined ? "5" : opts.timeout),
];

// ---------------------------------------------------------------- construction and initializeSCOTester
scenario("constructed only: the summary writer started, the fields at their initial values", [
  ...prelude(),
  make(),
  compliant,
  field("mTimeOutPeriod"),
  field("mStartTime"),
  field("mLMSInitializedFlag"),
  call("getStartTime", "()I"),
  call("getTimeOutPeriod", "()I"),
  call("getLMSInitFlag", "()Z"),
  ...finish(),
]);
scenario("constructed with a null home", [...prelude(), make(null), compliant, ...finish()]);
for (const [label, path] of [
  ["a path with /", "C:/course/dir/sco01.htm"],
  ["a path with \\", "C:\\course\\dir\\sco01.htm"],
  ["several dots", "C:/course/my.sco.v2.htm"],
  ["no separator", "sco01.htm"],
  ["a dot in a folder name only", "C:/course.d/sco01"],
  ["no dot", "C:/course/sco01"],
  ["a name that encodes differently", "C:/course/sco 01ü.htm"],
] as const) {
  scenario(`initializeSCOTester: ${label}`, [...prelude(), make(), init(path), field("mLMSInitializedFlag"), call("getLMSInitFlag", "()Z"), ...finish()]);
}
scenario("initializeSCOTester: a null path", [...prelude(), make(), init(null), ...finish()]);
scenario("initializeSCOTester twice: no second type 7, a second detailed writer", [...prelude(), make(), init("C:/course/sco01.htm"), init("C:/course/sco02.htm", true), ...finish()]);

// ---------------------------------------------------------------- validateSCO and the initialization values
scenario("validateSCO: a SCO launched, the start time read", [...launched(), field("mStartTime"), field("mTimeOutPeriod"), calls("pa"), api.Initialize(), endTest(false), ...finish(true)]);
scenario("validateSCO: an asset launched", [...launched({ type: "asset" }), calls("pa"), api.Initialize(), endTest(false), ...finish(true)]);
for (const timeout of ["abc", "", null, "2147483648", " 5"]) {
  scenario(`validateSCO: the timeout ${JSON.stringify(timeout)} is not an int: abortTest`, [...launched({ timeout }), field("mTimeOutPeriod"), ...finish()]);
}
scenario("validateSCO: abortTest with no root page", [...prelude(false), make(), init("C:/course/sco01.htm", false, null), type("sco"), vector(), validate("x"), ...finish(false, false)]);
scenario("validateSCO: no resource type", [...prelude(), make(), init(), vector(), validate(), ...finish()]);
scenario("validateSCO: no APIImplementation window", [
  ...prelude().filter((s) => s.window !== "a2"),
  make(),
  init(),
  type("sco"),
  vector(),
  validate(),
  ...finish(),
]);
scenario("validateSCO: a null Vector", [...prelude(), make(), init(), type("sco"), call("validateSCO", `(${S}${S}Ljava/util/Vector;)V`, ["sco01.htm", "5", null]), ...finish()]);
scenario("validateSCO: five values, then Initialize reads past them", [...launched({ values: VALUES.slice(0, 5) }), api.Initialize(), endTest(false), ...finish(true)]);
scenario("validateSCO: a value that is not a String, then Initialize casts it", [
  ...prelude(),
  { new: LM, desc: `(I${S})V`, args: [1, "not a String"], as: "odd" },
  make(),
  init(),
  type("sco"),
  vector(["learner-1", ref("odd"), ...VALUES.slice(2)]),
  validate(),
  api.Initialize(),
  endTest(false),
  ...finish(true),
]);
scenario("validateSCO: null values, then Initialize", [...launched({ values: VALUES.map((v, i) => (i < 5 || i > 7 ? null : v)) }), api.Initialize(), api.GetValue("cmi.learner_id"), endTest(false), ...finish(true)]);
const withValues = (label: string, i: number, value: string | null): void => {
  const values: (string | null)[] = [...VALUES];
  values[i] = value;
  const read = i === 5 ? "cmi.comments_from_lms._count" : i === 6 ? "cmi.objectives._count" : "adl.data._count";
  scenario(`initialization value ${i}: ${label}`, [...launched({ values }), api.Initialize(), api.GetValue(read), api.GetValue(i === 5 ? "cmi.comments_from_lms.0.comment" : i === 6 ? "cmi.objectives.0.id" : "adl.data.0.id"), api.GetValue(i === 5 ? "cmi.comments_from_lms.1.timestamp" : i === 6 ? "cmi.objectives.1.success_status" : "adl.data.1.id"), endTest(false), ...finish(true)]);
};
withValues("two comments, the second with no timestamp", 5, "[1c]First comment[2l]page 1[3t]2009-02-13T18:31:30[EOC][1c]Second[2l]page 2");
withValues("an empty comment marker skipped", 5, "[1c][2l][3t][EOC][1c]Kept[2l]here[3t]2009-01-01T00:00:00");
withValues("a comment with no location", 5, "[1c]No location");
withValues("a comment part under four characters", 5, "[1c]x[2l]ab");
withValues("a comment with a bad timestamp", 5, "[1c]c[2l]l[3t]yesterday");
withValues("a trailing end marker", 5, "[1c]c[2l]l[3t]2009-01-01T00:00:00[EOC]");
withValues("two objectives, the second with no status", 6, "[4i]obj-1[5c]0.5[6u]passed[EOO][4i]obj-2[5c]0.25");
withValues("an objective with no score", 6, "[4i]obj-1");
withValues("an objective with a bad score", 6, "[4i]obj-1[5c]high[6u]passed");
withValues("an objective with an unknown status", 6, "[4i]obj-1[5c]0.5[6u]maybe");
withValues("two data maps", 7, "[5i]urn:map:1[6a]readWrite[EODM][5i]urn:map:2[6a]readOnly");
withValues("a data map with no access", 7, "[5i]urn:map:1");
withValues("a data map with no id marker", 7, "urn:map:1[6a]readWrite");
withValues("a data map with a bad access", 7, "[5i]urn:map:1[6a]everyone");
scenario("setupDatamapData called directly before any data model", [...prelude(), make(), call("setupDatamapData", `(${S})V`, ["[5i]urn:map:1[6a]readWrite"]), call("setupDatamapData", `(${S})V`, [""]), call("setupDatamapData", `(${S})V`, [null]), ...finish()]);
scenario("initialization values the data model refuses", [
  ...launched({ values: ["", "x".repeat(300), "partial", "fast", "ld", "", "", "", "2", "1 hour", "stop", "-1"] }),
  api.Initialize(),
  api.GetValue("cmi.credit"),
  api.GetValue("cmi.mode"),
  api.GetValue("cmi.scaled_passing_score"),
  api.GetValue("cmi.completion_threshold"),
  endTest(false),
  ...finish(true),
]);

// ---------------------------------------------------------------- the API, a SCO
scenario("a SCO's whole session", [
  ...launched(),
  api.Initialize(),
  field("mLMSInitializedFlag"),
  api.GetValue("cmi.learner_id"),
  api.GetValue("cmi.learner_name"),
  api.GetValue("cmi.launch_data"),
  api.SetValue("cmi.location", "page 3"),
  api.GetValue("cmi.location"),
  api.SetValue("cmi.completion_status", "completed"),
  api.SetValue("cmi.session_time", "PT5M"),
  api.Commit(),
  api.GetLastError(),
  api.GetErrorString("0"),
  api.GetDiagnostic("0"),
  api.Terminate(),
  endTest(false),
  compliant,
  ...finish(true),
]);
scenario("every API call before Initialize", [
  ...launched(),
  api.Terminate(),
  api.GetLastError(),
  api.GetValue("cmi.learner_id"),
  api.GetLastError(),
  api.SetValue("cmi.location", "x"),
  api.GetLastError(),
  api.Commit(),
  api.GetLastError(),
  api.GetErrorString("112"),
  api.GetDiagnostic(""),
  api.Initialize(),
  endTest(false),
  ...finish(true),
]);
scenario("every API call after Terminate", [
  ...launched(),
  api.Initialize(),
  api.Terminate(),
  api.Terminate(),
  api.GetLastError(),
  api.GetValue("cmi.learner_id"),
  api.GetLastError(),
  api.SetValue("cmi.location", "x"),
  api.GetLastError(),
  api.Commit(),
  api.GetLastError(),
  api.Initialize(),
  api.GetLastError(),
  api.GetDiagnostic(""),
  endTest(false),
  ...finish(true),
]);
scenario("Initialize twice", [...launched(), api.Initialize(), api.Initialize(), api.GetLastError(), api.Terminate(), endTest(false), ...finish(true)]);
scenario("every API call with the wrong argument count", [
  ...launched(),
  api.Initialize("", false),
  api.GetLastError(),
  api.Initialize(),
  api.GetValue("cmi.learner_id", false),
  api.GetLastError(),
  api.SetValue("cmi.location", "x", false),
  api.GetLastError(),
  api.Commit("", false),
  api.GetLastError(),
  api.GetErrorString("0", false),
  api.GetDiagnostic("0", false),
  api.Terminate("", false),
  api.GetLastError(),
  api.Terminate(),
  endTest(false),
  ...finish(true),
]);
scenario("null and \"null\" arguments", [
  ...launched(),
  api.Initialize(null),
  api.Initialize("null"),
  api.GetValue(null),
  api.GetValue("null"),
  api.SetValue("cmi.location", null, false),
  api.SetValue(null, "v"),
  api.SetValue("null", "null", false),
  api.Commit(null),
  api.Commit("null"),
  api.GetErrorString(null),
  api.GetErrorString("null"),
  api.GetDiagnostic(null),
  api.GetDiagnostic("null"),
  api.Terminate(null),
  endTest(false),
  ...finish(true),
]);
scenario("SetValue with a null value and the right argument count", [...launched(), api.Initialize(), api.SetValue("cmi.location", null), api.SetValue(null, null), api.Terminate(), endTest(false), ...finish(true)]);
scenario("non-empty arguments to Initialize, Terminate and Commit", [...launched(), api.Initialize("x"), api.Commit("y"), api.Terminate("z"), api.GetLastError(), endTest(false), ...finish(true)]);
scenario("GetValue: each data model answer", [
  ...launched(),
  api.Initialize(),
  api.GetValue("cmi.location"),
  api.GetValue("cmi.exit"),
  api.GetValue("cmi.nothing"),
  api.GetValue("adl.nothing"),
  api.GetValue("abc.def"),
  api.GetValue("ab"),
  api.GetValue(""),
  api.GetValue("cmi.interactions.0.id"),
  api.GetValue("cmi._version"),
  api.GetValue("adl.nav.request"),
  api.GetLastError(),
  endTest(false),
  ...finish(true),
]);
scenario("SetValue: each data model answer", [
  ...launched(),
  api.Initialize(),
  api.SetValue("cmi.learner_id", "x"),
  api.SetValue("cmi.score.scaled", "2"),
  api.SetValue("cmi.nothing", "x"),
  api.SetValue("adl.nothing", "x"),
  api.SetValue("abc.def", "x"),
  api.SetValue("ab", "x"),
  api.SetValue("", "x"),
  api.SetValue("cmi.exit", "logout"),
  api.SetValue("cmi.exit", "suspend"),
  api.SetValue("cmi.location", "logout"),
  api.SetValue("cmi.interactions.0.id", "i1"),
  api.SetValue("adl.nav.request", "continue"),
  api.GetLastError(),
  endTest(false),
  ...finish(true),
]);
scenario("GetErrorString and GetDiagnostic: valid, invalid and empty codes", [
  ...launched(),
  api.Initialize(),
  api.SetValue("cmi.learner_id", "x"),
  api.GetErrorString("404"),
  api.GetErrorString("999"),
  api.GetErrorString(""),
  api.GetDiagnostic("404"),
  api.GetDiagnostic("999"),
  api.GetDiagnostic(""),
  api.GetDiagnostic("abc"),
  endTest(false),
  ...finish(true),
]);
scenario("the API before validateSCO: no data model", [...prelude(), make(), init(), type("sco"), api.GetLastError(), api.GetValue("cmi.learner_id"), api.Initialize(), endTest(false), ...finish(true)]);
scenario("the API before initializeSCOTester: no session", [...prelude(), make(), api.GetLastError(), api.Commit(), ...finish()]);
scenario("the private helpers with every value", [
  ...launched(),
  call("shallProceed", `(${S})Z`, ["Other"]),
  call("shallProceed", `(${S})Z`, ["Commit"]),
  call("checkInitialization", "()Z"),
  call("writeGetValueErrorToLogs", `(${S})V`, ["v"]),
  call("writeSetValueErrorToLogs", `(${S})V`, ["e"]),
  call("writeCurrentErrorAndDiagnosticInfo", "()V"),
  call("setTimeOutPeriod", "(I)V", [7]),
  call("getTimeOutPeriod", "()I"),
  call("setStartTime", "(I)V", [11]),
  call("getStartTime", "()I"),
  call("setLMSInitFlag", "(Z)V", [true]),
  call("getLMSInitFlag", "()Z"),
  call("setValueCommentsFromLMS", `(I${S}${S})V`, [0, "c", "[9x]"]),
  call("setValueObjectiveData", `(I${S}${S})V`, [0, "o", "[9x]"]),
  call("setValueDatamapData", `(I${S}${S})V`, [0, "d", "[9x]"]),
  call("setSCOValue", "(Lorg/adl/datamodels/SCODataManager;)V", [null]),
  endTest(false),
  ...finish(true),
]);

// No ADL class adds to org.adl.util.MessageCollection (decompiled/cfr searched 2026-12-07: only
// SCORM_2004_DM, which pauses it, and SCORTETester import it), so in the suite the three copy loops always
// find it empty. It is public, so the scenario fills it before each call to run the loops as written.
const MC = "org.adl.util.MessageCollection";
const fillMessages = (texts: [number, string | null][]): Step[] => {
  const steps: Step[] = [{ static: MC, method: "getInstance", desc: `()L${MC.replace(/\./g, "/")};`, args: [], as: "mc" }];
  for (const [type, text] of texts) {
    const m = fresh("um");
    steps.push({ new: LM, desc: `(I${S})V`, args: [type, text], as: m }, { call: "mc", method: "add", desc: `(${LMD})V`, args: [ref(m)] });
  }
  return steps;
};
scenario("the setValue...Data methods copy MessageCollection's messages to the detailed log, then clear it", [
  ...launched(),
  api.Initialize(),
  ...fillMessages([[1, "first & <one>"], [4, "second"], [2, null]]),
  call("setValueCommentsFromLMS", `(I${S}${S})V`, [0, "a comment", "[1c]"]),
  { call: "mc", method: "size", desc: "()I", args: [] },
  ...fillMessages([[3, "objective note"]]),
  call("setValueObjectiveData", `(I${S}${S})V`, [0, "obj-1", "[4i]"]),
  { call: "mc", method: "size", desc: "()I", args: [] },
  ...fillMessages([[0, "map note"], [9, "another"]]),
  call("setValueDatamapData", `(I${S}${S})V`, [0, "urn:map:1", "[5i]"]),
  { call: "mc", method: "size", desc: "()I", args: [] },
  api.GetValue("cmi.comments_from_lms.0.comment"),
  api.GetValue("cmi.objectives.0.id"),
  api.GetValue("adl.data.0.id"),
  endTest(false),
  ...finish(true),
]);

// ---------------------------------------------------------------- assets, endTest and writeLogEntry
scenario("an asset that calls Initialize", [...launched({ type: "Asset" }), api.Initialize(), api.Terminate(), endTest(false), ...finish(true)]);
scenario("endTest: an asset never initialized", [...launched({ type: "ASSET" }), endTest(false), compliant, ...finish(true)]);
scenario("endTest: detailed report", [...launched(), api.Initialize(), api.Terminate(), endTest(true), ...finish(true)]);
scenario("endTest: a SCO that never called Terminate", [...launched(), api.Initialize(), endTest(false, true), ...finish(true)]);
scenario("endTest: a SCO that never called Terminate, not checked", [...launched(), api.Initialize(), endTest(false, false), ...finish(true)]);
scenario("endTest: a failed SCO in a content package", [...launched({ inPackage: true }), api.Initialize(), api.SetValue("cmi.learner_id", "x"), endTest(false), compliant, ...finish(true)]);
scenario("endTest: a passing SCO in a content package", [...launched({ inPackage: true }), api.Initialize(), api.Terminate(), endTest(false), compliant, ...finish(true)]);
scenario("endTest: no root page (NullPointerException swallowed, the finally still runs)", [
  ...prelude(false),
  make(),
  init("C:/course/sco01.htm", true, null),
  type("sco"),
  vector(),
  validate(),
  api.Initialize(),
  endTest(false),
  compliant,
  ...finish(true, false),
]);
scenario("endTest before initializeSCOTester", [...prelude(), make(), endTest(false), endTest(true), ...finish(true)]);
scenario("writeLogEntry to each log and to neither", [
  ...prelude(),
  make(),
  init(),
  call("writeLogEntry", `(II${S})V`, [0, 1, "to both"]),
  call("writeLogEntry", `(II${S})V`, [1, 2, "to the detailed log"]),
  call("writeLogEntry", `(II${S})V`, [2, 3, "to the summary log"]),
  call("writeLogEntry", `(II${S})V`, [3, 4, "to neither"]),
  call("writeLogEntry", `(II${S})V`, [1, 1, null]),
  ...finish(),
]);

// ---------------------------------------------------------------- the Timer
scenario("Timer: a SCO times out", [...launched(), at(CLOCK + 5999), at(CLOCK + 6000), calls("r"), api.Initialize(), endTest(false), ...finish(true)]);
scenario("Timer: the boundary second, timeout 0", [...launched({ timeout: "0" }), at(CLOCK + 999), at(CLOCK + 1000), calls("r"), endTest(false), ...finish(true)]);
scenario("Timer: a negative timeout ends at the first pass", [...launched({ timeout: "-1" }), calls("r"), endTest(false), ...finish(true)]);
scenario("Timer: an asset in a content package times out", [...launched({ type: "asset", inPackage: true }), at(CLOCK + 6000), calls("r"), endTest(true), ...finish(true)]);
scenario("Timer: an asset outside a content package times out", [...launched({ type: "asset" }), at(CLOCK + 6000), calls("r"), endTest(false), ...finish(true)]);
scenario("Timer: Initialize in time, then the clock past the time-out", [...launched(), api.Initialize(), at(CLOCK + 60000), calls("r"), api.Terminate(), endTest(false), ...finish(true)]);
scenario("Timer: endTest in time, then the clock past the time-out", [...launched(), endTest(false), at(CLOCK + 60000), calls("r"), ...finish(true)]);
scenario("Timer: the period read once, at its start", [...launched(), { set: "t", field: "mTimeOutPeriod", value: 100 }, call("setTimeOutPeriod", "(I)V", [100]), at(CLOCK + 6000), calls("r"), field("mTimeOutPeriod"), endTest(false), ...finish(true)]);
scenario("Timer: the start time read once, at its start", [...launched(), at(CLOCK + 3000), call("setStartTime", "(I)V", [0]), at(CLOCK + 6000), calls("r"), field("mStartTime"), endTest(false), ...finish(true)]);
scenario("Timer: elapsed seconds past 2^31 wrap negative, no time-out", [...launched(), at(CLOCK + 2147483649000), calls("r"), at(CLOCK + 2147483647000), calls("r"), at(CLOCK + 4294967306000), calls("r"), endTest(false), ...finish(true)]);
scenario("Timer: the clock moved back", [...launched(), at(CLOCK - 60000), calls("r"), at(CLOCK + 6000), calls("r"), endTest(false), ...finish(true)]);
// A second launch on the same tester, as SCORTEDriver launches the next SCO: validateSCO clears the
// initialized flag and launchSCO clears the session, and the new Timer's run() clears mTestComplete.
scenario("Timer: a second launch after Initialize, without endTest: the first Timer has ended, the second times out", [
  ...launched(),
  api.Initialize(),
  api.SetValue("cmi.learner_id", "x"),
  vector(VALUES, "v2"),
  validate("5", "v2", "sco02.htm"),
  calls("pa"),
  at(CLOCK + 6000),
  calls("r"),
  endTest(false),
  ...finish(true),
]);
scenario("Timer: a second launch after endTest: the second Timer runs again and times out", [
  ...launched(),
  api.Initialize(),
  api.SetValue("cmi.learner_id", "x"),
  api.Terminate(),
  endTest(false),
  field("mTestComplete"),
  vector(VALUES, "v2"),
  validate("5", "v2", "sco02.htm"),
  calls("pa"),
  at(CLOCK + 6000),
  calls("r"),
  field("mTestComplete"),
  endTest(false),
  ...finish(true),
]);
scenario("Timer: the start time at second 59", [
  ...prelude(),
  at(CLOCK + 29000),
  make(),
  init(),
  type("sco"),
  vector(),
  validate(),
  field("mStartTime"),
  api.Initialize(),
  endTest(false),
  ...finish(true),
]);

console.log(JSON.stringify(scenarios, null, 1));
