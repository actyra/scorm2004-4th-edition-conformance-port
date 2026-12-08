// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.field.PreciseDurationField
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/field/PreciseDurationField.java
// (Vineflower's text is the same).
//
// Only the members the Joda slice reaches are translated (docs/design/joda-slice.md): not
// getValueAsLong, getMillis and getDifferenceAsLong.
import { registerClass } from "../../../../java/classes.ts";
import { javaLongUshr, javaLongToInt, javaObjectHashCode, toJavaLong } from "../../../../java/runtime.ts";
import type { DurationFieldType } from "../DurationFieldType.ts";
import { BaseDurationField } from "./BaseDurationField.ts";
import { FieldUtils } from "../cycle.ts";

export class PreciseDurationField extends BaseDurationField {
  static override readonly $javaName: string = "org.joda.time.field.PreciseDurationField";

  // @port java:org.joda.time.field.PreciseDurationField#iUnitMillis:J
  private iUnitMillis = 0n;

  // @port java:org.joda.time.field.PreciseDurationField#<init>(Lorg/joda/time/DurationFieldType;J)V
  protected init$OJ(type: DurationFieldType | null, unitMillis: bigint): void {
    super.init$O(type);
    this.iUnitMillis = unitMillis;
  }
  static new$OJ(type: DurationFieldType | null, unitMillis: bigint): PreciseDurationField {
    const o = new PreciseDurationField();
    o.init$OJ(type, unitMillis);
    return o;
  }

  // @port java:org.joda.time.field.PreciseDurationField#isPrecise()Z
  override isPrecise(): boolean {
    return true;
  }

  // @port java:org.joda.time.field.PreciseDurationField#getUnitMillis()J
  override getUnitMillis(): bigint {
    return this.iUnitMillis;
  }

  // @port java:org.joda.time.field.PreciseDurationField#add(JI)J
  override add$JI(instant: bigint, value: number): bigint {
    const addition = toJavaLong(BigInt(value) * this.iUnitMillis);
    return FieldUtils.safeAdd$JJ(instant, addition);
  }

  // @port java:org.joda.time.field.PreciseDurationField#add(JJ)J
  override add$JJ(instant: bigint, value: bigint): bigint {
    const addition = FieldUtils.safeMultiply(value, this.iUnitMillis);
    return FieldUtils.safeAdd$JJ(instant, addition);
  }

  // @port java:org.joda.time.field.PreciseDurationField#equals(Ljava/lang/Object;)Z
  equals(obj: unknown): boolean {
    if (this === obj) {
      return true;
    }
    if (obj instanceof PreciseDurationField) {
      const other = obj;
      return this.getType() === other.getType() && this.iUnitMillis === other.iUnitMillis;
    }
    return false;
  }

  // @port java:org.joda.time.field.PreciseDurationField#hashCode()I
  hashCode(): number {
    const millis = this.iUnitMillis;
    let hash = javaLongToInt(millis ^ javaLongUshr(millis, 32));
    // getType().hashCode(): DurationFieldType keeps Object's identity hash (runtime.javaObjectHashCode).
    hash = (hash + javaObjectHashCode(this.getType())) | 0;
    return hash;
  }
}

registerClass(PreciseDurationField);
