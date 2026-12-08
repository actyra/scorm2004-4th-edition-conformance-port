// @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface
// Translated from port/decompiled/vineflower/LMSTest/org/adl/testsuite/rte/lms/testcase/LMSTestCaseInterface.java
// (CFR's text is the same apart from names), checked against javap -c of LMSTest.jar where the two could
// differ. The LMS test applet's view of the current test case: it walks the session's package list, builds
// the instructions the tester reads from LMSMessages' "Instructions" texts, judges each step through a
// TestCaseEvaluator, and logs to the LMS logger (or System.out with none).
//
// From the bytecode:
// - getInstructions catches NullPointerException around the three instruction parts and their StringBuffer
//   appends only (javap: from 8 to 40); getTestCaseName() before it and the "DDM" check and addMessage after
//   it are outside. The parts are appended as StringBuffer.append does (javaValueOf), though none can be
//   null: LMSMessages.getString answers "" or the key, never null, and LMSTestCase.getKey answers "" for a
//   key it lacks. So only a part that throws leaves the instructions "".
// - evaluateUIQuestions and evaluateResults are `field = field & call` (iand): the evaluator is called, and
//   logs, even when the field is already false.
// - askAboutSequencingStuff asks JOptionPane.showConfirmDialog(null, ..., "", YES_NO_OPTION) and counts only
//   YES (0) as ended: NO and a closed box (-1) both clear mSequenceSuccessful, which nothing sets again.
//
// Kept as the original has them, and recorded in the golden (oracle/golden/lms-test-case-interface.json):
// - getInstructions logs "DDMa" for a test case named "DDM", but only in the log line: the instructions and
//   the name are unchanged.
// - A '~' text split into fewer than two parts (one ending in '~', or "~" alone) throws
//   ArrayIndexOutOfBoundsException, which nothing catches outside getInstructions.
// - doCommit after a save (mWasSaved) neither sets the overall status nor logs the summary lines again.
// - addMessage's System.out text names "LMSTestManager.addMessage", not this class.
import { registerClass } from "../../../../../../java/classes.ts";
import { javaSplit } from "../../../../../../java/regex.ts";
import { at, caught, deref, javaValueOf } from "../../../../../../java/runtime.ts";
import { JavaJOptionPane } from "../../../../../../java/swing.ts";
import { System } from "../../../../../../java/system.ts";
import type { LmsLoggerInterface } from "../../../../logging/LmsLoggerInterface.ts";
import { LogFileGenerator } from "../../../../logging/LogFileGenerator.ts";
import { CTSEnvironmentVariable } from "../../../../testsuite/util/CTSEnvironmentVariable.ts";
import { LogMessage } from "../../../../util/LogMessage.ts";
import type { TestCaseInterface } from "../interfaces/TestCaseInterface.ts";
import { Command } from "../util/Command.ts";
import { LMSInfo } from "../util/LMSInfo.ts";
import { LMSMessages } from "../util/LMSMessages.ts";
import { LMSParser } from "../util/LMSParser.ts";
import { LMSSession } from "../util/LMSSession.ts";
import type { Results } from "../util/Results.ts";
import { LMSTestCase } from "./LMSTestCase.ts";
import { TestCaseEvaluator } from "./TestCaseEvaluator.ts";

