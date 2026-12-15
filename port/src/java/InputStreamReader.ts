/**
 * java.io.InputStreamReader(InputStream, String), as Java 8 runs it: a sun.nio.cs.StreamDecoder over the
 * charset's decoder, both set to replace malformed and unmappable input with U+FFFD. XMLEntityManager's
 * createReader makes one for every encoding it has no reader of its own for, with a Java charset name that
 * Xerces's EncodingMap gives: no other name reaches it, because nothing in ADL's classes or the parser
 * configurations sets allow-java-encodings. What Java 8 does with each of those names is recorded in
 * oracle/jdk-charsets.json and carried in Charsets.ts (scripts/gen-charsets.ts):
 * - 65 decode each byte to one char with no state (the ISO-8859, Windows, IBM and EBCDIC code pages, KOI8-R,
 *   TIS-620, JIS X 0201, ASCII): a table of 256 chars, U+FFFD where Java replaces the byte;
 * - "Unicode", "UnicodeBig" (both Java's UTF-16) and "UnicodeLittle" (x-UTF-16LE-BOM) run Java 8's
 *   UnicodeDecoder, translated below;
 * - "CP924" is refused by Java 8 itself, with UnsupportedEncodingException;
 * - the other 12 (UTF8, which UTF8Reader takes first, and the multi-byte Chinese, Japanese and Korean
 *   charsets) are refused by the port with a plain Error, which no Java catch takes: none is translated.
 * A name is matched exactly, not by Java's case-insensitive alias lookup: the names come from EncodingMap.
 *
 * The decoder reads its stream as StreamDecoder does (sun/nio/cs/StreamDecoder, decompiled from Java 8's
 * rt.jar): bytes collect in an 8192-byte buffer, which a read fills from the stream only when the decoder
 * has used every whole character in it, and a read that has decoded something reads again only while the
 * stream's available() says more is there. A read of one char decodes two and keeps the second for the next
 * read. CharsetDecoder's check of the order of its calls is not carried: StreamDecoder resets the decoder
 * after every decode at the end of the input, so the check never fails here.
 */
import { registerClass } from "./classes.ts";
import { CHARSETS } from "./Charsets.ts";
import { defaultCharset } from "./defaultCharset.ts";
import { JavaFileInputStream, JavaReader, javaInputStreamAvailable, type JavaFile, type JavaInputStream } from "./io.ts";
import { isJava, throwJava } from "./runtime.ts";

/** An InputStream that a caller asks available() of: StreamDecoder does, before it reads again. */
export interface JavaAvailableInputStream extends JavaInputStream {
  /** How many bytes can be read without blocking; java.io.InputStream's own gives 0. */
  available(): number;
}

/** StreamDecoder's DEFAULT_BYTE_BUFFER_SIZE. */
const BYTE_BUFFER_SIZE = 8192;
/** CharsetDecoder's replacement: U+FFFD. */
const REPLACEMENT = 0xfffd;

/** A java.nio.ByteBuffer over StreamDecoder's array: what is between position and limit is still to decode. */
class ByteBuf {
  readonly array = new Int8Array(BYTE_BUFFER_SIZE);
  position = 0;
  /** ByteBuffer.allocate, then flip(): nothing to decode yet. */
  limit = 0;
  remaining(): number {
    return this.limit - this.position;
  }
  hasRemaining(): boolean {
    return this.position < this.limit;
  }
  /** The next byte, 0..255. */
  get(): number {
    return this.array[this.position++] & 0xff;
  }
  /** ByteBuffer.compact(): what is left moves to the front, and the rest of the array can be filled. */
  compact(): void {
    this.array.copyWithin(0, this.position, this.limit);
    this.position = this.limit - this.position;
    this.limit = this.array.length;
  }
  /** ByteBuffer.flip(): what was filled is now what is left to decode. */
  flip(): void {
    this.limit = this.position;
    this.position = 0;
  }
}

