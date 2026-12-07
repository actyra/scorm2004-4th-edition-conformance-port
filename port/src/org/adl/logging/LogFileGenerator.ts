// @port java:org.adl.logging.LogFileGenerator
// Translated from port/decompiled/cfr/testsuiteutil/org/adl/logging/LogFileGenerator.java. Names a test's log
// file and makes its folder: <environment variable>\TestSuite\Logs\<log type>\<date time>-<test name>\, with
// the folder's util\ holding copies of the suite's images\ and xsl\ files.
//
// Kept as the original has them (the port's first version is bug for bug):
// - The four statics are shared by every instance: the first getLogName or setTestLogFolder fixes the folder
//   for all later ones, whatever their environment variable.
// - The error when images\ or xsl\ is missing names a css folder (and images), not xsl.
// - copy() leaves its input stream open when anything after the open throws (the output open, a read, a
//   write): only the end of the loop closes the two streams.
// - encode() keeps < > " | ? * and checkForHttpAndFtp keeps a name's ":" when it holds no separator, so a
//   test name can make a folder name Windows refuses (test/lib/memory-fs.ts, "Names Windows forbids").
// - createDateTimeString uses SimpleDateFormat("yyyy-MM-dd_kk.mm.ssS"): kk prints midnight as 24, and S is
//   the millisecond unpadded, so 05.1 is 1 ms and 05.100 is 100 ms.
import { Logger, sourceOf } from "../../../java/logging.ts";
import { JavaFile, JavaFileInputStream, JavaFileOutputStream } from "../../../java/io.ts";
import { JavaSimpleDateFormat } from "../../../java/SimpleDateFormat.ts";
import { JavaDate } from "../../../java/Date.ts";
import { javaReplaceAll } from "../../../java/regex.ts";
import { javaGetBytes, javaNewString } from "../../../java/charset.ts";
import { caught, deref, javaIntegerToString, javaSubstring, javaValueOf } from "../../../java/runtime.ts";
import { System } from "../../../java/system.ts";
import { registerClass } from "../../../java/classes.ts";
import { LaunchInfo } from "../testsuite/contentpackage/util/validator/LaunchInfo.ts";
import { VersionHandler } from "../testsuite/util/VersionHandler.ts";

const at = sourceOf("org.adl.logging.LogFileGenerator");

export class LogFileGenerator {
  static readonly $javaName: string = "org.adl.logging.LogFileGenerator";

  // @port java:org.adl.logging.LogFileGenerator#mTestLogFolder:Ljava/lang/String;
  private static mTestLogFolder: string | null = null;
  // @port java:org.adl.logging.LogFileGenerator#mTestFolderCreated:Z
  private static mTestFolderCreated: boolean = false;
  // @port java:org.adl.logging.LogFileGenerator#mTestFolderNameCreated:Z
  private static mTestFolderNameCreated: boolean = false;
  // @port java:org.adl.logging.LogFileGenerator#mMANIFEST_NAME:Ljava/lang/String;
  private static mMANIFEST_NAME: string | null = null;

  // @port java:org.adl.logging.LogFileGenerator#mDateTimeString:Ljava/lang/String;
  private mDateTimeString: string | null = null;
  // @port java:org.adl.logging.LogFileGenerator#mTestLogName:Ljava/lang/String;
  private mTestLogName: string | null = null;
  // @port java:org.adl.logging.LogFileGenerator#mEnvironmentVariable:Ljava/lang/String;
  private mEnvironmentVariable: string | null = null;
  // @port java:org.adl.logging.LogFileGenerator#mLogger:Ljava/util/logging/Logger;
  private mLogger: Logger | null = null;
  // @port java:org.adl.logging.LogFileGenerator#mLogType:Ljava/lang/String;
  private mLogType: string | null = null;
  // @port java:org.adl.logging.LogFileGenerator#mTestFileName:Ljava/lang/String;
  private mTestFileName: string | null = null;

