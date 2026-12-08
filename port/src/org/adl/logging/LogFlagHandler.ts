// @port java:org.adl.logging.LogFlagHandler
// Translated from port/decompiled/cfr/testsuiteutil/org/adl/logging/LogFlagHandler.java (Vineflower's text
// is the same). `synchronized` has no effect on one thread.
//
// Kept as the original has it: mSCORunning is static, shared by every instance, and each constructor
// call sets it back to false, so making a new LogFlagHandler clears the flag another one set.
import { registerClass } from "../../../java/classes.ts";

export class LogFlagHandler {
  static readonly $javaName: string = "org.adl.logging.LogFlagHandler";

  // @port java:org.adl.logging.LogFlagHandler#mSCORunning:Z
  private static mSCORunning: boolean = false;

  static $clinit(): void {
    // No <clinit> in the class file: the static starts at the JVM default, false, when the class loads.
    LogFlagHandler.mSCORunning = false;
  }

  // @port java:org.adl.logging.LogFlagHandler#<init>()V
  private init$(): void {
    // super(): java.lang.Object
    LogFlagHandler.mSCORunning = false;
  }
  static new$(): LogFlagHandler {
    const o = new LogFlagHandler();
    o.init$();
    return o;
  }

  // @port java:org.adl.logging.LogFlagHandler#setSCORunning(Z)V
  setSCORunning(bl: boolean): void {
    LogFlagHandler.mSCORunning = bl;
  }

  // @port java:org.adl.logging.LogFlagHandler#getSCORunning()Z
  getSCORunning(): boolean {
    return LogFlagHandler.mSCORunning;
  }
}

registerClass(LogFlagHandler);
