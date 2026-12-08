// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.field.OffsetDateTimeField
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/field/OffsetDateTimeField.java
// (Vineflower's text is the same).
//
// Only the members the Joda slice reaches are translated (docs/design/joda-slice.md): not add(long, long),
// addWrapField, getLeapAmount, roundCeiling, the three roundHalf methods and getOffset.
//
// Int sums wrap (`| 0`): a field whose minimum or maximum plus the offset overflows keeps the wrapped
// bound, as the JVM's iadd does.
import { registerClass } from "../../../../java/classes.ts";
import { throwJava } from "../../../../java/runtime.ts";
import type { DateTimeField } from "../DateTimeField.ts";
import type { DateTimeFieldType } from "../DateTimeFieldType.ts";
import type { DurationField } from "../DurationField.ts";
import { DecoratedDateTimeField, FieldUtils } from "../cycle.ts";

const INT_MIN = -2147483648;
const INT_MAX = 2147483647;

export class OffsetDateTimeField extends DecoratedDateTimeField {
  static override readonly $javaName: string = "org.joda.time.field.OffsetDateTimeField";

  // @port java:org.joda.time.field.OffsetDateTimeField#iOffset:I
  private iOffset: number = 0;
  // @port java:org.joda.time.field.OffsetDateTimeField#iMin:I
  private iMin$$OffsetDateTimeField: number = 0;
  // @port java:org.joda.time.field.OffsetDateTimeField#iMax:I
  private iMax$$OffsetDateTimeField: number = 0;

  // @port java:org.joda.time.field.OffsetDateTimeField#<init>(Lorg/joda/time/DateTimeField;I)V
  protected init$OI(field: DateTimeField | null, offset: number): void {
    this.init$OOIII(field, field === null ? null : field.getType(), offset, INT_MIN, INT_MAX);
  }
  static new$OI(field: DateTimeField | null, offset: number): OffsetDateTimeField {
    const o = new OffsetDateTimeField();
    o.init$OI(field, offset);
    return o;
  }

  // @port java:org.joda.time.field.OffsetDateTimeField#<init>(Lorg/joda/time/DateTimeField;Lorg/joda/time/DateTimeFieldType;I)V
  protected init$OOI(field: DateTimeField | null, type: DateTimeFieldType | null, offset: number): void {
    this.init$OOIII(field, type, offset, INT_MIN, INT_MAX);
  }
  static new$OOI(field: DateTimeField | null, type: DateTimeFieldType | null, offset: number): OffsetDateTimeField {
    const o = new OffsetDateTimeField();
    o.init$OOI(field, type, offset);
    return o;
  }

  // @port java:org.joda.time.field.OffsetDateTimeField#<init>(Lorg/joda/time/DateTimeField;Lorg/joda/time/DateTimeFieldType;III)V
  protected init$OOIII(field: DateTimeField | null, type: DateTimeFieldType | null, offset: number, minValue: number, maxValue: number): void {
    super.init$OO(field, type);
    if (offset === 0) {
      throwJava("IllegalArgumentException", "The offset cannot be zero");
    }
    this.iOffset = offset;
    this.iMin$$OffsetDateTimeField = minValue < ((field!.getMinimumValue$() + offset) | 0) ? (field!.getMinimumValue$() + offset) | 0 : minValue;
    this.iMax$$OffsetDateTimeField = maxValue > ((field!.getMaximumValue$() + offset) | 0) ? (field!.getMaximumValue$() + offset) | 0 : maxValue;
  }
  static new$OOIII(field: DateTimeField | null, type: DateTimeFieldType | null, offset: number, minValue: number, maxValue: number): OffsetDateTimeField {
    const o = new OffsetDateTimeField();
    o.init$OOIII(field, type, offset, minValue, maxValue);
    return o;
  }

  // @port java:org.joda.time.field.OffsetDateTimeField#get(J)I
  override get(instant: bigint): number {
    return (super.get(instant) + this.iOffset) | 0;
  }

  // @port java:org.joda.time.field.OffsetDateTimeField#add(JI)J
  override add$JI(instant: bigint, amount: number): bigint {
    instant = super.add$JI(instant, amount);
    FieldUtils.verifyValueBounds$DateTimeFieldIII(this, this.get(instant), this.iMin$$OffsetDateTimeField, this.iMax$$OffsetDateTimeField);
    return instant;
  }

  // @port java:org.joda.time.field.OffsetDateTimeField#set(JI)J
  override set$JI(instant: bigint, value: number): bigint {
    FieldUtils.verifyValueBounds$DateTimeFieldIII(this, value, this.iMin$$OffsetDateTimeField, this.iMax$$OffsetDateTimeField);
    return super.set$JI(instant, (value - this.iOffset) | 0);
  }

  // @port java:org.joda.time.field.OffsetDateTimeField#isLeap(J)Z
  override isLeap(instant: bigint): boolean {
    return this.getWrappedField()!.isLeap(instant);
  }

  // @port java:org.joda.time.field.OffsetDateTimeField#getLeapDurationField()Lorg/joda/time/DurationField;
  override getLeapDurationField(): DurationField | null {
    return this.getWrappedField()!.getLeapDurationField();
  }

  // @port java:org.joda.time.field.OffsetDateTimeField#getMinimumValue()I
  override getMinimumValue$(): number {
    return this.iMin$$OffsetDateTimeField;
  }

  // @port java:org.joda.time.field.OffsetDateTimeField#getMaximumValue()I
  override getMaximumValue$(): number {
    return this.iMax$$OffsetDateTimeField;
  }

  // @port java:org.joda.time.field.OffsetDateTimeField#roundFloor(J)J
  override roundFloor(instant: bigint): bigint {
    return this.getWrappedField()!.roundFloor(instant);
  }

  // @port java:org.joda.time.field.OffsetDateTimeField#remainder(J)J
  override remainder(instant: bigint): bigint {
    return this.getWrappedField()!.remainder(instant);
  }
}

registerClass(OffsetDateTimeField);
