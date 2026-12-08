// @port java:org.adl.testsuite.rte.sco.SCORTEDriver
// Translated from port/decompiled/vineflower/SCOTest/org/adl/testsuite/rte/sco/SCORTEDriver.java, with its four
// inner classes (each keeps its SCORTEDriver in this$0), read beside javap -c -p of all five in SCOTest.jar on
// 2026-12-08 (port/.tools/scortedriver.javap.txt, scortedriver-inner.javap.txt); the locals keep Vineflower's
// names. The constructor runs Applet's, then the field initializers in declaration order (javap: the content
// package flag, the tester, the Netscape flag, the SCO count, "SCO"). The inner classes' constructors set this$0
// and their initializers before their bodies; the inner classes read mResourceType, mJsroot, mTimeoutPeriod and
// mInitData through the synthetic access$000 to access$300, and the protected fields directly.
//
// The SCO test page's applet: the page's API object (API_13.js) forwards the SCO's API calls here, and the page
// calls startTest with the SCO list, the time-out and the 12 initialization values, endTest when a SCO ends,
// and doFileOutput / doFileInput to keep the SCO list between pages. init() finds the page, the test home (the
// SCORM4ED_TS10ST_HOME variable, through cmd.exe) and configures logging; start() waits for the log applet and
// tells the page it has loaded. The four AccessController.doPrivileged sites run their action directly
// (javaDoPrivileged, src/java/security.ts): the port has no security manager.
//
// Kept as the original has them, and recorded in the golden (oracle/golden/scorte-driver.json):
// - start() spins until an applet is registered as "logInterface" (a busy loop with no sleep), then asks for
//   its window again and drops the answer.
// - startTest with one SCO (no ",") sets the SCO count to 0 and the number of SCOs to 2, so the first endTest
//   always takes the "more SCOs to launch" arm. With a list, the count is not reset, so a second startTest
//   indexes past what the first used, and past the list's end throws ArrayIndexOutOfBoundsException.
// - endTest passes its first and third flags to the tester; the second only decides the page's step4().
// - The API methods log "entering" and then throw NullPointerException when no tester was made yet.
// - doFileInput passes its argument without Messages.unNull, so null throws NullPointerException from
//   new File(null), before run(); doFileOutput passes "" for null.
// - PrivilegedFileOutput writes a newLine after every piece, the last one included (its test is always true,
//   marked below), splits with String.split(","), which drops trailing empty pieces, and makes or truncates the
//   file even when its name does not end with ".txt" (endsWith is case-sensitive). PrivilegedFileInput keeps
//   blank lines (site R1 of translation-conventions.md: readLine's String is never the interned ""). Their
//   loggers' names are as written: "SCORTEDriver.PrivilegedFileIO" entering and
//   "SCORTEDriver.PrivilegedFileOoutput" exiting.
// - Both file actions catch Exception and print its stack trace on System.err, which is not recorded.
// Dead in the original (each marked where it stands): abortSCOTest's NullPointerException handler, and the two
// always-true tests above.
import { registerClass } from "../../../../../java/classes.ts";
import { JavaApplet } from "../../../../../java/applet.ts";
import { JavaBufferedWriter, JavaFileReader, JavaFileWriter } from "../../../../../java/chario.ts";
import { JavaFile } from "../../../../../java/io.ts";
import { JSObject } from "../../../../../java/JSObject.ts";
import { Logger, sourceOf } from "../../../../../java/logging.ts";
import { JavaBufferedReader } from "../../../../../java/process.ts";
import { javaSplit } from "../../../../../java/regex.ts";
import { at as arrayAt, aset, caught, deref, javaReplaceChar, parseJavaInt, JavaVector } from "../../../../../java/runtime.ts";
import { javaDoPrivileged, type JavaPrivilegedAction } from "../../../../../java/security.ts";
import { DateTimeValidator } from "../../../datamodels/datatypes/DateTimeValidator.ts";
import { DurationValidator } from "../../../datamodels/datatypes/DurationValidator.ts";
import { DetailedLogMessageCollection } from "../../../logging/DetailedLogMessageCollection.ts";
import { SummaryLogMessageCollection } from "../../../logging/SummaryLogMessageCollection.ts";
import { AppletList } from "../../util/AppletList.ts";
import { CTSEnvironmentVariable } from "../../util/CTSEnvironmentVariable.ts";
import { TestSubjectData } from "../../util/TestSubjectData.ts";
import { LogMessage } from "../../../util/LogMessage.ts";
import { Messages } from "../../../util/Messages.ts";
import { LogConfig } from "../../../util/debug/LogConfig.ts";
import { SCORTETester } from "./SCORTETester.ts";

