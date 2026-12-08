// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.chrono.CommonGJChronology
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/chrono/CommonGJChronology.java
// (Vineflower's text is the same).
//
// Only the members the Joda slice reaches are translated (docs/design/joda-slice.md): not getDaysInMonthMax(int)
// and getYearDifference. FEB_29 is a compile-time constant javac folded into getYearDifference.
//
// Lazy through BaseGJChronology ($lazyInit is inherited); $clinit restores the four arrays to their JVM
// default first. An abstract class, so it has init$OOI and no factory.
//
// Long arithmetic wraps (toJavaLong); getMonthOfYear's `(int)(millis - yearMillis >> 10)` shifts the long
// difference (javaLongShr) before the cast. Array reads whose index comes from an argument use at(), so an
// out-of-range month throws ArrayIndexOutOfBoundsException as in Java.
import { registerClass } from "../../../../java/classes.ts";
import { aset, at, javaLongShr, javaLongToInt, toJavaLong } from "../../../../java/runtime.ts";
import type { Chronology } from "../Chronology.ts";
import { BaseGJChronology, DateTimeFieldType, FieldUtils } from "../cycle.ts";

export abstract class CommonGJChronology extends BaseGJChronology {
  static override readonly $javaName: string = "org.joda.time.chrono.CommonGJChronology";

  // @port java:org.joda.time.chrono.CommonGJChronology#MIN_DAYS_PER_MONTH_ARRAY:[I
  private static MIN_DAYS_PER_MONTH_ARRAY: number[] | null = null;
  // @port java:org.joda.time.chrono.CommonGJChronology#MAX_DAYS_PER_MONTH_ARRAY:[I
  private static MAX_DAYS_PER_MONTH_ARRAY: number[] | null = null;
  // @port java:org.joda.time.chrono.CommonGJChronology#MIN_TOTAL_MILLIS_BY_MONTH_ARRAY:[J
  private static MIN_TOTAL_MILLIS_BY_MONTH_ARRAY: bigint[] | null = null;
  // @port java:org.joda.time.chrono.CommonGJChronology#MAX_TOTAL_MILLIS_BY_MONTH_ARRAY:[J
  private static MAX_TOTAL_MILLIS_BY_MONTH_ARRAY: bigint[] | null = null;

  // @port java:org.joda.time.chrono.CommonGJChronology#<init>(Lorg/joda/time/Chronology;Ljava/lang/Object;I)V
  protected override init$OOI(base: Chronology | null, param: unknown, minDaysInFirstWeek: number): void {
    super.init$OOI(base, param, minDaysInFirstWeek);
  }

  // @port java:org.joda.time.chrono.CommonGJChronology#getMonthOfYear(JI)I
  override getMonthOfYear$JI(millis: bigint, year: number): number {
    const i = javaLongToInt(javaLongShr(toJavaLong(millis - this.getYearMillis(year)), 10));
    return this.isLeapYear(year)
      ? i < 15356250
        ? i < 7678125
          ? i < 2615625
            ? 1
            : i < 5062500
              ? 2
              : 3
          : i < 10209375
            ? 4
            : i < 12825000
              ? 5
              : 6
        : i < 23118750
          ? i < 17971875
            ? 7
            : i < 20587500
              ? 8
              : 9
          : i < 25734375
            ? 10
            : i < 28265625
              ? 11
              : 12
      : i < 15271875
        ? i < 7593750
          ? i < 2615625
            ? 1
            : i < 4978125
              ? 2
              : 3
          : i < 10125000
            ? 4
            : i < 12740625
              ? 5
              : 6
        : i < 23034375
          ? i < 17887500
            ? 7
            : i < 20503125
              ? 8
              : 9
          : i < 25650000
            ? 10
            : i < 28181250
              ? 11
              : 12;
  }

  // @port java:org.joda.time.chrono.CommonGJChronology#getDaysInYearMonth(II)I
  override getDaysInYearMonth(year: number, month: number): number {
    if (this.isLeapYear(year)) {
      return at(CommonGJChronology.MAX_DAYS_PER_MONTH_ARRAY, (month - 1) | 0);
    }
    return at(CommonGJChronology.MIN_DAYS_PER_MONTH_ARRAY, (month - 1) | 0);
  }

