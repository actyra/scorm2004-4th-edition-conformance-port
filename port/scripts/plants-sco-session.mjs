// Writes oracle/plants/sco-session.json, run against test/sco-session.test.ts: the proposer's candidates
// (scripts/propose-plants.mjs) for SCOSession and SCOComplianceReporter, plus hand plants for every method:
// each field write dropped or sent to the wrong field, each Vector written wrongly, each operand of the
// support checks dropped, each SCORM 1.2 name of setDataModel dropped, each reset of clearSession dropped,
// and in the reporter each log message dropped or retyped, each log record changed. Every `from` must occur
// exactly once in its file. Mutants that survive a run and are then shown equivalent go to "equivalent"
// with their reasons.
// Usage, from port/:
//   node scripts/propose-plants.mjs . <proposed.json> src/org/adl/testsuite/rte/sco/SCOSession.ts src/org/adl/testsuite/rte/sco/SCOComplianceReporter.ts
//   node scripts/plants-sco-session.mjs . <proposed.json>
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [root, proposedFile] = process.argv.slice(2);
const A = "src/org/adl/testsuite/rte/sco/SCOSession.ts";
const B = "src/org/adl/testsuite/rte/sco/SCOComplianceReporter.ts";
const text = Object.fromEntries([A, B].map((f) => [f, readFileSync(join(root, f), "utf8")]));

function check(p) {
  const n = text[p.file].split(p.from).length - 1;
  if (n !== 1) throw new Error(`${p.name}: "from" occurs ${n} times`);
  if (p.from === p.to) throw new Error(`${p.name}: no change`);
  return p;
}
const h = (file, name, from, to) => check({ name, file, from, to });

/** The body of one member: from its @port tag to the next tag. */
function member(file, m) {
  const t = text[file];
  const start = t.indexOf(`#${m}`);
  if (start < 0) throw new Error(`no tag for ${m}`);
  const end = t.indexOf("// @port", start + 1);
  return t.slice(start, end < 0 ? t.length : end);
}
/** A plant on the one occurrence of `from` inside a member; widened to start at the member's tag. */
function inMember(file, m, name, from, to) {
  const body = member(file, m);
  if (body.split(from).length - 1 !== 1) throw new Error(`${name}: "from" not once in ${m}`);
  const fromAt = body.indexOf(from);
  const slice = body.slice(0, fromAt + from.length);
  return h(file, name, slice, slice.slice(0, fromAt) + to);
}

const proposed = JSON.parse(readFileSync(proposedFile, "utf8"));
const kept = (proposed.plants ?? proposed).map(check);

const hand = [];
const S = (m, name, from, to) => hand.push(inMember(A, m, `SCOSession#${name}`, from, to));
const R = (m, name, from, to) => hand.push(inMember(B, m, `SCOComplianceReporter#${name}`, from, to));

// --- SCOSession: the constructor.
S("<init>()V", "<init>: Initialize status starts false", "this.mLmsInitializeStatus = true;", "this.mLmsInitializeStatus = false;");
S("<init>()V", "<init>: Terminate status starts false", "this.mLmsFinishStatus = true;", "this.mLmsFinishStatus = false;");
S("<init>()V", "<init>: the GetValue status Vector is the GetValue call Vector", "this.mLmsGetValueStatus = new JavaVector<boolean>();", "this.mLmsGetValueStatus = this.mLmsGetValueCalled;");
S("<init>()V", "<init>: the two call-name Vectors are one", "this.mStateManagementCallsSupported = new JavaVector<string | null>();", "this.mStateManagementCallsSupported = this.mDataTransferCallsSupported;");
S("<init>()V", "<init>: mErrors starts at 1", "this.mErrors = 0;", "this.mErrors = 1;");

// --- SCOSession: the boolean setters, each dropped and each sent to its partner field.
const FLAG_SETTERS = [
  ["lmsInitializedCalled()V", "mLmsInitializeCalled", "true", "mLmsFinishedCalled"],
  ["lmsFinishCalled()V", "mLmsFinishedCalled", "true", "mLmsInitializeCalled"],
  ["setInitializeStatus()V", "mLmsInitializeStatus", "false", "mLmsFinishStatus"],
  ["setFinishStatus()V", "mLmsFinishStatus", "false", "mLmsInitializeStatus"],
  ["setFindAPI()V", "mFindAPI", "true", "mExecutionStateCalled"],
  ["setExecutionState()V", "mExecutionStateCalled", "true", "mFindAPI"],
  ["setDataTransfer()V", "mDataTransferCalled", "true", "mStateManagementCalled"],
  ["setStateManagement()V", "mStateManagementCalled", "true", "mDataTransferCalled"],
];
for (const [m, field, v, other] of FLAG_SETTERS) {
  const name = m.slice(0, m.indexOf("("));
  S(m, `${name}: does nothing`, `this.${field} = ${v};`, `void 0;`);
  S(m, `${name}: sets ${other} instead`, `this.${field} = ${v};`, `this.${other} = ${v};`);
}

