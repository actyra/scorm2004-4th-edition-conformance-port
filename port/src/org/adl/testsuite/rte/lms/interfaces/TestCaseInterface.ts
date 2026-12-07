// @port java:org.adl.testsuite.rte.lms.interfaces.TestCaseInterface
// Translated from port/decompiled/cfr/LMSTest/org/adl/testsuite/rte/lms/interfaces/TestCaseInterface.java
// (Vineflower's text is the same). A Java interface: its abstract methods are a TypeScript interface, which
// has no run-time form. LMSTestCaseInterface implements it.
import type { Command } from "../util/Command.ts";
import type { Results } from "../util/Results.ts";

export interface TestCaseInterface {
  // @port java:org.adl.testsuite.rte.lms.interfaces.TestCaseInterface#getInstructions()Ljava/lang/String;
  getInstructions(): string | null;
  // @port java:org.adl.testsuite.rte.lms.interfaces.TestCaseInterface#getInstructionsEnd()Ljava/lang/String;
  getInstructionsEnd(): string | null;
  // @port java:org.adl.testsuite.rte.lms.interfaces.TestCaseInterface#evaluateCorrectTCLaunch(Ljava/lang/String;)Z
  evaluateCorrectTCLaunch(var1: string | null): boolean;
  // @port java:org.adl.testsuite.rte.lms.interfaces.TestCaseInterface#evaluateCorrectActivityLaunch(Ljava/lang/String;)Z
  evaluateCorrectActivityLaunch(var1: string | null): boolean;
  // @port java:org.adl.testsuite.rte.lms.interfaces.TestCaseInterface#getUIQuestions()Ljava/lang/String;
  getUIQuestions(): string | null;
  // @port java:org.adl.testsuite.rte.lms.interfaces.TestCaseInterface#evaluateUIQuestions(Ljava/lang/String;)Z
  evaluateUIQuestions(var1: string | null): boolean;
  // @port java:org.adl.testsuite.rte.lms.interfaces.TestCaseInterface#getCommands()Lorg/adl/testsuite/rte/lms/util/Command;
  getCommands(): Command | null;
  // @port java:org.adl.testsuite.rte.lms.interfaces.TestCaseInterface#evaluateResults(Lorg/adl/testsuite/rte/lms/util/Results;)Z
  evaluateResults(var1: Results | null): boolean;
  // @port java:org.adl.testsuite.rte.lms.interfaces.TestCaseInterface#getCurrentUserInstructions()Ljava/lang/String;
  getCurrentUserInstructions(): string | null;
  // @port java:org.adl.testsuite.rte.lms.interfaces.TestCaseInterface#isDone()Z
  isDone(): boolean;
  // @port java:org.adl.testsuite.rte.lms.interfaces.TestCaseInterface#getTestCaseName()Ljava/lang/String;
  getTestCaseName(): string | null;
  // @port java:org.adl.testsuite.rte.lms.interfaces.TestCaseInterface#retry()Z
  retry(): boolean;
  // @port java:org.adl.testsuite.rte.lms.interfaces.TestCaseInterface#commit()Z
  commit(): boolean;
  // @port java:org.adl.testsuite.rte.lms.interfaces.TestCaseInterface#reportActivityStatus()V
  reportActivityStatus(): void;
  // @port java:org.adl.testsuite.rte.lms.interfaces.TestCaseInterface#getInstructionsTitle()Ljava/lang/String;
  getInstructionsTitle(): string | null;
  // @port java:org.adl.testsuite.rte.lms.interfaces.TestCaseInterface#getInstructionsUIR()Ljava/lang/String;
  getInstructionsUIR(): string | null;
  // @port java:org.adl.testsuite.rte.lms.interfaces.TestCaseInterface#getInstructionsLogin()Ljava/lang/String;
  getInstructionsLogin(): string | null;
  // @port java:org.adl.testsuite.rte.lms.interfaces.TestCaseInterface#getInstructionsStart()Ljava/lang/String;
  getInstructionsStart(): string | null;
  // @port java:org.adl.testsuite.rte.lms.interfaces.TestCaseInterface#askAboutSequencingStuff()V
  askAboutSequencingStuff(): void;
}
