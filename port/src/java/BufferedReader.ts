/**
 * java.io.BufferedReader(Reader) over a java.io.Reader, the part Xerces's ObjectFactory.findJarServiceProvider
 * uses (#128): readLine() and close(), over new InputStreamReader(in, "UTF-8") (InputStreamReader.ts, Java 8's
 * StreamDecoder and UTF-8 decoder). Java 8's code, without mark and reset, which nothing here calls:
 *
 * - fill() asks the reader for the rest of its 8192-char buffer, read(cb, 0, 8192), again while it reads 0;
 * - readLine() (readLine(false)) ends a line at "\n", "\r" or "\r\n" and does not return the terminator; a
 *   "\n" right after a "\r" that ended the last line is skipped; at the end of the input the line read so far
 *   is returned, or null when there is none;
 * - close() closes the reader once; readLine() after it is IOException "Stream closed".
 *
 * The other BufferedReader shim, process.ts JavaBufferedReader, reads a text that is all there at once (a
 * process's output, a file); this one reads as the reader under it gives, so the stream sees Java's reads.
 */
import { JavaReader } from "./io.ts";
import { throwJava } from "./runtime.ts";

/** BufferedReader's defaultCharBufferSize. */
const CHAR_BUFFER_SIZE = 8192;

export class JavaReaderBufferedReader {
  private in: JavaReader | null;
  private cb: Uint16Array | null = new Uint16Array(CHAR_BUFFER_SIZE);
  private nChars = 0;
  private nextChar = 0;
  private skipLF = false;
  /** new BufferedReader(Reader): Reader(Object lock) refuses a null lock. */
  constructor(reader: JavaReader | null) {
    if (reader === null) throwJava("NullPointerException");
    this.in = reader;
  }
  private fill(): void {
    const cb = this.cb!;
    let n: number;
    do {
      n = this.in!.read$CII(cb, 0, cb.length);
    } while (n === 0);
    if (n > 0) {
      this.nChars = n;
      this.nextChar = 0;
    }
  }
  /** readLine(): Java 8's readLine(false) (header). */
  readLine(): string | null {
    if (this.in === null) throwJava("IOException", "Stream closed");
    let s: string | null = null;
    let omitLF = this.skipLF;
    for (;;) {
      if (this.nextChar >= this.nChars) this.fill();
      if (this.nextChar >= this.nChars) return s !== null && s.length > 0 ? s : null;
      const cb = this.cb!;
      if (omitLF && cb[this.nextChar] === 0x0a) this.nextChar++;
      this.skipLF = false;
      omitLF = false;
      let eol = false;
      let c = 0;
      let i = this.nextChar;
      for (; i < this.nChars; i++) {
        c = cb[i];
        if (c === 0x0a || c === 0x0d) {
          eol = true;
          break;
        }
      }
      const startChar = this.nextChar;
      this.nextChar = i;
      const part = String.fromCharCode(...cb.subarray(startChar, i));
      if (eol) {
        this.nextChar++;
        if (c === 0x0d) this.skipLF = true;
        return s === null ? part : s + part;
      }
      s = s === null ? part : s + part;
    }
  }
  /** close(): the reader under it closed once (Java clears its fields in a finally). */
  close(): void {
    const r = this.in;
    if (r === null) return;
    try {
      r.close();
    } finally {
      this.in = null;
      this.cb = null;
    }
  }
}
