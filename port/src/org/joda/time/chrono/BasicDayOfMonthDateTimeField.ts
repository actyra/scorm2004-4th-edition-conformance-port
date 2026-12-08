// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.chrono.BasicDayOfMonthDateTimeField
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/chrono/BasicDayOfMonthDateTimeField.java
// (Vineflower's text is the same). Package-private and final in Java.
//
// Only the members the Joda slice reaches are translated (docs/design/joda-slice.md): not the two
// ReadablePartial getMaximumValue overloads and readResolve. set(long, int) is PreciseDurationDateTimeField's.
//
// The constructor (BaseGJChronology, DurationField) is init$OO by ledger/ts-names.json, the name
// PreciseDurationDateTimeField's (DateTimeFieldType, DurationField) constructor has too; the first parameter
// is declared as the union of both types and narrowed where it is used (translation-conventions.md
// section 3).
import { registerClass } from "../../../../java/classes.ts";
import type { DurationField } from "../DurationField.ts";
import { DateTimeFieldType, PreciseDurationDateTimeField } from "../cycle.ts";
import type { BaseGJChronology } from "../cycle.ts";

export class BasicDayOfMonthDateTimeField extends PreciseDurationDateTimeField {
  static override readonly $javaName: string = "org.joda.time.chrono.BasicDayOfMonthDateTimeField";

  // @port java:org.joda.time.chrono.BasicDayOfMonthDateTimeField#iChronology:Lorg/joda/time/chrono/BaseGJChronology;
  private iChronology$$BasicDayOfMonthDateTimeField: BaseGJChronology | null = null;

  // @port java:org.joda.time.chrono.BasicDayOfMonthDateTimeField#<init>(Lorg/joda/time/chrono/BaseGJChronology;Lorg/joda/time/DurationField;)V
  protected override init$OO(chronology: BaseGJChronology | DateTimeFieldType | null, days: DurationField | null): void {
    super.init$OO(DateTimeFieldType.dayOfMonth(), days);
    this.iChronology$$BasicDayOfMonthDateTimeField = chronology as BaseGJChronology | null;
  }
  static new$OO(chronology: BaseGJChronology | null, days: DurationField | null): BasicDayOfMonthDateTimeField {
    const o = new BasicDayOfMonthDateTimeField();
    o.init$OO(chronology, days);
    return o;
  }

  // @port java:org.joda.time.chrono.BasicDayOfMonthDateTimeField#get(J)I
  override get(instant: bigint): number {
    return this.iChronology$$BasicDayOfMonthDateTimeField!.getDayOfMonth$J(instant);
  }

  // @port java:org.joda.time.chrono.BasicDayOfMonthDateTimeField#getRangeDurationField()Lorg/joda/time/DurationField;
  override getRangeDurationField(): DurationField | null {
    return this.iChronology$$BasicDayOfMonthDateTimeField!.months();
  }

  // @port java:org.joda.time.chrono.BasicDayOfMonthDateTimeField#getMinimumValue()I
  override getMinimumValue$(): number {
    return 1;
  }

  // @port java:org.joda.time.chrono.BasicDayOfMonthDateTimeField#getMaximumValue()I
  override getMaximumValue$(): number {
    return this.iChronology$$BasicDayOfMonthDateTimeField!.getDaysInMonthMax$();
  }

  // @port java:org.joda.time.chrono.BasicDayOfMonthDateTimeField#getMaximumValue(J)I
  override getMaximumValue$J(instant: bigint): number {
    return this.iChronology$$BasicDayOfMonthDateTimeField!.getDaysInMonthMax$J(instant);
  }

  // @port java:org.joda.time.chrono.BasicDayOfMonthDateTimeField#getMaximumValueForSet(JI)I
  protected override getMaximumValueForSet(instant: bigint, value: number): number {
    return this.iChronology$$BasicDayOfMonthDateTimeField!.getDaysInMonthMaxForSet(instant, value);
  }
}

registerClass(BasicDayOfMonthDateTimeField);
