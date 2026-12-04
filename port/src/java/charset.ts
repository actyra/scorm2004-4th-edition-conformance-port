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

const CHARSETS: { names: string[]; encode: Encoder }[] = [
  // UTF-16: a big-endian byte-order mark, then big-endian units.
  { names: ["utf-16", "utf_16", "utf16", "unicode"], encode: (s) => [0xfe, 0xff, ...utf16be(s)] },
  { names: ["utf-16be", "utf_16be", "iso-10646-ucs-2", "x-utf-16be", "unicodebigunmarked"], encode: utf16be },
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
