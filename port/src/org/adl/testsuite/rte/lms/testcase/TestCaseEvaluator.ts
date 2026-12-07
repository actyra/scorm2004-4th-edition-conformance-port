// @port java:org.adl.testsuite.rte.lms.testcase.TestCaseEvaluator
// Translated from port/decompiled/cfr/LMSTest/org/adl/testsuite/rte/lms/testcase/TestCaseEvaluator.java;
// setDMElement, setCollectionIds and updateArray follow Vineflower's text, where CFR reuses one local for a
// String[] and a DMRequest and folds updateArray's loop. Judges an LMS test step: the launched activity, the
// user-interface answers and every Result a Command's calls returned against the expected Results, writing
// each verdict to the LMS log (or System.out with no logger).
//
// Java's boolean `&=` evaluates its right side even when the left is already false; each `bl &= f()` here
// is `const r = f(); bl = bl && r;` so every call, and the message it logs, still happens.
//
// Kept as the original has them, and recorded in the golden (oracle/golden/test-case-evaluator.json):
// - objCompare stops counting an objective as expected after the first miss: every later one is logged
//   "was not expected", contained or not.
// - The expected Result is cast to SpecialResult whenever the returned one is a SpecialResult, so a plain
//   expected Result throws ClassCastException.
// - evaluateRegularGet writes the expected value into the evaluator's own data model and compares the
//   returned value through the element's equals; ids ("id0", "id1", ...) and interaction types are filled
//   into the collections below the index first, from where the last call left off (mObjectivesIndex,
//   mInteractionIndex), which nothing resets.
// - getDMElement splits a param ending in '!' with split("!"), which for "!" alone gives no parts.
import { registerClass } from "../../../../../../java/classes.ts";
import { JavaHashtable } from "../../../../../../java/Hashtable.ts";
import { javaReplaceAll, javaSplit } from "../../../../../../java/regex.ts";
import { aset, at, caught, deref, javaCheckCast, javaStringValueOf, javaSubstring, parseJavaInt } from "../../../../../../java/runtime.ts";
import { JavaStringBuffer } from "../../../../../../java/StringBuffer.ts";
import { System } from "../../../../../../java/system.ts";
import type { DataModel } from "../../../../datamodels/DataModel.ts";
import type { DMElementDescriptor } from "../../../../datamodels/DMElementDescriptor.ts";
import { DMFactory } from "../../../../datamodels/DMFactory.ts";
import { DMProcessingInfo } from "../../../../datamodels/DMProcessingInfo.ts";
import { DMRequest } from "../../../../datamodels/DMRequest.ts";
import { RequestToken } from "../../../../datamodels/RequestToken.ts";
import type { LmsLoggerInterface } from "../../../../logging/LmsLoggerInterface.ts";
import { LogMessage } from "../../../../util/LogMessage.ts";
import type { Command } from "../util/Command.ts";
import { FailedResult } from "../util/FailedResult.ts";
import { LMSMessages } from "../util/LMSMessages.ts";
import type { Result } from "../util/Result.ts";
import type { Results } from "../util/Results.ts";
import { SpecialResult } from "../util/SpecialResult.ts";

const isSpecialResult = (v: unknown): v is SpecialResult => v instanceof SpecialResult;

export class TestCaseEvaluator {
  static readonly $javaName: string = "org.adl.testsuite.rte.lms.testcase.TestCaseEvaluator";

