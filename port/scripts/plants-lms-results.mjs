// Writes oracle/plants/lms-results.json, run against test/lms-results.test.ts: hand plants for every member
// of LMSTestCase, Results, FailedResult and ResultCollection (each initial value, each constructor's
// assignments dropped, each getter crossed with a neighbor, each test and bound moved, each break dropped,
// each cast dropped). Checks that every "from" occurs exactly once in its file. Equivalents are planted, run
// and missed before their reasons are written.
// Run from port/: node scripts/plants-lms-results.mjs
import { readFileSync, writeFileSync } from "node:fs";
const R = String.raw;
const T = "src/org/adl/testsuite/rte/lms/testcase/LMSTestCase.ts";
const RS = "src/org/adl/testsuite/rte/lms/util/Results.ts";
const FR = "src/org/adl/testsuite/rte/lms/util/FailedResult.ts";
const RC = "src/org/adl/validator/util/ResultCollection.ts";
const H = "test/lib/call-replay.ts";
const p = (file, name, from, to) => ({ name, file, from, to });
const t = (name, from, to) => p(T, name, from, to);
const rs = (name, from, to) => p(RS, name, from, to);
const fr = (name, from, to) => p(FR, name, from, to);
const rc = (name, from, to) => p(RC, name, from, to);
const key = (getter, k, other) => t(`case: ${getter} reads ${other}`, R`  ${getter}(): string | null {
    return this.getKey("${k}");`, R`  ${getter}(): string | null {
    return this.getKey("${other}");`);
