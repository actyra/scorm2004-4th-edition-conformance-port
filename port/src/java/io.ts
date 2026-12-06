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

export const JavaFile = {
  separator: "\\",
} as const;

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
