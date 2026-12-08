// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.chrono.BasicDayOfYearDateTimeField
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/chrono/BasicDayOfYearDateTimeField.java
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

export class BasicDayOfYearDateTimeField extends PreciseDurationDateTimeField {
  static override readonly $javaName: string = "org.joda.time.chrono.BasicDayOfYearDateTimeField";

  // @port java:org.joda.time.chrono.BasicDayOfYearDateTimeField#iChronology:Lorg/joda/time/chrono/BaseGJChronology;
  private iChronology$$BasicDayOfYearDateTimeField: BaseGJChronology | null = null;

  // @port java:org.joda.time.chrono.BasicDayOfYearDateTimeField#<init>(Lorg/joda/time/chrono/BaseGJChronology;Lorg/joda/time/DurationField;)V
  protected override init$OO(chronology: BaseGJChronology | DateTimeFieldType | null, days: DurationField | null): void {
    super.init$OO(DateTimeFieldType.dayOfYear(), days);
    this.iChronology$$BasicDayOfYearDateTimeField = chronology as BaseGJChronology | null;
  }
  static new$OO(chronology: BaseGJChronology | null, days: DurationField | null): BasicDayOfYearDateTimeField {
    const o = new BasicDayOfYearDateTimeField();
    o.init$OO(chronology, days);
    return o;
  }

  // @port java:org.joda.time.chrono.BasicDayOfYearDateTimeField#get(J)I
  override get(instant: bigint): number {
    return this.iChronology$$BasicDayOfYearDateTimeField!.getDayOfYear$J(instant);
  }

  // @port java:org.joda.time.chrono.BasicDayOfYearDateTimeField#getRangeDurationField()Lorg/joda/time/DurationField;
  override getRangeDurationField(): DurationField | null {
    return this.iChronology$$BasicDayOfYearDateTimeField!.years();
  }

  // @port java:org.joda.time.chrono.BasicDayOfYearDateTimeField#getMinimumValue()I
  override getMinimumValue$(): number {
    return 1;
  }

  // @port java:org.joda.time.chrono.BasicDayOfYearDateTimeField#getMaximumValue()I
  override getMaximumValue$(): number {
    return 366;
  }

  // @port java:org.joda.time.chrono.BasicDayOfYearDateTimeField#getMaximumValue(J)I
  override getMaximumValue$J(instant: bigint): number {
    const year = this.iChronology$$BasicDayOfYearDateTimeField!.getYear(instant);
    return this.iChronology$$BasicDayOfYearDateTimeField!.getDaysInYear(year);
  }

  // @port java:org.joda.time.chrono.BasicDayOfYearDateTimeField#getMaximumValueForSet(JI)I
  protected override getMaximumValueForSet(instant: bigint, value: number): number {
    return value > 365 ? this.getMaximumValue$J(instant) : 365;
  }
}

registerClass(BasicDayOfYearDateTimeField);
