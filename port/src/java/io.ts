/**
 * java.io, the parts ADL's translated classes and the Joda slice reach so far.
 *
 * File.separator is "\": the suite runs on Windows (ADL's readme names Windows only), and the oracle
 * recorded the original there (jdk-oracle case "fileSeparator"), as system.ts takes "\r\n" for the line
 * separator. A host that ran the port elsewhere would still see the Windows value, as the suite's
 * behavior was defined and recorded on Windows.
 *
 * Streams: Joda's ZoneInfoProvider reads its zone data through a class loader's getResourceAsStream and
 * wraps the stream in a DataInputStream (docs/design/joda-slice.md section 14). JavaByteInputStream is
 * the resource stream: the carried bytes, read() one at a time or into an array, -1 at the end, as the
 * JDK's jar stream returns them. JavaDataInputStream is java.io.DataInputStream (Java 8), method for
 * method, over any JavaInputStream; jdk-oracle case "dataInput" holds it to the JVM's, byte sequences
 * that end early (EOFException) and malformed modified UTF-8 (UTFDataFormatException) included.
 */
import { throwJava } from "./runtime.ts";

const isSlash = (c: string): boolean => c === "\\" || c === "/";
const isLetter = (c: string): boolean => (c >= "a" && c <= "z") || (c >= "A" && c <= "Z");

/**
 * java.io.File: File.separator, and new File(String) with getName(), as Java 8's WinNTFileSystem gives them
 * (the suite runs on Windows; see the header). The constructor normalizes the path: "/" becomes "\", runs
 * of slashes collapse (a leading "\\" of a UNC name is kept), a trailing slash goes (except after a root),
 * and slashes before a drive letter go. getName is the text after the last "\", or after the prefix ("z:",
 * "z:\", "\", "\\") when there is no "\" past it. jdk-oracle case "fileName" holds both to the JVM's.
 */
export class JavaFile {
  static readonly separator: string = "\\";
  private readonly path: string;
  private readonly prefixLength: number;

  /** new File(String): null throws NullPointerException. */
  constructor(pathname: string | null) {
    if (pathname === null) throwJava("NullPointerException");
    this.path = JavaFile.normalize(pathname);
    this.prefixLength = JavaFile.prefixLengthOf(this.path);
  }

  /** getPath(): the normalized path. The suite's classes reach getName only; jdk-oracle case "filePath" holds the normalization itself. */
  getPath(): string {
    return this.path;
  }

  getName(): string {
    const index = this.path.lastIndexOf("\\");
    if (index < this.prefixLength) return this.path.substring(this.prefixLength);
    return this.path.substring(index + 1);
  }

  /** WinNTFileSystem.normalize(String). */
  private static normalize(path: string): string {
    const n = path.length;
    let prev = "";
    for (let i = 0; i < n; i++) {
      const c = path[i];
      if (c === "/") return JavaFile.normalizeFrom(path, n, prev === "\\" ? i - 1 : i);
      if (c === "\\" && prev === "\\" && i > 1) return JavaFile.normalizeFrom(path, n, i - 1);
      if (c === ":" && i > 1) return JavaFile.normalizeFrom(path, n, 0);
      prev = c;
    }
    if (prev === "\\") return JavaFile.normalizeFrom(path, n, n - 1);
    return path;
  }

  /** WinNTFileSystem.normalize(String, int, int). */
  private static normalizeFrom(path: string, len: number, offIn: number): string {
    if (len === 0) return path;
    const off = offIn < 3 ? 0 : offIn;
    let src: number;
    let sb = "";
    if (off === 0) {
      // normalizePrefix
      src = 0;
      while (src < len && isSlash(path[src])) src++;
      if (len - src >= 2 && isLetter(path[src]) && path[src + 1] === ":") {
        sb += path[src] + ":";
        src += 2;
      } else {
        src = 0;
        if (len >= 2 && isSlash(path[0]) && isSlash(path[1])) {
          src = 1;
          sb += "\\";
        }
      }
    } else {
      src = off;
      sb += path.substring(0, off);
    }
    while (src < len) {
      const c = path[src++];
      if (isSlash(c)) {
        while (src < len && isSlash(path[src])) src++;
        if (src === len) {
          const sn = sb.length;
          if ((sn === 2 && sb[1] === ":") || sn === 0 || (sn === 1 && isSlash(sb[0]))) sb += "\\";
          break;
        }
        sb += "\\";
      } else {
        sb += c;
      }
    }
    return sb;
  }

  /** WinNTFileSystem.prefixLength(String), on a normalized path. */
  private static prefixLengthOf(path: string): number {
    const n = path.length;
    if (n === 0) return 0;
    const c0 = path[0];
    const c1 = n > 1 ? path[1] : "";
    if (c0 === "\\") return c1 === "\\" ? 2 : 1;
    if (isLetter(c0) && c1 === ":") return n > 2 && path[2] === "\\" ? 3 : 2;
    return 0;
  }
}

/** java.io.InputStream, as the port's streams implement it. */
export interface JavaInputStream {
  /** The next byte, 0..255, or -1 at the end of the stream. */
  read(): number;
  /** Up to len bytes into b at off; the number read, or -1 at the end of the stream (len > 0). */
  read$BII(b: Uint8Array, off: number, len: number): number;
  close(): void;
}

