// @port java:org.adl.testsuite.rte.lms.util.LMSInfo
// Translated from port/decompiled/cfr/LMSTest/org/adl/testsuite/rte/lms/util/LMSInfo.java (Vineflower agrees),
// with its inner class LMSInfo$PrivilegedReadFile (it keeps its LMSInfo in this$0). javap -c -p of both
// classes in LMSTest.jar read beside it on 2026-12-07: the constructor sets the fields in declaration order
// (the six String constants and mHashName by putfield, mLogger by Logger.getLogger, then mAvailableTestCases
// by getTCHash, which logs through mLogger); getTCHash logs its "exiting" record before the doPrivileged call
// it names; run()'s three handlers cover the whole try (ClassNotFoundException, IOException, Exception).
//
// The LMS test applet's information about the Test Suite, as a shared instance: its titles, and the test
// cases, read once from the serialized HashMap LMSTestCases.obj beside the class in the jar (package name ->
// LMSTestCase; src/java/ObjectInputStream.ts reads it). The constants are instance fields in the original
// (private final, not static); mLogger and mHashName are protected, so the package may read them; they are
// public here.
//
// Kept as the original has them, and recorded in the golden (oracle/golden/lms-info.json):
// - getTestCase hands out the map's own LMSTestCase, after resetState(): the same object every time, so a
//   caller's progress through it is lost at the next getTestCase of that name. An unknown name is a
//   NullPointerException.
// - getTestPackageNames lists the names in the HashMap's iteration order (JavaHashMap.fromStream; a profile
//   site, java-profile-sites.md S1).
// - getCTSHome returns the name of the environment variable, not its value.
// Dead in the original (each marked where it stands): the three handlers in run(), which only a missing or
// unreadable LMSTestCases.obj could reach, and loadMapAbsolutely, which getTCHash calls only when run()
// returned null; its FileInputStream(String) is not ported and throws a plain Error in its place. The
// resource is carried, and the replay reads it whole.
import { LMSTestCase } from "../testcase/LMSTestCase.ts";
import { javaClassGetResourceAsStream } from "../../../../../../java/ClassLoader.ts";
import { JavaArrayList } from "../../../../../../java/collections.ts";
import { registerClass } from "../../../../../../java/classes.ts";
import { JavaHashMap } from "../../../../../../java/HashMap.ts";
import { Logger, sourceOf } from "../../../../../../java/logging.ts";
import { JavaObjectInputStream } from "../../../../../../java/ObjectInputStream.ts";
import { JavaFile } from "../../../../../../java/io.ts";
import { caught, deref, isJava, javaCheckCast } from "../../../../../../java/runtime.ts";
import { EnvironmentVariable } from "../../../../util/EnvironmentVariable.ts";
import { javaDoPrivileged } from "../../../../../../java/security.ts";

const isLMSTestCase = (v: unknown): v is LMSTestCase => v instanceof LMSTestCase;
const isHashMap = (v: unknown): v is JavaHashMap<unknown, unknown> => v instanceof JavaHashMap;
/** Logger.severe(String) infers its source: LMSInfo$PrivilegedReadFile.run. */
const at = sourceOf("org.adl.testsuite.rte.lms.util.LMSInfo$PrivilegedReadFile");

export class LMSInfo {
  static readonly $javaName: string = "org.adl.testsuite.rte.lms.util.LMSInfo";

