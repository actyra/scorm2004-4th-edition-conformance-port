// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/field/PreciseDurationDateTimeField.java
// (Vineflower's text is the same).
//
// Only the members the Joda slice reaches are translated (docs/design/joda-slice.md): not isLenient and
// roundCeiling.
//
// Split across pull requests (translation-conventions.md section 2): set(long, int) and
// getMaximumValueForSet are reached too, but only through BasicDayOfMonthDateTimeField,
// BasicDayOfYearDateTimeField, BasicWeekOfWeekyearDateTimeField and GJDayOfWeekDateTimeField, which inherit
// them; PreciseDateTimeField, the one subclass translated so far, overrides set, so no replay could run
// either yet. They come with those classes, and until then this class has member tags only, no unit tag. getUnitMillis is final in Java. iUnitMillis is package-private (PreciseDateTimeField reads
// it), so it has no modifier here.
//
// Long arithmetic wraps (toJavaLong). The divisor iUnitMillis is at least 1 (the constructor checks), so `%` on it
// never divides by zero, and BigInt's `%` takes the dividend's sign as lrem does.
import { registerClass } from "../../../../java/classes.ts";
import { throwJava, toJavaLong } from "../../../../java/runtime.ts";
import type { DateTimeFieldType } from "../DateTimeFieldType.ts";
import type { DurationField } from "../DurationField.ts";
import { BaseDateTimeField } from "./BaseDateTimeField.ts";

export abstract class PreciseDurationDateTimeField extends BaseDateTimeField {
  static override readonly $javaName: string = "org.joda.time.field.PreciseDurationDateTimeField";

  // @port java:org.joda.time.field.PreciseDurationDateTimeField#iUnitMillis:J
  iUnitMillis$$PreciseDurationDateTimeField: bigint = 0n;
  // @port java:org.joda.time.field.PreciseDurationDateTimeField#iUnitField:Lorg/joda/time/DurationField;
  private iUnitField: DurationField | null = null;

  // @port java:org.joda.time.field.PreciseDurationDateTimeField#<init>(Lorg/joda/time/DateTimeFieldType;Lorg/joda/time/DurationField;)V
  protected init$OO(type: DateTimeFieldType | null, unit: DurationField | null): void {
    super.init$O(type);
    if (!unit!.isPrecise()) {
      throwJava("IllegalArgumentException", "Unit duration field must be precise");
    }
    this.iUnitMillis$$PreciseDurationDateTimeField = unit!.getUnitMillis();
    if (this.iUnitMillis$$PreciseDurationDateTimeField < 1n) {
      throwJava("IllegalArgumentException", "The unit milliseconds must be at least 1");
    }
    this.iUnitField = unit;
  }

  // @port java:org.joda.time.field.PreciseDurationDateTimeField#roundFloor(J)J
  override roundFloor(instant: bigint): bigint {
    const unit = this.iUnitMillis$$PreciseDurationDateTimeField;
    if (instant >= 0n) {
      return toJavaLong(instant - (instant % unit));
    }
    instant = toJavaLong(instant + 1n);
    return toJavaLong(toJavaLong(instant - (instant % unit)) - unit);
  }

  // @port java:org.joda.time.field.PreciseDurationDateTimeField#remainder(J)J
  override remainder(instant: bigint): bigint {
    const unit = this.iUnitMillis$$PreciseDurationDateTimeField;
    if (instant >= 0n) {
      return instant % unit;
    }
    return toJavaLong(toJavaLong((toJavaLong(instant + 1n) % unit) + unit) - 1n);
  }

  // @port java:org.joda.time.field.PreciseDurationDateTimeField#getDurationField()Lorg/joda/time/DurationField;
  override getDurationField(): DurationField | null {
    return this.iUnitField;
  }

  // @port java:org.joda.time.field.PreciseDurationDateTimeField#getMinimumValue()I
  override getMinimumValue$(): number {
    return 0;
  }

  // @port java:org.joda.time.field.PreciseDurationDateTimeField#getUnitMillis()J
  getUnitMillis(): bigint {
    return this.iUnitMillis$$PreciseDurationDateTimeField;
  }
}

registerClass(PreciseDurationDateTimeField);
