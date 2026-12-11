/**
 * java.lang.Character / String casing and character classes, from Java 8's own data (chardata.ts,
 * generated from the JDK oracle) and the JDK 8u algorithms, with the default locale en_US (the oracle
 * pins it; Turkic and Lithuanian casing rules never apply).
 *
 * Sources followed (OpenJDK jdk8u, jdk/src/share/classes): java/lang/String.java toLowerCase(Locale),
 * toUpperCase(Locale), equalsIgnoreCase, regionMatches; java/lang/ConditionalSpecialCasing.java
 * isFinalCased, isCased; sun/text/resources/BreakIteratorRules.java "WordBreakRules" (final sigma asks a
 * word BreakIterator where words begin).
 */
import { CHAR_LOWER, CHAR_UPPER, OTHER_LOWER, OTHER_UPPER, STR_LOWER, STR_UPPER, TYPE_RUNS } from "./chardata.ts";
import { throwJava } from "./runtime.ts";

/** Character.getType constants used here. */
export const UPPERCASE_LETTER = 1;
export const LOWERCASE_LETTER = 2;
export const TITLECASE_LETTER = 3;
const MODIFIER_LETTER = 4;
const OTHER_LETTER = 5;
const NON_SPACING_MARK = 6;
const ENCLOSING_MARK = 7;
const COMBINING_SPACING_MARK = 8;
const DECIMAL_DIGIT_NUMBER = 9;
const LETTER_NUMBER = 10;
const OTHER_NUMBER = 11;
const SPACE_SEPARATOR = 12;
const FORMAT = 16;
const DASH_PUNCTUATION = 20;
const CONNECTOR_PUNCTUATION = 23;
const CURRENCY_SYMBOL = 26;

const TYPE_STARTS: number[] = [];
const TYPE_VALUES: number[] = [];
for (let i = 0; i < TYPE_RUNS.length; i += 2) {
  TYPE_STARTS.push(TYPE_RUNS[i]);
  TYPE_VALUES.push(TYPE_RUNS[i + 1]);
}

/** Character.getType(int) (Java 8, Unicode 6.2). */
export function javaGetType(cp: number): number {
  let lo = 0;
  let hi = TYPE_STARTS.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (TYPE_STARTS[mid] <= cp) lo = mid;
    else hi = mid - 1;
  }
  return TYPE_VALUES[lo];
}

/** Character.isSpaceChar(char): SPACE_SEPARATOR, LINE_SEPARATOR or PARAGRAPH_SEPARATOR (Java 8 data, so U+180E is one). */
export function javaIsSpaceChar(c: number): boolean {
  const t = javaGetType(c);
  return t === 12 || t === 13 || t === 14;
}

/** Character.isISOControl(char): U+0000..U+001F and U+007F..U+009F (the JDK's own expression). */
export function javaIsISOControl(c: number): boolean {
  return c <= 0x9f && (c >= 0x7f || c >>> 5 === 0);
}

function pairs(flat: readonly number[]): Map<number, number> {
  const m = new Map<number, number>();
  for (let i = 0; i < flat.length; i += 2) m.set(flat[i], flat[i + 1]);
  return m;
}
const charUpper = pairs(CHAR_UPPER);
const charLower = pairs(CHAR_LOWER);
const strUpper = new Map<number, string>(STR_UPPER);
const strLower = new Map<number, string>(STR_LOWER);

/** Character.toUpperCase(char), as a UTF-16 unit. */
export function javaCharToUpperCase(c: number): number {
  return charUpper.get(c) ?? c;
}

/** Character.toLowerCase(char), as a UTF-16 unit. */
export function javaCharToLowerCase(c: number): number {
  return charLower.get(c) ?? c;
}

const otherUpper = new Set(OTHER_UPPER);
const otherLower = new Set(OTHER_LOWER);

/** Character.isUpperCase(char): UPPERCASE_LETTER or Other_Uppercase (Java 8 data; jdk-oracle:caseTable isCase). */
export function javaIsUpperCase(c: number): boolean {
  return javaGetType(c) === UPPERCASE_LETTER || otherUpper.has(c);
}

/** Character.isLowerCase(char): LOWERCASE_LETTER or Other_Lowercase (Java 8 data; jdk-oracle:caseTable isCase). */
export function javaIsLowerCase(c: number): boolean {
  return javaGetType(c) === LOWERCASE_LETTER || otherLower.has(c);
}