  // @port java:org.joda.time.chrono.CommonGJChronology#getDaysInMonthMaxForSet(JI)I
  override getDaysInMonthMaxForSet(instant: bigint, value: number): number {
    return value > 28 ? this.getDaysInMonthMax$J(instant) : 28;
  }

  // @port java:org.joda.time.chrono.CommonGJChronology#getDateMidnightMillis(III)J
  override getDateMidnightMillis(year: number, monthOfYear: number, dayOfMonth: number): bigint {
    FieldUtils.verifyValueBounds$DateTimeFieldTypeIII(DateTimeFieldType.year(), year, this.getMinYear(), this.getMaxYear());
    FieldUtils.verifyValueBounds$DateTimeFieldTypeIII(DateTimeFieldType.monthOfYear(), monthOfYear, 1, 12);
    FieldUtils.verifyValueBounds$DateTimeFieldTypeIII(DateTimeFieldType.dayOfMonth(), dayOfMonth, 1, this.getDaysInYearMonth(year, monthOfYear));
    return this.getYearMonthDayMillis(year, monthOfYear, dayOfMonth);
  }

  // @port java:org.joda.time.chrono.CommonGJChronology#getTotalMillisByYearMonth(II)J
  override getTotalMillisByYearMonth(year: number, month: number): bigint {
    if (this.isLeapYear(year)) {
      return at(CommonGJChronology.MAX_TOTAL_MILLIS_BY_MONTH_ARRAY, (month - 1) | 0);
    }
    return at(CommonGJChronology.MIN_TOTAL_MILLIS_BY_MONTH_ARRAY, (month - 1) | 0);
  }

  // @port java:org.joda.time.chrono.CommonGJChronology#setYear(JI)J
  override setYear(instant: bigint, year: number): bigint {
    const thisYear = this.getYear(instant);
    let dayOfYear = this.getDayOfYear$JI(instant, thisYear);
    const millisOfDay = this.getMillisOfDay(instant);
    if (dayOfYear > 59) {
      if (this.isLeapYear(thisYear)) {
        if (!this.isLeapYear(year)) {
          dayOfYear = (dayOfYear - 1) | 0;
        }
      } else if (this.isLeapYear(year)) {
        dayOfYear = (dayOfYear + 1) | 0;
      }
    }
    instant = this.getYearMonthDayMillis(year, 1, dayOfYear);
    return (instant = toJavaLong(instant + BigInt(millisOfDay)));
  }

  // @port java:org.joda.time.chrono.CommonGJChronology#<clinit>()V
  static override $clinit(): void {
    // Every static starts at its JVM default, as in a fresh class loader.
    CommonGJChronology.MIN_DAYS_PER_MONTH_ARRAY = null;
    CommonGJChronology.MAX_DAYS_PER_MONTH_ARRAY = null;
    CommonGJChronology.MIN_TOTAL_MILLIS_BY_MONTH_ARRAY = null;
    CommonGJChronology.MAX_TOTAL_MILLIS_BY_MONTH_ARRAY = null;
    CommonGJChronology.MIN_DAYS_PER_MONTH_ARRAY = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    CommonGJChronology.MAX_DAYS_PER_MONTH_ARRAY = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    CommonGJChronology.MIN_TOTAL_MILLIS_BY_MONTH_ARRAY = new Array<bigint>(12).fill(0n);
    CommonGJChronology.MAX_TOTAL_MILLIS_BY_MONTH_ARRAY = new Array<bigint>(12).fill(0n);
    let minSum = 0n;
    let maxSum = 0n;
    let i = 0;
    while (i < 12) {
      let millis = toJavaLong(BigInt(at(CommonGJChronology.MIN_DAYS_PER_MONTH_ARRAY, i)) * 86400000n);
      minSum = toJavaLong(minSum + millis);
      aset(CommonGJChronology.MIN_TOTAL_MILLIS_BY_MONTH_ARRAY, i, minSum);
      millis = toJavaLong(BigInt(at(CommonGJChronology.MAX_DAYS_PER_MONTH_ARRAY, i)) * 86400000n);
      maxSum = toJavaLong(maxSum + millis);
      aset(CommonGJChronology.MAX_TOTAL_MILLIS_BY_MONTH_ARRAY, i, maxSum);
      ++i;
    }
  }
}

registerClass(CommonGJChronology);
