// Writes oracle/plants/test-case-evaluator.json, run against test/test-case-evaluator.test.ts: hand plants
// for every statement of TestCaseEvaluator (each test crossed or dropped, each call dropped, each constant
// and offset moved, each `&=` made short-circuit, each dereference whose loss shows) and for the lmsLogger
// double. Checks that every "from" occurs exactly once in its file. Equivalents are planted, run and missed
// before their reasons are written.
// Run from port/: node scripts/plants-test-case-evaluator.mjs
import { readFileSync, writeFileSync } from "node:fs";
const R = String.raw;
const p = (file) => (name, from, to) => ({ name, file, from, to });
const c = p("src/org/adl/testsuite/rte/lms/testcase/TestCaseEvaluator.ts");
const d = p("test/lib/doubles.ts");

const plants = [
  // init
  c("init: UI success starts false", R`    this.mUISuccess = true;
    this.mResultsSuccess = true;
    this.mLI = lmsLoggerInterface;`, R`    this.mUISuccess = false;
    this.mResultsSuccess = true;
    this.mLI = lmsLoggerInterface;`),
  c("init: results success starts false", R`    this.mResultsSuccess = true;
    this.mLI = lmsLoggerInterface;`, R`    this.mResultsSuccess = false;
    this.mLI = lmsLoggerInterface;`),
  c("init: the logger not kept", R`    this.mLI = lmsLoggerInterface;`, R`    void lmsLoggerInterface;`),
  c("init: objectives index starts at 1", R`    this.mObjectivesIndex = 0;
    this.mUISuccess = true;`, R`    this.mObjectivesIndex = 1;
    this.mUISuccess = true;`),
  c("init: interactions index starts at 1", R`    this.mInteractionIndex = 0;
    this.mObjectivesIndex = 0;`, R`    this.mInteractionIndex = 1;
    this.mObjectivesIndex = 0;`),
  // launches
  c("TC launch: no deref", R`    return deref(string) === string2;`, R`    return string === string2;`),
  c("TC launch: always true", R`    return deref(string) === string2;`, R`    return deref(string) !== null;`),
  c("activity launch: no deref", R`    const bl = deref(string) === string2;
    this.addMessage(TestCaseEvaluator.BL, 0,`, R`    const bl = string === string2;
    this.addMessage(TestCaseEvaluator.BL, 0,`),
  c("activity launch: testing message to the detailed log", R`    this.addMessage(TestCaseEvaluator.BL, 0, "Testing Activity " + string);`, R`    this.addMessage(TestCaseEvaluator.DL, 0, "Testing Activity " + string);`),
  c("activity launch: launched message type 0", R`      this.addMessage(TestCaseEvaluator.DL, 2, "Activity " + string + " was launched as expected");`, R`      this.addMessage(TestCaseEvaluator.DL, 0, "Activity " + string + " was launched as expected");`),
  c("activity launch: mismatch to the detailed log", R`      this.addMessage(TestCaseEvaluator.BL, 3, "Expected Activity "`, R`      this.addMessage(TestCaseEvaluator.DL, 3, "Expected Activity "`),
  c("activity launch: mismatch names the expected twice", R`" - LMS Launched Activity " + string2);`, R`" - LMS Launched Activity " + string);`),
  // UI questions
  c("UI: no deref", R`    const bl = deref(string2) === string3;
    if (bl) {
      this.addMessage(TestCaseEvaluator.DL, 2, "All User`, R`    const bl = string2 === string3;
    if (bl) {
      this.addMessage(TestCaseEvaluator.DL, 2, "All User`),
  c("UI: questions not split", R`      const stringArray = javaSplit(string, "~");`, R`      const stringArray = [string];`),
  c("UI: answers split on another mark", R`      const stringArray3 = javaSplit(string3, "~");`, R`      const stringArray3 = javaSplit(string3, "-");`),
  c("UI: count check drops the returned", R`      if (stringArray.length === stringArray2.length && stringArray.length === stringArray3.length) {`, R`      if (stringArray.length === stringArray2.length) {`),
  c("UI: equal answers reported", R`          if (at(stringArray2, i) === at(stringArray3, i)) continue;`, R`          if (at(stringArray2, i) === at(stringArray3, i) && i > 0) continue;`),
  c("UI: bold kept", R`          const string4 = javaReplaceAll(at(stringArray, i), "(<b>)|(</b>)", "");`, R`          const string4 = at(stringArray, i);`),
  c("UI: only the opening bold dropped", R`          const string4 = javaReplaceAll(at(stringArray, i), "(<b>)|(</b>)", "");`, R`          const string4 = javaReplaceAll(at(stringArray, i), "(<b>)", "");`),
  c("UI: expected read from the answers", R`" - Expected: " + (at(stringArray2, i) === "Y" ? "Yes" : "No")`, R`" - Expected: " + (at(stringArray3, i) === "Y" ? "Yes" : "No")`),
  c("UI: answered Y read as No", R`" - Answered: " + (at(stringArray3, i) === "Y" ? "Yes" : "No")`, R`" - Answered: " + (at(stringArray3, i) === "N" ? "Yes" : "No")`),
  c("UI: count message dropped", R`        this.addMessage(TestCaseEvaluator.DL, 3, "The number of User Interface`, R`        if (false) this.addMessage(TestCaseEvaluator.DL, 3, "The number of User Interface`),
  c("UI: success not kept", R`    this.mUISuccess = this.mUISuccess && bl;`, R`    void bl;`),
  // evaluateResults
  c("results: data models not added", R`    this.addDM(1);
    this.addDM(2);`, R`    this.addDM(2);`),
  c("results: nav data model not added", R`    this.addDM(1);
    this.addDM(2);`, R`    this.addDM(1);`),
  c("results: size check drops the expected", R`    if (n === deref(list2).size() && n === deref(list3).size() && n === deref(list4).size()) {`, R`    if (n === deref(list2).size() && n === deref(list4).size()) {`),
  c("results: size check drops the returned", R`    if (n === deref(list2).size() && n === deref(list3).size() && n === deref(list4).size()) {`, R`    if (n === deref(list2).size() && n === deref(list3).size()) {`),
  c("results: the last result skipped", R`      for (let i = 0; i < deref(list).size(); ++i) {
        this.mCurrCommand`, R`      for (let i = 0; i < deref(list).size() - 1; ++i) {
        this.mCurrCommand`),
  c("results: null command read as \"null\"", R`        this.mCurrCommand = javaStringValueOf(deref(deref(list).get(i)));`, R`        this.mCurrCommand = javaStringValueOf(deref(list).get(i));`),
  c("results: expected and returned swapped", R`        this.mCurrRetResult = deref(results2).getResult(i);
        this.mCurrExpResult = deref(results).getResult(i);`, R`        this.mCurrRetResult = deref(results).getResult(i);
        this.mCurrExpResult = deref(results2).getResult(i);`),
  c("results: and short-circuits", R`        const r = this.evaluateCurrentResult();
        bl = bl && r;`, R`        bl = bl && this.evaluateCurrentResult();`),
  c("results: size message dropped", R`      this.addMessage(TestCaseEvaluator.DL, 3, "An unexpected error has occurred during evaluation of test results.");`, R`      void 0;`),
  c("results: size mismatch passes", R`occurred during evaluation of test results.");
      bl = false;`, R`occurred during evaluation of test results.");`),
  c("results: success not kept", R`    this.mResultsSuccess = this.mResultsSuccess && bl;`, R`    void bl;`),
  // evaluateCurrentResult
  c("current: a failed result not recognized", R`    if (this.mCurrRetResult instanceof FailedResult) {`, R`    if (this.mCurrRetResult instanceof FailedResult && false) {`),
  c("current: a failed result passes", R`this.mCurrRetResult.getMessage()); // (FailedResult): site C25
      bl = false;`, R`this.mCurrRetResult.getMessage()); // (FailedResult): site C25`),
  c("current: a special result not recognized", R`    } else if (this.mCurrRetResult instanceof SpecialResult) {`, R`    } else if (this.mCurrRetResult instanceof SpecialResult && false) {`),
  c("current: special results swapped", R`      bl = this.evaluateSpecialResult(this.mCurrRetResult, javaCheckCast(this.mCurrExpResult, isSpecialResult, "org.adl.testsuite.rte.lms.util.SpecialResult"));`, R`      bl = this.evaluateSpecialResult(javaCheckCast(this.mCurrExpResult, isSpecialResult, "org.adl.testsuite.rte.lms.util.SpecialResult"), this.mCurrRetResult);`),
  c("current: the expected special not cast", R`javaCheckCast(this.mCurrExpResult, isSpecialResult, "org.adl.testsuite.rte.lms.util.SpecialResult"));`, R`this.mCurrExpResult as SpecialResult);`),
  c("current: learner_name not special", R`deref(this.mCurrParameters).indexOf("learner_name") > -1) {`, R`deref(this.mCurrParameters).indexOf("learner-name") > -1) {`),
  c("current: learner_name message dropped", R`      this.addMessage(TestCaseEvaluator.DL, 2, "Evaluating: " + this.getEvalCall());`, R`      void 0;`),
  c("current: request_valid.choice not special", R`(deref(this.mCurrParameters).indexOf("request_valid.choice") > -1 ||`, R`(deref(this.mCurrParameters).indexOf("request_valid.choices") > -1 ||`),
  c("current: request_valid.jump not special", R`|| deref(this.mCurrParameters).indexOf("request_valid.jump") > -1)) {`, R`|| deref(this.mCurrParameters).indexOf("request_valid.jumps") > -1)) {`),
  c("current: comments from lms with children", R`deref(this.mCurrParameters).indexOf("_children") === -1 && deref(this.mCurrParameters).indexOf("comments_from_lms") > -1) {`, R`deref(this.mCurrParameters).indexOf("comments_from_lms") > -1) {`),
  c("current: regular get with an empty expected", R`!(deref(string2) === "") && deref(this.mCurrParameters).indexOf("_count") === -1) {`, R`deref(this.mCurrParameters).indexOf("_count") === -1) {`),
  c("current: regular get on a count", R`!(deref(string2) === "") && deref(this.mCurrParameters).indexOf("_count") === -1) {`, R`!(deref(string2) === "")) {`),
  c("current: regular get's and short-circuits", R`    } else if (deref(this.mCurrCommand) === "doGetValue" && !(deref(string2) === "") && deref(this.mCurrParameters).indexOf("_count") === -1) {
      bl = this.evaluateRegularGet();
      const r = this.evaluateGetLastError();
      bl = bl && r;`, R`    } else if (deref(this.mCurrCommand) === "doGetValue" && !(deref(string2) === "") && deref(this.mCurrParameters).indexOf("_count") === -1) {
      bl = this.evaluateRegularGet() && this.evaluateGetLastError();`),
  c("current: objective id without '.id'", R`deref(this.mCurrCommand) === "doGetValue" && deref(this.mCurrParameters).indexOf(".id") > -1) {`, R`deref(this.mCurrCommand) === "doGetValue") {`),
  c("current: objective id compared with the expected", R`      bl = this.compareObjectiveIDs(this.mCurrParameters, string);`, R`      bl = this.compareObjectiveIDs(this.mCurrParameters, string2);`),
  c("current: objective id's last error dropped", R`      bl = this.compareObjectiveIDs(this.mCurrParameters, string);
      const r = this.evaluateGetLastError();
      bl = bl && r;`, R`      bl = this.compareObjectiveIDs(this.mCurrParameters, string);`),
  c("current: brace anywhere", R`deref(string).indexOf("{") === 0 &&`, R`deref(string).indexOf("{") > -1 &&`),
  c("current: brace on a count", R`deref(string).indexOf("{") === 0 && deref(this.mCurrParameters).indexOf("_count") === -1) {`, R`deref(string).indexOf("{") === 0) {`),
  c("current: error string not special", R`    } else if (deref(this.mCurrCommand) === "doGetErrorString") {`, R`    } else if (deref(this.mCurrCommand) === "doGetErrorStrings") {`),
  c("current: error string args swapped", R`      bl = this.evaluateGetErrorString(string, string2);`, R`      bl = this.evaluateGetErrorString(string2, string);`),
  c("current: diagnostic not special", R`    } else if (deref(this.mCurrCommand) === "doGetDiagnostic") {`, R`    } else if (deref(this.mCurrCommand) === "doGetDiagnostics") {`),
  c("current: diagnostic's last error dropped", R`      bl = this.evaluateGetDiagnostic(string, string2);
      const r = this.evaluateGetLastError();
      bl = bl && r;`, R`      bl = this.evaluateGetDiagnostic(string, string2);`),
  c("current: plain null equals null", R`      bl = string === null ? false : string === string2;`, R`      bl = string === string2;`),
  c("current: plain message always passes", R`      this.sendGeneralEvalMessage(TestCaseEvaluator.DL, bl ? 2 : 3, this.getEvalCall(), string2, string);
      const r = this.evaluateGetLastError();`, R`      this.sendGeneralEvalMessage(TestCaseEvaluator.DL, 2, this.getEvalCall(), string2, string);
      const r = this.evaluateGetLastError();`),
  c("current: plain and short-circuits", R`      this.sendGeneralEvalMessage(TestCaseEvaluator.DL, bl ? 2 : 3, this.getEvalCall(), string2, string);
      const r = this.evaluateGetLastError();
      bl = bl && r;`, R`      this.sendGeneralEvalMessage(TestCaseEvaluator.DL, bl ? 2 : 3, this.getEvalCall(), string2, string);
      bl = bl && this.evaluateGetLastError();`),
  // evaluateGetLastError
  c("last error: always passes", R`    const bl = deref(deref(this.mCurrExpResult).getErrorCode()) === deref(this.mCurrRetResult).getErrorCode();`, R`    const bl = deref(deref(this.mCurrExpResult).getErrorCode()) !== null;`),
  c("last error: no deref of the expected code", R`    const bl = deref(deref(this.mCurrExpResult).getErrorCode()) === deref(this.mCurrRetResult).getErrorCode();`, R`    const bl = deref(this.mCurrExpResult).getErrorCode() === deref(this.mCurrRetResult).getErrorCode();`),
  c("last error: codes swapped in the message", R`"GetLastError(\"\")", deref(this.mCurrExpResult).getErrorCode(), deref(this.mCurrRetResult).getErrorCode());`, R`"GetLastError(\"\")", deref(this.mCurrRetResult).getErrorCode(), deref(this.mCurrExpResult).getErrorCode());`),
  // evaluateGetErrorString / Diagnostic
  c("error string: less255 not special", R`    bl = deref(string2) === "less255" ? deref(string).length < 255 :`, R`    bl = deref(string2) === "less 255" ? deref(string).length < 255 :`),
  c("error string: 255 allowed", R`    bl = deref(string2) === "less255" ? deref(string).length < 255 :`, R`    bl = deref(string2) === "less255" ? deref(string).length <= 255 :`),
  c("error string: emptyCS not special", R` : string2 === "emptyCS" ? deref(string) === "" :`, R` : string2 === "emptyCs" ? deref(string) === "" :`),
  c("error string: no deref on the plain compare", R` ? deref(string) === "" : deref(string) === string2;`, R` ? deref(string) === "" : string === string2;`),
  c("error string: the expected shown as itself", R`this.getEvalCall(), LMSMessages.getInstance$().getString$SS(TestCaseEvaluator.COMMANDS, string2), string);`, R`this.getEvalCall(), string2, string);`),
  c("diagnostic: 255 allowed", R`    const bl = deref(string).length < 255;`, R`    const bl = deref(string).length <= 255;`),
  c("diagnostic: no deref", R`    const bl = deref(string).length < 255;`, R`    const bl = string === null || string.length < 255;`),
  c("diagnostic: the expected shown as emptyCS", R`this.getEvalCall(), LMSMessages.getInstance$().getString$SS(TestCaseEvaluator.COMMANDS, "less255"), string);
    return bl;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.TestCaseEvaluator#evaluateSpecialResult`, R`this.getEvalCall(), LMSMessages.getInstance$().getString$SS(TestCaseEvaluator.COMMANDS, "emptyCS"), string);
    return bl;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.TestCaseEvaluator#evaluateSpecialResult`),
  // special results
  c("special: verify message dropped", R`    this.addMessage(TestCaseEvaluator.DL, 0, "Verifying that objectives in the manifest are found in the LMS");`, R`    void 0;`),
  c("special: objects compared with different counts", R`.getCount(), deref(specialResult2).getCount()) && this.objCompare(specialResult, specialResult2);`, R`.getCount(), deref(specialResult2).getCount()) || this.objCompare(specialResult, specialResult2);`),
  c("special: counts not compared", R`    return this.countCompare(deref(specialResult).getCount(), deref(specialResult2).getCount()) && this.objCompare(`, R`    return this.objCompare(`),
  c("count: always equal", R`    const bl = n === n2;
    if (bl) {
      this.addMessage(TestCaseEvaluator.DL, 2, "The number of expected`, R`    const bl = true;
    if (bl) {
      this.addMessage(TestCaseEvaluator.DL, 2, "The number of expected`),
  c("count: counts swapped in the message", R`"The LMS returned " + n + " and " + n2 + " were expected");`, R`"The LMS returned " + n2 + " and " + n + " were expected");`),
  c("objects: loop over the returned count", R`    for (let i = 0; i < deref(specialResult2).getCount(); ++i) {`, R`    for (let i = 0; i < deref(specialResult).getCount(); ++i) {`),
  c("objects: contained in the returned", R`      const r = deref(specialResult2).contains(deref(specialResult).getObj(i));`, R`      const r = deref(specialResult).contains(deref(specialResult2).getObj(i));`),
  c("objects: a miss does not stick", R`      const r = deref(specialResult2).contains(deref(specialResult).getObj(i));
      bl = bl && r;
      if (bl) {`, R`      const r = deref(specialResult2).contains(deref(specialResult).getObj(i));
      bl = bl && r;
      if (r) {`),
  c("objects: expected message names the expected", R`      this.addMessage(TestCaseEvaluator.DL, 2, "Objective " + deref(specialResult).getObj(i) + " was expected");`, R`      this.addMessage(TestCaseEvaluator.DL, 2, "Objective " + deref(specialResult2).getObj(i) + " was expected");`),
  c("objects: miss message dropped", R`    this.addMessage(TestCaseEvaluator.DL, 3, "Objective " + deref(specialResult).getObj(i) + " was not expected");`, R`    void 0;`),
  // evaluateRegularGet
  c("regular: request_valid not special", R`    if (deref(this.mCurrParameters).indexOf("request_valid") > -1) {
      bl = this.evaluateRequestValid(string);`, R`    if (deref(this.mCurrParameters).indexOf("request-valid") > -1) {
      bl = this.evaluateRequestValid(string);`),
  c("regular: the id not replaced by the index", R`        this.mCurrParameters = this.replaceObjWithIndex(this.mCurrParameters, n);`, R`        void n;`),
  c("regular: data model not set up", R`      this.setUpDM(this.mCurrParameters, string2);`, R`      void string2;`),
  c("regular: the binding not kept", R`      this.mDMBinding = deref(dMRequest.getNextToken()).getValue();`, R`      deref(dMRequest.getNextToken()).getValue();`),
  c("regular: found on 401", R`      bl = n2 === 0;
      if (bl) {
        if (!dMRequest.hasMoreTokens()) {`, R`      bl = n2 === 0 || n2 === 401;
      if (bl) {
        if (!dMRequest.hasMoreTokens()) {`),
  c("regular: more tokens ignored", R`        if (!dMRequest.hasMoreTokens()) {
          const dMElement`, R`        if (true) {
          const dMElement`),
  c("regular: the expected value not set", R`          dMElement.setValue(RequestToken.new$SZ(string2, true), true);`, R`          void 0;`),
  c("regular: equal on any code", R`          bl = n3 === 9501;`, R`          bl = n3 !== 0;`),
  c("regular: values swapped in the message", R`          this.sendGeneralEvalMessage(TestCaseEvaluator.DL, bl ? 2 : 3, this.getEvalCall(), string2, string);
        } else {`, R`          this.sendGeneralEvalMessage(TestCaseEvaluator.DL, bl ? 2 : 3, this.getEvalCall(), string, string2);
        } else {`),
  c("regular: malformed passes", R`          bl = false;
          this.addMessage(TestCaseEvaluator.DL, 3, "Malformed data model element: "`, R`          this.addMessage(TestCaseEvaluator.DL, 3, "Malformed data model element: "`),
  c("regular: not found passes", R`        bl = false;
        this.addMessage(TestCaseEvaluator.DL, 3, "Unable to find data model element: "`, R`        this.addMessage(TestCaseEvaluator.DL, 3, "Unable to find data model element: "`),
  c("regular: not found message dropped", R`        this.addMessage(TestCaseEvaluator.DL, 3, "Unable to find data model element: " + this.getDMElement());`, R`        void 0;`),
  // comments from lms
  c("comments: 301 not valid", R`    if (n === 0 || n === 301 || n === 403 ||`, R`    if (n === 0 || n === 403 ||`),
  c("comments: 403 not valid", R`    if (n === 0 || n === 301 || n === 403 ||`, R`    if (n === 0 || n === 301 ||`),
  c("comments: 401 valid anywhere", R`(deref(this.mCurrParameters) === "cmi.comments_from_lms" && n === 401)) {`, R`n === 401) {`),
  c("comments: 401 never valid", R`(deref(this.mCurrParameters) === "cmi.comments_from_lms" && n === 401)) {`, R`false) {`),
  c("comments: a bad code is 0", R`    const n = parseJavaInt(deref(this.mCurrRetResult).getErrorCode());`, R`    let n = 0;
    try {
      n = parseJavaInt(deref(this.mCurrRetResult).getErrorCode());
    } catch ($e) {
      caught($e, "NumberFormatException");
    }`),
  // replaceObjWithIndex
  c("replace: the head keeps the '&'", R`    const string2 = javaSubstring(s, 0, s.indexOf("&"));
    const string3`, R`    const string2 = javaSubstring(s, 0, s.indexOf("&") + 1);
    const string3`),
  c("replace: the tail keeps the '&'", R`    const string3 = javaSubstring(s, s.lastIndexOf("&") + 1, s.length);
    return string2 + n + string3;`, R`    const string3 = javaSubstring(s, s.lastIndexOf("&"), s.length);
    return string2 + n + string3;`),
  // addDM / getDataModel
  c("addDM: the first not kept", R`        this.mDataModels = new JavaHashtable<string | null, DataModel | null>();
        this.mDataModels.put(dataModel.getDMBindingString(), dataModel);`, R`        this.mDataModels = new JavaHashtable<string | null, DataModel | null>();`),
  c("addDM: a new model each time", R`        if (dataModel2 === null) {
          this.mDataModels.put(`, R`        if (dataModel2 !== undefined) {
          this.mDataModels.put(`),
  c("addDM: later models not kept", R`        if (dataModel2 === null) {
          this.mDataModels.put(dataModel.getDMBindingString(), dataModel);
        }`, R`        void dataModel2;`),
  // reportActivityStatus
  c("status: UI success ignored", R`    const bl = this.mUISuccess && this.mResultsSuccess;`, R`    const bl = this.mResultsSuccess;`),
  c("status: results success ignored", R`    const bl = this.mUISuccess && this.mResultsSuccess;`, R`    const bl = this.mUISuccess;`),
  c("status: UI success not reset", R`    this.mUISuccess = true;
    this.mResultsSuccess = true;
    return bl;`, R`    this.mResultsSuccess = true;
    return bl;`),
  c("status: results success not reset", R`    this.mUISuccess = true;
    this.mResultsSuccess = true;
    return bl;`, R`    this.mUISuccess = true;
    return bl;`),
  // sendGeneralEvalMessage
  c("send: ErrorString not special", R`      (string2.indexOf("ErrorString") > -1 ||`, R`      (string2.indexOf("Error String") > -1 ||`),
  c("send: Diagnostic not special", R` || string2.indexOf("Diagnostic") > -1) &&`, R` || string2.indexOf("Diagnostics") > -1) &&`),
  c("send: less255 not special", R`(deref(string3) === LMSMessages.getInstance$().getString$SS(TestCaseEvaluator.COMMANDS, "less255") ||`, R`(deref(string3) === "less255" ||`),
  c("send: emptyCS not special", R`|| deref(string3) === LMSMessages.getInstance$().getString$SS(TestCaseEvaluator.COMMANDS, "emptyCS"))`, R`|| deref(string3) === "emptyCS")`),
  c("send: no deref of the expected", R`(deref(string3) === LMSMessages.getInstance$().getString$SS(TestCaseEvaluator.COMMANDS, "less255") || deref(string3) === LMSMessages.getInstance$().getString$SS(TestCaseEvaluator.COMMANDS, "emptyCS"))`, R`(string3 === LMSMessages.getInstance$().getString$SS(TestCaseEvaluator.COMMANDS, "less255") || string3 === LMSMessages.getInstance$().getString$SS(TestCaseEvaluator.COMMANDS, "emptyCS"))`),
  c("send: special message quotes the expected", R`" - Expected: " + string3 + " - LMS Returned: \"" + string4 + "\"");
    } else {`, R`" - Expected: \"" + string3 + "\" - LMS Returned: \"" + string4 + "\"");
    } else {`),
  c("send: plain message drops the quotes", R`    } else {
      this.addMessage(string, n, "Evaluating " + string2 + " - Expected: \"" + string3 + "\" - LMS Returned: \"" + string4 + "\"");`, R`    } else {
      this.addMessage(string, n, "Evaluating " + string2 + " - Expected: " + string3 + " - LMS Returned: " + string4);`),
  // addMessage
  c("addMessage: the logger ignored", R`    if (this.mLI !== null) {
      this.mLI.addMessage$SO(`, R`    if (false) {
      deref(this.mLI).addMessage$SO(`),
  c("addMessage: the logger gets the wrong log", R`      this.mLI.addMessage$SO(string, LogMessage.new$IS(n, string2));`, R`      this.mLI.addMessage$SO(TestCaseEvaluator.DL, LogMessage.new$IS(n, string2));`),
  c("addMessage: printed without the type", R`"\nType: " + n + "\nMessage: "`, R`"\nMessage: "`),
  c("addMessage: printed without the log", R`    System.out.println("\n------Message------\nLog: " + string +`, R`    System.out.println("\n------Message------\nLog: " +`),
  // getEvalCall / getDMElement
  c("eval call: the 'do' kept", R`    const string = javaSubstring(command, 2, command.length);`, R`    const string = javaSubstring(command, Math.min(2, command.length), command.length);`),
  c("eval call: the index not put in", R`      string2 = string3 + deref(this.mCurrRetResult).getIndex() + string4;`, R`      string2 = string3 + "&" + string4;`),
  c("eval call: '&' not looked for", R`    if (string2.indexOf("&") > -1) {
      const string3 = javaSubstring(string2, 0, string2.indexOf("&"));`, R`    if (false) {
      const string3 = javaSubstring(string2, 0, string2.indexOf("&"));`),
  c("eval call: the tail from the first '&'", R`      const string4 = javaSubstring(string2, string2.lastIndexOf("&") + 1, string2.length);
      string2 = string3`, R`      const string4 = javaSubstring(string2, string2.indexOf("&") + 1, string2.length);
      string2 = string3`),
  c("element: '!' not looked for", R`    if (params.indexOf("!") !== -1) {`, R`    if (false) {`),
  c("element: trailing '!' by substring", R`        stringArray[0] = at(javaSplit(params, "!"), 0);`, R`        stringArray[0] = javaSubstring(params, 0, params.indexOf("!"));`),
  c("element: trailing '!' read as a value", R`      if (params.indexOf("!") === params.length - 1) {`, R`      if (params.indexOf("!") === params.length) {`),
  c("element: the value cut at the next '!'", R`        stringArray[1] = javaSubstring(params, params.indexOf("!") + 1, params.length);`, R`        stringArray[1] = javaSubstring(params, params.indexOf("!") + 1, params.lastIndexOf("!") > params.indexOf("!") ? params.lastIndexOf("!") : params.length);`),
  c("element: pair without its space", R`      return "\"" + stringArray[0] + "\", \"" + stringArray[1] + "\"";`, R`      return "\"" + stringArray[0] + "\",\"" + stringArray[1] + "\"";`),
  // findElement
  c("find: the first token not checked", R`    if (requestToken !== null && requestToken.getType() === 1) {`, R`    if (requestToken !== null) {`),
  c("find: not found is 0", R`      } else {
        n = 401;
      }
    } else {
      n = 9000;
    }`, R`      } else {
        n = 0;
      }
    } else {
      n = 9000;
    }`),
  c("find: the element not kept", R`        dMProcessingInfo.mElement = dMElement;
        requestToken = dMRequest.getNextToken();`, R`        requestToken = dMRequest.getNextToken();`),
  c("find: a get's value token not final", R`          if (dMRequest.isGetValueRequest()) { if (requestToken.getType() === 4) { bl = true; }`, R`          if (dMRequest.isGetValueRequest()) { if (requestToken.getType() === 4) { bl = false; }`),
  c("find: the loop never runs", R`        while (!bl && dMRequest.hasMoreTokens() && n === 0) {`, R`        while (false) {`),
  c("find: the walk does not descend", R`          if (n === 0) {
            dMElement = dMProcessingInfo.mElement;
          } else {`, R`          if (n === 0) {
            void 0;
          } else {`),
  c("find: the loop's get value token not final", R`              if (requestToken.getType() === 4) {
                bl = true;
              // Dead in the original: the only caller`, R`              if (requestToken.getType() === 4) {
                void 0;
              // Dead in the original: the only caller`),
  c("find: children allowed", R`    if (n === 0 && deref(deref(dMProcessingInfo.mElement).getDescription()).mChildren !== null) {`, R`    if (false) {`),
  // setUpDM / setDMElement / setCollectionIds
  c("setUp: the first number read twice", R`        if (n === -1) {
          n = parseJavaInt(stringArray[i]);
          continue;
        }`, R`        if (n === -1 || n2 === -1) {
          n = parseJavaInt(stringArray[i]);
          continue;
        }`),
  c("setUp: the second number not read", R`        n2 = parseJavaInt(stringArray[i]);
        continue;`, R`        parseJavaInt(stringArray[i]);
        continue;`),
  c("setUp: index 0 not set up", R`    if (n > -1) {
      this.setDMElement(string, string2, n, n2);`, R`    if (n > 0) {
      this.setDMElement(string, string2, n, n2);`),
  c("setDM: counts set up", R`    if (n > -1 && deref(string).indexOf("_count") === -1 && deref(string).indexOf("comments_from_lms") === -1) {`, R`    if (n > -1 && deref(string).indexOf("comments_from_lms") === -1) {`),
  c("setDM: no second index", R`      if (n2 > -1) {
        const stringArray = this.parseToArray(string, ".");`, R`      if (n2 > 99) {
        const stringArray = this.parseToArray(string, ".");`),
  c("setDM: interactions from 0", R`        this.setCollectionIds(this.convertArrayToElement(stringArray2), this.mInteractionIndex, n);`, R`        this.setCollectionIds(this.convertArrayToElement(stringArray2), 0, n);`),
  c("setDM: inner ids not set", R`        this.setCollectionIds(string, 0, n2);`, R`        void n2;`),
  c("setDM: interaction index not kept", R`        this.mInteractionIndex = n;`, R`        void 0;`),
  c("setDM: objectives from 0", R`        this.setCollectionIds(string, this.mObjectivesIndex, n);`, R`        this.setCollectionIds(string, 0, n);`),
  c("setDM: objectives index not kept", R`        this.mObjectivesIndex = n;`, R`        void 0;`),
  c("setDM: the value not set", R`    const dMRequest = DMRequest.new$SSZ(string, string2, true);
    deref(this.getDataModel(deref(dMRequest.getNextToken()).getValue())).setValue$O(dMRequest);
  }`, R`    void string2;
  }`),
  c("collection: patterns named id", R`this.updateArray(stringArray, "pattern") : this.updateArray(stringArray, "id");`, R`this.updateArray(stringArray, "id") : this.updateArray(stringArray, "id");`),
  c("collection: the last index skipped", R`    for (let i = n; i <= n2; ++i) {`, R`    for (let i = n; i < n2; ++i) {`),
  c("collection: ids named by index alone", R`      const dMRequest = DMRequest.new$SSZ(this.convertArrayToElement(stringArray2), "id" + i, true);`, R`      const dMRequest = DMRequest.new$SSZ(this.convertArrayToElement(stringArray2), "" + i, true);`),
  c("collection: no types", R`      if (stringArray2.length >= 5 || !(deref(at(stringArray2, 1)) === "interactions")) continue;`, R`      continue;`),
  c("collection: the type from the returned", R`, deref(this.mCurrExpResult).getType(), true);`, R`, deref(this.mCurrRetResult).getType(), true);`),
  c("collection: the name stays type", R`      aset(stringArray2, stringArray2.length - 1, "id");
    }`, R`    }`),
  // parseToArray / convert / updateArray
  c("parse: one part short", R`    let n = 1;
    let string2 = deref(string);`, R`    let n = 0;
    let string2 = deref(string);`),
  c("parse: the last part dropped", R`      aset(stringArray, n2++, s);
      s = "";`, R`      s = "";`),
  c("convert: no dots", R`      stringBuffer.append("." + at(stringArray, i));`, R`      stringBuffer.append(at(stringArray, i));`),
  c("update: 4 parts cut", R`    if (stringArray.length !== 4 && stringArray.length !== 6) {`, R`    if (stringArray.length !== 6) {`),
  c("update: 6 parts cut", R`    if (stringArray.length !== 4 && stringArray.length !== 6) {`, R`    if (stringArray.length !== 4) {`),
  c("update: cut one more", R`      const stringArray2: (string | null)[] = new Array<string | null>(n).fill(null);`, R`      const stringArray2: (string | null)[] = new Array<string | null>(Math.max(n - 1, 0)).fill(null);`),
  c("update: the name not put last", R`        if (i === stringArray2.length - 1) {
          stringArray2[i] = string;
          break;
        }`, R`        if (false) {
          stringArray2[i] = string;
          break;
        }`),
  // compareObjectiveIDs / requestValid
  c("objective id: from the last '&'", R`    const string3 = javaSubstring(s, s.indexOf("&") + 1, s.length);`, R`    const string3 = javaSubstring(s, s.lastIndexOf("&") + 1, s.length);`),
  c("objective id: always equal", R`    const bl = string4 === string2;`, R`    const bl = true;`),
  c("request valid: false not valid", R`    const bl = deref(string) === "true" || string === "false" || string === "unknown";`, R`    const bl = deref(string) === "true" || string === "unknown";`),
  c("request valid: unknown not valid", R`    const bl = deref(string) === "true" || string === "false" || string === "unknown";`, R`    const bl = deref(string) === "true" || string === "false";`),
  c("request valid: the bad message's expected", R`"true, false, or unknown", string);`, R`string, string);`),
  // the double
  d("lmsLogger double: the type not printed", R`System.out.println("addMessage " + log + " " + deref(message).getMessageType() + " " + deref(message).getMessageText());`, R`System.out.println("addMessage " + log + " " + deref(message).getMessageText());`),
];