// --- SCOSession: the call and status Vectors.
const KINDS = [
  ["GetValue", "lmsGetValueCalled", "setGetValueStatus"],
  ["SetValue", "lmsSetValueCalled", "setSetValueStatus"],
  ["Commit", "lmsCommitCalled", "setCommitStatus"],
  ["GetLastError", "lmsGetLastErrorCalled", "setGetLastErrorStatus"],
  ["GetErrorString", "lmsGetErrorStringCalled", "setGetErrorStringStatus"],
  ["GetDiagnostic", "lmsGetDiagnosticCalled", "setGetDiagnosticStatus"],
];
for (const [k, called, status] of KINDS) {
  S(`${called}()V`, `${called}: adds false`, `this.mLms${k}Called!.addElement(true);`, `this.mLms${k}Called!.addElement(false);`);
  S(`${called}()V`, `${called}: adds to the status Vector`, `this.mLms${k}Called!.addElement(true);`, `this.mLms${k}Status!.addElement(true);`);
  S(`${status}(Z)V`, `${status}: adds the negation`, `this.mLms${k}Status!.addElement(bl);`, `this.mLms${k}Status!.addElement(!bl);`);
  S(`${status}(Z)V`, `${status}: adds to the call Vector`, `this.mLms${k}Status!.addElement(bl);`, `this.mLms${k}Called!.addElement(bl);`);
}