  // @port java:org.adl.testsuite.rte.lms.testcase.TestCaseEvaluator#DL:Ljava/lang/String;
  private static readonly DL: string = "Detailed";
  // @port java:org.adl.testsuite.rte.lms.testcase.TestCaseEvaluator#BL:Ljava/lang/String;
  private static readonly BL: string = "Both";
  // @port java:org.adl.testsuite.rte.lms.testcase.TestCaseEvaluator#COMMANDS:Ljava/lang/String;
  private static readonly COMMANDS: string = "commands";
  // @port java:org.adl.testsuite.rte.lms.testcase.TestCaseEvaluator#MAX_LEN_ERROR_DIAGNOSTIC_STR:I
  private static readonly MAX_LEN_ERROR_DIAGNOSTIC_STR: number = 255;
  // @port java:org.adl.testsuite.rte.lms.testcase.TestCaseEvaluator#mDescription:Lorg/adl/datamodels/DMElementDescriptor;
  protected mDescription: DMElementDescriptor | null = null;
  // @port java:org.adl.testsuite.rte.lms.testcase.TestCaseEvaluator#mLI:Lorg/adl/logging/LmsLoggerInterface;
  private mLI: LmsLoggerInterface | null = null;
  // @port java:org.adl.testsuite.rte.lms.testcase.TestCaseEvaluator#mDMBinding:Ljava/lang/String;
  private mDMBinding: string | null = null;
  // @port java:org.adl.testsuite.rte.lms.testcase.TestCaseEvaluator#mDataModels:Ljava/util/Hashtable;
  private mDataModels: JavaHashtable<string | null, DataModel | null> | null = null;
  // @port java:org.adl.testsuite.rte.lms.testcase.TestCaseEvaluator#mInteractionIndex:I
  private mInteractionIndex: number = 0;
  // @port java:org.adl.testsuite.rte.lms.testcase.TestCaseEvaluator#mObjectivesIndex:I
  private mObjectivesIndex: number = 0;
  // @port java:org.adl.testsuite.rte.lms.testcase.TestCaseEvaluator#mUISuccess:Z
  private mUISuccess: boolean = false;
  // @port java:org.adl.testsuite.rte.lms.testcase.TestCaseEvaluator#mResultsSuccess:Z
  private mResultsSuccess: boolean = false;
  // @port java:org.adl.testsuite.rte.lms.testcase.TestCaseEvaluator#mCurrExpResult:Lorg/adl/testsuite/rte/lms/util/Result;
  private mCurrExpResult: Result | null = null;
  // @port java:org.adl.testsuite.rte.lms.testcase.TestCaseEvaluator#mCurrRetResult:Lorg/adl/testsuite/rte/lms/util/Result;
  private mCurrRetResult: Result | null = null;
  // @port java:org.adl.testsuite.rte.lms.testcase.TestCaseEvaluator#mCurrCommand:Ljava/lang/String;
  private mCurrCommand: string | null = null;
  // @port java:org.adl.testsuite.rte.lms.testcase.TestCaseEvaluator#mCurrParameters:Ljava/lang/String;
  private mCurrParameters: string | null = null;

