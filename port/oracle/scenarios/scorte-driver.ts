/**
 * Call scenarios for org.adl.testsuite.rte.sco.SCORTEDriver, the SCO test page's applet, and its four
 * PrivilegedAction classes, for oracle/call-oracle.js.
 *
 *   node --experimental-strip-types --no-warnings oracle/scenarios/scorte-driver.ts > oracle/scenarios/scorte-driver.json
 *   npm run oracle -- call oracle/scenarios/scorte-driver.json oracle/golden/scorte-driver.json
 *
 * As scorte-tester.ts: every scenario has its own folder ("files": true), waits for the writer threads
 * ("threads": true), gives osName, runs with the SCO test pages' jars and pins the clock at 2009-02-13
 * 18:31:30.123 New York; a LogFileGenerator is given the scenario's folder first (setTestLogFolder), so the
 * tester's logs are named there. The driver is made with its no-argument constructor and set up with init(),
 * as the page's applet tag does: its window (getWindow(this)) is the root page double "r", and init registers
 * the driver as "APIImplementation", so the tester's launchSCO calls that same page. An Applet registered as
 * "logInterface" has the page "pl" (the summary writer's).
 *
 * init() reads the test home from SCORM4ED_TS10ST_HOME through cmd.exe, and LogConfig reads
 * <home>\config\adllog.properties. The scenarios run with that variable naming a folder that does not exist
 * (C:\zz-port-missing-home), so both sides take LogConfig's missing-file path (its FileNotFoundException on
 * System.out); with the oracle's own test home, the oracle would read the shipped file, which the replay's
 * file system does not hold. Logging is captured at Level.ALL either way (oracle/jjs/harness.js).
 *
 * start() spins until "logInterface" is registered; every scenario that calls it has registered it first.
 *
 * Covered: construction and init; start; the applet info and parameter info; setTestIDInfo (and nulls);
 * startTest with one SCO, a list (the "|" in each name made ","), null and a name with "|" and no ","; a second
 * and a third startTest with a list (past its end: ArrayIndexOutOfBoundsException), and with one SCO; one SCO
 * after a list (the list's array kept); endTest's three arms (more SCOs with and without step4, no more SCOs: the
 * summary log ended and showCheck), and its second and third flags differing each way; every API method through
 * the driver, before startTest (NullPointerException after "entering") and after, with its flag true and false;
 * abortSCOTest;
 * the resource type and the content package flag passed to the tester; checkDurationType and
 * checkTimeSpanType; doWriteLogEntry before the tester exists (made then) and after, with numbers that do not
 * parse; doFileOutput and doFileInput: pieces, "|", empty pieces, an empty text, only commas, a name not ending
 * in ".txt" (".dat", ".TXT"), a missing folder, the empty path, null, blank lines, "\r" and "\r\n" endings, no
 * last ending, non-ASCII text; the Timer through the driver (a time-out); every method before init, where
 * mLogger is null.
 */
import type { Scenario, Step } from "./messages.ts";

const D = "org.adl.testsuite.rte.sco.SCORTEDriver";
const LFG = "org.adl.logging.LogFileGenerator";
const AL = "org.adl.testsuite.util.AppletList";
const LM = "org.adl.util.LogMessage";
const SUM = "org.adl.logging.SummaryLogMessageCollection";
const DET = "org.adl.logging.DetailedLogMessageCollection";
const TSD = "org.adl.testsuite.util.TestSubjectData";
const S = "Ljava/lang/String;";
const LMD = "Lorg/adl/util/LogMessage;";
const WIN = "Windows 11";
const HOME = "C:\\zz-port-missing-home";
/** 2009-02-13 18:31:30.123 in New York. */
const CLOCK = 1234567890123;
const at = (ms: number): Step => ({ clock: String(ms) });

const ref = (r: string): { ref: string } => ({ ref: r });
let seq = 0;
const fresh = (p: string): string => `${p}${seq++}`;