  // @port java:org.adl.logging.LogFileGenerator#<clinit>()V
  static $clinit(): void {
    // Not in the class file's <clinit>: mTestLogFolder starts at the JVM default, restored here so that
    // reinitializeClasses() resets it as a fresh class loader would.
    LogFileGenerator.mTestLogFolder = null;
    LogFileGenerator.mTestFolderCreated = false;
    LogFileGenerator.mTestFolderNameCreated = false;
    LogFileGenerator.mMANIFEST_NAME = "Manifest";
  }

  /** The field initializer, which javac puts at the start of every constructor. */
  private fields(): void {
    this.mLogger = Logger.getLogger("org.adl.util.debug.testsuite");
  }

  // @port java:org.adl.logging.LogFileGenerator#<init>(Ljava/lang/String;)V
  private init$S(string: string | null): void {
    // super(): java.lang.Object
    this.fields();
    this.mEnvironmentVariable = string;
  }
  static new$S(string: string | null): LogFileGenerator {
    const o = new LogFileGenerator();
    o.init$S(string);
    return o;
  }

  // @port java:org.adl.logging.LogFileGenerator#<init>()V
  private init$(): void {
    // super(): java.lang.Object
    this.fields();
  }
  static new$(): LogFileGenerator {
    const o = new LogFileGenerator();
    o.init$();
    return o;
  }

  // @port java:org.adl.logging.LogFileGenerator#getLogName(Ljava/lang/String;Ljava/lang/String;Z)Ljava/lang/String;
  getLogName(string: string | null, string2: string | null, bl: boolean): string | null {
    deref(this.mLogger).entering("LogFileGenerator", "getLogName()");
    deref(this.mLogger).finest("iLogType is: " + javaValueOf(string) + "\tiTestFileName is: " + javaValueOf(string2) + "\tlogIsDetailed is: " + String(bl), at("getLogName"));
    this.mLogType = string;
    if (deref(LogFileGenerator.encode(string2, "UTF-16")) === string2) {
      this.mTestFileName = string2;
    } else if (deref(string) === "SCO") {
      this.mTestFileName = LaunchInfo.getInstance().getResourceID(string2);
      // null when the matching SCO was added with a null resource ID (LaunchInfo.addSCO keeps it as given).
      if (this.mTestFileName === null) {
        this.mTestFileName = "SCO";
      }
    } else {
      this.mTestFileName = LogFileGenerator.mMANIFEST_NAME;
    }
    let string3 = "";
    this.checkForHttpAndFtp();
    this.createDateTimeString();
    if (!LogFileGenerator.mTestFolderNameCreated) {
      this.createTestFolderName();
    }
    string3 = bl ? "_DetailedLog.xml" : "_SummaryLog.xml";
    this.mTestLogName = deref(string2) === "" ? javaValueOf(LogFileGenerator.mTestLogFolder) + javaValueOf(this.mDateTimeString) + "-" + javaValueOf(string) + string3 : javaValueOf(LogFileGenerator.mTestLogFolder) + javaValueOf(this.mDateTimeString) + "-" + javaValueOf(this.mTestFileName) + string3;
    this.createLogFile();
    deref(this.mLogger).finer("returning " + this.mTestLogName, at("getLogName"));
    deref(this.mLogger).exiting("LogFileGenerator", "getLogName()");
    return this.mTestLogName;
  }

  // @port java:org.adl.logging.LogFileGenerator#getTestLogFolder()Ljava/lang/String;
  getTestLogFolder(): string | null {
    return LogFileGenerator.mTestLogFolder;
  }

  // @port java:org.adl.logging.LogFileGenerator#setTestLogFolder(Ljava/lang/String;)V
  setTestLogFolder(string: string | null): void {
    deref(this.mLogger).entering("LogFileGenerator", "setTestLogFolder()");
    deref(this.mLogger).finer("setting mTestLogFolder to: " + javaValueOf(string), at("setTestLogFolder"));
    LogFileGenerator.mTestLogFolder = string;
    LogFileGenerator.mTestFolderNameCreated = true;
    LogFileGenerator.mTestFolderCreated = true;
    deref(this.mLogger).exiting("LogFileGenerator", "setTestLogFolder()");
  }

