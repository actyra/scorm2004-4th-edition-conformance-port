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
import { JavaException, throwJava } from "./runtime.ts";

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

/**
 * The host's file system, a host input (translation-conventions.md section 4 "Host inputs"): what a path
 * names, and what Windows answers when a file cannot be opened, belong to the machine. The port keeps the
 * JDK's side: File's normalization, the exception and its message, the encoder and its buffer. The host
 * opens, writes raw bytes and closes, nothing else.
 */
export interface HostFileSystem {
  /**
   * Opens the file at path (as File normalized it) for writing from its start, creating it or truncating
   * it: a handle, or the reason Windows gives when it cannot ("The system cannot find the path specified",
   * "Access is denied", ...), which FileNotFoundException carries in parentheses after the path.
   */
  openForWrite(path: string): { handle: number } | { reason: string };
  /**
   * Appends bytes at the handle's position. A failure the JVM would meet in FileOutputStream.writeBytes (a
   * full disk, a lost network share) is thrown as a Java IOException with the host's message
   * (throwJava("IOException", ...)); it reaches the caller as on the JVM.
   */
  write(handle: number, bytes: Uint8Array): void;
  /** Releases the handle; like write, may throw a Java IOException. */
  close(handle: number): void;
}

let hostFileSystem: HostFileSystem | null = null;

/** Installs (or with null, removes) the host's file system. With none, opening a file refuses. */
export function setHostFileSystem(fs: HostFileSystem | null): void {
  hostFileSystem = fs;
}

/** java.io.OutputStream, as the port's streams implement it. */
export interface JavaOutputStream {
  write$BII(b: Uint8Array, off: number, len: number): void;
  flush(): void;
  close(): void;
}

/**
 * java.io.FileOutputStream (Java 8) over the host's file system. The checks before the open are the JVM's
 * (jdk-oracle case "fosOpen"): a null name throws NullPointerException; a path with a NUL character
 * throws FileNotFoundException "Invalid file path" (File.isInvalid); the empty path " (No such file or
 * directory)", the JVM's own text. Any other failure is "<path> (<the host's reason>)".
 */
export class JavaFileOutputStream implements JavaOutputStream {
  private readonly fs: HostFileSystem;
  private readonly handle: number;
  private closed = false;

  private constructor(fs: HostFileSystem, handle: number) {
    this.fs = fs;
    this.handle = handle;
  }

  /** new FileOutputStream(String): new File(name) (null stays null), then FileOutputStream(File). */
  static new$S(name: string | null): JavaFileOutputStream {
    return JavaFileOutputStream.new$File(name === null ? null : new JavaFile(name));
  }

  /** new FileOutputStream(File). */
  static new$File(file: JavaFile | null): JavaFileOutputStream {
    if (file === null) throwJava("NullPointerException");
    const path = file.getPath();
    if (path.indexOf("\u0000") >= 0) throwJava("FileNotFoundException", "Invalid file path");
    if (path === "") throwJava("FileNotFoundException", " (No such file or directory)");
    if (hostFileSystem === null) throw new Error("FileOutputStream is not supported by the port without a host file system (setHostFileSystem)");
    const r = hostFileSystem.openForWrite(path);
    if ("reason" in r) throwJava("FileNotFoundException", path + " (" + r.reason + ")");
    return new JavaFileOutputStream(hostFileSystem, r.handle);
  }

  write$BII(b: Uint8Array, off: number, len: number): void {
    // Java 8's native writeBytes returns at once for a length of 0, before it looks at the descriptor, so an
    // empty write after close() does nothing (jdk case fosClosed, op "e"). No ADL caller writes 0 bytes:
    // StreamEncoder writes only when it holds bytes.
    if (len === 0) return;
    // After close() the descriptor is gone: Java's native writeBytes throws "Stream Closed" (jdk case
    // fosClosed). close() marks the stream closed before the host's close, so this holds after a close
    // that failed too, as on the JVM, which clears the descriptor before closing the handle.
    if (this.closed) throwJava("IOException", "Stream Closed");
    this.fs.write(this.handle, b.slice(off, off + len));
  }

  /** OutputStream.flush(): nothing; a FileOutputStream keeps no buffer. */
  flush(): void {}

  /** close(): releases the file once; a second close does nothing. */
  close(): void {
    if (this.closed) return;
    this.closed = true;
    this.fs.close(this.handle);
  }
}

/** UTF-16's replacement for a character it cannot encode (a lone surrogate): U+FFFD, big-endian. */
const REPLACEMENT = [0xff, 0xfd];
/** StreamEncoder's byte buffer (DEFAULT_BYTE_BUFFER_SIZE). */
const BYTE_BUFFER_SIZE = 8192;