/** A CharBuffer wrapping cbuf from off to end, sliced so its own position starts at 0. */
class CharBuf {
  private readonly cbuf: Uint16Array;
  private readonly off: number;
  private readonly lim: number;
  position = 0;
  constructor(cbuf: Uint16Array, off: number, end: number) {
    this.cbuf = cbuf;
    this.off = off;
    this.lim = end - off;
  }
  remaining(): number {
    return this.lim - this.position;
  }
  hasRemaining(): boolean {
    return this.position < this.lim;
  }
  put(c: number): void {
    this.cbuf[this.off + this.position++] = c;
  }
}

/** A CoderResult: underflow and overflow, or input of a length that is malformed. */
type CoderResult = "underflow" | "overflow" | number;

interface Decoder {
  /** CharsetDecoder.decodeLoop: decodes from src into dst until one of them runs out or input is malformed. */
  decodeLoop(src: ByteBuf, dst: CharBuf): CoderResult;
  /** CharsetDecoder.reset()'s implReset. */
  reset(): void;
}

/**
 * The decoder of a charset that maps each byte to one char with no state (SingleByte, ISO_8859_1 and
 * US_ASCII). Java's decoders return a byte they cannot map as unmappable or malformed, and the decode loop
 * then writes U+FFFD in its place if there is room, or stops with overflow if not: the table holds U+FFFD for
 * those bytes, which gives the same chars and the same stop.
 */
class SingleByteDecoder implements Decoder {
  private readonly table: Uint16Array;
  constructor(hex: string) {
    this.table = new Uint16Array(256);
    for (let b = 0; b < 256; b++) this.table[b] = parseInt(hex.substring(4 * b, 4 * b + 4), 16);
  }
  decodeLoop(src: ByteBuf, dst: CharBuf): CoderResult {
    const result: CoderResult = dst.remaining() < src.remaining() ? "overflow" : "underflow";
    for (let n = Math.min(src.remaining(), dst.remaining()); n > 0; n--) dst.put(this.table[src.get()]);
    return result;
  }
  reset(): void {}
}

/**
 * sun.nio.cs.UTF_8.Decoder's decodeArrayLoop, as Java 8 has it (#128: ObjectFactory reads a services entry
 * through InputStreamReader(in, "UTF-8")). A sequence cut off by the end of the bytes read so far is left for
 * the next read (underflow), unless what is there is already malformed; the lengths of malformed input are
 * the decoder's own (malformedN). chario.ts javaUtf8Decode is the same decoder over a whole input.
 */