// --- SCOSession: the queries.
S("calledOtherAPIs()Z", "calledOtherAPIs: both needed", "this.calledDataTransfer() || this.calledStateManagment()", "this.calledDataTransfer() && this.calledStateManagment()");
for (const [m, a, b, c] of [["calledDataTransfer()Z", "GetValue", "SetValue", "Commit"], ["calledStateManagment()Z", "GetLastError", "GetErrorString", "GetDiagnostic"]]) {
  const name = m.slice(0, m.indexOf("("));
  S(m, `${name}: ${a} ignored`, `!this.mLms${a}Called!.isEmpty() || `, ``);
  S(m, `${name}: ${b} ignored`, ` || !this.mLms${b}Called!.isEmpty()`, ``);
  S(m, `${name}: ${c} ignored`, ` || !this.mLms${c}Called!.isEmpty())`, `)`);
}
for (const t of ["this.mFindAPI && ", "this.mLmsInitializeCalled && ", "this.mLmsInitializeStatus && ", "this.mLmsFinishedCalled && "]) {
  S("supportsMinAPI()Z", `supportsMinAPI: ${t.replace(" && ", "")} ignored`, t, ``);
}
S("supportsMinAPI()Z", "supportsMinAPI: mLmsFinishStatus ignored", " && this.mLmsFinishStatus)", ")");
S("supportsExecutionState()Z", "supportsExecutionState: either status", "this.mLmsInitializeStatus && this.mLmsFinishStatus", "this.mLmsInitializeStatus || this.mLmsFinishStatus");
S("supportsExecutionState()Z", "supportsExecutionState: Terminate status only", "this.mLmsInitializeStatus && this.mLmsFinishStatus", "this.mLmsFinishStatus");
for (const [k, v] of [["Commit", "bl"], ["GetValue", "bl2"], ["SetValue", "bl3"]]) {
  S("supportsDataTransfer()Z", `supportsDataTransfer: ${k} statuses read without ${k} calls`, `if (!this.mLms${k}Called!.isEmpty()) {`, `if (true) {`);
  S("supportsDataTransfer()Z", `supportsDataTransfer: ${k} statuses never read`, `if (!this.mLms${k}Called!.isEmpty()) {`, `if (false) {`);
  S("supportsDataTransfer()Z", `supportsDataTransfer: ${k} guard ${v} && dropped`, `if (${v} && !this.mLms${k}Status!.elementAt(n)) {`, `if (!this.mLms${k}Status!.elementAt(n)) {`);
  S("supportsDataTransfer()Z", `supportsDataTransfer: ${k} loop one past the end`, `n < this.mLms${k}Status!.size(); n++) {\n        if (${v}`, `n <= this.mLms${k}Status!.size(); n++) {\n        if (${v}`);
  S("supportsDataTransfer()Z", `supportsDataTransfer: ${k} loop reads only the first status`, `n < this.mLms${k}Status!.size(); n++) {\n        if (${v}`, `n < Math.min(1, this.mLms${k}Status!.size()); n++) {\n        if (${v}`);
}
S("supportsDataTransfer()Z", "supportsDataTransfer: Commit result ignored", "return bl && bl2 && bl3;", "return bl2 && bl3;");
for (const [k, v] of [["GetLastError", "bl"], ["GetErrorString", "bl2"], ["GetDiagnostic", "bl3"]]) {
  S("supportsStateManagement()Z", `supportsStateManagement: ${k} statuses read without ${k} calls`, `if (!this.mLms${k}Called!.isEmpty()) {`, `if (true) {`);
  S("supportsStateManagement()Z", `supportsStateManagement: ${k} statuses never read`, `if (!this.mLms${k}Called!.isEmpty()) {`, `if (false) {`);
  S("supportsStateManagement()Z", `supportsStateManagement: ${k} break dropped`, `if (!this.mLms${k}Status!.elementAt(n)) { // (Boolean): site C22\n          ${v} = false;\n          break;`, `if (!this.mLms${k}Status!.elementAt(n)) { // (Boolean): site C22\n          ${v} = false;`);
  S("supportsStateManagement()Z", `supportsStateManagement: ${k} loop one past the end`, `n < this.mLms${k}Status!.size(); n++) {\n        if (!this.mLms${k}`, `n <= this.mLms${k}Status!.size(); n++) {\n        if (!this.mLms${k}`);
}
S("supportsStateManagement()Z", "supportsStateManagement: GetDiagnostic result ignored", "return bl && bl2 && bl3;", "return bl && bl2;");
S("setError()V", "setError: adds 2", "this.mErrors = (this.mErrors + 1) | 0;", "this.mErrors = (this.mErrors + 2) | 0;");
S("getErrors()I", "getErrors: always 0", "return this.mErrors;", "return 0;");
S("isDMElementsUsed()Z", "isDMElementsUsed: negated", "return !this.mDmElementsSupported!.isEmpty();", "return this.mDmElementsSupported!.isEmpty();");
S("isDataModelCompliant()Z", "isDataModelCompliant: without data model use", "if (!this.mDmElementsSupported!.isEmpty()) {", "if (true) {");
for (const [k, v] of [["GetValue", "bl2"], ["SetValue", "bl"]]) {
  S("isDataModelCompliant()Z", `isDataModelCompliant: no ${k} status is not compliant`, `if (this.mLms${k}Status!.size() === 0) {\n          ${v} = true;`, `if (this.mLms${k}Status!.size() === 0) {\n          ${v} = false;`);
  S("isDataModelCompliant()Z", `isDataModelCompliant: ${k} break dropped`, `${v} = false;\n            break;\n          }\n          ${v} = true;`, `${v} = false;\n            continue;\n          }\n          ${v} = true;`);
  S("isDataModelCompliant()Z", `isDataModelCompliant: ${k} passing status not counted`, `break;\n          }\n          ${v} = true;\n        }\n      } else {\n        ${v} = true;`, `break;\n          }\n        }\n      } else {\n        ${v} = true;`);
  S("isDataModelCompliant()Z", `isDataModelCompliant: no ${k} calls is not compliant`, `      } else {\n        ${v} = true;\n      }`, `      } else {\n        ${v} = false;\n      }`);
}
S("isDataModelCompliant()Z", "isDataModelCompliant: GetValue only", "return bl2 && bl;", "return bl2;");

