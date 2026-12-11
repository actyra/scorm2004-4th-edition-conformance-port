/**
 * java.io.StringReader, as XMLEntityManager.startEntity uses it: the reader over an internal entity's
 * replacement text, read through Reader.read(char[], int, int) and closed by closeReaders. Java 8's code
 * (java/io/StringReader, decompiled from the oracle's rt.jar 1.8.0_491):
 *
 * - The constructor keeps the string and its length; a null string is a NullPointerException with no
 *   message (string.length()).
 * - read(char[], int, int) checks that the reader is open (IOException "Stream closed"), then the bounds
 *   (IndexOutOfBoundsException, no message; a null array is a NullPointerException from cbuf.length), gives
 *   0 for a count of 0, -1 once the text is used up, and otherwise copies min(left, len) chars.
 * - close() drops the string, so every later read throws "Stream closed"; a second close does nothing.
 *
 * Evidence: oracle/scenarios/jdk-string-reader.ts, recorded on Java 8 and replayed by
 * test/jdk-string-reader.test.ts.
 */
import { registerClass } from "./classes.ts";
import { JavaReader } from "./io.ts";
import { throwJava } from "./runtime.ts";

export class JavaStringReader extends JavaReader {
  static override readonly $javaName: string = "java.io.StringReader";
  static readonly $jdkFactories: Readonly<Record<string, string>> = { "(Ljava/lang/String;)V": "new$S" };
  static readonly $jdkMethods: Readonly<Record<string, string>> = { "read([CII)I": "read$CII", "close()V": "close" };

  private str: string | null;
  private readonly length: number;
  private next = 0;

  private constructor(s: string) {
    super();
    this.str = s;
    this.length = s.length;
  }

  /** new StringReader(String). */
  static new$S(s: string | null): JavaStringReader {
    if (s === null) throwJava("NullPointerException");
    return new JavaStringReader(s);
  }

  /** Reader.read(char[], int, int). */
  override read$CII(cbuf: Uint16Array | null, off: number, len: number): number {
    const str = this.str;
    if (str === null) throwJava("IOException", "Stream closed");
    if (cbuf === null) throwJava("NullPointerException");
    // Java's last test, off + len < 0, catches an int sum that wraps; here the sum does not wrap, and the test
    // before it catches the same calls.
    if (off < 0 || off > cbuf.length || len < 0 || off + len > cbuf.length) throwJava("IndexOutOfBoundsException");
    if (len === 0) return 0;
    if (this.next >= this.length) return -1;
    const n = Math.min(this.length - this.next, len);
    for (let i = 0; i < n; i++) cbuf[off + i] = str.charCodeAt(this.next + i);
    this.next += n;
    return n;
  }

  /** Reader.close(): the string is dropped. */
  override close(): void {
    this.str = null;
  }
}

registerClass(JavaStringReader);