class Utf8Decoder implements Decoder {
  decodeLoop(src: ByteBuf, dst: CharBuf): CoderResult {
    const sa = src.array;
    let sp = src.position;
    const sl = src.limit;
    const notCont = (b: number): boolean => (b & 0xc0) !== 0x80;
    // xflow: underflow when the input ran out (or nb bytes are not all there), overflow when the output did.
    const xflow = (nb: number): CoderResult => {
      src.position = sp;
      return nb === 0 || sl - sp < nb ? "underflow" : "overflow";
    };
    const malformedFor = (n: number): CoderResult => {
      src.position = sp;
      return n;
    };
    // malformedN: the length of the malformed sequence of nb bytes at sp.
    const malformedN = (nb: number): CoderResult => {
      src.position = sp;
      if (nb === 3) {
        const b1 = sa[sp];
        const b2 = sa[sp + 1];
        return (b1 === -32 && (b2 & 0xe0) === 0x80) || notCont(b2) ? 1 : 2;
      }
      if (nb === 4) {
        const b1 = sa[sp] & 0xff;
        const b2 = sa[sp + 1] & 0xff;
        if (b1 > 0xf4 || (b1 === 0xf0 && (b2 < 0x90 || b2 > 0xbf)) || (b1 === 0xf4 && (b2 & 0xf0) !== 0x80) || notCont(b2)) return 1;
        return notCont(sa[sp + 2]) ? 2 : 3;
      }
      return 1;
    };
    while (sp < sl) {
      const b1 = sa[sp];
      if (b1 >= 0) {
        if (!dst.hasRemaining()) return xflow(1);
        dst.put(b1);
        sp++;
      } else if (b1 >> 5 === -2 && (b1 & 0x1e) !== 0) {
        if (sl - sp < 2 || !dst.hasRemaining()) return xflow(2);
        const b2 = sa[sp + 1];
        if (notCont(b2)) return malformedFor(1);
        dst.put(((b1 & 0x1f) << 6) | (b2 & 0x3f));
        sp += 2;
      } else if (b1 >> 4 === -2) {
        const left = sl - sp;
        if (left < 3 || !dst.hasRemaining()) {
          if (left > 1 && ((b1 === -32 && (sa[sp + 1] & 0xe0) === 0x80) || notCont(sa[sp + 1]))) return malformedFor(1);
          return xflow(3);
        }
        const b2 = sa[sp + 1];
        const b3 = sa[sp + 2];
        if ((b1 === -32 && (b2 & 0xe0) === 0x80) || notCont(b2) || notCont(b3)) return malformedN(3);
        const c = ((b1 & 0x0f) << 12) | ((b2 & 0x3f) << 6) | (b3 & 0x3f);
        if (c >= 0xd800 && c <= 0xdfff) return malformedFor(3);
        dst.put(c);
        sp += 3;
      } else if (b1 >> 3 === -2) {
        const left = sl - sp;
        if (left < 4 || dst.remaining() < 2) {
          const u1 = b1 & 0xff;
          if (u1 > 0xf4 || (left > 1 && ((u1 === 0xf0 && ((sa[sp + 1] & 0xff) < 0x90 || (sa[sp + 1] & 0xff) > 0xbf)) || (u1 === 0xf4 && (sa[sp + 1] & 0xf0) !== 0x80) || notCont(sa[sp + 1])))) return malformedFor(1);
          if (left > 2 && notCont(sa[sp + 2])) return malformedFor(2);
          return xflow(4);
        }
        const b2 = sa[sp + 1];
        const b3 = sa[sp + 2];
        const b4 = sa[sp + 3];
        const uc = ((b1 & 0x07) << 18) | ((b2 & 0x3f) << 12) | ((b3 & 0x3f) << 6) | (b4 & 0x3f);
        if (notCont(b2) || notCont(b3) || notCont(b4) || uc < 0x10000 || uc > 0x10ffff) return malformedN(4);
        dst.put(0xd800 + ((uc - 0x10000) >> 10));
        dst.put(0xdc00 + ((uc - 0x10000) & 0x3ff));
        sp += 4;
      } else {
        return malformedN(1);
      }
    }
    return xflow(0);
  }
  reset(): void {}
}

const NONE = 0;
const BIG = 1;
const LITTLE = 2;

/**
 * sun.nio.cs.UnicodeDecoder, as Java 8's UTF_16 (no mark: big-endian) and UTF_16LE_BOM (no mark:
 * little-endian) make it: a byte order mark at the start of the input, FE FF or FF FE, decides the order and
 * is not decoded; any later one is a character. U+FFFE, a lone surrogate and a high surrogate not followed by
 * a low one are malformed. The bytes the loop looked at past the last character it wrote are given back.
 * UTF_16BE and UTF_16LE make it with the order given, so no mark is looked for and U+FEFF is a character.
 */
