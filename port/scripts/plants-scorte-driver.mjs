// Writes oracle/plants/scorte-driver.json, run against test/scorte-driver.test.ts: the proposer's candidates
// (scripts/propose-plants.mjs) for SCORTEDriver and its four PrivilegedAction classes, plus hand plants on what
// the proposer's kinds do not reach: the kept quirks (one SCO counted as two, the SCO count not reset for a
// list, endTest's first and third flags, doFileInput without unNull, a newLine after the last piece, the
// loggers' misspelled names), the "|" and "," swaps both ways, String.split's dropped trailing pieces, the
// case-sensitive ".txt" test, the bounds-checked SCO list read, every Messages.unNull, the page's eval texts,
// the arguments each delegate and PrivilegedLogSetup pass on, and the file actions' close calls. Every `from`
// must occur exactly once in its member. Mutants that survive a run and are then shown equivalent go to EQUIV
// with their reasons.
//
// Not planted:
// - start()'s spin (`while (!AppletList.hasApplet("logInterface"))`): any change that lets it run its body
//   loops forever on the port's one thread; every scenario registers "logInterface" first, and a change that
//   skips the wait cannot be seen for the same reason. It is in HANGS.
// - The three dead arms (abortSCOTest's NullPointerException handler, the always-false blank-line skip, the
//   always-false newLine skip): each is a coverage exemption, and a change to it cannot change a run.
// - start()'s second JSObject.getWindow(this), whose answer is dropped: the windows table logs nothing.
// Usage, from port/:
//   node scripts/propose-plants.mjs . <proposed.json> src/org/adl/testsuite/rte/sco/SCORTEDriver.ts
//   node scripts/plants-scorte-driver.mjs . <proposed.json>
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [root, proposedFile] = process.argv.slice(2);
const A = "src/org/adl/testsuite/rte/sco/SCORTEDriver.ts";
const text = readFileSync(join(root, A), "utf8");

function check(p) {
  const n = text.split(p.from).length - 1;
  if (n !== 1) throw new Error(`${p.name}: "from" occurs ${n} times`);
  if (p.from === p.to) throw new Error(`${p.name}: no change`);
  return p;
}
/** The body of one member: from its @port tag to the next tag. */
function member(m) {
  const start = text.indexOf(`java:org.adl.testsuite.rte.sco.${m}`);
  if (start < 0) throw new Error(`no tag for ${m}`);
  const end = text.indexOf("// @port", start + 1);
  return text.slice(start, end < 0 ? text.length : end);
}
/** A plant on the one occurrence of `from` inside a member; widened to start at the member's tag. */
function inMember(m, name, from, to) {
  const body = member(m);
  if (body.split(from).length - 1 !== 1) throw new Error(`${name}: "from" not once in ${m}`);
  const fromAt = body.indexOf(from);
  const slice = body.slice(0, fromAt + from.length);
  return check({ name, file: A, from: slice, to: slice.slice(0, fromAt) + to });
}
const plant = (name, from, to) => check({ name, file: A, from, to });

const proposed = JSON.parse(readFileSync(proposedFile, "utf8"));
const kept = (Array.isArray(proposed) ? proposed : proposed.plants).map(check);

