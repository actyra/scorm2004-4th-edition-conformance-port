// @port java:org.adl.testsuite.rte.sco.SCORTETester
// Translated from port/decompiled/vineflower/SCOTest/org/adl/testsuite/rte/sco/SCORTETester.java, read beside
// javap -c -p of the class in SCOTest.jar on 2026-12-07; the locals keep Vineflower's names. CFR agrees on every
// statement; its endTest is the same try/catch/finally with the finally block copied onto each exit ("Removed
// try catching itself"), and the bytecode has one NullPointerException handler and the finally's catch-all
// (javap). The field initializers run first in the constructor, in declaration order, then the logger (javap
// 4-30). The twelve (String) casts in setSCOValue are checked casts (validateSCO is public and keeps the Vector
// it is given): javaCheckCast keeps their ClassCastException.
//
// The SCO test's API adapter: the page's API object (API_13.js, through SCORTEDriver) forwards the SCO's
// Initialize, Terminate, GetValue, SetValue, Commit, GetLastError, GetErrorString and GetDiagnostic here, each
// with a flag saying whether the SCO passed the right number of arguments. Each call logs what it saw to the
// detailed log, marks the SCOSession and answers the SCO as an LMS would (the error code through
// APIErrorManager, values through a SCODataManager with the cmi and adl.nav models). validateSCO sets the data
// model up from the 12 values the page gives, asks the page of the "APIImplementation" applet to launch the
// SCO, and starts the "Timer" thread, which waits for Initialize and ends the test at the time-out.
//
// The Timer thread (translation-conventions.md section 5, src/java/threads.ts): run() is translated as written
// up to Thread.sleep, where the task ends (sleepCurrentJavaThread) and the host's wake continues the loop at its
// test, where Java's sleep returns (loop). The locals run() keeps across the sleep are the start time and the
// time-out period, read once when run() starts; the loop's flags are false whenever it sleeps. No ADL class
// interrupts a thread, so the InterruptedException handler is dead.
//
// Kept as the original has them, and recorded in the golden (oracle/golden/scorte-tester.json):
// - Each API method tests String.valueOf(arg).equals("null"), so the four-letter text "null" is taken for a
//   missing argument, as a null is.
// - GetValue and SetValue cut the first four characters of the element to tell cmi. and adl. from other
//   names when the data model answers 401: a shorter element throws StringIndexOutOfBoundsException.
// - SetValue tests value.equals("logout") before anything else when the argument count is right, so a null
//   value with the right count throws NullPointerException.
// - Initialize after Terminate answers "false" with 104; Terminate, Commit, GetValue and SetValue after
//   Terminate answer with 113, 143, 123 and 133; Initialize twice answers "true" with 103.
// - endTest swallows a NullPointerException (no page, no session, no resource type) but its finally block
//   still queues the end of the detailed log.
// - The Timer reads the time-out period and the start time once, when it starts: a later setTimeOutPeriod or
//   a write of the public field does not change its wait. Its elapsed seconds are narrowed to an int.
import { SCOComplianceReporter } from "./SCOComplianceReporter.ts";
import { SCOSession } from "./SCOSession.ts";
import { APIErrorManager } from "../../../api/ecmascript/APIErrorManager.ts";
import { DMInterface } from "../../../datamodels/DMInterface.ts";
import { DMProcessingInfo } from "../../../datamodels/DMProcessingInfo.ts";
import { SCODataManager } from "../../../datamodels/SCODataManager.ts";
import { DetailedLogMessageCollection } from "../../../logging/DetailedLogMessageCollection.ts";
import { DetailedLogWriter } from "../../../logging/DetailedLogWriter.ts";
import { LogFileGenerator } from "../../../logging/LogFileGenerator.ts";
import { SummaryLogMessageCollection } from "../../../logging/SummaryLogMessageCollection.ts";
import { SummaryLogWriter } from "../../../logging/SummaryLogWriter.ts";
import { UIMessageProcessor } from "../../../logging/UIMessageProcessor.ts";
import { AppletList } from "../../util/AppletList.ts";
import { TestSubjectData } from "../../util/TestSubjectData.ts";
import { LogMessage } from "../../../util/LogMessage.ts";
import { MessageCollection } from "../../../util/MessageCollection.ts";
import { Messages } from "../../../util/Messages.ts";
import { registerClass } from "../../../../../java/classes.ts";
import { JavaCalendar } from "../../../../../java/calendar.ts";
import { javaToUpperCase } from "../../../../../java/casing.ts";
import { JavaFile } from "../../../../../java/io.ts";
import { JSObject } from "../../../../../java/JSObject.ts";
import { Logger, sourceOf } from "../../../../../java/logging.ts";
import { javaSplit } from "../../../../../java/regex.ts";
import { JavaVector, aset, at as elementAt, caught, deref, javaCheckCast, javaLongDiv, javaLongToInt, javaReplaceChar, javaSubstring, javaValueOf, parseJavaInt, toJavaLong } from "../../../../../java/runtime.ts";
import { System } from "../../../../../java/system.ts";
import { JavaRunnableThread, sleepCurrentJavaThread } from "../../../../../java/threads.ts";
import type { JavaRunnable } from "../../../../../java/threads.ts";

const isString = (v: unknown): v is string => typeof v === "string";
const at = sourceOf("org.adl.testsuite.rte.sco.SCORTETester");

export class SCORTETester implements JavaRunnable {
  static readonly $javaName: string = "org.adl.testsuite.rte.sco.SCORTETester";

