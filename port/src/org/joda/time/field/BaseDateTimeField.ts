// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.field.BaseDateTimeField
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/field/BaseDateTimeField.java
// (Vineflower's text is the same).
//
// Only the members the Joda slice reaches are translated (docs/design/joda-slice.md): the constructor,
// getType, getName, isSupported, add(long, int), set(long, String, Locale), convertText, isLeap,
// getLeapDurationField, getMaximumValue(long), remainder and toString. The text, partial, wrap,
// difference, leap-amount and other rounding helpers are not reached.
//
// This class was split across pull requests (translation-conventions.md section 2): remainder(long) came
// last, with GJEraDateTimeField, the translated subclass that inherits it (instant - roundFloor(instant),
// wrapping: GJEraDateTimeField.roundFloor can return Long.MIN_VALUE). The abstract methods it leaves open
// (get, set(long, int), getDurationField, getRangeDurationField, getMinimumValue(), getMaximumValue(),
// roundFloor) stay abstract, inherited from DateTimeField.
//
// getType, getName and isSupported are final in Java.
import { registerClass } from "../../../../java/classes.ts";
import { caught, parseJavaInt, throwJava, toJavaLong } from "../../../../java/runtime.ts";
import { DateTimeField } from "../DateTimeField.ts";
import type { DateTimeFieldType } from "../DateTimeFieldType.ts";
import type { DurationField } from "../DurationField.ts";
import { IllegalFieldValueException } from "../cycle.ts";

export abstract class BaseDateTimeField extends DateTimeField {
  static override readonly $javaName: string = "org.joda.time.field.BaseDateTimeField";

  // @port java:org.joda.time.field.BaseDateTimeField#iType:Lorg/joda/time/DateTimeFieldType;
  private iType$$BaseDateTimeField: DateTimeFieldType | null = null;

  // @port java:org.joda.time.field.BaseDateTimeField#<init>(Lorg/joda/time/DateTimeFieldType;)V
  protected init$O(type: DateTimeFieldType | null): void {
    super.init$();
    if (type === null) {
      throwJava("IllegalArgumentException", "The type must not be null");
    }
    this.iType$$BaseDateTimeField = type;
  }

  // @port java:org.joda.time.field.BaseDateTimeField#getType()Lorg/joda/time/DateTimeFieldType;
  override getType(): DateTimeFieldType | null {
    return this.iType$$BaseDateTimeField;
  }

  // @port java:org.joda.time.field.BaseDateTimeField#getName()Ljava/lang/String;
  getName(): string | null {
    return this.iType$$BaseDateTimeField!.getName();
  }

  // @port java:org.joda.time.field.BaseDateTimeField#isSupported()Z
  override isSupported(): boolean {
    return true;
  }

  // @port java:org.joda.time.field.BaseDateTimeField#add(JI)J
  override add$JI(instant: bigint, value: number): bigint {
    return this.getDurationField()!.add$JI(instant, value);
  }

  // @port java:org.joda.time.field.BaseDateTimeField#set(JLjava/lang/String;Ljava/util/Locale;)J
  override set$JSO(instant: bigint, text: string | null, locale: unknown): bigint {
    const value = this.convertText(text, locale);
    return this.set$JI(instant, value);
  }

  // @port java:org.joda.time.field.BaseDateTimeField#convertText(Ljava/lang/String;Ljava/util/Locale;)I
  protected convertText(text: string | null, _locale: unknown): number {
    try {
      return parseJavaInt(text);
    } catch ($e) {
      caught($e, "NumberFormatException");
      throw IllegalFieldValueException.new$DateTimeFieldTypeS(this.getType(), text);
    }
  }

  // @port java:org.joda.time.field.BaseDateTimeField#isLeap(J)Z
  override isLeap(_instant: bigint): boolean {
    return false;
  }

  // @port java:org.joda.time.field.BaseDateTimeField#getLeapDurationField()Lorg/joda/time/DurationField;
  override getLeapDurationField(): DurationField | null {
    return null;
  }

  // @port java:org.joda.time.field.BaseDateTimeField#getMaximumValue(J)I
  override getMaximumValue$J(_instant: bigint): number {
    return this.getMaximumValue$();
  }

  // @port java:org.joda.time.field.BaseDateTimeField#remainder(J)J
  override remainder(instant: bigint): bigint {
    return toJavaLong(instant - this.roundFloor(instant));
  }

  // @port java:org.joda.time.field.BaseDateTimeField#toString()Ljava/lang/String;
  override toString(): string {
    // "DateTimeField[" + getName() + ']': string concatenation, so a null name prints "null".
    return "DateTimeField[" + String(this.getName()) + "]";
  }
}

registerClass(BaseDateTimeField);
