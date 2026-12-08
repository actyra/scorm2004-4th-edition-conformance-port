/**
 * Call scenarios for org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface, for oracle/call-oracle.js with
 * the LMS test applet's jars ("archive": "lms").
 *
 *   node --experimental-strip-types oracle/scenarios/lms-test-case-interface.ts > oracle/scenarios/lms-test-case-interface.json
 *   npm run oracle -- call oracle/scenarios/lms-test-case-interface.json oracle/golden/lms-test-case-interface.json
 *
 * The constructor and commit() move to the session's next package (LMSSession.getTestCase); a package names a
 * test case in LMSTestCases.obj (LMSInfo), whose detailed log is named by a LogFileGenerator. So every
 * scenario has its own folder ("files": true), pins the clock, runs as Windows XP with the suite's
 * environment variable naming a folder that does not exist (as scorte-driver.ts), and gives a
 * LogFileGenerator the scenario's folder first (setTestLogFolder), so the log names, and the files
 * createLogFile makes, are there. The lmsLogger double prints each message; with no logger the class prints
 * to System.out. Either way the step's captured output records it.
 *
 * - "no packages": a bare LMSTestCase (no instructions, no activities): every method, with and without a
 *   logger, recording which throw NullPointerException and which getInstructions' catch absorbs.
 * - One scenario per name prefix (API, DDM, DMB, DMI together): every test case in LMSTestCases.obj in turn,
 *   its title, login, user-interaction, start, instructions, end, first activity's instructions and
 *   questions, then commit() to the next. The names are read from the carried LMSTestCases.obj with the
 *   port's ObjectInputStream (as lms-info.ts), only to list them: the golden records the original's texts.
 * - Walks through every activity of API, CM-04b (whose activities' instructions have '~') and DDM: the launch
 *   checks, the questions and answers, the commands and an empty Results, isDone, then the status lines.
 * - The success flags: a wrong activity launch, then a right one, keeps the flag false (`&=`); a wrong UI
 *   answer likewise; setResultsEvalSuccessfulToFalse; retry() resets the three flags but not the sequencing
 *   one; overallTestCaseSuccessful after each.
 * - askAboutSequencingStuff answered YES, NO and closed (confirmAnswer 0, 1, -1), each recorded by a
 *   dialogCalls step; YES after NO still leaves the test case failed; with no logger.
 * - commit() and commitFromSave() in every order: a save twice, a commit after a save (no summary lines,
 *   since the save wrote them), the overall status after each, and moving past the last package.
 * - Test cases made in the scenario (an LMSTestCase from a Hashtable and a Vector of Activities, put in mTC):
 *   "DDM" logged as "DDMa"; a start of "DDMa" (bold) and "."; '~' texts with a missing part (one ending in
 *   '~', and "~" alone), which throw ArrayIndexOutOfBoundsException, inside getInstructions too, where only
 *   NullPointerException is caught; a sequencing note holding "$0" and a backslash, which getString's true
 *   flag puts into the text unescaped (so replaceAll reads them); a null name; a package LMSInfo does not
 *   know (mTC null, so the constructor throws).
 */
import "../../src/org/adl/testsuite/rte/lms/testcase/LMSTestCase.ts";
import { JavaClassLoader } from "../../src/java/ClassLoader.ts";
import { JavaObjectInputStream } from "../../src/java/ObjectInputStream.ts";
import type { Scenario, Step } from "./messages.ts";

const TCI = "org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface";
const TC = "org.adl.testsuite.rte.lms.testcase.LMSTestCase";
const ACT = "org.adl.testsuite.rte.lms.testcase.Activity";
const SES = "org.adl.testsuite.rte.lms.util.LMSSession";
const LFG = "org.adl.logging.LogFileGenerator";
const RESULTS = "org.adl.testsuite.rte.lms.util.Results";
const S = "Ljava/lang/String;";
const Z = "Z";
const LOGGER = "Lorg/adl/logging/LmsLoggerInterface;";
const d = (c: string): string => `L${c.replace(/\./g, "/")};`;

/** 2009-02-13 18:31:30.123 New York, as scorte-driver.ts. */
const CLOCK = "1234567890123";
const HOME = "C:\\zz-port-missing-home";