  // @port java:org.adl.logging.LogFileGenerator#createDateTimeString()V
  private createDateTimeString(): void {
    const simpleDateFormat = JavaSimpleDateFormat.new$S("yyyy-MM-dd_kk.mm.ssS");
    this.mDateTimeString = simpleDateFormat.format(JavaDate.new$());
  }

  // @port java:org.adl.logging.LogFileGenerator#createLogFile()V
  private createLogFile(): void {
    try {
      const file = new JavaFile(this.mTestLogName);
      const string = file.getParent();
      deref(this.mLogger).info("mTestLogName is: " + javaValueOf(this.mTestLogName), at("createLogFile"));
      if (!LogFileGenerator.mTestFolderCreated) {
        const file2 = new JavaFile(string);
        if (!file2.exists()) {
          file2.mkdirs();
          this.copyRequiredFiles();
        }
        LogFileGenerator.mTestFolderCreated = true;
      }
      // Dead in the original: the log name always has a parent (the folder name ends in a separator); File(String) throws only on null, exists and mkdirs only SecurityException (mkdirs catches the canonical path's IOException), listFiles is read only on folders isDirectory just found, and copy catches IOException, so nothing reaches this catch.
      /* node:coverage ignore next */
    } catch ($e) { const exception = caught($e, "Exception"); deref(this.mLogger).severe("Exception occurred in LogFileGenerator.createLogFile()\n" + exception.toString(), at("createLogFile")); System.out.println("Exception occurred in LogFileGenerator.createLogFile()\n" + exception.toString()); }
  }

  // @port java:org.adl.logging.LogFileGenerator#createTestFolderName()V
  private createTestFolderName(): void {
    LogFileGenerator.mTestLogFolder = javaValueOf(this.mEnvironmentVariable) + JavaFile.separator + javaValueOf(VersionHandler.getTestsuiteDirectory()) + JavaFile.separator + "Logs" + JavaFile.separator + javaValueOf(this.mLogType) + JavaFile.separator + javaValueOf(this.mDateTimeString) + "-" + javaValueOf(this.mTestFileName) + JavaFile.separator;
    deref(this.mLogger).finer("Test log folder is: " + LogFileGenerator.mTestLogFolder, at("createTestFolderName"));
    LogFileGenerator.mTestFolderNameCreated = true;
  }

  // @port java:org.adl.logging.LogFileGenerator#checkForHttpAndFtp()V
  private checkForHttpAndFtp(): void {
    if (deref(this.mTestFileName).indexOf("http:") !== -1 || deref(this.mTestFileName).indexOf("ftp:") !== -1) {
      if (deref(this.mTestFileName).indexOf(JavaFile.separatorChar) !== -1) {
        this.mTestFileName = javaSubstring(deref(this.mTestFileName), deref(this.mTestFileName).lastIndexOf(JavaFile.separatorChar) + 1, deref(this.mTestFileName).length);
      } else if (deref(this.mTestFileName).indexOf("/") !== -1) {
        this.mTestFileName = javaSubstring(deref(this.mTestFileName), deref(this.mTestFileName).lastIndexOf("/") + 1, deref(this.mTestFileName).length);
      }
    }
  }

