/**
 * Call scenarios for org.adl.testsuite.rte.lms.util.LMSInfo (and through it LMSInfo$PrivilegedReadFile and the
 * serialized test cases in LMSTestCases.obj), for oracle/call-oracle.js with the LMS test applet's jars
 * ("archive": "lms").
 *
 *   node --experimental-strip-types oracle/scenarios/lms-info.ts > oracle/scenarios/lms-info.json
 *   npm run oracle -- call oracle/scenarios/lms-info.json oracle/golden/lms-info.json
 *
 * Every scenario starts with no LMSInfo, so its first getInstance reads LMSTestCases.obj (getTCHash's two
 * log records). Then:
 * - "instance, titles and names": getInstance twice (the same object), the six title getters, the seven
 *   String fields the constructor sets (private and never read by the class, so read here directly),
 *   getNumOfTestCases, getTestPackageNames (recorded with its elements, in the map's iteration order: Java
 *   8's, as the oracle runs), and getTestCase of a name not in the map, "" and null (NullPointerException at
 *   resetState); getTestCase twice for one name (the same object), with a walk between them that the second
 *   getTestCase undoes (resetState).
 * - One scenario per name prefix (CM, CO, CT, MS, OB, RU, SX, T and the rest): getTestCase of each name, in
 *   sorted order, then the test case's name and seven instruction strings, then its activities in turn: each
 *   activity's name, questions key, answers, command keys (an Iterator, recorded with its elements),
 *   isDone, and getCurrentUserInstructions, which moves to the next activity; then the same once more after
 *   the last activity (isDone true, and the getters on the empty Activity nextActivity puts in its place).
 *
 * The names and each test case's activity count are taken from the carried LMSTestCases.obj, read with the
 * port's src/java/ObjectInputStream.ts, only to size the walk: the golden records the original's own names
 * (getTestPackageNames) and its isDone after every activity, so a wrong name or count shows there as a
 * NullPointerException or an isDone out of step, and the replay compares the port's against them.
 */
import "../../src/org/adl/testsuite/rte/lms/testcase/LMSTestCase.ts";
import { JavaClassLoader } from "../../src/java/ClassLoader.ts";
import { JavaObjectInputStream } from "../../src/java/ObjectInputStream.ts";
import type { Scenario, Step } from "./messages.ts";

const I = "org.adl.testsuite.rte.lms.util.LMSInfo";
const ID = `L${I.replace(/\./g, "/")};`;
const TCD = "Lorg/adl/testsuite/rte/lms/testcase/LMSTestCase;";
const S = "Ljava/lang/String;";

const call = (as: string, method: string, desc: string, args: unknown[] = [], save?: string): Step => (save ? { call: as, method, desc, args, as: save } : { call: as, method, desc, args });
const instance = (as: string): Step => ({ static: I, method: "getInstance", desc: `()${ID}`, args: [], as });

const stream = JavaClassLoader.APP.getResourceAsStream("org/adl/testsuite/rte/lms/util/LMSTestCases.obj");
const map = JavaObjectInputStream.new$O(stream).readObject() as { keys(): string[]; get(k: string): { mActivities: { size(): number } } };
const names = [...map.keys()].sort();
const activities = (name: string): number => map.get(name).mActivities.size();

const INSTRUCTIONS = ["getInstructionsUIR", "getInstructionsStart", "getInstructionsPurpose", "getInstructionsRTDInit", "getInstructionsSeqInfo", "getInstructionsTestType", "getInstructionsEnd"];

/** The test case's name and instructions, then rounds of activity getters: one per activity and one after. */
const walk = (tc: string, rounds: number): Step[] => {
  const steps: Step[] = [call(tc, "getName", `()${S}`), ...INSTRUCTIONS.map((m) => call(tc, m, `()${S}`))];
  for (let r = 0; r < rounds; r++) {
    steps.push(
      call(tc, "getActivityName", `()${S}`),
      call(tc, "getUIQuestionsKey", `()${S}`),
      call(tc, "getUIAnswers", `()${S}`),
      call(tc, "getCommandsKey", "()Ljava/util/Iterator;"),
      call(tc, "isDone", "()Z"),
      call(tc, "getCurrentUserInstructions", `()${S}`),
    );
  }
  steps.push(call(tc, "isDone", "()Z"));
  return steps;
};

const PREFIXES = ["CM", "CO", "CT", "MS", "OB", "RU", "SX", "T"];
const prefixOf = (name: string): string => PREFIXES.find((p) => new RegExp(`^${p}-`).test(name)) ?? "other";

const first = names[0];
const scenarios: Scenario[] = [
  {
    name: "instance, titles and names",
    archive: "lms",
    steps: [
      instance("i"),
      instance("i2"),
      { same: ["i", "i2"] },
      call("i", "getCTSHome", `()${S}`),
      call("i", "getADLTitle", `()${S}`),
      call("i", "getCTSName", `()${S}`),
      call("i", "getCTSVersion", `()${S}`),
      call("i", "getSelfAuditor", `()${S}`),
      call("i", "getTestName", `()${S}`),
      ...["mCTSHome", "mADLTitle", "mCTSName", "mCTSVersion", "mTestName", "mSelfAuditor", "mHashName"].map((field): Step => ({ get: "i", field })),
      call("i", "getNumOfTestCases", "()I"),
      call("i", "getTestPackageNames", "()Ljava/util/List;"),
      call("i", "getTestCase", `(${S})${TCD}`, ["no such test"]),
      call("i", "getTestCase", `(${S})${TCD}`, [""]),
      call("i", "getTestCase", `(${S})${TCD}`, [null]),
      call("i", "getTestCase", `(${S})${TCD}`, [first], "a"),
      call("a", "getActivityName", `()${S}`),
      call("a", "getCurrentUserInstructions", `()${S}`),
      call("a", "getActivityName", `()${S}`),
      call("a", "isDone", "()Z"),
      call("i", "getTestCase", `(${S})${TCD}`, [first], "b"),
      { same: ["a", "b"] },
      call("b", "getActivityName", `()${S}`),
      call("b", "isDone", "()Z"),
    ],
  },
];
for (const p of [...PREFIXES, "other"]) {
  const group = names.filter((n) => prefixOf(n) === p);
  if (group.length === 0) continue;
  const steps: Step[] = [instance("i")];
  group.forEach((n, k) => steps.push(call("i", "getTestCase", `(${S})${TCD}`, [n], `t${k}`), ...walk(`t${k}`, activities(n) + 1)));
  scenarios.push({ name: `test cases ${p} (${group.length})`, archive: "lms", steps });
}

console.log(JSON.stringify(scenarios, null, 2));