const stream = JavaClassLoader.APP.getResourceAsStream("org/adl/testsuite/rte/lms/util/LMSTestCases.obj");
type Act = { mName: string | null; mUIAnswers: string | null };
type TestCase = { mActivities: { size(): number; get(i: number): Act } };
const map = JavaObjectInputStream.new$O(stream).readObject() as { keys(): string[]; get(k: string): TestCase };
const names = [...map.keys()].sort();

const call = (method: string, desc: string, args: unknown[] = [], on = "t"): Step => ({ call: on, method, desc, args });
const str = (method: string): Step => call(method, `()${S}`);
const bool = (method: string): Step => call(method, `()${Z}`);
const flags: Step[] = ["mLaunchEvalSuccessful", "mUIEvalSuccessful", "mResultsEvalSuccessful", "mSequenceSuccessful", "mWasSaved", "mCurrentDLName", "mCurrentUIQuestions"].map((f): Step => ({ get: "t", field: f }));
const status: Step = { call: "s", method: "getOverallStatus", desc: "()Z", args: [] };

/** The log folder fixed to the scenario's own, and the session with its learners and packages. */
const prelude = (packages: (string | null)[] | null): Step[] => [
  { new: LFG, desc: `(${S})V`, args: ["${FILES}"], as: "g" },
  { call: "g", method: "setTestLogFolder", desc: `(${S})V`, args: ["${FILES}\\"] },
  { static: SES, method: "getInstance", desc: `()${d(SES)}`, args: [], as: "s" },
  { call: "s", method: "setL1Name", desc: `(${S})V`, args: ["Learner One"] },
  { call: "s", method: "setL2Name", desc: `(${S})V`, args: ["Learner Two"] },
  ...(packages === null ? [] : [{ call: "s", method: "setPackagesToRun", desc: `([${S})V`, args: [packages] } as Step]),
];
const make = (logger: boolean): Step[] =>
  logger
    ? [{ double: "lmsLogger", as: "log" }, { new: TCI, desc: `(${LOGGER})V`, args: [{ ref: "log" }], as: "t" }]
    : [{ new: TCI, desc: `(${LOGGER})V`, args: [null], as: "t" }];

const INSTRUCTION_GETTERS = ["getInstructionsTitle", "getInstructionsLogin", "getInstructionsUIR", "getInstructionsStart", "getInstructions", "getInstructionsEnd"];
/** Every method, in an order that reaches each before the bare test case's state changes. */
const everything = (): Step[] => [
  str("getTestCaseName"),
  bool("isDone"),
  ...INSTRUCTION_GETTERS.map(str),
  str("getCurrentUserInstructions"),
  str("getUIQuestions"),
  call("getCommands", `()${d("org.adl.testsuite.rte.lms.util.Command")}`),
  call("evaluateCorrectTCLaunch", `(${S})Z`, [""]),
  call("evaluateCorrectTCLaunch", `(${S})Z`, [null]),
  call("evaluateCorrectActivityLaunch", `(${S})Z`, ["1"]),
  call("evaluateUIQuestions", `(${S})Z`, [""]),
  { new: RESULTS, desc: "()V", args: [], as: "r" },
  call("evaluateResults", `(${d(RESULTS)})Z`, [{ ref: "r" }]),
  call("reportActivityStatus", "()V"),
  bool("overallTestCaseSuccessful"),
  call("setResultsEvalSuccessfulToFalse", "()V"),
  bool("overallTestCaseSuccessful"),
  bool("retry"),
  call("setIsDone", "()V"),
  bool("isDone"),
  ...flags,
  bool("commitFromSave"),
  bool("commit"),
  str("getTestCaseName"),
  ...flags,
  status,
];

const scenarios: Scenario[] = [];
const add = (name: string, steps: Step[]): void => {
  scenarios.push({ name, archive: "lms", osName: "Windows XP", env: { SCORM4ED_TS10ST_HOME: HOME }, files: true, clock: CLOCK, steps });
};

