// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.field.UnsupportedDateTimeField
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/field/UnsupportedDateTimeField.java
// (Vineflower's text is the same). Final in Java; implements java.io.Serializable, a marker interface with
// no members. `synchronized` (getInstance) has no effect on one thread.
//
// Only the members the Joda slice reaches are translated (docs/design/joda-slice.md): not getName,
// isLenient, the getAsText and getAsShortText overloads, add(long, long), the partial overloads of add, set,
// getMinimumValue and getMaximumValue, addWrapPartial, addWrapField, getDifference, getDifferenceAsLong,
// set(long, String), getLeapAmount, getMinimumValue(long), the text-length methods, roundCeiling, the three
// roundHalf methods and readResolve.
//
// cCache is a static with no static initializer, as UnsupportedDurationField's: $clinit below (no
// <clinit> in the class file, so no tag) gives each replay scenario the null a fresh class loader gives
// the oracle. Its keys are DateTimeFieldTypes, which keep Object's equals and hashCode, so JavaHashMap
// finds a key by identity, as HashMap does.
import { registerClass } from "../../../../java/classes.ts";
import { JavaHashMap } from "../../../../java/collections.ts";
import { JavaException, throwJava } from "../../../../java/runtime.ts";
import { DateTimeField } from "../DateTimeField.ts";
import type { DateTimeFieldType } from "../DateTimeFieldType.ts";
import type { DurationField } from "../DurationField.ts";

export class UnsupportedDateTimeField extends DateTimeField {
  static override readonly $javaName: string = "org.joda.time.field.UnsupportedDateTimeField";

  // @port java:org.joda.time.field.UnsupportedDateTimeField#cCache:Ljava/util/HashMap;
  private static cCache: JavaHashMap<DateTimeFieldType | null, UnsupportedDateTimeField> | null = null;

  // @port java:org.joda.time.field.UnsupportedDateTimeField#iType:Lorg/joda/time/DateTimeFieldType;
  private iType$$UnsupportedDateTimeField: DateTimeFieldType | null = null;
  // @port java:org.joda.time.field.UnsupportedDateTimeField#iDurationField:Lorg/joda/time/DurationField;
  private iDurationField$$UnsupportedDateTimeField: DurationField | null = null;

  static $clinit(): void {
    // No <clinit> in the class file: the static starts at the JVM default, null, when the class loads.
    UnsupportedDateTimeField.cCache = null;
  }

  // @port java:org.joda.time.field.UnsupportedDateTimeField#getInstance(Lorg/joda/time/DateTimeFieldType;Lorg/joda/time/DurationField;)Lorg/joda/time/field/UnsupportedDateTimeField;
  static getInstance$OO(type: DateTimeFieldType | null, durationField: DurationField | null): UnsupportedDateTimeField {
    let field: UnsupportedDateTimeField | null;
    if (UnsupportedDateTimeField.cCache === null) {
      UnsupportedDateTimeField.cCache = JavaHashMap.new$I(7) as JavaHashMap<DateTimeFieldType | null, UnsupportedDateTimeField>;
      field = null;
    } else {
      field = UnsupportedDateTimeField.cCache.get(type);
      if (field !== null && field.getDurationField() !== durationField) {
        field = null;
      }
    }
    if (field === null) {
      field = UnsupportedDateTimeField.new$OO(type, durationField);
      UnsupportedDateTimeField.cCache.put(type, field);
    }
    return field;
  }

  // @port java:org.joda.time.field.UnsupportedDateTimeField#<init>(Lorg/joda/time/DateTimeFieldType;Lorg/joda/time/DurationField;)V
  private init$OO(type: DateTimeFieldType | null, durationField: DurationField | null): void {
    super.init$();
    if (type === null || durationField === null) {
      throwJava("IllegalArgumentException");
    }
    this.iType$$UnsupportedDateTimeField = type;
    this.iDurationField$$UnsupportedDateTimeField = durationField;
  }
  private static new$OO(type: DateTimeFieldType | null, durationField: DurationField | null): UnsupportedDateTimeField {
    const o = new UnsupportedDateTimeField();
    o.init$OO(type, durationField);
    return o;
  }

  // @port java:org.joda.time.field.UnsupportedDateTimeField#getType()Lorg/joda/time/DateTimeFieldType;
  override getType(): DateTimeFieldType | null {
    return this.iType$$UnsupportedDateTimeField;
  }

  // @port java:org.joda.time.field.UnsupportedDateTimeField#isSupported()Z
  override isSupported(): boolean {
    return false;
  }

  // @port java:org.joda.time.field.UnsupportedDateTimeField#get(J)I
  override get(_instant: bigint): number {
    throw this.unsupported();
  }

  // @port java:org.joda.time.field.UnsupportedDateTimeField#add(JI)J
  override add$JI(instant: bigint, value: number): bigint {
    return this.getDurationField()!.add$JI(instant, value);
  }

  // @port java:org.joda.time.field.UnsupportedDateTimeField#set(JI)J
  override set$JI(_instant: bigint, _value: number): bigint {
    throw this.unsupported();
  }

  // @port java:org.joda.time.field.UnsupportedDateTimeField#set(JLjava/lang/String;Ljava/util/Locale;)J
  override set$JSO(_instant: bigint, _text: string | null, _locale: unknown): bigint {
    throw this.unsupported();
  }

  // @port java:org.joda.time.field.UnsupportedDateTimeField#getDurationField()Lorg/joda/time/DurationField;
  override getDurationField(): DurationField | null {
    return this.iDurationField$$UnsupportedDateTimeField;
  }

  // @port java:org.joda.time.field.UnsupportedDateTimeField#getRangeDurationField()Lorg/joda/time/DurationField;
  override getRangeDurationField(): DurationField | null {
    return null;
  }

  // @port java:org.joda.time.field.UnsupportedDateTimeField#isLeap(J)Z
  override isLeap(_instant: bigint): boolean {
    throw this.unsupported();
  }

  // @port java:org.joda.time.field.UnsupportedDateTimeField#getLeapDurationField()Lorg/joda/time/DurationField;
  override getLeapDurationField(): DurationField | null {
    return null;
  }

  // @port java:org.joda.time.field.UnsupportedDateTimeField#getMinimumValue()I
  override getMinimumValue$(): number {
    throw this.unsupported();
  }

  // @port java:org.joda.time.field.UnsupportedDateTimeField#getMaximumValue()I
  override getMaximumValue$(): number {
    throw this.unsupported();
  }

  // @port java:org.joda.time.field.UnsupportedDateTimeField#getMaximumValue(J)I
  override getMaximumValue$J(_instant: bigint): number {
    throw this.unsupported();
  }

  // @port java:org.joda.time.field.UnsupportedDateTimeField#roundFloor(J)J
  override roundFloor(_instant: bigint): bigint {
    throw this.unsupported();
  }

  // @port java:org.joda.time.field.UnsupportedDateTimeField#remainder(J)J
  override remainder(_instant: bigint): bigint {
    throw this.unsupported();
  }

  // @port java:org.joda.time.field.UnsupportedDateTimeField#toString()Ljava/lang/String;
  override toString(): string {
    return "UnsupportedDateTimeField";
  }

  // @port java:org.joda.time.field.UnsupportedDateTimeField#unsupported()Ljava/lang/UnsupportedOperationException;
  private unsupported(): JavaException {
    // StringBuffer.append(Object): String.valueOf(iType), which is iType.toString() (the type's name).
    return new JavaException("UnsupportedOperationException", String(this.iType$$UnsupportedDateTimeField) + " field is unsupported");
  }
}

registerClass(UnsupportedDateTimeField);
