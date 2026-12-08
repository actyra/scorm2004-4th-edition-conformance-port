// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.format.FormatUtils
// Translated from port/decompiled/vineflower/joda-time-1.1/org/joda/time/format/FormatUtils.java. CFR could
// not structure appendPaddedInteger(StringBuffer, int, int) ("Unable to fully structure code"), so for that
// method `javap -c -p` decides, and it agrees with Vineflower's text: offsets 0-46 the negative value and
// Integer.MIN_VALUE, 47-81 one digit, 84-146 two digits, 149-198 the digit count (3, 4, or from the log),
// then the padding loop and Integer.toString. The other methods read the same in CFR and Vineflower.
//
// Only the members the Joda slice reaches are translated (docs/design/joda-slice.md): not the private
// constructor (never called), the long overloads, the Writer overloads, or calculateDigitCount.
//
// The StringBuffer parameters are buffers the caller owns, so they are JavaStringBuffer objects
// (src/java/StringBuffer.ts), not string locals. `(char) x` is `x & 0xffff` (i2c); every value converted
// here is a digit, '-' or '0', so the mask never changes it. `(int) d` of the log quotient is Math.trunc:
// the quotient is finite, positive and below 10.
import { registerClass } from "../../../../java/classes.ts";
import { javaMathLog } from "../../../../java/math.ts";
import { javaCharAt, javaConcat, javaSubstring } from "../../../../java/runtime.ts";
import type { JavaStringBuffer } from "../../../../java/StringBuffer.ts";

export class FormatUtils {
  static readonly $javaName: string = "org.joda.time.format.FormatUtils";

  // @port java:org.joda.time.format.FormatUtils#LOG_10:D
  private static LOG_10: number = 0;

  // @port java:org.joda.time.format.FormatUtils#<clinit>()V
  static $clinit(): void {
    FormatUtils.LOG_10 = javaMathLog(10.0);
  }

  // @port java:org.joda.time.format.FormatUtils#appendPaddedInteger(Ljava/lang/StringBuffer;II)V
  static appendPaddedInteger$OII(buf: JavaStringBuffer | null, value: number, size: number): void {
    if (value < 0) {
      buf!.appendChar(45);
      if (value === -2147483648) {
        while (size > 10) {
          buf!.appendChar(48);
          size--;
        }
        buf!.append("2147483648");
        return;
      }
      // ineg: int negation, so -Integer.MIN_VALUE is MIN_VALUE as in Java (the branch above makes that unreachable).
      value = -value | 0;
    }
    if (value >= 10) {
      if (value >= 100) {
        let digits: number;
        if (value < 1000) {
          digits = 3;
        } else if (value < 10000) {
          digits = 4;
        } else {
          digits = Math.trunc(javaMathLog(value) / FormatUtils.LOG_10) + 1;
        }
        while (size > digits) {
          buf!.appendChar(48);
          size--;
        }
        buf!.append(String(value));
      } else {
        while (size > 2) {
          buf!.appendChar(48);
          size--;
        }
        // (value + 1) * 13421772 stays below 2^31 for value < 100, so the int multiply cannot overflow.
        const d = ((value + 1) * 13421772) >> 27;
        buf!.appendChar((d + 48) & 0xffff);
        buf!.appendChar((value - (d << 3) - (d << 1) + 48) & 0xffff);
      }
    } else {
      while (size > 1) {
        buf!.appendChar(48);
        size--;
      }
      buf!.appendChar((value + 48) & 0xffff);
    }
  }

  // @port java:org.joda.time.format.FormatUtils#appendUnpaddedInteger(Ljava/lang/StringBuffer;I)V
  static appendUnpaddedInteger$OI(buf: JavaStringBuffer | null, value: number): void {
    if (value < 0) {
      buf!.appendChar(45);
      if (value === -2147483648) {
        buf!.append("2147483648");
        return;
      }
      // ineg: int negation, so -Integer.MIN_VALUE is MIN_VALUE as in Java (the branch above makes that unreachable).
      value = -value | 0;
    }
    if (value < 10) {
      buf!.appendChar((value + 48) & 0xffff);
    } else if (value < 100) {
      const d = ((value + 1) * 13421772) >> 27;
      buf!.appendChar((d + 48) & 0xffff);
      buf!.appendChar((value - (d << 3) - (d << 1) + 48) & 0xffff);
    } else {
      buf!.append(String(value));
    }
  }

  // @port java:org.joda.time.format.FormatUtils#parseTwoDigits(Ljava/lang/String;I)I
  static parseTwoDigits(text: string | null, position: number): number {
    const value = javaCharAt(text!, position).charCodeAt(0) - 48;
    return (value << 3) + (value << 1) + javaCharAt(text!, position + 1).charCodeAt(0) - 48;
  }

  // @port java:org.joda.time.format.FormatUtils#createErrorMessage(Ljava/lang/String;I)Ljava/lang/String;
  static createErrorMessage(text: string | null, errorPos: number): string {
    const sampleLen = (errorPos + 32) | 0;
    let sampleText: string;
    if (text!.length <= ((sampleLen + 3) | 0)) {
      sampleText = text!;
    } else {
      sampleText = javaConcat(javaSubstring(text!, 0, sampleLen), "...");
    }
    if (errorPos <= 0) {
      return 'Invalid format: "' + sampleText + '"';
    }
    if (errorPos >= text!.length) {
      return 'Invalid format: "' + sampleText + '" is too short';
    }
    return 'Invalid format: "' + sampleText + '" is malformed at "' + javaSubstring(sampleText, errorPos) + '"';
  }
}

registerClass(FormatUtils);