/** String.codePointAt(i): a surrogate pair's code point, otherwise the unit itself. */
function codePointAt(s: string, i: number): number {
  return s.codePointAt(i)!;
}

/** String.codePointBefore(i). */
function codePointBefore(s: string, i: number): number {
  const lo = s.charCodeAt(i - 1);
  if (lo >= 0xdc00 && lo <= 0xdfff && i - 2 >= 0) {
    const hi = s.charCodeAt(i - 2);
    if (hi >= 0xd800 && hi <= 0xdbff) return (hi - 0xd800) * 0x400 + (lo - 0xdc00) + 0x10000;
  }
  return lo;
}

/** ConditionalSpecialCasing.isCased (JDK 8u, verbatim ranges). */
function isCased(ch: number): boolean {
  const type = javaGetType(ch);
  if (type === LOWERCASE_LETTER || type === UPPERCASE_LETTER || type === TITLECASE_LETTER) return true;
  return (
    (ch >= 0x02b0 && ch <= 0x02b8) ||
    (ch >= 0x02c0 && ch <= 0x02c1) ||
    (ch >= 0x02e0 && ch <= 0x02e4) ||
    ch === 0x0345 ||
    ch === 0x037a ||
    (ch >= 0x1d2c && ch <= 0x1d61) ||
    (ch >= 0x2160 && ch <= 0x217f) ||
    (ch >= 0x24b6 && ch <= 0x24e9)
  );
}

/**
 * Word-break classes of BreakIteratorRules "WordBreakRules", one letter per class. A character that
 * belongs to several of the rule sets gets the letter of that combination:
 *   L letter-base ([:L:][:Mc:] minus the CJK sets)   D digit-base ([:N:])   E enclosing ([:Mn:][:Me:])
 *   p "."  (mid-word, mid-num, pre-num)   q ' and "  (mid-word, mid-num)   w other mid-word ([:Pd:][:Pc:] U+2027)
 *   n , and U+066B (mid-num)   r other pre-num ([:Sc:] minus U+00A2, #)   s post-num   a danda
 *   z ws-base ([:Zs:] tab)   c CR   l line separators   K kanji   T katakana   H hiragana   C CJK diacritics
 *   o anything else.  Format characters ([:Cf:], <ignore>) get no letter: they never start a word.
 */
function breakClass(cp: number): string | null {
  const t = javaGetType(cp);
  // U+00AD is [:Cf:] (<ignore>) but also listed in <mid-word>; the listing wins. Evidence: Java 8 lowercases
  // "AΣ­ͅ" to "aς­ͅ" (oracle/jdk-cases.ts sigma grid), which needs the word to end before
  // U+00AD: as mid-word it must be followed by a letter, and U+0345 is a mark; ignored, it would not end it.
  if (cp === 0xad) return "w";
  if (t === FORMAT) return null;
  if (cp === 0x3005 || (cp >= 0x4e00 && cp <= 0x9fa5) || (cp >= 0xf900 && cp <= 0xfa2d)) return "K";
  if ((cp >= 0x30a1 && cp <= 0x30fa) || cp === 0x30fd || cp === 0x30fe) return "T";
  if ((cp >= 0x3041 && cp <= 0x3094) || cp === 0x309d || cp === 0x309e) return "H";
  if ((cp >= 0x3099 && cp <= 0x309c) || cp === 0x30fb || cp === 0x30fc) return "C";
  if (cp === 0x0964 || cp === 0x0965) return "a";
  if (cp === 0x2e) return "p";
  if (cp === 0x27 || cp === 0x22) return "q";
  if (cp === 0x2c || cp === 0x066b) return "n";
  if (cp === 0x25 || cp === 0x26 || cp === 0xa2 || cp === 0x066a || cp === 0x2030 || cp === 0x2031) return "s";
  if (cp === 0x0d) return "c";
  if (cp === 0x0a || cp === 0x0c || cp === 0x2028 || cp === 0x2029) return "l";
  if (t === SPACE_SEPARATOR || cp === 0x09) return "z";
  if (t === NON_SPACING_MARK || t === ENCLOSING_MARK) return "E";
  if (t >= UPPERCASE_LETTER && t <= OTHER_LETTER) return "L";
  if (t === COMBINING_SPACING_MARK) return "L";
  if (t === DECIMAL_DIGIT_NUMBER || t === LETTER_NUMBER || t === OTHER_NUMBER) return "D";
  if (t === DASH_PUNCTUATION || t === CONNECTOR_PUNCTUATION || cp === 0x2027) return "w";
  if (t === CURRENCY_SYMBOL || cp === 0x23) return "r";
  return "o";
}

