// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.field.MillisDurationField
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/field/MillisDurationField.java
// (Vineflower's text is the same). implements java.io.Serializable: a marker interface with no members.
//
// Only the members the Joda slice reaches are translated (docs/design/joda-slice.md): not getName,
// getValue, getValueAsLong, getMillis, getDifference, getDifferenceAsLong and readResolve. getName is
// abstract in Java's DurationField, but DurationField here declares only the abstract methods reached code
// calls through a DurationField reference (see DurationField.ts), and getName is not one of them.
//
// MillisDurationField does not override equals or hashCode: two references are equal only when they are
// the same object, INSTANCE.
import { registerClass } from "../../../../java/classes.ts";
import { javaCheckCast } from "../../../../java/runtime.ts";
import { DurationField } from "../DurationField.ts";
import { DurationFieldType } from "../DurationFieldType.ts";
import { FieldUtils } from "../cycle.ts";

export class MillisDurationField extends DurationField {
  static override readonly $javaName: string = "org.joda.time.field.MillisDurationField";

  // @port java:org.joda.time.field.MillisDurationField#INSTANCE:Lorg/joda/time/DurationField;
  static INSTANCE: DurationField | null = null;

  // @port java:org.joda.time.field.MillisDurationField#<clinit>()V
  static $clinit(): void {
    MillisDurationField.INSTANCE = MillisDurationField.new$();
  }

  // @port java:org.joda.time.field.MillisDurationField#<init>()V
  // A private constructor: the factory is private; init$ stays protected, as the one it overrides is.
  protected override init$(): void {
    super.init$();
  }
  private static new$(): MillisDurationField {
    const o = new MillisDurationField();
    o.init$();
    return o;
  }

  // @port java:org.joda.time.field.MillisDurationField#getType()Lorg/joda/time/DurationFieldType;
  override getType(): DurationFieldType | null {
    return DurationFieldType.millis();
  }

  // @port java:org.joda.time.field.MillisDurationField#isSupported()Z
  override isSupported(): boolean {
    return true;
  }

  // @port java:org.joda.time.field.MillisDurationField#isPrecise()Z
  override isPrecise(): boolean {
    return true;
  }

  // @port java:org.joda.time.field.MillisDurationField#getUnitMillis()J
  override getUnitMillis(): bigint {
    return 1n;
  }

  // @port java:org.joda.time.field.MillisDurationField#add(JI)J
  override add$JI(instant: bigint, value: number): bigint {
    return FieldUtils.safeAdd$JJ(instant, BigInt(value));
  }

  // @port java:org.joda.time.field.MillisDurationField#add(JJ)J
  override add$JJ(instant: bigint, value: bigint): bigint {
    return FieldUtils.safeAdd$JJ(instant, value);
  }

  // @port java:org.joda.time.field.MillisDurationField#compareTo(Ljava/lang/Object;)I
  override compareTo(durationField: unknown): number {
    // (DurationField) durationField: a checking cast, site C10 (translation-conventions.md section 4, "Casts").
    const otherField = javaCheckCast(durationField, (v): v is DurationField => v instanceof DurationField, "org.joda.time.DurationField");
    const otherMillis = otherField!.getUnitMillis();
    const thisMillis = this.getUnitMillis();
    if (thisMillis === otherMillis) {
      return 0;
    }
    if (thisMillis < otherMillis) {
      return -1;
    }
    return 1;
  }

  // @port java:org.joda.time.field.MillisDurationField#toString()Ljava/lang/String;
  override toString(): string {
    return "DurationField[millis]";
  }
}

registerClass(MillisDurationField);