class UnicodeDecoder implements Decoder {
  private currentByteOrder: number;
  private readonly defaultByteOrder: number;
  /** The order Java's constructor is given: NONE when a mark decides, else the one order the charset has. */
  private readonly expectedByteOrder: number;
  constructor(defaultByteOrder: number, expectedByteOrder: number = NONE) {
    this.defaultByteOrder = defaultByteOrder;
    this.expectedByteOrder = this.currentByteOrder = expectedByteOrder;
  }
  private decode(b1: number, b2: number): number {
    return this.currentByteOrder === BIG ? ((b1 << 8) | b2) : ((b2 << 8) | b1);
  }
  decodeLoop(src: ByteBuf, dst: CharBuf): CoderResult {
    let mark = src.position;
    try {
      while (src.remaining() > 1) {
        const b1 = src.get();
        const b2 = src.get();
        if (this.currentByteOrder === NONE) {
          const c = (b1 << 8) | b2;
          if (c === 0xfeff) {
            this.currentByteOrder = BIG;
            mark += 2;
            continue;
          }
          if (c === 0xfffe) {
            this.currentByteOrder = LITTLE;
            mark += 2;
            continue;
          }
          this.currentByteOrder = this.defaultByteOrder;
        }
        const c = this.decode(b1, b2);
        if (c === 0xfffe) return 2;
        if (c >= 0xd800 && c <= 0xdfff) {
          if (c <= 0xdbff) {
            if (src.remaining() < 2) return "underflow";
            const c2 = this.decode(src.get(), src.get());
            if (c2 < 0xdc00 || c2 > 0xdfff) return 4;
            if (dst.remaining() < 2) return "overflow";
            mark += 4;
            dst.put(c);
            dst.put(c2);
            continue;
          }
          return 2;
        }
        if (!dst.hasRemaining()) return "overflow";
        mark += 2;
        dst.put(c);
      }
      return "underflow";
    } finally {
      src.position = mark;
    }
  }
  reset(): void {
    this.currentByteOrder = this.expectedByteOrder;
  }
}

/**
 * CharsetDecoder.decode(in, out, endOfInput) with REPLACE for malformed input: U+FFFD for each malformed
 * piece, and at the end of the input any bytes left (part of a character) are one malformed piece.
 */
function decode(decoder: Decoder, src: ByteBuf, dst: CharBuf, endOfInput: boolean): "underflow" | "overflow" {
  for (;;) {
    let result = decoder.decodeLoop(src, dst);
    if (result === "overflow") return result;
    if (result === "underflow") {
      if (!endOfInput || !src.hasRemaining()) return result;
      result = src.remaining();
    }
    if (dst.remaining() < 1) return "overflow";
    dst.put(REPLACEMENT);
    src.position += result;
  }
}

export class JavaInputStreamReader extends JavaReader {
  static override readonly $javaName: string = "java.io.InputStreamReader";
  static readonly $jdkFactories: Readonly<Record<string, string>> = { "(Ljava/io/InputStream;Ljava/lang/String;)V": "new$OS" };
  static readonly $jdkMethods: Readonly<Record<string, string>> = { "read([CII)I": "read$CII", "close()V": "close" };

  private readonly in: JavaInputStream;
  private readonly decoder: Decoder;
  private readonly bb = new ByteBuf();
  private isOpen = true;
  private haveLeftoverChar = false;
  private leftoverChar = 0;

  protected constructor(input: JavaInputStream, decoder: Decoder) {
    super();
    this.in = input;
    this.decoder = decoder;
  }

  /** new InputStreamReader(InputStream, String). */
  static new$OS(input: JavaInputStream | null, charsetName: string | null): JavaInputStreamReader {
    if (input === null) throwJava("NullPointerException"); // Reader(Object lock)
    if (charsetName === null) throwJava("NullPointerException", "charsetName");
    // ObjectFactory's services entry (#128): Java 8's UTF-8 decoder (Utf8Decoder above).
    if (charsetName === "UTF-8") return new JavaInputStreamReader(input, new Utf8Decoder());
    // ADL's readers of a manifest with a byte order mark, which they have taken off.
    if (charsetName === "UTF-16BE") return new JavaInputStreamReader(input, new UnicodeDecoder(BIG, BIG));
    if (charsetName === "UTF-16LE") return new JavaInputStreamReader(input, new UnicodeDecoder(LITTLE, LITTLE));
    const spec = CHARSETS.get(charsetName);
    if (spec === undefined || spec.kind === "other") throw new Error(`InputStreamReader charset ${charsetName} is not supported by the port`);
    if (spec.kind === "refused") throwJava(spec.exception, spec.message);
    return new JavaInputStreamReader(input, spec.kind === "single" ? new SingleByteDecoder(spec.table) : new UnicodeDecoder(spec.little ? LITTLE : BIG));
  }

  /** new InputStreamReader(InputStream): the default charset (defaultCharset.ts). */
  static new$O(input: JavaInputStream | null): JavaInputStreamReader {
    return JavaInputStreamReader.new$OS(input, defaultCharset());
  }

