// Writes oracle/plants/lms-session.json, run against test/lms-session.test.ts: plants for every statement of
// LMSSession and its memento. The setters, getters, defaults and the memento's copies are generated from
// tables (each one dropped or pointed at a neighbouring field); the logic (getTestCase, the package methods,
// the overall status, resetState, the memento round trip) is planted by hand. Checks that every "from"
// occurs exactly once in its file. Equivalents are planted, run and missed before their reasons are written.
// Run from port/: node scripts/plants-lms-session.mjs
import { readFileSync, writeFileSync } from "node:fs";
const R = String.raw;
const p = (file) => (name, from, to) => ({ name, file, from, to });
const s = p("src/org/adl/testsuite/rte/lms/util/LMSSession.ts");

// [field suffix, setter, getter, kind]: the session's values that have a setter and a getter.
const VALUES = [
  ["LMSName", "setLMSName", "getLMSName", "S"],
  ["LMSVersion", "setLMSVersion", "getLMSVersion", "S"],
  ["LMSVendor", "setLMSVendor", "getLMSVendor", "S"],
  ["L1Name", "setL1Name", "getL1Name", "S"],
  ["L1ID", "setL1ID", "getL1ID", "S"],
  ["L2Name", "setL2Name", "getL2Name", "S"],
  ["L2ID", "setL2ID", "getL2ID", "S"],
  ["L1EnrollSuccess", "setL1EnrollSuccess", "getL1EnrollSuccess", "Z"],
  ["L2EnrollSuccess", "setL2EnrollSuccess", "getL2EnrollSuccess", "Z"],
  ["DetailedFileURI", "setDetailedFileURI", "getDetailedFileURI", "S"],
  ["DetailedFileLastModified", "setDetailedFileLastModified", "getDetailedFileLastModified", "J"],
  ["ObjName", "setObjName", "getObjName", "S"],
];
const type = (k) => (k === "S" ? "string | null" : k === "Z" ? "boolean" : "bigint");
// Another field of the same type, for "returns the wrong field" plants.
const other = (f, k) => {
  const same = VALUES.filter((v) => v[3] === k && v[0] !== f).map((v) => v[0]);
  return k === "J" ? null : same[0];
};

const plants = [];
for (const [f, set, get, k] of VALUES) {
  plants.push(s(`${set}: not stored`, R`  ${set}(var1: ${type(k)}): void {
    this.m${f} = var1;`, R`  ${set}(var1: ${type(k)}): void {
    void var1;`));
  const o = other(f, k);
  plants.push(s(`${get}: another field`, R`  ${get}(): ${type(k)} {
    return this.m${f};`, R`  ${get}(): ${type(k)} {
    return ${o === null ? "0n" : `this.m${o}`};`));
}
// The constructor's defaults.
const DEFAULTS = [
  ["mIndex", "0", "1"],
  ["mLMSName", R`""`, "null"],
  ["mLMSVersion", R`""`, "null"],
  ["mLMSVendor", R`""`, "null"],
  ["mL1Name", R`""`, "null"],
  ["mL1ID", R`""`, "null"],
  ["mL2Name", R`""`, "null"],
  ["mL2ID", R`""`, "null"],
  ["mL1EnrollSuccess", "true", "false"],
  ["mL2EnrollSuccess", "true", "false"],
  ["mOverallStatus", "true", "false"],
  ["mDetailedFileURI", R`""`, "null"],
  ["mDetailedFileLastModified", "-1n", "0n"],
  ["mObjName", R`""`, "null"],
];
for (const [f, v, w] of DEFAULTS) plants.push(s(`default: ${f}`, R`    this.${f} = ${v};
`, R`    this.${f} = ${w};
`));
// The memento's defaults and its copies (setState) and restores (getState).
const MEM = [
  ["CurrentPackagesToRun", "setPackagesToRun", null, null],
  ["Index", "setIndex", "-1", "0"],
  ["LMSName", "setLMSName", R`""`, "null"],
  ["LMSVersion", "setLMSVersion", R`""`, "null"],
  ["LMSVendor", "setLMSVendor", R`""`, "null"],
  ["L1Name", "setL1Name", R`""`, "null"],
  ["L1ID", "setL1ID", R`""`, "null"],
  ["L2Name", "setL2Name", R`""`, "null"],
  ["L2ID", "setL2ID", R`""`, "null"],
  ["L1EnrollSuccess", "setL1EnrollSuccess", "false", "true"],
  ["L2EnrollSuccess", "setL2EnrollSuccess", "false", "true"],
  ["OverallStatus", "setOverallStatus", "true", "false"],
  ["DetailedFileURI", "setDetailedFileURI", R`""`, "null"],
  ["DetailedFileLastModified", "setDetailedFileLastModified", "-1n", "0n"],
  ["ObjName", "setObjName", R`""`, "null"],
];
for (const [f, set, v, w] of MEM) {
  if (v !== null) plants.push(s(`memento default: mem${f}`, R`    this.mem${f} = ${v};
`, R`    this.mem${f} = ${w};
`));
  plants.push(s(`memento setState: mem${f} not copied`, R`    this.mem${f} = outer.m${f};`, R`    void outer;`));
  plants.push(s(`memento getState: ${set} not restored`, R`    deref(LMSSession.instance).${set}(this.mem${f});`, R`    void deref;`));
}

