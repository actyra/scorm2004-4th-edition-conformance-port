// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.chrono.GregorianChronology
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/chrono/GregorianChronology.java
// (Vineflower's text is the same).
//
// Only the members the Joda slice reaches are translated (docs/design/joda-slice.md): not getInstance() and
// readResolve. MILLIS_PER_YEAR, MILLIS_PER_MONTH, DAYS_0000_TO_1970, MIN_YEAR and MAX_YEAR are compile-time
// constants javac folded into their uses (the literals below).
//
// Lazy through BaseGJChronology ($lazyInit is inherited): every static method and the factory start with
// initClass, and $clinit restores cCache and INSTANCE_UTC to their JVM defaults first. INSTANCE_UTC is
// private, read through getInstanceUTC and withUTC. `synchronized (cCache)` in getInstance has no effect on
// one thread.
//
// cCache is a java.util.HashMap keyed by DateTimeZone, which has its own equals and hashCode
// (src/java/collections.ts, JavaHashMap). Cast site: `(GregorianChronology[]) cCache.get(zone)` cannot
// fail; cCache is private and filled only here, with GregorianChronology[7] arrays. The index
// minDaysInFirstWeek - 1 goes through at(), so a value outside 1..7 throws ArrayIndexOutOfBoundsException,
// which getInstance turns into IllegalArgumentException as in Java.
//
// calculateFirstDayOfYearMillis: int arithmetic on a year already bounded to the supported range (no int
// overflow); the long product wraps through toJavaLong.
import { initClass, registerClass } from "../../../../java/classes.ts";
import { JavaHashMap } from "../../../../java/collections.ts";
import { aset, at, caught, throwJava, toJavaLong } from "../../../../java/runtime.ts";
import type { Chronology } from "../Chronology.ts";
import { CommonGJChronology, DateTimeZone, ZonedChronology } from "../cycle.ts";
import type { AssembledChronology$Fields } from "../cycle.ts";

export class GregorianChronology extends CommonGJChronology {
  static override readonly $javaName: string = "org.joda.time.chrono.GregorianChronology";

  // @port java:org.joda.time.chrono.GregorianChronology#INSTANCE_UTC:Lorg/joda/time/chrono/GregorianChronology;
  private static INSTANCE_UTC: GregorianChronology | null = null;
  // @port java:org.joda.time.chrono.GregorianChronology#cCache:Ljava/util/Map;
  private static cCache: JavaHashMap<DateTimeZone | null, (GregorianChronology | null)[]> | null = null;

  // @port java:org.joda.time.chrono.GregorianChronology#getInstanceUTC()Lorg/joda/time/chrono/GregorianChronology;
  static getInstanceUTC(): GregorianChronology | null {
    initClass(GregorianChronology);
    return GregorianChronology.INSTANCE_UTC;
  }

  // @port java:org.joda.time.chrono.GregorianChronology#getInstance(Lorg/joda/time/DateTimeZone;)Lorg/joda/time/chrono/GregorianChronology;
  static getInstance$DateTimeZone(zone: DateTimeZone | null): GregorianChronology | null {
    initClass(GregorianChronology);
    return GregorianChronology.getInstance$OI(zone, 4);
  }

  // @port java:org.joda.time.chrono.GregorianChronology#getInstance(Lorg/joda/time/DateTimeZone;I)Lorg/joda/time/chrono/GregorianChronology;
  static getInstance$OI(zone: DateTimeZone | null, minDaysInFirstWeek: number): GregorianChronology | null {
    initClass(GregorianChronology);
    let chrono: GregorianChronology | null;
    if (zone === null) {
      zone = DateTimeZone.getDefault();
    }
    // synchronized (cCache): no effect on one thread.
    let chronos = GregorianChronology.cCache!.get(zone);
    if (chronos === null) {
      chronos = new Array<GregorianChronology | null>(7).fill(null);
      GregorianChronology.cCache!.put(zone, chronos);
    }
    try {
      chrono = at(chronos, (minDaysInFirstWeek - 1) | 0);
    } catch ($e) {
      caught($e, "ArrayIndexOutOfBoundsException");
      throwJava("IllegalArgumentException", "Invalid min days in first week: " + minDaysInFirstWeek);
    }
    if (chrono === null) {
      if (zone === DateTimeZone.UTC) {
        chrono = GregorianChronology.new$OOI(null, null, minDaysInFirstWeek);
      } else {
        chrono = GregorianChronology.getInstance$OI(DateTimeZone.UTC, minDaysInFirstWeek);
        chrono = GregorianChronology.new$OOI(ZonedChronology.getInstance$ChronologyDateTimeZone(chrono, zone), null, minDaysInFirstWeek);
      }
      aset(chronos, (minDaysInFirstWeek - 1) | 0, chrono);
    }
    return chrono;
  }

