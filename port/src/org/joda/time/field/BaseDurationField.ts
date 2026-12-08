// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.field.BaseDurationField
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/field/BaseDurationField.java (Vineflower's
// text is the same). implements java.io.Serializable: a marker interface with no members.
//
// Only the members the Joda slice reaches are translated (docs/design/joda-slice.md): not getValue,
// getValueAsLong, getMillis(int|long) and getDifference. The abstract methods it leaves to its subclasses
// are DurationField's declarations.
import { registerClass } from "../../../../java/classes.ts";
import { javaCheckCast, throwJava } from "../../../../java/runtime.ts";
import { DurationField } from "../DurationField.ts";
import type { DurationFieldType } from "../DurationFieldType.ts";

export abstract class BaseDurationField extends DurationField {
  static override readonly $javaName: string = "org.joda.time.field.BaseDurationField";

  // @port java:org.joda.time.field.BaseDurationField#iType:Lorg/joda/time/DurationFieldType;
  private iType$$BaseDurationField: DurationFieldType | null = null;

  // @port java:org.joda.time.field.BaseDurationField#<init>(Lorg/joda/time/DurationFieldType;)V
  protected init$O(type: DurationFieldType | null): void {
    super.init$();
    if (type === null) {
      throwJava("IllegalArgumentException", "The type must not be null");
    }
    this.iType$$BaseDurationField = type;
  }

  // @port java:org.joda.time.field.BaseDurationField#getType()Lorg/joda/time/DurationFieldType;
  override getType(): DurationFieldType | null {
    return this.iType$$BaseDurationField;
  }

  // @port java:org.joda.time.field.BaseDurationField#getName()Ljava/lang/String;
  getName(): string | null {
    return this.iType$$BaseDurationField!.getName();
  }

  // @port java:org.joda.time.field.BaseDurationField#isSupported()Z
  override isSupported(): boolean {
    return true;
  }

  // @port java:org.joda.time.field.BaseDurationField#compareTo(Ljava/lang/Object;)I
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

  // @port java:org.joda.time.field.BaseDurationField#toString()Ljava/lang/String;
  override toString(): string {
    return "DurationField[" + String(this.getName()) + "]";
  }
}

registerClass(BaseDurationField);
