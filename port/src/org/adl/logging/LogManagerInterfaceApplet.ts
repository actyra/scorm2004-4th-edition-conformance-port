// @port java:org.adl.logging.LogManagerInterfaceApplet
// Translated from port/decompiled/vineflower/testsuiteutil/org/adl/logging/LogManagerInterfaceApplet.java, with
// its inner classes PrivilegedGetPath and PrivilegedSaveLog (each keeps its applet in this$0) and the empty
// LogManagerInterfaceApplet$1 (the synthetic constructor's marker), read beside javap -c -p of all four in
// testsuiteutil.jar (port/.tools/logapplet.javap.txt); the locals keep Vineflower's names.
//
// The log page's applet (TestSuite/Log.htm, LMSRTE/LMSControls.htm), registered as "logInterface": the other
// applets wait for it (SCORTEDriver.start). The page asks it for the titles and versions it shows, for the
// test home (getPath), and for what the environment report says about the operating system, the JRE and
// the browser (writeEnvInfo, into TestSubjectData). It saves the log: the page hands it the log's HTML and a
// file name (saveLogContentIE), then saveLog asks the page to run its saveLog() and shows a save dialog
// (src/java/swing.ts), and writes the HTML to the chosen folder.
//
// Kept as the original has them, and recorded in the golden (oracle/golden/log-applet.json):
// - saveLog before saveLogContentIE: the file name is null, and new File(null) throws NullPointerException
//   out of saveLog (outside both handlers), after the page's saveLog() ran and before any dialog.
// - The save always appends ".htm" to the typed name ("x.htm" is written as "x.htm.htm"), and builds the
//   path as the folder's absolute path, File.separator and the name, not through File.
// - A cancelled (or failed) dialog logs "Save command cancelled by user.\n", newline included.
// - A failing look and feel is logged as severe "Exception caught " and the exception; a failing write as
//   "Exception caught" and the exception with no space between. A write that fails after the file was made
//   leaves it made (FileWriter opens first).
// - saveLogContentNS only logs its entry; destroy does nothing.
import { registerClass } from "../../../java/classes.ts";
import { JavaApplet } from "../../../java/applet.ts";
import { JavaFileWriter } from "../../../java/chario.ts";
import { JavaFile } from "../../../java/io.ts";
import { JSObject } from "../../../java/JSObject.ts";
import { Logger, sourceOf } from "../../../java/logging.ts";
import { caught, deref } from "../../../java/runtime.ts";
import { javaDoPrivileged, type JavaPrivilegedAction } from "../../../java/security.ts";
import { JavaJFileChooser, JavaUIManager } from "../../../java/swing.ts";
import { AppletList } from "../testsuite/util/AppletList.ts";
import { CTSEnvironmentVariable } from "../testsuite/util/CTSEnvironmentVariable.ts";
import { TestSubjectData } from "../testsuite/util/TestSubjectData.ts";
import { VersionHandler } from "../testsuite/util/VersionHandler.ts";
import { Messages } from "../util/Messages.ts";
import { SupportVerifier } from "../util/support/SupportVerifier.ts";
import { LoggingMessages } from "./LoggingMessages.ts";
import { UIMessageProcessor } from "./UIMessageProcessor.ts";

/** Logger.info and severe infer their source: PrivilegedSaveLog's run(). */
const saveAt = sourceOf("org.adl.logging.LogManagerInterfaceApplet$PrivilegedSaveLog");

export class LogManagerInterfaceApplet extends JavaApplet {
  static override readonly $javaName: string = "org.adl.logging.LogManagerInterfaceApplet";

  // @port java:org.adl.logging.LogManagerInterfaceApplet#mLogger:Ljava/util/logging/Logger;
  mLogger: Logger | null = null;
  // @port java:org.adl.logging.LogManagerInterfaceApplet#mJsroot:Lnetscape/javascript/JSObject;
  mJsroot: JSObject | null = null;
  // @port java:org.adl.logging.LogManagerInterfaceApplet#mHTMLContent:Ljava/lang/String;
  mHTMLContent: string | null = null;
  // @port java:org.adl.logging.LogManagerInterfaceApplet#mLogTime:Ljava/lang/String;
  mLogTime: string | null = null;
  // @port java:org.adl.logging.LogManagerInterfaceApplet#mUIMP:Lorg/adl/logging/UIMessageProcessor;
  private mUIMP: UIMessageProcessor | null = null;