/** The scenario's folder for the logs, the "logInterface" applet and its page, the driver "d" and its page "r". */
const prelude = (logInterface = true): Step[] => [
  { new: LFG, desc: "()V", args: [], as: "g" },
  { call: "g", method: "setTestLogFolder", desc: `(${S})V`, args: ["${FILES}\\"] },
  ...(logInterface
    ? [
        { new: "java.applet.Applet", desc: "()V", args: [], as: "a1" } as Step,
        { static: AL, method: "register", desc: `(${S}Ljava/applet/Applet;)V`, args: ["logInterface", ref("a1")] } as Step,
        { double: "jsobject", answers: [], otherwise: null, as: "pl" } as Step,
        { window: "a1", page: "pl" } as Step,
      ]
    : []),
  { new: D, desc: "()V", args: [], as: "d" },
  { double: "jsobject", answers: [], otherwise: null, as: "r" },
  { window: "d", page: "r" },
];
const call = (method: string, desc: string, args: unknown[] = []): Step => ({ call: "d", method, desc, args });
const init: Step = call("init", "()V");
const start: Step = call("start", "()V");
/** The 12 initialization values the page passes. */
const VALUES = ["learner-1", "Doe, Jane", "credit", "normal", "launch data", "", "", "", "0.8", "PT1H", "continue,no message", "0.75"];
const startTest = (list: string | null, timeout: string | null = "5", values: (string | null)[] = VALUES): Step =>
  call("startTest", `(${S.repeat(14)})V`, [list, timeout, ...values]);
const endTest = (a: boolean, b: boolean, c: boolean): Step => call("endTest", "(ZZZ)V", [a, b, c]);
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
const compliant: Step = call("isTestCompliant", "()Z");
/** The elements the 12 initialization values set (all but the comments, objectives and adl.data), read back. */
const readValues = (): Step[] =>
  ["cmi.learner_id", "cmi.learner_name", "cmi.credit", "cmi.mode", "cmi.launch_data", "cmi.scaled_passing_score", "cmi.max_time_allowed", "cmi.time_limit_action", "cmi.completion_threshold"].map((e) => api.GetValue(e));
const field = (name: string, as?: string): Step => ({ get: "d", field: name, ...(as === undefined ? {} : { as }) });
const calls = (p: string): Step => ({ calls: p });
const out = (path: string | null, text: string | null): Step => call("doFileOutput", `(${S}${S})V`, [path, text]);
const inp = (path: string | null): Step => call("doFileInput", `(${S})${S}`, [path]);
const writeEntry = (a: string | null, b: string | null, c: string | null): Step => call("doWriteLogEntry", `(${S}${S}${S})V`, [a, b, c]);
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
/**
 * The pages' calls, then the logs not yet ended. A type 8 on a queue no writer drains stays there (the harness
 * waits only for queues a writer drains), so ending a log that has no writer is harmless.
 */
const finish = (opts: { detailedEnded?: boolean; summaryEnded?: boolean; logInterface?: boolean } = {}): Step[] => [
  calls("r"),
  ...(opts.logInterface === false ? [] : [calls("pl")]),
  ...(opts.detailedEnded ? [] : endLog(DET)),
  ...(opts.summaryEnded ? [] : endLog(SUM)),
  ...(opts.logInterface === false ? [] : [calls("pl")]),
];

const scenarios: Scenario[] = [];
const scenario = (name: string, steps: Step[], seed?: Record<string, string | null>): void => {
  scenarios.push({ name, osName: WIN, env: { SCORM4ED_TS10ST_HOME: HOME }, files: true, threads: true, clock: String(CLOCK), ...(seed === undefined ? {} : { seed }), steps });
};
/** A driver set up and one SCO started. */
const started = (list: string | null = "C:/course/sco01.htm", timeout = "5"): Step[] => [...prelude(), init, startTest(list, timeout)];