/** A stream over bytes held in memory: a carried jar resource as getResourceAsStream gives it. */
export class JavaByteInputStream implements JavaInputStream {
  private readonly buf: Uint8Array;
  private pos = 0;

  constructor(buf: Uint8Array) {
    this.buf = buf;
  }

  read(): number {
    return this.pos < this.buf.length ? this.buf[this.pos++] : -1;
  }

  read$BII(b: Uint8Array, off: number, len: number): number {
    if (this.pos >= this.buf.length) return -1;
    const n = Math.min(len, this.buf.length - this.pos);
    b.set(this.buf.subarray(this.pos, this.pos + n), off);
    this.pos += n;
    return n;
  }

  /** Closing a jar entry's stream releases it; the bytes stay unread. Nothing reads after a close. */
  close(): void {}
}

/** java.io.DataInputStream (Java 8): big-endian reads over a stream, and modified UTF-8 strings. */
export class JavaDataInputStream {
  private readonly in: JavaInputStream;

  private constructor(input: JavaInputStream) {
    this.in = input;
  }

  /** new DataInputStream(in). */
  static new$O(input: JavaInputStream): JavaDataInputStream {
    return new JavaDataInputStream(input);
  }

  /** readFully(b, off, len): reads until len bytes arrive, EOFException if the stream ends first. */
  private readFully(b: Uint8Array, off: number, len: number): void {
    let n = 0;
    while (n < len) {
      const count = this.in.read$BII(b, off + n, len - n);
      if (count < 0) throwJava("EOFException");
      n += count;
    }
  }

  readBoolean(): boolean {
    const ch = this.in.read();
    if (ch < 0) throwJava("EOFException");
    return ch !== 0;
  }

  readByte(): number {
    const ch = this.in.read();
    if (ch < 0) throwJava("EOFException");
    return (ch << 24) >> 24;
  }

  readUnsignedByte(): number {
    const ch = this.in.read();
    if (ch < 0) throwJava("EOFException");
    return ch;
  }

  readUnsignedShort(): number {
    const ch1 = this.in.read();
    const ch2 = this.in.read();
    if ((ch1 | ch2) < 0) throwJava("EOFException");
    return (ch1 << 8) + ch2;
  }

  readInt(): number {
    const ch1 = this.in.read();
    const ch2 = this.in.read();
    const ch3 = this.in.read();
    const ch4 = this.in.read();
    if ((ch1 | ch2 | ch3 | ch4) < 0) throwJava("EOFException");
    return ((ch1 << 24) + (ch2 << 16) + (ch3 << 8) + ch4) | 0;
  }

  readLong(): bigint {
    const b = new Uint8Array(8);
    this.readFully(b, 0, 8);
    let v = 0n;
    for (let i = 0; i < 8; i++) v = (v << 8n) | BigInt(b[i]);
    return BigInt.asIntN(64, v);
  }

  /** DataInputStream.readUTF(DataInput) of Java 8: a two-byte length, then modified UTF-8. */
  readUTF(): string {
    const utflen = this.readUnsignedShort();
    const bytearr = new Uint8Array(utflen);
    this.readFully(bytearr, 0, utflen);
    let out = "";
    let count = 0;
    while (count < utflen) {
      const c = bytearr[count];
      if (c > 127) break;
      count++;
      out += String.fromCharCode(c);
    }
    while (count < utflen) {
      const c = bytearr[count];
      switch (c >> 4) {
        case 0: case 1: case 2: case 3: case 4: case 5: case 6: case 7:
          count++;
          out += String.fromCharCode(c);
          break;
        case 12: case 13: {
          count += 2;
          if (count > utflen) throwJava("UTFDataFormatException", "malformed input: partial character at end");
          const char2 = bytearr[count - 1];
          if ((char2 & 0xc0) !== 0x80) throwJava("UTFDataFormatException", "malformed input around byte " + count);
          out += String.fromCharCode(((c & 0x1f) << 6) | (char2 & 0x3f));
          break;
        }
        case 14: {
          count += 3;
          if (count > utflen) throwJava("UTFDataFormatException", "malformed input: partial character at end");
          const char2 = bytearr[count - 2];
          const char3 = bytearr[count - 1];
          if ((char2 & 0xc0) !== 0x80 || (char3 & 0xc0) !== 0x80) throwJava("UTFDataFormatException", "malformed input around byte " + (count - 1));
          out += String.fromCharCode(((c & 0x0f) << 12) | ((char2 & 0x3f) << 6) | (char3 & 0x3f));
          break;
        }
        default:
          throwJava("UTFDataFormatException", "malformed input around byte " + count);
      }
    }
    return out;
  }

  close(): void {
    this.in.close();
  }
}

/**
 * java.io.Writer, as a type only: Joda's DateTimeFormatterBuilder$Fraction.printTo(StringBuffer, Writer,
 * long, Chronology) and DateTimeFormatterBuilder.printUnknownString(Writer, int) take one, and call write(int)
 * (`write$I`) and write(String) (`write$S`) on it. The slice reaches them only with a null Writer (the
 * printTo(Writer, ...) overloads that would pass a real one are not reached), so no Writer is ever made and a
 * call on the null reference is the NullPointerException Java throws.
 */
export interface JavaWriter {
  write$I(c: number): void;
  write$S(s: string | null): void;
}