const FI = "SCORTEDriver$PrivilegedFileInput#run()Ljava/lang/Object;";
const FO = "SCORTEDriver$PrivilegedFileOutput#run()Ljava/lang/Object;";
const LS = "SCORTEDriver$PrivilegedLogSetup#run()Ljava/lang/Object;";
const ST = "SCORTEDriver#startTest(";
const hand = [
  // init and start
  plant("init: registered under another name", `AppletList.register("APIImplementation", this);`, `AppletList.register("APIImpl", this);`),
  plant("init: no registration", `    AppletList.register("APIImplementation", this);\n`, ``),
  plant("init: LogConfig told it is the LMS side", `var1.configure(this.mEnvironmentVariable, false);`, `var1.configure(this.mEnvironmentVariable, true);`),
  plant("init: the logger's name", `this.mLogger = Logger.getLogger("org.adl.util.debug.testsuite");`, `this.mLogger = Logger.getLogger("org.adl.util.debug");`),
  plant("start: another eval text", `eval("loadComplete()")`, `eval("loadComplete();")`),
  plant("getAppletInfo: one space dropped", `"Title: SCORTEDriver Implementation \\nAuthor`, `"Title: SCORTEDriver Implementation\\nAuthor`),
  plant("getParameterInfo: the middle cell", `[["None", "", "This applet`, `[["None", null as unknown as string, "This applet`),
  // setTestIDInfo
  plant("setTestIDInfo: the date without unNull", `setDate(Messages.unNull(var1))`, `setDate(var1)`),
  plant("setTestIDInfo: the version from the product", `setVersion(Messages.unNull(var3))`, `setVersion(Messages.unNull(var2))`),
  plant("setTestIDInfo: the vendor without unNull", `setVendor(Messages.unNull(var4))`, `setVendor(var4)`),
  // startTest
  plant("startTest: the time-out without unNull", `this.mTimeoutPeriod = Messages.unNull(var2);`, `this.mTimeoutPeriod = var2;`),
  plant("startTest: the first value without unNull", `this.mInitData.add(Messages.unNull(var3));`, `this.mInitData.add(var3);`),
  plant("startTest: the last value without unNull", `this.mInitData.add(Messages.unNull(var14));`, `this.mInitData.add(var14);`),
  plant("startTest: two values swapped", `    this.mInitData.add(Messages.unNull(var4));\n    this.mInitData.add(Messages.unNull(var5));`, `    this.mInitData.add(Messages.unNull(var5));\n    this.mInitData.add(Messages.unNull(var4));`),
  plant("startTest: one SCO counted as one", `this.mNumberOfScos = 2;`, `this.mNumberOfScos = 1;`),
  plant("startTest: one SCO, the count not reset", `      this.mScoCount = 0;\n      this.mNumberOfScos = 2;`, `      this.mNumberOfScos = 2;`),
  plant("startTest: one SCO, a new array every time", `      if (this.mScoList === null) {`, `      if (true) {`),
  plant("startTest: a list, the count reset", `      this.mNumberOfScos = this.mScoList.length;`, `      this.mNumberOfScos = this.mScoList.length;\n      this.mScoCount = 0;`),
  plant("startTest: a list split keeping trailing empties", `javaSplit(Messages.unNull(var1), ",", 0)`, `javaSplit(Messages.unNull(var1), ",", -1)`),
  plant("startTest: a list's | not made ,", `this.mScoList[var15] = javaReplaceChar(this.mScoList[var15], "|", ",");`, `this.mScoList[var15] = this.mScoList[var15];`),
  plant("startTest: a list's last name not made ,", `var15 < this.mScoList.length; var15++`, `var15 < this.mScoList.length - 1; var15++`),
  plant("startTest: the SCO list read without bounds", `arrayAt(this.mScoList, this.mScoCount)`, `(this.mScoList[this.mScoCount] ?? null)`),
  plant("startTest: the list's first name always", `arrayAt(this.mScoList, this.mScoCount)`, `arrayAt(this.mScoList, 0)`),
  plant("startTest: the list's , test", `indexOf(",") === -1`, `indexOf("|") === -1`),
  // endTest and abortSCOTest
  plant("endTest: the tester given the first and second flags", `deref(this.mSCORTETester).endTest(var1, var3);`, `deref(this.mSCORTETester).endTest(var1, var2);`),
  plant("endTest: the tester given the flags swapped", `deref(this.mSCORTETester).endTest(var1, var3);`, `deref(this.mSCORTETester).endTest(var3, var1);`),
  plant("endTest: step4 on the second flag set", `      if (!var2) {`, `      if (var2) {`),
  plant("endTest: step4's text", `eval("step4()")`, `eval("step4();")`),
  plant("endTest: showCheck's text", `eval("showCheck()")`, `eval("showCheck();")`),
  plant("endTest: no ENDLOG", `      deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(8, ""));\n      deref(this.mJsroot).eval("showCheck()");`, `      deref(this.mJsroot).eval("showCheck()");`),
  plant("endTest: the ENDLOG to the detailed log", `      deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(8, ""));\n      deref(this.mJsroot).eval("showCheck()");`, `      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(8, ""));\n      deref(this.mJsroot).eval("showCheck()");`),
  plant("endTest: the more-SCOs message", `"In SCORTEDriver.endTest(): More SCOs to launch, launching next SCO"`, `"In SCORTEDriver.endTest(): More SCOs to launch"`),
  plant("endTest: the no-more-SCOs message's level", `      deref(this.mLogger).finer("In SCORTEDriver.endTest(): No more SCOs`, `      deref(this.mLogger).fine("In SCORTEDriver.endTest(): No more SCOs`),
  plant("abortSCOTest: the detailed log not ended", `      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(8, ""));\n`, ``),
  plant("abortSCOTest: the summary log not ended", `      deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(8, ""));\n      DetailedLogMessageCollection`, `      DetailedLogMessageCollection`),
  plant("abortSCOTest: the exit not logged", `    deref(this.mLogger).exiting("SCORTEDriver", "abortSCOTest()");\n`, ``),
  // the setters and checks
  plant("setResourceType: nothing kept", `    this.mResourceType = var1;\n`, ``),
  plant("setIsBrowserNetscape: nothing kept", `    this.mIsBrowserNetscape = var1;\n`, ``),
  plant("setIsScoPartOfCP: nothing kept", `    this.mIsScoInContentPackage = var1;\n`, ``),
  plant("checkTimeSpanType: the validator told no time zone", `DateTimeValidator.new$Z(true)`, `DateTimeValidator.new$Z(false)`),
  // the API delegates
  inMember("SCORTEDriver#Initialize(", "Initialize: the flag not passed on", `.Initialize(var1, var2)`, `.Initialize(var1, true)`),
  inMember("SCORTEDriver#Terminate(", "Terminate: the flag not passed on", `.Terminate(var1, var2)`, `.Terminate(var1, true)`),
  inMember("SCORTEDriver#GetValue(", "GetValue: the flag not passed on", `.GetValue(var1, var2)`, `.GetValue(var1, true)`),
  inMember("SCORTEDriver#SetValue(", "SetValue: the flag not passed on", `.SetValue(var1, var2, var3)`, `.SetValue(var1, var2, true)`),
  inMember("SCORTEDriver#Commit(", "Commit: the flag not passed on", `.Commit(var1, var2)`, `.Commit(var1, true)`),
  inMember("SCORTEDriver#GetErrorString(", "GetErrorString: the flag not passed on", `.GetErrorString(var1, var2)`, `.GetErrorString(var1, true)`),
  inMember("SCORTEDriver#GetDiagnostic(", "GetDiagnostic: the flag not passed on", `.GetDiagnostic(var1, var2)`, `.GetDiagnostic(var1, true)`),
  inMember("SCORTEDriver#GetValue(", "GetValue: logged as setValue", `entering("SCORTEDriver", "getValue()")`, `entering("SCORTEDriver", "setValue()")`),
  inMember("SCORTEDriver#GetLastError(", "GetLastError: not logged", `    deref(this.mLogger).entering("SCORTEDriver", "getLastError()");\n`, ``),
  inMember("SCORTEDriver#isTestCompliant(", "isTestCompliant: always true", `return deref(this.mSCORTETester).isTestCompliant();`, `deref(this.mSCORTETester); return true;`),
  // doWriteLogEntry
  plant("doWriteLogEntry: the numbers swapped", `writeLogEntry(parseJavaInt(Messages.unNull(var1)), parseJavaInt(Messages.unNull(var2)), Messages.unNull(var3))`, `writeLogEntry(parseJavaInt(Messages.unNull(var2)), parseJavaInt(Messages.unNull(var1)), Messages.unNull(var3))`),
  plant("doWriteLogEntry: the text without unNull", `parseJavaInt(Messages.unNull(var2)), Messages.unNull(var3))`, `parseJavaInt(Messages.unNull(var2)), var3)`),
  plant("doWriteLogEntry: a lenient parse", `writeLogEntry(parseJavaInt(Messages.unNull(var1))`, `writeLogEntry((Number.parseInt(Messages.unNull(var1)) | 0)`),
  // the file methods
  plant("doFileOutput: the path without unNull", `new$OOSS(this, this, Messages.unNull(var1), Messages.unNull(var2))`, `new$OOSS(this, this, var1, Messages.unNull(var2))`),
  plant("doFileOutput: the text without unNull", `new$OOSS(this, this, Messages.unNull(var1), Messages.unNull(var2))`, `new$OOSS(this, this, Messages.unNull(var1), var2)`),
  plant("doFileInput: the path with unNull", `SCORTEDriver$PrivilegedFileInput.new$OOS(this, this, var1)`, `SCORTEDriver$PrivilegedFileInput.new$OOS(this, this, Messages.unNull(var1))`),
  // PrivilegedFileInput
  inMember(FI, "FileInput: , not made |", `javaReplaceChar(deref(var1), ",", "|")`, `deref(var1)`),
  inMember(FI, "FileInput: no , after a line", `javaReplaceChar(deref(var1), ",", "|") + ","`, `javaReplaceChar(deref(var1), ",", "|")`),
  inMember(FI, "FileInput: blank lines skipped", `if (false /* var1 == "" */) continue;`, `if (var1 === "") continue;`),
  inMember(FI, "FileInput: any name read", `if (deref(this.mFile).toString().endsWith(".txt")) {`, `if (true) {`),
  inMember(FI, "FileInput: .txt in any case", `if (deref(this.mFile).toString().endsWith(".txt")) {`, `if (deref(this.mFile).toString().toLowerCase().endsWith(".txt")) {`),
  inMember(FI, "FileInput: the text kept from before", `    this.mTxtDocument = "";\n    let var1`, `    let var1`),
  inMember(FI, "FileInput: the entry's logger name", `entering("SCORTEDriver.PrivilegedFileInput", "run()")`, `entering("SCORTEDriver.PrivilegedFileIO", "run()")`),
  inMember(FI, "FileInput: the exit not logged", `    deref(deref(this.this$0).mLogger).exiting("SCORTEDriver.PrivilegedFileInput", "run()");\n`, ``),
  // PrivilegedFileOutput
  inMember(FO, "FileOutput: | not made ,", `var2[var3] = javaReplaceChar(var2[var3], "|", ",");`, `var2[var3] = var2[var3];`),
  inMember(FO, "FileOutput: no newLine after the last piece", `if (var3 === var2.length) continue;`, `if (var3 === var2.length - 1) continue;`),
  inMember(FO, "FileOutput: no newLine", `          var1.newLine();\n`, ``),
  inMember(FO, "FileOutput: trailing empty pieces kept", `javaSplit(this.mTxtDocument, ",")`, `javaSplit(this.mTxtDocument, ",", -1)`),
  inMember(FO, "FileOutput: any name written", `if (deref(this.mFile).toString().endsWith(".txt")) {`, `if (true) {`),
  inMember(FO, "FileOutput: .txt in any case", `if (deref(this.mFile).toString().endsWith(".txt")) {`, `if (deref(this.mFile).toString().toLowerCase().endsWith(".txt")) {`),
  inMember(FO, "FileOutput: not closed", `      var1.close();\n`, ``),
  inMember(FO, "FileOutput: the entry's logger name spelled", `entering("SCORTEDriver.PrivilegedFileIO", "run()")`, `entering("SCORTEDriver.PrivilegedFileOutput", "run()")`),
  inMember(FO, "FileOutput: the exit's logger name spelled", `exiting("SCORTEDriver.PrivilegedFileOoutput", "run()")`, `exiting("SCORTEDriver.PrivilegedFileOutput", "run()")`),
  // PrivilegedInitSCOTestClass and PrivilegedLogSetup
  plant("InitSCOTestClass: the tester without the home", `SCORTETester.new$S(deref(this.this$0).mEnvironmentVariable)`, `SCORTETester.new$S(null)`),
  inMember(LS, "LogSetup: the resource type not passed", `    deref(d.mSCORTETester).setResourceType(SCORTEDriver.access$000(d));\n`, ``),
  inMember(LS, "LogSetup: never in a content package", `this.scoDocument, d.mIsScoInContentPackage);`, `this.scoDocument, false);`),
  inMember(LS, "LogSetup: no page for the tester", `initializeSCOTester(SCORTEDriver.access$100(d)`, `initializeSCOTester(null`),
  inMember(LS, "LogSetup: the time-out not passed", `SCORTEDriver.access$200(d), SCORTEDriver.access$300(d))`, `"5", SCORTEDriver.access$300(d))`),
  inMember(LS, "LogSetup: the values not passed", `SCORTEDriver.access$200(d), SCORTEDriver.access$300(d))`, `SCORTEDriver.access$200(d), null)`),
  inMember(LS, "LogSetup: the count not moved", `    d.mScoCount++;\n`, ``),
  inMember(LS, "LogSetup: the count moved before validateSCO", `    deref(d.mSCORTETester).validateSCO(this.scoDocument, SCORTEDriver.access$200(d), SCORTEDriver.access$300(d));\n    d.mScoCount++;`, `    d.mScoCount++;\n    deref(d.mSCORTETester).validateSCO(this.scoDocument, SCORTEDriver.access$200(d), SCORTEDriver.access$300(d));`),
];

