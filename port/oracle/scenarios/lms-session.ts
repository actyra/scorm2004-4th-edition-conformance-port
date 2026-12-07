/**
 * Call scenarios for org.adl.testsuite.rte.lms.util.LMSSession and its memento, for oracle/call-oracle.js
 * with the LMS test applet's jars ("archive": "lms").
 *
 *   node --experimental-strip-types oracle/scenarios/lms-session.ts > oracle/scenarios/lms-session.json
 *   npm run oracle -- call oracle/scenarios/lms-session.json oracle/golden/lms-session.json
 *
 * - The shared instance and a fresh session's values; every setter, with values and with null.
 * - The package list: none (getTestCase "", and the three methods that dereference it), stepping through it
 *   past its end, a null package, an index past the end and below zero (getTestCase stores mIndex + 1
 *   before the array read throws), getCurrentPackage before the first getTestCase.
 * - The overall status: setOverallStatus can only clear it; either enrollment flag clears getOverallStatus.
 * - resetState; mementos: taken, restored into a new shared instance (the old one unchanged), restored
 *   twice, taken from an instance that is no longer the shared one; setSessionStateFromMemento with
 *   something else and null; a memento made directly, with its own defaults (index -1, both enrollment flags
 *   false) restored before setState; getState and setState called directly; the memento's fields.
 */
import type { Scenario, Step } from "./messages.ts";

const SES = "org.adl.testsuite.rte.lms.util.LMSSession";
const MEM = "org.adl.testsuite.rte.lms.util.LMSSession$LMSSessionMemento";
const S = "Ljava/lang/String;";
const O = "Ljava/lang/Object;";
const SESD = `L${SES.replace(/\./g, "/")};`;

const call = (as: string, method: string, desc: string, args: unknown[] = [], save?: string): Step => (save ? { call: as, method, desc, args, as: save } : { call: as, method, desc, args });
const instance = (as: string): Step => ({ static: SES, method: "getInstance", desc: `()${SESD}`, args: [], as });

const STRING_GETTERS = ["getLMSName", "getLMSVersion", "getLMSVendor", "getL1Name", "getL1ID", "getL2Name", "getL2ID", "getDetailedFileURI", "getObjName"];
/** Every getter that cannot throw, and the instance field. */
const readAll = (as: string): Step[] => [
  ...STRING_GETTERS.map((m) => call(as, m, `()${S}`)),
  call(as, "getIndex", "()I"),
  call(as, "getL1EnrollSuccess", "()Z"),
  call(as, "getL2EnrollSuccess", "()Z"),
  call(as, "getOverallStatus", "()Z"),
  call(as, "getDetailedFileLastModified", "()J"),
  { get: as, field: "mOverallStatus" },
  { get: as, field: "mCurrentPackagesToRun" },
];
/** The three methods that dereference the package list, and where getTestCase stands. */
const readPackages = (as: string): Step[] => [
  call(as, "getNumOfChosenPackages", "()I"),
  call(as, "getCurrentPackage", `()${S}`),
  call(as, "wasLastTest", "()Z"),
  call(as, "getIndex", "()I"),
];
/** Sets every value with a prefix on its text. */
const setAll = (as: string, p: string): Step[] => [
  call(as, "setLMSName", `(${S})V`, [`${p}LMS`]),
  call(as, "setLMSVersion", `(${S})V`, [`${p}1.0`]),
  call(as, "setLMSVendor", `(${S})V`, [`${p}Vendor`]),
  call(as, "setL1Name", `(${S})V`, [`${p}Learner One`]),
  call(as, "setL1ID", `(${S})V`, [`${p}L1`]),
  call(as, "setL2Name", `(${S})V`, [`${p}Learner Two`]),
  call(as, "setL2ID", `(${S})V`, [`${p}L2`]),
  call(as, "setDetailedFileURI", `(${S})V`, [`file:///${p}detailed.htm`]),
  call(as, "setDetailedFileLastModified", "(J)V", [{ long: "1234567890123" }]),
  call(as, "setObjName", `(${S})V`, [`${p}obj`]),
];

