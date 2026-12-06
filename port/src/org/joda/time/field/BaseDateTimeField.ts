// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/field/BaseDateTimeField.java
// (Vineflower's text is the same).
//
// Only the members the Joda slice reaches are translated (docs/design/joda-slice.md): the constructor,
// getType, getName, isSupported, add(long, int), set(long, String, Locale), convertText, isLeap,
// getLeapDurationField, getMaximumValue(long) and toString. The text, partial, wrap, difference,
// leap-amount and rounding helpers are not reached.
//
// Split across pull requests (translation-conventions.md section 2): remainder(long) is reached too, but
// only through GJEraDateTimeField and ImpreciseDateTimeField, which inherit it; every subclass translated
// so far overrides it, so no replay could run it yet. It comes with those classes, and until then this
// class has member tags only, no unit tag. The abstract methods it leaves open (get, set(long,
// int), getDurationField, getRangeDurationField, getMinimumValue(), getMaximumValue(), roundFloor) stay
// abstract, inherited from DateTimeField.
//
// getType, getName and isSupported are final in Java.
import { registerClass } from "../../../../java/classes.ts";
import { caught, parseJavaInt, throwJava } from "../../../../java/runtime.ts";
import { DateTimeField } from "../DateTimeField.ts";
import type { DateTimeFieldType } from "../DateTimeFieldType.ts";
import type { DurationField } from "../DurationField.ts";
import { IllegalFieldValueException } from "../IllegalFieldValueException.ts";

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

  // @port java:org.joda.time.field.BaseDateTimeField#toString()Ljava/lang/String;
  override toString(): string {
    // "DateTimeField[" + getName() + ']': string concatenation, so a null name prints "null".
    return "DateTimeField[" + String(this.getName()) + "]";
  }
}

registerClass(BaseDateTimeField);