const EQUIV = {
  "org.adl.testsuite.rte.sco.SCORTEDriver#startTest: constant (SCORTEDriver.ts line 170)":
    "Vector(13) instead of Vector(12): a Vector's initial capacity is not observable through anything the tester or the scenarios read (size, get, elements); it only decides when the array grows.",
  "FileInput: the text kept from before":
    "Equivalent: each doFileInput makes a new PrivilegedFileInput, whose constructor sets mTxtDocument to \"\", and runs it once, so run()'s own reset always finds \"\" already there.",
  // The two below can change a run of the original, but not one these scenarios can record; each is stated as such.
  "InitSCOTestClass: the tester without the home":
    "Not observable here: the tester's LogFileGenerator reads its home only to name and fill a log folder when none was set (LogFileGenerator.createTestFolderName, copyRequiredFiles), and every scenario sets one with setTestLogFolder first, as it must, or the oracle would write logs under the home, outside the scenario's folder. LogFileGenerator's own replay covers both paths.",
  "init: LogConfig told it is the LMS side":
    "Not observable here: configure's flag is read only after adllog.properties loads, and init() reads it from the test home cmd.exe reports, which these scenarios point at a missing folder (the replay's file system cannot hold the oracle's real home, and a loaded configuration resets the log capture). LogConfig's own replay (log-config.test.ts) pins what the flag does.",
};
// Mutants that make the replay loop forever (the plant runner has no timeout, so they are kept apart).
const HANGS = {};
const spin = {
  name: "start: the spin's test inverted",
  file: A,
  from: `while (!AppletList.hasApplet("logInterface")) { /* spin */ }`,
  to: `while (AppletList.hasApplet("logInterface")) { /* spin */ }`,
  observed: "Not run: every scenario that calls start() registers \"logInterface\" first, so the inverted test spins forever on the port's one thread (the plant runner has no timeout). The original with this change would spin too, until the log applet was removed.",
};
check(spin);
const all = [...kept, ...hand].filter((p) => !(p.name in HANGS));
const names = new Set();
for (const p of all) {
  if (names.has(p.name)) throw new Error(`duplicate plant name ${p.name}`);
  names.add(p.name);
}
for (const n of Object.keys(EQUIV)) if (!names.has(n)) throw new Error(`equivalent without a plant: ${n}`);
const out = {
  plants: all.filter((p) => !(p.name in EQUIV)),
  equivalent: all.filter((p) => p.name in EQUIV).map((p) => ({ name: p.name, reason: EQUIV[p.name] })),
  hangs: [spin],
};
writeFileSync(join(root, "oracle/plants/scorte-driver.json"), JSON.stringify(out, null, 2) + "\n");
console.log("scorte-driver", out.plants.length, "plants,", out.equivalent.length, "equivalent,", out.hangs.length, "hangs");