add("no packages: a bare test case, every method, System.out", [...prelude(null), ...make(false), ...flags, ...everything()]);
add("no packages: a bare test case, every method, the logger", [...prelude([]), ...make(true), ...flags, ...everything()]);

/** Each test case in turn: its instruction texts and first activity, then commit() to the next. */
const tour = (list: string[]): Step[] => {
  const steps: Step[] = [...prelude(list), ...make(true)];
  for (let i = 0; i < list.length; i++) {
    steps.push(str("getTestCaseName"), ...INSTRUCTION_GETTERS.map(str), str("getCurrentUserInstructions"), str("getUIQuestions"), bool("commit"));
  }
  steps.push(str("getTestCaseName"), ...flags, status);
  return steps;
};
const PREFIXES = ["CM", "CO", "CT", "MS", "OB", "RU", "SX", "T"];
for (const p of PREFIXES) add(`every ${p} test case`, tour(names.filter((n) => n.startsWith(`${p}-`))));
add("every other test case (API, DDM, DMB, DMI)", tour(names.filter((n) => !PREFIXES.some((p) => n.startsWith(`${p}-`)))));

/** Every activity of one test case: the launch checks, questions, commands, an empty Results, its instructions. */
const walk = (name: string): Step[] => {
  const tc = map.get(name);
  const steps: Step[] = [...prelude([name, "API"]), ...make(true), ...INSTRUCTION_GETTERS.map(str)];
  for (let i = 0; i < tc.mActivities.size(); i++) {
    const a = tc.mActivities.get(i);
    steps.push(
      call("evaluateCorrectTCLaunch", `(${S})Z`, [name]),
      call("evaluateCorrectActivityLaunch", `(${S})Z`, [a.mName]),
      str("getUIQuestions"),
      call("evaluateUIQuestions", `(${S})Z`, [a.mUIAnswers]),
      call("getCommands", `()${d("org.adl.testsuite.rte.lms.util.Command")}`),
      { new: RESULTS, desc: "()V", args: [], as: `r${i}` },
      call("evaluateResults", `(${d(RESULTS)})Z`, [{ ref: `r${i}` }]),
      bool("isDone"),
      str("getCurrentUserInstructions"),
    );
  }
  steps.push(bool("isDone"), call("reportActivityStatus", "()V"), bool("overallTestCaseSuccessful"), ...flags, bool("commit"), str("getTestCaseName"), status);
  return steps;
};
for (const n of ["API", "CM-04b", "DDM"]) add(`every activity of ${n}`, walk(n));

add("the success flags: once false, kept false; retry resets three", [
  ...prelude(["API"]),
  ...make(true),
  call("evaluateCorrectActivityLaunch", `(${S})Z`, ["2"]),
  call("evaluateCorrectActivityLaunch", `(${S})Z`, ["1"]),
  bool("overallTestCaseSuccessful"),
  str("getUIQuestions"),
  call("evaluateUIQuestions", `(${S})Z`, ["a wrong answer"]),
  call("evaluateUIQuestions", `(${S})Z`, [""]),
  { confirmAnswer: 1 },
  call("askAboutSequencingStuff", "()V"),
  call("setResultsEvalSuccessfulToFalse", "()V"),
  ...flags,
  bool("overallTestCaseSuccessful"),
  bool("retry"),
  ...flags,
  bool("overallTestCaseSuccessful"),
  call("evaluateCorrectActivityLaunch", `(${S})Z`, ["1"]),
  bool("overallTestCaseSuccessful"),
  { dialogCalls: true },
  status,
]);

const ask = (answer: 0 | 1 | -1): Step[] => [{ confirmAnswer: answer }, call("askAboutSequencingStuff", "()V"), { dialogCalls: true }, { get: "t", field: "mSequenceSuccessful" }, bool("overallTestCaseSuccessful"), status];
add("askAboutSequencingStuff: YES", [...prelude(["CM-01"]), ...make(true), ...ask(0)]);
add("askAboutSequencingStuff: NO, then YES", [...prelude(["CM-01"]), ...make(true), ...ask(1), ...ask(0)]);
add("askAboutSequencingStuff: the box closed", [...prelude(["CM-01"]), ...make(true), ...ask(-1)]);
add("askAboutSequencingStuff: YES, System.out", [...prelude(["CM-01"]), ...make(false), ...ask(0)]);