let bad = 0;
const names = new Set();
for (const pl of plants) {
  const n = readFileSync(pl.file, "utf8").split(pl.from).length - 1;
  if (n !== 1) { console.log(`from occurs ${n} times: ${pl.name}`); bad++; }
  if (names.has(pl.name)) { console.log("duplicate name " + pl.name); bad++; }
  names.add(pl.name);
}
if (bad > 0) process.exit(1);

// Each planted, run and missed (on the first run and again after two rounds of new inputs) before its
// reason was written.
const EQUIV = {
  "objects: loop over the returned count":
    "objCompare runs only after countCompare, joined by &&, has found the two counts equal, so looping to either count is the same loop.",
  "regular: not found passes":
    "The else branch is reached only when `bl = n2 === 0` is false, so the dropped `bl = false` stores the value bl already holds.",
  "find: a get's value token not final":
    "getNextToken returns the current token and then advances (DMRequest), so the token tested there is the one getCurToken just returned, which the enclosing test requires to be TOKEN_ELEMENT (1); the TOKEN_VALUE (3) and TOKEN_ARGUMENT (4) tests after it never hold, whatever they set.",
  "setDM: counts set up":
    "Every route to setUpDM excludes a param holding \"_count\": evaluateCurrentResult reaches evaluateRegularGet only through the request_valid branch (which goes to evaluateRequestValid before setUpDM) or the two branches that test indexOf(\"_count\") == -1, and replaceObjWithIndex only cuts text out between the '&'s.",
};
const out = { plants: plants.filter((pl) => !(pl.name in EQUIV)), equivalent: plants.filter((pl) => pl.name in EQUIV).map((pl) => ({ name: pl.name, reason: EQUIV[pl.name] })) };
writeFileSync("oracle/plants/test-case-evaluator.json", JSON.stringify(out, null, 2) + "\n");
console.log(`oracle/plants/test-case-evaluator.json: plants ${out.plants.length} equivalent ${out.equivalent.length}`);