  // @port java:org.adl.logging.LogManagerInterfaceApplet#<init>()V
  protected init$(): void {
    // super(): java.applet.Applet, which keeps nothing here; then the field initializer (javap 4-10).
    this.mLogger = Logger.getLogger("org.adl.util.debug.testsuite");
  }
  static override new$(): LogManagerInterfaceApplet {
    const o = new LogManagerInterfaceApplet();
    o.init$();
    return o;
  }

  // @port java:org.adl.logging.LogManagerInterfaceApplet#init()V
  init(): void {
    deref(this.mLogger).entering("LogManagerInterfaceApplet", "init()");
    AppletList.register("logInterface", this);
    this.mJsroot = JSObject.getWindow(this);
    this.mUIMP = UIMessageProcessor.new$();
  }

  // @port java:org.adl.logging.LogManagerInterfaceApplet#getAppletInfo()Ljava/lang/String;
  getAppletInfo(): string | null {
    return "Title: LogManagerInterfaceApplet \nAuthor: ADLI Project, CTC \nName: logInterface \nThe LogManagerInterfaceApplet is for connecting to the Summary Log. This provides an ability to send messages to the Summary Log and allows the log to be saved.";
  }

  // @port java:org.adl.logging.LogManagerInterfaceApplet#saveLog()V
  saveLog(): void {
    // @port-inlined java:org.adl.logging.LogManagerInterfaceApplet$PrivilegedSaveLog#<init>(Lorg/adl/logging/LogManagerInterfaceApplet;Lorg/adl/logging/LogManagerInterfaceApplet$1;)V -> new$O (the synthetic constructor, given a null LogManagerInterfaceApplet$1, only calls the private one)
    const var1 = LogManagerInterfaceApplet$PrivilegedSaveLog.new$O(this);
    javaDoPrivileged(var1);
  }

  // @port java:org.adl.logging.LogManagerInterfaceApplet#destroy()V
  destroy(): void {}

  // @port java:org.adl.logging.LogManagerInterfaceApplet#saveLogContentIE(Ljava/lang/String;Ljava/lang/String;)V
  saveLogContentIE(var1: string | null, var2: string | null): void {
    deref(this.mLogger).entering("LogManagerInterfaceApplet", "saveLogContentIE(String, String)");
    this.mHTMLContent = Messages.unNull(var1);
    this.mLogTime = Messages.unNull(var2);
  }

  // @port java:org.adl.logging.LogManagerInterfaceApplet#saveLogContentNS(Ljava/lang/String;)V
  saveLogContentNS(_var1: string | null): void {
    deref(this.mLogger).entering("LogManagerInterfaceApplet", "saveLogContentNS(String)");
  }

  // @port java:org.adl.logging.LogManagerInterfaceApplet#getPath()Ljava/lang/String;
  getPath(): string | null {
    const var1 = LogManagerInterfaceApplet$PrivilegedGetPath.new$O(this);
    javaDoPrivileged(var1);
    return var1.mPath;
  }

  // @port java:org.adl.logging.LogManagerInterfaceApplet#getSCORMVersion()Ljava/lang/String;
  getSCORMVersion(): string | null {
    return VersionHandler.getSCORMVersion();
  }

  // @port java:org.adl.logging.LogManagerInterfaceApplet#getTestsuiteVersion()Ljava/lang/String;
  getTestsuiteVersion(): string | null {
    return VersionHandler.getTestsuiteVersion();
  }

  // @port java:org.adl.logging.LogManagerInterfaceApplet#getJarVersion()Ljava/lang/String;
  getJarVersion(): string | null {
    return VersionHandler.getJarVersion();
  }

  // @port java:org.adl.logging.LogManagerInterfaceApplet#verifyJRESupportBoolean()Z
  verifyJRESupportBoolean(): boolean {
    const var1 = SupportVerifier.new$();
    return var1.verifyJRESupportBoolean$();
  }

  // @port java:org.adl.logging.LogManagerInterfaceApplet#verifyOSSupportBoolean()Z
  verifyOSSupportBoolean(): boolean {
    const var1 = SupportVerifier.new$();
    return var1.verifyOSSupportBoolean();
  }

  // @port java:org.adl.logging.LogManagerInterfaceApplet#getCurrentOS()Ljava/lang/String;
  getCurrentOS(): string | null {
    const var1 = SupportVerifier.new$();
    return var1.getCurrentOS();
  }

  // @port java:org.adl.logging.LogManagerInterfaceApplet#getCurrentJRE()Ljava/lang/String;
  getCurrentJRE(): string | null {
    const var1 = SupportVerifier.new$();
    return var1.getCurrentJRE();
  }