  // @port java:org.adl.testsuite.rte.lms.testcase.TestCaseEvaluator#<init>(Lorg/adl/logging/LmsLoggerInterface;)V
  protected init$O(lmsLoggerInterface: LmsLoggerInterface | null): void {
    // super(): java.lang.Object
    this.mDMBinding = "";
    this.mDataModels = null;
    this.mInteractionIndex = 0;
    this.mObjectivesIndex = 0;
    this.mUISuccess = true;
    this.mResultsSuccess = true;
    this.mLI = lmsLoggerInterface;
  }
  static new$O(lmsLoggerInterface: LmsLoggerInterface | null): TestCaseEvaluator {
    const o = new TestCaseEvaluator();
    o.init$O(lmsLoggerInterface);
    return o;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.TestCaseEvaluator#evaluateCorrectTCLaunch(Ljava/lang/String;Ljava/lang/String;)Z
  evaluateCorrectTCLaunch(string: string | null, string2: string | null): boolean {
    return deref(string) === string2;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.TestCaseEvaluator#evaluateCorrectActivityLaunch(Ljava/lang/String;Ljava/lang/String;)Z
  evaluateCorrectActivityLaunch(string: string | null, string2: string | null): boolean {
    const bl = deref(string) === string2;
    this.addMessage(TestCaseEvaluator.BL, 0, "Testing Activity " + string);
    if (bl) {
      this.addMessage(TestCaseEvaluator.DL, 2, "Activity " + string + " was launched as expected");
    } else {
      this.addMessage(TestCaseEvaluator.BL, 3, "Expected Activity " + string + " - LMS Launched Activity " + string2);
    }
    return bl;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.TestCaseEvaluator#evaluateUIQuestions(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)Z
  evaluateUIQuestions(string: string | null, string2: string | null, string3: string | null): boolean {
    const bl = deref(string2) === string3;
    if (bl) {
      this.addMessage(TestCaseEvaluator.DL, 2, "All User Interface inspection questions were answered as expected");
    } else {
      const stringArray = javaSplit(string, "~");
      const stringArray2 = javaSplit(string2, "~");
      const stringArray3 = javaSplit(string3, "~");
      if (stringArray.length === stringArray2.length && stringArray.length === stringArray3.length) {
        for (let i = 0; i < stringArray3.length; ++i) {
          if (at(stringArray2, i) === at(stringArray3, i)) continue;
          const string4 = javaReplaceAll(at(stringArray, i), "(<b>)|(</b>)", "");
          this.addMessage(TestCaseEvaluator.DL, 3, string4 + " - Expected: " + (at(stringArray2, i) === "Y" ? "Yes" : "No") + " - Answered: " + (at(stringArray3, i) === "Y" ? "Yes" : "No"));
        }
      } else {
        this.addMessage(TestCaseEvaluator.DL, 3, "The number of User Interface inspection questions, expected responses or returned responses did not match. This is an unexpected and unrecoverable error. It is recommended to restart the testing session.");
      }
    }
    this.mUISuccess = this.mUISuccess && bl;
    return bl;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.TestCaseEvaluator#evaluateResults(Lorg/adl/testsuite/rte/lms/util/Command;Lorg/adl/testsuite/rte/lms/util/Results;Lorg/adl/testsuite/rte/lms/util/Results;)Z
  evaluateResults(command: Command | null, results: Results | null, results2: Results | null): boolean {
    const list = deref(command).getCommList();
    const list2 = deref(command).getParamList();
    const list3 = deref(results).getResults();
    const list4 = deref(results2).getResults();
    let bl = true;
    const n = deref(list).size();
    this.addDM(1);
    this.addDM(2);
    if (n === deref(list2).size() && n === deref(list3).size() && n === deref(list4).size()) {
      for (let i = 0; i < deref(list).size(); ++i) {
        this.mCurrCommand = javaStringValueOf(deref(deref(list).get(i)));
        this.mCurrParameters = javaStringValueOf(deref(deref(list2).get(i)));
        this.mCurrRetResult = deref(results2).getResult(i);
        this.mCurrExpResult = deref(results).getResult(i);
        const r = this.evaluateCurrentResult();
        bl = bl && r;
      }
    } else {
      this.addMessage(TestCaseEvaluator.DL, 3, "An unexpected error has occurred during evaluation of test results.");
      bl = false;
    }
    this.mResultsSuccess = this.mResultsSuccess && bl;
    return bl;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.TestCaseEvaluator#evaluateCurrentResult()Z
  private evaluateCurrentResult(): boolean {
    const string = deref(this.mCurrRetResult).getValue();
    const string2 = deref(this.mCurrExpResult).getValue();
    let bl = true;
    if (this.mCurrRetResult instanceof FailedResult) {
      this.addMessage(TestCaseEvaluator.DL, 3, this.mCurrRetResult.getMessage()); // (FailedResult): site C25
      bl = false;
    } else if (this.mCurrRetResult instanceof SpecialResult) {
      // (SpecialResult) on the returned Result: site C25; on the expected one, a cast that can fail.
      bl = this.evaluateSpecialResult(this.mCurrRetResult, javaCheckCast(this.mCurrExpResult, isSpecialResult, "org.adl.testsuite.rte.lms.util.SpecialResult"));
    } else if (deref(this.mCurrCommand) === "doGetValue" && deref(this.mCurrParameters).indexOf("learner_name") > -1) {
      this.addMessage(TestCaseEvaluator.DL, 2, "Evaluating: " + this.getEvalCall());
      bl = this.evaluateGetLastError();
    } else if (deref(this.mCurrCommand) === "doGetValue" && (deref(this.mCurrParameters).indexOf("request_valid.choice") > -1 || deref(this.mCurrParameters).indexOf("request_valid.jump") > -1)) {
      bl = this.evaluateRegularGet();
    } else if (deref(this.mCurrCommand) === "doGetValue" && deref(this.mCurrParameters).indexOf("_children") === -1 && deref(this.mCurrParameters).indexOf("comments_from_lms") > -1) {
      bl = this.evaluateGetCommentsFromLMS();
    } else if (deref(this.mCurrCommand) === "doGetValue" && !(deref(string2) === "") && deref(this.mCurrParameters).indexOf("_count") === -1) {
      bl = this.evaluateRegularGet();
      const r = this.evaluateGetLastError();
      bl = bl && r;
    } else if (deref(this.mCurrParameters).indexOf("&") > -1 && deref(this.mCurrCommand) === "doGetValue" && deref(this.mCurrParameters).indexOf(".id") > -1) {
      bl = this.compareObjectiveIDs(this.mCurrParameters, string);
      const r = this.evaluateGetLastError();
      bl = bl && r;
    } else if (deref(this.mCurrCommand) === "doGetValue" && deref(string).indexOf("{") === 0 && deref(this.mCurrParameters).indexOf("_count") === -1) {
      bl = this.evaluateRegularGet();
      const r = this.evaluateGetLastError();
      bl = bl && r;
    } else if (deref(this.mCurrCommand) === "doGetErrorString") {
      bl = this.evaluateGetErrorString(string, string2);
      const r = this.evaluateGetLastError();
      bl = bl && r;
    } else if (deref(this.mCurrCommand) === "doGetDiagnostic") {
      bl = this.evaluateGetDiagnostic(string, string2);
      const r = this.evaluateGetLastError();
      bl = bl && r;
    } else {
      bl = string === null ? false : string === string2;
      this.sendGeneralEvalMessage(TestCaseEvaluator.DL, bl ? 2 : 3, this.getEvalCall(), string2, string);
      const r = this.evaluateGetLastError();
      bl = bl && r;
    }
    return bl;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.TestCaseEvaluator#evaluateGetLastError()Z
  private evaluateGetLastError(): boolean {
    const bl = deref(deref(this.mCurrExpResult).getErrorCode()) === deref(this.mCurrRetResult).getErrorCode();
    this.sendGeneralEvalMessage(TestCaseEvaluator.DL, bl ? 2 : 3, "GetLastError(\"\")", deref(this.mCurrExpResult).getErrorCode(), deref(this.mCurrRetResult).getErrorCode());
    return bl;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.TestCaseEvaluator#evaluateGetErrorString(Ljava/lang/String;Ljava/lang/String;)Z
  private evaluateGetErrorString(string: string | null, string2: string | null): boolean {
    let bl = true;
    bl = deref(string2) === "less255" ? deref(string).length < 255 : string2 === "emptyCS" ? deref(string) === "" : deref(string) === string2;
    this.sendGeneralEvalMessage(TestCaseEvaluator.DL, bl ? 2 : 3, this.getEvalCall(), LMSMessages.getInstance$().getString$SS(TestCaseEvaluator.COMMANDS, string2), string);
    return bl;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.TestCaseEvaluator#evaluateGetDiagnostic(Ljava/lang/String;Ljava/lang/String;)Z
  private evaluateGetDiagnostic(string: string | null, string2: string | null): boolean {
    void string2;
    const bl = deref(string).length < 255;
    this.sendGeneralEvalMessage(TestCaseEvaluator.DL, bl ? 2 : 3, this.getEvalCall(), LMSMessages.getInstance$().getString$SS(TestCaseEvaluator.COMMANDS, "less255"), string);
    return bl;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.TestCaseEvaluator#evaluateSpecialResult(Lorg/adl/testsuite/rte/lms/util/SpecialResult;Lorg/adl/testsuite/rte/lms/util/SpecialResult;)Z
  private evaluateSpecialResult(specialResult: SpecialResult | null, specialResult2: SpecialResult | null): boolean {
    this.addMessage(TestCaseEvaluator.DL, 0, "Verifying that objectives in the manifest are found in the LMS");
    return this.countCompare(deref(specialResult).getCount(), deref(specialResult2).getCount()) && this.objCompare(specialResult, specialResult2);
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.TestCaseEvaluator#countCompare(II)Z
  private countCompare(n: number, n2: number): boolean {
    const bl = n === n2;
    if (bl) {
      this.addMessage(TestCaseEvaluator.DL, 2, "The number of expected objectives matched the expected number");
    } else {
      this.addMessage(TestCaseEvaluator.DL, 3, "The LMS returned " + n + " and " + n2 + " were expected");
    }
    return bl;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.TestCaseEvaluator#objCompare(Lorg/adl/testsuite/rte/lms/util/SpecialResult;Lorg/adl/testsuite/rte/lms/util/SpecialResult;)Z
  private objCompare(specialResult: SpecialResult | null, specialResult2: SpecialResult | null): boolean {
    let bl = true;
    for (let i = 0; i < deref(specialResult2).getCount(); ++i) {
      const r = deref(specialResult2).contains(deref(specialResult).getObj(i));
      bl = bl && r;
      if (bl) {
        this.addMessage(TestCaseEvaluator.DL, 2, "Objective " + deref(specialResult).getObj(i) + " was expected");
        continue;
      }
      this.addMessage(TestCaseEvaluator.DL, 3, "Objective " + deref(specialResult).getObj(i) + " was not expected");
    }
    return bl;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.TestCaseEvaluator#evaluateRegularGet()Z
  private evaluateRegularGet(): boolean {
    let bl = true;
    const string = deref(this.mCurrRetResult).getValue();
    const string2 = deref(this.mCurrExpResult).getValue();
    const n = deref(this.mCurrRetResult).getIndex();
    if (deref(this.mCurrParameters).indexOf("request_valid") > -1) {
      bl = this.evaluateRequestValid(string);
    } else {
      if (deref(this.mCurrParameters).indexOf("&") > -1) {
        this.mCurrParameters = this.replaceObjWithIndex(this.mCurrParameters, n);
      }
      this.setUpDM(this.mCurrParameters, string2);
      const dMProcessingInfo = DMProcessingInfo.new$();
      const dMRequest = DMRequest.new$S(this.mCurrParameters);
      this.mDMBinding = deref(dMRequest.getNextToken()).getValue();
      const n2 = this.findElement(dMRequest, dMProcessingInfo);
      bl = n2 === 0;
      if (bl) {
        if (!dMRequest.hasMoreTokens()) {
          const dMElement = deref(dMProcessingInfo.mElement);
          dMElement.setValue(RequestToken.new$SZ(string2, true), true);
          const n3 = dMElement.equals$OZ(RequestToken.new$SZ(string, true), true);
          bl = n3 === 9501;
          this.sendGeneralEvalMessage(TestCaseEvaluator.DL, bl ? 2 : 3, this.getEvalCall(), string2, string);
        } else {
          bl = false;
          this.addMessage(TestCaseEvaluator.DL, 3, "Malformed data model element: " + this.getDMElement());
        }
      } else {
        bl = false;
        this.addMessage(TestCaseEvaluator.DL, 3, "Unable to find data model element: " + this.getDMElement());
      }
    }
    return bl;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.TestCaseEvaluator#evaluateGetCommentsFromLMS()Z
  private evaluateGetCommentsFromLMS(): boolean {
    const n = parseJavaInt(deref(this.mCurrRetResult).getErrorCode());
    if (n === 0 || n === 301 || n === 403 || (deref(this.mCurrParameters) === "cmi.comments_from_lms" && n === 401)) {
      this.addMessage(TestCaseEvaluator.DL, 2, this.getEvalCall() + " returned a valid value or error code");
      return true;
    }
    this.addMessage(TestCaseEvaluator.DL, 3, this.getEvalCall() + " returned a non-valid value or error code");
    return false;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.TestCaseEvaluator#replaceObjWithIndex(Ljava/lang/String;I)Ljava/lang/String;
  private replaceObjWithIndex(string: string | null, n: number): string {
    const s = deref(string);
    const string2 = javaSubstring(s, 0, s.indexOf("&"));
    const string3 = javaSubstring(s, s.lastIndexOf("&") + 1, s.length);
    return string2 + n + string3;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.TestCaseEvaluator#addDM(I)V
  private addDM(n: number): void {
    const dataModel = DMFactory.createDM(n);
    if (dataModel !== null) {
      if (this.mDataModels === null) {
        this.mDataModels = new JavaHashtable<string | null, DataModel | null>();
        this.mDataModels.put(dataModel.getDMBindingString(), dataModel);
      } else {
        const dataModel2 = this.mDataModels.get(dataModel.getDMBindingString()); // (DataModel): site C25
        if (dataModel2 === null) {
          this.mDataModels.put(dataModel.getDMBindingString(), dataModel);
        }
      }
    }
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.TestCaseEvaluator#getDataModel(Ljava/lang/String;)Lorg/adl/datamodels/DataModel;
  private getDataModel(string: string | null): DataModel | null {
    let dataModel: DataModel | null = null;
    if (this.mDataModels !== null) {
      dataModel = this.mDataModels.get(string); // (DataModel): site C25
    }
    return dataModel;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.TestCaseEvaluator#reportActivityStatus()Z
  reportActivityStatus(): boolean {
    const bl = this.mUISuccess && this.mResultsSuccess;
    this.mUISuccess = true;
    this.mResultsSuccess = true;
    return bl;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.TestCaseEvaluator#sendGeneralEvalMessage(Ljava/lang/String;ILjava/lang/String;Ljava/lang/String;Ljava/lang/String;)V
  private sendGeneralEvalMessage(string: string, n: number, string2: string, string3: string | null, string4: string | null): void {
    if (
      (string2.indexOf("ErrorString") > -1 || string2.indexOf("Diagnostic") > -1) &&
      (deref(string3) === LMSMessages.getInstance$().getString$SS(TestCaseEvaluator.COMMANDS, "less255") || deref(string3) === LMSMessages.getInstance$().getString$SS(TestCaseEvaluator.COMMANDS, "emptyCS"))
    ) {
      this.addMessage(string, n, "Evaluating " + string2 + " - Expected: " + string3 + " - LMS Returned: \"" + string4 + "\"");
    } else {
      this.addMessage(string, n, "Evaluating " + string2 + " - Expected: \"" + string3 + "\" - LMS Returned: \"" + string4 + "\"");
    }
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.TestCaseEvaluator#addMessage(Ljava/lang/String;ILjava/lang/String;)V
  private addMessage(string: string, n: number, string2: string | null): void {
    if (this.mLI !== null) {
      this.mLI.addMessage$SO(string, LogMessage.new$IS(n, string2));
    } else {
      System.out.println("\n------Message------\nLog: " + string + "\nType: " + n + "\nMessage: " + string2 + "\n----End Message----\n");
    }
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.TestCaseEvaluator#getEvalCall()Ljava/lang/String;
  private getEvalCall(): string {
    const command = deref(this.mCurrCommand);
    const string = javaSubstring(command, 2, command.length);
    let string2 = this.getDMElement();
    if (string2.indexOf("&") > -1) {
      const string3 = javaSubstring(string2, 0, string2.indexOf("&"));
      const string4 = javaSubstring(string2, string2.lastIndexOf("&") + 1, string2.length);
      string2 = string3 + deref(this.mCurrRetResult).getIndex() + string4;
    }
    return string + "(" + string2 + ")";
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.TestCaseEvaluator#getDMElement()Ljava/lang/String;
  private getDMElement(): string {
    const params = deref(this.mCurrParameters);
    if (params.indexOf("!") !== -1) {
      const stringArray: (string | null)[] = [null, null];
      if (params.indexOf("!") === params.length - 1) {
        stringArray[0] = at(javaSplit(params, "!"), 0);
        stringArray[1] = "";
      } else {
        stringArray[0] = javaSubstring(params, 0, params.indexOf("!"));
        stringArray[1] = javaSubstring(params, params.indexOf("!") + 1, params.length);
      }
      return "\"" + stringArray[0] + "\", \"" + stringArray[1] + "\"";
    }
    return "\"" + params + "\"";
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.TestCaseEvaluator#findElement(Lorg/adl/datamodels/DMRequest;Lorg/adl/datamodels/DMProcessingInfo;)I
  private findElement(dMRequest: DMRequest, dMProcessingInfo: DMProcessingInfo): number {
    let n = 0;
    let requestToken = dMRequest.getCurToken();
    if (requestToken !== null && requestToken.getType() === 1) {
      let dMElement = deref(this.getDataModel(this.mDMBinding)).getDMElement(requestToken.getValue());
      if (dMElement !== null) {
        dMProcessingInfo.mElement = dMElement;
        requestToken = dMRequest.getNextToken();
        let bl = false;
        if (requestToken !== null) {
          // Dead in the original: getNextToken returns the current token and then advances, and the test above required that token to be TOKEN_ELEMENT (1) (getDMElement takes only its value), so neither type 4 nor type 3 holds here.
          /* node:coverage ignore next */
          if (dMRequest.isGetValueRequest()) { if (requestToken.getType() === 4) { bl = true; } else if (requestToken.getType() === 3) { n = 9000; bl = true; } } else if (requestToken.getType() === 3) { bl = true; } else if (requestToken.getType() === 4) { n = 9000; bl = true; }
        }
        while (!bl && dMRequest.hasMoreTokens() && n === 0) {
          n = deref(dMElement).processRequest(dMRequest, dMProcessingInfo);
          if (n === 0) {
            dMElement = dMProcessingInfo.mElement;
          } else {
            dMProcessingInfo.mElement = null;
          }
          // Vineflower writes the chain below with `continue`s; it ends the loop body, so the if/else chain (the
          // shape of the same test before the loop) runs the same statements.
          if ((requestToken = dMRequest.getCurToken()) !== null) {
            if (dMRequest.isGetValueRequest()) {
              if (requestToken.getType() === 4) {
                bl = true;
              // Dead in the original: the only caller, evaluateRegularGet, builds the request with DMRequest(String), which never calls parseValue, and only parseValue makes a TOKEN_VALUE (3) token (RequestToken(String, true)).
              /* node:coverage ignore next */
              } else if (requestToken.getType() === 3) { n = 9000; bl = true; }
            // Dead in the original: the only caller, evaluateRegularGet, builds the request with DMRequest(String), which sets mGetValue, so isGetValueRequest() is true above.
            /* node:coverage ignore next */
            } else if (requestToken.getType() === 3) { bl = true; } else if (requestToken.getType() === 4) { n = 9000; bl = true; }
          }
        }
      } else {
        n = 401;
      }
    } else {
      n = 9000;
    }
    if (n === 0 && deref(deref(dMProcessingInfo.mElement).getDescription()).mChildren !== null) {
      n = 401;
    }
    return n;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.TestCaseEvaluator#setUpDM(Ljava/lang/String;Ljava/lang/String;)V
  private setUpDM(string: string | null, string2: string | null): void {
    const string3 = string;
    const stringArray = this.parseToArray(string3, ".");
    let n = -1;
    let n2 = -1;
    for (let i = 0; i < stringArray.length; ++i) {
      try {
        if (n === -1) {
          n = parseJavaInt(stringArray[i]);
          continue;
        }
        n2 = parseJavaInt(stringArray[i]);
        continue;
      } catch ($e) {
        caught($e, "NumberFormatException");
      }
    }
    if (n > -1) {
      this.setDMElement(string, string2, n, n2);
    }
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.TestCaseEvaluator#setDMElement(Ljava/lang/String;Ljava/lang/String;II)V
  private setDMElement(string: string | null, string2: string | null, n: number, n2: number): void {
    if (n > -1 && deref(string).indexOf("_count") === -1 && deref(string).indexOf("comments_from_lms") === -1) {
      if (n2 > -1) {
        const stringArray = this.parseToArray(string, ".");
        const stringArray2: (string | null)[] = [at(stringArray, 0), at(stringArray, 1), at(stringArray, 2), at(stringArray, 3)];
        this.setCollectionIds(this.convertArrayToElement(stringArray2), this.mInteractionIndex, n);
        this.setCollectionIds(string, 0, n2);
        this.mInteractionIndex = n;
      } else {
        this.setCollectionIds(string, this.mObjectivesIndex, n);
        this.mObjectivesIndex = n;
      }
    }
    const dMRequest = DMRequest.new$SSZ(string, string2, true);
    deref(this.getDataModel(deref(dMRequest.getNextToken()).getValue())).setValue$O(dMRequest);
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.TestCaseEvaluator#setCollectionIds(Ljava/lang/String;II)V
  private setCollectionIds(string: string | null, n: number, n2: number): void {
    const stringArray = this.parseToArray(string, ".");
    let stringArray2: (string | null)[] | null = null;
    stringArray2 = stringArray.length > 5 && deref(at(stringArray, 3)).indexOf("correct_responses") > -1 ? this.updateArray(stringArray, "pattern") : this.updateArray(stringArray, "id");
    for (let i = n; i <= n2; ++i) {
      aset(stringArray2, stringArray2.length - 2, "" + i);
      const dMRequest = DMRequest.new$SSZ(this.convertArrayToElement(stringArray2), "id" + i, true);
      deref(this.getDataModel(deref(dMRequest.getNextToken()).getValue())).setValue$O(dMRequest);
      if (stringArray2.length >= 5 || !(deref(at(stringArray2, 1)) === "interactions")) continue;
      aset(stringArray2, stringArray2.length - 1, "type");
      const dMRequest2 = DMRequest.new$SSZ(this.convertArrayToElement(stringArray2), deref(this.mCurrExpResult).getType(), true);
      deref(this.getDataModel(deref(dMRequest2.getNextToken()).getValue())).setValue$O(dMRequest2);
      aset(stringArray2, stringArray2.length - 1, "id");
    }
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.TestCaseEvaluator#parseToArray(Ljava/lang/String;C)[Ljava/lang/String;
  private parseToArray(string: string | null, c: string): (string | null)[] {
    let n = 1;
    let string2 = deref(string);
    while (string2.indexOf(c) !== -1) {
      string2 = javaSubstring(string2, string2.indexOf(c) + 1, string2.length);
      ++n;
    }
    const stringArray: (string | null)[] = new Array<string | null>(n).fill(null);
    let n2 = 0;
    let s = deref(string);
    while (!(s === "")) {
      if (s.indexOf(c) !== -1) {
        aset(stringArray, n2++, javaSubstring(s, 0, s.indexOf(c)));
        s = javaSubstring(s, s.indexOf(c) + 1, s.length);
        continue;
      }
      aset(stringArray, n2++, s);
      s = "";
    }
    return stringArray;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.TestCaseEvaluator#convertArrayToElement([Ljava/lang/String;)Ljava/lang/String;
  private convertArrayToElement(stringArray: (string | null)[]): string {
    const stringBuffer = JavaStringBuffer.new$();
    for (let i = 0; i < stringArray.length; ++i) {
      if (i === 0) {
        stringBuffer.append(at(stringArray, i));
        continue;
      }
      stringBuffer.append("." + at(stringArray, i));
    }
    return stringBuffer.toString();
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.TestCaseEvaluator#updateArray([Ljava/lang/String;Ljava/lang/String;)[Ljava/lang/String;
  private updateArray(stringArray: (string | null)[], string: string): (string | null)[] {
    if (stringArray.length !== 4 && stringArray.length !== 6) {
      let n = 0;
      for (let n2 = 0; n2 < stringArray.length; n = n2++) {
        try {
          parseJavaInt(stringArray[n2]);
        } catch ($e) {
          caught($e, "NumberFormatException");
        }
      }
      const stringArray2: (string | null)[] = new Array<string | null>(n).fill(null);
      for (let i = 0; i < stringArray2.length; ++i) {
        if (i === stringArray2.length - 1) {
          stringArray2[i] = string;
          break;
        }
        stringArray2[i] = at(stringArray, i);
      }
      return stringArray2;
    }
    aset(stringArray, stringArray.length - 1, string);
    return stringArray;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.TestCaseEvaluator#compareObjectiveIDs(Ljava/lang/String;Ljava/lang/String;)Z
  private compareObjectiveIDs(string: string | null, string2: string | null): boolean {
    const s = deref(string);
    const string3 = javaSubstring(s, s.indexOf("&") + 1, s.length);
    const string4 = javaSubstring(string3, 0, string3.indexOf("&"));
    const bl = string4 === string2;
    this.sendGeneralEvalMessage(TestCaseEvaluator.DL, bl ? 2 : 3, this.getEvalCall(), string4, string2);
    return bl;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.TestCaseEvaluator#evaluateRequestValid(Ljava/lang/String;)Z
  private evaluateRequestValid(string: string | null): boolean {
    const bl = deref(string) === "true" || string === "false" || string === "unknown";
    if (bl) {
      this.sendGeneralEvalMessage(TestCaseEvaluator.DL, 2, this.getEvalCall(), string, string);
    } else {
      this.sendGeneralEvalMessage(TestCaseEvaluator.DL, 3, this.getEvalCall(), "true, false, or unknown", string);
    }
    return bl;
  }
}

registerClass(TestCaseEvaluator);