const scenarios: Scenario[] = [
  {
    name: "the shared instance, its values and the package list",
    archive: "lms",
    steps: [
      instance("s"),
      instance("s2"),
      { same: ["s", "s2"] },
      { get: SES, field: "instance" },
      ...readAll("s"),
      call("s", "getTestCase", `()${S}`),
      ...readPackages("s"),
      call("s", "commit", "()V"),
      ...setAll("s", ""),
      ...readAll("s"),
      call("s", "setLMSName", `(${S})V`, [null]),
      call("s", "setObjName", `(${S})V`, [null]),
      call("s", "setDetailedFileURI", `(${S})V`, [null]),
      call("s", "setDetailedFileLastModified", "(J)V", [{ long: "-9223372036854775808" }]),
      ...readAll("s"),
      call("s", "setPackagesToRun", `([${S})V`, [["p1", "p2", null]]),
      ...readPackages("s"),
      call("s", "getTestCase", `()${S}`),
      ...readPackages("s"),
      call("s", "getTestCase", `()${S}`),
      call("s", "getTestCase", `()${S}`),
      ...readPackages("s"),
      call("s", "getTestCase", `()${S}`),
      ...readPackages("s"),
      call("s", "setIndex", "(I)V", [10]),
      call("s", "getTestCase", `()${S}`),
      ...readPackages("s"),
      call("s", "setIndex", "(I)V", [-1]),
      call("s", "getTestCase", `()${S}`),
      ...readPackages("s"),
      call("s", "getTestCase", `()${S}`),
      ...readPackages("s"),
      call("s", "setPackagesToRun", `([${S})V`, [[]]),
      call("s", "setIndex", "(I)V", [0]),
      call("s", "getTestCase", `()${S}`),
      ...readPackages("s"),
      call("s", "setPackagesToRun", `([${S})V`, [null]),
      call("s", "getTestCase", `()${S}`),
      ...readPackages("s"),
    ],
  },
  {
    name: "the overall status and the enrollment flags",
    archive: "lms",
    steps: [
      instance("s"),
      call("s", "setOverallStatus", "(Z)V", [true]),
      call("s", "getOverallStatus", "()Z"),
      call("s", "setL1EnrollSuccess", "(Z)V", [false]),
      call("s", "getOverallStatus", "()Z"),
      call("s", "getL1EnrollSuccess", "()Z"),
      call("s", "setL1EnrollSuccess", "(Z)V", [true]),
      call("s", "setL2EnrollSuccess", "(Z)V", [false]),
      call("s", "getOverallStatus", "()Z"),
      call("s", "getL2EnrollSuccess", "()Z"),
      call("s", "setL2EnrollSuccess", "(Z)V", [true]),
      call("s", "getOverallStatus", "()Z"),
      call("s", "setOverallStatus", "(Z)V", [false]),
      call("s", "getOverallStatus", "()Z"),
      call("s", "setOverallStatus", "(Z)V", [true]),
      call("s", "getOverallStatus", "()Z"),
      { get: "s", field: "mOverallStatus" },
      call("s", "resetState", "()V"),
      call("s", "getOverallStatus", "()Z"),
      instance("t"),
      { same: ["s", "t"] },
      call("t", "getOverallStatus", "()Z"),
      call("t", "setOverallStatus", "(Z)V", [false]),
      call("t", "setL1EnrollSuccess", "(Z)V", [false]),
      call("t", "setL2EnrollSuccess", "(Z)V", [false]),
      call("t", "getOverallStatus", "()Z"),
    ],
  },
  {
    name: "mementos",
    archive: "lms",
    steps: [
      instance("s"),
      ...setAll("s", "m-"),
      call("s", "setPackagesToRun", `([${S})V`, [["a", "b", "c"]]),
      call("s", "getTestCase", `()${S}`),
      call("s", "setL1EnrollSuccess", "(Z)V", [false]),
      call("s", "setOverallStatus", "(Z)V", [false]),
      call("s", "getMementoOfSessionState", `()${O}`, [], "m"),
      { get: "m", field: "memIndex" },
      { get: "m", field: "memLMSName" },
      { get: "m", field: "memL1EnrollSuccess" },
      { get: "m", field: "memL2EnrollSuccess" },
      { get: "m", field: "memOverallStatus" },
      { get: "m", field: "memDetailedFileLastModified" },
      { get: "m", field: "memCurrentPackagesToRun" },
      { get: "m", field: "this$0" },
      // A new shared instance; the one s holds keeps its values.
      call("s", "resetState", "()V"),
      instance("s2"),
      { same: ["s", "s2"] },
      ...readAll("s2"),
      ...readAll("s"),
      ...readPackages("s"),
      // Restored into a third instance.
      call("s2", "setSessionStateFromMemento", `(${O})Z`, [{ ref: "m" }]),
      instance("s3"),
      { same: ["s3", "s2"] },
      { same: ["s3", "s"] },
      ...readAll("s3"),
      ...readPackages("s3"),
      call("s3", "getTestCase", `()${S}`),
      call("s3", "getTestCase", `()${S}`),
      // Restored again: the memento did not change.
      call("s3", "setSessionStateFromMemento", `(${O})Z`, [{ ref: "m" }]),
      instance("s4"),
      ...readPackages("s4"),
      call("s4", "getOverallStatus", "()Z"),
      // Not a memento.
      call("s4", "setSessionStateFromMemento", `(${O})Z`, ["x"]),
      call("s4", "setSessionStateFromMemento", `(${O})Z`, [null]),
      call("s4", "setSessionStateFromMemento", `(${O})Z`, [{ ref: "s4" }]),
      instance("s5"),
      { same: ["s4", "s5"] },
      // A memento taken from an instance that is no longer the shared one.
      call("s", "getMementoOfSessionState", `()${O}`, [], "m2"),
      call("s5", "setSessionStateFromMemento", `(${O})Z`, [{ ref: "m2" }]),
      instance("s6"),
      ...readAll("s6"),
      // A memento made directly keeps its own defaults until setState.
      { new: MEM, desc: `(${SESD})V`, args: [{ ref: "s6" }], as: "m3" },
      { get: "m3", field: "memIndex" },
      { get: "m3", field: "memL1EnrollSuccess" },
      { get: "m3", field: "memL2EnrollSuccess" },
      { get: "m3", field: "memOverallStatus" },
      { get: "m3", field: "memLMSName" },
      { get: "m3", field: "memDetailedFileLastModified" },
      call("m3", "getState", "()V"),
      instance("s7"),
      ...readAll("s7"),
      call("s7", "getTestCase", `()${S}`),
      call("s7", "getIndex", "()I"),
      // getState and setState called directly.
      call("m3", "setState", "()V"),
      { get: "m3", field: "memIndex" },
      { get: "m3", field: "memLMSName" },
      call("s7", "setLMSName", `(${S})V`, ["changed"]),
      call("m3", "getState", "()V"),
      instance("s8"),
      call("s8", "getLMSName", `()${S}`),
      call("s8", "getIndex", "()I"),
      // A memento whose session is null: setState dereferences it, getState does not.
      { new: MEM, desc: `(${SESD})V`, args: [null], as: "m4" },
      call("m4", "setState", "()V"),
      call("m4", "getState", "()V"),
      instance("s9"),
      call("s9", "getIndex", "()I"),
      call("s9", "getL1EnrollSuccess", "()Z"),
      call("s9", "getOverallStatus", "()Z"),
      // A memento of an instance that is not the shared one and now differs from it.
      call("s", "setLMSName", `(${S})V`, ["s-later"]),
      call("s", "getMementoOfSessionState", `()${O}`, [], "m5"),
      call("s9", "setSessionStateFromMemento", `(${O})Z`, [{ ref: "m5" }]),
      instance("s10"),
      call("s10", "getLMSName", `()${S}`),
      // A memento of a fresh session, whose enrollment flags are true (the memento's defaults are false).
      call("s10", "resetState", "()V"),
      instance("s11"),
      call("s11", "getMementoOfSessionState", `()${O}`, [], "m6"),
      { get: "m6", field: "memL1EnrollSuccess" },
      { get: "m6", field: "memL2EnrollSuccess" },
      call("s11", "setL1EnrollSuccess", "(Z)V", [false]),
      call("s11", "setL2EnrollSuccess", "(Z)V", [false]),
      call("s11", "setSessionStateFromMemento", `(${O})Z`, [{ ref: "m6" }]),
      instance("s12"),
      call("s12", "getL1EnrollSuccess", "()Z"),
      call("s12", "getL2EnrollSuccess", "()Z"),
      call("s12", "getOverallStatus", "()Z"),
    ],
  },
];

process.stdout.write(JSON.stringify(scenarios, null, 1) + "\n");