  // @port java:org.adl.logging.LogManagerInterfaceApplet#getADLTitle()Ljava/lang/String;
  getADLTitle(): string | null {
    return LoggingMessages.getString$S("LogManagerInterfaceApplet.ADLTitle");
  }

  // @port java:org.adl.logging.LogManagerInterfaceApplet#getSCORMTitle()Ljava/lang/String;
  getSCORMTitle(): string | null {
    return LoggingMessages.getString$SS("LogManagerInterfaceApplet.SCORMTitle", this.getSCORMVersion());
  }

  // @port java:org.adl.logging.LogManagerInterfaceApplet#getTSTitle()Ljava/lang/String;
  getTSTitle(): string | null {
    return LoggingMessages.getString$SS("LogManagerInterfaceApplet.TSTitle", this.getTestsuiteVersion());
  }

  // @port java:org.adl.logging.LogManagerInterfaceApplet#getTestLogTitle()Ljava/lang/String;
  getTestLogTitle(): string | null {
    return LoggingMessages.getString$SS("LogManagerInterfaceApplet.TestLogTitle", this.getJarVersion());
  }

  // @port java:org.adl.logging.LogManagerInterfaceApplet#writeEnvInfo(Ljava/lang/String;Ljava/lang/String;Z)V
  writeEnvInfo(var1: string | null, var2: string | null, var3: boolean): void {
    if (this.verifyOSSupportBoolean()) {
      deref(TestSubjectData.getInstance()).setCurrentOS(LoggingMessages.getString$SS("LogManagerInterfaceApplet.OSGood", this.getCurrentOS()));
      deref(TestSubjectData.getInstance()).setOSMsgType(13);
    } else {
      deref(TestSubjectData.getInstance()).setCurrentOS(LoggingMessages.getString$SS("LogManagerInterfaceApplet.OSBad", this.getCurrentOS()));
      deref(TestSubjectData.getInstance()).setOSMsgType(13);
    }

    if (this.verifyJRESupportBoolean()) {
      deref(TestSubjectData.getInstance()).setCurrentJRE(LoggingMessages.getString$SS("LogManagerInterfaceApplet.JREGood", this.getCurrentJRE()));
      deref(TestSubjectData.getInstance()).setJREMsgType(13);
    } else {
      deref(TestSubjectData.getInstance()).setCurrentJRE(LoggingMessages.getString$SS("LogManagerInterfaceApplet.JREBad", this.getCurrentJRE()));
      deref(TestSubjectData.getInstance()).setJREMsgType(13);
    }

    if (var3) {
      deref(TestSubjectData.getInstance()).setCurrentBrowser(LoggingMessages.getString$SSS("LogManagerInterfaceApplet.BrowGood", Messages.unNull(var2), Messages.unNull(var1)));
      deref(TestSubjectData.getInstance()).setBrowMsgType(13);
    } else {
      deref(TestSubjectData.getInstance()).setCurrentBrowser(LoggingMessages.getString$SSS("LogManagerInterfaceApplet.BrowBad", Messages.unNull(var2), Messages.unNull(var1)));
      deref(TestSubjectData.getInstance()).setBrowMsgType(13);
    }
  }
}

// @port java:org.adl.logging.LogManagerInterfaceApplet$1
/**
 * LogManagerInterfaceApplet$1: an empty class javac made as the extra parameter type of PrivilegedSaveLog's
 * synthetic constructor (the private constructor's access path). It has no members; nothing makes one.
 */
export class LogManagerInterfaceApplet$1 {
  static readonly $javaName: string = "org.adl.logging.LogManagerInterfaceApplet$1";
}

// @port java:org.adl.logging.LogManagerInterfaceApplet$PrivilegedGetPath
/** LogManagerInterfaceApplet.PrivilegedGetPath: the test home (CTSEnvironmentVariable), inside doPrivileged. */
export class LogManagerInterfaceApplet$PrivilegedGetPath implements JavaPrivilegedAction<unknown> {
  static readonly $javaName: string = "org.adl.logging.LogManagerInterfaceApplet$PrivilegedGetPath";

  // @port java:org.adl.logging.LogManagerInterfaceApplet$PrivilegedGetPath#mPath:Ljava/lang/String;
  mPath: string | null = null;
  // @port java:org.adl.logging.LogManagerInterfaceApplet$PrivilegedGetPath#this$0:Lorg/adl/logging/LogManagerInterfaceApplet;
  this$0: LogManagerInterfaceApplet | null = null;

