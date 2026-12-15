/**
 * java.io.FileWriter, java.io.BufferedWriter and java.io.FileReader (Java 8), the parts
 * SCORTEDriver$PrivilegedFileOutput and $PrivilegedFileInput use, over the host's file system (io.ts).
 * BufferedReader is process.ts's JavaBufferedReader, which reads from a FileReader as from a process's output.
 *
 * Both use the default charset, UTF-8: the oracle's JVM runs with file.encoding=UTF-8 (oracle/run-oracle.ts),
 * as for java.util.logging's FileHandler (logging.ts); an applet's JVM on Windows would use windows-1252,
 * which differs only outside ASCII. With another default charset set (defaultCharset.ts) they refuse to open.
 *
 * Writing goes through two buffers, as in Java, so a writer that is never closed leaves in the file only what
 * the buffers had passed on (jdk-oracle case "charIo" reads the file's bytes between operations):
 * - BufferedWriter holds 8192 chars and hands them to the FileWriter only when the buffer is full, and on
 *   flush or close.
 * - The FileWriter's StreamEncoder encodes those chars into an 8192-byte buffer and writes the buffer to the
 *   file when the next character's bytes do not fit (so a chunk can end short of 8192 bytes), and on flush or
 *   close. A high surrogate that ends a write is held for the next one; one still held at close is written
 *   as "?". A surrogate without its partner is "?", UTF-8's replacement.
 *
 * Reading decodes the whole file when the FileReader is made: Java's StreamDecoder reads it in pieces, but
 * decoding carries partial sequences across them, so the text is the same; the file stays open until close.
 * Malformed bytes decode as Java 8's UTF_8.Decoder does with REPLACE (javaUtf8Decode below), which is not the
 * WHATWG decoder's rule (jdk-oracle case "utf8Decode").
 */
import { JavaFile, JavaFileInputStream, JavaFileOutputStream } from "./io.ts";
import { requireUtf8Default } from "./defaultCharset.ts";
import { System } from "./system.ts";
import { deref, throwJava } from "./runtime.ts";

const CHAR_BUFFER = 8192;
const BYTE_BUFFER = 8192;
const REPLACEMENT_BYTE = 0x3f; // "?"
const REPLACEMENT_CHAR = String.fromCharCode(0xfffd);

const isHigh = (c: number): boolean => c >= 0xd800 && c <= 0xdbff;
const isLow = (c: number): boolean => c >= 0xdc00 && c <= 0xdfff;

/** java.io.FileWriter(File): a FileOutputStream on the file, then a UTF-8 StreamEncoder (header). */
export class JavaFileWriter {
  static readonly $javaName: string = "java.io.FileWriter";
  private readonly out: JavaFileOutputStream;
  private bytes: number[] = [];
  private held: number | null = null;
  private isOpen = true;

  private constructor(out: JavaFileOutputStream) {
    this.out = out;
  }

  /** new FileWriter(File): the FileOutputStream's open (truncating), with its exceptions. */
  static new$File(file: JavaFile | null): JavaFileWriter {
    requireUtf8Default("FileWriter");
    return new JavaFileWriter(JavaFileOutputStream.new$File(file));
  }

  private ensureOpen(): void {
    if (!this.isOpen) throwJava("IOException", "Stream closed");
  }

  /** One character's bytes into the byte buffer, the buffer written first when they do not fit. */
  private put(group: number[]): void {
    if (this.bytes.length + group.length > BYTE_BUFFER) this.writeBytes();
    for (const b of group) this.bytes.push(b);
  }

  private writeBytes(): void {
    if (this.bytes.length === 0) return;
    const b = Uint8Array.from(this.bytes);
    this.bytes = [];
    this.out.write$BII(b, 0, b.length);
  }

