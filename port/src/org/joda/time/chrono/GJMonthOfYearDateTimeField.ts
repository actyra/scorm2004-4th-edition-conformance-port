// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.chrono.GJMonthOfYearDateTimeField
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/chrono/GJMonthOfYearDateTimeField.java
// (Vineflower writes add and set with else-blocks and without assignments inside expressions; read side
// by side, the two are equivalent). Package-private and final in Java.
//
// Only the members the Joda slice reaches are translated (docs/design/joda-slice.md): not isLenient,
// getAsText, getAsShortText, addWrapField, getDifferenceAsLong, getLeapAmount, the text-length getters and
// readResolve. MIN and MAX are compile-time constants javac folded into their uses (1 and 12).
//
// The constructor (BaseGJChronology) is init$O by ledger/ts-names.json, the name BaseDateTimeField's
// (DateTimeFieldType) constructor has too. A constructor body only ever runs through new$ or an explicit
// super.init$..., never through dispatch, so the parameter is declared as the union of both types and
// narrowed where it is used (translation-conventions.md section 3).
//
// Int arithmetic wraps (`| 0`); `/` and `%` on ints have a non-zero divisor (12) and truncate as Java does.
// Math.abs is javaMathAbsInt / javaMathAbsLong, which keep Java's result at MIN_VALUE. Long arithmetic wraps
// (toJavaLong) and divides with javaLongDiv / javaLongRem.
import { registerClass } from "../../../../java/classes.ts";
import type { JavaLocale } from "../../../../java/Locale.ts";
import { javaMathAbsInt, javaMathAbsLong } from "../../../../java/math.ts";
import { javaLongDiv, javaLongRem, javaLongToInt, throwJava, toJavaLong } from "../../../../java/runtime.ts";
import type { DurationField } from "../DurationField.ts";
import { DateTimeFieldType, FieldUtils, GJLocaleSymbols, ImpreciseDateTimeField } from "../cycle.ts";
import type { BaseGJChronology } from "../cycle.ts";

export class GJMonthOfYearDateTimeField extends ImpreciseDateTimeField {
  static override readonly $javaName: string = "org.joda.time.chrono.GJMonthOfYearDateTimeField";

  // @port java:org.joda.time.chrono.GJMonthOfYearDateTimeField#iChronology:Lorg/joda/time/chrono/BaseGJChronology;
  private iChronology$$GJMonthOfYearDateTimeField: BaseGJChronology | null = null;

  // @port java:org.joda.time.chrono.GJMonthOfYearDateTimeField#<init>(Lorg/joda/time/chrono/BaseGJChronology;)V
  protected override init$O(chronology: BaseGJChronology | DateTimeFieldType | null): void {
    const chrono = chronology as BaseGJChronology | null;
    super.init$OJ(DateTimeFieldType.monthOfYear(), chrono!.getAverageMillisPerMonth());
    this.iChronology$$GJMonthOfYearDateTimeField = chrono;
  }
  static new$O(chronology: BaseGJChronology | null): GJMonthOfYearDateTimeField {
    const o = new GJMonthOfYearDateTimeField();
    o.init$O(chronology);
    return o;
  }

  // @port java:org.joda.time.chrono.GJMonthOfYearDateTimeField#get(J)I
  override get(instant: bigint): number {
    return this.iChronology$$GJMonthOfYearDateTimeField!.getMonthOfYear$J(instant);
  }

  // @port java:org.joda.time.chrono.GJMonthOfYearDateTimeField#add(JI)J
  override add$JI(instant: bigint, months: number): bigint {
    let yearToUse: number;
    if (months === 0) {
      return instant;
    }
    const timePart = BigInt(this.iChronology$$GJMonthOfYearDateTimeField!.getMillisOfDay(instant));
    const thisYear = this.iChronology$$GJMonthOfYearDateTimeField!.getYear(instant);
    const thisMonth = this.iChronology$$GJMonthOfYearDateTimeField!.getMonthOfYear$JI(instant, thisYear);
    let monthToUse = (thisMonth - 1 + months) | 0;
    if (monthToUse >= 0) {
      yearToUse = (thisYear + ((monthToUse / 12) | 0)) | 0;
      monthToUse = ((monthToUse % 12) + 1) | 0;
    } else {
      yearToUse = (thisYear + ((monthToUse / 12) | 0) - 1) | 0;
      let remMonthToUse = (monthToUse = javaMathAbsInt(monthToUse)) % 12;
      if (remMonthToUse === 0) {
        remMonthToUse = 12;
      }
      if ((monthToUse = (12 - remMonthToUse + 1) | 0) === 1) {
        yearToUse = (yearToUse + 1) | 0;
      }
    }
    let dayToUse = this.iChronology$$GJMonthOfYearDateTimeField!.getDayOfMonth$JII(instant, thisYear, thisMonth);
    const maxDay = this.iChronology$$GJMonthOfYearDateTimeField!.getDaysInYearMonth(yearToUse, monthToUse);
    if (dayToUse > maxDay) {
      dayToUse = maxDay;
    }
    const datePart = this.iChronology$$GJMonthOfYearDateTimeField!.getYearMonthDayMillis(yearToUse, monthToUse, dayToUse);
    return toJavaLong(datePart + timePart);
  }