const plants = [
  // LMSTestCase: fields and constructors
  t("case: done starts true", R`    this.mDone = false;
    this.mName = "";`, R`    this.mDone = true;
    this.mName = "";`),
  t("case: name starts null", R`    this.mName = "";
`, ""),
  t("case: index starts at 0", R`    this.mIndex = -1;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCase#<init>()V`, R`    this.mIndex = 0;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCase#<init>()V`),
  t("case: the no-argument constructor skips the initializers", R`  private init$(): void {
    // super(): java.lang.Object
    this.fields();`, R`  private init$(): void {
    // super(): java.lang.Object`),
  t("case: the three-argument constructor skips the initializers", R`list: LMSTestCaseList | null): void {
    // super(): java.lang.Object
    this.fields();`, R`list: LMSTestCaseList | null): void {
    // super(): java.lang.Object`),
  t("case: name not set", R`    this.mName = string;
`, ""),
  t("case: map not set", R`    this.mInstructionsKey = map;
`, ""),
  t("case: list not set", R`    this.mActivities = list;
`, ""),
  t("case: the first activity not taken", R`    this.mActivities = list;
    this.nextActivity();`, R`    this.mActivities = list;`),
  // the getters
  t("case: getName returns the activity's name", R`    return this.mName;`, R`    return deref(this.mAct).getName();`),
  key("getInstructionsUIR", "UserInterAct", "start"),
  key("getInstructionsStart", "start", "purpose"),
  key("getInstructionsPurpose", "purpose", "RTDInit"),
  key("getInstructionsRTDInit", "RTDInit", "seqInfo"),
  key("getInstructionsSeqInfo", "seqInfo", "TT"),
  key("getInstructionsTestType", "TT", "end"),
  key("getInstructionsEnd", "end", "UserInterAct"),
  t("case: getActivityName returns the questions key", R`    return deref(this.mAct).getName();`, R`    return deref(this.mAct).getUIQuestionsKey();`),
  t("case: getUIQuestionsKey returns the answers", R`  getUIQuestionsKey(): string | null {
    return deref(this.mAct).getUIQuestionsKey();`, R`  getUIQuestionsKey(): string | null {
    return deref(this.mAct).getUIAnswers();`),
  t("case: getCommandsKey returns null", R`    return deref(this.mAct).getCommandsKey();`, R`    return null;`),
  t("case: getUIAnswers returns the name", R`    return deref(this.mAct).getUIAnswers();
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCase#nextActivity()V`, R`    return deref(this.mAct).getName();
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCase#nextActivity()V`),
  t("case: getCurrentUserInstructions does not move on", R`    const string = deref(this.mAct).getCurrentUserInstructions();
    this.nextActivity();`, R`    const string = deref(this.mAct).getCurrentUserInstructions();`),
  t("case: getCurrentUserInstructions moves on first", R`    const string = deref(this.mAct).getCurrentUserInstructions();
    this.nextActivity();`, R`    this.nextActivity();
    const string = deref(this.mAct).getCurrentUserInstructions();`),
  // nextActivity
  t("case: the index not stepped", R`    this.mIndex = (this.mIndex + 1) | 0;
`, ""),
  t("case: the index does not wrap", R`    this.mIndex = (this.mIndex + 1) | 0;`, R`    this.mIndex = this.mIndex + 1;`),
  t("case: a negative index not done", R`    if (this.mIndex < 0 || this.mIndex >= deref(this.mActivities).size()) {`, R`    if (this.mIndex >= deref(this.mActivities).size()) {`),
  t("case: the last activity counted as past the end", R`    if (this.mIndex < 0 || this.mIndex >= deref(this.mActivities).size()) {`, R`    if (this.mIndex < 0 || this.mIndex >= deref(this.mActivities).size() - 1) {`),
  t("case: past the end not done", R`      this.mDone = true;
      this.mAct = Activity.new$();`, R`      this.mAct = Activity.new$();`),
  t("case: past the end keeps the last activity", R`      this.mDone = true;
      this.mAct = Activity.new$();`, R`      this.mDone = true;`),
  t("case: the activity cast dropped", R`      this.mAct = javaCheckCast(deref(this.mActivities).get(this.mIndex), isActivity, "org.adl.testsuite.rte.lms.testcase.Activity");`, R`      this.mAct = deref(this.mActivities).get(this.mIndex) as Activity;`),
  // resetState, getKey, isDone, setIsDone
  t("case: reset keeps the index", R`  resetState(): void {
    this.mIndex = -1;
`, R`  resetState(): void {
`),
  t("case: reset keeps done", R`    this.mIndex = -1;
    this.mDone = false;
    this.nextActivity();`, R`    this.mIndex = -1;
    this.nextActivity();`),
  t("case: reset takes no activity", R`    this.mDone = false;
    this.nextActivity();`, R`    this.mDone = false;`),
  t("case: a missing key read as null", R`=== null ? "" :`, R`=== null ? null :`),
  t("case: the value cast dropped", R`=== null ? "" : javaCheckCast(deref(this.mInstructionsKey).get(string), isString, "java.lang.String");`, R`=== null ? "" : (deref(this.mInstructionsKey).get(string) as string);`),
  t("case: isDone always false", R`    return this.mDone;`, R`    return false;`),
  t("case: setIsDone does nothing", R`  setIsDone(): void {
    this.mDone = true;`, R`  setIsDone(): void {`),
  // Results
  rs("results: list not made", R`    this.mResults = JavaArrayList.new$<unknown>();
`, ""),
  rs("results: addResult adds nothing", R`    deref(this.mResults).add(result);
`, ""),
  rs("results: iterator over a new list", R`    return deref(this.mResults).iterator();`, R`    return JavaArrayList.new$<unknown>().iterator();`),
  rs("results: getResults hands out a new list", R`  getResults(): JavaArrayList<unknown> | null {
    return this.mResults;`, R`  getResults(): JavaArrayList<unknown> | null {
    return JavaArrayList.new$<unknown>();`),
  rs("results: getResult one further", R`  getResult(n: number): Result | null {
    return javaCheckCast(deref(this.mResults).get(n),`, R`  getResult(n: number): Result | null {
    return javaCheckCast(deref(this.mResults).get(n + 1),`),
  rs("results: getResult's cast dropped", R`  getResult(n: number): Result | null {
    return javaCheckCast(deref(this.mResults).get(n), isResult, RESULT);`, R`  getResult(n: number): Result | null {
    return deref(this.mResults).get(n) as Result | null;`),
  rs("results: the last value read first", R`get(deref(this.mResults).size() - 1), isResult, RESULT)).getValue();`, R`get(0), isResult, RESULT)).getValue();`),
  rs("results: the last value read as the error code", R`get(deref(this.mResults).size() - 1), isResult, RESULT)).getValue();`, R`get(deref(this.mResults).size() - 1), isResult, RESULT)).getErrorCode();`),
  rs("results: the value by index read as the error code", R`  getResultsValue$I(n: number): string | null {
    return deref(javaCheckCast(deref(this.mResults).get(n), isResult, RESULT)).getValue();`, R`  getResultsValue$I(n: number): string | null {
    return deref(javaCheckCast(deref(this.mResults).get(n), isResult, RESULT)).getErrorCode();`),
  rs("results: the last error code read first", R`get(deref(this.mResults).size() - 1), isResult, RESULT)).getErrorCode();`, R`get(0), isResult, RESULT)).getErrorCode();`),
  rs("results: the last error code read as the value", R`get(deref(this.mResults).size() - 1), isResult, RESULT)).getErrorCode();`, R`get(deref(this.mResults).size() - 1), isResult, RESULT)).getValue();`),
  rs("results: the error code by index read as the value", R`  getResultsErrorCode$I(n: number): string | null {
    return deref(javaCheckCast(deref(this.mResults).get(n), isResult, RESULT)).getErrorCode();`, R`  getResultsErrorCode$I(n: number): string | null {
    return deref(javaCheckCast(deref(this.mResults).get(n), isResult, RESULT)).getValue();`),
  rs("results: a null last result read as empty", R`  getResultsValue$(): string | null {
    return deref(javaCheckCast(`, R`  getResultsValue$(): string | null {
    return (javaCheckCast(`),
  // FailedResult
  fr("failed: super() skipped", R`    super.init$();
`, ""),
  fr("failed: message not set", R`    this.failureMessage = string;
`, ""),
  fr("failed: code not set", R`    this.mErrorCode = "-999";
`, ""),
  fr("failed: code set before super()", R`    super.init$();
    this.failureMessage = string;
    this.mErrorCode = "-999";`, R`    this.mErrorCode = "-999";
    super.init$();
    this.failureMessage = string;`),
  fr("failed: getMessage returns the error code", R`    return this.failureMessage;`, R`    return this.mErrorCode;`),
  // ResultCollection
  rc("collection: list not made", R`    this.mPackageResultsCollection = JavaArrayList.new$<unknown>();
`, ""),
  rc("collection: hands out a new list", R`  getPackageResultsCollection(): JavaArrayList<unknown> | null {
    return this.mPackageResultsCollection;`, R`  getPackageResultsCollection(): JavaArrayList<unknown> | null {
    return JavaArrayList.new$<unknown>();`),
  rc("collection: not found is null", R`    let result: Result | null = Result.new$();`, R`    let result: Result | null = null;`),
  rc("collection: the last match, not the first", R`      result = result2;
      break;`, R`      result = result2;`),
  rc("collection: match inverted", R`      if (!(deref(deref(result2).getPackageCheckerName()) === string)) continue;`, R`      if (deref(deref(result2).getPackageCheckerName()) === string) continue;`),
  rc("collection: a result without a name compared as null", R`      if (!(deref(deref(result2).getPackageCheckerName()) === string)) continue;`, R`      if (!(deref(result2).getPackageCheckerName() === string)) continue;`),
  rc("collection: the result cast dropped", R`      const result2 = javaCheckCast(deref(this.mPackageResultsCollection).get(i), isResult, RESULT);`, R`      const result2 = deref(this.mPackageResultsCollection).get(i) as Result | null;`),
  rc("collection: addPackageResult adds nothing", R`    deref(this.mPackageResultsCollection).add(result);
`, ""),
  rc("collection: all passed starts false", R`    let bl = true;`, R`    let bl = false;`),
  rc("collection: a failure not recorded", R`      bl = false;
`, ""),
  rc("collection: all passed reads past a failure", R`      bl = false;
      break;`, R`      bl = false;`),
  rc("collection: a null result counted as passed", R`      if (deref(javaCheckCast(deref(this.mPackageResultsCollection).get(i), isResult, RESULT)).isPackageCheckerPassed()) continue;`, R`      if (javaCheckCast(deref(this.mPackageResultsCollection).get(i), isResult, RESULT)?.isPackageCheckerPassed() ?? true) continue;`),
  // Harness: the addTo step
  p(H, "harness: addTo adds nothing", R`          v = (l.add as (x: unknown) => boolean).call(l, arg(s.value));`, R`          v = true;`),
  p(H, "harness: addTo records nothing", R`          v = (l.add as (x: unknown) => boolean).call(l, arg(s.value));
          retDesc = "Z";`, R`          (l.add as (x: unknown) => boolean).call(l, arg(s.value));
          v = null;
          retDesc = "V";`),
];
let bad = 0;
for (const pl of plants) {
  const text = readFileSync(pl.file, "utf8");
  const n = text.split(pl.from).length - 1;
  if (n !== 1) { console.log(`from occurs ${n} times: ${pl.name}`); bad++; }
}
const names = new Set();
for (const pl of plants) { if (names.has(pl.name)) { console.log("duplicate name " + pl.name); bad++; } names.add(pl.name); }
if (bad > 0) process.exit(1);
const EQUIV = {
  "case: the value cast dropped":
    "getKey reads the map twice and casts both reads: the first read's cast, in the null test, still runs, on the same value (nothing changes the map between the reads), so a value that is not a String throws the same ClassCastException before the second read is reached. Planted, run: the scenario with a non-String value still records the ClassCastException.",
  "results: a null last result read as empty":
    "Without deref, the call on a null result is JavaScript's null property read, whose TypeError runtime.asJava turns into Java's NullPointerException, the exception deref throws: the replay records the same thing. Planted, run: the null-result scenario still records NullPointerException.",
};
const out = { plants: plants.filter((pl) => !(pl.name in EQUIV)), equivalent: plants.filter((pl) => pl.name in EQUIV).map((pl) => ({ name: pl.name, reason: EQUIV[pl.name] })) };
writeFileSync("oracle/plants/lms-results.json", JSON.stringify(out, null, 2) + "\n");
console.log(`plants ${out.plants.length} equivalent ${out.equivalent.length}`);