  // @port java:org.adl.testsuite.rte.lms.util.LMSInfo#mCTSHome:Ljava/lang/String;
  private mCTSHome: string | null = null;
  // @port java:org.adl.testsuite.rte.lms.util.LMSInfo#mADLTitle:Ljava/lang/String;
  private mADLTitle: string | null = null;
  // @port java:org.adl.testsuite.rte.lms.util.LMSInfo#mCTSName:Ljava/lang/String;
  private mCTSName: string | null = null;
  // @port java:org.adl.testsuite.rte.lms.util.LMSInfo#mCTSVersion:Ljava/lang/String;
  private mCTSVersion: string | null = null;
  // @port java:org.adl.testsuite.rte.lms.util.LMSInfo#mTestName:Ljava/lang/String;
  private mTestName: string | null = null;
  // @port java:org.adl.testsuite.rte.lms.util.LMSInfo#mLogger:Ljava/util/logging/Logger;
  mLogger: Logger | null = null;
  // @port java:org.adl.testsuite.rte.lms.util.LMSInfo#mSelfAuditor:Ljava/lang/String;
  private mSelfAuditor: string | null = null;
  // @port java:org.adl.testsuite.rte.lms.util.LMSInfo#mHashName:Ljava/lang/String;
  mHashName: string | null = null;
  // @port java:org.adl.testsuite.rte.lms.util.LMSInfo#mAvailableTestCases:Ljava/util/Map;
  private mAvailableTestCases: JavaHashMap<unknown, unknown> | null = null;
  // @port java:org.adl.testsuite.rte.lms.util.LMSInfo#instance:Lorg/adl/testsuite/rte/lms/util/LMSInfo;
  private static instance: LMSInfo | null = null;

