// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.IllegalFieldValueException
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/IllegalFieldValueException.java
// (Vineflower's text is the same).
//
// Only the members the Joda slice reaches are translated (docs/design/joda-slice.md): the constructors
// (DateTimeFieldType, Number, Number, Number) and (DateTimeFieldType, String), the two createMessage
// overloads they call, and the seven fields. The four constructors taking a DurationFieldType or a field
// name, and the getters, are not reached.
//
// The class extends java.lang.IllegalArgumentException, so it is a JavaException (runtime.ts) whose
// simple name the runtime's exception tables know: its superclass is IllegalArgumentException and its
// package org.joda.time, so toString() is "org.joda.time.IllegalFieldValueException: <message>" and a
// catch of IllegalArgumentException or RuntimeException takes it, as the JVM's would. Java passes the
// message to super(...) before the constructor body runs; a JavaScript subclass must too, so each new$
// factory computes the message (evaluating fieldType.getName() first, which throws NullPointerException on
// a null type exactly where the JVM's constructor does) and then runs the body, init$.
//
// A java.lang.Number here is always a boxed Integer (FieldUtils.verifyValueBounds is the one reached
// caller), and the port's Integer box is the int itself (ledger/jdk-shims.json, Integer.<init>(I)).
// StringBuffer.append(Object) of one is String.valueOf: the int's decimal form, or "null".
import { registerClass } from "../../../java/classes.ts";
import { JavaException } from "../../../java/runtime.ts";
import type { DateTimeFieldType } from "./DateTimeFieldType.ts";
import type { DurationFieldType } from "./DurationFieldType.ts";

export class IllegalFieldValueException extends JavaException {
  static readonly $javaName: string = "org.joda.time.IllegalFieldValueException";

  // @port java:org.joda.time.IllegalFieldValueException#iDateTimeFieldType:Lorg/joda/time/DateTimeFieldType;
  private iDateTimeFieldType: DateTimeFieldType | null = null;
  // @port java:org.joda.time.IllegalFieldValueException#iDurationFieldType:Lorg/joda/time/DurationFieldType;
  private iDurationFieldType: DurationFieldType | null = null;
  // @port java:org.joda.time.IllegalFieldValueException#iFieldName:Ljava/lang/String;
  private iFieldName: string | null = null;
  // @port java:org.joda.time.IllegalFieldValueException#iNumberValue:Ljava/lang/Number;
  private iNumberValue: number | null = null;
  // @port java:org.joda.time.IllegalFieldValueException#iStringValue:Ljava/lang/String;
  private iStringValue: string | null = null;
  // @port java:org.joda.time.IllegalFieldValueException#iLowerBound:Ljava/lang/Number;
  private iLowerBound: number | null = null;
  // @port java:org.joda.time.IllegalFieldValueException#iUpperBound:Ljava/lang/Number;
  private iUpperBound: number | null = null;

  /** super(message): IllegalArgumentException(String). */
  private constructor(message: string | null) {
    super("IllegalFieldValueException", message);
  }

  // @port java:org.joda.time.IllegalFieldValueException#createMessage(Ljava/lang/String;Ljava/lang/Number;Ljava/lang/Number;Ljava/lang/Number;)Ljava/lang/String;
  private static createMessage$SOOO(fieldName: string | null, value: number | null, lowerBound: number | null, upperBound: number | null): string {
    let buf = "Value " + String(value) + " for " + String(fieldName) + " ";
    if (lowerBound === null) {
      if (upperBound === null) {
        buf += "is not supported";
      } else {
        buf += "must not be larger than " + String(upperBound);
      }
    } else if (upperBound === null) {
      buf += "must not be smaller than " + String(lowerBound);
    } else {
      buf += "must be in the range [" + String(lowerBound) + "," + String(upperBound) + "]";
    }
    return buf;
  }

  // @port java:org.joda.time.IllegalFieldValueException#createMessage(Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;
  private static createMessage$SS(fieldName: string | null, value: string | null): string {
    let buf = "Value ";
    if (value === null) {
      buf += "null";
    } else {
      buf += '"';
      buf += value;
      buf += '"';
    }
    buf += " for " + String(fieldName) + " " + "is not supported";
    return buf;
  }

  // @port java:org.joda.time.IllegalFieldValueException#<init>(Lorg/joda/time/DateTimeFieldType;Ljava/lang/Number;Ljava/lang/Number;Ljava/lang/Number;)V
  private init$DateTimeFieldTypeNumberNumberNumber(fieldType: DateTimeFieldType | null, value: number | null, lowerBound: number | null, upperBound: number | null): void {
    // super(createMessage(...)) ran in new$, below.
    this.iDateTimeFieldType = fieldType;
    this.iDurationFieldType = null;
    this.iFieldName = fieldType!.getName();
    this.iNumberValue = value;
    this.iStringValue = null;
    this.iLowerBound = lowerBound;
    this.iUpperBound = upperBound;
  }
  static new$DateTimeFieldTypeNumberNumberNumber(fieldType: DateTimeFieldType | null, value: number | null, lowerBound: number | null, upperBound: number | null): IllegalFieldValueException {
    const o = new IllegalFieldValueException(IllegalFieldValueException.createMessage$SOOO(fieldType!.getName(), value, lowerBound, upperBound));
    o.init$DateTimeFieldTypeNumberNumberNumber(fieldType, value, lowerBound, upperBound);
    return o;
  }

  // @port java:org.joda.time.IllegalFieldValueException#<init>(Lorg/joda/time/DateTimeFieldType;Ljava/lang/String;)V
  private init$DateTimeFieldTypeS(fieldType: DateTimeFieldType | null, value: string | null): void {
    // super(createMessage(...)) ran in new$, below.
    this.iDateTimeFieldType = fieldType;
    this.iDurationFieldType = null;
    this.iFieldName = fieldType!.getName();
    this.iStringValue = value;
    this.iNumberValue = null;
    this.iLowerBound = null;
    this.iUpperBound = null;
  }
  static new$DateTimeFieldTypeS(fieldType: DateTimeFieldType | null, value: string | null): IllegalFieldValueException {
    const o = new IllegalFieldValueException(IllegalFieldValueException.createMessage$SS(fieldType!.getName(), value));
    o.init$DateTimeFieldTypeS(fieldType, value);
    return o;
  }
}

registerClass(IllegalFieldValueException);
