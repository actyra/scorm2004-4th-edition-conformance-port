/**
 * String.getBytes(String charsetName) for the charsets ADL code names, with the JDK 8 behavior the
 * oracle records (oracle/jdk-cases.ts "getBytes"): the name is matched case-insensitively against the
 * charset's canonical name and aliases (sun.nio.cs.StandardCharsets); an unknown name is
 * UnsupportedEncodingException(name); a malformed lone surrogate is replaced by the encoder's
 * replacement, U+FFFD's bytes.
 *
 * Charsets are added as translated classes need them. A name Java knows but this port has not carried
 * fails loudly (a port error, not a Java exception), so it cannot pass for Java behavior.
 */
import { throwJava } from "./runtime.ts";

type Encoder = (s: string) => number[];

/** UTF-16 units, big-endian, with each unpaired surrogate replaced by U+FFFD. */
function utf16be(s: string): number[] {
  const out: number[] = [];
  for (let i = 0; i < s.length; i++) {
    let u = s.charCodeAt(i);
    if (u >= 0xd800 && u <= 0xdbff) {
      const v = i + 1 < s.length ? s.charCodeAt(i + 1) : 0;
      if (v >= 0xdc00 && v <= 0xdfff) {
        out.push(u >> 8, u & 0xff, v >> 8, v & 0xff);
        i++;
        continue;
      }
      u = 0xfffd;
    } else if (u >= 0xdc00 && u <= 0xdfff) {
      u = 0xfffd;
    }
    out.push(u >> 8, u & 0xff);
  }
  return out;
}

type Decoder = (bytes: readonly number[]) => string;

/**
 * sun.nio.cs.UnicodeDecoder's decodeLoop with CharsetDecoder.decode(in, out, true) and the REPLACE action
 * that StringCoding sets, so each malformed input becomes one U+FFFD:
 *  - UTF-16 starts with no byte order: a first unit FE FF (big) or FF FE (little) sets it and is dropped;
 *    any other first unit sets big-endian and is kept. UTF-16BE starts big-endian and keeps FE FF.
 *  - a unit FFFE (a reversed mark) after that is malformed, 2 bytes;
 *  - a high surrogate followed by a unit that is not a low surrogate is malformed, 4 bytes: the second
 *    unit is lost with it;
 *  - a lone low surrogate is malformed, 2 bytes;
 *  - 1 to 3 bytes left at the end (an odd byte, or a high surrogate with no full unit after it) are one
 *    malformed input.
 */
function utf16Decode(bytes: readonly number[], marked: boolean): string {
  let order = marked ? "none" : "big";
  let out = "";
  let i = 0;
  const n = bytes.length;
  const unit = (k: number): number => (order === "big" ? ((bytes[k] & 0xff) << 8) | (bytes[k + 1] & 0xff) : ((bytes[k + 1] & 0xff) << 8) | (bytes[k] & 0xff));
  while (n - i >= 2) {
    if (order === "none") {
      const m = ((bytes[i] & 0xff) << 8) | (bytes[i + 1] & 0xff);
      order = m === 0xfffe ? "little" : "big";
      if (m === 0xfeff || m === 0xfffe) {
        i += 2;
        continue;
      }
    }
    const c = unit(i);
    if (c === 0xfffe || (c >= 0xdc00 && c <= 0xdfff)) {
      out += "\ufffd";
      i += 2;
    } else if (c >= 0xd800 && c <= 0xdbff) {
      if (n - i < 4) break;
      const c2 = unit(i + 2);
      out += c2 >= 0xdc00 && c2 <= 0xdfff ? String.fromCharCode(c, c2) : "\ufffd";
      i += 4;
    } else {
      out += String.fromCharCode(c);
      i += 2;
    }
  }
  if (i < n) out += "\ufffd";
  return out;
}

const CHARSETS: { names: string[]; decode: Decoder; encode: Encoder }[] = [
  // UTF-16: a big-endian byte-order mark, then big-endian units.
  { names: ["utf-16", "utf_16", "utf16", "unicode"], decode: (b) => utf16Decode(b, true), encode: (s) => [0xfe, 0xff, ...utf16be(s)] },
  { names: ["utf-16be", "utf_16be", "iso-10646-ucs-2", "x-utf-16be", "unicodebigunmarked"], decode: (b) => utf16Decode(b, false), encode: utf16be },
];

/** Names the JDK resolves that this port has not carried (would otherwise read as "unknown"). */
const KNOWN_UNCARRIED = ["utf-8", "utf8", "iso-8859-1", "iso8859_1", "latin1", "us-ascii", "ascii", "cp1252", "windows-1252", "utf-16le"];

/** s.getBytes(charsetName) as Java's signed bytes. */
export function javaGetBytes(s: string | null, charsetName: string | null): number[] {
  if (s === null || charsetName === null) throwJava("NullPointerException");
  const key = charsetName.toLowerCase();
  const cs = CHARSETS.find((c) => c.names.includes(key));
  if (cs === undefined) {
    if (KNOWN_UNCARRIED.includes(key)) throw new Error(`port: getBytes("${charsetName}") is not carried yet`);
    throwJava("UnsupportedEncodingException", charsetName);
  }
  // StringCoding.encode returns an empty array for an empty string before any encoder runs: no BOM.
  if (s.length === 0) return [];
  return cs.encode(s).map((b) => (b > 127 ? b - 256 : b));
}

/**
 * new String(bytes, charsetName). Java 8 reads bytes.length first (a null array is a bare
 * NullPointerException), then refuses a null name with NullPointerException("charsetName"), then looks the
 * name up as getBytes does (an unknown name, "" included, is UnsupportedEncodingException(name), even for
 * an empty array).
 */
export function javaNewString(bytes: readonly number[] | null, charsetName: string | null): string {
  if (bytes === null) throwJava("NullPointerException");
  if (charsetName === null) throwJava("NullPointerException", "charsetName");
  const name = charsetName.toLowerCase();
  const cs = CHARSETS.find((c) => c.names.includes(name));
  if (cs === undefined) {
    if (KNOWN_UNCARRIED.includes(name)) throw new Error(`port: new String(byte[], "${charsetName}") is not carried yet`);
    throwJava("UnsupportedEncodingException", charsetName);
  }
  return cs.decode(bytes);
}