  /** No <clinit>: the static field's default, restored when the replay reinitializes classes. */
  static $clinit(): void {
    LMSInfo.instance = null;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSInfo#<init>()V
  private init$(): void {
    // super(): java.lang.Object
    this.mCTSHome = "SCORM4ED_TS10ST_HOME";
    this.mADLTitle = "Advanced Distributed Learning (ADL)";
    this.mCTSName = "SCORM 2004 4<sup>th</sup> Edition Test Suite";
    this.mCTSVersion = "Version 1.0";
    this.mTestName = "LMS Compliance Test";
    this.mLogger = Logger.getLogger("org.adl.util.debug.testsuite");
    this.mSelfAuditor = "Self Test";
    this.mHashName = "LMSTestCases.obj";
    this.mAvailableTestCases = this.getTCHash();
  }
  private static new$(): LMSInfo {
    const o = new LMSInfo();
    o.init$();
    return o;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSInfo#getInstance()Lorg/adl/testsuite/rte/lms/util/LMSInfo;
  static getInstance(): LMSInfo {
    if (LMSInfo.instance === null) {
      LMSInfo.instance = LMSInfo.new$();
    }
    return LMSInfo.instance;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSInfo#getTestCase(Ljava/lang/String;)Lorg/adl/testsuite/rte/lms/testcase/LMSTestCase;
  getTestCase(string: string | null): LMSTestCase | null {
    const lMSTestCase = javaCheckCast(deref(this.mAvailableTestCases).get(string), isLMSTestCase, "org.adl.testsuite.rte.lms.testcase.LMSTestCase");
    deref(lMSTestCase).resetState();
    return lMSTestCase;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSInfo#getTestPackageNames()Ljava/util/List;
  getTestPackageNames(): JavaArrayList<unknown> {
    return JavaArrayList.fromCollection(deref(this.mAvailableTestCases).keys());
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSInfo#getCTSHome()Ljava/lang/String;
  getCTSHome(): string {
    return "SCORM4ED_TS10ST_HOME";
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSInfo#getADLTitle()Ljava/lang/String;
  getADLTitle(): string {
    return "Advanced Distributed Learning (ADL)";
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSInfo#getCTSName()Ljava/lang/String;
  getCTSName(): string {
    return "SCORM 2004 4<sup>th</sup> Edition Test Suite";
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSInfo#getCTSVersion()Ljava/lang/String;
  getCTSVersion(): string {
    return "Version 1.0";
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSInfo#getNumOfTestCases()I
  getNumOfTestCases(): number {
    return deref(this.mAvailableTestCases).size();
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSInfo#getSelfAuditor()Ljava/lang/String;
  getSelfAuditor(): string {
    return "Self Test";
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSInfo#getTestName()Ljava/lang/String;
  getTestName(): string {
    return "LMS Compliance Test";
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSInfo#getTCHash()Ljava/util/HashMap;
  private getTCHash(): JavaHashMap<unknown, unknown> | null {
    deref(this.mLogger).entering("LMSInfo", "getTCHash()");
    const privilegedReadFile = LMSInfo$PrivilegedReadFile.new$O(this);
    deref(this.mLogger).exiting("LMSInfo", "getTCHash():right after call to AccessController method");
    let map = javaCheckCast(javaDoPrivileged(privilegedReadFile), isHashMap, "java.util.HashMap");
    // Dead in the original: run() returns null only when reading the jar's own LMSTestCases.obj fails, and it reads whole (the replay).
    /* node:coverage ignore next */
    if (map === null) { map = javaCheckCast(this.loadMapAbsolutely(), isHashMap, "java.util.HashMap"); }
    return map;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSInfo#loadMapAbsolutely()Ljava/util/Map;
  // Dead in the original: getTCHash's only call, reached when run() returned null (above). new FileInputStream(String) is not ported: in its place the try throws a plain Error, which the handlers rethrow.
  /* node:coverage ignore next */
  private loadMapAbsolutely(): JavaHashMap<unknown, unknown> | null { let hashMap: JavaHashMap<unknown, unknown> | null; const c = JavaFile.separatorChar; void c; const string = String(EnvironmentVariable.getValue("CC_HOME1_3")) + JavaFile.separatorChar + "software_development" + JavaFile.separatorChar + "build" + JavaFile.separatorChar + "classes" + JavaFile.separatorChar + "org" + JavaFile.separatorChar + "adl" + JavaFile.separatorChar + "testsuite" + JavaFile.separatorChar + "rte" + JavaFile.separatorChar + "lms" + JavaFile.separatorChar + "util" + JavaFile.separatorChar + "LMSTestCases.obj"; try { throw new Error("FileInputStream(String) is not supported by the port (LMSInfo.loadMapAbsolutely: " + string + ")"); } catch ($e) { if (isJava($e, "IOException")) { hashMap = null; } else { caught($e, "ClassNotFoundException"); hashMap = null; } } return hashMap; }
}

// @port java:org.adl.testsuite.rte.lms.util.LMSInfo$PrivilegedReadFile
/** LMSInfo.PrivilegedReadFile: a PrivilegedAction that reads LMSTestCases.obj beside its class in the jar. */
export class LMSInfo$PrivilegedReadFile {
  static readonly $javaName: string = "org.adl.testsuite.rte.lms.util.LMSInfo$PrivilegedReadFile";

  // @port java:org.adl.testsuite.rte.lms.util.LMSInfo$PrivilegedReadFile#this$0:Lorg/adl/testsuite/rte/lms/util/LMSInfo;
  this$0: LMSInfo | null = null;

  // @port java:org.adl.testsuite.rte.lms.util.LMSInfo$PrivilegedReadFile#<init>(Lorg/adl/testsuite/rte/lms/util/LMSInfo;)V
  private init$O(this$0: LMSInfo | null): void {
    this.this$0 = this$0;
    // super(): java.lang.Object
  }
  static new$O(this$0: LMSInfo | null): LMSInfo$PrivilegedReadFile {
    const o = new LMSInfo$PrivilegedReadFile();
    o.init$O(this$0);
    return o;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSInfo$PrivilegedReadFile#run()Ljava/lang/Object;
  run(): unknown {
    try {
      const inputStream = javaClassGetResourceAsStream(LMSInfo$PrivilegedReadFile.$javaName, "LMSTestCases.obj");
      const objectInputStream = JavaObjectInputStream.new$O(inputStream);
      return objectInputStream.readObject();
      // Dead in the original: LMSTestCases.obj is in the jar beside the class and reads whole (the replay), so no handler runs.
      /* node:coverage ignore next */
    } catch ($e) { const log = deref(deref(this.this$0).mLogger); if (isJava($e, "ClassNotFoundException")) { log.severe("ClassNotFoundException occurred in LMSInfo.PrivilegedReadFile.run()", at("run")); return null; } else if (isJava($e, "IOException")) { log.severe("IOException occurred in LMSInfo.PrivilegedReadFile.run()", at("run")); return null; } else if (isJava($e, "Exception")) { log.severe("Some kind of Exception occurred in LMSInfo.PrivilegedReadFile.run()", at("run")); return null; } throw $e; }
  }
}

registerClass(LMSInfo);
registerClass(LMSInfo$PrivilegedReadFile);
