// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.field.ScaledDurationField
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/field/ScaledDurationField.java
// (Vineflower's text is the same).
//
// Only the members the Joda slice reaches are translated (docs/design/joda-slice.md): not getValue,
// getValueAsLong, getMillis, getDifference, getDifferenceAsLong and getScalar.
//
// equals and hashCode call the wrapped field's own equals and hashCode, which are virtual: the wrapped
// field may be a PreciseDurationField (which overrides both), an UnsupportedDurationField (which cannot be
// wrapped: the constructor refuses an unsupported field) or MillisDurationField (which keeps Object's, an
// identity comparison and the identity hash). runtime.javaEquals and runtime.javaObjectHashCode dispatch
// the same way.
import { registerClass } from "../../../../java/classes.ts";
import { javaEquals, javaLongToInt, javaLongUshr, javaObjectHashCode, throwJava, toJavaLong } from "../../../../java/runtime.ts";
import type { DurationField } from "../DurationField.ts";
import type { DurationFieldType } from "../DurationFieldType.ts";
import { DecoratedDurationField } from "./DecoratedDurationField.ts";
import { FieldUtils } from "../cycle.ts";

export class ScaledDurationField extends DecoratedDurationField {
  static override readonly $javaName: string = "org.joda.time.field.ScaledDurationField";

  // @port java:org.joda.time.field.ScaledDurationField#iScalar:I
  private iScalar = 0;

  // @port java:org.joda.time.field.ScaledDurationField#<init>(Lorg/joda/time/DurationField;Lorg/joda/time/DurationFieldType;I)V
  protected init$OOI(field: DurationField | null, type: DurationFieldType | null, scalar: number): void {
    super.init$OO(field, type);
    if (scalar === 0 || scalar === 1) {
      throwJava("IllegalArgumentException", "The scalar must not be 0 or 1");
    }
    this.iScalar = scalar;
  }
  static new$OOI(field: DurationField | null, type: DurationFieldType | null, scalar: number): ScaledDurationField {
    const o = new ScaledDurationField();
    o.init$OOI(field, type, scalar);
    return o;
  }

  // @port java:org.joda.time.field.ScaledDurationField#add(JI)J
  override add$JI(instant: bigint, value: number): bigint {
    // (long) value * (long) iScalar: two ints, so the product fits a long and cannot wrap.
    const scaled = BigInt(value) * BigInt(this.iScalar);
    return this.getWrappedField()!.add$JJ(instant, scaled);
  }

  // @port java:org.joda.time.field.ScaledDurationField#add(JJ)J
  override add$JJ(instant: bigint, value: bigint): bigint {
    const scaled = FieldUtils.safeMultiply(value, BigInt(this.iScalar));
    return this.getWrappedField()!.add$JJ(instant, scaled);
  }

  // @port java:org.joda.time.field.ScaledDurationField#getUnitMillis()J
  override getUnitMillis(): bigint {
    return toJavaLong(this.getWrappedField()!.getUnitMillis() * BigInt(this.iScalar));
  }

  // @port java:org.joda.time.field.ScaledDurationField#equals(Ljava/lang/Object;)Z
  equals(obj: unknown): boolean {
    if (this === obj) {
      return true;
    }
    if (obj instanceof ScaledDurationField) {
      const other = obj;
      return javaEquals(this.getWrappedField()!, other.getWrappedField()) && this.getType() === other.getType() && this.iScalar === other.iScalar;
    }
    return false;
  }

  // @port java:org.joda.time.field.ScaledDurationField#hashCode()I
  hashCode(): number {
    const scalar = BigInt(this.iScalar);
    let hash = javaLongToInt(scalar ^ javaLongUshr(scalar, 32));
    hash = (hash + javaObjectHashCode(this.getType())) | 0;
    hash = (hash + javaObjectHashCode(this.getWrappedField())) | 0;
    return hash;
  }
}

registerClass(ScaledDurationField);
