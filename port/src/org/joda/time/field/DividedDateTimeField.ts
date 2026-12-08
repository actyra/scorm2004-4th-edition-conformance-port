// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.field.DividedDateTimeField
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/field/DividedDateTimeField.java
// (Vineflower's text is the same).
//
// Only the members the Joda slice reaches are translated (docs/design/joda-slice.md): not the constructor
// (RemainderDateTimeField, DateTimeFieldType), add(long, long), addWrapField, getDifference,
// getDifferenceAsLong and getDivisor. iDivisor and iDurationField are package-private (RemainderDateTimeField
// reads them), so they have no modifier here.
//
// Int arithmetic: `/` truncates toward zero (`(a / b) | 0`; the divisor is at least 2, checked by the
// constructor, so neither a zero divisor nor Integer.MIN_VALUE / -1 can occur), `%` takes the dividend's
// sign as irem does, `*` is Math.imul and `+` wraps with `| 0`.
//
// remainder(long) is Joda 1.1's as written: it returns instant with this field set to the value this field
// has at the wrapped field's remainder of instant, which is not instant - roundFloor(instant). The
// translation keeps it.
import { registerClass } from "../../../../java/classes.ts";
import { throwJava } from "../../../../java/runtime.ts";
import type { DateTimeField } from "../DateTimeField.ts";
import type { DateTimeFieldType } from "../DateTimeFieldType.ts";
import type { DurationField } from "../DurationField.ts";
import { DecoratedDateTimeField, FieldUtils, ScaledDurationField } from "../cycle.ts";

export class DividedDateTimeField extends DecoratedDateTimeField {
  static override readonly $javaName: string = "org.joda.time.field.DividedDateTimeField";

  // @port java:org.joda.time.field.DividedDateTimeField#iDivisor:I
  iDivisor$$DividedDateTimeField: number = 0;
  // @port java:org.joda.time.field.DividedDateTimeField#iDurationField:Lorg/joda/time/DurationField;
  iDurationField$$DividedDateTimeField: DurationField | null = null;
  // @port java:org.joda.time.field.DividedDateTimeField#iMin:I
  private iMin$$DividedDateTimeField: number = 0;
  // @port java:org.joda.time.field.DividedDateTimeField#iMax:I
  private iMax$$DividedDateTimeField: number = 0;

  // @port java:org.joda.time.field.DividedDateTimeField#<init>(Lorg/joda/time/DateTimeField;Lorg/joda/time/DateTimeFieldType;I)V
  protected init$OOI(field: DateTimeField | null, type: DateTimeFieldType | null, divisor: number): void {
    super.init$OO(field, type);
    if (divisor < 2) {
      throwJava("IllegalArgumentException", "The divisor must be at least 2");
    }
    const unitField = field!.getDurationField();
    this.iDurationField$$DividedDateTimeField = unitField === null ? null : ScaledDurationField.new$OOI(unitField, type!.getDurationType(), divisor);
    this.iDivisor$$DividedDateTimeField = divisor;
    const i = field!.getMinimumValue$();
    const min = i >= 0 ? (i / divisor) | 0 : (((i + 1) / divisor) | 0) - 1;
    const j = field!.getMaximumValue$();
    const max = j >= 0 ? (j / divisor) | 0 : (((j + 1) / divisor) | 0) - 1;
    this.iMin$$DividedDateTimeField = min;
    this.iMax$$DividedDateTimeField = max;
  }
  static new$OOI(field: DateTimeField | null, type: DateTimeFieldType | null, divisor: number): DividedDateTimeField {
    const o = new DividedDateTimeField();
    o.init$OOI(field, type, divisor);
    return o;
  }

  // @port java:org.joda.time.field.DividedDateTimeField#get(J)I
  override get(instant: bigint): number {
    const value = this.getWrappedField()!.get(instant);
    if (value >= 0) {
      return (value / this.iDivisor$$DividedDateTimeField) | 0;
    }
    return (((value + 1) / this.iDivisor$$DividedDateTimeField) | 0) - 1;
  }

  // @port java:org.joda.time.field.DividedDateTimeField#add(JI)J
  override add$JI(instant: bigint, amount: number): bigint {
    return this.getWrappedField()!.add$JI(instant, Math.imul(amount, this.iDivisor$$DividedDateTimeField));
  }

  // @port java:org.joda.time.field.DividedDateTimeField#set(JI)J
  override set$JI(instant: bigint, value: number): bigint {
    FieldUtils.verifyValueBounds$DateTimeFieldIII(this, value, this.iMin$$DividedDateTimeField, this.iMax$$DividedDateTimeField);
    const remainder = this.getRemainder(this.getWrappedField()!.get(instant));
    return this.getWrappedField()!.set$JI(instant, (Math.imul(value, this.iDivisor$$DividedDateTimeField) + remainder) | 0);
  }

  // @port java:org.joda.time.field.DividedDateTimeField#getDurationField()Lorg/joda/time/DurationField;
  override getDurationField(): DurationField | null {
    return this.iDurationField$$DividedDateTimeField;
  }

  // @port java:org.joda.time.field.DividedDateTimeField#getMinimumValue()I
  override getMinimumValue$(): number {
    return this.iMin$$DividedDateTimeField;
  }

  // @port java:org.joda.time.field.DividedDateTimeField#getMaximumValue()I
  override getMaximumValue$(): number {
    return this.iMax$$DividedDateTimeField;
  }

  // @port java:org.joda.time.field.DividedDateTimeField#roundFloor(J)J
  override roundFloor(instant: bigint): bigint {
    const field = this.getWrappedField()!;
    return field.roundFloor(field.set$JI(instant, Math.imul(this.get(instant), this.iDivisor$$DividedDateTimeField)));
  }

  // @port java:org.joda.time.field.DividedDateTimeField#remainder(J)J
  override remainder(instant: bigint): bigint {
    return this.set$JI(instant, this.get(this.getWrappedField()!.remainder(instant)));
  }

  // @port java:org.joda.time.field.DividedDateTimeField#getRemainder(I)I
  private getRemainder(value: number): number {
    if (value >= 0) {
      return value % this.iDivisor$$DividedDateTimeField;
    }
    return (this.iDivisor$$DividedDateTimeField - 1 + ((value + 1) % this.iDivisor$$DividedDateTimeField)) | 0;
  }
}

registerClass(DividedDateTimeField);