  // @port java:org.adl.logging.LogFileGenerator#copyRequiredFiles()V
  private copyRequiredFiles(): void {
    deref(this.mLogger).entering("LogFileGenerator", "copyRequiredFiles()");
    const file = new JavaFile(javaValueOf(this.mEnvironmentVariable) + JavaFile.separator + javaValueOf(VersionHandler.getTestsuiteDirectory()) + JavaFile.separator + "xsl");
    const file2 = new JavaFile(javaValueOf(this.mEnvironmentVariable) + JavaFile.separator + javaValueOf(VersionHandler.getTestsuiteDirectory()) + JavaFile.separator + "images");
    if (file.isDirectory() && file2.isDirectory()) {
      let n: number;
      const file3 = new JavaFile(javaValueOf(LogFileGenerator.mTestLogFolder) + JavaFile.separator + "util");
      file3.mkdir();
      let fileArray = deref(file2.listFiles());
      for (n = 0; n < fileArray.length; ++n) {
        this.copy(fileArray[n], JavaFile.new$FS(file3, fileArray[n].getName()));
      }
      fileArray = deref(file.listFiles());
      for (n = 0; n < fileArray.length; ++n) {
        this.copy(fileArray[n], JavaFile.new$FS(file3, fileArray[n].getName()));
      }
    } else {
      deref(this.mLogger).severe("ERROR: Either css folder or images folder are not available. Please check the following two directories:\n\t" + javaValueOf(this.mEnvironmentVariable) + JavaFile.separator + javaValueOf(VersionHandler.getTestsuiteDirectory()) + JavaFile.separator + "css" + "\n\t" + javaValueOf(this.mEnvironmentVariable) + JavaFile.separator + javaValueOf(VersionHandler.getTestsuiteDirectory()) + JavaFile.separator + "images", at("copyRequiredFiles"));
      System.out.println("ERROR: Either css folder or images folder are not available. Please check the following two directories:\n\t" + javaValueOf(this.mEnvironmentVariable) + JavaFile.separator + javaValueOf(VersionHandler.getTestsuiteDirectory()) + JavaFile.separator + "css" + "\n\t" + javaValueOf(this.mEnvironmentVariable) + JavaFile.separator + javaValueOf(VersionHandler.getTestsuiteDirectory()) + JavaFile.separator + "images");
    }
    deref(this.mLogger).exiting("LogFileGenerator", "copyRequiredFiles()");
  }

  // @port java:org.adl.logging.LogFileGenerator#copy(Ljava/io/File;Ljava/io/File;)V
  private copy(file: JavaFile, file2: JavaFile): void {
    try {
      let n: number;
      const fileInputStream = JavaFileInputStream.new$File(file);
      const fileOutputStream = JavaFileOutputStream.new$File(file2);
      const byArray = new Uint8Array(1024);
      while ((n = fileInputStream.read$B(byArray)) > 0) {
        fileOutputStream.write$BII(byArray, 0, n);
      }
      fileInputStream.close();
      fileOutputStream.close();
    } catch ($e) {
      const iOException = caught($e, "IOException");
      deref(this.mLogger).severe("IOException occurred in LogFileGenerator.copy()\n" + iOException.toString(), at("copy"));
      System.out.println("IOException occurred in LogFileGenerator.copy()\n" + iOException.toString());
    }
  }

  // @port java:org.adl.logging.LogFileGenerator#encode(Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;
  static encode(string: string | null, string2: string | null): string | null {
    let string3: string = deref(string);
    const string4: string = deref(string2);
    let string5 = "";
    string3 = javaReplaceAll(string3, "%", "%25");
    string3 = javaReplaceAll(string3, "[{]", "%7B");
    string3 = javaReplaceAll(string3, "[}]", "%7D");
    string3 = javaReplaceAll(string3, "\\^", "%5E");
    string3 = javaReplaceAll(string3, "&", "%26");
    string3 = javaReplaceAll(string3, "`", "%60");
    string3 = javaReplaceAll(string3, "#", "%23");
    const n = string3.length;
    let c = 0;
    for (let i = 0; i < n; ++i) {
      const c2 = string3.charAt(i);
      c = c2.charCodeAt(0);
      string5 = c > 0x7f ? string5 + "%" + javaIntegerToString(c, 16) : string5 + c2;
    }
    try {
      const byArray = javaGetBytes(string5, string4);
      const string6 = javaNewString(byArray, string4);
      string5 = string6;
      return string5;
    } catch ($e) {
      caught($e, "UnsupportedEncodingException");
      return string;
    }
  }
}

registerClass(LogFileGenerator);
