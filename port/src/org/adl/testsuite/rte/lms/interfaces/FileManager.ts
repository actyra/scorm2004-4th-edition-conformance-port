// @port java:org.adl.testsuite.rte.lms.interfaces.FileManager
// Translated from port/decompiled/cfr/LMSTest/org/adl/testsuite/rte/lms/interfaces/FileManager.java
// (Vineflower's text is the same). A Java interface: its four abstract methods are a TypeScript interface,
// which has no run-time form. The LMS test's saved sessions go through it (LMSFileManager implements it).
export interface FileManager {
  // @port java:org.adl.testsuite.rte.lms.interfaces.FileManager#save(Ljava/lang/String;Ljava/lang/Object;)Z
  save(var1: string | null, var2: unknown): boolean;
  // @port java:org.adl.testsuite.rte.lms.interfaces.FileManager#load(Ljava/lang/String;)Ljava/lang/Object;
  load(var1: string | null): unknown;
  // @port java:org.adl.testsuite.rte.lms.interfaces.FileManager#getListOfSaves()Ljava/util/List;
  getListOfSaves(): unknown;
  // @port java:org.adl.testsuite.rte.lms.interfaces.FileManager#deleteObject(Ljava/lang/String;)Z
  deleteObject(var1: string | null): boolean;
}