  // @port java:org.joda.time.chrono.GregorianChronology#<init>(Lorg/joda/time/Chronology;Ljava/lang/Object;I)V
  protected override init$OOI(base: Chronology | null, param: unknown, minDaysInFirstWeek: number): void {
    super.init$OOI(base, param, minDaysInFirstWeek);
  }
  private static new$OOI(base: Chronology | null, param: unknown, minDaysInFirstWeek: number): GregorianChronology {
    initClass(GregorianChronology);
    const o = new GregorianChronology();
    o.init$OOI(base, param, minDaysInFirstWeek);
    return o;
  }

  // @port java:org.joda.time.chrono.GregorianChronology#withUTC()Lorg/joda/time/Chronology;
  override withUTC(): Chronology | null {
    return GregorianChronology.INSTANCE_UTC;
  }

  // @port java:org.joda.time.chrono.GregorianChronology#withZone(Lorg/joda/time/DateTimeZone;)Lorg/joda/time/Chronology;
  override withZone(zone: DateTimeZone | null): Chronology | null {
    if (zone === null) {
      zone = DateTimeZone.getDefault();
    }
    if (zone === this.getZone()) {
      return this;
    }
    return GregorianChronology.getInstance$DateTimeZone(zone);
  }

  // @port java:org.joda.time.chrono.GregorianChronology#assemble(Lorg/joda/time/chrono/AssembledChronology$Fields;)V
  protected override assemble(fields: AssembledChronology$Fields): void {
    if (this.getBase() === null) {
      super.assemble(fields);
    }
  }

  // @port java:org.joda.time.chrono.GregorianChronology#isLeapYear(I)Z
  override isLeapYear(year: number): boolean {
    return (year & 3) === 0 && (year % 100 !== 0 || year % 400 === 0);
  }

  // @port java:org.joda.time.chrono.GregorianChronology#calculateFirstDayOfYearMillis(I)J
  override calculateFirstDayOfYearMillis(year: number): bigint {
    if (year > 292277023) {
      throwJava("ArithmeticException", "Year is too large: " + year + " > " + 292277023);
    }
    if (year < -292275054) {
      throwJava("ArithmeticException", "Year is too small: " + year + " < " + -292275054);
    }
    let leapYears = (year / 100) | 0;
    if (year < 0) {
      leapYears = ((((year + 3) | 0) >> 2) - leapYears + (((leapYears + 3) | 0) >> 2) - 1) | 0;
    } else {
      leapYears = ((year >> 2) - leapYears + (leapYears >> 2)) | 0;
      if (this.isLeapYear(year)) {
        leapYears = (leapYears - 1) | 0;
      }
    }
    return toJavaLong(toJavaLong(toJavaLong(BigInt(year) * 365n) + BigInt((leapYears - 719527) | 0)) * 86400000n);
  }

  // @port java:org.joda.time.chrono.GregorianChronology#getMinYear()I
  override getMinYear(): number {
    return -292275054;
  }

  // @port java:org.joda.time.chrono.GregorianChronology#getMaxYear()I
  override getMaxYear(): number {
    return 292277023;
  }

  // @port java:org.joda.time.chrono.GregorianChronology#getAverageMillisPerYear()J
  override getAverageMillisPerYear(): bigint {
    return 31556952000n;
  }

  // @port java:org.joda.time.chrono.GregorianChronology#getAverageMillisPerMonth()J
  override getAverageMillisPerMonth(): bigint {
    return 2629746000n;
  }

  // @port java:org.joda.time.chrono.GregorianChronology#getApproxMillisAtEpoch()J
  override getApproxMillisAtEpoch(): bigint {
    return 62167195440000n;
  }

  // @port java:org.joda.time.chrono.GregorianChronology#<clinit>()V
  static override $clinit(): void {
    // Every static starts at its JVM default, as in a fresh class loader.
    GregorianChronology.INSTANCE_UTC = null;
    GregorianChronology.cCache = null;
    GregorianChronology.cCache = JavaHashMap.new$() as JavaHashMap<DateTimeZone | null, (GregorianChronology | null)[]>;
    GregorianChronology.INSTANCE_UTC = GregorianChronology.getInstance$DateTimeZone(DateTimeZone.UTC);
  }
}

registerClass(GregorianChronology);
