// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.field.FieldUtils
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/field/FieldUtils.java (Vineflower's text
// is the same).
//
// Split across two pull requests (translation-conventions.md section 2): the four overflow checks came with
// the duration fields (PR #18), and the two reached verifyValueBounds overloads with IllegalFieldValueException
// (docs/design/joda-slice.md section 11). With them every reached member is here, so the class has its unit
// tag, and ledger rule R4 holds the file to all six. The private constructor and the unreached helpers
// (safeNegate, safeSubtract, safeMultiplyToInt, verifyValueBounds(String, ...), getWrappedValue) are not
// translated.
//
// The messages are string concatenations (javac's StringBuffer.append(int|long)): a bigint prints as
// Long.toString does, without a suffix. verifyValueBounds boxes its three ints as new Integer(...), which the
// port passes as the ints themselves (ledger/jdk-shims.json, Integer.<init>(I)).
import { registerClass } from "../../../../java/classes.ts";
import { javaLongDiv, throwJava, toJavaLong } from "../../../../java/runtime.ts";
import type { DateTimeField } from "../DateTimeField.ts";
import type { DateTimeFieldType } from "../DateTimeFieldType.ts";
import { IllegalFieldValueException } from "../cycle.ts";

const INT_MIN = -2147483648n;
const INT_MAX = 2147483647n;

export class FieldUtils {
  static readonly $javaName: string = "org.joda.time.field.FieldUtils";

  // @port java:org.joda.time.field.FieldUtils#safeAdd(II)I
  static safeAdd$II(val1: number, val2: number): number {
    const total = BigInt(val1) + BigInt(val2);
    if (total < INT_MIN || total > INT_MAX) {
      throwJava("ArithmeticException", "The calculation caused an overflow: " + val1 + " + " + val2);
    }
    return Number(total);
  }

  // @port java:org.joda.time.field.FieldUtils#safeAdd(JJ)J
  static safeAdd$JJ(val1: bigint, val2: bigint): bigint {
    const total = toJavaLong(val1 + val2);
    if (val1 > 0n && val2 > 0n && total < 0n) {
      throwJava("ArithmeticException", "The calculation caused an overflow: " + val1 + " + " + val2);
    }
    if (val1 < 0n && val2 < 0n && total > 0n) {
      throwJava("ArithmeticException", "The calculation caused an overflow: " + val1 + " + " + val2);
    }
    return total;
  }

  // @port java:org.joda.time.field.FieldUtils#safeMultiply(JJ)J
  static safeMultiply(val1: bigint, val2: bigint): bigint {
    if (val1 === 0n || val2 === 0n) {
      return 0n;
    }
    const total = toJavaLong(val1 * val2);
    if (javaLongDiv(total, val2) !== val1) {
      throwJava("ArithmeticException", "The calculation caused an overflow: " + val1 + " * " + val2);
    }
    return total;
  }

  // @port java:org.joda.time.field.FieldUtils#safeToInt(J)I
  static safeToInt(value: bigint): number {
    if (INT_MIN <= value && value <= INT_MAX) {
      return Number(value);
    }
    throwJava("ArithmeticException", "Value cannot fit in an int: " + value);
  }

  // @port java:org.joda.time.field.FieldUtils#verifyValueBounds(Lorg/joda/time/DateTimeField;III)V
  static verifyValueBounds$DateTimeFieldIII(field: DateTimeField | null, value: number, lowerBound: number, upperBound: number): void {
    if (value < lowerBound || value > upperBound) {
      throw IllegalFieldValueException.new$DateTimeFieldTypeNumberNumberNumber(field!.getType(), value, lowerBound, upperBound);
    }
  }

  // @port java:org.joda.time.field.FieldUtils#verifyValueBounds(Lorg/joda/time/DateTimeFieldType;III)V
  static verifyValueBounds$DateTimeFieldTypeIII(fieldType: DateTimeFieldType | null, value: number, lowerBound: number, upperBound: number): void {
    if (value < lowerBound || value > upperBound) {
      throw IllegalFieldValueException.new$DateTimeFieldTypeNumberNumberNumber(fieldType, value, lowerBound, upperBound);
    }
  }
}

registerClass(FieldUtils);
