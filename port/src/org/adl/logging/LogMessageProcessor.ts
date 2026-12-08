// @port java:org.adl.logging.LogMessageProcessor
// Translated from port/decompiled/cfr/testsuiteutil/org/adl/logging/LogMessageProcessor.java (Vineflower's
// text is the same). A Java interface: its three abstract methods (javap: public abstract) are a
// TypeScript interface, which has no run-time form. Its one implementer is XMLLogMessageProcessor.
import type { LogMessage } from "../util/LogMessage.ts";

export interface LogMessageProcessor {
  // @port java:org.adl.logging.LogMessageProcessor#prepareFile()Ljava/lang/String;
  prepareFile(): string | null;
  // @port java:org.adl.logging.LogMessageProcessor#formatMessage(Lorg/adl/util/LogMessage;)Ljava/lang/String;
  formatMessage(var1: LogMessage | null): string | null;
  // @port java:org.adl.logging.LogMessageProcessor#endFile()Ljava/lang/String;
  endFile(): string | null;
}
