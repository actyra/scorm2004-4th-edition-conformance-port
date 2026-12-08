// @port java:org.adl.testsuite.util.VersionHandler
// Translated from port/decompiled/cfr/testsuiteutil/org/adl/testsuite/util/VersionHandler.java (the same
// class is in util.jar, byte-identical decompiled text). Vineflower writes three of the statics as field
// initializers and the ternary as if/else, with the same order of assignments as javap's <clinit>. The
// version strings the logs and reports print. Every field is a private static assigned by the static
// initializer, in the order javap shows (SCORM_VERSION and TESTSUITE_VERSION first, from their
// declarations).
//
// VERSION_TYPE is decided once, when the class is initialized, from AuditorIndicator.ON (read with
// getstatic, not inlined). ON is a public static that code outside the class may assign, so the class is
// initialized on first use, as Java does it ($lazyInit, src/java/classes.ts): each static method and new$
// starts with initClass. Within the Test Suite's jars nothing assigns ON (grep over decompiled/cfr: the
// only other uses read it, in CTSEnvironmentVariable), so there it is always false and VERSION_TYPE "Self
// Test"; an embedder that sets ON before the first use gets "Auditor Test", as with the original.
import { AuditorIndicator } from "./AuditorIndicator.ts";
import { initClass, registerClass } from "../../../../java/classes.ts";

export class VersionHandler {
  static readonly $javaName: string = "org.adl.testsuite.util.VersionHandler";
  static readonly $lazyInit = true;

  // @port java:org.adl.testsuite.util.VersionHandler#SCORM_VERSION:Ljava/lang/String;
  private static SCORM_VERSION: string | null = null;
  // @port java:org.adl.testsuite.util.VersionHandler#TESTSUITE_VERSION:Ljava/lang/String;
  private static TESTSUITE_VERSION: string | null = null;
  // @port java:org.adl.testsuite.util.VersionHandler#VERSION_TYPE:Ljava/lang/String;
  private static VERSION_TYPE: string | null = null;
  // @port java:org.adl.testsuite.util.VersionHandler#TESTSUITE_DIR:Ljava/lang/String;
  private static TESTSUITE_DIR: string | null = null;
  // @port java:org.adl.testsuite.util.VersionHandler#CERT_STMT:Ljava/lang/String;
  private static CERT_STMT: string | null = null;
  // @port java:org.adl.testsuite.util.VersionHandler#CERT_STMT_UTIL:Ljava/lang/String;
  private static CERT_STMT_UTIL: string | null = null;

  // @port java:org.adl.testsuite.util.VersionHandler#<clinit>()V
  static $clinit(): void {
    VersionHandler.SCORM_VERSION = "2004 4<sup>th</sup> Edition";
    VersionHandler.TESTSUITE_VERSION = "Version 1.0";
    VersionHandler.TESTSUITE_DIR = "TestSuite";
    VersionHandler.CERT_STMT = "Successful outcome of this test does not constitute ADL Certification unless an ADL Certification Auditor conducted the test.";
    VersionHandler.CERT_STMT_UTIL = "Successful outcome of this test does not constitute ADL Certification.";
    VersionHandler.VERSION_TYPE = AuditorIndicator.ON ? "Auditor Test" : "Self Test";
  }

  // @port java:org.adl.testsuite.util.VersionHandler#<init>()V
  private init$(): void {
    // super(): java.lang.Object
  }
  static new$(): VersionHandler {
    initClass(VersionHandler);
    const o = new VersionHandler();
    o.init$();
    return o;
  }

  // @port java:org.adl.testsuite.util.VersionHandler#getSCORMVersion()Ljava/lang/String;
  static getSCORMVersion(): string | null {
    initClass(VersionHandler);
    return VersionHandler.SCORM_VERSION;
  }

  // @port java:org.adl.testsuite.util.VersionHandler#getTestsuiteVersion()Ljava/lang/String;
  static getTestsuiteVersion(): string | null {
    initClass(VersionHandler);
    return VersionHandler.TESTSUITE_VERSION;
  }

  // @port java:org.adl.testsuite.util.VersionHandler#getTestsuiteDirectory()Ljava/lang/String;
  static getTestsuiteDirectory(): string | null {
    initClass(VersionHandler);
    return VersionHandler.TESTSUITE_DIR;
  }

  // @port java:org.adl.testsuite.util.VersionHandler#getJarVersion()Ljava/lang/String;
  static getJarVersion(): string | null {
    initClass(VersionHandler);
    return VersionHandler.VERSION_TYPE;
  }

  // @port java:org.adl.testsuite.util.VersionHandler#getCertStmt()Ljava/lang/String;
  static getCertStmt(): string | null {
    initClass(VersionHandler);
    return VersionHandler.CERT_STMT;
  }

  // @port java:org.adl.testsuite.util.VersionHandler#getCertStmtUtil()Ljava/lang/String;
  static getCertStmtUtil(): string | null {
    initClass(VersionHandler);
    return VersionHandler.CERT_STMT_UTIL;
  }
}

registerClass(VersionHandler);