// ---------------------------------------------------------------- construction, init and the applet methods
scenario("constructed: the fields before init", [
  ...prelude(),
  field("mIsScoInContentPackage"),
  field("mSCORTETester"),
  field("mJsroot"),
  field("mLogger"),
  field("mIsBrowserNetscape"),
  field("mEnvironmentVariable"),
  field("mScoCount"),
  field("mNumberOfScos"),
  call("getResourceType", `()${S}`),
  ...finish(),
]);
scenario("init: the window, the home, logging configured, registered as APIImplementation", [
  ...prelude(),
  init,
  field("mEnvironmentVariable"),
  field("mSCORTETester"),
  { static: AL, method: "hasApplet", desc: `(${S})Z`, args: ["APIImplementation"] },
  { static: AL, method: "getApplet", desc: `(${S})Ljava/applet/Applet;`, args: ["APIImplementation"], as: "back" },
  { same: ["back", "d"] },
  ...finish(),
]);
scenario("init with no window for the driver", [...prelude().filter((s) => s.window !== "d"), init, field("mEnvironmentVariable"), ...finish()]);
scenario("start: loadComplete() on the page", [...prelude(), init, start, calls("r"), start, ...finish()]);
scenario("start before init: NullPointerException after the wait", [...prelude(), start, ...finish()]);
scenario("the applet methods", [
  ...prelude(),
  call("getAppletInfo", `()${S}`),
  { ...call("getParameterInfo", `()[[${S}`), as: "info" },
  { element: "info", index: 0, as: "row" },
  { element: "row", index: 0 },
  { element: "row", index: 1 },
  { element: "row", index: 2 },
  call("stop", "()V"),
  call("destroy", "()V"),
  call("setIsBrowserNetscape", "(Z)V", [true]),
  field("mIsBrowserNetscape"),
  call("setIsBrowserNetscape", "(Z)V", [false]),
  field("mIsBrowserNetscape"),
  call("setResourceType", `(${S})V`, ["asset"]),
  call("getResourceType", `()${S}`),
  call("setResourceType", `(${S})V`, [null]),
  call("getResourceType", `()${S}`),
  call("setIsScoPartOfCP", "(Z)V", [true]),
  field("mIsScoInContentPackage"),
  ...finish(),
]);
scenario("checkDurationType and checkTimeSpanType", [
  ...prelude(),
  ...["PT1H", "P1Y2M3DT4H5M6.78S", "PT", "1H", "", "P-1D"].map((v) => call("checkDurationType", `(${S})Z`, [v])),
  call("checkDurationType", `(${S})Z`, [null]),
  ...["2009-02-13T18:31:30", "2009-02-13T18:31:30Z", "2009-02-13T18:31:30+05:00", "2009-02-13T18:31:30.1-05", "2009-02-13", "2009", "2009-13-01", "yesterday", ""].map((v) => call("checkTimeSpanType", `(${S})Z`, [v])),
  call("checkTimeSpanType", `(${S})Z`, [null]),
  ...finish(),
]);
scenario("setTestIDInfo, with nulls", [
  ...prelude(),
  call("setTestIDInfo", `(${S}${S}${S}${S})V`, ["2009-02-13", "Product", "1.0", "Vendor"]),
  { static: TSD, method: "getInstance", desc: "()Lorg/adl/testsuite/util/TestSubjectData;", args: [], as: "tsd" },
  { call: "tsd", method: "getDate", desc: `()${S}`, args: [] },
  { call: "tsd", method: "getProduct", desc: `()${S}`, args: [] },
  { call: "tsd", method: "getVersion", desc: `()${S}`, args: [] },
  { call: "tsd", method: "getVendor", desc: `()${S}`, args: [] },
  call("setTestIDInfo", `(${S}${S}${S}${S})V`, [null, null, null, null]),
  { call: "tsd", method: "getDate", desc: `()${S}`, args: [] },
  { call: "tsd", method: "getVendor", desc: `()${S}`, args: [] },
  ...finish(),
]);

