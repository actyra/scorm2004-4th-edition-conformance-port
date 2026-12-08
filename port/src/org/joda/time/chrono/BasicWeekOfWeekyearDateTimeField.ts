// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.chrono.BasicWeekOfWeekyearDateTimeField
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/chrono/BasicWeekOfWeekyearDateTimeField.java
// (Vineflower's text is the same). Package-private and final in Java.
//
// Only the members the Joda slice reaches are translated (docs/design/joda-slice.md): not roundCeiling, the
// two ReadablePartial getMaximumValue overloads and readResolve. set(long, int) is
// PreciseDurationDateTimeField's.
//
// The constructor (BaseGJChronology, DurationField) is init$OO by ledger/ts-names.json, the name
// PreciseDurationDateTimeField's (DateTimeFieldType, DurationField) constructor has too; the first parameter
// is declared as the union of both types and narrowed where it is used (translation-conventions.md
// section 3).
//
// The three-day shift (259200000 ms: weeks start on Monday, 1970-01-01 was a Thursday) wraps as a long
// (toJavaLong).
import { registerClass } from "../../../../java/classes.ts";
import { toJavaLong } from "../../../../java/runtime.ts";
import type { DurationField } from "../DurationField.ts";
import { DateTimeFieldType, PreciseDurationDateTimeField } from "../cycle.ts";
import type { BaseGJChronology } from "../cycle.ts";

export class BasicWeekOfWeekyearDateTimeField extends PreciseDurationDateTimeField {
  static override readonly $javaName: string = "org.joda.time.chrono.BasicWeekOfWeekyearDateTimeField";

  // @port java:org.joda.time.chrono.BasicWeekOfWeekyearDateTimeField#iChronology:Lorg/joda/time/chrono/BaseGJChronology;
  private iChronology$$BasicWeekOfWeekyearDateTimeField: BaseGJChronology | null = null;

  // @port java:org.joda.time.chrono.BasicWeekOfWeekyearDateTimeField#<init>(Lorg/joda/time/chrono/BaseGJChronology;Lorg/joda/time/DurationField;)V
  protected override init$OO(chronology: BaseGJChronology | DateTimeFieldType | null, weeks: DurationField | null): void {
    super.init$OO(DateTimeFieldType.weekOfWeekyear(), weeks);
    this.iChronology$$BasicWeekOfWeekyearDateTimeField = chronology as BaseGJChronology | null;
  }
  static new$OO(chronology: BaseGJChronology | null, weeks: DurationField | null): BasicWeekOfWeekyearDateTimeField {
    const o = new BasicWeekOfWeekyearDateTimeField();
    o.init$OO(chronology, weeks);
    return o;
  }

  // @port java:org.joda.time.chrono.BasicWeekOfWeekyearDateTimeField#get(J)I
  override get(instant: bigint): number {
    return this.iChronology$$BasicWeekOfWeekyearDateTimeField!.getWeekOfWeekyear$J(instant);
  }

  // @port java:org.joda.time.chrono.BasicWeekOfWeekyearDateTimeField#getRangeDurationField()Lorg/joda/time/DurationField;
  override getRangeDurationField(): DurationField | null {
    return this.iChronology$$BasicWeekOfWeekyearDateTimeField!.weekyears();
  }

  // @port java:org.joda.time.chrono.BasicWeekOfWeekyearDateTimeField#roundFloor(J)J
  override roundFloor(instant: bigint): bigint {
    return toJavaLong(super.roundFloor(toJavaLong(instant + 259200000n)) - 259200000n);
  }

  // @port java:org.joda.time.chrono.BasicWeekOfWeekyearDateTimeField#remainder(J)J
  override remainder(instant: bigint): bigint {
    return super.remainder(toJavaLong(instant + 259200000n));
  }

  // @port java:org.joda.time.chrono.BasicWeekOfWeekyearDateTimeField#getMinimumValue()I
  override getMinimumValue$(): number {
    return 1;
  }

  // @port java:org.joda.time.chrono.BasicWeekOfWeekyearDateTimeField#getMaximumValue()I
  override getMaximumValue$(): number {
    return 53;
  }

  // @port java:org.joda.time.chrono.BasicWeekOfWeekyearDateTimeField#getMaximumValue(J)I
  override getMaximumValue$J(instant: bigint): number {
    const weekyear = this.iChronology$$BasicWeekOfWeekyearDateTimeField!.getWeekyear(instant);
    return this.iChronology$$BasicWeekOfWeekyearDateTimeField!.getWeeksInYear(weekyear);
  }

  // @port java:org.joda.time.chrono.BasicWeekOfWeekyearDateTimeField#getMaximumValueForSet(JI)I
  protected override getMaximumValueForSet(instant: bigint, value: number): number {
    return value > 52 ? this.getMaximumValue$J(instant) : 52;
  }
}

registerClass(BasicWeekOfWeekyearDateTimeField);