const commitSteps = (method: "commit" | "commitFromSave"): Step[] => [bool(method), str("getTestCaseName"), ...flags, status];
add("commitFromSave twice, then commit twice, past the last package", [
  ...prelude(["API", "CM-01"]),
  ...make(true),
  call("evaluateCorrectActivityLaunch", `(${S})Z`, ["wrong"]),
  ...commitSteps("commitFromSave"),
  ...commitSteps("commitFromSave"),
  ...commitSteps("commit"),
  ...commitSteps("commit"),
  ...commitSteps("commit"),
]);
add("commit, then commitFromSave, then commit", [...prelude(["API", "DDM", "DMI"]), ...make(true), ...commitSteps("commit"), ...commitSteps("commitFromSave"), ...commitSteps("commit")]);

/**
 * A test case made here and put in mTC: its instructions a Hashtable (keys absent read as ""), one activity
 * whose instructions are cui, with no commands.
 */
const madeCase = (name: string | null, instructions: [string, string][], cui: string | null): Step[] => [
  { vector: [], as: "cmds" },
  { new: ACT, desc: `(${S}${S}${S}Ljava/util/List;${S})V`, args: ["1", "", "", { ref: "cmds" }, cui], as: "act" },
  { vector: [{ ref: "act" }], as: "acts" },
  { hashtable: instructions, as: "keys" },
  { new: TC, desc: `(${S}Ljava/util/Map;Ljava/util/List;)V`, args: [name, { ref: "keys" }, { ref: "acts" }], as: "tc" },
  { set: "t", field: "mTC", value: { ref: "tc" } },
];
const API_KEYS: [string, string][] = [["purpose", "purposeAPI"], ["TT", "manualTT"], ["end", "endNormal"], ["start", "Asset Launch Test"]];
const madeAll: Step[] = [str("getTestCaseName"), ...INSTRUCTION_GETTERS.map(str), str("getCurrentUserInstructions")];

add("a made test case named DDM: the log line says DDMa", [...prelude(null), ...make(true), ...madeCase("DDM", API_KEYS, "APIt1"), ...madeAll]);
add("a made test case whose start is DDMa, then .", [
  ...prelude(null),
  ...make(true),
  ...madeCase("DMI", [["start", "DDMa"], ["end", "endNormal"]], "APIt1"),
  str("getInstructionsStart"),
  ...madeCase("API", [["start", "."]], "APIt1"),
  str("getInstructionsStart"),
]);
add("a made test case with a sequencing note", [
  ...prelude(null),
  ...make(true),
  ...madeCase("CM-01", [["purpose", "purposeUInteraction~lastLeaf"], ["TT", "autoTT~uiTT"], ["seqInfo", "a note with $0 and a\\b in it"], ["RTDInit", "RTDInitDefault"], ["end", "endNormal~lastLeaf"]], "Choice~Activity 2"),
  ...madeAll,
]);
add("'~' texts missing a part: ArrayIndexOutOfBoundsException, also inside getInstructions", [
  ...prelude(null),
  ...make(true),
  ...madeCase("CM-01", [["purpose", "purposeAPI~"], ["TT", "~"], ["end", "~"]], "Choice~"),
  ...madeAll,
  ...madeCase("CM-01", [["purpose", "purposeAPI"], ["TT", "manualTT~"]], "~"),
  ...madeAll,
  ...madeCase("CM-01", [["purpose", "~lastLeaf"], ["TT", "~uiTT"], ["end", "~lastLeaf"]], "~Activity 2"),
  ...madeAll,
]);
add("a made test case with a null name", [...prelude(null), ...make(true), ...madeCase(null, API_KEYS, null), ...madeAll, str("getUIQuestions")]);
add("a package LMSInfo does not know: the constructor throws", [...prelude(["ZZ-99"]), ...make(true), { get: "s", field: "mIndex" }]);
add("a null package: the constructor throws", [...prelude([null]), ...make(false)]);

console.log(JSON.stringify(scenarios, null, 2));
