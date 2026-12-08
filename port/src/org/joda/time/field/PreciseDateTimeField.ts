// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.field.PreciseDateTimeField
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/field/PreciseDateTimeField.java
// (Vineflower's text is the same).
//
// Only the members the Joda slice reaches are translated (docs/design/joda-slice.md): not addWrapField and
// getRange.
//
// `(int)` of a long keeps its low 32 bits (javaLongToInt); int sums wrap (`| 0`); long sums wrap
// (toJavaLong). getUnitMillis() is at least 1 (PreciseDurationDateTimeField's constructor checks), so the
// divisions never divide by zero and `/` cannot be Long.MIN_VALUE / -1.
import { registerClass } from "../../../../java/classes.ts";
import { javaLongDiv, javaLongToInt, throwJava, toJavaLong } from "../../../../java/runtime.ts";
import type { DateTimeFieldType } from "../DateTimeFieldType.ts";
import type { DurationField } from "../DurationField.ts";
import { FieldUtils, PreciseDurationDateTimeField } from "../cycle.ts";

export class PreciseDateTimeField extends PreciseDurationDateTimeField {
  static override readonly $javaName: string = "org.joda.time.field.PreciseDateTimeField";

  // @port java:org.joda.time.field.PreciseDateTimeField#iRange:I
  private iRange: number = 0;
  // @port java:org.joda.time.field.PreciseDateTimeField#iRangeField:Lorg/joda/time/DurationField;
  private iRangeField$$PreciseDateTimeField: DurationField | null = null;

  // @port java:org.joda.time.field.PreciseDateTimeField#<init>(Lorg/joda/time/DateTimeFieldType;Lorg/joda/time/DurationField;Lorg/joda/time/DurationField;)V
  protected init$OOO(type: DateTimeFieldType | null, unit: DurationField | null, range: DurationField | null): void {
    super.init$OO(type, unit);
    if (!range!.isPrecise()) {
      throwJava("IllegalArgumentException", "Range duration field must be precise");
    }
    const rangeMillis = range!.getUnitMillis();
    this.iRange = javaLongToInt(javaLongDiv(rangeMillis, this.getUnitMillis()));
    if (this.iRange < 2) {
      throwJava("IllegalArgumentException", "The effective range must be at least 2");
    }
    this.iRangeField$$PreciseDateTimeField = range;
  }
  static new$OOO(type: DateTimeFieldType | null, unit: DurationField | null, range: DurationField | null): PreciseDateTimeField {
    const o = new PreciseDateTimeField();
    o.init$OOO(type, unit, range);
    return o;
  }

  // @port java:org.joda.time.field.PreciseDateTimeField#get(J)I
  override get(instant: bigint): number {
    const range = BigInt(this.iRange);
    if (instant >= 0n) {
      return javaLongToInt(javaLongDiv(instant, this.getUnitMillis()) % range);
    }
    return (this.iRange - 1 + javaLongToInt(javaLongDiv(toJavaLong(instant + 1n), this.getUnitMillis()) % range)) | 0;
  }

  // @port java:org.joda.time.field.PreciseDateTimeField#set(JI)J
  override set$JI(instant: bigint, value: number): bigint {
    FieldUtils.verifyValueBounds$DateTimeFieldIII(this, value, this.getMinimumValue$(), this.getMaximumValue$());
    return toJavaLong(instant + toJavaLong(BigInt((value - this.get(instant)) | 0) * this.iUnitMillis$$PreciseDurationDateTimeField));
  }

  // @port java:org.joda.time.field.PreciseDateTimeField#getRangeDurationField()Lorg/joda/time/DurationField;
  override getRangeDurationField(): DurationField | null {
    return this.iRangeField$$PreciseDateTimeField;
  }

  // @port java:org.joda.time.field.PreciseDateTimeField#getMaximumValue()I
  override getMaximumValue$(): number {
    return (this.iRange - 1) | 0;
  }
}

registerClass(PreciseDateTimeField);
