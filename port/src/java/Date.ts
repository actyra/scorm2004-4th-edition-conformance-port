/**
 * java.util.Date, the part ADL uses: `new Date()` (LogFileGenerator's log stamps, LmsLogger, the LMS
 * applets), `new Date(long)` and `getTime()` (ledger/jdk-surface.json).
 *
 * The time a no-argument Date takes is a host input (docs/design/translation-conventions.md section 4,
 * "The clock"): Java 8's `Date()` is `this(System.currentTimeMillis())`, and what the clock says belongs to
 * the machine, like its zone (setHostZone) and its commands (setHostExec). The host supplies it with
 * setHostClock; with none, `new Date()` refuses, as the port cannot guess the time. The oracle pins its
 * JVM's clock the same way (oracle/agent/ClockAgent.java, portoracle.Clock), so a recording and its replay
 * read the same instant.
 *
 * A Date holds its milliseconds as a Java long (a bigint here). Java 8 keeps them in `fastTime`, and
 * `getTime()` returns them unchanged for any long (jdk-oracle case "clock").
 */

/** The host's clock: milliseconds since the epoch as a Java long, or null when the host supplies none. */
let hostClock: (() => bigint) | null = null;

/** Supplies the host's clock (read once per `new Date()`), or withdraws it with null. */
export function setHostClock(clock: (() => bigint) | null): void {
  hostClock = clock;
}

/**
 * System.currentTimeMillis() as the host's clock answers it, for the JDK classes that read the clock without a
 * Date (java.util.logging.LogRecord); refused without a host clock, as new Date() is.
 */
export function hostCurrentTimeMillis(): bigint {
  if (hostClock === null) throw new Error("the time is not supported by the port without a host clock (setHostClock)");
  return hostClock();
}

export class JavaDate {
  static readonly $javaName: string = "java.util.Date";
  /** Date.fastTime: milliseconds since 1970-01-01T00:00:00Z. */
  private readonly fastTime: bigint;

  private constructor(fastTime: bigint) {
    this.fastTime = fastTime;
  }

  /** new Date(): the host's clock, read now. */
  static new$(): JavaDate {
    if (hostClock === null) throw new Error("new Date() is not supported by the port without a host clock (setHostClock)");
    return new JavaDate(hostClock());
  }

  /** new Date(long). */
  static new$J(date: bigint): JavaDate {
    return new JavaDate(date);
  }

  /** getTime(). */
  getTime(): bigint {
    return this.fastTime;
  }
}