  // @port java:org.joda.time.chrono.GJMonthOfYearDateTimeField#add(JJ)J
  override add$JJ(instant: bigint, months: bigint): bigint {
    let maxDay: number;
    let yearToUse: bigint;
    const i_months = javaLongToInt(months);
    if (BigInt(i_months) === months) {
      return this.add$JI(instant, i_months);
    }
    const timePart = BigInt(this.iChronology$$GJMonthOfYearDateTimeField!.getMillisOfDay(instant));
    const thisYear = this.iChronology$$GJMonthOfYearDateTimeField!.getYear(instant);
    const thisMonth = this.iChronology$$GJMonthOfYearDateTimeField!.getMonthOfYear$JI(instant, thisYear);
    let monthToUse = toJavaLong(BigInt((thisMonth - 1) | 0) + months);
    if (monthToUse >= 0n) {
      yearToUse = toJavaLong(BigInt(thisYear) + javaLongDiv(monthToUse, 12n));
      monthToUse = toJavaLong(javaLongRem(monthToUse, 12n) + 1n);
    } else {
      yearToUse = toJavaLong(toJavaLong(BigInt(thisYear) + javaLongDiv(monthToUse, 12n)) - 1n);
      let remMonthToUse = javaLongToInt(javaLongRem((monthToUse = javaMathAbsLong(monthToUse)), 12n));
      if (remMonthToUse === 0) {
        remMonthToUse = 12;
      }
      if ((monthToUse = BigInt((12 - remMonthToUse + 1) | 0)) === 1n) {
        yearToUse = toJavaLong(yearToUse + 1n);
      }
    }
    if (yearToUse < BigInt(this.iChronology$$GJMonthOfYearDateTimeField!.getMinYear()) || yearToUse > BigInt(this.iChronology$$GJMonthOfYearDateTimeField!.getMaxYear())) {
      throwJava("IllegalArgumentException", "Magnitude of add amount is too large: " + months);
    }
    const i_yearToUse = javaLongToInt(yearToUse);
    const i_monthToUse = javaLongToInt(monthToUse);
    let dayToUse = this.iChronology$$GJMonthOfYearDateTimeField!.getDayOfMonth$JII(instant, thisYear, thisMonth);
    if (dayToUse > (maxDay = this.iChronology$$GJMonthOfYearDateTimeField!.getDaysInYearMonth(i_yearToUse, i_monthToUse))) {
      dayToUse = maxDay;
    }
    const datePart = this.iChronology$$GJMonthOfYearDateTimeField!.getYearMonthDayMillis(i_yearToUse, i_monthToUse, dayToUse);
    return toJavaLong(datePart + timePart);
  }

  // @port java:org.joda.time.chrono.GJMonthOfYearDateTimeField#set(JI)J
  override set$JI(instant: bigint, month: number): bigint {
    FieldUtils.verifyValueBounds$DateTimeFieldIII(this, month, 1, 12);
    const thisYear = this.iChronology$$GJMonthOfYearDateTimeField!.getYear(instant);
    let thisDom = this.iChronology$$GJMonthOfYearDateTimeField!.getDayOfMonth$JI(instant, thisYear);
    const maxDom = this.iChronology$$GJMonthOfYearDateTimeField!.getDaysInYearMonth(thisYear, month);
    if (thisDom > maxDom) {
      thisDom = maxDom;
    }
    return toJavaLong(this.iChronology$$GJMonthOfYearDateTimeField!.getYearMonthDayMillis(thisYear, month, thisDom) + BigInt(this.iChronology$$GJMonthOfYearDateTimeField!.getMillisOfDay(instant)));
  }

  // @port java:org.joda.time.chrono.GJMonthOfYearDateTimeField#convertText(Ljava/lang/String;Ljava/util/Locale;)I
  protected override convertText(text: string | null, locale: JavaLocale | null): number {
    return GJLocaleSymbols.forLocale(locale).monthOfYearTextToValue(text);
  }

  // @port java:org.joda.time.chrono.GJMonthOfYearDateTimeField#getRangeDurationField()Lorg/joda/time/DurationField;
  override getRangeDurationField(): DurationField | null {
    return this.iChronology$$GJMonthOfYearDateTimeField!.years();
  }

  // @port java:org.joda.time.chrono.GJMonthOfYearDateTimeField#isLeap(J)Z
  override isLeap(instant: bigint): boolean {
    const thisYear = this.iChronology$$GJMonthOfYearDateTimeField!.getYear(instant);
    const thisMonth = this.iChronology$$GJMonthOfYearDateTimeField!.getMonthOfYear$JI(instant, thisYear);
    if (thisMonth !== 2) {
      return false;
    }
    return 29 === this.iChronology$$GJMonthOfYearDateTimeField!.getDaysInYearMonth(thisYear, thisMonth);
  }

  // @port java:org.joda.time.chrono.GJMonthOfYearDateTimeField#getLeapDurationField()Lorg/joda/time/DurationField;
  override getLeapDurationField(): DurationField | null {
    return this.iChronology$$GJMonthOfYearDateTimeField!.days();
  }

  // @port java:org.joda.time.chrono.GJMonthOfYearDateTimeField#getMinimumValue()I
  override getMinimumValue$(): number {
    return 1;
  }

  // @port java:org.joda.time.chrono.GJMonthOfYearDateTimeField#getMaximumValue()I
  override getMaximumValue$(): number {
    return 12;
  }

  // @port java:org.joda.time.chrono.GJMonthOfYearDateTimeField#roundFloor(J)J
  override roundFloor(instant: bigint): bigint {
    const year = this.iChronology$$GJMonthOfYearDateTimeField!.getYear(instant);
    const month = this.iChronology$$GJMonthOfYearDateTimeField!.getMonthOfYear$JI(instant, year);
    return this.iChronology$$GJMonthOfYearDateTimeField!.getYearMonthMillis(year, month);
  }

  // @port java:org.joda.time.chrono.GJMonthOfYearDateTimeField#remainder(J)J
  override remainder(instant: bigint): bigint {
    return toJavaLong(instant - this.roundFloor(instant));
  }
}

registerClass(GJMonthOfYearDateTimeField);