// ---------------------------------------------------------------- before init: mLogger is null
scenario("before init: the methods that log throw NullPointerException", [
  ...prelude(),
  startTest("C:/course/sco01.htm"),
  endTest(false, false, false),
  call("abortSCOTest", "()V"),
  api.Initialize(),
  api.Terminate(),
  api.GetValue("cmi.learner_id"),
  api.SetValue("cmi.location", "x"),
  api.Commit(),
  api.GetLastError(),
  api.GetErrorString("0"),
  api.GetDiagnostic("0"),
  compliant,
  out("${FILES}\\scos.txt", "a,b"),
  inp("${FILES}\\scos.txt"),
  ...finish(),
]);
scenario("before init: doWriteLogEntry makes the tester (a null home)", [
  ...prelude(),
  writeEntry("2", "3", "to the summary log"),
  field("mSCORTETester"),
  writeEntry("3", "4", "to neither"),
  ...finish(),
]);

// ---------------------------------------------------------------- after init, before startTest
scenario("after init, before startTest: the API methods log, then NullPointerException", [
  ...prelude(),
  init,
  api.Initialize(),
  api.Terminate(),
  api.GetValue("cmi.learner_id"),
  api.SetValue("cmi.location", "x"),
  api.Commit(),
  api.GetLastError(),
  api.GetErrorString("0"),
  api.GetDiagnostic("0"),
  compliant,
  endTest(false, false, false),
  ...finish(),
]);
scenario("doWriteLogEntry: the tester made with the home, numbers that do not parse", [
  ...prelude(),
  init,
  writeEntry("2", "3", "to the summary log"),
  writeEntry("3", "4", null),
  writeEntry("", "1", "x"),
  writeEntry(null, "1", "x"),
  writeEntry("2", "two", "x"),
  writeEntry(" 2", "3", "x"),
  writeEntry("+2", "3", "plus"),
  ...finish(),
]);

