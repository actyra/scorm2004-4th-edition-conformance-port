// @port java:org.adl.testsuite.rte.lms.interfaces.Initializer
// Translated from port/decompiled/cfr/LMSTest/org/adl/testsuite/rte/lms/interfaces/Initializer.java
// (Vineflower's text is the same). A Java interface: its abstract methods are a TypeScript interface, which
// has no run-time form. LMSTestInitializer implements it. startNewTest and startSavedTest carry their
// signatures in their names because a class in the same family has other overloads (ledger/ts-names.json).
export interface Initializer {
  // @port java:org.adl.testsuite.rte.lms.interfaces.Initializer#checkEnvironmentInfo()V
  checkEnvironmentInfo(): void;
  // @port java:org.adl.testsuite.rte.lms.interfaces.Initializer#setTestingInfo(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)V
  setTestingInfo(var1: string | null, var2: string | null, var3: string | null): void;
  // @port java:org.adl.testsuite.rte.lms.interfaces.Initializer#getListOfSaves()Ljava/util/List;
  getListOfSaves(): unknown;
  // @port java:org.adl.testsuite.rte.lms.interfaces.Initializer#getTestPackages()Ljava/util/List;
  getTestPackages(): unknown;
  // @port java:org.adl.testsuite.rte.lms.interfaces.Initializer#setChosenTestPackages(Ljava/util/List;)V
  setChosenTestPackages(var1: unknown): void;
  // @port java:org.adl.testsuite.rte.lms.interfaces.Initializer#apiIsChosen()Z
  apiIsChosen(): boolean;
  // @port java:org.adl.testsuite.rte.lms.interfaces.Initializer#dmiIsChosen()Z
  dmiIsChosen(): boolean;
  // @port java:org.adl.testsuite.rte.lms.interfaces.Initializer#setLearnerIDInfo(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)V
  setLearnerIDInfo(var1: string | null, var2: string | null, var3: string | null, var4: string | null): void;
  // @port java:org.adl.testsuite.rte.lms.interfaces.Initializer#setL1EnrollSuccess(Z)V
  setL1EnrollSuccess(var1: boolean): void;
  // @port java:org.adl.testsuite.rte.lms.interfaces.Initializer#setL2EnrollSuccess(Z)V
  setL2EnrollSuccess(var1: boolean): void;
  // @port java:org.adl.testsuite.rte.lms.interfaces.Initializer#getL1Name()Ljava/lang/String;
  getL1Name(): string | null;
  // @port java:org.adl.testsuite.rte.lms.interfaces.Initializer#getL2Name()Ljava/lang/String;
  getL2Name(): string | null;
  // @port java:org.adl.testsuite.rte.lms.interfaces.Initializer#getADLTitle()Ljava/lang/String;
  getADLTitle(): string | null;
  // @port java:org.adl.testsuite.rte.lms.interfaces.Initializer#getCTSName()Ljava/lang/String;
  getCTSName(): string | null;
  // @port java:org.adl.testsuite.rte.lms.interfaces.Initializer#getCTSVersion()Ljava/lang/String;
  getCTSVersion(): string | null;
  // @port java:org.adl.testsuite.rte.lms.interfaces.Initializer#getTestName()Ljava/lang/String;
  getTestName(): string | null;
  // @port java:org.adl.testsuite.rte.lms.interfaces.Initializer#getSelfAuditor()Ljava/lang/String;
  getSelfAuditor(): string | null;
  // @port java:org.adl.testsuite.rte.lms.interfaces.Initializer#startNewTest(Ljava/lang/String;)V
  startNewTest$S(var1: string | null): void;
  // @port java:org.adl.testsuite.rte.lms.interfaces.Initializer#startSavedTest(Ljava/lang/String;Ljava/lang/String;)Z
  startSavedTest$SS(var1: string | null, var2: string | null): boolean;
}