// --- SCOSession: setDataModel and the name Vectors.
const RTE2 = [
  "cmi.core._children", "cmi.core.student_id", "cmi.core.student_name", "cmi.core.lesson_location", "cmi.core.credit",
  "cmi.core.lesson_status", "cmi.core.entry", "cmi.core.score._children", "cmi.core.score.raw", "cmi.core.total_time",
  "cmi.core.exit", "cmi.core.session_time", "cmi.suspend_data", "cmi.launch_data",
];
for (const n of RTE2) {
  const last = n === "cmi.launch_data";
  S("setDataModel(Ljava/lang/String;)V", `setDataModel: ${n} is not SCORM 1.2`, last ? ` ||\n      javaEqualsIgnoreCase(string, "${n}")` : `javaEqualsIgnoreCase(string, "${n}") ||\n      `, ``);
}
S("setDataModel(Ljava/lang/String;)V", "setDataModel: cmi.core.exit compared case-sensitively", `javaEqualsIgnoreCase(string, "cmi.core.exit")`, `string === "cmi.core.exit"`);
S("setDataModel(Ljava/lang/String;)V", "setDataModel: SCORM 1.2 sets mScoRTE3", "this.mScoRTE2 = true;\n    } else {", "this.mScoRTE3 = true;\n    } else {");
S("setDataModel(Ljava/lang/String;)V", "setDataModel: others set mScoRTE2", "this.mScoRTE3 = true;\n    }", "this.mScoRTE2 = true;\n    }");
S("setDataModel(Ljava/lang/String;)V", "setDataModel: stored again when present", "if (!this.mDmElementsSupported!.contains(string)) {", "if (true) {");
S("setDataModel(Ljava/lang/String;)V", "setDataModel: stored before the NullPointerException", "  setDataModel(string: string | null): void {\n", "  setDataModel(string: string | null): void {\n    if (string === null) this.mDmElementsSupported!.addElement(string);\n");
S("isSCORTE1()Z", "isSCORTE1: reads mScoRTE2", "return this.mScoRTE1;", "return this.mScoRTE2;");
S("isSCORTE2()Z", "isSCORTE2: reads mScoRTE3", "return this.mScoRTE2;", "return this.mScoRTE3;");
S("isSCORTE3()Z", "isSCORTE3: always false", "return this.mScoRTE3;", "return false;");
S("getDataModelItems()Ljava/util/Vector;", "getDataModelItems: the data transfer calls", "return this.mDmElementsSupported;", "return this.mDataTransferCallsSupported;");
S("getDataTransferCalls()Ljava/util/Vector;", "getDataTransferCalls: the state management calls", "return this.mDataTransferCallsSupported;", "return this.mStateManagementCallsSupported;");
S("getStateMgmtCalls()Ljava/util/Vector;", "getStateMgmtCalls: a copy", "return this.mStateManagementCallsSupported;", "const c = new JavaVector<string | null>(); for (let i = 0; i < this.mStateManagementCallsSupported!.size(); i++) c.addElement(this.mStateManagementCallsSupported!.elementAt(i)); return c;");
S("setDataTransferCall(Ljava/lang/String;)V", "setDataTransferCall: stored again when present", "if (!this.mDataTransferCallsSupported!.contains(string)) {", "if (true) {");
S("setDataTransferCall(Ljava/lang/String;)V", "setDataTransferCall: null not stored", "if (!this.mDataTransferCallsSupported!.contains(string)) {", "if (string !== null && !this.mDataTransferCallsSupported!.contains(string)) {");
S("setStateMgmtCall(Ljava/lang/String;)V", "setStateMgmtCall: stored again when present", "if (!this.mStateManagementCallsSupported!.contains(string)) {", "if (true) {");
S("setStateMgmtCall(Ljava/lang/String;)V", "setStateMgmtCall: stored with the data transfer calls", "this.mStateManagementCallsSupported!.addElement(string);", "this.mDataTransferCallsSupported!.addElement(string);");

// --- SCOSession: clearSession, each reset dropped, and the handed-out Vectors replaced instead of emptied.
{
  const body = member(A, "clearSession()V");
  const lines = body.split("\n").filter((l) => /^ {4}this\.m\w+(!\.removeAllElements\(\)| = (false|true|0));$/.test(l));
  if (lines.length !== 27) throw new Error(`clearSession: ${lines.length} resets, expected 27`);
  for (const l of lines) {
    const field = l.trim().match(/^this\.(m\w+)/)[1];
    S("clearSession()V", `clearSession: ${field} not reset`, l.trim(), "void 0;");
  }
  for (const f of ["mDmElementsSupported", "mDataTransferCallsSupported", "mStateManagementCallsSupported"]) {
    S("clearSession()V", `clearSession: ${f} replaced, not emptied`, `this.${f}!.removeAllElements();`, `this.${f} = new JavaVector<string | null>();`);
  }
}