  // @port java:org.adl.testsuite.rte.sco.SCORTETester#mTimeOutPeriod:I
  mTimeOutPeriod: number = 0;
  // @port java:org.adl.testsuite.rte.sco.SCORTETester#mStartTime:I
  mStartTime: number = 0;
  // @port java:org.adl.testsuite.rte.sco.SCORTETester#mLMSInitializedFlag:Z
  mLMSInitializedFlag: boolean = false;
  // @port java:org.adl.testsuite.rte.sco.SCORTETester#mJsroot:Lnetscape/javascript/JSObject;
  private mJsroot: JSObject | null = null;
  // @port java:org.adl.testsuite.rte.sco.SCORTETester#mLogger:Ljava/util/logging/Logger;
  private mLogger: Logger | null = null;
  // @port java:org.adl.testsuite.rte.sco.SCORTETester#mSCOSession:Lorg/adl/testsuite/rte/sco/SCOSession;
  private mSCOSession: SCOSession | null = null;
  // @port java:org.adl.testsuite.rte.sco.SCORTETester#mLaunchLine:Ljava/lang/String;
  private mLaunchLine: string | null = null;
  // @port java:org.adl.testsuite.rte.sco.SCORTETester#mLMSErrorManager:Lorg/adl/api/ecmascript/APIErrorManager;
  private mLMSErrorManager: APIErrorManager | null = null;
  // @port java:org.adl.testsuite.rte.sco.SCORTETester#mInitData:Ljava/util/Vector;
  private mInitData: JavaVector<unknown> | null = null;
  // @port java:org.adl.testsuite.rte.sco.SCORTETester#mUimp:Lorg/adl/logging/UIMessageProcessor;
  private mUimp: UIMessageProcessor | null = null;
  // @port java:org.adl.testsuite.rte.sco.SCORTETester#mSCOData:Lorg/adl/datamodels/SCODataManager;
  private mSCOData: SCODataManager | null = null;
  // @port java:org.adl.testsuite.rte.sco.SCORTETester#mLfg:Lorg/adl/logging/LogFileGenerator;
  private mLfg: LogFileGenerator | null = null;
  // @port java:org.adl.testsuite.rte.sco.SCORTETester#mDetailedLogFileURL:Ljava/lang/String;
  private mDetailedLogFileURL: string | null = null;
  // @port java:org.adl.testsuite.rte.sco.SCORTETester#mIsScoInContentPackage:Z
  private mIsScoInContentPackage: boolean = false;
  // @port java:org.adl.testsuite.rte.sco.SCORTETester#mTestFileName:Ljava/lang/String;
  private mTestFileName: string | null = null;
  // @port java:org.adl.testsuite.rte.sco.SCORTETester#mResourceType:Ljava/lang/String;
  private mResourceType: string | null = null;
  // @port java:org.adl.testsuite.rte.sco.SCORTETester#mTestComplete:Z
  private mTestComplete: boolean = false;
  // @port java:org.adl.testsuite.rte.sco.SCORTETester#mTestCompliant:Z
  private mTestCompliant: boolean = false;

  // @port java:org.adl.testsuite.rte.sco.SCORTETester#<init>(Ljava/lang/String;)V
  protected init$S(var1: string | null): void {
    // super(): java.lang.Object; then the field initializers, in declaration order (javap 4-21).
    this.mLMSErrorManager = null;
    this.mIsScoInContentPackage = false;
    this.mTestComplete = false;
    this.mTestCompliant = true;
    this.mLogger = Logger.getLogger("org.adl.util.debug.testsuite");
    this.mLogger.entering("SCORTETester.java", "\tIn Constructor");
    this.mUimp = UIMessageProcessor.new$();
    this.mLfg = LogFileGenerator.new$S(var1);
    SummaryLogWriter.new$O(this.mLfg);
  }
  static new$S(var1: string | null): SCORTETester {
    const o = new SCORTETester();
    o.init$S(var1);
    return o;
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTETester#initializeSCOTester(Lnetscape/javascript/JSObject;Ljava/lang/String;Z)V
  initializeSCOTester(var1: JSObject | null, var2: string | null, var3: boolean): void {
    this.mJsroot = var1;
    this.mIsScoInContentPackage = var3;
    this.mTestComplete = false;
    if (deref(var2).indexOf("/") !== -1) {
      var2 = javaReplaceChar(deref(var2), "/", JavaFile.separatorChar);
    }

    const name = deref(var2);
    this.mTestFileName = javaSubstring(name, name.lastIndexOf(JavaFile.separator) + 1, name.indexOf(".", name.lastIndexOf(JavaFile.separator)));
    this.mDetailedLogFileURL = deref(this.mLfg).getLogName("SCO", this.mTestFileName, true);
    DetailedLogWriter.new$S(this.mDetailedLogFileURL);
    deref(TestSubjectData.getInstance()).sendToDetailedLog("SCO");
    if (!SummaryLogWriter.isLogFileCreated()) {
      deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(7, this.mTestFileName));
      deref(TestSubjectData.getInstance()).sendToSummaryLog("SCO");
    }

    this.mSCOSession = SCOSession.new$();
    this.setLMSInitFlag(false);
    this.mLMSErrorManager = APIErrorManager.new$I(2);
    this.mLaunchLine = "";
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTETester#writeLogEntry(IILjava/lang/String;)V
  writeLogEntry(var1: number, var2: number, var3: string | null): void {
    deref(this.mUimp).writeLogEntry(var1, var2, var3);
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTETester#validateSCO(Ljava/lang/String;Ljava/lang/String;Ljava/util/Vector;)V
  validateSCO(var1: string | null, var2: string | null, var3: JavaVector<unknown> | null): void {
    deref(this.mLogger).entering("SCORTETester", "validateSCO()");
    if (javaToUpperCase(this.mResourceType) === "ASSET") {
      deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(0, Messages.getString$S("SCORTETester.287")));
    } else {
      deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(0, Messages.getString$S("SCORTETester.7")));
    }

    deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(0, Messages.getString$S("SCORTETester.8")));
    this.mLaunchLine = var1;
    deref(this.mLogger).info("mLaunchLine = " + this.mLaunchLine, at("validateSCO"));

