/**
 * java.lang.StringBuffer as an object, for a buffer that is passed from one method to another: Joda-Time's
 * printers and FormatUtils append to a StringBuffer their caller owns. A StringBuffer that lives in one
 * method only (javac's string concatenation, and ADL's local buffers) is still translated as a string
 * built with `+=` (translation-conventions.md section 4); this class is for the other kind.
 *
 * Java's append is overloaded by parameter type, which JavaScript cannot see, so each overload the
 * translated code uses has its own name: append(String) is `append`, append(char) is `appendChar`.
 * Evidence: jdk-oracle case "stringBuffer".
 */
import { throwJava } from "./runtime.ts";
import { registerClass } from "./classes.ts";

export class JavaStringBuffer {
  static readonly $javaName: string = "java.lang.StringBuffer";
  /** StringBuffer() */
  static new$(): JavaStringBuffer {
    return new JavaStringBuffer();
  }
  /**
   * StringBuffer(int capacity): an empty buffer. The capacity is not observable except that a negative one
   * fails allocating the char array: NegativeArraySizeException, without a message on Java 8's HotSpot, as
   * oracle/golden/joda-direct.json records (printers-fraction: print with a Fraction of -1 maximum digits,
   * whose length estimate is negative). Joda's DateTimeFormatter.print passes its printer's length estimate.
   */
  static new$I(capacity: number): JavaStringBuffer {
    if (capacity < 0) throwJava("NegativeArraySizeException");
    return new JavaStringBuffer();
  }
  /** StringBuffer(String): a null argument is a NullPointerException (Java reads its length first). */
  static new$S(s: string | null): JavaStringBuffer {
    if (s === null) throwJava("NullPointerException");
    const b = new JavaStringBuffer();
    b.text = s;
    return b;
  }

  private text = "";

  /** append(String): a null argument appends "null". */
  append(s: string | null): JavaStringBuffer {
    this.text += s === null ? "null" : s;
    return this;
  }
  /** append(char): the UTF-16 unit c. */
  appendChar(c: number): JavaStringBuffer {
    this.text += String.fromCharCode(c);
    return this;
  }
  toString(): string {
    return this.text;
  }
}

registerClass(JavaStringBuffer);