  /** Writer.write(char[], int, int) as BufferedWriter calls it: the chars of s, encoded (header). */
  writeChars(s: string): void {
    this.ensureOpen();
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
        const d = text.charCodeAt(i + 1);
        if (isLow(d)) {
          this.put(utf8(0x10000 + ((c - 0xd800) << 10) + (d - 0xdc00)));
          i += 2;
          continue;
        }
        this.put([REPLACEMENT_BYTE]);
        i += 1;
        continue;
      }
      this.put(isLow(c) ? [REPLACEMENT_BYTE] : utf8(c));
      i += 1;
    }
  }

  /**
   * write(String), as Writer.write(String) runs it on a FileWriter: write(s, 0, s.length()), so a null string
   * is a NullPointerException before anything else; then OutputStreamWriter.write(String, int, int), the
   * StreamEncoder's write of the string's chars, which checks the stream is open (even for "") and encodes
   * them as writeChars does (rt.jar 1.8.0_491, Writer and OutputStreamWriter decompiled). Evidence:
   * jdk-oracle case charIo, the FileWriter-only cases.
   */
  write$S(s: string | null): void {
    const text = deref(s);
    this.writeChars(text);
  }

  /** close(): a held high surrogate as "?", the byte buffer, then the file closed; a second close does nothing. */
  close(): void {
    if (!this.isOpen) return;
    if (this.held !== null) {
      this.held = null;
      this.put([REPLACEMENT_BYTE]);
    }
    this.writeBytes();
    this.out.close();
    this.isOpen = false;
  }
}

/** The UTF-8 bytes of a code point. */
function utf8(cp: number): number[] {
  if (cp < 0x80) return [cp];
  if (cp < 0x800) return [0xc0 | (cp >> 6), 0x80 | (cp & 0x3f)];
  if (cp < 0x10000) return [0xe0 | (cp >> 12), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f)];
  return [0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3f), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f)];
}

/** java.io.BufferedWriter(Writer) over a FileWriter, with its 8192-char buffer (header). */
export class JavaBufferedWriter {
  static readonly $javaName: string = "java.io.BufferedWriter";
  private out: JavaFileWriter | null;
  private chars = "";
  /** Read once, in the constructor, as Java 8's BufferedWriter reads it (GetPropertyAction). */
  private readonly lineSeparator: string | null;

  private constructor(out: JavaFileWriter) {
    this.out = out;
    this.lineSeparator = System.getProperty("line.separator");
  }

  /** new BufferedWriter(Writer): Writer(Object lock) refuses a null lock. */
  static new$Writer(out: JavaFileWriter | null): JavaBufferedWriter {
    if (out === null) throwJava("NullPointerException");
    return new JavaBufferedWriter(out);
  }

  private ensureOpen(): JavaFileWriter {
    if (this.out === null) throwJava("IOException", "Stream closed");
    return this.out;
  }

  /** write(String): Writer.write reads the length first (NullPointerException), then the buffer takes it. */
  write$S(s: string | null): void {
    const len = deref(s).length;
    this.ensureOpen();
    let b = 0;
    while (b < len) {
      const d = Math.min(CHAR_BUFFER - this.chars.length, len - b);
      this.chars += s!.substring(b, b + d);
      b += d;
      if (this.chars.length >= CHAR_BUFFER) this.flushBuffer();
    }
  }

  /** newLine(): write(lineSeparator), the line.separator the constructor read. */
  newLine(): void {
    this.write$S(this.lineSeparator);
  }

  private flushBuffer(): void {
    const out = this.ensureOpen();
    if (this.chars.length === 0) return;
    out.writeChars(this.chars);
    this.chars = "";
  }

  /** close(): the char buffer passed on, then the FileWriter closed (try-with-resources); later closes do nothing. */
  close(): void {
    const w = this.out;
    if (w === null) return;
    try {
      this.flushBuffer();
    } finally {
      this.out = null;
      this.chars = "";
      w.close();
    }
  }
}

/** java.io.FileReader(File): a FileInputStream on the file, decoded in UTF-8 (header). */
export class JavaFileReader {
  static readonly $javaName: string = "java.io.FileReader";
  readonly text: string;
  private readonly input: JavaFileInputStream;

  private constructor(input: JavaFileInputStream, text: string) {
    this.input = input;
    this.text = text;
  }

  /** new FileReader(File): the FileInputStream's open, with its exceptions; the text decoded (header). */
  static new$File(file: JavaFile | null): JavaFileReader {
    requireUtf8Default("FileReader (chario.ts)");
    const input = JavaFileInputStream.new$File(file);
    const bytes: number[] = [];
    const buf = new Uint8Array(8192);
    for (;;) {
      const n = input.read$B(buf);
      if (n < 0) break;
      // StreamDecoder.readBytes refuses a stream that reads nothing into a non-empty array. A file never does.
      if (n === 0) throwJava("IOException", "Underlying input stream returned zero bytes");
      for (let k = 0; k < n; k++) bytes.push(buf[k]);
    }
    return new JavaFileReader(input, javaUtf8Decode(bytes));
  }