export class LMSTestCaseInterface implements TestCaseInterface {
  static readonly $javaName: string = "org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface";

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface#INSTRUCTIONS:Ljava/lang/String;
  private static readonly INSTRUCTIONS: string = "Instructions";
  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface#DL:Ljava/lang/String;
  private static readonly DL: string = "Detailed";
  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface#SL:Ljava/lang/String;
  private static readonly SL: string = "Summary";
  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface#BL:Ljava/lang/String;
  private static readonly BL: string = "Both";
  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface#mListOfCommands:Lorg/adl/testsuite/rte/lms/util/Command;
  private mListOfCommands: Command | null = null;
  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface#mExpectedResults:Lorg/adl/testsuite/rte/lms/util/Results;
  private mExpectedResults: Results | null = null;
  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface#mPC:Lorg/adl/testsuite/rte/lms/util/LMSParser;
  private mPC: LMSParser | null = null;
  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface#mTC:Lorg/adl/testsuite/rte/lms/testcase/LMSTestCase;
  private mTC$$LMSTestCaseInterface: LMSTestCase | null = null;
  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface#mTCE:Lorg/adl/testsuite/rte/lms/testcase/TestCaseEvaluator;
  private mTCE: TestCaseEvaluator | null = null;
  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface#mLI:Lorg/adl/logging/LmsLoggerInterface;
  private mLI: LmsLoggerInterface | null = null;
  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface#mUIEvalSuccessful:Z
  private mUIEvalSuccessful: boolean = false;
  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface#mResultsEvalSuccessful:Z
  private mResultsEvalSuccessful: boolean = false;
  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface#mLaunchEvalSuccessful:Z
  private mLaunchEvalSuccessful: boolean = false;
  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface#mSequenceSuccessful:Z
  private mSequenceSuccessful: boolean = false;
  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface#mCurrentDLName:Ljava/lang/String;
  private mCurrentDLName: string | null = null;
  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface#mCurrentUIQuestions:Ljava/lang/String;
  private mCurrentUIQuestions: string | null = null;
  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface#mWasSaved:Z
  private mWasSaved: boolean = false;

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface#<init>(Lorg/adl/logging/LmsLoggerInterface;)V
  protected init$O(lmsLoggerInterface: LmsLoggerInterface | null): void {
    // super(): java.lang.Object
    this.mUIEvalSuccessful = true;
    this.mResultsEvalSuccessful = true;
    this.mLaunchEvalSuccessful = true;
    this.mSequenceSuccessful = true;
    this.mCurrentDLName = "";
    this.mCurrentUIQuestions = "";
    this.mWasSaved = false;
    this.mLI = lmsLoggerInterface;
    this.mTCE = TestCaseEvaluator.new$O(lmsLoggerInterface);
    this.nextLMSTestCase();
  }
  static new$O(lmsLoggerInterface: LmsLoggerInterface | null): LMSTestCaseInterface {
    const o = new LMSTestCaseInterface();
    o.init$O(lmsLoggerInterface);
    return o;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface#evaluateCorrectTCLaunch(Ljava/lang/String;)Z
  evaluateCorrectTCLaunch(string: string | null): boolean {
    return deref(this.mTCE).evaluateCorrectTCLaunch(deref(this.mTC$$LMSTestCaseInterface).getName(), string);
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface#evaluateCorrectActivityLaunch(Ljava/lang/String;)Z
  evaluateCorrectActivityLaunch(string: string | null): boolean {
    const bl = deref(this.mTCE).evaluateCorrectActivityLaunch(deref(this.mTC$$LMSTestCaseInterface).getActivityName(), string);
    this.mLaunchEvalSuccessful = this.mLaunchEvalSuccessful && bl;
    return this.mLaunchEvalSuccessful;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface#getUIQuestions()Ljava/lang/String;
  getUIQuestions(): string | null {
    this.mPC = LMSParser.new$();
    this.mCurrentUIQuestions = this.mPC.parseUIKeys(deref(this.mTC$$LMSTestCaseInterface).getUIQuestionsKey());
    return this.mCurrentUIQuestions;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface#getCommands()Lorg/adl/testsuite/rte/lms/util/Command;
  getCommands(): Command | null {
    const iterator = deref(this.mTC$$LMSTestCaseInterface).getCommandsKey();
    let command: Command | null = Command.new$();
    this.mPC = LMSParser.new$OO(iterator, command);
    this.mPC.parseCommands();
    this.mExpectedResults = this.mPC.getExpectedResults();
    command = this.mPC.getCommands();
    this.mListOfCommands = command;
    return command;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface#evaluateUIQuestions(Ljava/lang/String;)Z
  evaluateUIQuestions(string: string | null): boolean {
    // iand: the field is read first, the evaluator always called.
    const field = this.mUIEvalSuccessful;
    const r = deref(this.mTCE).evaluateUIQuestions(this.mCurrentUIQuestions, deref(this.mTC$$LMSTestCaseInterface).getUIAnswers(), string);
    this.mUIEvalSuccessful = field && r;
    return this.mUIEvalSuccessful;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface#evaluateResults(Lorg/adl/testsuite/rte/lms/util/Results;)Z
  evaluateResults(results: Results | null): boolean {
    // iand: the field is read first, the evaluator always called.
    const field = this.mResultsEvalSuccessful;
    const r = deref(this.mTCE).evaluateResults(this.mListOfCommands, this.mExpectedResults, results);
    this.mResultsEvalSuccessful = field && r;
    return this.mResultsEvalSuccessful;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface#getCurrentUserInstructions()Ljava/lang/String;
  getCurrentUserInstructions(): string | null {
    let string = deref(this.mTC$$LMSTestCaseInterface).getCurrentUserInstructions();
    if (deref(string).indexOf("~") !== -1) {
      const stringArray = javaSplit(string, "~");
      string = LMSMessages.getInstance$().getString$SSS(LMSTestCaseInterface.INSTRUCTIONS, at(stringArray, 0), at(stringArray, 1));
    } else {
      string = LMSMessages.getInstance$().getString$SS(LMSTestCaseInterface.INSTRUCTIONS, string);
    }

    this.reportActivityStatus();
    return string;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface#isDone()Z
  isDone(): boolean {
    return deref(this.mTC$$LMSTestCaseInterface).isDone();
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface#setIsDone()V
  setIsDone(): void {
    deref(this.mTC$$LMSTestCaseInterface).setIsDone();
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface#retry()Z
  retry(): boolean {
    deref(this.mTC$$LMSTestCaseInterface).resetState();
    this.resetSucessStatus();
    return true;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface#commit()Z
  commit(): boolean {
    const bl = this.doCommit(false);
    this.nextLMSTestCase();
    return bl;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface#commitFromSave()Z
  commitFromSave(): boolean {
    return this.doCommit(true);
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface#doCommit(Z)Z
  private doCommit(bl: boolean): boolean {
    if (!this.mWasSaved) {
      LMSSession.getInstance().setOverallStatus(this.mLaunchEvalSuccessful && this.mUIEvalSuccessful && this.mResultsEvalSuccessful);
      this.addMessage$SIS$$LMSTestCaseInterface(LMSTestCaseInterface.SL, 24, this.mCurrentDLName);
      this.addMessage$SIS$$LMSTestCaseInterface(LMSTestCaseInterface.SL, 9, "&lt;HR&gt;");
      this.addMessage$SIS$$LMSTestCaseInterface(LMSTestCaseInterface.DL, 8, "");
      this.resetSucessStatus();
    }

    if (bl) {
      this.addMessage$SIS$$LMSTestCaseInterface(LMSTestCaseInterface.SL, 22, "");
    }

    this.mWasSaved = bl;
    return true;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface#nextLMSTestCase()V
  private nextLMSTestCase(): void {
    const string = LMSSession.getInstance().getTestCase();
    if (deref(string) === "") {
      this.mTC$$LMSTestCaseInterface = LMSTestCase.new$();
    } else {
      this.mTC$$LMSTestCaseInterface = LMSInfo.getInstance().getTestCase(string);
      const logFileGenerator = LogFileGenerator.new$S(CTSEnvironmentVariable.getCTSEnvironmentVariable());
      this.mCurrentDLName = logFileGenerator.getLogName("LMS", this.getTestCaseName(), true);
      this.addMessage$SIS$$LMSTestCaseInterface(LMSTestCaseInterface.DL, 7, this.mCurrentDLName);
    }
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface#getInstructions()Ljava/lang/String;
  getInstructions(): string | null {
    let string = "";
    let string2 = this.getTestCaseName();

    try {
      string = javaValueOf(this.getInstructionsPurpose()) + javaValueOf(this.getInstructionsSeqInfo()) + javaValueOf(this.getInstructionsTestType());
    } catch ($e) {
      caught($e, "NullPointerException");
    }

    if (string !== "") {
      if (deref(string2) === "DDM") {
        string2 = "DDMa";
      }

      this.addMessage$SIS$$LMSTestCaseInterface(LMSTestCaseInterface.BL, 0, "Start ADL LMS Test Content Package " + string2);
    }

    return string;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface#getInstructionsTitle()Ljava/lang/String;
  getInstructionsTitle(): string | null {
    const string = deref(this.mTC$$LMSTestCaseInterface).getName();
    const string2 = this.getPackageUserName(string);
    return LMSMessages.getInstance$().getString$SSSS(LMSTestCaseInterface.INSTRUCTIONS, "title", string, string2);
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface#getInstructionsUIR()Ljava/lang/String;
  getInstructionsUIR(): string | null {
    let string = deref(this.mTC$$LMSTestCaseInterface).getInstructionsUIR();
    if (deref(string) !== "") {
      string = LMSMessages.getInstance$().getString$SS(LMSTestCaseInterface.INSTRUCTIONS, deref(this.mTC$$LMSTestCaseInterface).getInstructionsUIR());
    }

    return string;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface#getInstructionsLogin()Ljava/lang/String;
  getInstructionsLogin(): string | null {
    const string = deref(this.mTC$$LMSTestCaseInterface).getName();
    const string2 = this.getPackageUserName(string);
    return LMSMessages.getInstance$().getString$SSS(LMSTestCaseInterface.INSTRUCTIONS, "login", string2);
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface#getInstructionsStart()Ljava/lang/String;
  getInstructionsStart(): string | null {
    let string = deref(this.mTC$$LMSTestCaseInterface).getName();
    const string2 = this.getPackageUserName(string);
    let string3 = deref(this.mTC$$LMSTestCaseInterface).getInstructionsStart();
    if (deref(string3) !== "DDMa" && string3 !== ".") {
      let string4: string | null = "";
      string4 = LMSMessages.getInstance$().getString$SSS(LMSTestCaseInterface.INSTRUCTIONS, "startTOC", string3);
      string3 = " " + javaValueOf(string4);
    }

    if (string3 === "DDMa") {
      string = "<b>" + string3 + "</b>";
      string3 = ".";
    }

    return LMSMessages.getInstance$().getString$SSSSS(LMSTestCaseInterface.INSTRUCTIONS, "start", string2, string, string3);
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface#setResultsEvalSuccessfulToFalse()V
  setResultsEvalSuccessfulToFalse(): void {
    this.mResultsEvalSuccessful = false;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface#getInstructionsPurpose()Ljava/lang/String;
  private getInstructionsPurpose(): string | null {
    let string = deref(this.mTC$$LMSTestCaseInterface).getInstructionsPurpose();
    if (deref(string).indexOf("~") !== -1) {
      const stringArray = javaSplit(string, "~");
      const string2 = LMSMessages.getInstance$().getString$SS(LMSTestCaseInterface.INSTRUCTIONS, at(stringArray, 1));
      string = LMSMessages.getInstance$().getString$SSS(
        LMSTestCaseInterface.INSTRUCTIONS,
        "purpose",
        LMSMessages.getInstance$().getString$SSS(LMSTestCaseInterface.INSTRUCTIONS, at(stringArray, 0), string2),
      );
    } else {
      string = LMSMessages.getInstance$().getString$SSS(LMSTestCaseInterface.INSTRUCTIONS, "purpose", LMSMessages.getInstance$().getString$SS(LMSTestCaseInterface.INSTRUCTIONS, string));
    }

    return string;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface#getInstructionsRTDInit()Ljava/lang/String;
  private getInstructionsRTDInit(): string | null {
    return LMSMessages.getInstance$().getString$SS(LMSTestCaseInterface.INSTRUCTIONS, deref(this.mTC$$LMSTestCaseInterface).getInstructionsRTDInit());
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface#getInstructionsSeqInfo()Ljava/lang/String;
  private getInstructionsSeqInfo(): string | null {
    let string = deref(this.mTC$$LMSTestCaseInterface).getInstructionsSeqInfo();
    if (deref(string) !== "") {
      string = LMSMessages.getInstance$().getString$SSSSZ(
        LMSTestCaseInterface.INSTRUCTIONS,
        "sequencingBehavior",
        this.getInstructionsRTDInit(),
        deref(this.mTC$$LMSTestCaseInterface).getInstructionsSeqInfo(),
        true,
      );
    }

    return string;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface#getInstructionsTestType()Ljava/lang/String;
  private getInstructionsTestType(): string | null {
    let string = deref(this.mTC$$LMSTestCaseInterface).getInstructionsTestType();
    if (deref(string).indexOf("~") !== -1) {
      const stringArray = javaSplit(string, "~");
      string =
        javaValueOf(LMSMessages.getInstance$().getString$SS(LMSTestCaseInterface.INSTRUCTIONS, at(stringArray, 0))) +
        javaValueOf(LMSMessages.getInstance$().getString$SS(LMSTestCaseInterface.INSTRUCTIONS, at(stringArray, 1)));
    } else {
      string = LMSMessages.getInstance$().getString$SS(LMSTestCaseInterface.INSTRUCTIONS, string);
    }

    return string;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface#getInstructionsEnd()Ljava/lang/String;
  getInstructionsEnd(): string | null {
    const string = deref(this.mTC$$LMSTestCaseInterface).getName();
    let string2 = deref(this.mTC$$LMSTestCaseInterface).getInstructionsEnd();
    if (deref(string2).indexOf("~") !== -1) {
      const stringArray = javaSplit(string2, "~");
      const string3 = LMSMessages.getInstance$().getString$SS(LMSTestCaseInterface.INSTRUCTIONS, at(stringArray, 1));
      string2 = LMSMessages.getInstance$().getString$SSSS(LMSTestCaseInterface.INSTRUCTIONS, at(stringArray, 0), string3, string);
    } else {
      string2 = LMSMessages.getInstance$().getString$SSS(LMSTestCaseInterface.INSTRUCTIONS, string2, string);
    }

    return string2;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface#reportActivityStatus()V
  reportActivityStatus(): void {
    if (deref(this.mTCE).reportActivityStatus()) {
      this.addMessage$SIS$$LMSTestCaseInterface(LMSTestCaseInterface.SL, 2, "This Activity passed all tests");
    } else {
      this.addMessage$SIS$$LMSTestCaseInterface(LMSTestCaseInterface.SL, 3, "This Activity did not pass all tests");
    }
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface#getPackageUserName(Ljava/lang/String;)Ljava/lang/String;
  private getPackageUserName(string: string | null): string | null {
    let string2: string | null;
    if (deref(string) === "API") {
      string2 = LMSSession.getInstance().getL1Name();
    } else {
      string2 = LMSSession.getInstance().getL2Name();
    }

    return string2;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface#getTestCaseName()Ljava/lang/String;
  getTestCaseName(): string | null {
    return deref(this.mTC$$LMSTestCaseInterface).getName();
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface#resetSucessStatus()V
  private resetSucessStatus(): void {
    this.mLaunchEvalSuccessful = true;
    this.mUIEvalSuccessful = true;
    this.mResultsEvalSuccessful = true;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface#overallTestCaseSuccessful()Z
  overallTestCaseSuccessful(): boolean {
    return this.mLaunchEvalSuccessful && this.mUIEvalSuccessful && this.mResultsEvalSuccessful && this.mSequenceSuccessful;
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface#addMessage(Ljava/lang/String;ILjava/lang/String;)V
  private addMessage$SIS$$LMSTestCaseInterface(string: string, n: number, string2: string | null): void {
    if (this.mLI !== null) {
      this.mLI.addMessage$SO(string, LogMessage.new$IS(n, string2));
    } else {
      System.out.println("LMSTestManager.addMessage\nlog: " + string + "\n" + "message type: " + n + "\n" + "message text: " + string2);
    }
  }

  // @port java:org.adl.testsuite.rte.lms.testcase.LMSTestCaseInterface#askAboutSequencingStuff()V
  askAboutSequencingStuff(): void {
    const n = JavaJOptionPane.showConfirmDialog(null, "Has the Sequencing Session ended?", "", 0);
    if (n === 0) {
      this.addMessage$SIS$$LMSTestCaseInterface(LMSTestCaseInterface.BL, 2, "The tester indicated  that the Sequencing Session has ended");
    } else {
      this.addMessage$SIS$$LMSTestCaseInterface(LMSTestCaseInterface.BL, 3, "The tester indicated  that the Sequencing Session has not ended");
      this.mSequenceSuccessful = false;
    }

    LMSSession.getInstance().setOverallStatus(this.mSequenceSuccessful);
  }
}

registerClass(LMSTestCaseInterface);
