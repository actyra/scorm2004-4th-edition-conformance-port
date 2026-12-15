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
  /** length(): the text's UTF-16 units. Evidence: jdk-oracle case "stringBufferOps". */
  length(): number {
    return this.text.length;
  }
  /**
   * setLength(int): cuts the text to n units, or pads it with U+0000 to n; a negative n is
   * StringIndexOutOfBoundsException "String index out of range: n", as Java 8's AbstractStringBuilder throws.
   * Evidence: jdk-oracle case "stringBufferOps".
   */
  setLength(n: number): void {
    if (n < 0) throwJava("StringIndexOutOfBoundsException", "String index out of range: " + n);
    this.text = n <= this.text.length ? this.text.substring(0, n) : this.text + "\u0000".repeat(n - this.text.length);
  }
  /**
   * charAt(int): the UTF-16 unit at i; an index outside the text is StringIndexOutOfBoundsException
   * "String index out of range: i". Evidence: jdk-oracle case "stringBufferOps".
   */
  charAt(i: number): number {
    if (i < 0 || i >= this.text.length) throwJava("StringIndexOutOfBoundsException", "String index out of range: " + i);
    return this.text.charCodeAt(i);
  }
  toString(): string {
    return this.text;
  }
}

registerClass(JavaStringBuffer);
