// @port java:org.adl.testsuite.rte.lms.interfaces.MessageManager
// Translated from port/decompiled/cfr/LMSTest/org/adl/testsuite/rte/lms/interfaces/MessageManager.java
// (Vineflower's text is the same). A Java interface: its abstract methods are a TypeScript interface, which
// has no run-time form. The LMS test's socket classes hand their messages to one.
//
// registerSocketThread takes a java.lang.Thread. No Thread the port models (src/java/threads.ts,
// src/java/Thread.ts) is the one the implementers pass (LMSSocketThread, not translated yet), so the
// parameter is unknown here; an implementer may declare the narrower type.
import type { LMSMessageObject } from "../comm/LMSMessageObject.ts";

export interface MessageManager {
  // @port java:org.adl.testsuite.rte.lms.interfaces.MessageManager#receiveMessage(Lorg/adl/testsuite/rte/lms/comm/LMSMessageObject;)V
  receiveMessage(var1: LMSMessageObject | null): void;
  // @port java:org.adl.testsuite.rte.lms.interfaces.MessageManager#sendMessage(Lorg/adl/testsuite/rte/lms/comm/LMSMessageObject;)V
  sendMessage(var1: LMSMessageObject | null): void;
  // @port java:org.adl.testsuite.rte.lms.interfaces.MessageManager#registerSocketThread(Ljava/lang/Thread;)V
  registerSocketThread(var1: unknown): void;
}