// ---------------------------------------------------------------- startTest, endTest and the API
scenario("one SCO: started, the API through the driver, endTest with step4", [
  ...started(),
  field("mScoCount"),
  field("mNumberOfScos"),
  field("mTimeoutPeriod"),
  field("mSCORTETester", "t"),
  { get: "t", field: "mResourceType" },
  calls("r"),
  api.Initialize(),
  ...readValues(),
  api.SetValue("cmi.location", "page 2"),
  api.GetValue("cmi.location"),
  api.Commit(),
  api.GetLastError(),
  api.GetErrorString("0"),
  api.GetDiagnostic("0"),
  api.SetValue("cmi.completion_status", "completed"),
  api.Terminate(),
  compliant,
  writeEntry("0", "1", "to both"),
  writeEntry("1", "2", "to the detailed log"),
  endTest(false, false, false),
  ...finish({ detailedEnded: true }),
]);
scenario("one SCO: endTest with the second flag set, no step4", [...started(), api.Initialize(), api.Terminate(), endTest(true, true, true), ...finish({ detailedEnded: true })]);
// endTest hands the tester its first and third flags: the second and third differ here, each way round.
// Initialized and not terminated: the only state in which the tester reads its second flag.
scenario("one SCO: endTest(false, true, false), the tester given (false, false)", [...started(), api.Initialize(), endTest(false, true, false), ...finish({ detailedEnded: true })]);
scenario("one SCO: endTest(false, false, true), the tester given (false, true)", [...started(), api.Initialize(), endTest(false, false, true), ...finish({ detailedEnded: true })]);
scenario("one SCO: the API's flags false, passed on to the tester", [
  ...started(),
  api.Initialize(),
  api.GetValue("cmi.learner_id", false),
  api.SetValue("cmi.location", "p", false),
  api.Commit("", false),
  api.GetErrorString("0", false),
  api.GetDiagnostic("0", false),
  api.Terminate("", false),
  endTest(false, false, false),
  ...finish({ detailedEnded: true }),
]);
scenario("one SCO: Initialize with its flag false, then true", [...started(), api.Initialize("", false), api.Initialize(), api.Terminate(), endTest(false, false, false), ...finish({ detailedEnded: true })]);
scenario("a list of two, then one SCO: the list's array kept, its first name replaced", [
  ...started("C:/course/sco01.htm,C:/course/sco02.htm"),
  endTest(false, false, false),
  startTest("C:/course/sco03.htm"),
  field("mScoList", "list"),
  { element: "list", index: 0 },
  { element: "list", index: 1 },
  field("mScoCount"),
  field("mNumberOfScos"),
  endTest(false, false, false),
  ...finish({ detailedEnded: true }),
]);
scenario("one SCO: started twice, the count reset", [
  ...started(),
  api.Initialize(),
  api.Terminate(),
  endTest(false, false, false),
  startTest("C:/course/sco02.htm"),
  field("mScoCount"),
  api.Initialize(),
  api.Terminate(),
  endTest(false, false, false),
  ...finish({ detailedEnded: true }),
]);
scenario("a list of two: each launched, then no more SCOs: the summary log ended and showCheck", [
  ...started("C:/course/sco01.htm,C:/course/sco|02.htm"),
  field("mScoList", "list"),
  { element: "list", index: 0 },
  { element: "list", index: 1 },
  field("mNumberOfScos"),
  field("mScoCount"),
  api.Initialize(),
  api.Terminate(),
  endTest(false, false, false),
  calls("r"),
  startTest("C:/course/sco01.htm,C:/course/sco|02.htm"),
  field("mScoCount"),
  api.Initialize(),
  api.Terminate(),
  endTest(false, false, false),
  startTest("C:/course/sco01.htm,C:/course/sco|02.htm"),
  field("mScoCount"),
  ...finish({ detailedEnded: true, summaryEnded: true }),
]);
scenario("a list with empty and trailing names", [...started("a.htm,,b.htm,,"), field("mScoList", "list"), field("mNumberOfScos"), api.Initialize(), endTest(false, false, false), ...finish({ detailedEnded: true })]);
// An empty SCO name: initializeSCOTester takes its name before the last "." (StringIndexOutOfBoundsException).
scenario("startTest with a null list", [...prelude(), init, startTest(null), field("mScoList", "list"), { element: "list", index: 0 }, field("mScoCount"), ...finish()]);
scenario("startTest with a null time-out: abortTest", [...prelude(), init, startTest("C:/course/sco01.htm", null), field("mTimeoutPeriod"), field("mScoCount"), calls("r"), ...finish()]);
scenario("startTest with null values, read back as empty", [...prelude(), init, startTest("C:/course/sco01.htm", "5", VALUES.map(() => null)), api.Initialize(), ...readValues(), endTest(false, false, false), ...finish({ detailedEnded: true })]);
// validateSCO upper-cases the resource type first: null throws there, after initializeSCOTester and before the count moves.
scenario("startTest with a null resource type: validateSCO throws, the count not moved", [...prelude(), init, call("setResourceType", `(${S})V`, [null]), startTest("C:/course/sco01.htm"), field("mScoCount"), ...finish()]);
scenario("a SCO in a content package, initialized and not terminated: not compliant", [
  ...prelude(),
  init,
  call("setIsScoPartOfCP", "(Z)V", [true]),
  startTest("C:/course/sco01.htm"),
  compliant,
  api.Initialize(),
  endTest(false, false, true),
  compliant,
  ...finish({ detailedEnded: true }),
]);
// The "|" in a folder: in the file name it would make both log files fail to open, and the two writer threads'
// System.out lines would come in either order.
scenario("startTest with one name holding a |", [...started("C:/course|x/sco01.htm"), field("mScoList", "list"), { element: "list", index: 0 }, api.Initialize(), endTest(false, false, false), ...finish({ detailedEnded: true })]);
scenario("an asset in a content package: the type and flag reach the tester", [
  ...prelude(),
  init,
  call("setResourceType", `(${S})V`, ["asset"]),
  call("setIsScoPartOfCP", "(Z)V", [true]),
  startTest("C:/course/asset01.htm"),
  field("mSCORTETester", "t"),
  { get: "t", field: "mResourceType" },
  { get: "t", field: "mIsScoInContentPackage" },
  endTest(true, false, false),
  ...finish({ detailedEnded: true }),
]);
scenario("abortSCOTest: both logs ended", [...started(), api.Initialize(), call("abortSCOTest", "()V"), ...finish({ detailedEnded: true, summaryEnded: true })]);
scenario("the Timer through the driver: a 3-second time-out", [...started("C:/course/sco01.htm", "3"), at(CLOCK + 2999), at(CLOCK + 3000), calls("r"), endTest(false, false, false), ...finish({ detailedEnded: true })]);
scenario("the Timer through the driver: a time-out", [...started(), at(CLOCK + 5999), at(CLOCK + 6000), calls("r"), endTest(false, false, false), ...finish({ detailedEnded: true })]);
scenario("the Timer through the driver: Initialize in time", [...started(), api.Initialize(), at(CLOCK + 60000), calls("r"), api.Terminate(), endTest(false, false, false), ...finish({ detailedEnded: true })]);