  /** close(): the file closed. */
  close(): void {
    this.input.close();
  }
}

/**
 * The bytes as Java 8's UTF-8 decoder (sun.nio.cs.UTF_8.Decoder) reads them with REPLACE, as an
 * InputStreamReader does: each malformed sequence is one U+FFFD, its length taken as that decoder takes it, and
 * an incomplete sequence at the end is one U+FFFD for all its bytes.
 */
export function javaUtf8Decode(bytes: readonly number[]): string {
  const n = bytes.length;
  const at = (i: number): number => bytes[i] & 0xff;
  const cont = (b: number): boolean => (b & 0xc0) === 0x80;
  let out = "";
  let sp = 0;
  while (sp < n) {
    const b1 = at(sp);
    const left = n - sp;
    if (b1 < 0x80) {
      out += String.fromCharCode(b1);
      sp += 1;
    } else if (b1 >= 0xc2 && b1 <= 0xdf) {
      if (left < 2) {
        out += REPLACEMENT_CHAR;
        sp = n;
      } else if (!cont(at(sp + 1))) {
        out += REPLACEMENT_CHAR;
        sp += 1;
      } else {
        out += String.fromCharCode(((b1 & 0x1f) << 6) | (at(sp + 1) & 0x3f));
        sp += 2;
      }
    } else if (b1 >= 0xe0 && b1 <= 0xef) {
      const bad2 = (b2: number): boolean => (b1 === 0xe0 && (b2 & 0xe0) === 0x80) || !cont(b2);
      if (left < 3) {
        if (left > 1 && bad2(at(sp + 1))) {
          out += REPLACEMENT_CHAR;
          sp += 1;
        } else {
          out += REPLACEMENT_CHAR;
          sp = n;
        }
        continue;
      }
      const b2 = at(sp + 1);
      const b3 = at(sp + 2);
      if (bad2(b2) || !cont(b3)) {
        out += REPLACEMENT_CHAR;
        sp += bad2(b2) ? 1 : 2;
        continue;
      }
      const c = ((b1 & 0x0f) << 12) | ((b2 & 0x3f) << 6) | (b3 & 0x3f);
      out += c >= 0xd800 && c <= 0xdfff ? REPLACEMENT_CHAR : String.fromCharCode(c);
      sp += 3;
    } else if (b1 >= 0xf0 && b1 <= 0xf7) {
      const bad2 = (b2: number): boolean => (b1 === 0xf0 && (b2 < 0x90 || b2 > 0xbf)) || (b1 === 0xf4 && (b2 & 0xf0) !== 0x80) || !cont(b2);
      if (left < 4) {
        if (b1 > 0xf4 || (left > 1 && bad2(at(sp + 1)))) {
          out += REPLACEMENT_CHAR;
          sp += 1;
        } else if (left > 2 && !cont(at(sp + 2))) {
          out += REPLACEMENT_CHAR;
          sp += 2;
        } else {
          out += REPLACEMENT_CHAR;
          sp = n;
        }
        continue;
      }
      const b2 = at(sp + 1);
      const b3 = at(sp + 2);
      const b4 = at(sp + 3);
      const uc = ((b1 & 0x07) << 18) | ((b2 & 0x3f) << 12) | ((b3 & 0x3f) << 6) | (b4 & 0x3f);
      if (!cont(b2) || !cont(b3) || !cont(b4) || uc < 0x10000 || uc > 0x10ffff) {
        // malformedN(src, 4): the length is 1, 2 or 3 by the second and third bytes.
        out += REPLACEMENT_CHAR;
        sp += b1 > 0xf4 || bad2(b2) ? 1 : !cont(b3) ? 2 : 3;
        continue;
      }
      out += String.fromCodePoint(uc);
      sp += 4;
    } else {
      out += REPLACEMENT_CHAR;
      sp += 1;
    }
  }
  return out;
}