// --- SCOComplianceReporter: the logger and the queries.
R("<init>(Lorg/adl/testsuite/rte/sco/SCOSession;)V", "<init>: another logger", `Logger.getLogger("org.adl.util.debug.testsuite")`, `Logger.getLogger("org.adl.util.debug")`);
R("<init>(Lorg/adl/testsuite/rte/sco/SCOSession;)V", "<init>: the session not kept", "this.mSCOSession = sCOSession;", "void sCOSession;");
R("supportsMinAPI()Z", "supportsMinAPI: no entering record", `this.mLogger!.entering("SCOComplianceReporter", "supportsMinAPI()");`, "void 0;");
R("supportsMinAPI()Z", "supportsMinAPI: entering names supportsMinAPI without ()", `this.mLogger!.entering("SCOComplianceReporter", "supportsMinAPI()");`, `this.mLogger!.entering("SCOComplianceReporter", "supportsMinAPI");`);
R("supportsMinAPI()Z", "supportsMinAPI: the finest text", `"Minimum API Support: "`, `"Minimum API support: "`);
R("supportsMinAPI()Z", "supportsMinAPI: the finest source method", `at("supportsMinAPI")`, `at("reportCompliance")`);
R("supportsMinAPI()Z", "supportsMinAPI: logged at finer", `this.mLogger!.finest("Minimum API Support: "`, `this.mLogger!.finer("Minimum API Support: "`);
R("supportsMinAPI()Z", "supportsMinAPI: asks supportsFindAPI", "bl = deref(this.mSCOSession).supportsMinAPI();", "bl = deref(this.mSCOSession).supportsFindAPI();");
R("supportsAPI()Z", "supportsAPI: data transfer failure ignored", "bl = false;\n    }\n    if (this.mSCOSession!.calledStateManagment()", "void 0;\n    }\n    if (this.mSCOSession!.calledStateManagment()");
R("supportsAPI()Z", "supportsAPI: data transfer checked without calls", "if (deref(this.mSCOSession).calledDataTransfer() && !this.mSCOSession!.supportsDataTransfer()) {", "if (!deref(this.mSCOSession).supportsDataTransfer()) {");
R("supportsAPI()Z", "supportsAPI: state management checked without calls", "if (this.mSCOSession!.calledStateManagment() && !this.mSCOSession!.supportsStateManagement()) {", "if (!this.mSCOSession!.supportsStateManagement()) {");
R("supportsAPI()Z", "supportsAPI: state management ignored", "return bl && bl2;", "return bl;");
R("supportsFindAPI()Z", "supportsFindAPI: the finest text", `"Find API Support: "`, `"Find API Support:"`);
R("supportsFindAPI()Z", "supportsFindAPI: asks supportsMinAPI", "bl = deref(this.mSCOSession).supportsFindAPI();", "bl = deref(this.mSCOSession).supportsMinAPI();");
R("supportsExecutionState()Z", "supportsExecutionState: the finest source method", `at("supportsExecutionState")`, `at("supportsStateManagement")`);
R("supportsExecutionState()Z", "supportsExecutionState: asks supportsMinAPI", "bl = deref(this.mSCOSession).supportsExecutionState();", "bl = deref(this.mSCOSession).supportsMinAPI();");
R("supportsStateManagement()Z", "supportsStateManagement: no finest record", `this.mLogger!.finest("Support Methods: " + String(bl), at("supportsStateManagement"));`, "void 0;");
R("supportsStateManagement()Z", "supportsStateManagement: asks supportsDataTransfer", "bl = deref(this.mSCOSession).supportsStateManagement();", "bl = deref(this.mSCOSession).supportsDataTransfer();");
R("getStateManagementState()Z", "getStateManagementState: reads getDataTransfer", "bl = deref(this.mSCOSession).getStateManagement();", "bl = deref(this.mSCOSession).getDataTransfer();");
R("isAnyErrors()Z", "isAnyErrors: >= 0", "if (deref(this.mSCOSession).getErrors() > 0) {", "if (deref(this.mSCOSession).getErrors() >= 0) {");
R("isAnyErrors()Z", "isAnyErrors: > 1", "if (deref(this.mSCOSession).getErrors() > 0) {", "if (deref(this.mSCOSession).getErrors() > 1) {");
R("didAnyScoFail()Z", "didAnyScoFail: negated", "return deref(this.mSCOSession).getErrors() > 0;", "return !(deref(this.mSCOSession).getErrors() > 0);");
R("reportCompliance(Ljava/lang/String;)V", "reportCompliance(String): the URL not kept", "this.mDetailedLogFileURL = string;", "void string;");
R("reportCompliance(Ljava/lang/String;)V", "reportCompliance(String): reports with false", "this.reportCompliance$Z(true);", "this.reportCompliance$Z(false);");

