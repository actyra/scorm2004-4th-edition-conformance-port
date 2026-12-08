// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.chrono.BasicWeekyearDateTimeField
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/chrono/BasicWeekyearDateTimeField.java
// (Vineflower writes add and set with else-blocks and without assignments inside expressions; read side
// by side, the two are equivalent). Package-private and final in Java.
//
// Only the members the Joda slice reaches are translated (docs/design/joda-slice.md): not isLenient,
// addWrapField, getDifferenceAsLong, getLeapAmount and readResolve. WEEK_53 is a compile-time constant javac
// folded into getDifferenceAsLong.
//
// The constructor (BaseGJChronology) is init$O by ledger/ts-names.json, the name BaseDateTimeField's
// (DateTimeFieldType) constructor has too; the parameter is declared as the union of both types and
// narrowed where it is used (translation-conventions.md section 3).
//
// Int sums wrap (`| 0`); Math.abs(int) is javaMathAbsInt, which keeps Integer.MIN_VALUE as Java does (a
// year of MIN_VALUE reaches it through add's wrapped sum). Long arithmetic wraps (toJavaLong).
import { registerClass } from "../../../../java/classes.ts";
import { javaMathAbsInt } from "../../../../java/math.ts";
import { toJavaLong } from "../../../../java/runtime.ts";
import type { DurationField } from "../DurationField.ts";
import { DateTimeFieldType, FieldUtils, ImpreciseDateTimeField } from "../cycle.ts";
import type { BaseGJChronology } from "../cycle.ts";

export class BasicWeekyearDateTimeField extends ImpreciseDateTimeField {
  static override readonly $javaName: string = "org.joda.time.chrono.BasicWeekyearDateTimeField";

  // @port java:org.joda.time.chrono.BasicWeekyearDateTimeField#iChronology:Lorg/joda/time/chrono/BaseGJChronology;
  private iChronology$$BasicWeekyearDateTimeField: BaseGJChronology | null = null;

  // @port java:org.joda.time.chrono.BasicWeekyearDateTimeField#<init>(Lorg/joda/time/chrono/BaseGJChronology;)V
  protected override init$O(chronology: BaseGJChronology | DateTimeFieldType | null): void {
    const chrono = chronology as BaseGJChronology | null;
    super.init$OJ(DateTimeFieldType.weekyear(), chrono!.getAverageMillisPerYear());
    this.iChronology$$BasicWeekyearDateTimeField = chrono;
  }
  static new$O(chronology: BaseGJChronology | null): BasicWeekyearDateTimeField {
    const o = new BasicWeekyearDateTimeField();
    o.init$O(chronology);
    return o;
  }

  // @port java:org.joda.time.chrono.BasicWeekyearDateTimeField#get(J)I
  override get(instant: bigint): number {
    return this.iChronology$$BasicWeekyearDateTimeField!.getWeekyear(instant);
  }

  // @port java:org.joda.time.chrono.BasicWeekyearDateTimeField#add(JI)J
  override add$JI(instant: bigint, years: number): bigint {
    if (years === 0) {
      return instant;
    }
    return this.set$JI(instant, (this.get(instant) + years) | 0);
  }

  // @port java:org.joda.time.chrono.BasicWeekyearDateTimeField#add(JJ)J
  override add$JJ(instant: bigint, value: bigint): bigint {
    return this.add$JI(instant, FieldUtils.safeToInt(value));
  }

  // @port java:org.joda.time.chrono.BasicWeekyearDateTimeField#set(JI)J
  override set$JI(instant: bigint, year: number): bigint {
    FieldUtils.verifyValueBounds$DateTimeFieldIII(this, javaMathAbsInt(year), this.iChronology$$BasicWeekyearDateTimeField!.getMinYear(), this.iChronology$$BasicWeekyearDateTimeField!.getMaxYear());
    const thisWeekyear = this.get(instant);
    if (thisWeekyear === year) {
      return instant;
    }
    const thisDow = this.iChronology$$BasicWeekyearDateTimeField!.getDayOfWeek(instant);
    const weeksInFromYear = this.iChronology$$BasicWeekyearDateTimeField!.getWeeksInYear(thisWeekyear);
    const weeksInToYear = this.iChronology$$BasicWeekyearDateTimeField!.getWeeksInYear(year);
    const maxOutWeeks = weeksInToYear < weeksInFromYear ? weeksInToYear : weeksInFromYear;
    let setToWeek = this.iChronology$$BasicWeekyearDateTimeField!.getWeekOfWeekyear$J(instant);
    if (setToWeek > maxOutWeeks) {
      setToWeek = maxOutWeeks;
    }
    let workInstant = instant;
    const workWoyYear = this.get((workInstant = this.iChronology$$BasicWeekyearDateTimeField!.setYear(workInstant, year)));
    if (workWoyYear < year) {
      workInstant = toJavaLong(workInstant + 604800000n);
    } else if (workWoyYear > year) {
      workInstant = toJavaLong(workInstant - 604800000n);
    }
    const currentWoyWeek = this.iChronology$$BasicWeekyearDateTimeField!.getWeekOfWeekyear$J(workInstant);
    workInstant = toJavaLong(workInstant + toJavaLong(BigInt((setToWeek - currentWoyWeek) | 0) * 604800000n));
    workInstant = this.iChronology$$BasicWeekyearDateTimeField!.dayOfWeek()!.set$JI(workInstant, thisDow);
    return workInstant;
  }

  // @port java:org.joda.time.chrono.BasicWeekyearDateTimeField#getRangeDurationField()Lorg/joda/time/DurationField;
  override getRangeDurationField(): DurationField | null {
    return null;
  }

  // @port java:org.joda.time.chrono.BasicWeekyearDateTimeField#isLeap(J)Z
  override isLeap(instant: bigint): boolean {
    return this.iChronology$$BasicWeekyearDateTimeField!.getWeeksInYear(this.iChronology$$BasicWeekyearDateTimeField!.getWeekyear(instant)) > 52;
  }

  // @port java:org.joda.time.chrono.BasicWeekyearDateTimeField#getLeapDurationField()Lorg/joda/time/DurationField;
  override getLeapDurationField(): DurationField | null {
    return this.iChronology$$BasicWeekyearDateTimeField!.weeks();
  }

  // @port java:org.joda.time.chrono.BasicWeekyearDateTimeField#getMinimumValue()I
  override getMinimumValue$(): number {
    return this.iChronology$$BasicWeekyearDateTimeField!.getMinYear();
  }

  // @port java:org.joda.time.chrono.BasicWeekyearDateTimeField#getMaximumValue()I
  override getMaximumValue$(): number {
    return this.iChronology$$BasicWeekyearDateTimeField!.getMaxYear();
  }

  // @port java:org.joda.time.chrono.BasicWeekyearDateTimeField#roundFloor(J)J
  override roundFloor(instant: bigint): bigint {
    instant = this.iChronology$$BasicWeekyearDateTimeField!.weekOfWeekyear()!.roundFloor(instant);
    const wow = this.iChronology$$BasicWeekyearDateTimeField!.getWeekOfWeekyear$J(instant);
    if (wow > 1) {
      instant = toJavaLong(instant - toJavaLong(604800000n * BigInt((wow - 1) | 0)));
    }
    return instant;
  }

  // @port java:org.joda.time.chrono.BasicWeekyearDateTimeField#remainder(J)J
  override remainder(instant: bigint): bigint {
    return toJavaLong(instant - this.roundFloor(instant));
  }
}

registerClass(BasicWeekyearDateTimeField);