  /**
   * new FileReader(File): Java's is this reader in the default charset over a new FileInputStream of the file, with
   * that stream's exceptions. (chario.ts's JavaFileReader is the SCO test's, read whole as a text.)
   */
  static newFileReader$File(file: JavaFile | null): JavaInputStreamReader {
    const r = JavaInputStreamReader.new$O(JavaFileInputStream.new$File(file));
    return new StreamFileReader(r.in, r.decoder);
  }

  /**
   * StreamDecoder.read0: one char; a read of two keeps the second for the next read. Its first lines, which give
   * a char already kept, are left out: only read(), which no translated code calls, reaches them, because
   * read(char[], int, int) has used a kept char before it calls read0.
   */
  private read0(): number {
    const cbuf = new Uint16Array(2);
    const n = this.read$CII(cbuf, 0, 2);
    if (n === -1) return -1;
    if (n === 2) {
      this.leftoverChar = cbuf[1];
      this.haveLeftoverChar = true;
    }
    return cbuf[0];
  }

  /** Reader.read(char[], int, int): StreamDecoder.read. */
  override read$CII(cbuf: Uint16Array | null, off: number, len: number): number {
    if (!this.isOpen) throwJava("IOException", "Stream closed");
    if (cbuf === null) throwJava("NullPointerException");
    // Java's last test, off + len < 0, catches an int sum that wraps; here the sum does not wrap, and the test
    // before it catches the same calls.
    if (off < 0 || off > cbuf.length || len < 0 || off + len > cbuf.length) throwJava("IndexOutOfBoundsException");
    if (len === 0) return 0;
    let n = 0;
    if (this.haveLeftoverChar) {
      cbuf[off++] = this.leftoverChar;
      this.haveLeftoverChar = false;
      n = 1;
      if (--len === 0 || !this.implReady()) return n;
    }
    if (len === 1) {
      const c = this.read0();
      if (c === -1) return n === 0 ? -1 : n;
      cbuf[off] = c;
      return n + 1;
    }
    return n + this.implRead(cbuf, off, off + len);
  }

  /** Reader.close(): StreamDecoder closes the stream once. */
  override close(): void {
    if (!this.isOpen) return;
    this.in.close();
    this.isOpen = false;
  }

  /** StreamDecoder.readBytes: fills the buffer's free space from the stream; the bytes now held, or -1. */
  private readBytes(): number {
    this.bb.compact();
    try {
      const n = this.in.read$BII(this.bb.array, this.bb.position, this.bb.limit - this.bb.position);
      if (n < 0) return n;
      if (n === 0) throwJava("IOException", "Underlying input stream returned zero bytes");
      this.bb.position += n;
    } finally {
      this.bb.flip();
    }
    return this.bb.remaining();
  }

  private implRead(cbuf: Uint16Array, off: number, end: number): number {
    const cb = new CharBuf(cbuf, off, end);
    let eof = false;
    for (;;) {
      if (decode(this.decoder, this.bb, cb, eof) === "overflow") break;
      if (eof || !cb.hasRemaining() || (cb.position > 0 && !this.inReady())) break;
      if (this.readBytes() >= 0) continue;
      eof = true;
      if (cb.position === 0 && !this.bb.hasRemaining()) break;
      this.decoder.reset();
    }
    if (eof) this.decoder.reset();
    return cb.position === 0 ? -1 : cb.position;
  }

  /** StreamDecoder.inReady: the stream says more is there; an IOException from it means no. */
  private inReady(): boolean {
    try {
      return javaInputStreamAvailable(this.in) > 0;
    } catch (e) {
      if (isJava(e, "IOException")) return false;
      throw e;
    }
  }

  private implReady(): boolean {
    return this.bb.hasRemaining() || this.inReady();
  }
}

registerClass(JavaInputStreamReader);

/** java.io.FileReader as newFileReader$File makes it: its parent in all but the name. (The class registered by that name is chario.ts's.) */
class StreamFileReader extends JavaInputStreamReader {
  static override readonly $javaName: string = "java.io.FileReader";
}
