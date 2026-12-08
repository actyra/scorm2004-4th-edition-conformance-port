// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.chrono.BaseGJChronology
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/chrono/BaseGJChronology.java (Vineflower's
// text is the same), with its nested classes BaseGJChronology$YearInfo and BaseGJChronology$HalfdayField.
//
// Only the members the Joda slice reaches are translated (docs/design/joda-slice.md): not
// getDateTimeMillis(int, int, int, int), getDaysInMonthMaxForSet (CommonGJChronology overrides it), and
// HalfdayField's getAsText and getMaximumTextLength. An abstract method is declared here when reached code
// calls it through a BaseGJChronology reference (translation-conventions.md section 4, "Abstract methods of
// a partly reached class"); getDaysInMonthMaxForSet is concrete in Java but declared abstract here, since
// every reached call reaches CommonGJChronology's. getYearDifference and getDaysInMonthMax(int) are not
// declared: no reached code calls them.
//
// The synthetic accessors access$000 (cHalfdaysField) and access$100 (cDaysField) are translated as the
// bytecode has them (javap -c: HalfdayField's constructor calls both, offsets 4 and 7), since the statics
// they read are private to this class.
//
// Lazy ($lazyInit): the static initializer is in the slice's class cycle (translation-conventions.md
// section 3); CommonGJChronology and GregorianChronology inherit the flag. $clinit first restores every
// static to its JVM default.
//
// The constructor runs AssembledChronology's first, which calls assemble (through setFields) before this
// class's body has set iMinDaysInFirstWeek and the year cache, as in Java.
//
// Year-info cache size: the property <class name>.yearInfoCacheSize is never set in the original (the Test
// Suite's applet tags pass no java_arguments), so the size is 1024 and the mask 1023; the rounding branch and
// the SecurityException catch (the Test Suite runs with full permissions, design section 9) are dead, as in
// CachedDateTimeZone.$clinit. getClass().getName() is javaClassOf(this), the runtime class's binary name.
//
// Cast site: assemble's (DividedDateTimeField) fields.centuryOfEra cannot fail; the field was assigned a new
// DividedDateTimeField two statements before.
//
// Long arithmetic wraps (toJavaLong); division and remainder are javaLongDiv and javaLongRem; `(int)` of a
// long is javaLongToInt; int sums wrap (`| 0`) and int products are Math.imul.
import { initClass, javaClassOf, registerClass } from "../../../../java/classes.ts";
import { aset, at, caught, javaConcat, javaLongDiv, javaLongRem, javaLongToInt, javaSubstring, throwJava, toJavaLong } from "../../../../java/runtime.ts";
import type { JavaLocale } from "../../../../java/Locale.ts";
import { JavaInteger } from "../../../../java/system.ts";
import type { Chronology } from "../Chronology.ts";
import type { DateTimeField } from "../DateTimeField.ts";
import type { DurationField } from "../DurationField.ts";
import { DurationFieldType } from "../DurationFieldType.ts";
import {
  AssembledChronology,
  BasicDayOfMonthDateTimeField,
  BasicDayOfYearDateTimeField,
  BasicWeekOfWeekyearDateTimeField,
  BasicWeekyearDateTimeField,
  BasicYearDateTimeField,
  DateTimeFieldType,
  DateTimeZone,
  DividedDateTimeField,
  FieldUtils,
  GJDayOfWeekDateTimeField,
  GJEraDateTimeField,
  GJLocaleSymbols,
  GJMonthOfYearDateTimeField,
  GJYearOfEraDateTimeField,
  MillisDurationField,
  OffsetDateTimeField,
  PreciseDateTimeField,
  PreciseDurationField,
  RemainderDateTimeField,
  ZeroIsMaxDateTimeField,
} from "../cycle.ts";
import type { AssembledChronology$Fields, DecoratedDateTimeField } from "../cycle.ts";

export abstract class BaseGJChronology extends AssembledChronology {
  static override readonly $javaName: string = "org.joda.time.chrono.BaseGJChronology";
  static readonly $lazyInit = true;

  // @port java:org.joda.time.chrono.BaseGJChronology#cMillisField:Lorg/joda/time/DurationField;
  private static cMillisField: DurationField | null = null;
  // @port java:org.joda.time.chrono.BaseGJChronology#cSecondsField:Lorg/joda/time/DurationField;
  private static cSecondsField: DurationField | null = null;
  // @port java:org.joda.time.chrono.BaseGJChronology#cMinutesField:Lorg/joda/time/DurationField;
  private static cMinutesField: DurationField | null = null;
  // @port java:org.joda.time.chrono.BaseGJChronology#cHoursField:Lorg/joda/time/DurationField;
  private static cHoursField: DurationField | null = null;
  // @port java:org.joda.time.chrono.BaseGJChronology#cHalfdaysField:Lorg/joda/time/DurationField;
  private static cHalfdaysField: DurationField | null = null;
  // @port java:org.joda.time.chrono.BaseGJChronology#cDaysField:Lorg/joda/time/DurationField;
  private static cDaysField: DurationField | null = null;
  // @port java:org.joda.time.chrono.BaseGJChronology#cWeeksField:Lorg/joda/time/DurationField;
  private static cWeeksField: DurationField | null = null;
  // @port java:org.joda.time.chrono.BaseGJChronology#cMillisOfSecondField:Lorg/joda/time/DateTimeField;
  private static cMillisOfSecondField: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.BaseGJChronology#cMillisOfDayField:Lorg/joda/time/DateTimeField;
  private static cMillisOfDayField: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.BaseGJChronology#cSecondOfMinuteField:Lorg/joda/time/DateTimeField;
  private static cSecondOfMinuteField: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.BaseGJChronology#cSecondOfDayField:Lorg/joda/time/DateTimeField;
  private static cSecondOfDayField: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.BaseGJChronology#cMinuteOfHourField:Lorg/joda/time/DateTimeField;
  private static cMinuteOfHourField: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.BaseGJChronology#cMinuteOfDayField:Lorg/joda/time/DateTimeField;
  private static cMinuteOfDayField: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.BaseGJChronology#cHourOfDayField:Lorg/joda/time/DateTimeField;
  private static cHourOfDayField: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.BaseGJChronology#cHourOfHalfdayField:Lorg/joda/time/DateTimeField;
  private static cHourOfHalfdayField: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.BaseGJChronology#cClockhourOfDayField:Lorg/joda/time/DateTimeField;
  private static cClockhourOfDayField: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.BaseGJChronology#cClockhourOfHalfdayField:Lorg/joda/time/DateTimeField;
  private static cClockhourOfHalfdayField: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.BaseGJChronology#cHalfdayOfDayField:Lorg/joda/time/DateTimeField;
  private static cHalfdayOfDayField: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.BaseGJChronology#iYearInfoCache:[Lorg/joda/time/chrono/BaseGJChronology$YearInfo;
  private iYearInfoCache: (BaseGJChronology$YearInfo | null)[] | null = null;
  // @port java:org.joda.time.chrono.BaseGJChronology#iYearInfoCacheMask:I
  private iYearInfoCacheMask: number = 0;
  // @port java:org.joda.time.chrono.BaseGJChronology#iMinDaysInFirstWeek:I
  private iMinDaysInFirstWeek: number = 0;

  // @port java:org.joda.time.chrono.BaseGJChronology#<init>(Lorg/joda/time/Chronology;Ljava/lang/Object;I)V
  protected init$OOI(base: Chronology | null, param: unknown, minDaysInFirstWeek: number): void {
    super.init$OO(base, param);
    let cacheSize: number;
    let i: number | null;
    // Dead in the original: the only concrete subclass reached, GregorianChronology, has a private constructor whose one caller (getInstance(DateTimeZone, int)) first reads chronos[minDaysInFirstWeek - 1] of a 7-element array, so the value is 1..7.
    /* node:coverage ignore next */
    if (minDaysInFirstWeek < 1 || minDaysInFirstWeek > 7) throwJava("IllegalArgumentException", "Invalid min days in first week: " + minDaysInFirstWeek);
    this.iMinDaysInFirstWeek = minDaysInFirstWeek;
    try {
      i = JavaInteger.getInteger(javaConcat(javaClassOf(this)!, ".yearInfoCacheSize"));
      // Dead in the original: the Test Suite runs with full permissions (design section 9), so reading a property is allowed.
      /* node:coverage ignore next */
    } catch ($e) { caught($e, "SecurityException"); i = null; }
    // Dead in the original: the Test Suite's applet tags pass no java_arguments, so the size property is never set (src/java/system.ts, JavaInteger).
    /* node:coverage ignore next */
    if (i !== null) { cacheSize = i; --cacheSize; let shift = 0; while (cacheSize > 0) { ++shift; cacheSize >>= 1; } cacheSize = 1 << shift; }
    else {
      cacheSize = 1024;
    }
    this.iYearInfoCache = new Array<BaseGJChronology$YearInfo | null>(cacheSize).fill(null);
    this.iYearInfoCacheMask = (cacheSize - 1) | 0;
  }

  // @port java:org.joda.time.chrono.BaseGJChronology#getZone()Lorg/joda/time/DateTimeZone;
  override getZone(): DateTimeZone | null {
    const base = this.getBase();
    if (base !== null) {
      return base.getZone();
    }
    return DateTimeZone.UTC;
  }

  // @port java:org.joda.time.chrono.BaseGJChronology#getDateTimeMillis(IIIIIII)J
  override getDateTimeMillis$IIIIIII(year: number, monthOfYear: number, dayOfMonth: number, hourOfDay: number, minuteOfHour: number, secondOfMinute: number, millisOfSecond: number): bigint {
    const base = this.getBase();
    if (base !== null) {
      return base.getDateTimeMillis$IIIIIII(year, monthOfYear, dayOfMonth, hourOfDay, minuteOfHour, secondOfMinute, millisOfSecond);
    }
    FieldUtils.verifyValueBounds$DateTimeFieldTypeIII(DateTimeFieldType.hourOfDay(), hourOfDay, 0, 23);
    FieldUtils.verifyValueBounds$DateTimeFieldTypeIII(DateTimeFieldType.minuteOfHour(), minuteOfHour, 0, 59);
    FieldUtils.verifyValueBounds$DateTimeFieldTypeIII(DateTimeFieldType.secondOfMinute(), secondOfMinute, 0, 59);
    FieldUtils.verifyValueBounds$DateTimeFieldTypeIII(DateTimeFieldType.millisOfSecond(), millisOfSecond, 0, 999);
    return toJavaLong(
      toJavaLong(
        toJavaLong(
          toJavaLong(this.getDateMidnightMillis(year, monthOfYear, dayOfMonth) + BigInt(Math.imul(hourOfDay, 3600000))) +
            BigInt(Math.imul(minuteOfHour, 60000)),
        ) + BigInt(Math.imul(secondOfMinute, 1000)),
      ) + BigInt(millisOfSecond),
    );
  }

  // @port java:org.joda.time.chrono.BaseGJChronology#getMinimumDaysInFirstWeek()I
  getMinimumDaysInFirstWeek(): number {
    return this.iMinDaysInFirstWeek;
  }

  // @port java:org.joda.time.chrono.BaseGJChronology#toString()Ljava/lang/String;
  override toString(): string {
    // A StringBuffer local to the method (new StringBuffer(60)): a string built with +=.
    let sb = "";
    let name = javaClassOf(this)!;
    const index = name.lastIndexOf(".");
    if (index >= 0) {
      name = javaSubstring(name, index + 1);
    }
    sb += name;
    sb += "[";
    const zone = this.getZone();
    if (zone !== null) {
      // append(String): a null id appends "null".
      sb += String(zone.getID());
    }
    if (this.getMinimumDaysInFirstWeek() !== 4) {
      sb += ",mdfw=";
      sb += String(this.getMinimumDaysInFirstWeek());
    }
    sb += "]";
    return sb;
  }

  // @port java:org.joda.time.chrono.BaseGJChronology#assemble(Lorg/joda/time/chrono/AssembledChronology$Fields;)V
  protected override assemble(fields: AssembledChronology$Fields): void {
    fields.millis = BaseGJChronology.cMillisField;
    fields.seconds = BaseGJChronology.cSecondsField;
    fields.minutes = BaseGJChronology.cMinutesField;
    fields.hours = BaseGJChronology.cHoursField;
    fields.halfdays = BaseGJChronology.cHalfdaysField;
    fields.days = BaseGJChronology.cDaysField;
    fields.weeks = BaseGJChronology.cWeeksField;
    fields.millisOfSecond = BaseGJChronology.cMillisOfSecondField;
    fields.millisOfDay = BaseGJChronology.cMillisOfDayField;
    fields.secondOfMinute = BaseGJChronology.cSecondOfMinuteField;
    fields.secondOfDay = BaseGJChronology.cSecondOfDayField;
    fields.minuteOfHour = BaseGJChronology.cMinuteOfHourField;
    fields.minuteOfDay = BaseGJChronology.cMinuteOfDayField;
    fields.hourOfDay = BaseGJChronology.cHourOfDayField;
    fields.hourOfHalfday = BaseGJChronology.cHourOfHalfdayField;
    fields.clockhourOfDay = BaseGJChronology.cClockhourOfDayField;
    fields.clockhourOfHalfday = BaseGJChronology.cClockhourOfHalfdayField;
    fields.halfdayOfDay = BaseGJChronology.cHalfdayOfDayField;
    fields.year = BasicYearDateTimeField.new$O(this);
    fields.yearOfEra = GJYearOfEraDateTimeField.new$OO(fields.year, this);
    let field: DecoratedDateTimeField = OffsetDateTimeField.new$OI(fields.yearOfEra, 99);
    fields.centuryOfEra = DividedDateTimeField.new$OOI(field, DateTimeFieldType.centuryOfEra(), 100);
    field = RemainderDateTimeField.new$O(fields.centuryOfEra as DividedDateTimeField | null);
    fields.yearOfCentury = OffsetDateTimeField.new$OOI(field, DateTimeFieldType.yearOfCentury(), 1);
    fields.era = GJEraDateTimeField.new$O(this);
    fields.dayOfWeek = GJDayOfWeekDateTimeField.new$OO(this, fields.days);
    fields.dayOfMonth = BasicDayOfMonthDateTimeField.new$OO(this, fields.days);
    fields.dayOfYear = BasicDayOfYearDateTimeField.new$OO(this, fields.days);
    fields.monthOfYear = GJMonthOfYearDateTimeField.new$O(this);
    fields.weekyear = BasicWeekyearDateTimeField.new$O(this);
    fields.weekOfWeekyear = BasicWeekOfWeekyearDateTimeField.new$OO(this, fields.weeks);
    field = RemainderDateTimeField.new$OOI(fields.weekyear, DateTimeFieldType.weekyearOfCentury(), 100);
    fields.weekyearOfCentury = OffsetDateTimeField.new$OOI(field, DateTimeFieldType.weekyearOfCentury(), 1);
    fields.years = fields.year!.getDurationField();
    fields.centuries = fields.centuryOfEra!.getDurationField();
    fields.months = fields.monthOfYear!.getDurationField();
    fields.weekyears = fields.weekyear!.getDurationField();
  }

  // @port java:org.joda.time.chrono.BaseGJChronology#getDaysInYear(I)I
  getDaysInYear(year: number): number {
    return this.isLeapYear(year) ? 366 : 365;
  }

  // @port java:org.joda.time.chrono.BaseGJChronology#getWeeksInYear(I)I
  getWeeksInYear(year: number): number {
    const firstWeekMillis1 = this.getFirstWeekOfYearMillis(year);
    const firstWeekMillis2 = this.getFirstWeekOfYearMillis((year + 1) | 0);
    return javaLongToInt(javaLongDiv(toJavaLong(firstWeekMillis2 - firstWeekMillis1), 604800000n));
  }

  // @port java:org.joda.time.chrono.BaseGJChronology#getFirstWeekOfYearMillis(I)J
  getFirstWeekOfYearMillis(year: number): bigint {
    const jan1millis = this.getYearMillis(year);
    const jan1dayOfWeek = this.getDayOfWeek(jan1millis);
    if (jan1dayOfWeek > ((8 - this.iMinDaysInFirstWeek) | 0)) {
      return toJavaLong(jan1millis + toJavaLong(BigInt((8 - jan1dayOfWeek) | 0) * 86400000n));
    }
    return toJavaLong(jan1millis - toJavaLong(BigInt((jan1dayOfWeek - 1) | 0) * 86400000n));
  }

  // @port java:org.joda.time.chrono.BaseGJChronology#getYearMillis(I)J
  getYearMillis(year: number): bigint {
    return this.getYearInfo(year).iFirstDayMillis;
  }

  // @port java:org.joda.time.chrono.BaseGJChronology#getYearMonthMillis(II)J
  getYearMonthMillis(year: number, month: number): bigint {
    let millis = this.getYearMillis(year);
    if (month > 1) {
      millis = toJavaLong(millis + this.getTotalMillisByYearMonth(year, (month - 1) | 0));
    }
    return millis;
  }

  // @port java:org.joda.time.chrono.BaseGJChronology#getYearMonthDayMillis(III)J
  getYearMonthDayMillis(year: number, month: number, dayOfMonth: number): bigint {
    let millis = this.getYearMillis(year);
    if (month > 1) {
      millis = toJavaLong(millis + this.getTotalMillisByYearMonth(year, (month - 1) | 0));
    }
    return toJavaLong(millis + toJavaLong(BigInt((dayOfMonth - 1) | 0) * 86400000n));
  }

  // @port java:org.joda.time.chrono.BaseGJChronology#getYear(J)I
  getYear(instant: bigint): number {
    let oneYear: bigint;
    let yearStart: bigint;
    const unitMillis = this.getAverageMillisPerYear();
    let i2 = toJavaLong(instant + this.getApproxMillisAtEpoch());
    if (i2 < 0n) {
      i2 = toJavaLong(toJavaLong(i2 - unitMillis) + 1n);
    }
    let year = javaLongToInt(javaLongDiv(i2, unitMillis));
    try {
      yearStart = this.getYearMillis(year);
    } catch ($e) {
      caught($e, "ArithmeticException");
      if (instant > 0n) {
        throwJava("ArithmeticException", "Instant too large: " + instant);
      }
      throwJava("ArithmeticException", "Instant too small: " + instant);
    }
    const diff = toJavaLong(instant - yearStart);
    if (diff < 0n) {
      year = (year - 1) | 0;
    } else if (diff >= 31536000000n) {
      oneYear = this.isLeapYear(year) ? 31622400000n : 31536000000n;
      yearStart = toJavaLong(yearStart + oneYear);
      if (yearStart <= instant) {
        year = (year + 1) | 0;
      }
    }
    return year;
  }

  // @port java:org.joda.time.chrono.BaseGJChronology#getMonthOfYear(J)I
  getMonthOfYear$J(millis: bigint): number {
    return this.getMonthOfYear$JI(millis, this.getYear(millis));
  }

  abstract getMonthOfYear$JI(millis: bigint, year: number): number;

  // @port java:org.joda.time.chrono.BaseGJChronology#getDayOfMonth(J)I
  getDayOfMonth$J(millis: bigint): number {
    const year = this.getYear(millis);
    const month = this.getMonthOfYear$JI(millis, year);
    return this.getDayOfMonth$JII(millis, year, month);
  }

  // @port java:org.joda.time.chrono.BaseGJChronology#getDayOfMonth(JI)I
  getDayOfMonth$JI(millis: bigint, year: number): number {
    const month = this.getMonthOfYear$JI(millis, year);
    return this.getDayOfMonth$JII(millis, year, month);
  }

  // @port java:org.joda.time.chrono.BaseGJChronology#getDayOfMonth(JII)I
  getDayOfMonth$JII(millis: bigint, year: number, month: number): number {
    let dateMillis = this.getYearMillis(year);
    if (month > 1) {
      dateMillis = toJavaLong(dateMillis + this.getTotalMillisByYearMonth(year, (month - 1) | 0));
    }
    return (javaLongToInt(javaLongDiv(toJavaLong(millis - dateMillis), 86400000n)) + 1) | 0;
  }

  // @port java:org.joda.time.chrono.BaseGJChronology#getDayOfYear(J)I
  getDayOfYear$J(instant: bigint): number {
    return this.getDayOfYear$JI(instant, this.getYear(instant));
  }

  // @port java:org.joda.time.chrono.BaseGJChronology#getDayOfYear(JI)I
  getDayOfYear$JI(instant: bigint, year: number): number {
    const yearStart = this.getYearMillis(year);
    return (javaLongToInt(javaLongDiv(toJavaLong(instant - yearStart), 86400000n)) + 1) | 0;
  }

  // @port java:org.joda.time.chrono.BaseGJChronology#getWeekyear(J)I
  getWeekyear(instant: bigint): number {
    const year = this.getYear(instant);
    const week = this.getWeekOfWeekyear$JI(instant, year);
    if (week === 1) {
      return this.getYear(toJavaLong(instant + 604800000n));
    }
    if (week > 51) {
      return this.getYear(toJavaLong(instant - 1209600000n));
    }
    return year;
  }

  // @port java:org.joda.time.chrono.BaseGJChronology#getWeekOfWeekyear(J)I
  getWeekOfWeekyear$J(instant: bigint): number {
    return this.getWeekOfWeekyear$JI(instant, this.getYear(instant));
  }

  // @port java:org.joda.time.chrono.BaseGJChronology#getWeekOfWeekyear(JI)I
  getWeekOfWeekyear$JI(instant: bigint, year: number): number {
    const firstWeekMillis1 = this.getFirstWeekOfYearMillis(year);
    if (instant < firstWeekMillis1) {
      return this.getWeeksInYear((year - 1) | 0);
    }
    const firstWeekMillis2 = this.getFirstWeekOfYearMillis((year + 1) | 0);
    if (instant >= firstWeekMillis2) {
      return 1;
    }
    return (javaLongToInt(javaLongDiv(toJavaLong(instant - firstWeekMillis1), 604800000n)) + 1) | 0;
  }

  // @port java:org.joda.time.chrono.BaseGJChronology#getDayOfWeek(J)I
  getDayOfWeek(instant: bigint): number {
    let daysSince19700101: bigint;
    if (instant >= 0n) {
      daysSince19700101 = javaLongDiv(instant, 86400000n);
    } else {
      daysSince19700101 = javaLongDiv(toJavaLong(instant - 86399999n), 86400000n);
      if (daysSince19700101 < -3n) {
        return (7 + javaLongToInt(javaLongRem(toJavaLong(daysSince19700101 + 4n), 7n))) | 0;
      }
    }
    return (1 + javaLongToInt(javaLongRem(toJavaLong(daysSince19700101 + 3n), 7n))) | 0;
  }

  // @port java:org.joda.time.chrono.BaseGJChronology#getMillisOfDay(J)I
  getMillisOfDay(instant: bigint): number {
    if (instant >= 0n) {
      return javaLongToInt(javaLongRem(instant, 86400000n));
    }
    return (86399999 + javaLongToInt(javaLongRem(toJavaLong(instant + 1n), 86400000n))) | 0;
  }

  // @port java:org.joda.time.chrono.BaseGJChronology#getDaysInMonthMax()I
  getDaysInMonthMax$(): number {
    return 31;
  }

  // @port java:org.joda.time.chrono.BaseGJChronology#getDaysInMonthMax(J)I
  getDaysInMonthMax$J(instant: bigint): number {
    const thisYear = this.getYear(instant);
    const thisMonth = this.getMonthOfYear$JI(instant, thisYear);
    return this.getDaysInYearMonth(thisYear, thisMonth);
  }

  abstract getDaysInMonthMaxForSet(instant: bigint, value: number): number;
  abstract getDateMidnightMillis(year: number, monthOfYear: number, dayOfMonth: number): bigint;
  abstract isLeapYear(year: number): boolean;
  abstract getDaysInYearMonth(year: number, month: number): number;
  abstract getTotalMillisByYearMonth(year: number, month: number): bigint;
  abstract calculateFirstDayOfYearMillis(year: number): bigint;
  abstract getMinYear(): number;
  abstract getMaxYear(): number;
  abstract getAverageMillisPerYear(): bigint;
  abstract getAverageMillisPerMonth(): bigint;
  abstract getApproxMillisAtEpoch(): bigint;
  abstract setYear(instant: bigint, year: number): bigint;

  // @port java:org.joda.time.chrono.BaseGJChronology#getYearInfo(I)Lorg/joda/time/chrono/BaseGJChronology$YearInfo;
  private getYearInfo(year: number): BaseGJChronology$YearInfo {
    const cache = this.iYearInfoCache;
    const index = year & this.iYearInfoCacheMask;
    let info = at(cache, index);
    if (info === null || info.iYear !== year) {
      info = BaseGJChronology$YearInfo.new$IJ(year, this.calculateFirstDayOfYearMillis(year));
      aset(cache, index, info);
    }
    return info;
  }

  // @port java:org.joda.time.chrono.BaseGJChronology#access$000()Lorg/joda/time/DurationField;
  static access$000(): DurationField | null {
    initClass(BaseGJChronology);
    return BaseGJChronology.cHalfdaysField;
  }

  // @port java:org.joda.time.chrono.BaseGJChronology#access$100()Lorg/joda/time/DurationField;
  static access$100(): DurationField | null {
    initClass(BaseGJChronology);
    return BaseGJChronology.cDaysField;
  }

  // @port java:org.joda.time.chrono.BaseGJChronology#<clinit>()V
  static $clinit(): void {
    // Every static starts at its JVM default, as in a fresh class loader.
    BaseGJChronology.cMillisField = null;
    BaseGJChronology.cSecondsField = null;
    BaseGJChronology.cMinutesField = null;
    BaseGJChronology.cHoursField = null;
    BaseGJChronology.cHalfdaysField = null;
    BaseGJChronology.cDaysField = null;
    BaseGJChronology.cWeeksField = null;
    BaseGJChronology.cMillisOfSecondField = null;
    BaseGJChronology.cMillisOfDayField = null;
    BaseGJChronology.cSecondOfMinuteField = null;
    BaseGJChronology.cSecondOfDayField = null;
    BaseGJChronology.cMinuteOfHourField = null;
    BaseGJChronology.cMinuteOfDayField = null;
    BaseGJChronology.cHourOfDayField = null;
    BaseGJChronology.cHourOfHalfdayField = null;
    BaseGJChronology.cClockhourOfDayField = null;
    BaseGJChronology.cClockhourOfHalfdayField = null;
    BaseGJChronology.cHalfdayOfDayField = null;
    BaseGJChronology.cMillisField = MillisDurationField.INSTANCE;
    BaseGJChronology.cSecondsField = PreciseDurationField.new$OJ(DurationFieldType.seconds(), 1000n);
    BaseGJChronology.cMinutesField = PreciseDurationField.new$OJ(DurationFieldType.minutes(), 60000n);
    BaseGJChronology.cHoursField = PreciseDurationField.new$OJ(DurationFieldType.hours(), 3600000n);
    BaseGJChronology.cHalfdaysField = PreciseDurationField.new$OJ(DurationFieldType.halfdays(), 43200000n);
    BaseGJChronology.cDaysField = PreciseDurationField.new$OJ(DurationFieldType.days(), 86400000n);
    BaseGJChronology.cWeeksField = PreciseDurationField.new$OJ(DurationFieldType.weeks(), 604800000n);
    BaseGJChronology.cMillisOfSecondField = PreciseDateTimeField.new$OOO(DateTimeFieldType.millisOfSecond(), BaseGJChronology.cMillisField, BaseGJChronology.cSecondsField);
    BaseGJChronology.cMillisOfDayField = PreciseDateTimeField.new$OOO(DateTimeFieldType.millisOfDay(), BaseGJChronology.cMillisField, BaseGJChronology.cDaysField);
    BaseGJChronology.cSecondOfMinuteField = PreciseDateTimeField.new$OOO(DateTimeFieldType.secondOfMinute(), BaseGJChronology.cSecondsField, BaseGJChronology.cMinutesField);
    BaseGJChronology.cSecondOfDayField = PreciseDateTimeField.new$OOO(DateTimeFieldType.secondOfDay(), BaseGJChronology.cSecondsField, BaseGJChronology.cDaysField);
    BaseGJChronology.cMinuteOfHourField = PreciseDateTimeField.new$OOO(DateTimeFieldType.minuteOfHour(), BaseGJChronology.cMinutesField, BaseGJChronology.cHoursField);
    BaseGJChronology.cMinuteOfDayField = PreciseDateTimeField.new$OOO(DateTimeFieldType.minuteOfDay(), BaseGJChronology.cMinutesField, BaseGJChronology.cDaysField);
    BaseGJChronology.cHourOfDayField = PreciseDateTimeField.new$OOO(DateTimeFieldType.hourOfDay(), BaseGJChronology.cHoursField, BaseGJChronology.cDaysField);
    BaseGJChronology.cHourOfHalfdayField = PreciseDateTimeField.new$OOO(DateTimeFieldType.hourOfHalfday(), BaseGJChronology.cHoursField, BaseGJChronology.cHalfdaysField);
    BaseGJChronology.cClockhourOfDayField = ZeroIsMaxDateTimeField.new$OO(BaseGJChronology.cHourOfDayField, DateTimeFieldType.clockhourOfDay());
    BaseGJChronology.cClockhourOfHalfdayField = ZeroIsMaxDateTimeField.new$OO(BaseGJChronology.cHourOfHalfdayField, DateTimeFieldType.clockhourOfHalfday());
    BaseGJChronology.cHalfdayOfDayField = BaseGJChronology$HalfdayField.new$();
  }
}

// @port java:org.joda.time.chrono.BaseGJChronology$YearInfo
// A private static nested class: the first instant of one year, cached by getYearInfo.
export class BaseGJChronology$YearInfo {
  static readonly $javaName: string = "org.joda.time.chrono.BaseGJChronology$YearInfo";

  // @port java:org.joda.time.chrono.BaseGJChronology$YearInfo#iYear:I
  iYear: number = 0;
  // @port java:org.joda.time.chrono.BaseGJChronology$YearInfo#iFirstDayMillis:J
  iFirstDayMillis: bigint = 0n;

  // @port java:org.joda.time.chrono.BaseGJChronology$YearInfo#<init>(IJ)V
  protected init$IJ(year: number, firstDayMillis: bigint): void {
    // super(): java.lang.Object
    this.iYear = year;
    this.iFirstDayMillis = firstDayMillis;
  }
  static new$IJ(year: number, firstDayMillis: bigint): BaseGJChronology$YearInfo {
    const o = new BaseGJChronology$YearInfo();
    o.init$IJ(year, firstDayMillis);
    return o;
  }
}

// @port java:org.joda.time.chrono.BaseGJChronology$HalfdayField
// A private static nested class: halfdayOfDay, whose text is GJLocaleSymbols'. Its constructor reads
// BaseGJChronology's private cHalfdaysField and cDaysField through the synthetic access$000 and access$100.
export class BaseGJChronology$HalfdayField extends PreciseDateTimeField {
  static override readonly $javaName: string = "org.joda.time.chrono.BaseGJChronology$HalfdayField";

  // @port java:org.joda.time.chrono.BaseGJChronology$HalfdayField#<init>()V
  protected override init$(): void {
    super.init$OOO(DateTimeFieldType.halfdayOfDay(), BaseGJChronology.access$000(), BaseGJChronology.access$100());
  }
  static new$(): BaseGJChronology$HalfdayField {
    const o = new BaseGJChronology$HalfdayField();
    o.init$();
    return o;
  }

  // @port java:org.joda.time.chrono.BaseGJChronology$HalfdayField#set(JLjava/lang/String;Ljava/util/Locale;)J
  override set$JSO(millis: bigint, text: string | null, locale: JavaLocale | null): bigint {
    return this.set$JI(millis, GJLocaleSymbols.forLocale(locale).halfdayTextToValue(text));
  }
}

registerClass(BaseGJChronology);
registerClass(BaseGJChronology$YearInfo);
registerClass(BaseGJChronology$HalfdayField);
