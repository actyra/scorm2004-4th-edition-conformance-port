// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.chrono.BasicYearDateTimeField
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/chrono/BasicYearDateTimeField.java
// (Vineflower's text is the same). Package-private in Java.
//
// Only the members the Joda slice reaches are translated (docs/design/joda-slice.md): not isLenient,
// addWrapField, getDifferenceAsLong, getLeapAmount, roundCeiling and readResolve. iChronology is protected
// in Java.
//
// The constructor (BaseGJChronology) is init$O by ledger/ts-names.json, the name BaseDateTimeField's
// (DateTimeFieldType) constructor has too; the parameter is declared as the union of both types and
// narrowed where it is used (translation-conventions.md section 3).
import { registerClass } from "../../../../java/classes.ts";
import { toJavaLong } from "../../../../java/runtime.ts";
import type { DurationField } from "../DurationField.ts";
import { DateTimeFieldType, FieldUtils, ImpreciseDateTimeField } from "../cycle.ts";
import type { BaseGJChronology } from "../cycle.ts";

export class BasicYearDateTimeField extends ImpreciseDateTimeField {
  static override readonly $javaName: string = "org.joda.time.chrono.BasicYearDateTimeField";

  // @port java:org.joda.time.chrono.BasicYearDateTimeField#iChronology:Lorg/joda/time/chrono/BaseGJChronology;
  protected iChronology$$BasicYearDateTimeField: BaseGJChronology | null = null;

  // @port java:org.joda.time.chrono.BasicYearDateTimeField#<init>(Lorg/joda/time/chrono/BaseGJChronology;)V
  protected override init$O(chronology: BaseGJChronology | DateTimeFieldType | null): void {
    const chrono = chronology as BaseGJChronology | null;
    super.init$OJ(DateTimeFieldType.year(), chrono!.getAverageMillisPerYear());
    this.iChronology$$BasicYearDateTimeField = chrono;
  }
  static new$O(chronology: BaseGJChronology | null): BasicYearDateTimeField {
    const o = new BasicYearDateTimeField();
    o.init$O(chronology);
    return o;
  }

  // @port java:org.joda.time.chrono.BasicYearDateTimeField#get(J)I
  override get(instant: bigint): number {
    return this.iChronology$$BasicYearDateTimeField!.getYear(instant);
  }

  // @port java:org.joda.time.chrono.BasicYearDateTimeField#add(JI)J
  override add$JI(instant: bigint, years: number): bigint {
    if (years === 0) {
      return instant;
    }
    const thisYear = this.get(instant);
    const newYear = FieldUtils.safeAdd$II(thisYear, years);
    return this.set$JI(instant, newYear);
  }

  // @port java:org.joda.time.chrono.BasicYearDateTimeField#add(JJ)J
  override add$JJ(instant: bigint, years: bigint): bigint {
    return this.add$JI(instant, FieldUtils.safeToInt(years));
  }

  // @port java:org.joda.time.chrono.BasicYearDateTimeField#set(JI)J
  override set$JI(instant: bigint, year: number): bigint {
    FieldUtils.verifyValueBounds$DateTimeFieldIII(this, year, this.iChronology$$BasicYearDateTimeField!.getMinYear(), this.iChronology$$BasicYearDateTimeField!.getMaxYear());
    return this.iChronology$$BasicYearDateTimeField!.setYear(instant, year);
  }

  // @port java:org.joda.time.chrono.BasicYearDateTimeField#getRangeDurationField()Lorg/joda/time/DurationField;
  override getRangeDurationField(): DurationField | null {
    return null;
  }

  // @port java:org.joda.time.chrono.BasicYearDateTimeField#isLeap(J)Z
  override isLeap(instant: bigint): boolean {
    return this.iChronology$$BasicYearDateTimeField!.isLeapYear(this.get(instant));
  }

  // @port java:org.joda.time.chrono.BasicYearDateTimeField#getLeapDurationField()Lorg/joda/time/DurationField;
  override getLeapDurationField(): DurationField | null {
    return this.iChronology$$BasicYearDateTimeField!.days();
  }

  // @port java:org.joda.time.chrono.BasicYearDateTimeField#getMinimumValue()I
  override getMinimumValue$(): number {
    return this.iChronology$$BasicYearDateTimeField!.getMinYear();
  }

  // @port java:org.joda.time.chrono.BasicYearDateTimeField#getMaximumValue()I
  override getMaximumValue$(): number {
    return this.iChronology$$BasicYearDateTimeField!.getMaxYear();
  }

  // @port java:org.joda.time.chrono.BasicYearDateTimeField#roundFloor(J)J
  override roundFloor(instant: bigint): bigint {
    return this.iChronology$$BasicYearDateTimeField!.getYearMillis(this.get(instant));
  }

  // @port java:org.joda.time.chrono.BasicYearDateTimeField#remainder(J)J
  override remainder(instant: bigint): bigint {
    return toJavaLong(instant - this.roundFloor(instant));
  }
}

registerClass(BasicYearDateTimeField);