// ---------------------------------------------------------------- doFileOutput and doFileInput
const F = "${FILES}\\scos.txt";
scenario("doFileOutput then doFileInput: two names, one with |", [...prelude(), init, out(F, "C:/course/sco01.htm,C:/course/sco|02.htm"), inp(F), ...finish()]);
scenario("doFileOutput: empty pieces, trailing commas, an empty text, only commas", [
  ...prelude(),
  init,
  out(F, "a,,b,,"),
  inp(F),
  out(F, ""),
  inp(F),
  out(F, ",,,"),
  inp(F),
  out(F, null),
  inp(F),
  ...finish(),
]);
scenario("doFileOutput: non-ASCII text round trip", [...prelude(), init, out(F, "caf\u00e9,\u20ac5,\ud83d\ude00"), inp(F), ...finish()]);
scenario(
  "doFileOutput: a name not ending in .txt is emptied, not written",
  [...prelude(), init, inp("${FILES}\\keep.dat"), inp("${FILES}\\keep.TXT"), out("${FILES}\\scos.dat", "a,b"), out("${FILES}\\scos.TXT", "a,b"), inp("${FILES}\\scos.dat"), inp("${FILES}\\scos.TXT"), ...finish()],
  { "scos.dat": "old text\r\n", "scos.TXT": "old text\r\n", "keep.dat": "x\r\n", "keep.TXT": "y\r\n" },
);
scenario("doFileOutput and doFileInput: a missing folder, a missing file, the empty path, null", [
  ...prelude(),
  init,
  out("${FILES}\\nodir\\scos.txt", "a"),
  inp("${FILES}\\nodir\\scos.txt"),
  inp("${FILES}\\missing.txt"),
  out("", "a"),
  inp(""),
  out(null, "a"),
  inp(null),
  out("${FILES}", "a"),
  inp("${FILES}"),
  ...finish(),
]);
scenario(
  "doFileInput: blank lines, \\r and \\r\\n endings, no last ending, commas in a line",
  [...prelude(), init, inp("${FILES}\\a.txt"), inp("${FILES}\\b.txt"), inp("${FILES}\\c.txt"), inp("${FILES}\\d.txt"), inp("${FILES}\\e.txt")],
  { "a.txt": "one\r\n\r\ntwo\r\n", "b.txt": "x,y\ry\n\nz", "c.txt": "", "d.txt": "\r\n", "e.txt": "last" },
);

console.log(JSON.stringify(scenarios, null, 1));