  // @port java:org.adl.logging.LogManagerInterfaceApplet$PrivilegedGetPath#<init>(Lorg/adl/logging/LogManagerInterfaceApplet;)V
  private init$O(this$0: LogManagerInterfaceApplet | null): void {
    this.this$0 = this$0;
    // super(): java.lang.Object; then the field initializer (javap 9-12).
    this.mPath = "";
  }
  static new$O(this$0: LogManagerInterfaceApplet | null): LogManagerInterfaceApplet$PrivilegedGetPath {
    const o = new LogManagerInterfaceApplet$PrivilegedGetPath();
    o.init$O(this$0);
    return o;
  }

  // @port java:org.adl.logging.LogManagerInterfaceApplet$PrivilegedGetPath#run()Ljava/lang/Object;
  run(): unknown {
    try {
      this.mPath = CTSEnvironmentVariable.getCTSEnvironmentVariable();
    } catch ($e) {
      const var1 = caught($e, "Exception");
      var1.printStackTrace();
    }

    return null;
  }
}

// @port java:org.adl.logging.LogManagerInterfaceApplet$PrivilegedSaveLog
/** LogManagerInterfaceApplet.PrivilegedSaveLog: the save dialog and the write, inside doPrivileged. */
export class LogManagerInterfaceApplet$PrivilegedSaveLog implements JavaPrivilegedAction<unknown> {
  static readonly $javaName: string = "org.adl.logging.LogManagerInterfaceApplet$PrivilegedSaveLog";

  // @port java:org.adl.logging.LogManagerInterfaceApplet$PrivilegedSaveLog#this$0:Lorg/adl/logging/LogManagerInterfaceApplet;
  this$0: LogManagerInterfaceApplet | null = null;

  // @port java:org.adl.logging.LogManagerInterfaceApplet$PrivilegedSaveLog#<init>(Lorg/adl/logging/LogManagerInterfaceApplet;)V
  private init$O(this$0: LogManagerInterfaceApplet | null): void {
    this.this$0 = this$0;
    // super(): java.lang.Object
  }
  static new$O(this$0: LogManagerInterfaceApplet | null): LogManagerInterfaceApplet$PrivilegedSaveLog {
    const o = new LogManagerInterfaceApplet$PrivilegedSaveLog();
    o.init$O(this$0);
    return o;
  }

  // @port java:org.adl.logging.LogManagerInterfaceApplet$PrivilegedSaveLog#run()Ljava/lang/Object;
  run(): unknown {
    try {
      JavaUIManager.setLookAndFeel(JavaUIManager.getSystemLookAndFeelClassName());
    } catch ($e) {
      const var1 = caught($e, "Exception");
      deref(deref(this.this$0).mLogger).severe("Exception caught " + var1, saveAt("run"));
    }

    deref(deref(this.this$0).mJsroot).eval("saveLog()");
    const var1 = JavaJFileChooser.new$();
    const var2 = new JavaFile(deref(this.this$0).mLogTime);
    var1.setSelectedFile(var2);
    const var3 = var1.showSaveDialog(this.this$0);
    if (var3 === 0) {
      const var4 = var1.getCurrentDirectory();
      deref(deref(this.this$0).mLogger).info("Current Directory: " + deref(var4).getName(), saveAt("run"));
      const var5 = var1.getSelectedFile();
      deref(deref(this.this$0).mLogger).info("Selected File: " + deref(var5).getName(), saveAt("run"));
      const var6 = deref(var4).getAbsolutePath();
      deref(deref(this.this$0).mLogger).info("Path: " + var6, saveAt("run"));
      const var7 = var6 + JavaFile.separator + deref(var5).getName();
      deref(deref(this.this$0).mLogger).info("Saving: " + var7, saveAt("run"));

      try {
        const var8 = new JavaFile(var7 + ".htm");
        const var9 = JavaFileWriter.new$File(var8);
        var9.write$S(deref(this.this$0).mHTMLContent);
        var9.close();
      } catch ($e) {
        const var10 = caught($e, "Exception");
        deref(deref(this.this$0).mLogger).severe("Exception caught" + var10, saveAt("run"));
      }
    } else {
      deref(deref(this.this$0).mLogger).info("Save command cancelled by user.\n", saveAt("run"));
    }

    return null;
  }
}

registerClass(LogManagerInterfaceApplet);
registerClass(LogManagerInterfaceApplet$1);
registerClass(LogManagerInterfaceApplet$PrivilegedGetPath);
registerClass(LogManagerInterfaceApplet$PrivilegedSaveLog);
