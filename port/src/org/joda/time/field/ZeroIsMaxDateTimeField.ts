// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.field.ZeroIsMaxDateTimeField
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/field/ZeroIsMaxDateTimeField.java
// (Vineflower's text is the same). Final in Java.
//
// Only the members the Joda slice reaches are translated (docs/design/joda-slice.md): not add(long, long),
// the addWrapField overloads, getDifference, getDifferenceAsLong, getLeapAmount, the long and partial
// overloads of getMinimumValue, the partial overloads of getMaximumValue, roundCeiling and the three
// roundHalf methods.
//
// The constructor's message is Joda's, misspelling included ("minumum").
import { registerClass } from "../../../../java/classes.ts";
import { throwJava } from "../../../../java/runtime.ts";
import type { DateTimeField } from "../DateTimeField.ts";
import type { DateTimeFieldType } from "../DateTimeFieldType.ts";
import type { DurationField } from "../DurationField.ts";
import { DecoratedDateTimeField, FieldUtils } from "../cycle.ts";

export class ZeroIsMaxDateTimeField extends DecoratedDateTimeField {
  static override readonly $javaName: string = "org.joda.time.field.ZeroIsMaxDateTimeField";

  // @port java:org.joda.time.field.ZeroIsMaxDateTimeField#<init>(Lorg/joda/time/DateTimeField;Lorg/joda/time/DateTimeFieldType;)V
  protected override init$OO(field: DateTimeField | null, type: DateTimeFieldType | null): void {
    super.init$OO(field, type);
    if (field!.getMinimumValue$() !== 0) {
      throwJava("IllegalArgumentException", "Wrapped field's minumum value must be zero");
    }
  }
  static new$OO(field: DateTimeField | null, type: DateTimeFieldType | null): ZeroIsMaxDateTimeField {
    const o = new ZeroIsMaxDateTimeField();
    o.init$OO(field, type);
    return o;
  }

  // @port java:org.joda.time.field.ZeroIsMaxDateTimeField#get(J)I
  override get(instant: bigint): number {
    let value = this.getWrappedField()!.get(instant);
    if (value === 0) {
      value = this.getMaximumValue$();
    }
    return value;
  }

  // @port java:org.joda.time.field.ZeroIsMaxDateTimeField#add(JI)J
  override add$JI(instant: bigint, value: number): bigint {
    return this.getWrappedField()!.add$JI(instant, value);
  }

  // @port java:org.joda.time.field.ZeroIsMaxDateTimeField#set(JI)J
  override set$JI(instant: bigint, value: number): bigint {
    const max = this.getMaximumValue$();
    FieldUtils.verifyValueBounds$DateTimeFieldIII(this, value, 1, max);
    if (value === max) {
      value = 0;
    }
    return this.getWrappedField()!.set$JI(instant, value);
  }

  // @port java:org.joda.time.field.ZeroIsMaxDateTimeField#isLeap(J)Z
  override isLeap(instant: bigint): boolean {
    return this.getWrappedField()!.isLeap(instant);
  }

  // @port java:org.joda.time.field.ZeroIsMaxDateTimeField#getLeapDurationField()Lorg/joda/time/DurationField;
  override getLeapDurationField(): DurationField | null {
    return this.getWrappedField()!.getLeapDurationField();
  }

  // @port java:org.joda.time.field.ZeroIsMaxDateTimeField#getMinimumValue()I
  override getMinimumValue$(): number {
    return 1;
  }

  // @port java:org.joda.time.field.ZeroIsMaxDateTimeField#getMaximumValue()I
  override getMaximumValue$(): number {
    return (this.getWrappedField()!.getMaximumValue$() + 1) | 0;
  }

  // @port java:org.joda.time.field.ZeroIsMaxDateTimeField#getMaximumValue(J)I
  override getMaximumValue$J(instant: bigint): number {
    return (this.getWrappedField()!.getMaximumValue$J(instant) + 1) | 0;
  }

  // @port java:org.joda.time.field.ZeroIsMaxDateTimeField#roundFloor(J)J
  override roundFloor(instant: bigint): bigint {
    return this.getWrappedField()!.roundFloor(instant);
  }

  // @port java:org.joda.time.field.ZeroIsMaxDateTimeField#remainder(J)J
  override remainder(instant: bigint): bigint {
    return this.getWrappedField()!.remainder(instant);
  }
}

registerClass(ZeroIsMaxDateTimeField);
