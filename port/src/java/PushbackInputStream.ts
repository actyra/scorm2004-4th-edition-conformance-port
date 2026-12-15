/**
 * java.io.PushbackInputStream, as ADL's readers use it (ADLDOMParser.setupFileSource, FileHandler): they read up to four
 * bytes to look for a byte order mark and push back those that are not part of one. Java 8's code
 * (java/io/PushbackInputStream, decompiled from the oracle's rt.jar 1.8.0_491):
 *
 * - The constructor refuses a size of 0 or less (IllegalArgumentException "size <= 0").
 * - read(byte[], int, int) checks that the stream is open (IOException "Stream closed"), then the bounds, gives 0 for a count of 0, takes the bytes pushed back first, and asks the stream under it for the rest only when
 *   the request is larger; at that stream's end it gives what it has, or -1.
 * - unread(byte[], int, int) refuses more than there is room for (IOException "Push back buffer is full").
 * - available() is the bytes pushed back and those the stream under it says it has.
 * - close() closes the stream under it once; every later call but close is IOException "Stream closed".
 *
 * Evidence: jdk-oracle case "pushback".
 */
import { arraycopyBytes, javaInputStreamAvailable, type JavaInputStream } from "./io.ts";
import type { JavaAvailableInputStream } from "./InputStreamReader.ts";
import { throwJava } from "./runtime.ts";

export class JavaPushbackInputStream implements JavaAvailableInputStream {
  static readonly $javaName: string = "java.io.PushbackInputStream";
  private in: JavaInputStream | null;
  private readonly buf: Int8Array;
  private pos: number;

  private constructor(input: JavaInputStream | null, size: number) {
    this.in = input;
    this.buf = new Int8Array(size);
    this.pos = size;
  }
  /** new PushbackInputStream(InputStream, int). */
  static new$OI(input: JavaInputStream | null, size: number): JavaPushbackInputStream {
    if (size <= 0) throwJava("IllegalArgumentException", "size <= 0");
    return new JavaPushbackInputStream(input, size);
  }
  private ensureOpen(): JavaInputStream {
    if (this.in === null) throwJava("IOException", "Stream closed");
    return this.in;
  }
  /** read(): the next byte as 0..255, or -1 at the end. */
  read(): number {
    const input = this.ensureOpen();
    if (this.pos < this.buf.length) return this.buf[this.pos++] & 0xff;
    return input.read();
  }
  read$BII(b: Uint8Array | Int8Array, off: number, len: number): number {
    const input = this.ensureOpen();
    if (off < 0 || len < 0 || len > b.length - off) throwJava("IndexOutOfBoundsException");
    if (len === 0) return 0;
    const avail = Math.min(this.buf.length - this.pos, len);
    if (avail > 0) {
      arraycopyBytes(this.buf, this.pos, b, off, avail);
      this.pos += avail;
    }
    if (len === avail) return avail;
    const n = input.read$BII(b, off + avail, len - avail);
    if (n === -1) return avail === 0 ? -1 : avail;
    return avail + n;
  }
  unread$BII(b: Uint8Array | Int8Array, off: number, len: number): void {
    this.ensureOpen();
    if (len > this.pos) throwJava("IOException", "Push back buffer is full");
    this.pos -= len;
    arraycopyBytes(b, off, this.buf, this.pos, len);
  }
  available(): number {
    const input = this.ensureOpen();
    return this.buf.length - this.pos + javaInputStreamAvailable(input);
  }
  close(): void {
    if (this.in === null) return;
    this.in.close();
    this.in = null;
  }
}
