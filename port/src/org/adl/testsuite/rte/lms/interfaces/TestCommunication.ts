// @port java:org.adl.testsuite.rte.lms.interfaces.TestCommunication
// Translated from port/decompiled/cfr/LMSTest/org/adl/testsuite/rte/lms/interfaces/TestCommunication.java
// (Vineflower's text is the same). A Java interface: its abstract methods are a TypeScript interface, which
// has no run-time form. LMSTestManager holds one; the LMS test applet's message manager implements it.
import type { Command } from "../util/Command.ts";
import type { Results } from "../util/Results.ts";
import type { TestManager } from "./TestManager.ts";

export interface TestCommunication {
  // @port java:org.adl.testsuite.rte.lms.interfaces.TestCommunication#registerManager(Lorg/adl/testsuite/rte/lms/interfaces/TestManager;)V
  registerManager(var1: TestManager | null): void;
  // @port java:org.adl.testsuite.rte.lms.interfaces.TestCommunication#getUIQuestions()Ljava/lang/String;
  getUIQuestions(): string | null;
  // @port java:org.adl.testsuite.rte.lms.interfaces.TestCommunication#evaluateUIQuestions(Ljava/lang/String;)Z
  evaluateUIQuestions(var1: string | null): boolean;
  // @port java:org.adl.testsuite.rte.lms.interfaces.TestCommunication#getCommands()Lorg/adl/testsuite/rte/lms/util/Command;
  getCommands(): Command | null;
  // @port java:org.adl.testsuite.rte.lms.interfaces.TestCommunication#evaluateResults(Lorg/adl/testsuite/rte/lms/util/Results;)Z
  evaluateResults(var1: Results | null): boolean;
  // @port java:org.adl.testsuite.rte.lms.interfaces.TestCommunication#getCurrentUserInstructions()Ljava/lang/String;
  getCurrentUserInstructions(): string | null;
  // @port java:org.adl.testsuite.rte.lms.interfaces.TestCommunication#commit()Z
  commit(): boolean;
  // @port java:org.adl.testsuite.rte.lms.interfaces.TestCommunication#evaluateCorrectTCLaunch(Ljava/lang/String;)Z
  evaluateCorrectTCLaunch(var1: string | null): boolean;
  // @port java:org.adl.testsuite.rte.lms.interfaces.TestCommunication#evaluateCorrectActivityLaunch(Ljava/lang/String;)Z
  evaluateCorrectActivityLaunch(var1: string | null): boolean;
  // @port java:org.adl.testsuite.rte.lms.interfaces.TestCommunication#completed()V
  completed(): void;
  // @port java:org.adl.testsuite.rte.lms.interfaces.TestCommunication#writeToLog(Ljava/lang/String;)V
  writeToLog(var1: string | null): void;
  // @port java:org.adl.testsuite.rte.lms.interfaces.TestCommunication#terminateTest()V
  terminateTest(): void;
  // @port java:org.adl.testsuite.rte.lms.interfaces.TestCommunication#failTest()V
  failTest(): void;
}
