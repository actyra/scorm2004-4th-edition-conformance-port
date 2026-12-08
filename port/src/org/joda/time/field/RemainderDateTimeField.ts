// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.field.RemainderDateTimeField
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/field/RemainderDateTimeField.java
// (Vineflower's text is the same).
//
// Only the members the Joda slice reaches are translated (docs/design/joda-slice.md): not addWrapField,
// roundCeiling, the three roundHalf methods and getDivisor. iDivisor and iRangeField are package-private
// (DividedDateTimeField's unreached constructor reads them), so they have no modifier here.
//
// The constructors (DividedDateTimeField) and (DividedDateTimeField, DateTimeFieldType) are init$O and
// init$OO by ledger/ts-names.json, the names BaseDateTimeField's and DecoratedDateTimeField's constructors
// have too. A constructor body only ever runs through new$ or an explicit super.init$..., never through
// dispatch, so the shared names do not change which body runs; the parameter types differ, so each is
// declared with a union that admits both and narrowed where it is used.
//
// Int arithmetic as in DividedDateTimeField: `/` truncates (`| 0`; the divisor is at least 2), `%` takes
// the dividend's sign, `*` is Math.imul, `+` and `-` wrap with `| 0`.
import { registerClass } from "../../../../java/classes.ts";
import { throwJava } from "../../../../java/runtime.ts";
import type { DateTimeField } from "../DateTimeField.ts";
import type { DateTimeFieldType } from "../DateTimeFieldType.ts";
import type { DurationField } from "../DurationField.ts";
import { DecoratedDateTimeField, FieldUtils, ScaledDurationField } from "../cycle.ts";
import type { DividedDateTimeField } from "./DividedDateTimeField.ts";

export class RemainderDateTimeField extends DecoratedDateTimeField {
  static override readonly $javaName: string = "org.joda.time.field.RemainderDateTimeField";

  // @port java:org.joda.time.field.RemainderDateTimeField#iDivisor:I
  iDivisor$$RemainderDateTimeField: number = 0;
  // @port java:org.joda.time.field.RemainderDateTimeField#iRangeField:Lorg/joda/time/DurationField;
  iRangeField$$RemainderDateTimeField: DurationField | null = null;

  // @port java:org.joda.time.field.RemainderDateTimeField#<init>(Lorg/joda/time/DateTimeField;Lorg/joda/time/DateTimeFieldType;I)V
  protected init$OOI(field: DateTimeField | null, type: DateTimeFieldType | null, divisor: number): void {
    super.init$OO(field, type);
    if (divisor < 2) {
      throwJava("IllegalArgumentException", "The divisor must be at least 2");
    }
    const rangeField = field!.getDurationField();
    this.iRangeField$$RemainderDateTimeField = rangeField === null ? null : ScaledDurationField.new$OOI(rangeField, type!.getRangeDurationType(), divisor);
    this.iDivisor$$RemainderDateTimeField = divisor;
  }
  static new$OOI(field: DateTimeField | null, type: DateTimeFieldType | null, divisor: number): RemainderDateTimeField {
    const o = new RemainderDateTimeField();
    o.init$OOI(field, type, divisor);
    return o;
  }

  // @port java:org.joda.time.field.RemainderDateTimeField#<init>(Lorg/joda/time/field/DividedDateTimeField;)V
  protected override init$O(dividedField: DividedDateTimeField | DateTimeFieldType | null): void {
    const divided = dividedField as DividedDateTimeField | null;
    this.init$OO(divided, divided!.getType());
  }
  static new$O(dividedField: DividedDateTimeField | null): RemainderDateTimeField {
    const o = new RemainderDateTimeField();
    o.init$O(dividedField);
    return o;
  }

  // @port java:org.joda.time.field.RemainderDateTimeField#<init>(Lorg/joda/time/field/DividedDateTimeField;Lorg/joda/time/DateTimeFieldType;)V
  protected override init$OO(dividedField: DividedDateTimeField | DateTimeField | null, type: DateTimeFieldType | null): void {
    const divided = dividedField as DividedDateTimeField | null;
    super.init$OO(divided!.getWrappedField(), type);
    this.iDivisor$$RemainderDateTimeField = divided!.iDivisor$$DividedDateTimeField;
    this.iRangeField$$RemainderDateTimeField = divided!.iDurationField$$DividedDateTimeField;
  }
  static new$OO(dividedField: DividedDateTimeField | null, type: DateTimeFieldType | null): RemainderDateTimeField {
    const o = new RemainderDateTimeField();
    o.init$OO(dividedField, type);
    return o;
  }

  // @port java:org.joda.time.field.RemainderDateTimeField#get(J)I
  override get(instant: bigint): number {
    const value = this.getWrappedField()!.get(instant);
    if (value >= 0) {
      return value % this.iDivisor$$RemainderDateTimeField;
    }
    return (this.iDivisor$$RemainderDateTimeField - 1 + ((value + 1) % this.iDivisor$$RemainderDateTimeField)) | 0;
  }

  // @port java:org.joda.time.field.RemainderDateTimeField#set(JI)J
  override set$JI(instant: bigint, value: number): bigint {
    FieldUtils.verifyValueBounds$DateTimeFieldIII(this, value, 0, (this.iDivisor$$RemainderDateTimeField - 1) | 0);
    const divided = this.getDivided(this.getWrappedField()!.get(instant));
    return this.getWrappedField()!.set$JI(instant, (Math.imul(divided, this.iDivisor$$RemainderDateTimeField) + value) | 0);
  }

  // @port java:org.joda.time.field.RemainderDateTimeField#getRangeDurationField()Lorg/joda/time/DurationField;
  override getRangeDurationField(): DurationField | null {
    return this.iRangeField$$RemainderDateTimeField;
  }

  // @port java:org.joda.time.field.RemainderDateTimeField#getMinimumValue()I
  override getMinimumValue$(): number {
    return 0;
  }

  // @port java:org.joda.time.field.RemainderDateTimeField#getMaximumValue()I
  override getMaximumValue$(): number {
    return (this.iDivisor$$RemainderDateTimeField - 1) | 0;
  }

  // @port java:org.joda.time.field.RemainderDateTimeField#roundFloor(J)J
  override roundFloor(instant: bigint): bigint {
    return this.getWrappedField()!.roundFloor(instant);
  }

  // @port java:org.joda.time.field.RemainderDateTimeField#remainder(J)J
  override remainder(instant: bigint): bigint {
    return this.getWrappedField()!.remainder(instant);
  }

  // @port java:org.joda.time.field.RemainderDateTimeField#getDivided(I)I
  private getDivided(value: number): number {
    if (value >= 0) {
      return (value / this.iDivisor$$RemainderDateTimeField) | 0;
    }
    return (((value + 1) / this.iDivisor$$RemainderDateTimeField) | 0) - 1;
  }
}

registerClass(RemainderDateTimeField);
