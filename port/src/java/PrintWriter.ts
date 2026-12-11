/**
 * java.io.PrintWriter(OutputStream) (Java 8), the part Xerces's DefaultErrorHandler uses over System.err:
 * the constructor, print of a String, a char and an int, println() and flush(). jdk-oracle case
 * "printWriter" holds it to the JVM's, reading the stream after every operation.
 *
 * PrintWriter(OutputStream) is PrintWriter(new BufferedWriter(new OutputStreamWriter(out)), false) (rt.jar
 * 1.8.0_491, decompiled): no autoflush, so text reaches the stream only through two buffers, as chario.ts
 * models them for FileWriter:
 * - BufferedWriter holds 8192 chars. write(String) passes them on as soon as the buffer is full; write(int),
 *   which print(char) is, passes a full buffer on before it adds the char. flush passes on what it holds.
 * - The OutputStreamWriter's StreamEncoder encodes into an 8192-byte buffer in the default charset and writes
 *   the buffer to the stream when the next character's bytes do not fit, and on flush. A high surrogate that
 *   ends a write is held for the next one (a flush does not write it); a surrogate without its partner is
 *   "?". The default charset is UTF-8: the oracle's JVM runs with file.encoding=UTF-8 (oracle/run-oracle.ts),
 *   as chario.ts says for FileWriter; an applet's JVM on Windows would use windows-1252.
 * Since the encoder writes whole characters only, its buffer is kept here as text and a count of its UTF-8
 * bytes, and a write hands the stream text, through the port PrintStream's print (system.ts), which is
 * what the stream's bytes decode to.
 *
 * The line separator is read once, by the constructor, as PrintWriter reads line.separator; println()
 * writes it. PrintWriter catches the IOException a write could throw (its trouble flag); the port's
 * PrintStream never throws one, so there is nothing to catch.
 */
import { deref, throwJava } from "./runtime.ts";
import { System } from "./system.ts";

const CHAR_BUFFER = 8192;
const BYTE_BUFFER = 8192;

const isHigh = (c: number): boolean => c >= 0xd800 && c <= 0xdbff;
const isLow = (c: number): boolean => c >= 0xdc00 && c <= 0xdfff;

/** The stream a PrintWriter writes to: a PrintStream (System.err), or a test's collector. */
export interface JavaPrintWriterStream {
  print(x: unknown): void;
}

export class JavaPrintWriter {
  static readonly $javaName: string = "java.io.PrintWriter";
  private readonly out: JavaPrintWriterStream;
  private readonly lineSeparator: string | null;
  /** BufferedWriter's char buffer. */
  private chars = "";
  /** The StreamEncoder's byte buffer, as the text it encodes and its length in UTF-8 bytes. */
  private encoded = "";
  private encodedBytes = 0;
  /** A high surrogate that ended the last write, held by the encoder. */
  private held: number | null = null;

  private constructor(out: JavaPrintWriterStream) {
    this.out = out;
    this.lineSeparator = System.getProperty("line.separator");
  }

  /** new PrintWriter(OutputStream): Writer(Object lock) refuses a null stream, as OutputStreamWriter's lock. */
  static new$OutputStream(out: JavaPrintWriterStream | null): JavaPrintWriter {
    if (out === null) throwJava("NullPointerException");
    return new JavaPrintWriter(out);
  }

  /** print(String): a null string prints "null". */
  print$S(s: string | null): void {
    this.write(s === null ? "null" : s);
  }

  /** print(char): write(int), BufferedWriter's: a full buffer is passed on first. */
  print$C(c: number): void {
    if (this.chars.length >= CHAR_BUFFER) this.flushBuffer();
    this.chars += String.fromCharCode(c);
  }

  /** print(int): write(String.valueOf(i)). */
  print$I(i: number): void {
    this.write(String(i));
  }

  /** println(): write(lineSeparator), the separator the constructor read. */
  println(): void {
    this.write(deref(this.lineSeparator));
  }

  /** flush(): BufferedWriter's buffer to the encoder, the encoder's bytes to the stream (a held surrogate stays). */
  flush(): void {
    this.flushBuffer();
    this.emit();
  }

  /** BufferedWriter.write(String, 0, length): the buffer filled, and passed on each time it is full. */
  private write(s: string): void {
    let b = 0;
    while (b < s.length) {
      const d = Math.min(CHAR_BUFFER - this.chars.length, s.length - b);
      this.chars += s.substring(b, b + d);
      b += d;
      if (this.chars.length >= CHAR_BUFFER) this.flushBuffer();
    }
  }

  private flushBuffer(): void {
    if (this.chars.length === 0) return;
    const text = this.chars;
    this.chars = "";
    this.encode(text);
  }

  /** The StreamEncoder's write: each character's UTF-8 bytes into the byte buffer (see the header). */
  private encode(s: string): void {
    let text = s;
    if (this.held !== null) {
      text = String.fromCharCode(this.held) + text;
      this.held = null;
    }
    for (let i = 0; i < text.length; ) {
      const c = text.charCodeAt(i);
      if (isHigh(c)) {
        if (i + 1 === text.length) {
          this.held = c;
          break;
        }
        if (isLow(text.charCodeAt(i + 1))) {
          this.put(text.substring(i, i + 2), 4);
          i += 2;
          continue;
        }
        this.put("?", 1);
        i += 1;
        continue;
      }
      if (isLow(c)) this.put("?", 1);
      else this.put(text[i], c < 0x80 ? 1 : c < 0x800 ? 2 : 3);
      i += 1;
    }
  }

  private put(ch: string, bytes: number): void {
    if (this.encodedBytes + bytes > BYTE_BUFFER) this.emit();
    this.encoded += ch;
    this.encodedBytes += bytes;
  }

  private emit(): void {
    if (this.encoded === "") return;
    const text = this.encoded;
    this.encoded = "";
    this.encodedBytes = 0;
    this.out.print(text);
  }
}