// --- SCOComplianceReporter.reportCompliance(boolean): the decisions.
const RC = "reportCompliance(Z)V";
R(RC, "reportCompliance: no entering record", `this.mLogger!.entering("SCOComplianceReporter", "reportCompliance()");`, "void 0;");
R(RC, "reportCompliance: the first padding shorter", `const string = "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;";`, `const string = "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;";`);
R(RC, "reportCompliance: the second padding shorter", `const string2 = "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;";`, `const string2 = "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;";`);
R(RC, "reportCompliance: the third padding shorter", `const string3 = "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;";`, `const string3 = "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;";`);
R(RC, "reportCompliance: other API calls not checked", "if (this.mSCOSession!.calledOtherAPIs()) {\n      bl3 = this.supportsAPI();", "if (false) {\n      bl3 = this.supportsAPI();");
R(RC, "reportCompliance: supportsAPI asked without other calls", "if (this.mSCOSession!.calledOtherAPIs()) {\n      bl3 = this.supportsAPI();", "if (true) {\n      bl3 = this.supportsAPI();");
R(RC, "reportCompliance: the data model compliance asked without use", "    if (bl2) {\n      bl5 = this.mSCOSession!.isDataModelCompliant();", "    if (true) {\n      bl5 = this.mSCOSession!.isDataModelCompliant();");
R(RC, "reportCompliance: the data model compliance not asked", "    if (bl2) {\n      bl5 = this.mSCOSession!.isDataModelCompliant();", "    if (false) {\n      bl5 = this.mSCOSession!.isDataModelCompliant();");
R(RC, "reportCompliance: the features listed without the minimum API", "    if (bl4 && bl3) {\n      deref(", "    if (bl3) {\n      deref(");
R(RC, "reportCompliance: the features listed with other calls failing", "    if (bl4 && bl3) {\n      deref(", "    if (bl4) {\n      deref(");
R(RC, "reportCompliance: the method lists skipped", "      if (bl3) {\n        if (this.mSCOSession!.supportsDataTransfer()) {", "      if (!bl3) {\n        if (this.mSCOSession!.supportsDataTransfer()) {");
R(RC, "reportCompliance: data transfer listed even when failing", "        if (this.mSCOSession!.supportsDataTransfer()) {", "        if (true) {");
R(RC, "reportCompliance: state management listed even when failing", "        if (this.mSCOSession!.supportsStateManagement()) {", "        if (true) {");
R(RC, "reportCompliance: data transfer names: None Supported never", "const vector = this.mSCOSession!.getDataTransferCalls()!;\n          const n = vector.size();\n          if (n > 0) {", "const vector = this.mSCOSession!.getDataTransferCalls()!;\n          const n = vector.size();\n          if (n >= 0) {");
R(RC, "reportCompliance: state management names: None Supported never", "const vector = this.mSCOSession!.getStateMgmtCalls()!;\n          const n = vector.size();\n          if (n > 0) {", "const vector = this.mSCOSession!.getStateMgmtCalls()!;\n          const n = vector.size();\n          if (n >= 0) {");
R(RC, "reportCompliance: data transfer lists the state management names", "const vector = this.mSCOSession!.getDataTransferCalls()!;", "const vector = this.mSCOSession!.getStateMgmtCalls()!;");
R(RC, "reportCompliance: data model listed without use", "      if (bl2 && bl5) {", "      if (bl5) {");
R(RC, "reportCompliance: the data model items from the first one", "for (let n = 0; n < vector.size(); n++) {", "for (let n = 1; n < vector.size(); n++) {");
R(RC, "reportCompliance: the URL message only when false", "    if (bl) {\n      deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(17,", "    if (!bl) {\n      deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(17,");
R(RC, "reportCompliance: the compliance statement whatever bl", "if ((!bl2 || (bl2 && bl5)) && bl) {", "if (!bl2 || (bl2 && bl5)) {");
R(RC, "reportCompliance: the compliance statement only without a data model", "if ((!bl2 || (bl2 && bl5)) && bl) {", "if (!bl2 && bl) {");
R(RC, "reportCompliance: the certification statement for auditors", "if (AuditorIndicator.OFF) {", "if (AuditorIndicator.ON) {");
R(RC, "reportCompliance: the certification statement always", "if (AuditorIndicator.OFF) {", "if (true) {");
R(RC, "reportCompliance: the failed data model arm writes nothing", " else if (bl2 && !bl5) { if (bl) {", " else if (false) { if (bl) {");
R(RC, "reportCompliance: non-compliant with bl false says non-compliant", "    } else if (bl) {\n      deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(4,", "    } else if (true) {\n      deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(4,");
R(RC, "reportCompliance: compliance label 19 -> 7", "addMessage(LogMessage.new$IS(5, ComplianceLabel.getComplianceText(19, \"SCO\")));\n        DetailedLogMessageCollection", "addMessage(LogMessage.new$IS(5, ComplianceLabel.getComplianceText(7, \"SCO\")));\n        DetailedLogMessageCollection");