/** Logger.finer and severe infer their source: SCORTEDriver's endTest and abortSCOTest. */
const at = sourceOf("org.adl.testsuite.rte.sco.SCORTEDriver");

export class SCORTEDriver extends JavaApplet {
  static override readonly $javaName: string = "org.adl.testsuite.rte.sco.SCORTEDriver";

  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver#mIsScoInContentPackage:Z
  mIsScoInContentPackage = false;
  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver#mSCORTETester:Lorg/adl/testsuite/rte/sco/SCORTETester;
  mSCORTETester: SCORTETester | null = null;
  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver#mJsroot:Lnetscape/javascript/JSObject;
  private mJsroot: JSObject | null = null;
  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver#mLogger:Ljava/util/logging/Logger;
  mLogger: Logger | null = null;
  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver#mIsBrowserNetscape:Z
  private mIsBrowserNetscape = false;
  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver#mEnvironmentVariable:Ljava/lang/String;
  mEnvironmentVariable: string | null = null;
  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver#mTimeoutPeriod:Ljava/lang/String;
  private mTimeoutPeriod: string | null = null;
  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver#mInitData:Ljava/util/Vector;
  private mInitData: JavaVector<unknown> | null = null;
  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver#mScoList:[Ljava/lang/String;
  private mScoList: string[] | null = null;
  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver#mScoCount:I
  mScoCount = 0;
  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver#mNumberOfScos:I
  private mNumberOfScos = 0;
  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver#mResourceType:Ljava/lang/String;
  private mResourceType: string | null = null;

  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver#<init>()V
  protected init$(): void {
    // super(): java.applet.Applet, which keeps nothing here; then the field initializers (javap 4-27).
    this.mIsScoInContentPackage = false;
    this.mSCORTETester = null;
    this.mIsBrowserNetscape = false;
    this.mScoCount = 0;
    this.mResourceType = "SCO";
  }
  static override new$(): SCORTEDriver {
    const o = new SCORTEDriver();
    o.init$();
    return o;
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver#init()V
  init(): void {
    this.mJsroot = JSObject.getWindow(this);
    this.mLogger = Logger.getLogger("org.adl.util.debug.testsuite");
    this.mEnvironmentVariable = CTSEnvironmentVariable.getCTSEnvironmentVariable();
    const var1 = LogConfig.new$();
    var1.configure(this.mEnvironmentVariable, false);
    AppletList.register("APIImplementation", this);
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver#stop()V
  stop(): void {}

  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver#start()V
  start(): void {
    // The original spins here (javap 0-8: no sleep, no yield) until the log window's LogManagerInterfaceApplet
    // registers, on its own thread. The port has one thread, so the spin can only end at once or never: its host
    // must register "logInterface" before it calls start() (translation-conventions.md, section 6, gate 2).
    // Unreachable in the port: no other thread can register "logInterface" while this one spins, so every scenario registers it before start().
    /* node:coverage ignore next */
    while (!AppletList.hasApplet("logInterface")) { /* spin */ }

    JSObject.getWindow(this);
    deref(this.mJsroot).eval("loadComplete()");
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver#destroy()V
  destroy(): void {}

  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver#getAppletInfo()Ljava/lang/String;
  getAppletInfo(): string {
    return "Title: SCORTEDriver Implementation \nAuthor: ADLI Project, CTC \nThe SCORTEDriver is for content SCO testing";
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver#getParameterInfo()[[Ljava/lang/String;
  getParameterInfo(): string[][] {
    return [["None", "", "This applet requires no parameters."]];
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver#setTestIDInfo(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)V
  setTestIDInfo(var1: string | null, var2: string | null, var3: string | null, var4: string | null): void {
    deref(TestSubjectData.getInstance()).setDate(Messages.unNull(var1));
    deref(TestSubjectData.getInstance()).setProduct(Messages.unNull(var2));
    deref(TestSubjectData.getInstance()).setVersion(Messages.unNull(var3));
    deref(TestSubjectData.getInstance()).setVendor(Messages.unNull(var4));
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver#startTest(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)V
  startTest(
    var1: string | null,
    var2: string | null,
    var3: string | null,
    var4: string | null,
    var5: string | null,
    var6: string | null,
    var7: string | null,
    var8: string | null,
    var9: string | null,
    var10: string | null,
    var11: string | null,
    var12: string | null,
    var13: string | null,
    var14: string | null,
  ): void {
    deref(this.mLogger).entering("SCORTEDriver", "startTest()");
    this.mTimeoutPeriod = Messages.unNull(var2);
    this.mInitData = JavaVector.new$I(12);
    this.mInitData.add(Messages.unNull(var3));
    this.mInitData.add(Messages.unNull(var4));
    this.mInitData.add(Messages.unNull(var5));
    this.mInitData.add(Messages.unNull(var6));
    this.mInitData.add(Messages.unNull(var7));
    this.mInitData.add(Messages.unNull(var8));
    this.mInitData.add(Messages.unNull(var9));
    this.mInitData.add(Messages.unNull(var10));
    this.mInitData.add(Messages.unNull(var11));
    this.mInitData.add(Messages.unNull(var12));
    this.mInitData.add(Messages.unNull(var13));
    this.mInitData.add(Messages.unNull(var14));
    if (Messages.unNull(var1).indexOf(",") === -1) {
      if (this.mScoList === null) {
        this.mScoList = new Array<string>(1).fill(null as unknown as string);
      }

      aset(this.mScoList, 0, Messages.unNull(var1));
      this.mScoCount = 0;
      this.mNumberOfScos = 2;
    } else {
      this.mScoList = javaSplit(Messages.unNull(var1), ",", 0);

      for (let var15 = 0; var15 < this.mScoList.length; var15++) {
        this.mScoList[var15] = javaReplaceChar(this.mScoList[var15], "|", ",");
      }

      this.mNumberOfScos = this.mScoList.length;
    }

    const var16 = SCORTEDriver$PrivilegedLogSetup.new$OOS(this, this, arrayAt(this.mScoList, this.mScoCount));
    javaDoPrivileged(var16);
    deref(this.mLogger).exiting("SCORTEDriver", "startTest()");
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver#endTest(ZZZ)V
  endTest(var1: boolean, var2: boolean, var3: boolean): void {
    deref(this.mLogger).entering("SCORTEDriver", "endTest()");
    deref(this.mSCORTETester).endTest(var1, var3);
    if (this.mScoCount < this.mNumberOfScos) {
      deref(this.mLogger).finer("In SCORTEDriver.endTest(): More SCOs to launch, launching next SCO", at("endTest"));
      if (!var2) {
        deref(this.mJsroot).eval("step4()");
      }
    } else {
      deref(this.mLogger).finer("In SCORTEDriver.endTest(): No more SCOs to launch, sending ENDLOG message", at("endTest"));
      deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(8, ""));
      deref(this.mJsroot).eval("showCheck()");
    }

    deref(this.mLogger).exiting("SCORTEDriver", "endTest()");
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver#abortSCOTest()V
  abortSCOTest(): void {
    deref(this.mLogger).entering("SCORTEDriver", "abortSCOTest()");

    try {
      deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(8, ""));
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(8, ""));
    // Dead in the original: both collections are made by their static initializers, and addMessage dereferences only the queue its constructor made, so nothing in the try throws NullPointerException.
    /* node:coverage ignore next */
    } catch ($e) { const var2 = caught($e, "NullPointerException"); deref(this.mLogger).severe("NullPointerException thrown " + var2, at("abortSCOTest")); }

    deref(this.mLogger).exiting("SCORTEDriver", "abortSCOTest()");
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver#setResourceType(Ljava/lang/String;)V
  setResourceType(var1: string | null): void {
    this.mResourceType = var1;
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver#getResourceType()Ljava/lang/String;
  getResourceType(): string | null {
    return this.mResourceType;
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver#setIsBrowserNetscape(Z)V
  setIsBrowserNetscape(var1: boolean): void {
    this.mIsBrowserNetscape = var1;
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver#checkDurationType(Ljava/lang/String;)Z
  checkDurationType(var1: string | null): boolean {
    let var2 = false;
    const var3 = DurationValidator.new$();
    const var4 = var3.validate(var1);
    if (var4 === 0) {
      var2 = true;
    }

    return var2;
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver#checkTimeSpanType(Ljava/lang/String;)Z
  checkTimeSpanType(var1: string | null): boolean {
    let var2 = false;
    const var3 = DateTimeValidator.new$Z(true);
    const var4 = var3.validate(var1);
    if (var4 === 0) {
      var2 = true;
    }

    return var2;
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver#Initialize(Ljava/lang/String;Z)Ljava/lang/String;
  Initialize(var1: string | null, var2: boolean): string | null {
    deref(this.mLogger).entering("SCORTEDriver", "initialize()");
    return deref(this.mSCORTETester).Initialize(var1, var2);
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver#Terminate(Ljava/lang/String;Z)Ljava/lang/String;
  Terminate(var1: string | null, var2: boolean): string | null {
    deref(this.mLogger).entering("SCORTEDriver", "terminate()");
    return deref(this.mSCORTETester).Terminate(var1, var2);
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver#GetValue(Ljava/lang/String;Z)Ljava/lang/String;
  GetValue(var1: string | null, var2: boolean): string | null {
    deref(this.mLogger).entering("SCORTEDriver", "getValue()");
    return deref(this.mSCORTETester).GetValue(var1, var2);
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver#SetValue(Ljava/lang/String;Ljava/lang/String;Z)Ljava/lang/String;
  SetValue(var1: string | null, var2: string | null, var3: boolean): string | null {
    deref(this.mLogger).entering("SCORTEDriver", "setValue()");
    return deref(this.mSCORTETester).SetValue(var1, var2, var3);
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver#Commit(Ljava/lang/String;Z)Ljava/lang/String;
  Commit(var1: string | null, var2: boolean): string | null {
    deref(this.mLogger).entering("SCORTEDriver", "commit()");
    return deref(this.mSCORTETester).Commit(var1, var2);
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver#GetLastError()Ljava/lang/String;
  GetLastError(): string | null {
    deref(this.mLogger).entering("SCORTEDriver", "getLastError()");
    return deref(this.mSCORTETester).GetLastError();
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver#GetErrorString(Ljava/lang/String;Z)Ljava/lang/String;
  GetErrorString(var1: string | null, var2: boolean): string | null {
    deref(this.mLogger).entering("SCORTEDriver", "getErrorString()");
    return deref(this.mSCORTETester).GetErrorString(var1, var2);
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver#GetDiagnostic(Ljava/lang/String;Z)Ljava/lang/String;
  GetDiagnostic(var1: string | null, var2: boolean): string | null {
    deref(this.mLogger).entering("SCORTEDriver", "getDiagnostic()");
    return deref(this.mSCORTETester).GetDiagnostic(var1, var2);
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver#isTestCompliant()Z
  isTestCompliant(): boolean {
    return deref(this.mSCORTETester).isTestCompliant();
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver#doWriteLogEntry(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)V
  doWriteLogEntry(var1: string | null, var2: string | null, var3: string | null): void {
    if (this.mSCORTETester === null) {
      this.initializeSCOTesterClass();
    }

    deref(this.mSCORTETester).writeLogEntry(parseJavaInt(Messages.unNull(var1)), parseJavaInt(Messages.unNull(var2)), Messages.unNull(var3));
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver#setIsScoPartOfCP(Z)V
  setIsScoPartOfCP(var1: boolean): void {
    this.mIsScoInContentPackage = var1;
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver#initializeSCOTesterClass()V
  initializeSCOTesterClass(): void {
    const var1 = SCORTEDriver$PrivilegedInitSCOTestClass.new$O(this);
    javaDoPrivileged(var1);
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver#doFileOutput(Ljava/lang/String;Ljava/lang/String;)V
  doFileOutput(var1: string | null, var2: string | null): void {
    const var3 = SCORTEDriver$PrivilegedFileOutput.new$OOSS(this, this, Messages.unNull(var1), Messages.unNull(var2));
    javaDoPrivileged(var3);
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver#doFileInput(Ljava/lang/String;)Ljava/lang/String;
  doFileInput(var1: string | null): string | null {
    const var2 = SCORTEDriver$PrivilegedFileInput.new$OOS(this, this, var1);
    javaDoPrivileged(var2);
    return var2.getFileTxt();
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver#access$000(Lorg/adl/testsuite/rte/sco/SCORTEDriver;)Ljava/lang/String;
  static access$000(var0: SCORTEDriver | null): string | null {
    return deref(var0).mResourceType;
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver#access$100(Lorg/adl/testsuite/rte/sco/SCORTEDriver;)Lnetscape/javascript/JSObject;
  static access$100(var0: SCORTEDriver | null): JSObject | null {
    return deref(var0).mJsroot;
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver#access$200(Lorg/adl/testsuite/rte/sco/SCORTEDriver;)Ljava/lang/String;
  static access$200(var0: SCORTEDriver | null): string | null {
    return deref(var0).mTimeoutPeriod;
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver#access$300(Lorg/adl/testsuite/rte/sco/SCORTEDriver;)Ljava/util/Vector;
  static access$300(var0: SCORTEDriver | null): JavaVector<unknown> | null {
    return deref(var0).mInitData;
  }
}

// @port java:org.adl.testsuite.rte.sco.SCORTEDriver$PrivilegedFileInput
/** SCORTEDriver.PrivilegedFileInput: reads a ".txt" file's lines into one text, each line's "," as "|", each followed by ",". */
export class SCORTEDriver$PrivilegedFileInput implements JavaPrivilegedAction<unknown> {
  static readonly $javaName: string = "org.adl.testsuite.rte.sco.SCORTEDriver$PrivilegedFileInput";

  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver$PrivilegedFileInput#this$0:Lorg/adl/testsuite/rte/sco/SCORTEDriver;
  this$0: SCORTEDriver | null = null;
  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver$PrivilegedFileInput#mApplet:Ljava/applet/Applet;
  mApplet: JavaApplet | null = null;
  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver$PrivilegedFileInput#mTxtDocument:Ljava/lang/String;
  mTxtDocument: string | null = null;
  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver$PrivilegedFileInput#mFile:Ljava/io/File;
  mFile: JavaFile | null = null;

  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver$PrivilegedFileInput#<init>(Lorg/adl/testsuite/rte/sco/SCORTEDriver;Ljava/applet/Applet;Ljava/lang/String;)V
  private init$OOS(this$0: SCORTEDriver | null, var2: JavaApplet | null, var3: string | null): void {
    this.this$0 = this$0;
    // super(): java.lang.Object; then the field initializers (javap 9-17).
    this.mApplet = null;
    this.mTxtDocument = "";
    this.mFile = new JavaFile(var3);
    this.mApplet = var2;
  }
  static new$OOS(this$0: SCORTEDriver | null, var2: JavaApplet | null, var3: string | null): SCORTEDriver$PrivilegedFileInput {
    const o = new SCORTEDriver$PrivilegedFileInput();
    o.init$OOS(this$0, var2, var3);
    return o;
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver$PrivilegedFileInput#run()Ljava/lang/Object;
  run(): unknown {
    this.mTxtDocument = "";
    let var1: string | null = "";
    deref(deref(this.this$0).mLogger).entering("SCORTEDriver.PrivilegedFileInput", "run()");

    try {
      const var2 = new JavaBufferedReader(JavaFileReader.new$File(this.mFile));
      if (deref(this.mFile).toString().endsWith(".txt")) {
        while (var2.ready()) {
          var1 = var2.readLine();
          // Dead in the original: site R1 (translation-conventions.md), readLine's String is a new object, never the interned "", so var1 != "" always holds.
          /* node:coverage ignore next */
          if (false /* var1 == "" */) continue;
          this.mTxtDocument = this.mTxtDocument + javaReplaceChar(deref(var1), ",", "|") + ",";
        }
      }

      var2.close();
    } catch ($e) {
      const var3 = caught($e, "Exception");
      var3.printStackTrace();
    }

    deref(deref(this.this$0).mLogger).exiting("SCORTEDriver.PrivilegedFileInput", "run()");
    return null;
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver$PrivilegedFileInput#getFileTxt()Ljava/lang/String;
  getFileTxt(): string | null {
    return this.mTxtDocument;
  }
}

// @port java:org.adl.testsuite.rte.sco.SCORTEDriver$PrivilegedFileOutput
/** SCORTEDriver.PrivilegedFileOutput: writes a ".txt" file, one line per ","-separated piece, each "|" as ",". */
export class SCORTEDriver$PrivilegedFileOutput implements JavaPrivilegedAction<unknown> {
  static readonly $javaName: string = "org.adl.testsuite.rte.sco.SCORTEDriver$PrivilegedFileOutput";

  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver$PrivilegedFileOutput#this$0:Lorg/adl/testsuite/rte/sco/SCORTEDriver;
  this$0: SCORTEDriver | null = null;
  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver$PrivilegedFileOutput#mApplet:Ljava/applet/Applet;
  mApplet: JavaApplet | null = null;
  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver$PrivilegedFileOutput#mTxtDocument:Ljava/lang/String;
  mTxtDocument: string | null = null;
  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver$PrivilegedFileOutput#mFile:Ljava/io/File;
  mFile: JavaFile | null = null;

  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver$PrivilegedFileOutput#<init>(Lorg/adl/testsuite/rte/sco/SCORTEDriver;Ljava/applet/Applet;Ljava/lang/String;Ljava/lang/String;)V
  private init$OOSS(this$0: SCORTEDriver | null, var2: JavaApplet | null, var3: string | null, var4: string | null): void {
    this.this$0 = this$0;
    // super(): java.lang.Object; then the field initializer (javap 9-11).
    this.mApplet = null;
    this.mFile = new JavaFile(var3);
    this.mApplet = var2;
    this.mTxtDocument = var4;
  }
  static new$OOSS(this$0: SCORTEDriver | null, var2: JavaApplet | null, var3: string | null, var4: string | null): SCORTEDriver$PrivilegedFileOutput {
    const o = new SCORTEDriver$PrivilegedFileOutput();
    o.init$OOSS(this$0, var2, var3, var4);
    return o;
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver$PrivilegedFileOutput#run()Ljava/lang/Object;
  run(): unknown {
    deref(deref(this.this$0).mLogger).entering("SCORTEDriver.PrivilegedFileIO", "run()");

    try {
      const var1 = JavaBufferedWriter.new$Writer(JavaFileWriter.new$File(this.mFile));
      if (deref(this.mFile).toString().endsWith(".txt")) {
        const var2 = javaSplit(this.mTxtDocument, ",");

        for (let var3 = 0; var3 < var2.length; var3++) {
          var2[var3] = javaReplaceChar(var2[var3], "|", ",");
          var1.write$S(var2[var3]);
          // Dead in the original: the loop runs only while var3 < var2.length, so var3 != var2.length always holds.
          /* node:coverage ignore next */
          if (var3 === var2.length) continue;
          var1.newLine();
        }
      }

      var1.close();
    } catch ($e) {
      const var4 = caught($e, "Exception");
      var4.printStackTrace();
    }

    deref(deref(this.this$0).mLogger).exiting("SCORTEDriver.PrivilegedFileOoutput", "run()");
    return null;
  }
}

// @port java:org.adl.testsuite.rte.sco.SCORTEDriver$PrivilegedInitSCOTestClass
/** SCORTEDriver.PrivilegedInitSCOTestClass: makes the driver's SCORTETester with the test home. */
export class SCORTEDriver$PrivilegedInitSCOTestClass implements JavaPrivilegedAction<unknown> {
  static readonly $javaName: string = "org.adl.testsuite.rte.sco.SCORTEDriver$PrivilegedInitSCOTestClass";

  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver$PrivilegedInitSCOTestClass#this$0:Lorg/adl/testsuite/rte/sco/SCORTEDriver;
  this$0: SCORTEDriver | null = null;

  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver$PrivilegedInitSCOTestClass#<init>(Lorg/adl/testsuite/rte/sco/SCORTEDriver;)V
  private init$O(this$0: SCORTEDriver | null): void {
    this.this$0 = this$0;
    // super(): java.lang.Object
  }
  static new$O(this$0: SCORTEDriver | null): SCORTEDriver$PrivilegedInitSCOTestClass {
    const o = new SCORTEDriver$PrivilegedInitSCOTestClass();
    o.init$O(this$0);
    return o;
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver$PrivilegedInitSCOTestClass#run()Ljava/lang/Object;
  run(): unknown {
    deref(this.this$0).mSCORTETester = SCORTETester.new$S(deref(this.this$0).mEnvironmentVariable);
    return null;
  }
}

// @port java:org.adl.testsuite.rte.sco.SCORTEDriver$PrivilegedLogSetup
/** SCORTEDriver.PrivilegedLogSetup: sets the tester up for one SCO and validates it (which launches it). */
export class SCORTEDriver$PrivilegedLogSetup implements JavaPrivilegedAction<unknown> {
  static readonly $javaName: string = "org.adl.testsuite.rte.sco.SCORTEDriver$PrivilegedLogSetup";

  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver$PrivilegedLogSetup#this$0:Lorg/adl/testsuite/rte/sco/SCORTEDriver;
  this$0: SCORTEDriver | null = null;
  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver$PrivilegedLogSetup#mApplet:Ljava/applet/Applet;
  mApplet: JavaApplet | null = null;
  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver$PrivilegedLogSetup#scoDocument:Ljava/lang/String;
  scoDocument: string | null = null;

  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver$PrivilegedLogSetup#<init>(Lorg/adl/testsuite/rte/sco/SCORTEDriver;Ljava/applet/Applet;Ljava/lang/String;)V
  private init$OOS(this$0: SCORTEDriver | null, var2: JavaApplet | null, var3: string | null): void {
    this.this$0 = this$0;
    // super(): java.lang.Object; then the field initializer (javap 9-11).
    this.mApplet = null;
    this.mApplet = var2;
    this.scoDocument = var3;
  }
  static new$OOS(this$0: SCORTEDriver | null, var2: JavaApplet | null, var3: string | null): SCORTEDriver$PrivilegedLogSetup {
    const o = new SCORTEDriver$PrivilegedLogSetup();
    o.init$OOS(this$0, var2, var3);
    return o;
  }

  // @port java:org.adl.testsuite.rte.sco.SCORTEDriver$PrivilegedLogSetup#run()Ljava/lang/Object;
  run(): unknown {
    const d = deref(this.this$0);
    deref(d.mLogger).entering("SCORTEDriver.PrivilegedLogSetup", "run()");
    if (d.mSCORTETester === null) {
      d.initializeSCOTesterClass();
    }

    deref(d.mSCORTETester).setResourceType(SCORTEDriver.access$000(d));
    deref(d.mSCORTETester).initializeSCOTester(SCORTEDriver.access$100(d), this.scoDocument, d.mIsScoInContentPackage);
    deref(d.mSCORTETester).validateSCO(this.scoDocument, SCORTEDriver.access$200(d), SCORTEDriver.access$300(d));
    d.mScoCount++;
    deref(d.mLogger).exiting("SCORTEDriver.PrivilegedLogSetup", "run()");
    return null;
  }
}

registerClass(SCORTEDriver);
registerClass(SCORTEDriver$PrivilegedFileInput);
registerClass(SCORTEDriver$PrivilegedFileOutput);
registerClass(SCORTEDriver$PrivilegedInitSCOTestClass);
registerClass(SCORTEDriver$PrivilegedLogSetup);