/**
 * java.io.OutputStreamWriter with the charset "UTF-16", the only one ADL names, as Java 8's StreamEncoder
 * and UTF_16 encoder (sun.nio.cs.UnicodeEncoder) run it. jdk-oracle case "osw" holds each rule to the JVM's
 * bytes after every write, flush and close:
 * - The byte order mark (FE FF) goes out with the first write that has characters to encode, and only then.
 * - Bytes collect in an 8192-byte buffer. The buffer is written to the stream when the next character does
 *   not fit (a buffer left exactly full waits), on flush() and on close().
 * - A high surrogate that ends a write is held until the next write. If that write starts with a low
 *   surrogate the pair is encoded; otherwise the held one, and any other lone surrogate, becomes U+FFFD.
 *   close() encodes a still-held one as U+FFFD; flush() leaves it held.
 * - write() and flush() after close() throw IOException "Stream closed"; a second close() does nothing.
 */
export class JavaOutputStreamWriter {
  private readonly out: JavaOutputStream;
  private isOpen = true;
  private needsMark = true;
  private leftover: string | null = null;
  private buf: number[] = [];

  private constructor(out: JavaOutputStream) {
    this.out = out;
  }

  /** new OutputStreamWriter(OutputStream, String). */
  static new$OS(out: JavaOutputStream | null, charsetName: string | null): JavaOutputStreamWriter {
    if (out === null) throwJava("NullPointerException"); // Writer(Object lock)
    if (charsetName === null) throwJava("NullPointerException", "charsetName");
    if (charsetName !== "UTF-16") throw new Error(`OutputStreamWriter charset ${charsetName} is not supported by the port: ADL names only UTF-16`);
    return new JavaOutputStreamWriter(out);
  }

  /** Writer.write(String). */
  write$S(str: string | null): void {
    if (str === null) throwJava("NullPointerException");
    this.ensureOpen();
    if (str.length === 0) return;
    let at = 0;
    if (this.leftover !== null) at = this.flushLeftover(str, 0, false);
    const rest = str.substring(at);
    const used = this.encode(rest, false);
    if (used < rest.length) this.leftover = rest[used];
  }

  flush(): void {
    this.ensureOpen();
    if (this.buf.length > 0) this.writeBytes();
    this.out.flush();
  }

  close(): void {
    if (!this.isOpen) return;
    try {
      this.flushLeftover(null, 0, true);
      if (this.buf.length > 0) this.writeBytes();
      this.out.close();
    } catch (e) {
      // StreamEncoder.implClose resets the encoder when an IOException ends the close, and the writer stays
      // open. Over a FileOutputStream the reset is not observable: that stream marked itself closed before
      // its failed close, so the next flush fails with "Stream Closed" (jdk case fosClosed).
      if (e instanceof JavaException && e.isA("IOException")) this.needsMark = true;
      throw e;
    }
    this.isOpen = false;
  }

  private ensureOpen(): void {
    if (!this.isOpen) throwJava("IOException", "Stream closed");
  }

  private writeBytes(): void {
    const bytes = Uint8Array.from(this.buf);
    this.buf = [];
    this.out.write$BII(bytes, 0, bytes.length);
  }

  /** Puts one character's bytes, writing the buffer first when they do not fit. */
  private put(bytes: number[]): void {
    if (this.buf.length + bytes.length > BYTE_BUFFER_SIZE) this.writeBytes();
    for (const b of bytes) this.buf.push(b);
  }

  /**
   * The encoder over s: returns how many characters it took. With endOfInput false a final high surrogate
   * is not taken (it may start a pair the next write ends); with endOfInput true it becomes U+FFFD.
   */
  private encode(s: string, endOfInput: boolean): number {
    if (s.length === 0) return 0;
    if (this.needsMark) {
      this.put([0xfe, 0xff]);
      this.needsMark = false;
    }
    let i = 0;
    while (i < s.length) {
      const c = s.charCodeAt(i);
      if (c < 0xd800 || c > 0xdfff) {
        this.put([c >> 8, c & 0xff]);
        i++;
      } else if (c <= 0xdbff && i + 1 === s.length) {
        if (!endOfInput) return i;
        this.put(REPLACEMENT);
        i++;
      } else if (c <= 0xdbff) {
        const d = s.charCodeAt(i + 1);
        if (d >= 0xdc00 && d <= 0xdfff) {
          this.put([c >> 8, c & 0xff, d >> 8, d & 0xff]);
          i += 2;
        } else {
          this.put(REPLACEMENT);
          i++;
        }
      } else {
        this.put(REPLACEMENT);
        i++;
      }
    }
    return i;
  }

  /**
   * StreamEncoder.flushLeftoverChar: the held character and the next one of s (from index at) encoded
   * together; a high surrogate left at their end is held again and the step repeats with the next
   * character. Returns the index in s after the characters it took.
   */
  private flushLeftover(s: string | null, at: number, endOfInput: boolean): number {
    if (this.leftover === null && !endOfInput) return at;
    let l = this.leftover ?? "";
    let next = at;
    if (s !== null && next < s.length) {
      l += s[next];
      next++;
    }
    const used = this.encode(l, endOfInput);
    if (used < l.length) {
      this.leftover = l[used];
      if (s !== null && next < s.length) return this.flushLeftover(s, next, endOfInput);
      return next;
    }
    this.leftover = null;
    return next;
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