// --- SCOComplianceReporter.reportCompliance(boolean): each log message on a line of its own, dropped, and
// its type changed. (The dead arm's four messages share one line, planted above as a whole.)
{
  const body = member(B, RC);
  const lines = body.split("\n").filter((l) => (l.match(/\.addMessage\(/g) ?? []).length === 1);
  if (lines.length !== 48) throw new Error(`reportCompliance: ${lines.length} one-message lines, expected 48`);
  const seen = new Map();
  lines.forEach((l, i) => {
    // A line can repeat (the same message in two arms): each plant's `from` runs from the member's tag
    // through the k-th occurrence of the line, which is unique in the file.
    const k = (seen.get(l) ?? 0) + 1;
    seen.set(l, k);
    const at = body.split(l).slice(0, k).join(l).length;
    const from = body.slice(0, at + l.length);
    const head = from.slice(0, at);
    const which = l.includes("SummaryLog") ? "summary" : "detailed";
    const m = l.match(/LogMessage\.new\$IS\((\d+), (.*)\)\);/);
    const what = m[2].replace(/deref\(|Messages\.getString\$S\(|ComplianceLabel\.getComplianceText\(|\)/g, "").slice(0, 60);
    const label = `message ${i + 1}, ${which} type ${m[1]}: ${what}`;
    hand.push(h(B, `SCOComplianceReporter#reportCompliance: dropped: ${label}`, from, head + l.replace(/^(\s*).*$/, "$1void 0;")));
    hand.push(h(B, `SCOComplianceReporter#reportCompliance: type -> 99: ${label}`, from, head + l.replace(/LogMessage\.new\$IS\(\d+,/, "LogMessage.new$IS(99,")));
  });
}

// Plants run and missed, then shown equivalent; the reasons were checked against the code after the run.
// First run (2026-12-07): 306 of 325 caught, 19 missed. Three were scenario gaps, closed in
// oracle/scenarios/sco-session.ts (the minimum API combinations, one error, each method-group flag alone);
// the other 16 are below.
const equivalent = [];
for (const [k, v] of [["Commit", "bl"], ["GetValue", "bl2"], ["SetValue", "bl3"]]) {
  equivalent.push({
    name: `SCOSession#supportsDataTransfer: ${k} guard ${v} && dropped`,
    reason: `Without the guard, once ${v} is false the loop goes on reading the later statuses and may assign false again. elementAt(n) is called only for n < size(), so it cannot throw, and the status Vector holds only booleans (site C22); ${v} stays false and nothing else is written or logged.`,
  });
}
for (const [k, v] of [["GetLastError", "bl"], ["GetErrorString", "bl2"], ["GetDiagnostic", "bl3"]]) {
  equivalent.push({
    name: `SCOSession#supportsStateManagement: ${k} break dropped`,
    reason: `Without the break the loop goes on reading the later statuses after ${v} became false and may assign false again. Every read is in range (n < size()), the Vector holds only booleans (site C22), and nothing else is written or logged, so ${v}, the only result, is the same.`,
  });
}
equivalent.push(
  {
    name: "SCOSession#clearSession: mScoRTE1 not reset",
    reason: "mScoRTE1 is written only by its field initializer and by clearSession, both with false (no other putfield in javap of SCOSession, and no other class can reach the private field), so it is always false and the reset changes nothing.",
  },
  {
    name: "SCOComplianceReporter#supportsAPI: data transfer checked without calls",
    reason: "Without calls, calledDataTransfer() is false because the GetValue, SetValue and Commit call Vectors are empty; supportsDataTransfer then skips all three loops (each guarded by the same isEmpty test) and returns true, so `!supportsDataTransfer()` is false and bl stays true, as in the original. supportsDataTransfer writes and logs nothing. With calls, the mutant asks the same question as the original.",
  },
  {
    name: "SCOComplianceReporter#supportsAPI: state management checked without calls",
    reason: "Without calls, calledStateManagment() is false because the GetLastError, GetErrorString and GetDiagnostic call Vectors are empty; supportsStateManagement then skips all three loops (each guarded by the same isEmpty test) and returns true, so bl2 stays true, as in the original. supportsStateManagement writes and logs nothing (the reporter's own supportsStateManagement, which logs, is not the one called).",
  },
  {
    name: "SCOComplianceReporter#reportCompliance: supportsAPI asked without other calls",
    reason: "When calledOtherAPIs() is false, both calledDataTransfer() and calledStateManagment() are false, so supportsAPI skips both tests and returns true: bl3 gets the true it already held. supportsAPI writes and logs nothing.",
  },
  {
    name: "SCOComplianceReporter#reportCompliance: the data model compliance asked without use",
    reason: "When bl2 (isDMElementsUsed) is false, mDmElementsSupported is empty, so isDataModelCompliant skips its body and returns false && false: bl5 gets the false it already held from bl2. isDataModelCompliant writes and logs nothing.",
  },
  {
    name: "SCOComplianceReporter#reportCompliance: the data model compliance not asked",
    reason: "bl5 then stays bl2. It differs from the original only when a data model is used and isDataModelCompliant is false, and bl5 is read only inside `if (bl4 && bl3)`. There a used data model is always compliant: a false GetValue or SetValue status with a non-empty call Vector, the only way isDataModelCompliant gives false, also makes supportsDataTransfer false and calledDataTransfer true, so supportsAPI gave bl3 false (the dead arm's reason in SCOComplianceReporter.ts). So bl5 is true either way where it is read.",
  },
  {
    name: "SCOComplianceReporter#reportCompliance: data transfer listed even when failing",
    reason: "The test sits inside `if (bl4 && bl3)` and `if (bl3)`, where supportsDataTransfer() is always true: with GetValue, SetValue or Commit calls, a false answer would have made supportsAPI give bl3 false; without them it skips every loop and returns true. So `if (true)` takes the same arm, and the call it skips writes and logs nothing.",
  },
  {
    name: "SCOComplianceReporter#reportCompliance: state management listed even when failing",
    reason: "The test sits inside `if (bl4 && bl3)` and `if (bl3)`, where SCOSession.supportsStateManagement() is always true: with GetLastError, GetErrorString or GetDiagnostic calls, a false answer would have made supportsAPI give bl3 false; without them it skips every loop and returns true. So `if (true)` takes the same arm, and the call it skips writes and logs nothing.",
  },
  {
    name: "SCOComplianceReporter#reportCompliance: data model listed without use",
    reason: "`bl5` alone differs from `bl2 && bl5` only when bl2 is false and bl5 true, but bl5 starts as bl2 and is reassigned only under `if (bl2)`, so with bl2 false it is false too.",
  },
  {
    name: "SCOComplianceReporter#reportCompliance: the failed data model arm writes nothing",
    reason: "The arm is dead in the original, as its comment in SCOComplianceReporter.ts says: inside `bl4 && bl3`, bl2 && !bl5 needs a false GetValue or SetValue status with a non-empty call Vector, which also makes supportsAPI give bl3 false. Its four messages are never written, with or without the mutant.",
  },
);
const EQUIVALENT = new Set(equivalent.map((e) => e.name));

const plants = [...kept, ...hand].filter((p) => !EQUIVALENT.has(p.name));
const names = new Set();
for (const p of plants) {
  if (names.has(p.name)) throw new Error(`duplicate plant name ${p.name}`);
  names.add(p.name);
}
for (const e of equivalent) if (![...kept, ...hand].some((p) => p.name === e.name)) throw new Error(`equivalent without a plant: ${e.name}`);
writeFileSync(join(root, "oracle/plants/sco-session.json"), JSON.stringify({ plants, equivalent }, null, 2) + "\n");
console.log("sco-session", plants.length, "plants,", equivalent.length, "equivalent");