// The rules over the class letters. Each is tried at a word start; the longest match is the word.
const LET = "(?:LE*)";
const DGT = "(?:DE*)";
const WORD = `(?:${LET}+(?:[pqw]${LET}+)*a?)`;
const NUMBER = `(?:${DGT}+(?:[pqn]${DGT}+)*)`;
const RULES = [
  new RegExp(`${WORD}?(?:${NUMBER}${WORD})*(?:${NUMBER}s?)?`, "y"),
  new RegExp(`[pr](?:${NUMBER}${WORD})*(?:${NUMBER}s?)?`, "y"),
  new RegExp(`(?:zE*)*c?l?`, "y"),
  /[TC]*/y,
  /[HC]*/y,
  /K*/y,
];

/** The offsets where words begin (BreakIterator.getWordInstance().isBoundary), text start and end included. */
function wordBoundaries(s: string): Set<number> {
  const codes: string[] = [];
  const at: number[] = [];
  for (let i = 0; i < s.length; ) {
    const cp = codePointAt(s, i);
    const k = breakClass(cp);
    if (k !== null) {
      codes.push(k);
      at.push(i);
    }
    i += cp > 0xffff ? 2 : 1;
  }
  const text = codes.join("");
  const out = new Set<number>([0, s.length]);
  let p = 0;
  while (p < text.length) {
    out.add(at[p]);
    let best = 1;
    for (const re of RULES) {
      re.lastIndex = p;
      const m = re.exec(text);
      if (m !== null && m[0].length > best) best = m[0].length;
    }
    p += best;
  }
  return out;
}

/**
 * ConditionalSpecialCasing.isFinalCased (JDK 8u, statement for statement).
 *
 * Known divergence (docs/design/java-profile-sites.md, "Open"): JDK 8u's isBoundary(i) is
 * following(i - 1) == i, and when i - 1 is the low half of a surrogate pair its backward state table
 * restarts mid-pair. Java then reports word boundaries just after some supplementary characters (it
 * lowercases "A𐐀Σ" with σ, yet "𐐀Σ" with ς). The port segments words by code point,
 * so it differs from Java for a capital sigma whose word scan crosses a supplementary character. The
 * cases are listed in oracle/known-divergences.json (written by scripts/list-divergences.ts), and
 * test/jdk-shim.test.ts requires the mismatches to be exactly that list.
 */
function isFinalCased(src: string, index: number, wordBoundary: Set<number>): boolean {
  let ch = 0;
  for (let i = index; i >= 0 && !wordBoundary.has(i); i -= ch > 0xffff ? 2 : 1) {
    ch = codePointBefore(src, i);
    if (isCased(ch)) {
      const len = src.length;
      for (i = index + (codePointAt(src, index) > 0xffff ? 2 : 1); i < len && !wordBoundary.has(i); i += ch > 0xffff ? 2 : 1) {
        ch = codePointAt(src, i);
        if (isCased(ch)) return false;
      }
      return true;
    }
  }
  return false;
}

/** String.toLowerCase() with the default locale en_US. */
export function javaToLowerCase(s: string | null): string {
  if (s === null) throwJava("NullPointerException");
  let out = "";
  let boundaries: Set<number> | null = null;
  for (let i = 0; i < s.length; ) {
    const cp = codePointAt(s, i);
    const n = cp > 0xffff ? 2 : 1;
    if (cp === 0x03a3) {
      boundaries ??= wordBoundaries(s);
      out += isFinalCased(s, i, boundaries) ? "ς" : "σ";
    } else {
      out += strLower.get(cp) ?? s.slice(i, i + n);
    }
    i += n;
  }
  return out;
}

/** String.toUpperCase() with the default locale en_US: context-free, one code point at a time. */
export function javaToUpperCase(s: string | null): string {
  if (s === null) throwJava("NullPointerException");
  let out = "";
  for (let i = 0; i < s.length; ) {
    const cp = codePointAt(s, i);
    const n = cp > 0xffff ? 2 : 1;
    out += strUpper.get(cp) ?? s.slice(i, i + n);
    i += n;
  }
  return out;
}

