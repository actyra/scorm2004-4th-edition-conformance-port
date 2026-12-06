// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/field/FieldUtils.java (Vineflower's text
// is the same).
//
// Partly translated: this file has the four reached overflow checks. The slice's two other reached members,
// verifyValueBounds(DateTimeField, ...) and verifyValueBounds(DateTimeFieldType, ...), throw
// IllegalFieldValueException and come with it in a later batch (docs/design/joda-slice.md section 11). A
// class split across pull requests carries member tags only; the class's own @port tag is added with its
// last member, and from then on ledger rule R4 holds the file to all of them (translation-conventions.md
// section 2). The private constructor and the unreached helpers (safeNegate, safeSubtract,
// safeMultiplyToInt, verifyValueBounds(String, ...), getWrappedValue) are not translated.
//
// The messages are string concatenations (javac's StringBuffer.append(int|long)): a bigint prints as
// Long.toString does, without a suffix.
import { registerClass } from "../../../../java/classes.ts";
import { javaLongDiv, throwJava, toJavaLong } from "../../../../java/runtime.ts";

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
}

registerClass(FieldUtils);
