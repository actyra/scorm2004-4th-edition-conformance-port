// @port java:org.adl.logging.LmsLoggerInterface
// Translated from port/decompiled/cfr/testsuiteutil/org/adl/logging/LmsLoggerInterface.java (Vineflower's
// text is the same). A Java interface: its three abstract methods (javap: public abstract) are a
// TypeScript interface, which has no run-time form. It is implemented by LmsLogger and by LMSTestManager
// (LMSTest.jar). addMessage's name carries its signature because LmsLogger, in the same family, has other
// addMessage overloads (ledger/ts-names.json).
import type { LogMessage } from "../util/LogMessage.ts";

export interface LmsLoggerInterface {
  // @port java:org.adl.logging.LmsLoggerInterface#addMessage(Ljava/lang/String;Lorg/adl/util/LogMessage;)V
  addMessage$SO(var1: string | null, var2: LogMessage | null): void;
  // @port java:org.adl.logging.LmsLoggerInterface#viewCurrentLog()Ljava/lang/String;
  viewCurrentLog(): string | null;
  // @port java:org.adl.logging.LmsLoggerInterface#retry()Z
  retry(): boolean;
}