plants.push(
  s("getInstance: a new one each time", R`    if (LMSSession.instance === null) {
      LMSSession.instance = LMSSession.new$();
    }

    return LMSSession.instance;`, R`    LMSSession.instance = LMSSession.new$();

    return LMSSession.instance;`),
  s("setPackagesToRun: not stored", R`    this.mCurrentPackagesToRun = var1;`, R`    void var1;`),
  s("getTestCase: no null test", R`    return this.mCurrentPackagesToRun !== null && this.mIndex`, R`    return this.mIndex`),
  s("getTestCase: reads one past the end", R`this.mIndex < this.mCurrentPackagesToRun.length ?`, R`this.mIndex <= this.mCurrentPackagesToRun.length ?`),
  s("getTestCase: index not advanced", R`at(this.mCurrentPackagesToRun, this.mIndex++)`, R`at(this.mCurrentPackagesToRun, this.mIndex)`),
  s("getTestCase: advanced before the read", R`at(this.mCurrentPackagesToRun, this.mIndex++)`, R`at(this.mCurrentPackagesToRun, ++this.mIndex)`),
  s("getTestCase: advanced only when the read succeeds", R`at(this.mCurrentPackagesToRun, this.mIndex++)`, R`((v) => (this.mIndex++, v))(at(this.mCurrentPackagesToRun, this.mIndex))`),
  s("getTestCase: null past the end", R`this.mIndex++) : "";`, R`this.mIndex++) : null;`),
  s("getIndex: zero", R`  getIndex(): number {
    return this.mIndex;`, R`  getIndex(): number {
    return 0;`),
  s("getOverallStatus: L1 not counted", R`    return this.mOverallStatus && this.mL1EnrollSuccess && this.mL2EnrollSuccess;`, R`    return this.mOverallStatus && this.mL2EnrollSuccess;`),
  s("getOverallStatus: L2 not counted", R`    return this.mOverallStatus && this.mL1EnrollSuccess && this.mL2EnrollSuccess;`, R`    return this.mOverallStatus && this.mL1EnrollSuccess;`),
  s("getOverallStatus: status not counted", R`    return this.mOverallStatus && this.mL1EnrollSuccess && this.mL2EnrollSuccess;`, R`    return this.mL1EnrollSuccess && this.mL2EnrollSuccess;`),
  s("setOverallStatus: replaces", R`    this.mOverallStatus = var1 && this.mOverallStatus;`, R`    this.mOverallStatus = var1;`),
  s("getNumOfChosenPackages: null gives 0", R`    return deref(this.mCurrentPackagesToRun).length;`, R`    return this.mCurrentPackagesToRun === null ? 0 : this.mCurrentPackagesToRun.length;`),
  s("getCurrentPackage: the next one", R`    return at(this.mCurrentPackagesToRun, this.mIndex - 1);`, R`    return at(this.mCurrentPackagesToRun, this.mIndex);`),
  s("getCurrentPackage: clamped", R`    return at(this.mCurrentPackagesToRun, this.mIndex - 1);`, R`    return at(this.mCurrentPackagesToRun, Math.max(0, Math.min(this.mIndex - 1, deref(this.mCurrentPackagesToRun).length - 1)));`),
  s("wasLastTest: one later", R`    return this.mIndex >= deref(this.mCurrentPackagesToRun).length;`, R`    return this.mIndex > deref(this.mCurrentPackagesToRun).length;`),
  s("wasLastTest: null is the last", R`    return this.mIndex >= deref(this.mCurrentPackagesToRun).length;`, R`    return this.mCurrentPackagesToRun === null || this.mIndex >= this.mCurrentPackagesToRun.length;`),
  s("setIndex: not stored", R`  setIndex(var1: number): void {
    this.mIndex = var1;`, R`  setIndex(var1: number): void {
    void var1;`),
  s("resetState: keeps the instance", R`    LMSSession.instance = null;
    LMSSession.instance = LMSSession.new$();`, R`    LMSSession.instance = LMSSession.instance ?? LMSSession.new$();`),
  s("resetState: resets this one instead", R`    LMSSession.instance = null;
    LMSSession.instance = LMSSession.new$();`, R`    this.init$();
    LMSSession.instance = this;`),
  s("setSessionStateFromMemento: anything accepted", R`    if (var1 instanceof LMSSession$LMSSessionMemento) {`, R`    if (var1 !== null) {
      if (var1 instanceof LMSSession$LMSSessionMemento)`),
  s("setSessionStateFromMemento: state not restored", R`      var1.getState(); // (LMSSession.LMSSessionMemento) var1 after its instanceof test: site C26`, R`      void var1;`),
  s("setSessionStateFromMemento: false on success", R`      var2 = true;`, R`      var2 = false;`),
  s("getMementoOfSessionState: state not taken", R`    var1.setState();
    return var1;`, R`    return var1;`),
  s("getMementoOfSessionState: of the shared instance", R`    const var1 = LMSSession$LMSSessionMemento.new$O(this);`, R`    const var1 = LMSSession$LMSSessionMemento.new$O(LMSSession.getInstance());`),
  s("memento: the outer session not kept", R`    this.this$0 = this$0;
    // super(): java.lang.Object`, R`    void this$0;
    // super(): java.lang.Object`),
  s("memento getState: restores into the current instance", R`    LMSSession.instance = LMSSession.new$();
    deref(LMSSession.instance).setPackagesToRun`, R`    LMSSession.getInstance();
    deref(LMSSession.instance).setPackagesToRun`),
  s("memento setState: null session skipped", R`    const outer = deref(this.this$0);`, R`    if (this.this$0 === null) return;
    const outer = this.this$0;`),
);

let bad = 0;
const names = new Set();
for (const pl of plants) {
  const n = readFileSync(pl.file, "utf8").split(pl.from).length - 1;
  if (n !== 1) { console.log(`from occurs ${n} times: ${pl.name}`); bad++; }
  if (names.has(pl.name)) { console.log("duplicate name " + pl.name); bad++; }
  names.add(pl.name);
}
if (bad > 0) process.exit(1);

const EQUIV = {};
const out = { plants: plants.filter((pl) => !(pl.name in EQUIV)), equivalent: plants.filter((pl) => pl.name in EQUIV).map((pl) => ({ name: pl.name, reason: EQUIV[pl.name] })) };
writeFileSync("oracle/plants/lms-session.json", JSON.stringify(out, null, 2) + "\n");
console.log(`oracle/plants/lms-session.json: plants ${out.plants.length} equivalent ${out.equivalent.length}`);
