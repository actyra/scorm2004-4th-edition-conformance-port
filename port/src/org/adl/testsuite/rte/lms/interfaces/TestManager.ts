// @port java:org.adl.testsuite.rte.lms.interfaces.TestManager
// Translated from port/decompiled/cfr/LMSTest/org/adl/testsuite/rte/lms/interfaces/TestManager.java
// (Vineflower's text is the same). A Java interface: its abstract methods are a TypeScript interface, which
// has no run-time form. LMSTestManager implements it.
import type { Command } from "../util/Command.ts";
import type { Results } from "../util/Results.ts";

export interface TestManager {
  // @port java:org.adl.testsuite.rte.lms.interfaces.TestManager#evaluateResults(Lorg/adl/testsuite/rte/lms/util/Results;)Z
  evaluateResults(var1: Results | null): boolean;
  // @port java:org.adl.testsuite.rte.lms.interfaces.TestManager#evaluateCorrectTCLaunch(Ljava/lang/String;)Z
  evaluateCorrectTCLaunch(var1: string | null): boolean;
  // @port java:org.adl.testsuite.rte.lms.interfaces.TestManager#evaluateCorrectActivityLaunch(Ljava/lang/String;)Z
  evaluateCorrectActivityLaunch(var1: string | null): boolean;
  // @port java:org.adl.testsuite.rte.lms.interfaces.TestManager#evaluateUIQuestions(Ljava/lang/String;)Z
  evaluateUIQuestions(var1: string | null): boolean;
  // @port java:org.adl.testsuite.rte.lms.interfaces.TestManager#getInstructions()Ljava/lang/String;
  getInstructions(): string | null;
  // @port java:org.adl.testsuite.rte.lms.interfaces.TestManager#getUIQuestions()Ljava/lang/String;
  getUIQuestions(): string | null;
  // @port java:org.adl.testsuite.rte.lms.interfaces.TestManager#getCurrentUserInstructions()Ljava/lang/String;
  getCurrentUserInstructions(): string | null;
  // @port java:org.adl.testsuite.rte.lms.interfaces.TestManager#getCommands()Lorg/adl/testsuite/rte/lms/util/Command;
  getCommands(): Command | null;
  // @port java:org.adl.testsuite.rte.lms.interfaces.TestManager#getTestCaseName()Ljava/lang/String;
  getTestCaseName(): string | null;
  // @port java:org.adl.testsuite.rte.lms.interfaces.TestManager#commit()Z
  commit(): boolean;
  // @port java:org.adl.testsuite.rte.lms.interfaces.TestManager#retry()Z
  retry(): boolean;
  // @port java:org.adl.testsuite.rte.lms.interfaces.TestManager#saveSession(Ljava/lang/String;)Z
  saveSession(var1: string | null): boolean;
  // @port java:org.adl.testsuite.rte.lms.interfaces.TestManager#completed()V
  completed(): void;
  // @port java:org.adl.testsuite.rte.lms.interfaces.TestManager#writeToLog(Ljava/lang/String;)V
  writeToLog(var1: string | null): void;
  // @port java:org.adl.testsuite.rte.lms.interfaces.TestManager#terminateTest()V
  terminateTest(): void;
  // @port java:org.adl.testsuite.rte.lms.interfaces.TestManager#failTest()V
  failTest(): void;
}