    try {
      this.mSCOData = SCODataManager.new$();
      this.mSCOData.addDM(1);
      this.mSCOData.addDM(2);
      this.setLMSInitFlag(false);
      const var4 = parseJavaInt(var2); // new Integer(String), then intValue()
      this.setTimeOutPeriod(var4);
    } catch ($e) {
      caught($e, "NumberFormatException");
      deref(this.mLogger).severe("Value used for time out period: " + var2 + " is not a valid integer representing seconds", at("validateSCO"));
      deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(4, Messages.getString$S("SCORTETester.16") + var2));
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(4, Messages.getString$S("SCORTETester.16") + var2));
      deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(4, Messages.getString$S("SCORTETester.17")));
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(4, Messages.getString$S("SCORTETester.17")));
      this.abortTest();
      return;
    }

    this.setupSCOVector(var3);
    this.launchSCO();
    deref(this.mLogger).exiting("SCORTETester", "validateSCO()");
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTETester#setupSCOVector(Ljava/util/Vector;)V
  private setupSCOVector(var1: JavaVector<unknown> | null): void {
    deref(this.mLogger).finest("### Data Model Initialization Values ###", at("setupSCOVector"));

    try {
      this.mInitData = JavaVector.new$();
      this.mInitData.add(deref(var1).get(0));
      this.mInitData.add(deref(var1).get(1));
      this.mInitData.add(deref(var1).get(2));
      this.mInitData.add(deref(var1).get(3));
      this.mInitData.add(deref(var1).get(4));
      this.mInitData.add(deref(var1).get(5));
      this.mInitData.add(deref(var1).get(6));
      this.mInitData.add(deref(var1).get(7));
      this.mInitData.add(deref(var1).get(8));
      this.mInitData.add(deref(var1).get(9));
      this.mInitData.add(deref(var1).get(10));
      this.mInitData.add(deref(var1).get(11));
    } catch ($e) {
      const var3 = caught($e, "ArrayIndexOutOfBoundsException");
      deref(this.mLogger).severe("ArrayIndexOutOfBoundsException caught " + var3, at("setupSCOVector"));
    }
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTETester#launchSCO()V
  private launchSCO(): void {
    deref(this.mLogger).entering("SCORTETester", "launchSCO()");
    let var1 = "";
    deref(this.mLogger).info("Launching current SCO \"" + this.mLaunchLine + "\"", at("launchSCO"));
    deref(this.mSCOSession).clearSession();
    var1 = String(deref(this.mSCOSession).getErrors());
    deref(this.mLogger).finer("SCO (" + this.mLaunchLine + ") has " + var1 + " errors", at("launchSCO"));
    const var2: (string | null)[] = [this.mLaunchLine, var1];
    const var3 = JSObject.getWindow(AppletList.getApplet("APIImplementation"));
    deref(var3).call("launchSCO", var2);
    const var4 = JavaCalendar.getInstance();
    this.setStartTime(var4.get(13));
    const var5 = JavaRunnableThread.new$RunnableS(this, "Timer");
    var5.start();
    deref(this.mLogger).exiting("SCORTETester", "launchSCO()");
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTETester#abortTest()V
  abortTest(): void {
    const var1: string[] = ["1"];
    deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(4, Messages.getString$S("SCORTETester.35")));
    DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(4, Messages.getString$S("SCORTETester.35")));
    deref(this.mJsroot).call("terminateTest", var1);
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTETester#endTest(ZZ)V
  endTest(var1: boolean, var2: boolean): void {
    const var3 = SCOComplianceReporter.new$O(this.mSCOSession);

    try {
      this.mTestComplete = true;
      if ((javaToUpperCase(this.mResourceType) !== "ASSET" || deref(this.mSCOSession).isLMSInitialized()) && !deref(this.mSCOSession).isLMSFinished() && var2) {
        DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(3, Messages.getString$S("SCORTETester.37")));
        deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(3, Messages.getString$S("SCORTETester.37")));
        deref(this.mSCOSession).setError();
      }

      if (var1) {
        var3.reportCompliance$S(this.mDetailedLogFileURL);
      } else {
        if (javaToUpperCase(this.mResourceType) === "ASSET" && !deref(this.mSCOSession).isLMSInitialized()) {
          deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(2, Messages.getString$S("SCORTETester.288")));
          DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(2, Messages.getString$S("SCORTETester.288")));
        } else {
          var3.reportCompliance$Z(var1);
        }

        deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(17, this.mDetailedLogFileURL));
        deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(9, Messages.getString$S("SCORTETester.36")));
      }

      const var4: string[] = [""];
      var4[0] = var4[0] + deref(this.mSCOSession).getErrors();
      deref(this.mJsroot).call("terminateTest", var4);
    } catch ($e) {
      caught($e, "NullPointerException");
    } finally {
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(8, ""));
      if (this.mIsScoInContentPackage) {
        DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$ISS(17, this.mDetailedLogFileURL, this.mTestFileName));
        if (var3.didAnyScoFail()) {
          this.mTestCompliant = false;
        }
      }
    }
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTETester#setTimeOutPeriod(I)V
  private setTimeOutPeriod(var1: number): void {
    this.mTimeOutPeriod = var1;
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTETester#setStartTime(I)V
  private setStartTime(var1: number): void {
    this.mStartTime = var1;
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTETester#setLMSInitFlag(Z)V
  private setLMSInitFlag(var1: boolean): void {
    // synchronized: the port runs on one thread.
    this.mLMSInitializedFlag = var1;
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTETester#getStartTime()I
  private getStartTime(): number {
    return this.mStartTime;
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTETester#getTimeOutPeriod()I
  private getTimeOutPeriod(): number {
    return this.mTimeOutPeriod;
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTETester#setResourceType(Ljava/lang/String;)V
  setResourceType(var1: string | null): void {
    this.mResourceType = var1;
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTETester#getLMSInitFlag()Z
  private getLMSInitFlag(): boolean {
    // synchronized: the port runs on one thread.
    return this.mLMSInitializedFlag;
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTETester#shallProceed(Ljava/lang/String;)Z
  private shallProceed(var1: string): boolean {
    let var2 = false;
    if (this.checkInitialization()) {
      var2 = true;
    } else if (var1 === "Terminate") {
      deref(this.mLMSErrorManager).setCurrentErrorCode(112);
    } else if (var1 === "GetValue") {
      deref(this.mLMSErrorManager).setCurrentErrorCode(122);
    } else if (var1 === "SetValue") {
      deref(this.mLMSErrorManager).setCurrentErrorCode(132);
    } else if (var1 === "Commit") {
      deref(this.mLMSErrorManager).setCurrentErrorCode(142);
    } else {
      var2 = true;
      deref(this.mLMSErrorManager).setCurrentErrorCode(0);
    }

    return var2;
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTETester#checkInitialization()Z
  private checkInitialization(): boolean {
    const var1 = this.getLMSInitFlag();
    if (!var1) {
      deref(this.mLMSErrorManager).setCurrentErrorCode(102);
    }

    return var1;
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTETester#writeSetValueErrorToLogs(Ljava/lang/String;)V
  private writeSetValueErrorToLogs(var1: string | null): void {
    DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(3, Messages.getString$S("SCORTETester.48")));
    DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(3, Messages.getString$SS("SCORTETester.51", "false")));
    deref(this.mSCOSession).setError();
    this.writeCurrentErrorAndDiagnosticInfo();
    deref(this.mSCOSession).setSetValueStatus(false);
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTETester#writeCurrentErrorAndDiagnosticInfo()V
  private writeCurrentErrorAndDiagnosticInfo(): void {
    const var1 = deref(this.mLMSErrorManager).getCurrentErrorCode();
    const var2 = deref(this.mLMSErrorManager).getErrorDescription$S(var1);
    DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(3, var2));
    const var3 = deref(this.mLMSErrorManager).getErrorDiagnostic$();
    if (deref(var2).indexOf(deref(var3)) === -1) {
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(3, var3));
    }
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTETester#writeGetValueErrorToLogs(Ljava/lang/String;)V
  private writeGetValueErrorToLogs(var1: string): void {
    DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(3, Messages.getString$S("SCORTETester.55")));
    DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(3, Messages.getString$SS("SCORTETester.56", var1)));
    deref(this.mSCOSession).setError();
    this.writeCurrentErrorAndDiagnosticInfo();
    deref(this.mSCOSession).setGetValueStatus(false);
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTETester#run()V
  run(): void {
    const var1 = System.currentTimeMillis();
    const var4 = this.getTimeOutPeriod();
    this.mTestComplete = false;
    this.loop(var1, var4);
  }

  /**
   * run()'s loop, from its test on: run() enters it once, and the host's wake after each Thread.sleep enters
   * it again, as Java's sleep returns to the test. var1 (the start time) and var4 (the time-out period) are
   * the locals run() read before the loop; var3, var5 and var6 are false whenever the thread sleeps.
   */
  private loop(var1: bigint, var4: number): void {
    let var3 = false;
    let var5 = false;
    let var6 = false;

    while (!this.mTestComplete && !var6) {
      var3 = this.getLMSInitFlag();
      if (!var3) {
        if (javaLongToInt(javaLongDiv(toJavaLong(System.currentTimeMillis() - var1), 1000n)) <= var4) {
          try {
            // Thread.sleep(1000L): the task ends; the host's wake enters the loop again at its test.
            sleepCurrentJavaThread(1000n, () => this.loop(var1, var4));
            return;
          // Dead in the original: no ADL class calls Thread.interrupt() (src/java/threads.ts sleepCurrentJavaThread).
          /* node:coverage ignore next */
          } catch ($e) { const var8 = caught($e, "InterruptedException"); deref(this.mLogger).severe("Thread was interrupted by the exception: " + var8, at("run")); }
        } else {
          if (javaToUpperCase(this.mResourceType) === "ASSET" && this.mIsScoInContentPackage) {
            const var7: string[] = ["true"];
            deref(this.mJsroot).call("endTest", var7);
          } else {
            var5 = true;
          }

          var6 = true;
        }
      } else {
        var6 = true;
      }
    }

    if (var5) {
      deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(3, Messages.getString$S("SCORTETester.60")));
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(3, Messages.getString$S("SCORTETester.60")));
      deref(this.mLogger).info("Aborting test due to thread timeout...", at("run"));
      deref(this.mSCOSession).setError();
      const var10: string[] = ["false"];
      deref(this.mJsroot).call("endTest", var10);
    }
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTETester#Initialize(Ljava/lang/String;Z)Ljava/lang/String;
  Initialize(var1: string | null, var2: boolean): string {
    const lg = deref(this.mLogger);
    lg.finer("******************************************", at("Initialize"));
    lg.entering("SCORTETester", "Initialize()");
    lg.finer("******************************************\n", at("Initialize"));
    if (javaToUpperCase(this.mResourceType) === "ASSET") {
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(1, Messages.getString$S("SCORTETester.286")));
      deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(1, Messages.getString$S("SCORTETester.286")));
      deref(this.mSCOSession).setError();
    }

    this.setSCOValue(this.mSCOData);
    deref(this.mLMSErrorManager).clearCurrentErrorCode();
    DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(0, Messages.getString$S("SCORTETester.69")));
    lg.info("INFO: SCO is searching for the API Adapter", at("Initialize"));
    DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(2, Messages.getString$S("SCORTETester.71")));
    lg.info("PASSED: SCO was able to find the API Adapter<br>", at("Initialize"));
    deref(this.mSCOSession).setFindAPI();
    const var3 = javaValueOf(var1);
    if (var3 === "null") {
      var1 = "";
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(0, Messages.getString$S("SCORTETester.74")));
    } else {
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(0, Messages.getString$SS("SCORTETester.73", var1)));
    }

    lg.info("INFO: Initialize() has been invoked", at("Initialize"));
    let var4 = "false";
    lg.finest("inParameter: [" + var1 + "]", at("Initialize"));
    if (var2) {
      if (!deref(this.mSCOSession).isLMSInitialized()) {
        this.setLMSInitFlag(true);
        deref(this.mSCOSession).lmsInitializedCalled();
        DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(2, Messages.getString$S("SCORTETester.79")));
        lg.info("PASSED: Initialize() finished successfully<br>", at("Initialize"));
        var4 = "true";
        lg.finer("******************************************", at("Initialize"));
        lg.finer("Initialize() successfull", at("Initialize"));
        lg.finer("******************************************\n", at("Initialize"));
      } else if (deref(this.mSCOSession).isLMSFinished()) {
        lg.finest("Initialize called after Terminate", at("Initialize"));
        deref(this.mLMSErrorManager).setCurrentErrorCode(104);
        DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(3, Messages.getString$S("SCORTETester.86")));
        deref(this.mSCOSession).setError();
        this.writeCurrentErrorAndDiagnosticInfo();
        deref(this.mSCOSession).setInitializeStatus();
      } else {
        DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(2, Messages.getString$S("SCORTETester.88")));
        lg.info("PASSED: Initialize() called more than once", at("Initialize"));
        deref(this.mLMSErrorManager).setCurrentErrorCode(103);
        const var5 = deref(this.mLMSErrorManager).getCurrentErrorCode();
        DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(2, deref(this.mLMSErrorManager).getErrorDescription$S(var5)));
        var4 = "true";
        lg.finer("******************************************", at("Initialize"));
        lg.finer("Initialize() successfull", at("Initialize"));
        lg.finer("******************************************\n", at("Initialize"));
      }
    } else {
      deref(this.mLMSErrorManager).setCurrentErrorCode(201);
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(3, Messages.getString$S("SCORTETester.95")));
      lg.info("FAILED: LMS was NOT initialized", at("Initialize"));
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(3, Messages.getString$S("SCORTETester.97")));
      lg.info("FAILED: Invalid argument passed to Initialize()", at("Initialize"));
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(3, Messages.getString$SS("SCORTETester.99", var1)));
      lg.info("FAILED: Argument received: " + var1, at("Initialize"));
      deref(this.mSCOSession).setError();
      this.writeCurrentErrorAndDiagnosticInfo();
      deref(this.mSCOSession).setInitializeStatus();
    }

    return var4;
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTETester#Terminate(Ljava/lang/String;Z)Ljava/lang/String;
  Terminate(var1: string | null, var2: boolean): string {
    const lg = deref(this.mLogger);
    lg.finer("******************************************", at("Terminate"));
    lg.entering("SCORTETester", "Terminate()");
    lg.finer("******************************************\r\n", at("Terminate"));
    deref(this.mLMSErrorManager).clearCurrentErrorCode();
    const var3 = javaValueOf(var1);
    if (var3 === "null") {
      var1 = "";
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(0, Messages.getString$S("SCORTETester.106")));
    } else {
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(0, Messages.getString$SS("SCORTETester.107", var1)));
    }

    let var4 = "false";
    let var5 = "";
    lg.finest("In parameter: [" + var1 + "]", at("Terminate"));
    if (var2) {
      if (this.shallProceed("Terminate")) {
        if (deref(this.mSCOSession).isLMSFinished()) {
          lg.finest("Terminate called after Terminate", at("Terminate"));
          deref(this.mLMSErrorManager).setCurrentErrorCode(113);
          DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(1, Messages.getString$S("SCORTETester.113")));
          var5 = deref(this.mLMSErrorManager).getCurrentErrorCode();
          DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(1, deref(this.mLMSErrorManager).getErrorDescription$S(var5)));
        } else {
          deref(this.mSCOSession).lmsFinishCalled();
          DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(2, Messages.getString$S("SCORTETester.115")));
          lg.info("PASSED: Terminate() finished successfully<br>", at("Terminate"));
          DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(0, Messages.getString$S("SCORTETester.117")));
          lg.info("INFO: SCO is no longer initialized<br>", at("Terminate"));
        }

        var4 = "true";
        const var6: string[] = [""];
        var6[0] = var6[0] + deref(this.mSCOSession).getErrors();
        lg.finest("Errors from SCO: " + var6[0], at("Terminate"));
      } else {
        lg.finer("LMS Not initialized - Calling API request out of order", at("Terminate"));
        DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(3, Messages.getString$S("SCORTETester.95")));
        lg.info("TERMINATE: LMS not initialized", at("Terminate"));
        DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(3, Messages.getString$S("SCORTETester.126")));
        lg.info("TERMINATE: Invalid Terminate() call", at("Terminate"));
        DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(3, Messages.getString$S("SCORTETester.128")));
        lg.info("TERMINATE: SCO invoked API calls out of order", at("Terminate"));
        deref(this.mSCOSession).setError();
        this.writeCurrentErrorAndDiagnosticInfo();
        deref(this.mSCOSession).setFinishStatus();
      }
    } else {
      deref(this.mLMSErrorManager).setCurrentErrorCode(201);
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(3, Messages.getString$S("SCORTETester.130")));
      lg.info("FAILED: Terminate() was NOT successful", at("Terminate"));
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(3, Messages.getString$S("SCORTETester.132")));
      lg.info("FAILED: Invalid argument passed to Terminate()", at("Terminate"));
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(3, Messages.getString$SS("SCORTETester.99", var1)));
      lg.info("FAILED: Argument received: " + var1, at("Terminate"));
      lg.info("INFO: LMS still initialized", at("Terminate"));
      deref(this.mSCOSession).setError();
      this.writeCurrentErrorAndDiagnosticInfo();
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(0, Messages.getString$S("SCORTETester.136")));
      deref(this.mSCOSession).setFinishStatus();
    }

    lg.finer("******************************************", at("Terminate"));
    lg.finer("Terminate() successful", at("Terminate"));
    lg.finer("******************************************\n", at("Terminate"));
    return var4;
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTETester#GetValue(Ljava/lang/String;Z)Ljava/lang/String;
  GetValue(var1: string | null, var2: boolean): string {
    const lg = deref(this.mLogger);
    lg.finer("******************************************", at("GetValue"));
    lg.entering("SCORTETester", "GetValue()");
    lg.finer("******************************************\n", at("GetValue"));
    deref(this.mLMSErrorManager).clearCurrentErrorCode();
    const var3 = javaValueOf(var1);
    if (var3 === "null") {
      var1 = "";
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(0, Messages.getString$S("SCORTETester.147")));
    } else {
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(0, Messages.getString$SS("SCORTETester.146", var1)));
    }

    let var4: string | null = "";
    deref(this.mSCOSession).lmsGetValueCalled();
    if (this.shallProceed("GetValue")) {
      lg.finest("Looking for the element " + var1, at("GetValue"));
      const var5 = DMProcessingInfo.new$();
      let var6 = 0;
      var6 = DMInterface.processGetValue$SZOO(var1, false, this.mSCOData, var5);
      deref(this.mLMSErrorManager).setCurrentErrorCode(var6);
      var4 = var5.mValue;
      if (var4 === null) {
        var4 = "";
      }

      if (var2) {
        if (deref(this.mSCOSession).isLMSFinished()) {
          lg.finest("GetValue called after Terminate", at("GetValue"));
          deref(this.mLMSErrorManager).setCurrentErrorCode(123);
          this.writeGetValueErrorToLogs(var4);
        } else if (var6 === 0) {
          DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(0, Messages.getString$SS("SCORTETester.56", var4)));
          DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(2, Messages.getString$S("SCORTETester.155")));
          deref(this.mSCOSession).setGetValueStatus(true);
          deref(this.mSCOSession).setDataModel(var1);
          deref(this.mSCOSession).setDataTransferCall("GetValue()");
        } else if (var6 === 403) {
          DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(0, Messages.getString$S("SCORTETester.157")));
          DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(2, Messages.getString$S("SCORTETester.155")));
          deref(this.mSCOSession).setGetValueStatus(true);
          deref(this.mSCOSession).setDataModel(var1);
          deref(this.mSCOSession).setDataTransferCall("GetValue()");
        } else if (var6 === 401) {
          const var7 = javaSubstring(deref(var1), 0, 4);
          if (var7 !== "cmi." && var7 !== "adl.") {
            DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(1, Messages.getString$S("SCORTETester.162")));
            DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(1, Messages.getString$SS("SCORTETester.146", var1)));
            DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(1, Messages.getString$SS("SCORTETester.56", var4)));
          } else {
            DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(3, Messages.getString$S("SCORTETester.167")));
            this.writeGetValueErrorToLogs(var4);
          }
        } else {
          lg.finest("Invalid use of the Data model", at("GetValue"));
          this.writeGetValueErrorToLogs(var4);
        }
      } else {
        lg.finest("GetValue called with invalid number of arguments", at("GetValue"));
        deref(this.mLMSErrorManager).setCurrentErrorCode(301);
        this.writeGetValueErrorToLogs(var4);
      }
    } else {
      lg.finest("LMS Not initialized - Calling API request out of order", at("GetValue"));
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(3, Messages.getString$S("SCORTETester.95")));
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(3, Messages.getString$S("SCORTETester.172")));
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(3, Messages.getString$S("SCORTETester.128")));
      deref(this.mSCOSession).setError();
      this.writeCurrentErrorAndDiagnosticInfo();
      deref(this.mSCOSession).setGetValueStatus(false);
    }

    lg.finest("*************************************************", at("GetValue"));
    lg.finest("Processing done for SCORTETester::GetValue", at("GetValue"));
    lg.finest("Returning: [" + var4 + "]", at("GetValue"));
    lg.finest("*************************************************", at("GetValue"));
    return var4;
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTETester#SetValue(Ljava/lang/String;Ljava/lang/String;Z)Ljava/lang/String;
  SetValue(var1: string | null, var2: string | null, var3: boolean): string {
    const lg = deref(this.mLogger);
    lg.finer("******************************************", at("SetValue"));
    lg.entering("SCORTETester", "SetValue()");
    lg.finer("******************************************\n", at("SetValue"));
    lg.finest("Element being set: " + var1, at("SetValue"));
    lg.finest("Value being used: " + var2 + "\n", at("SetValue"));
    let var4 = "false";
    deref(this.mLMSErrorManager).clearCurrentErrorCode();
    deref(this.mSCOSession).lmsSetValueCalled();
    const var6 = javaValueOf(var2);
    let var5: string;
    if (var6 === "null") {
      var5 = "";
    } else {
      var5 = var6;
    }

    const var7 = javaValueOf(var1);
    if (var7 === "null" && var6 === "null") {
      var1 = "";
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(0, Messages.getString$S("SCORTETester.3")));
    } else if (var6 === "null") {
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(0, Messages.getString$SS("SCORTETester.2", var1)));
    } else {
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(0, Messages.getString$SSS("SCORTETester.1", var1, var5)));
    }

    if (this.shallProceed("SetValue")) {
      lg.finest("Request being processed: SetValue(" + var1 + "," + var5 + ")", at("SetValue"));
      let var8 = 0;
      var8 = DMInterface.processSetValue$SSZO(var1, var5, false, this.mSCOData);
      deref(this.mLMSErrorManager).setCurrentErrorCode(var8);
      if (var3) {
        if (deref(var2) === "logout" && deref(var1) === "cmi.exit") {
          DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(1, Messages.getString$SS("SCORTETester.214", var1)));
        }

        if (deref(this.mSCOSession).isLMSFinished()) {
          lg.finest("SetValue called after Terminate", at("SetValue"));
          deref(this.mLMSErrorManager).setCurrentErrorCode(133);
          this.writeSetValueErrorToLogs(var1);
        } else if (var8 === 0) {
          DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(2, Messages.getString$S("SCORTETester.200")));
          var4 = "true";
          deref(this.mSCOSession).setDataModel(var1);
          deref(this.mSCOSession).setDataTransferCall("SetValue()");
        } else if (var8 === 401) {
          const var9 = javaSubstring(deref(var1), 0, 4);
          if (var9 !== "cmi." && var9 !== "adl.") {
            DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(1, Messages.getString$S("SCORTETester.162")));
            DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(1, Messages.getString$SS("SCORTETester.206", var1)));
            DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(1, Messages.getString$SS("SCORTETester.208", var4)));
          } else {
            this.writeSetValueErrorToLogs(var1);
          }
        } else {
          this.writeSetValueErrorToLogs(var1);
        }
      } else {
        lg.finest("SetValue called with invalid number of arguments", at("SetValue"));
        deref(this.mLMSErrorManager).setCurrentErrorCode(351);
        this.writeSetValueErrorToLogs(var1);
      }
    } else {
      lg.finest("LMS Not initialized - Calling API request out of order", at("SetValue"));
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(3, Messages.getString$S("SCORTETester.95")));
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(3, Messages.getString$S("SCORTETester.213")));
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(3, Messages.getString$S("SCORTETester.128")));
      deref(this.mSCOSession).setError();
      this.writeCurrentErrorAndDiagnosticInfo();
      deref(this.mSCOSession).setSetValueStatus(false);
    }

    lg.finest("*************************************************", at("SetValue"));
    lg.finest("Processing done for SCORTETester::SetValue", at("SetValue"));
    lg.finest("*************************************************", at("SetValue"));
    return var4;
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTETester#Commit(Ljava/lang/String;Z)Ljava/lang/String;
  Commit(var1: string | null, var2: boolean): string {
    const lg = deref(this.mLogger);
    lg.finer("******************************************", at("Commit"));
    lg.entering("SCORTETester", "Commit()");
    lg.finer("******************************************\n", at("Commit"));
    deref(this.mLMSErrorManager).clearCurrentErrorCode();
    const var3 = javaValueOf(var1);
    if (var3 === "null") {
      var1 = "";
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(0, Messages.getString$S("SCORTETester.224")));
    } else {
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(0, Messages.getString$SS("SCORTETester.223", var1)));
    }

    deref(this.mSCOSession).lmsCommitCalled();
    let var4 = "false";
    lg.finest("In parameter: [" + var1 + "]", at("Commit"));
    if (var2) {
      if (this.shallProceed("Commit")) {
        if (deref(this.mSCOSession).isLMSFinished()) {
          lg.finest("Commit called after Terminate", at("Commit"));
          deref(this.mLMSErrorManager).setCurrentErrorCode(143);
          DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(3, Messages.getString$S("SCORTETester.230")));
          DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(3, Messages.getString$SS("SCORTETester.99", var1)));
          deref(this.mSCOSession).setError();
          this.writeCurrentErrorAndDiagnosticInfo();
          deref(this.mSCOSession).setCommitStatus(false);
        } else {
          DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(2, Messages.getString$S("SCORTETester.234")));
          deref(this.mSCOSession).setCommitStatus(true);
          deref(this.mSCOSession).setDataTransferCall("Commit()");
          var4 = "true";
        }
      } else {
        DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(3, Messages.getString$S("SCORTETester.95")));
        DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(3, Messages.getString$S("SCORTETester.128")));
        deref(this.mSCOSession).setError();
        this.writeCurrentErrorAndDiagnosticInfo();
        deref(this.mSCOSession).setCommitStatus(false);
      }
    } else {
      deref(this.mLMSErrorManager).setCurrentErrorCode(201);
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(3, Messages.getString$S("SCORTETester.230")));
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(3, Messages.getString$S("SCORTETester.240")));
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(3, Messages.getString$SS("SCORTETester.99", var1)));
      deref(this.mSCOSession).setError();
      this.writeCurrentErrorAndDiagnosticInfo();
      deref(this.mSCOSession).setCommitStatus(false);
    }

    lg.finest("***********************************************", at("Commit"));
    lg.finest("Processing done for SCORTETester::Commit", at("Commit"));
    lg.finest("***********************************************\n", at("Commit"));
    return var4;
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTETester#GetLastError()Ljava/lang/String;
  GetLastError(): string {
    const lg = deref(this.mLogger);
    lg.finer("******************************************", at("GetLastError"));
    lg.entering("SCORTETester", "GetLastError()");
    lg.finer("******************************************\n", at("GetLastError"));
    let var1 = "";
    deref(this.mSCOSession).lmsGetLastErrorCalled();
    DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(0, Messages.getString$S("SCORTETester.251")));
    var1 = deref(this.mLMSErrorManager).getCurrentErrorCode();
    const var2 = javaValueOf(var1);
    // Dead in the original: APIErrorManager.getCurrentErrorCode() never returns null (a code missing from its table gives "0") and its table holds no "null", so String.valueOf of it is never "null".
    /* node:coverage ignore next */
    if (var2 === "null") { DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(0, Messages.getString$S("SCORTETester.253"))); DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(2, Messages.getString$S("SCORTETester.254"))); } else {
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(0, Messages.getString$SS("SCORTETester.255", var1)));
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(2, Messages.getString$S("SCORTETester.254")));
    }

    deref(this.mSCOSession).setStateMgmtCall("GetLastError()");
    deref(this.mSCOSession).setGetLastErrorStatus(true);
    return var1;
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTETester#GetErrorString(Ljava/lang/String;Z)Ljava/lang/String;
  GetErrorString(var1: string | null, var2: boolean): string | null {
    const lg = deref(this.mLogger);
    lg.finer("******************************************", at("GetErrorString"));
    lg.entering("SCORTETester", "GetErrorString()");
    lg.finer("******************************************\n", at("GetErrorString"));
    let var3: string | null = "";
    let var4 = false;
    deref(this.mSCOSession).lmsGetErrorStringCalled();
    const var5 = javaValueOf(var1);
    if (var5 === "null") {
      var1 = "";
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(0, Messages.getString$S("SCORTETester.264")));
    } else {
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(0, Messages.getString$SS("SCORTETester.263", var1)));
    }

    var4 = deref(this.mLMSErrorManager).isValidErrorCode(var1);
    if (var2) {
      if (var4) {
        var3 = deref(this.mLMSErrorManager).getErrorDescription$S(var1);
        DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(0, Messages.getString$SS("SCORTETester.265", var3)));
        DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(2, Messages.getString$S("SCORTETester.266")));
        deref(this.mSCOSession).setGetErrorStringStatus(true);
        deref(this.mSCOSession).setStateMgmtCall("GetErrorString()");
      } else {
        DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(1, Messages.getString$SS("SCORTETester.268", var1)));
        DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(1, Messages.getString$S("SCORTETester.270")));
      }
    } else {
      lg.finest("GetErrorString called with invalid number of arguments", at("GetErrorString"));
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(3, Messages.getString$S("SCORTETester.271")));
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(3, Messages.getString$S("SCORTETester.272")));
      deref(this.mSCOSession).setError();
      deref(this.mSCOSession).setGetErrorStringStatus(false);
    }

    return var3;
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTETester#isTestCompliant()Z
  isTestCompliant(): boolean {
    return this.mTestCompliant;
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTETester#GetDiagnostic(Ljava/lang/String;Z)Ljava/lang/String;
  GetDiagnostic(var1: string | null, var2: boolean): string | null {
    const lg = deref(this.mLogger);
    lg.finer("******************************************", at("GetDiagnostic"));
    lg.entering("SCORTETester", "GetDiagnostic()");
    lg.finer("******************************************\n", at("GetDiagnostic"));
    let var3 = false;
    let var4: string | null = "";
    deref(this.mSCOSession).lmsGetDiagnosticCalled();
    const var6 = javaValueOf(var1);
    if (var6 === "null") {
      var1 = "";
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(0, Messages.getString$S("SCORTETester.278")));
    } else {
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(0, Messages.getString$SS("SCORTETester.277", var1)));
    }

    var3 = deref(this.mLMSErrorManager).isValidErrorCode(var1);
    if (var2) {
      if (!var3) {
        if (deref(var1) === "") {
          let var7 = "";
          var7 = deref(this.mLMSErrorManager).getCurrentErrorCode();
          var4 = deref(this.mLMSErrorManager).getErrorDiagnostic$S(var7);
          DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(0, Messages.getString$SS("SCORTETester.281", var4)));
          const var8 = deref(this.mLMSErrorManager).getErrorDiagnostic$();
          DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(0, Messages.getString$SS("SCORTETester.284", var8)));
          DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(2, Messages.getString$S("SCORTETester.282")));
        } else {
          DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(1, Messages.getString$SS("SCORTETester.283", var1)));
          DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(1, Messages.getString$S("SCORTETester.285")));
        }
      } else {
        var4 = deref(this.mLMSErrorManager).getErrorDiagnostic$S(var6);
        deref(this.mSCOSession).setStateMgmtCall("GetDiagnostic()");
        deref(this.mSCOSession).setGetDiagnosticStatus(true);
        DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(0, Messages.getString$SS("SCORTETester.281", var4)));
        DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(2, Messages.getString$S("SCORTETester.282")));
      }
    } else {
      lg.finest("GetDiagnostic called with invalid number of arguments", at("GetDiagnostic"));
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(3, Messages.getString$S("SCORTETester.279")));
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(3, Messages.getString$S("SCORTETester.280")));
      deref(this.mSCOSession).setError();
      deref(this.mSCOSession).setGetDiagnosticStatus(false);
    }

    return var4;
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTETester#setSCOValue(Lorg/adl/datamodels/SCODataManager;)V
  setSCOValue(var1: SCODataManager | null): void {
    const lg = deref(this.mLogger);
    lg.finer("******************************************", at("setSCOValue"));
    lg.entering("SCORTETester", "setSCOValue()");
    lg.finer("******************************************\n", at("setSCOValue"));
    const init = (i: number): string | null => javaCheckCast(deref(this.mInitData).get(i), isString, "java.lang.String");
    DMInterface.processSetValue$SSZO("cmi.learner_id", init(0), true, var1);
    DMInterface.processSetValue$SSZO("cmi.learner_name", init(1), true, var1);
    DMInterface.processSetValue$SSZO("cmi.credit", init(2), true, var1);
    DMInterface.processSetValue$SSZO("cmi.mode", init(3), true, var1);
    DMInterface.processSetValue$SSZO("cmi.launch_data", init(4), true, var1);
    this.setupCommentsFromLMS(init(5));
    this.setupObjectiveData(init(6));
    this.setupDatamapData(init(7));
    DMInterface.processSetValue$SSZO("cmi.scaled_passing_score", init(8), true, var1);
    DMInterface.processSetValue$SSZO("cmi.max_time_allowed", init(9), true, var1);
    DMInterface.processSetValue$SSZO("cmi.time_limit_action", init(10), true, var1);
    DMInterface.processSetValue$SSZO("cmi.completion_threshold", init(11), true, var1);
    lg.exiting("SCORTETester", "setSCOValue()");
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTETester#setupCommentsFromLMS(Ljava/lang/String;)V
  private setupCommentsFromLMS(var1: string | null): void {
    const lg = deref(this.mLogger);
    lg.finer("******************************************", at("setupCommentsFromLMS"));
    lg.entering("SCORTETester", "setupCommentsFromLMS()");
    lg.finer("******************************************\n", at("setupCommentsFromLMS"));
    if (deref(var1) !== "") {
      let var2 = 0;
      const var3 = javaSplit(var1, "(\\[EOC\\])");

      for (let var4 = 0; var4 < var3.length; var4++) {
        if (var3[var4] !== "[1c][2l][3t]") {
          const var5 = javaSplit(var3[var4], "(\\[2l\\])");
          aset(var5, 1, "[2l]" + elementAt(var5, 1));
          let var6 = javaSubstring(var5[0], 0, 4);
          let var7 = javaSubstring(var5[0], 4);
          this.setValueCommentsFromLMS(var2, var7, var6);
          const var8 = javaSplit(var5[1], "(\\[3t\\])");
          if (var8.length > 1) {
            var8[1] = "[3t]" + var8[1];
          }

          var6 = javaSubstring(var8[0], 0, 4);
          var7 = javaSubstring(var8[0], 4);
          this.setValueCommentsFromLMS(var2, var7, var6);
          var7 = "";
          if (var8.length > 1) {
            var6 = javaSubstring(var8[1], 0, 4);
            var7 = javaSubstring(var8[1], 4);
          } else {
            var6 = "[3t]";
          }

          this.setValueCommentsFromLMS(var2, var7, var6);
          var2++;
        }
      }

      lg.exiting("SCORTETester", "setupCommentsFromLMS()");
    }
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTETester#setValueCommentsFromLMS(ILjava/lang/String;Ljava/lang/String;)V
  private setValueCommentsFromLMS(var1: number, var2: string, var3: string): void {
    const lg = deref(this.mLogger);
    lg.finer("******************************************", at("setValueCommentsFromLMS"));
    lg.entering("SCORTETester", "setValueCommentsFromLMS()");
    lg.finer("******************************************\n", at("setValueCommentsFromLMS"));
    if (var3 === "[1c]") {
      DMInterface.processSetValue$SSZO("cmi.comments_from_lms." + var1 + ".comment", var2, true, this.mSCOData);
    } else if (var3 === "[2l]") {
      DMInterface.processSetValue$SSZO("cmi.comments_from_lms." + var1 + ".location", var2, true, this.mSCOData);
    } else if (var3 === "[3t]") {
      DMInterface.processSetValue$SSZO("cmi.comments_from_lms." + var1 + ".timestamp", var2, true, this.mSCOData);
    }

    const var4 = deref(MessageCollection.getInstance()).size();
    let var5 = 0;
    let var6: string | null = "";

    for (let var7 = 0; var7 < var4; var7++) {
      const var8 = deref(MessageCollection.getInstance()).get(var7);
      var5 = deref(var8).getMessageType();
      var6 = deref(var8).getMessageText();
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(var5, var6));
    }

    deref(MessageCollection.getInstance()).clear();
    lg.exiting("SCORTETester", "setValueCommentsFromLMS()");
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTETester#setupObjectiveData(Ljava/lang/String;)V
  private setupObjectiveData(var1: string | null): void {
    const lg = deref(this.mLogger);
    lg.finer("******************************************", at("setupObjectiveData"));
    lg.entering("SCORTETester", "setupObjectiveData()");
    lg.finer("******************************************\n", at("setupObjectiveData"));
    let var2 = 0;
    let var3 = 0;
    const var4 = javaSplit(var1, "(\\[EOO\\])");
    if (deref(var1) === "") {
      var3 = 0;
    } else {
      var3 = var4.length;
    }

    for (let var5 = 0; var5 < var3; var5++) {
      const var6 = javaSplit(var4[var5], "(\\[5c\\])");
      aset(var6, 1, "[5c]" + elementAt(var6, 1));
      let var7 = "";
      let var8 = javaSubstring(var6[0], 0, 4);
      var7 = javaSubstring(var6[0], 4);
      this.setValueObjectiveData(var2, var7, var8);
      const var9 = javaSplit(var6[1], "(\\[6u\\])");
      if (var9.length > 1) {
        var9[1] = "[6u]" + var9[1];
      }

      var7 = "";
      var8 = javaSubstring(var9[0], 0, 4);
      var7 = javaSubstring(var9[0], 4);
      this.setValueObjectiveData(var2, var7, var8);
      var7 = "";
      if (var9.length > 1) {
        var8 = javaSubstring(var9[1], 0, 4);
        var7 = javaSubstring(var9[1], 4);
      } else {
        var8 = "[6u]";
      }

      this.setValueObjectiveData(var2, var7, var8);
      var2++;
    }

    lg.exiting("SCORTETester", "setupObjectiveData()");
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTETester#setValueObjectiveData(ILjava/lang/String;Ljava/lang/String;)V
  private setValueObjectiveData(var1: number, var2: string, var3: string): void {
    const lg = deref(this.mLogger);
    lg.finer("******************************************", at("setValueObjectiveData"));
    lg.entering("SCORTETester", "setValueObjectiveData()");
    lg.finer("******************************************\n", at("setValueObjectiveData"));
    if (var3 === "[4i]") {
      DMInterface.processSetValue$SSZO("cmi.objectives." + var1 + ".id", var2, true, this.mSCOData);
    } else if (var3 === "[5c]") {
      DMInterface.processSetValue$SSZO("cmi.objectives." + var1 + ".score.scaled", var2, true, this.mSCOData);
    } else if (var3 === "[6u]") {
      DMInterface.processSetValue$SSZO("cmi.objectives." + var1 + ".success_status", var2, true, this.mSCOData);
    }

    const var4 = deref(MessageCollection.getInstance()).size();
    let var5 = 0;
    let var6: string | null = "";

    for (let var7 = 0; var7 < var4; var7++) {
      const var8 = deref(MessageCollection.getInstance()).get(var7);
      var5 = deref(var8).getMessageType();
      var6 = deref(var8).getMessageText();
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(var5, var6));
    }

    deref(MessageCollection.getInstance()).clear();
    lg.exiting("SCORTETester", "setValueObjectiveData()");
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTETester#setupDatamapData(Ljava/lang/String;)V
  setupDatamapData(var1: string | null): void {
    const lg = deref(this.mLogger);
    lg.finer("******************************************", at("setupDatamapData"));
    lg.entering("SCORTETester", "setupDatamapData()");
    lg.finer("******************************************\n", at("setupDatamapData"));
    let var2 = 0;
    let var3 = 0;
    const var4 = javaSplit(var1, "(\\[EODM\\])");
    if (deref(var1) === "") {
      var3 = 0;
    } else {
      var3 = var4.length;
    }

    for (let var5 = 0; var5 < var3; var5++) {
      const var6 = elementAt(javaSplit(elementAt(javaSplit(var4[var5], "\\[6a\\]"), 0), "\\[5i\\]"), 1);
      this.setValueDatamapData(var2, var6, "[5i]");
      const var7 = elementAt(javaSplit(var4[var5], "\\[6a\\]"), 1);
      this.setValueDatamapData(var2, var7, "[6a]");
      var2++;
    }

    lg.exiting("SCORTETester", "setupDatamapData()");
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTETester#setValueDatamapData(ILjava/lang/String;Ljava/lang/String;)V
  private setValueDatamapData(var1: number, var2: string, var3: string): void {
    const lg = deref(this.mLogger);
    lg.finer("******************************************", at("setValueDatamapData"));
    lg.entering("SCORTETester", "setValueDataMapData()");
    lg.finer("******************************************\n", at("setValueDatamapData"));
    if (var3 === "[5i]") {
      DMInterface.processSetValue$SSZO("adl.data." + var1 + ".id", var2, true, this.mSCOData);
    } else if (var3 === "[6a]") {
      DMInterface.processSetValue$SSZO("adl.data." + var1 + ".store._access", var2, true, this.mSCOData);
    }

    const var4 = deref(MessageCollection.getInstance()).size();
    let var5 = 0;
    let var6: string | null = "";

    for (let var7 = 0; var7 < var4; var7++) {
      const var8 = deref(MessageCollection.getInstance()).get(var7);
      var5 = deref(var8).getMessageType();
      var6 = deref(var8).getMessageText();
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(var5, var6));
    }

    deref(MessageCollection.getInstance()).clear();
    lg.exiting("SCORTETester", "setValueDatamapData()");
  }
}

registerClass(SCORTETester);
