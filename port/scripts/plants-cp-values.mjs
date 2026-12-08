// Writes oracle/plants/cp-values.json, run against test/cp-values.test.ts: hand plants for every member of
// ValidatorMessageWriter, MetadataData, ValidatorResult and org.adl.validator.util.Result (each initial value,
// each getter and setter crossed with a neighbor or dropped, each branch test inverted or moved off by one,
// each list swapped), and for the harness pieces the scenarios added (the w3cNode double and returning a
// double by name, in test/lib/doubles.ts and test/lib/call-replay.ts). Checks that every "from" occurs
// exactly once in its file. Two equivalents were planted, run and missed before their reasons were written.
// Run from port/: node scripts/plants-cp-values.mjs
import { readFileSync, writeFileSync } from "node:fs";
const R = String.raw;
const W = "src/org/adl/testsuite/contentpackage/util/logging/ValidatorMessageWriter.ts";
const M = "src/org/adl/testsuite/contentpackage/util/validator/MetadataData.ts";
const V = "src/org/adl/testsuite/contentpackage/util/validator/ValidatorResult.ts";
const U = "src/org/adl/validator/util/Result.ts";
const D = "test/lib/doubles.ts";
const H = "test/lib/call-replay.ts";
const p = (file, name, from, to) => ({ name, file, from, to });
const w = (name, from, to) => p(W, name, from, to);
const m = (name, from, to) => p(M, name, from, to);
const v = (name, from, to) => p(V, name, from, to);
const u = (name, from, to) => p(U, name, from, to);
const plants = [
  // ValidatorMessageWriter
  w("writer: summary list not made", R`    this.mSummaryMessages = JavaArrayList.new$<unknown>();
`, ""),
  w("writer: one list for both", R`    this.mDetailedMessages = JavaArrayList.new$<unknown>();`, R`    this.mDetailedMessages = this.mSummaryMessages;`),
  w("writer: the superclass constructor skipped", R`    super.init$();
`, ""),
  w("writer: text message on the detailed list", R`  override addSummaryLogMessage$IS(_n: number, string: string | null): void {
    deref(this.mSummaryMessages).add(string);`, R`  override addSummaryLogMessage$IS(_n: number, string: string | null): void {
    deref(this.mDetailedMessages).add(string);`),
  w("writer: text message passed to the shared log", R`  override addSummaryLogMessage$IS(_n: number, string: string | null): void {
    deref(this.mSummaryMessages).add(string);
  }`, R`  override addSummaryLogMessage$IS(_n: number, string: string | null): void {
    super.addSummaryLogMessage$IS(_n, string);
  }`),
  w("writer: LogMessage summary on the detailed list", R`    deref(this.mSummaryMessages).add(logMessage);`, R`    deref(this.mDetailedMessages).add(logMessage);`),
  w("writer: LogMessage summary passed to the shared log", R`  override addSummaryLogMessage$O(logMessage: LogMessage | null): void {
    deref(this.mSummaryMessages).add(logMessage);
  }`, R`  override addSummaryLogMessage$O(logMessage: LogMessage | null): void {
    super.addSummaryLogMessage$O(logMessage);
  }`),
  w("writer: detailed message on the summary list", R`    deref(this.mDetailedMessages).add(logMessage);`, R`    deref(this.mSummaryMessages).add(logMessage);`),
  w("writer: detailed message passed to the shared log", R`  override addDetailedLogMessage(logMessage: LogMessage | null): void {
    deref(this.mDetailedMessages).add(logMessage);
  }`, R`  override addDetailedLogMessage(logMessage: LogMessage | null): void {
    super.addDetailedLogMessage(logMessage);
  }`),
  w("writer: getSummaryLogMessages returns the detailed list", R`  protected getSummaryLogMessages(): JavaArrayList<unknown> | null {
    return this.mSummaryMessages;`, R`  protected getSummaryLogMessages(): JavaArrayList<unknown> | null {
    return this.mDetailedMessages;`),
  w("writer: getDetailedLogMessages returns the summary list", R`  protected getDetailedLogMessages(): JavaArrayList<unknown> | null {
    return this.mDetailedMessages;`, R`  protected getDetailedLogMessages(): JavaArrayList<unknown> | null {
    return this.mSummaryMessages;`),
  // MetadataData
  m("metadata: profile type starts null", R`    this.mApplicationProfileType = "";
`, ""),
  m("metadata: location starts null", R`    this.mLocation = "";
  }`, R`  }`),
  m("metadata: identifier starts empty", R`    this.mLocation = "";
  }`, R`    this.mLocation = "";
    this.mIdentifier = "";
  }`),
  m("metadata: getApplicationProfileType returns the location", R`    return this.mApplicationProfileType;`, R`    return this.mLocation;`),
  m("metadata: getLocation returns the identifier", R`  getLocation(): string | null {
    return this.mLocation;`, R`  getLocation(): string | null {
    return this.mIdentifier;`),
  m("metadata: getRootLOMNode returns null", R`    return this.mRootLOMNode;`, R`    return null;`),
  m("metadata: getIdentifier returns the profile type", R`    return this.mIdentifier;`, R`    return this.mApplicationProfileType;`),
  m("metadata: inline test inverted", R`    if (this.getRootLOMNode() === null) {`, R`    if (this.getRootLOMNode() !== null) {`),
  m("metadata: inline always true", R`      bl = false;
`, ""),
  m("metadata: setApplicationProfileType ignored", R`    this.mApplicationProfileType = string;
`, ""),
  m("metadata: setLocation ignored", R`    this.mLocation = string;
`, ""),
  m("metadata: setRootLOMNode ignored", R`    this.mRootLOMNode = node;
`, ""),
  m("metadata: setIdentifier sets the location", R`    this.mIdentifier = string;`, R`    this.mLocation = string;`),
  // ValidatorResult
  v("result: manifest outcome starts true", R`    this.mManifestOutcome = false;
    this.mMetadataOutcomes`, R`    this.mManifestOutcome = true;
    this.mMetadataOutcomes`),
  v("result: outcome list not made", R`    this.mMetadataOutcomes = JavaArrayList.new$<unknown>();
`, ""),
  v("result: submanifest starts true", R`    this.mSubmanifestReferenced = false;
    this.mExternalFileReferenced = false;`, R`    this.mSubmanifestReferenced = true;
    this.mExternalFileReferenced = false;`),
  v("result: external file starts true", R`    this.mExternalFileReferenced = false;
    this.mExecuteScoTesting = false;`, R`    this.mExternalFileReferenced = true;
    this.mExecuteScoTesting = false;`),
  v("result: SCO testing starts true", R`    this.mExecuteScoTesting = false;
  }`, R`    this.mExecuteScoTesting = true;
  }`),
  v("result: getManifestOutcome reads SCO testing", R`    return this.mManifestOutcome;`, R`    return this.mExecuteScoTesting;`),
  v("result: setManifestOutcome ignored", R`    this.mManifestOutcome = bl;
`, ""),
  v("result: getMetadataOutcomes returns null", R`    return this.mMetadataOutcomes;`, R`    return null;`),
  v("result: setMetadataOutcomes ignored", R`    this.mMetadataOutcomes = list;
`, ""),
  v("result: getSubmanifestReferenced reads external file", R`    return this.mSubmanifestReferenced;`, R`    return this.mExternalFileReferenced;`),
  v("result: setSubmanifestReferenced ignored", R`    this.mSubmanifestReferenced = bl;
`, ""),
  v("result: getExternalFileReferenced reads submanifest", R`    return this.mExternalFileReferenced;`, R`    return this.mSubmanifestReferenced;`),
  v("result: setExternalFileReferenced ignored", R`    this.mExternalFileReferenced = bl;
`, ""),
  v("result: getExecuteScoTesting reads manifest", R`    return this.mExecuteScoTesting;`, R`    return this.mManifestOutcome;`),
  v("result: setExecuteScoTesting ignored", R`    this.mExecuteScoTesting = bl;
`, ""),
  // org.adl.validator.util.Result
  u("util result: passed starts false", R`    this.mIsPackageCheckerPassed = true;
`, ""),
  u("util result: skipped starts true", R`    this.mIsCheckerSkipped = false;
    this.mIsTestStopped = false;
    this.mOverallStatusMessage`, R`    this.mIsCheckerSkipped = true;
    this.mIsTestStopped = false;
    this.mOverallStatusMessage`),
  u("util result: stopped starts true", R`    this.mIsTestStopped = false;
    this.mOverallStatusMessage`, R`    this.mIsTestStopped = true;
    this.mOverallStatusMessage`),
  u("util result: one list for both", R`    this.mPackageCheckerMessages = JavaArrayList.new$<ValidatorMessage | null>();`, R`    this.mPackageCheckerMessages = this.mOverallStatusMessage;`),
  u("util result: isCheckerSkipped reads stopped", R`    return this.mIsCheckerSkipped;`, R`    return this.mIsTestStopped;`),
  u("util result: isPackageCheckerPassed always true", R`    return this.mIsPackageCheckerPassed;`, R`    return true;`),
  u("util result: isTestStopped reads skipped", R`    return this.mIsTestStopped;`, R`    return this.mIsCheckerSkipped;`),
  u("util result: getPackageCheckerMessages returns the overall list", R`  getPackageCheckerMessages(): JavaArrayList<ValidatorMessage | null> | null {
    return this.mPackageCheckerMessages;`, R`  getPackageCheckerMessages(): JavaArrayList<ValidatorMessage | null> | null {
    return this.mOverallStatusMessage;`),
  u("util result: getPackageCheckerName returns null", R`    return this.mPackageCheckerName;`, R`    return null;`),
  u("util result: getOverallStatusMessage returns the checker list", R`  getOverallStatusMessage(): JavaArrayList<ValidatorMessage | null> | null {
    return this.mOverallStatusMessage;`, R`  getOverallStatusMessage(): JavaArrayList<ValidatorMessage | null> | null {
    return this.mPackageCheckerMessages;`),
  u("util result: setCheckerSkipped ignored", R`    this.mIsCheckerSkipped = bl;
`, ""),
  u("util result: setPackageCheckerPassed ignored", R`    this.mIsPackageCheckerPassed = bl;
`, ""),
  u("util result: setTestStopped ignored", R`    this.mIsTestStopped = bl;
`, ""),
  u("util result: a null message not dereferenced", R`    if (deref(deref(validatorMessage).getMessageText()).indexOf("[") !== -1`, R`    if (validatorMessage !== null && deref(deref(validatorMessage).getMessageText()).indexOf("[") !== -1`),
  u("util result: a null text not dereferenced", R`    if (deref(deref(validatorMessage).getMessageText()).indexOf("[") !== -1`, R`    if ((deref(validatorMessage).getMessageText() ?? "").indexOf("[") !== -1`),
  u("util result: rewrite without a bracket", R`    if (deref(deref(validatorMessage).getMessageText()).indexOf("[") !== -1 &&`, R`    if (true &&`),
  u("util result: rewrite at 1000 characters", R`.length > 1000) {
      deref(this.mPackageCheckerMessages)`, R`.length >= 1000) {
      deref(this.mPackageCheckerMessages)`),
  u("util result: rewrite at 999 characters", R`.length > 1000) {
      deref(this.mPackageCheckerMessages)`, R`.length > 999) {
      deref(this.mPackageCheckerMessages)`),
  u("util result: long messages not rewritten", R`.length > 1000) {
      deref(this.mPackageCheckerMessages)`, R`.length > 1000 && false) {
      deref(this.mPackageCheckerMessages)`),
  u("util result: rewrite keeps the old text", R`this.processMessage(deref(validatorMessage).getMessageText())));`, R`deref(validatorMessage).getMessageText()));`),
  u("util result: rewrite takes type 0", R`ValidatorMessage.new$IS(deref(validatorMessage).getMessageType(),`, R`ValidatorMessage.new$IS(0,`),
  u("util result: rewritten message on the overall list", R`      deref(this.mPackageCheckerMessages).add(ValidatorMessage.new$IS(`, R`      deref(this.mOverallStatusMessage).add(ValidatorMessage.new$IS(`),
  u("util result: short message dropped", R`    } else {
      deref(this.mPackageCheckerMessages).add(validatorMessage);
    }`, R`    } else {
    }`),
  u("util result: overall message on the checker list", R`    deref(this.mOverallStatusMessage).add(validatorMessage);`, R`    deref(this.mPackageCheckerMessages).add(validatorMessage);`),
  u("util result: setPackageCheckerName ignored", R`    this.mPackageCheckerName = string;
`, ""),
  u("process: a null text not dereferenced", R`    if (deref(string).indexOf("[") !== -1) {`, R`    if (string !== null && string.indexOf("[") !== -1) {`),
  u("process: bracket test inverted", R`    if (deref(string).indexOf("[") !== -1) {`, R`    if (deref(string).indexOf("[") === -1) {`),
  u("process: the close bracket searched from the open one", R`      const n2 = string2.indexOf("]");`, R`      const n2 = string2.indexOf("]", n);`),
  u("process: last close bracket", R`      const n2 = string2.indexOf("]");`, R`      const n2 = string2.lastIndexOf("]");`),
  u("process: prefix keeps the bracket", R`      const string3 = javaSubstring(string2, 0, n);`, R`      const string3 = javaSubstring(string2, 0, n + 1);`),
  u("process: value starts at the bracket", R`      let string4 = javaSubstring(string2, n + 1, n2);`, R`      let string4 = javaSubstring(string2, n, n2);`),
  u("process: rest starts at the bracket", R`      const string5 = javaSubstring(string2, n2 + 1, string2.length);`, R`      const string5 = javaSubstring(string2, n2, string2.length);`),
  u("process: substring bounds not checked", R`      let string4 = javaSubstring(string2, n + 1, n2);`, R`      let string4 = string2.substring(n + 1, n2);`),
  u("process: limit at 1000", R`      if (string4.length > 1000) {`, R`      if (string4.length >= 1000) {`),
  u("process: limit at 1001", R`      if (string4.length > 1000) {`, R`      if (string4.length > 1001) {`),
  u("process: replacement text", R`"Original value removed due to size"`, R`"Original value removed"`),
  u("process: no recursion", R`javaValueOf(this.processMessage(string5))`, R`string5`),
  u("process: no bracket returns empty", R`    }
    return string;
  }`, R`    }
    return "";
  }`),
  // The harness pieces
  p(D, "double: w3cNode unknown", R`  if (name === "w3cNode") {`, R`  if (name === "w3cNodes") {`),
  p(D, "double: w3cNode not registered", R`    madeDoubles.set(n, name);
`, ""),
  p(D, "double: registered under another name", R`    madeDoubles.set(n, name);`, R`    madeDoubles.set(n, "node");`),
  p(H, "harness: a returned double recorded as an object", R`  if (dbl !== undefined) return { double: dbl };
`, ""),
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
  "writer: the superclass constructor skipped": R`ValidatorWriter has no fields and its constructor is the implicit one, which only calls Object's (decompiled/cfr ValidatorWriter.java has no constructor); its translation's init$ is empty, so skipping it changes nothing. Planted and run: missed.`,
  "util result: rewrite without a bracket": R`With no "[" in the text, processMessage returns the text it was given, so the rewritten message is a new ValidatorMessage with the same type and text: ValidatorMessage has no setters (its constructor sets the type and text, and mTestID keeps ""), and it does not override equals, so only identity could tell the two apart. No caller of getPackageCheckerMessages compares messages by identity or looks one up in the list (grep of decompiled/cfr: ManifestTester and ValidatorLogger iterate and read getMessageType, getMessageText and toString; PackageProcessor copies each into a new message; no contains, indexOf, remove or identityHashCode on them). Planted and run: missed.`,
};
const kept = plants.filter((pl) => !(pl.name in EQUIV));
if (kept.length !== plants.length - Object.keys(EQUIV).length) throw new Error("equivalents not found");
const out = { plants: kept, equivalent: Object.entries(EQUIV).map(([name, reason]) => ({ name, reason })) };
writeFileSync("oracle/plants/cp-values.json", JSON.stringify(out, null, 2) + "\n");
console.log(`plants ${out.plants.length} equivalent ${out.equivalent.length}`);