/**
 * String.toUpperCase(Locale), as Java 8's: a null locale is a NullPointerException, checked first; a string
 * that has nothing to change comes back before the locale's language is read; otherwise the language picks
 * the casing, and every language but tr, az and lt cases the way toUpperCase() does under the default en_US.
 * Those three take Java's ConditionalSpecialCasing, which the port does not carry, so they are refused with
 * a plain Error. Its callers (XMLEntityManager.createReader and EntityScanner.setEncoding) pass
 * Locale.ENGLISH. Evidence: jdk-oracle case "upperLocale".
 */
export function javaToUpperCaseLocale(s: string, locale: { getLanguage(): string } | null): string {
  if (locale === null) throwJava("NullPointerException");
  const up = javaToUpperCase(s);
  if (up === s) return s;
  const lang = locale.getLanguage();
  if (lang === "tr" || lang === "az" || lang === "lt") throw new Error(`String.toUpperCase(Locale) for the language ${lang} is not supported by the port`);
  return up;
}

/**
 * s.equalsIgnoreCase(t): same length, and unit by unit equal, or equal after Character.toUpperCase, or
 * equal after Character.toLowerCase of those upper cases (String.regionMatches(true, ...)).
 */
export function javaEqualsIgnoreCase(s: string | null, t: string | null): boolean {
  if (s === null) throwJava("NullPointerException");
  if (t === null || t.length !== s.length) return false;
  for (let i = 0; i < s.length; i++) {
    const c1 = s.charCodeAt(i);
    const c2 = t.charCodeAt(i);
    if (c1 === c2) continue;
    const u1 = javaCharToUpperCase(c1);
    const u2 = javaCharToUpperCase(c2);
    if (u1 === u2) continue;
    if (javaCharToLowerCase(u1) === javaCharToLowerCase(u2)) continue;
    return false;
  }
  return true;
}

/**
 * String.CASE_INSENSITIVE_ORDER.compare(s1, s2), Java 8's CaseInsensitiveComparator: unit by unit, two
 * units that differ are compared after Character.toUpperCase and then Character.toLowerCase of those upper
 * cases, and the first pair still different decides (their difference); otherwise the lengths do. A null
 * string is a NullPointerException. Evidence: jdk-oracle case "caseInsensitive".
 */
export function javaCaseInsensitiveCompare(s1: string | null, s2: string | null): number {
  if (s1 === null || s2 === null) throwJava("NullPointerException");
  const n1 = s1.length;
  const n2 = s2.length;
  const min = Math.min(n1, n2);
  for (let i = 0; i < min; i++) {
    let c1 = s1.charCodeAt(i);
    let c2 = s2.charCodeAt(i);
    if (c1 !== c2) {
      c1 = javaCharToUpperCase(c1);
      c2 = javaCharToUpperCase(c2);
      if (c1 !== c2) {
        c1 = javaCharToLowerCase(c1);
        c2 = javaCharToLowerCase(c2);
        if (c1 !== c2) return c1 - c2;
      }
    }
  }
  return n1 - n2;
}

/**
 * s.regionMatches(ignoreCase, toffset, other, ooffset, len), as Java 8's String has it: false when either
 * offset is negative or either region runs past its string (the bounds compared as longs, so no int
 * overflow); a negative len compares nothing and is true once the offsets pass; units compared as
 * equalsIgnoreCase compares them when ignoreCase is set. A null other is a NullPointerException.
 */
export function javaRegionMatches(s: string, ignoreCase: boolean, toffset: number, other: string | null, ooffset: number, len: number): boolean {
  if (other === null) throwJava("NullPointerException");
  if (ooffset < 0 || toffset < 0 || toffset > s.length - len || ooffset > other.length - len) return false;
  let to = toffset;
  let po = ooffset;
  while (len-- > 0) {
    const c1 = s.charCodeAt(to++);
    const c2 = other.charCodeAt(po++);
    if (c1 === c2) continue;
    if (ignoreCase) {
      const u1 = javaCharToUpperCase(c1);
      const u2 = javaCharToUpperCase(c2);
      if (u1 === u2) continue;
      if (javaCharToLowerCase(u1) === javaCharToLowerCase(u2)) continue;
    }
    return false;
  }
  return true;
}

/**
 * Boolean.valueOf(String) as Boolean.parseBoolean reads it: true only for "true" in any case
 * ((s != null) && s.equalsIgnoreCase("true")); null and everything else is false. The boxed Boolean is
 * the boolean itself here (ADL only unboxes it).
 */
export function javaBooleanValueOf(s: string | null): boolean {
  return s !== null && javaEqualsIgnoreCase(s, "true");
}
