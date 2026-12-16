/**
 * Cases for the jdk oracle (oracle/jdk-oracle.js): the JDK behaviors the port reproduces in
 * port/src/java/, each run on the real Java 8 and on the shim (test/jdk-shim.test.ts).
 *
 *   node --experimental-strip-types oracle/jdk-cases.ts > oracle/jdk-cases.json
 *
 * Patterns are every regex literal ADL's classes pass to the JDK (oracle/regex-literals.json, written by
 * scripts/regex-literals.ts from the decompiled sources), the values of the non-literal patterns as
 * their call sites are translated (KNOWN_DYNAMIC), and dialect probes, crossed with inputs chosen to hit
 * the dialect edges. Patterns the shim deliberately refuses are listed in UNSUPPORTED with the tests
 * that use them; test/jdk-shim.test.ts asserts that no SCO pattern is among them.
 */
import { readFileSync } from "node:fs";
import { carriedLatin1 } from "../src/resources/carried.ts";
import { parseProperties } from "../src/java/properties.ts";
import { URI_PAIRS, uriInputs } from "./uri-cases.ts";
import b1 from "../src/resources/org/adl/util/messages.properties.ts";
import b2 from "../src/resources/org/adl/logging/loggingMessages.properties.ts";
import b3 from "../src/resources/org/adl/testsuite/rte/lms/properties/Instructions.properties.ts";
import b4 from "../src/resources/org/adl/testsuite/rte/lms/properties/commands.properties.ts";
import b5 from "../src/resources/org/adl/testsuite/rte/lms/properties/userinterface.properties.ts";
import b6 from "../src/resources/org/adl/validator/properties/knownNamespaces.properties.ts";
import b7 from "../src/resources/org/adl/validator/properties/knownSchemas.properties.ts";
import b8 from "../src/resources/org/adl/validator/properties/packageCheckers.properties.ts";

import x1 from "../src/resources/org/apache/xerces/impl/msg/DOMMessages.properties.ts";
import x2 from "../src/resources/org/apache/xerces/impl/msg/XMLMessages.properties.ts";
import x3 from "../src/resources/org/apache/xerces/impl/msg/XMLSchemaMessages.properties.ts";
import x4 from "../src/resources/org/apache/xerces/impl/msg/XMLSerializerMessages.properties.ts";
import x5 from "../src/resources/org/apache/xerces/impl/xpath/regex/message.properties.ts";

const BUNDLES = [b1, b2, b3, b4, b5, b6, b7, b8];
/** The Xerces slice's bundles (ledger/xerces-slice.json resources), carried from xercesImpl.jar. */
const XERCES_BUNDLES = [x1, x2, x3, x4, x5];

interface RegexLiterals {
  literals: { pattern: string; tests: string[] }[];
}
const scanned = JSON.parse(readFileSync(new URL("regex-literals.json", import.meta.url), "utf8")) as RegexLiterals;

/**
 * Patterns the shim refuses (regex.ts throws "not supported by the port"). Each is a gap to close
 * before the test that uses it is ported. None is left.
 */
export const UNSUPPORTED: readonly string[] = [];

/** HashSet<String> pairs: duplicates, order, empty strings, case, sizes that differ, equal size but different members, null. */
const HASH_SETS: [(string | null)[], (string | null)[]][] = [
  [[], []], [["a"], ["a"]], [["a", "b"], ["b", "a"]], [["a", "a"], ["a"]], [["a"], ["A"]], [[""], []], [["", ""], [""]],
  [["a", "b"], ["a"]], [["a", "b"], ["a", "c"]], [[null], [null]], [[null, "a"], ["a"]], [["a", "b", "a"], ["b", "b", "a"]],
];

/** StringTokenizer inputs (DMRequest element names). */
const TOKENIZER_INPUTS: (string | null)[] = [
  null, "", ".", "..", "...", "a", "a.b", ".a", "a.", "a..b", ".a..b.", "cmi.interactions.0.id", "cmi.objectives.{x=1}.id",
  "a.😀.b", "\uD83D.a", "a.\uDE00", "😀", " . ", "a․b", "a．b",
];

const WS_TOKENIZER_INPUTS: (string | null)[] = [
  null, "", " ", "   ", "\t", "\n", "\r", "\f", " \t\n\r\f ", "a", " a ", "a b", "a  b", "a\tb", "a\nb", "a\rb", "a\r\nb",
  "a\fb", "a\u000Bb", "a\u0085b", "a\u00A0b", "a\u2028b", "a\u3000b", "\tid1 id2\n id3\r", "a.b,c", "a\uD83D\uDE00 b",
];

/** Values of non-literal pattern arguments, added as their call sites are translated. */
const KNOWN_DYNAMIC: readonly string[] = [
  // DurationValidator: the pattern is built in a local before Pattern.compile.
  "P(([0-9]+Y)?([0-9]+M)?([0-9]+D)?)?(T([0-9]+H)?([0-9]+M)?([0-9]+(\\.[0-9]{1,2})?S)?)?",
  // ParameterHandler.mPattern, built from three static Strings: a class of three nested classes (Java's
  // union) and two literal '|'.
  "[[0-9a-zA-Z]|[-_.!*'()]|[%[[0-9a-fA-F](2)]]]*",
];

/**
 * One op of case charIo; objects are named by an id. Ops: fw id p (new FileWriter(new File(p))); bw id w (new
 * BufferedWriter(the writer w, or null)); write id text n (write(text repeated n times; null text is
 * write(null))); newLine id; close id (any object); fr id p (new FileReader(new File(p))); br id r (new
 * BufferedReader(the reader r, or null)); ready id; readLine id; bytes p (the file's bytes now, read with
 * Files.readAllBytes); put p segs (each seg [bytes, n], the bytes repeated n times, written in order to p with
 * one FileOutputStream);
 * str p (new File(p).toString()). A string over 64 chars is recorded as { len, head, tail } and bytes over 64
 * as { len, head, tail } (16 each end).
 */
export type CharIoOp = (string | number | null | [number[], number][])[];

/**
 * One op of case printWriter, on one PrintWriter over a PrintStream on a byte buffer: new (PrintWriter(OutputStream)),
 * newNull (PrintWriter((OutputStream) null)), print s n (print(String) of s repeated n times; s null: print(null)),
 * char c (print(char) of code unit c), int i (print(int)), println, flush, bytes (the buffer's bytes so far).
 */
export type PrintWriterOp = (string | number | null)[];

export type JdkCase =
  | { fn: "split"; s: string | null; re: string; limit?: number }
  | { fn: "replaceAll"; s: string | null; re: string; rep: string | null }
  | { fn: "replaceFirst"; s: string | null; re: string; rep: string | null }
  /** String.replace(char, char), each char given as a one-unit string; a null receiver is NullPointerException. */
  | { fn: "replaceChar"; s: string | null; from: string; to: string }
  | { fn: "matches"; s: string | null; re: string }
  | { fn: "hashtable"; cap?: number; ops: (["put", string | number, string] | ["remove", string | number] | ["clear"])[] }
  | { fn: "properties"; text: string }
  /**
   * MessageFormat.format(pattern, args): a null args is (Object[]) null; an element is a String, null, or
   * {sb} for a StringBuffer holding that text.
   */
  | { fn: "messageFormat"; pattern: string | null; args: (string | null | { sb: string })[] | null }
  | { fn: "bundleKeys"; text: string }
  /** java.io.PrintWriter(OutputStream) as ops, the stream read between them (oracle/jdk-oracle.js printWriter). */
  | { fn: "printWriter"; ops: PrintWriterOp[] }
  | { fn: "parseInt"; s: string | null }
  | { fn: "parseLong"; s: string | null }
  | { fn: "parseDouble"; s: string | null }
  | { fn: "substring"; s: string; begin: number; end?: number }
  | { fn: "charAt"; s: string; i: number }
  | { fn: "trim"; s: string }
  /** Double.compare(a, b); a and b as raw IEEE bits (decimal), so NaN and -0.0 survive JSON. */
  | { fn: "compareDouble"; a: string; b: string }
  /** Math.floor(x); x and the result as raw IEEE bits. */
  | { fn: "floor"; x: string }
  /** Math.round(x) -> long; x as raw IEEE bits, the result as decimal text. */
  | { fn: "round"; x: string }
  /** Every non-identity mapping of a Java 8 case table, as [codePoint, utf16Units]. */
  | { fn: "caseTable"; which: "charUpper" | "charLower" | "strUpper" | "strLower" | "getType" | "digit" | "spaceIso" | "isCase" | "digit16" }
  /** new String(bytes, charsetName), bytes unsigned; the result as UTF-16 units. */
  | { fn: "newString"; bytes: number[] | null; cs: string | null }
  /** Integer.parseInt(s, radix). */
  | { fn: "parseIntRadix"; s: string | null; radix: number }
  /** Integer.toString(int, int) (src/java/runtime.ts javaIntegerToString). */
  | { fn: "intToString"; i: number; radix: number }
  /**
   * ArrayList: "add" x, "it" (a new iterator), "hasNext", "next", "str" (toString), "null" (add(null)), "self"
   * (add(the list)), "contains" x, "containsNull" (contains(null)); each op's outcome.
   */
  | { fn: "arrayListIter"; ops: [string, ...string[]][] }
  /** "now": new Date().getTime() with the oracle's clock pinned at ms; "long": new Date(ms).getTime(). ms and the result as decimal text. */
  | { fn: "clock"; read: "now" | "long"; ms: string }
  /** With the default zone set to zone: new SimpleDateFormat(pattern).format(new Date(ms)); ms as decimal text, null for a null Date. */
  | { fn: "format"; zone: string; pattern: string | null; ms: string | null }
  /** With the default zone set to zone and the clock pinned at ms (decimal text): Calendar.getInstance().get(13). */
  | { fn: "calendarSecond"; zone: string; ms: string }
  /** new FileInputStream(new File(path)) in the oracle's working folder (path null: a null File), then close(). */
  | { fn: "fisOpen"; path: string | null }
  /** new File(parent === null ? null : new File(parent), child): [getPath(), getParent()]. */
  | { fn: "fileChild"; parent: string | null; child: string | null }
  /** new File(path): [getParent(), getParentFile()?.getPath(), getParentFile()?.getParent()] (null where none). */
  | { fn: "fileParent"; path: string }
  /** File and stream operations in order on a fresh temporary folder, written "${T}" (oracle/jdk-oracle.js case fsOps). */
  | { fn: "fsOps"; ops: (string | number)[][] }
  /** A PushbackInputStream of `size` over a FileInputStream of a file holding `bytes` (oracle/jdk-oracle.js case pushback). */
  | { fn: "pushback"; bytes: number[]; size: number; ops: (string | number)[][] }
  /** What a Reader gives of a file holding `bytes`: FileReader(File) for charset null, else InputStreamReader over it (case fileReader). */
  | { fn: "fileReader"; bytes: number[]; charset: string | null; reads: number[] }
  /** java.util.logging, Properties and System properties, as ops on a fresh temporary folder (oracle/jdk-oracle.js case logging). */
  | { fn: "logging"; ops: LogOp[] }
  /** String.toLowerCase() / toUpperCase() (default locale, pinned to en_US); the result as UTF-16 units. */
  | { fn: "toLowerCase"; s: string | null }
  | { fn: "toUpperCase"; s: string | null }
  | { fn: "equalsIgnoreCase"; a: string | null; b: string | null }
  | { fn: "compareTo"; a: string | null; b: string | null }
  /** String.getBytes(charsetName) as signed bytes. */
  | { fn: "getBytes"; s: string | null; cs: string | null }
  | { fn: "uri"; s: string | null }
  | { fn: "uriEquals"; a: string; b: string }
  | { fn: "uriMasks" }
  | { fn: "vector"; ops: [string, ...(string | number | null)[]][] }
  /** LinkedList: as arrayListIter, and "removeFirst", "size", "get" i (decimal text). */
  | { fn: "linkedList"; ops: [string, ...string[]][] }
  /**
   * Iteration order of a HashMap's keySet() (kind "map", made with HashMap(cap), or HashMap() when cap is
   * null) or of a HashSet (kind "set", HashSet()): "put" k (put(k, "v")) or "add" k, k a String or null;
   * "keys" (the whole iteration, in order); "it" (a new iterator), "hasNext", "next"; "size". Each op's outcome.
   */
  | { fn: "hashOrder"; kind: "map" | "set"; cap: number | null; ops: [string, ...(string | null)[]][] }
  /**
   * LinkedHashSet of Strings: "add" k, "addAll" ks (of another LinkedHashSet), "removeAll" ks (of a HashSet), "contains" k, k a
   * String or null; "addAllNull", "removeAllNull", "addAllSelf", "size", "str" (toString), "it", "hasNext", "next". Each op's outcome.
   */
  | { fn: "linkedSet"; ops: [string, ...(string | null)[]][] }
  /** java.util.Objects.toString (String.valueOf) of a new array of cls with the length given, or of null. */
  | { fn: "arrayString"; cls: string; length: number | null }
  | { fn: "hashSet"; a: (string | null)[]; b: (string | null)[] }
  | { fn: "lastIndexOf"; s: string | null; t: string | null }
  | { fn: "fileSeparator" }
  /** File.separatorChar, as the one-character string the port carries it as. */
  | { fn: "fileSeparatorChar" }
  | { fn: "readLines"; text: string }
  /** FileWriter / BufferedWriter / FileReader / BufferedReader / File.toString as ops on a fresh temporary folder (oracle/jdk-oracle.js charIo). */
  | { fn: "charIo"; ops: CharIoOp[] }
  /** The default charset's decoder (UTF-8) over each byte sequence, as an InputStreamReader reads it; the result as UTF-16 units. */
  | { fn: "utf8Decode"; seqs: number[][] }
  | { fn: "execMissing"; command: string }
  | { fn: "fileName"; path: string | null }
  /** new File(path).getAbsolutePath() with System property user.dir set to userDir for the call. */
  | { fn: "fileAbsolute"; userDir: string; path: string }
  | { fn: "filePath"; path: string | null }
  | { fn: "lmsLinkName"; p: string; path: string }
  | { fn: "osw"; ops: (string | number | null)[][] }
  | { fn: "fosOpen"; path: string | null }
  /** FileOutputStream on a new temporary file: "w" write(byte[], 0, 1), "e" write(byte[0], 0, 0), "f" flush(), "c" close(); each op's outcome. */
  | { fn: "fosClosed"; ops: string[] }
  /** new OutputStreamWriter(out, cs): out a ByteArrayOutputStream or null; "made" or the exception. */
  | { fn: "oswNew"; out: boolean; cs: string | null }
  | { fn: "patternSplit"; p: string; s: string | null }
  | { fn: "patternCompile"; p: string }
  /** d null: the one-argument constructor, StringTokenizer(s) (Xerces's ListDatatypeValidator). */
  | { fn: "tokenizer"; s: string | null; d: string | null }
  | { fn: "random"; seed: string; n: number }
  | { fn: "seedUniquifier"; n: number }
  | { fn: "containsKey"; keys: (string | number)[]; probe: string | number | null }
  | { fn: "booleanValueOf"; s: string | null }
  | { fn: "randomAbsRem"; seed: string; m: number; n: number }
  /** One long instruction on the JVM (portoracle.LongOps); operands and result as decimal text. */
  | { fn: "long"; op: LongOp; a: string; b: string }
  /** new GregorianCalendar(y, m, d).getActualMaximum(field). */
  | { fn: "calendarMax"; y: number; m: number; d: number; field: number }
  | { fn: "logBits"; s: string }
  | { fn: "digitCountRuns"; from: number; to: number }
  | { fn: "concat"; a: string; b: string | null }
  | { fn: "regionMatches"; s: string; ignoreCase: boolean; to: number; other: string | null; oo: number; len: number }
  | { fn: "stringHash"; s: string }
  | { fn: "throwable"; cls: string; msg: string | null }
  | { fn: "hashMap"; cap: number; ops: HashMapOp[] }
  | { fn: "stringBuffer"; init?: string | null; ops: (["s", string | null] | ["c", number])[] }
  /** StringBuffer as XMLDTDValidator.normalizeAttrValue uses its fBuffer: each op logs its result or throw. */
  | { fn: "stringBufferOps"; ops: (["s", string] | ["c", number] | ["len", number] | ["at", number] | ["length"] | ["str"])[] }
  /**
   * char and char[] as src/java/chars.ts gives them to Xerces: arrays are written as their text (null for a
   * null array) and recorded as the code units they hold afterwards.
   */
  | { fn: "chars"; op: "newArray"; n: number }
  | { fn: "chars"; op: "charAt"; s: string; i: number }
  | { fn: "chars"; op: "getChars"; s: string; b: number; e: number; dst: string | null; db: number }
  | { fn: "chars"; op: "arraycopy"; src: string | null; sp: number; dst: string | null | "same"; dp: number; n: number }
  | { fn: "chars"; op: "newString"; a: string | null; off?: number; n?: number }
  /** n fresh objects' Object.hashCode(), then n fresh objects' System.identityHashCode. */
  | { fn: "identityHash"; n: number }
  /** System.identityHashCode(null). */
  | { fn: "identityHashNull" }
  /** Every array of new DateFormatSymbols(new Locale(lang, country)) that GJLocaleSymbols reads. */
  | { fn: "dateFormatSymbols"; lang: string; country: string }
  /** String.CASE_INSENSITIVE_ORDER.compare(a, b). */
  | { fn: "caseInsensitive"; a: string | null; b: string | null }
  /** new Locale(lang, country): language, country, toString, equals new Locale(lang2, country2), equals the default. */
  | { fn: "locale"; lang: string | null; country: string; lang2: string; country2: string }
  /** new URL(spec): protocol, authority, userInfo, host, port, path, query, ref, file and toString. */
  | { fn: "url"; spec: string | null }
  /** sun.net.www.ParseUtil.decode(s), which the file: handler runs on a URL's file part: the UTF-16 units. */
  | { fn: "parseDecode"; s: string }
  /** Locale.ENGLISH: language, country, toString, whether two reads are one object, equals the default. */
  | { fn: "localeConst" }
  /** s.toUpperCase(locale): Locale.ENGLISH, null, or new Locale(language, country). */
  | { fn: "upperLocale"; s: string; locale: "ENGLISH" | null | [string, string] }
  /**
   * A DataInputStream over bytes (0..255), read op by op (z boolean, b byte, ub unsigned byte, us unsigned
   * short, i int, l long, utf readUTF): the values, then what the first failing read threw.
   */
  | { fn: "dataInput"; bytes: number[]; ops: string[] }
  /** Arrays.binarySearch(long[] a, long key), longs as decimal text: the int result. */
  | { fn: "arraysBinarySearch"; a: string[]; key: string }
  /**
   * Arrays.equals(x, y) on long[] (J, decimal text), int[] (I) or Object[] (O, distinct String objects or
   * null), each array null or given; same: y is x itself.
   */
  | { fn: "arraysEquals"; kind: "J" | "I" | "O"; a: (string | number | null)[] | null; b: (string | number | null)[] | null; same?: boolean };

/** A HashMap key: a string, null, or {o: n}, the n-th fresh java.lang.Object of the case (identity). */
export type HashMapKey = string | null | { o: number };
export type HashMapOp = ["put", HashMapKey, string] | ["get", HashMapKey];

export type LongOp = "add" | "sub" | "mul" | "div" | "rem" | "shl" | "shr" | "ushr" | "cmp" | "l2i" | "abs" | "irem";

/** Every pattern the shim is checked on: ADL's literals and known dynamic values, minus the refused ones. */
export const REGEXES: readonly string[] = [
  ...scanned.literals.map((l) => l.pattern).filter((p) => !UNSUPPORTED.includes(p)),
  ...KNOWN_DYNAMIC,
];

/** Dialect probes: the constructs whose meaning differs between Java and JavaScript. */
const PROBES = [
  ".", "a$", "\\s+", "x*", "", "(a)(b)?", "[^a]",
  // Character classes: a nested class (union), a '-' at either end and after a range, a non-leading '^'.
  "[a[b-d]]+", "[[-]x]", "[x[a-]]", "[a-c-e]+", "[x^]", "[^a-c]+",
  // A '-' before a nested class (a literal), a range from an escaped character, to one.
  "[a-[x]]+", "[a-c-[x]]+", "[\\*-.]+", "[\\*-\\.]+",
  // A '-' after a range, before a class escape (a literal in Java, not a range ending in the escape).
  "[a-c-\\d]+", "[a-c-\\s]+",
];

const INPUTS = [
  "", "p1", "p1p1", "xp1yp1z", "a,b,,c,,", ",a", ",,", "a.b.c.", "..", "PT1H2M3.45S", "P1Y2M3DT4H5M6S", "P", "PT",
  "P1Y", "PT1.234S", "P1YT", "1M2M", "&nbsp;&nbsp;x", "a&b&&c", "%20x%2", "100%", "#a#", "a  b    c",
  "[1c]hello[2l]loc[3t]2008-01-01T00:00:00[EOC][1c]x[2l]y[EOC]", "[1c][2l][3t]", "[4i]obj1[5c]0.5[6u]passed[EOO]",
  "[5i]id1[6a]true[EODM]", "ABC-12ab", "AB-12", "RU-04ab", "A-1", "a^b", "{x}", "`q`", "line\n", "line\r\n", "x\u0085",
  "é$\\", "tab\tsep", "a\u2028b",
];

// For the content-package and LMS literals.
INPUTS.push(
  "a b  c", "x!y!", "it's", "<b>x</b>y<b>", "a-b--c", "a->b->", "f.zip", "fazip", "a/b//c/", "k=v=w", "u@h@",
  "Windows XP Service Pack 2", "a?b=c?", "C:\\dir\\f\\", "a_b__", "x~y~~", "~",
  // ParameterHandler's parameters: every character its pattern allows, and ones it does not.
  "Az09-_.!*'()|%", "x|y", "(2)", "a=b", "a b", "~", "a-c-e", "bcd", "x^", "ax-", "a-x", "b", "*+,-.", "*.", "b-5", "-", "c- ",
);

const REPLACEMENTS = ["X", "", "$1", "\\$", "\\\\", "a$0b", "$", "\\", "$9", "${x}", "C:\\dir\\$1"];

function* cases(): Generator<JdkCase> {
  for (const re of [...new Set(REGEXES)]) {
    for (const s of INPUTS) {
      yield { fn: "split", s, re };
      yield { fn: "replaceAll", s, re, rep: "<R>" };
      yield { fn: "matches", s, re };
    }
    yield { fn: "split", s: null, re };
    yield { fn: "split", s: "a,b,c,,", re, limit: 2 };
    yield { fn: "split", s: "a,b,c,,", re, limit: -1 };
  }
  for (const re of PROBES) {
    for (const s of INPUTS) {
      yield { fn: "split", s, re };
      yield { fn: "replaceAll", s, re, rep: "<R>" };
      yield { fn: "matches", s, re };
    }
  }
  for (const rep of REPLACEMENTS) {
    yield { fn: "replaceAll", s: "abcab", re: "(a)(b)", rep };
    yield { fn: "replaceAll", s: "xyz", re: "p1", rep };
    yield { fn: "replaceAll", s: "a p1 b", re: "p1", rep };
    yield { fn: "replaceFirst", s: "a p1 b p1", re: "p1", rep };
  }
  yield { fn: "replaceAll", s: "a p1 b", re: "p1", rep: null };
  // String.replace(char, char) (URIHandler.escapeDirectories turns File.separatorChar into '/'): no
  // occurrence, one, several, adjacent, at both ends, the whole string, old equal to new, the empty string,
  // a regex metacharacter (replace is not a regex), and a surrogate half alone and inside a pair.
  for (const [s, from, to] of [
    ["abc", "\\", "/"], ["a\\b", "\\", "/"], ["\\a\\\\b\\", "\\", "/"], ["\\\\\\", "\\", "/"], ["a/b", "/", "/"],
    ["", "\\", "/"], ["a.b.c", ".", "-"], ["a$b", "$", "\\"], ["x😀\ud83dy", "\ud83d", "?"], ["aAa", "a", "b"],
  ] as [string, string, string][]) {
    yield { fn: "replaceChar", s, from, to };
  }
  yield { fn: "replaceChar", s: null, from: "\\", to: "/" };

  // Hashtable enumeration order: ADL's keys (data model names, applet names, error codes) and growth.
  const words = ["cmi", "adl", "nav", "APIImplementation", "logInterface", "SCO", "LMS", "Manifest"];
  yield { fn: "hashtable", ops: words.map((w) => ["put", w, w.toUpperCase()] as ["put", string, string]) };
  yield { fn: "hashtable", ops: words.slice(0, 3).map((w) => ["put", w, "v"] as ["put", string, string]) };
  const codes = [0, 101, 102, 103, 104, 111, 112, 113, 122, 123, 132, 133, 142, 143, 201, 301, 351, 391, 401, 402, 403, 404, 405, 406, 407, 408];
  yield { fn: "hashtable", ops: codes.map((c) => ["put", String(c), "e" + c] as ["put", string, string]) };
  yield { fn: "hashtable", ops: codes.map((c) => ["put", c, "e" + c] as ["put", number, string]) };
  yield {
    fn: "hashtable",
    ops: [...words.map((w) => ["put", w, "1"] as ["put", string, string]), ["remove", "adl"], ["put", "adl", "2"], ["put", "cmi", "3"]],
  };
  const many: ["put", string, string][] = [];
  for (let i = 0; i < 60; i++) many.push(["put", "key" + i * 7, "v" + i]);
  yield { fn: "hashtable", ops: many };
  // Hashtable(int): APIErrorManager's capacities, with its integer and string keys (order depends on the capacity).
  yield { fn: "hashtable", cap: 211, ops: [...codes, 1000, 1001, 1002, 1003, 1004, 1005, 1006, 1007, 2000, 9000, 1008, 1009].map((c) => ["put", c, "e" + c] as ["put", number, string]) };
  yield { fn: "hashtable", cap: 59, ops: [...codes, 1000, 2000, 9000].map((c) => ["put", c, "e" + c] as ["put", number, string]) };
  yield { fn: "hashtable", cap: 59, ops: [...codes, 202, 203].map((c) => ["put", String(c), "e" + c] as ["put", string, string]) };
  yield { fn: "hashtable", cap: 1, ops: many };
  // clear (XMLEntityManager.reset's fEntities.clear): Java 8 keeps the table it has grown to, so keys put after
  // it enumerate in that table's order, not a new one of 11; and clear on an empty table.
  yield { fn: "hashtable", ops: [...many, ["clear"], ...words.map((w) => ["put", w, "1"] as ["put", string, string])] };
  yield { fn: "hashtable", ops: [["clear"], ["put", "a", "1"], ["clear"], ["clear"], ["put", "b", "2"]] };
  // Empty at the end: never filled, emptied by remove, and by clear.
  for (const ops of [[], [["put", "a", "1"], ["remove", "a"]], [["put", "a", "1"], ["clear"]]] as ["put", string, string][][]) yield { fn: "hashtable", ops };
  // clear sets the count to 0: 20 keys put after it stay under the grown table's threshold (71 for 95 buckets),
  // where a count left at 60 would rehash at the 12th.
  yield { fn: "hashtable", ops: [...many, ["clear"], ...many.slice(0, 20)] };

  // Properties parsing edges.
  for (const text of [
    "a=b\nc = d\ne:f\ng h\n  i=j\n#k=l\n!m=n\no=\\\n   p\nq\\ r=s\nt=\\u0041\\u00e9\nu=x\\ty\\nz\nv\nw=a=b:c\n",
    "k1=v1\r\nk2=v2\rk3=v3",
    "dup=1\ndup=2\n",
    "end=trailing\\",
    "sp=  lead and trail  \n",
    "esc=\\=\\:\\#\\!\\\\\n",
  ]) {
    yield { fn: "properties", text };
  }
  // Every .properties file ADL ships: parsed entries, and PropertyResourceBundle.getKeys() order.
  for (const r of BUNDLES) {
    yield { fn: "properties", text: carriedLatin1(r) };
    yield { fn: "bundleKeys", text: carriedLatin1(r) };
  }

  for (const s of [null, "", "0", "+1", "-1", "-", "+", "2147483647", "2147483648", "-2147483648", "-2147483649", " 1", "1 ", "07", "\u0661\u0662", "1e3", "0x10",
    // Digits by Unicode version: Arabic-Indic and fullwidth (both Java 8 and the engine), Myanmar Tai Laing
    // U+A9F0 (Unicode 7.0: not a digit to Java 8), and LangStringValidator's 3-character region codes.
    "\u0661\u0662\u0663", "\uff11\uff12", "\ua9f0\ua9f1", "+12", "-12", "1\ua9f9"]) {
    yield { fn: "parseInt", s };
  }
  for (const s of [null, "", "0", "+1", "-9223372036854775808", "9223372036854775807", "9223372036854775808", "31536000", "12345678901234567"]) {
    yield { fn: "parseLong", s };
  }
  for (const s of [null, "", " ", "1", "1.", ".5", "-0", "1e3", "1E-3", "1d", "2f", "NaN", "-Infinity", "Infinity", " 2.5 ", "0x1.8p1", "1,5", "abc", "1e", "+.5"]) {
    yield { fn: "parseDouble", s };
  }
  for (const [s, b, e] of [["hello", 0, 5], ["hello", 1, 3], ["hello", -1, 2], ["hello", 2, 9], ["hello", 3, 2], ["hello", 5, 5], ["abc", 4, undefined], ["abc", -1, undefined]] as [string, number, number | undefined][]) {
    yield e === undefined ? { fn: "substring", s, begin: b } : { fn: "substring", s, begin: b, end: e };
  }
  // charAt: both ends, past both ends, a surrogate pair (charAt sees UTF-16 units), the empty string.
  for (const [s, i] of [["abc", 0], ["abc", 2], ["abc", 3], ["abc", -1], ["", 0], ["a\ud83d\ude00b", 1], ["a\ud83d\ude00b", 2], ["a\ud83d\ude00b", 4], ["abc", 2147483647]] as [string, number][]) {
    yield { fn: "charAt", s, i };
  }
  // trim strips exactly the chars <= U+0020: every char from U+0000 to U+0040 on both ends and alone,
  // and the spaces JavaScript's String.prototype.trim also strips (Java keeps them): NBSP, U+1680,
  // U+2000..U+200A, U+2028/9, U+202F, U+205F, U+3000, BOM; plus NEL (U+0085), which neither strips.
  for (const s of ["", "  a  ", "\u0000x\u001f", "\u00a0x\u00a0", "\t\n x \r", "\u0000 \u0000", " \u00a0 ", "a b"]) yield { fn: "trim", s };
  for (let c = 0; c <= 0x40; c++) {
    const ch = String.fromCharCode(c);
    yield { fn: "trim", s: ch + "x" + ch };
    yield { fn: "trim", s: ch };
  }
  for (const c of [0x85, 0xa0, 0x1680, 0x2000, 0x2005, 0x200a, 0x2028, 0x2029, 0x202f, 0x205f, 0x3000, 0xfeff, 0xd800, 0xdfff]) {
    const ch = String.fromCharCode(c);
    yield { fn: "trim", s: ch + "x" + ch };
    yield { fn: "trim", s: " " + ch + " " };
  }

  // Doubles where Java's total order and JavaScript's comparisons part: NaN (equal to itself, above
  // +Infinity), -0.0 below 0.0; plus ordinary values, both infinities, the extremes and a subnormal.
  const DOUBLES = [Number.NaN, -0, 0, 1, -1, 1.5, -1.5, 0.1, Infinity, -Infinity, Number.MAX_VALUE, -Number.MAX_VALUE, Number.MIN_VALUE, 2.5e-308];
  const bits = (d: number): string => {
    const v = new DataView(new ArrayBuffer(8));
    v.setFloat64(0, d);
    return v.getBigInt64(0).toString();
  };
  for (const a of DOUBLES) for (const b of DOUBLES) yield { fn: "compareDouble", a: bits(a), b: bits(b) };
  // floor: signs, halves, -0.0 (floor keeps it), values just under an integer, beyond 2^53, huge.
  for (const x of [...DOUBLES, -0.5, 0.5, 0.99999999999999989, -0.99999999999999989, 2.0000000000000004, 9007199254740993.0, 4503599627370495.5, -4503599627370495.5, 1e300, 123.456 * 100]) {
    yield { fn: "floor", x: bits(x) };
  }
  // Case mapping. The four tables are Java's data; the strings below exercise what is not a table
  // lookup: code points (surrogate pairs, lone surrogates), U+0130, and final sigma, which Java decides
  // with a word BreakIterator and isCased (ConditionalSpecialCasing), not with Unicode's Final_Sigma rule.
  for (const which of ["charUpper", "charLower", "strUpper", "strLower", "getType", "digit", "spaceIso"] as const) yield { fn: "caseTable", which };
  const SIGMA_CONTEXT = [
    "", "A", "a", "1", " ", "'", ".", ":", "_", "-", "́", "­", "Σ", "ς", "ʰ", "א", "’", "ǅ",
    "𐐀", "·", "ͅ",
  ];
  for (const p of SIGMA_CONTEXT) for (const q of SIGMA_CONTEXT) for (const f of SIGMA_CONTEXT) yield { fn: "toLowerCase", s: p + q + "Σ" + f };
  for (const p of SIGMA_CONTEXT) for (const f of SIGMA_CONTEXT) for (const g of SIGMA_CONTEXT) yield { fn: "toLowerCase", s: p + "Σ" + f + g };
  const CASE_STRINGS: (string | null)[] = [
    null, "", "abc", "ABC", "Straße", "ß", "İ", "İ", "ı", "ŉ", "ǰ", "ΐ", "ﬃ", "ẞ",
    "Ǆǅǆ", "K", "Å", "Ω", "ͅ", "𐐀𐐨", "\ud800", "a\udc00b", "ΣΑΣ",
    "ΟΔΥΣΣΕΥΣ", "Ⴀⴀ", "Ა", "Ⓐ", "Ⅰ", "en-US", "EN-us", "i-klingon", "İstanbul",
  ];
  for (const s of CASE_STRINGS) {
    yield { fn: "toLowerCase", s };
    yield { fn: "toUpperCase", s };
  }
  // new URL(String), as XMLEntityManager.startEntity makes one of an expanded system ID: the forms Xerces's
  // expandSystemId gives (file:///C:/..., with escapes), and the parse's edges: the trim, "url:", the protocol's
  // characters and case, no protocol and an unknown one, the authority's userInfo and port, the query and ref,
  // a '\' in a file: URL, and the four slashes of a UNC name.
  const URL_SPECS = [
    "file:///C:/a/b.xsd", "file:/C:/a/b.xsd", "file://C:/a/b.xsd", "file:C:/a/b.xsd", "FILE:///c:/x", "File:///C:\\a\\b.xsd",
    "file:///C:/a%20b/c%2Fd.xsd", "file:///C:/a b/c.xsd", "file:////server/share/x.xsd", "file://server/share/x", "file://localhost/C:/x",
    "file://user@host:80/p?q#r", "file://a@b@c/x", "file://h:x/", "file://h:-5/", "file://h:-1/", "file://h:/", "file://h:+8/", "file://h:99999999999/",
    "  file:///x  ", "\u0001file:///x\u0000", "url:file:///x", "URL:http://h/x", "#frag", "#x:y", "", "   ", "x", "c:/foo", "1abc:x", "h2:x", "h2", "file:///C:/x#a:b", "a+b.c-d:x", "foo/bar:x",
    "\u00e9:x", "\u00c9COLE:x", "http://h/x?y?z#w#v", "http:x", "http:?q", "http://", "http:///x", "ftp://u:p@h:21/x;type=a", "netdoc:x",
    "https://H:443", "file:", "file:#r", "file:?q", "file://", "file:///", "file://h?q", "file://h#r", "file:x?a#b?c", "file:///C:/x#",
  ];
  for (const spec of URL_SPECS) yield { fn: "url", spec };
  yield { fn: "url", spec: null };
  // ParseUtil.decode: each run of escapes as strict UTF-8; an escape Integer.parseInt(.., 16) refuses; one the end
  // cuts short; and what parseInt accepts that is no hex pair ("-1", "+4", a digit outside ASCII).
  const DECODES = [
    "", "abc", "%41", "%41%42c", "a%2", "a%", "%", "%41%", "%zz", "%-1", "%+4", "%4g", "%C3%A9", "%c3%a9x%41", "%C3", "%C3x", "%E2%82%AC",
    "%EF%BB%BF", "%ED%A0%80", "%F0%9F%98%80", "%F4%90%80%80", "%C0%80", "%E0%80%80", "%80", "%%41", "x%", "%\u06634", "%\uff21\uff21",
    "a%20b", "C:/a%20b/c.xsd", "%25", "%2", "%7F%00",
  ];
  for (const s of DECODES) yield { fn: "parseDecode", s };
  // String.toUpperCase(Locale.ENGLISH), as XMLEntityManager.createReader and EntityScanner.setEncoding case a
  // document's encoding name: the case strings, and names a document can declare; a null locale before and
  // after a char that changes; and a Locale of another language that is not tr, az or lt.
  yield { fn: "localeConst" };
  const ENCODING_NAMES = ["utf-8", "UTF-8", "Utf-16", "iso-10646-ucs-4", "ISO-8859-1", "us-ascii", "ebcdic-cp-us", "x-unknown", "windows-1252"];
  for (const s of [...CASE_STRINGS.filter((x): x is string => x !== null), ...ENCODING_NAMES]) yield { fn: "upperLocale", s, locale: "ENGLISH" };
  for (const s of ["", "ABC", "AbC", "abc"]) yield { fn: "upperLocale", s, locale: null };
  for (const s of ["utf-8", "Stra\u00dfe", "i"]) yield { fn: "upperLocale", s, locale: ["fr", "FR"] };
  const IGNORE_CASE = [
    "", "a", "A", "ß", "SS", "ss", "ẞ", "İ", "i", "I", "ı", "Σ", "σ", "ς", "Ǆ", "ǅ", "ǆ",
    "K", "k", "K", "Å", "å", "Ω", "ω", "ͅ", "ι", "Ι", "ι", "ﬀ", "FF", "𐐀",
    "𐐨", "abc", "ABC", "aBc", "Ⴀ", "ⴀ", "Ა", "ა", "µ", "Μ", "μ",
  ];
  for (const a of IGNORE_CASE) for (const b of IGNORE_CASE) yield { fn: "equalsIgnoreCase", a, b };
  yield { fn: "equalsIgnoreCase", a: "a", b: null };
  yield { fn: "equalsIgnoreCase", a: null, b: "a" };
  // compareTo, by UTF-16 unit and then by length: NamedNodeMapImpl keeps its nodes in this order of their names.
  for (const a of [...IGNORE_CASE, "ab", "abcd", "b"]) for (const b of [...IGNORE_CASE, "ab", "abcd", "b"]) yield { fn: "compareTo", a, b };
  yield { fn: "compareTo", a: "a", b: null };
  yield { fn: "compareTo", a: "", b: null };
  yield { fn: "compareTo", a: null, b: "a" };
  // getBytes("UTF-16"): Java writes a big-endian BOM, then big-endian units; a lone surrogate is malformed
  // input and becomes the encoder's replacement. Plus the charset name's case, an unknown name, null.
  for (const s of [null, "", "a", "az", "é", "Ł", "罿", "肀", "﻿", "😀", "\ud800", "a\udc00", "\ud800\ud800", "x\ud83dy"]) {
    yield { fn: "getBytes", s, cs: "UTF-16" };
  }
  for (const cs of [null, "utf-16", "UTF16", "UTF-16BE", "no-such-charset"]) yield { fn: "getBytes", s: "aé", cs };

  // round: the Java 6 / 7+ difference (0.49999999999999994, odd integers above 2^52), ties in both
  // directions, -0.5, NaN, the long range's edges (clamping) and the values RealRangeValidator makes.
  for (const x of [
    ...DOUBLES, 0.49999999999999994, -0.49999999999999994, 0.5, -0.5, 1.5, -1.5, 2.5, -2.5, 4503599627370497, -4503599627370497,
    9007199254740993, 9223372036854775807, -9223372036854775808, 9.3e18, -9.3e18, 1e300, 123456.4999999, 1.0000005 * 1000000, 0.0000015 * 1000000,
  ]) {
    yield { fn: "round", x: bits(x) };
  }

  yield { fn: "vector", ops: [["add", "a"], ["add", "b"], ["get", 1], ["get", 2], ["elementAt", 2], ["elementAt", -1], ["get", -1]] };
  yield { fn: "vector", ops: [["add", "a"], ["insertElementAt", "x", 3], ["insertElementAt", "y", 0], ["removeElementAt", 5], ["removeAt", 7], ["set", 4, "z"], ["setElementAt", "q", 9]] };
  yield { fn: "vector", ops: [["firstElement"], ["lastElement"], ["add", "a"], ["indexOf", "a"], ["indexOf", "b"], ["contains", "a"]] };
  yield { fn: "vector", ops: [["size"], ["add", "a"], ["size"], ["set", 0, "b"], ["size"]] };
  // removeElementAt / insertElementAt in range and negative (SCORM_2004_DMElement.handleCorrectResponses).
  yield { fn: "vector", ops: [["add", "a"], ["add", "b"], ["add", "c"], ["removeElementAt", 1], ["get", 0], ["get", 1], ["size"], ["insertElementAt", "z", 1], ["get", 1], ["get", 2], ["size"], ["removeElementAt", 0], ["get", 0], ["removeElementAt", -1], ["insertElementAt", "q", -1], ["size"]] };
  // clear, isEmpty and Vector(Collection) (MessageCollection): "copy" replaces the vector with new Vector(itself),
  // "copyNull" calls new Vector((Collection) null).
  yield { fn: "vector", ops: [["isEmpty"], ["add", "a"], ["add", "b"], ["isEmpty"], ["copy"], ["get", 0], ["get", 1], ["size"], ["clear"], ["isEmpty"], ["size"], ["get", 0], ["copy"], ["size"], ["copyNull"], ["size"]] };
  // addElement, contains and removeAllElements (SCOSession): contains before and after adds, of a missing element,
  // of null before and after addElement(null) (SCOSession.setDataTransferCall(null) reaches both), and
  // removeAllElements on a full and on an empty vector.
  yield { fn: "vector", ops: [["contains", "a"], ["addElement", "a"], ["addElement", "b"], ["contains", "a"], ["contains", "b"], ["contains", "c"], ["contains", null], ["addElement", null], ["contains", null], ["size"], ["elementAt", 2], ["removeAllElements"], ["size"], ["isEmpty"], ["contains", "a"], ["contains", null], ["removeAllElements"], ["size"], ["addElement", "c"], ["elementAt", 0], ["size"]] };
  // Stack (XMLEntityManager's entity stack): "newStack" makes v a new Stack; push returns its argument, pop takes
  // the top, an empty one throws EmptyStackException; Vector's size, elementAt and removeAllElements on it.
  yield { fn: "vector", ops: [["newStack"], ["pop"], ["size"], ["push", "a"], ["push", "b"], ["push", null], ["size"], ["elementAt", 0], ["elementAt", 2], ["pop"], ["pop"], ["size"], ["push", "c"], ["elementAt", 1], ["pop"], ["pop"], ["pop"], ["size"], ["push", "d"], ["removeAllElements"], ["size"], ["pop"]] };
  // LinkedList (ADLMessageCollection) and HashSet<String> (InteractionValidator)
  yield { fn: "linkedList", ops: [["size"], ["removeFirst"], ["add", "a"], ["add", "b"], ["size"], ["removeFirst"], ["removeFirst"], ["removeFirst"], ["size"]] };
  for (const [a, b] of HASH_SETS) yield { fn: "hashSet", a, b };
  for (const s of ["", "a", "a[,]b[,]", "[,][,]", "[,", "x[,]"]) for (const t of ["", "[,]", "[", "zz"]) yield { fn: "lastIndexOf", s, t };
  yield { fn: "lastIndexOf", s: null, t: "a" };
  yield { fn: "lastIndexOf", s: "a", t: null };
  // File.separator, and lastIndexOf on it as XMLMessageFormatter uses it (the file name of a path).
  yield { fn: "fileSeparator" };
  for (const s of ["C:\\dir\\sco.htm", "sco.htm", "\\", "a\\", "a/b"]) yield { fn: "lastIndexOf", s, t: "\\" };
  // StringTokenizer(s, ".") as DMRequest.parseElement uses it: empty and all-delimiter input (no token at
  // all), leading/trailing/doubled dots, surrogate pairs and a lone surrogate, other delimiters left alone.
  for (const s of TOKENIZER_INPUTS) yield { fn: "tokenizer", s, d: "." };
  yield { fn: "tokenizer", s: "a.b,c d", d: ", " };
  // StringTokenizer(s) as ListDatatypeValidator uses it on IDREFS, ENTITIES and NMTOKENS values: the default
  // delimiters (space, tab, newline, carriage return, form feed) one by one, runs and mixes of them, and the
  // other whitespace they leave alone (vertical tab, next line, no-break space, line separator, ideographic space).
  for (const s of WS_TOKENIZER_INPUTS) yield { fn: "tokenizer", s, d: null };

  // java.util.Random (Children.getValue): the seed scramble and the LCG, from seeds across the long range.
  for (const seed of ["0", "1", "-1", "42", "123456789", "25214903917", "281474976710655", "281474976710656", "8682522807148012", "9223372036854775807", "-9223372036854775808"]) {
    yield { fn: "random", seed, n: 40 };
  }
  // Random.seedUniquifier: the JVM's value and how each new Random() advances it (checked in jdk-shim.test.ts).
  yield { fn: "seedUniquifier", n: 6 };

  // java.net.URI (port/src/java/net/URI.ts): parse components or the URISyntaxException's parts, equals,
  // and the character-class masks themselves (oracle/uri-cases.ts says how the inputs are made).
  for (const s of uriInputs()) yield { fn: "uri", s };
  for (const [a, b] of URI_PAIRS) yield { fn: "uriEquals", a, b };
  yield { fn: "uriMasks" }; // the JVM side enumerates its own L_ / H_ fields

  // Added for the navigation data model (phase1/dmcore), after every earlier case so their indices hold.
  // Hashtable.containsKey on a default-capacity table (SCORM_2004_NAV_DMElement.getValue with mJump), present
  // and absent keys, Integer against String, and a null key.
  const keys = ["activity_1", "SCO-2", "", "x"];
  for (const probe of ["activity_1", "SCO-2", "", "X", "activity_1 ", "nope", 7, null]) yield { fn: "containsKey", keys, probe };
  yield { fn: "containsKey", keys: [7, 8], probe: 7 };
  yield { fn: "containsKey", keys: [7, 8], probe: "7" };
  // Boolean.valueOf(String) (SCORM_2004_NAV_DMElement.processRequest for _access): only "true" in any case.
  for (const s of [null, "true", "TRUE", "True", "tRuE", "false", "FALSE", "", " true", "true ", "yes", "1", "t", "truex", "ＴＲＵＥ", "truе", "İtrue"]) {
    yield { fn: "booleanValueOf", s };
  }
  // Children.getValue's index: Math.abs(random.nextInt() % size), where a negative nextInt gives a negative
  // remainder; sizes 1 (where the remainder can be -0 in JavaScript), 2, 3, 4, 7 and 10.
  for (const seed of ["0", "42", "-1", "123456789"]) {
    for (const m of [1, 2, 3, 4, 7, 10]) yield { fn: "randomAbsRem", seed, m, n: 30 };
  }
  // Added for Joda-Time (phase1/jdk-joda), after every earlier case. Long instructions at the edges: the
  // long range, the double-exact range (2^53), the int range, small values of both signs, and the
  // millisecond constants Joda's chronology uses (a day, an average Gregorian year, year 2005's start).
  const P = (e: number) => 2n ** BigInt(e);
  const edges = [-(P(63)), -(P(63)) + 1n, -(P(53)) - 1n, -(P(53)), -(P(53)) + 1n, -(P(32)) - 1n, -(P(32)), -(P(31)) - 1n, -(P(31)), -86400000n, -1000n, -7n, -2n, -1n,
    0n, 1n, 2n, 7n, 1000n, 86400000n, 31556952000n, 1104537600000n, P(31) - 1n, P(31), P(32), P(53) - 1n, P(53), P(53) + 1n, P(63) - 2n, P(63) - 1n].map(String);
  for (const op of ["add", "sub", "mul", "div", "rem", "cmp"] as const) for (const a of edges) for (const b of edges) yield { fn: "long", op, a, b };
  for (const op of ["shl", "shr", "ushr"] as const) for (const a of edges) for (const n of [0, 1, 7, 31, 32, 33, 62, 63, 64, 65, 127, -1, -63, -64]) yield { fn: "long", op, a, b: String(n) };
  for (const a of edges) yield { fn: "long", op: "l2i", a, b: "0" };
  // GregorianCalendar(year, month, 1).getActualMaximum(DAY_OF_MONTH) for every year and month
  // DateTimeValidator.validate can pass, then lenient overflow and century years.
  for (let y = 1970; y <= 2038; y++) for (let m = 0; m < 12; m++) yield { fn: "calendarMax", y, m, d: 1, field: 5 };
  for (const [y, m, d] of [[2005, 12, 1], [2005, 13, 1], [2005, -1, 1], [2005, -13, 1], [2004, 24, 1], [2004, 0, 40], [2004, 1, 0], [2005, 2, 0], [2004, 1, 29], [2005, 1, 29], [2005, 1, -400], [2003, 13, 1], [2004, -11, 1], [2000, -10, 1], [2003, 11, 63], [2004, 0, -30],
    [1583, 0, 1], [1600, 1, 1], [1700, 1, 1], [1800, 1, 1], [1900, 1, 1], [2000, 1, 1], [2100, 1, 1], [2400, 1, 1], [9999, 11, 1], [100000, 1, 1]] as [number, number, number][]) {
    yield { fn: "calendarMax", y, m, d, field: 5 };
  }
  // Added for the Joda singles (phase1/joda-jdk2), after every earlier case.
  // Math.log: LOG_10 itself, then every int from 9700 to 10300, where V8's and HotSpot's logs are measured
  // to differ by one ulp on some arguments (each such case is listed in known-divergences.json).
  yield { fn: "logBits", s: "10.0" };
  for (let v = 9700; v <= 10300; v++) yield { fn: "logBits", s: `${v}.0` };
  // FormatUtils' digit count for every int within 10000 of each power of ten the int range has, the only
  // places a one-ulp difference in the log can change it, and the top of the int range.
  for (let k = 4; k <= 9; k++) {
    const p = 10 ** k;
    yield { fn: "digitCountRuns", from: Math.max(10000, p - 10000), to: Math.min(2147483647, p + 10000) };
  }
  yield { fn: "digitCountRuns", from: 2147473647, to: 2147483647 };
  // String.concat (FormatUtils.createErrorMessage appends "...").
  for (const [a, b] of [["", ""], ["abc", ""], ["", "..."], ["2005-07-04T12:30:45.123+05:30 and more text here", "..."], ["x", null]] as [string, string | null][]) yield { fn: "concat", a, b };
  // String.regionMatches(ignoreCase, ...) (DateTimeFormatterBuilder.StringLiteral.parseInto): ASCII and
  // non-ASCII case pairs (dotted and dotless i, sharp s, final and capital sigma, Kelvin sign, Turkish
  // and Georgian letters), offsets and lengths at and past the bounds, negative ones, and a null other.
  const RM: [string, number, string | null, number, number][] = [
    ["Hello", 0, "hello", 0, 5], ["Hello", 0, "HELLO", 0, 5], ["Hello", 1, "ELL", 0, 3], ["Hello", 1, "ELLO!", 0, 5],
    ["T", 0, "t", 0, 1], ["Z", 0, "z", 0, 1], ["x", 0, "Y", 0, 1], ["\u0130", 0, "i", 0, 1], ["\u0131", 0, "I", 0, 1], ["\u0130", 0, "\u0131", 0, 1],
    ["\u00df", 0, "SS", 0, 1], ["\u00df", 0, "\u1e9e", 0, 1], ["\u03c2", 0, "\u03a3", 0, 1], ["\u03c3", 0, "\u03c2", 0, 1], ["\u212a", 0, "k", 0, 1], ["\u212a", 0, "K", 0, 1],
    ["\u01c5", 0, "\u01c6", 0, 1], ["\u01c5", 0, "\u01c4", 0, 1], ["\u10a0", 0, "\u2d00", 0, 1], ["\u00b5", 0, "\u039c", 0, 1], ["\ud801\udc00", 0, "\ud801\udc28", 0, 2],
    ["abc", 0, "abc", 0, 0], ["abc", 3, "", 0, 0], ["abc", 4, "", 0, 0], ["abc", -1, "abc", 0, 1], ["abc", 0, "abc", -1, 1], ["abc", 0, "abc", 0, -1], ["abc", 5, "abc", 0, -3],
    ["abc", 0, "abc", 0, 4], ["abc", 2, "c", 0, 1], ["abc", 0, "abc", 0, 2147483647], ["abc", 0, "abc", 0, -2147483648], ["abc", 2147483647, "abc", 0, 1], ["abc", 0, null, 0, 1],
  ];
  for (const [s, to, other, oo, len] of RM) {
    const u = (x: string): string => x.replace(/\\u([0-9a-f]{4})/g, (_, h: string) => String.fromCharCode(parseInt(h, 16)));
    for (const ignoreCase of [true, false]) yield { fn: "regionMatches", s: u(s), ignoreCase, to, other: other === null ? null : u(other), oo, len };
  }
  // String.hashCode (UnsupportedDurationField.hashCode hashes the type's name): Joda's field and duration
  // type names, the empty string, long strings that overflow, non-ASCII and a surrogate pair.
  for (const s of ["", "a", "eras", "centuries", "weekyears", "years", "months", "weeks", "days", "halfdays", "hours", "minutes", "seconds", "millis",
    "era", "yearOfEra", "centuryOfEra", "yearOfCentury", "year", "dayOfYear", "monthOfYear", "dayOfMonth", "weekyearOfCentury", "weekyear", "weekOfWeekyear", "dayOfWeek",
    "halfdayOfDay", "hourOfHalfday", "clockhourOfHalfday", "clockhourOfDay", "hourOfDay", "minuteOfDay", "minuteOfHour", "secondOfDay", "secondOfMinute", "millisOfDay", "millisOfSecond",
    "The quick brown fox jumps over the lazy dog, again and again and again", "\u00e9t\u00e9", "\ud801\udc00x", "\uffff\uffff\uffff\uffff\uffff\uffff\uffff"]) {
    yield { fn: "stringHash", s: s.replace(/\\u([0-9a-f]{4})/g, (_, h: string) => String.fromCharCode(parseInt(h, 16))) };
  }
  // Throwable.toString(), getMessage() and the superclass chain of every exception class runtime.ts
  // models that has a (String) constructor, plus UnsupportedOperationException (Joda's unsupported
  // fields), each built with no message (msg null: the no-argument constructor), an empty one and text.
  // MissingResourceException, PatternSyntaxException and URISyntaxException have no (String)
  // constructor and are left out.
  const THROWABLES = ["java.lang.Exception", "java.lang.Error", "java.lang.InternalError", "java.lang.RuntimeException", "java.lang.IllegalArgumentException",
    "java.lang.NumberFormatException", "java.lang.IllegalStateException", "java.lang.IndexOutOfBoundsException", "java.lang.ArrayIndexOutOfBoundsException",
    "java.lang.StringIndexOutOfBoundsException", "java.util.NoSuchElementException", "java.lang.NullPointerException", "java.lang.ArithmeticException",
    "java.lang.ClassCastException", "java.lang.SecurityException", "java.lang.CloneNotSupportedException", "java.lang.InterruptedException",
    "java.io.IOException", "java.io.FileNotFoundException", "java.io.UnsupportedEncodingException", "java.lang.UnsupportedOperationException",
    "java.io.EOFException"];
  for (const cls of THROWABLES) for (const msg of [null, "", "years field is unsupported"]) yield { fn: "throwable", cls, msg };
  // EmptyStackException has no (String) constructor.
  yield { fn: "throwable", cls: "java.util.EmptyStackException", msg: null };
  // java.util.HashMap (Joda's UnsupportedDurationField / DefaultNameProvider caches): the (int)
  // constructor at and below zero; put returning the previous value, get of an absent key, a null key,
  // equal strings that are different objects in Java, and distinct objects (identity keys).
  for (const cap of [-1, 0, 7]) yield { fn: "hashMap", cap, ops: [] };
  yield {
    fn: "hashMap", cap: 7, ops: [
      ["get", "years"], ["put", "years", "a"], ["get", "years"], ["put", "years", "b"], ["get", "years"], ["get", "months"],
      ["put", null, "n"], ["get", null], ["put", null, "m"], ["get", "null"],
      ["put", { o: 0 }, "x"], ["get", { o: 0 }], ["get", { o: 1 }], ["put", { o: 1 }, "y"], ["get", { o: 1 }], ["get", { o: 0 }], ["put", { o: 0 }, "z"], ["get", { o: 0 }],
    ],
  };
  // java.lang.StringBuffer passed between methods (FormatUtils, Joda's printers): both constructors
  // (a null String is a NullPointerException), append(String) with null, append(char) of every kind of unit.
  yield { fn: "stringBuffer", ops: [] };
  yield { fn: "stringBuffer", init: null, ops: [] };
  yield { fn: "stringBuffer", init: "", ops: [["s", "abc"], ["s", null], ["s", ""], ["c", 48], ["c", 45], ["c", 0], ["c", 0xe9], ["c", 0xd801], ["c", 0xdc00], ["c", 0xffff]] };
  yield { fn: "stringBuffer", init: "Invalid format: ", ops: [["c", 34], ["s", "2005-13"], ["c", 34]] };
  // The null text throws in the constructor, before any append (the ops would otherwise see a null buffer).
  yield { fn: "stringBuffer", init: null, ops: [["s", "a"]] };
  // setLength and charAt (XMLDTDValidator's fBuffer): setLength to 0, shorter, the same and longer (padded with
  // U+0000) and negative; charAt at the first and last unit, at the length, at -1, and after the cut and the pad.
  yield { fn: "stringBufferOps", ops: [["s", "ab c"], ["at", 0], ["at", 3], ["at", 4], ["at", -1], ["len", 2], ["str"], ["at", 1], ["at", 2], ["len", 2], ["str"], ["len", 4], ["str"], ["at", 3], ["len", -1], ["str"], ["len", 0], ["str"], ["at", 0], ["c", 32], ["c", 0xd801], ["at", 1], ["str"]] };
  yield { fn: "stringBufferOps", ops: [["length"], ["s", "ab"], ["length"], ["c", 0xd83d], ["c", 0xde00], ["length"], ["len", 1], ["length"], ["len", 5], ["length"], ["len", 0], ["length"]] };
  // Stack.peek: the top, left in place, and EmptyStackException; a Vector's clearing empties it.
  yield { fn: "vector", ops: [["newStack"], ["peek"], ["push", "a"], ["peek"], ["push", null], ["peek"], ["size"], ["pop"], ["peek"], ["size"], ["removeAllElements"], ["peek"]] };
  // Object.hashCode() and System.identityHashCode of fresh objects, under the oracle's -XX:hashCode=2
  // (run-oracle.ts): every one is 1, the value runtime.JAVA_IDENTITY_HASH gives (Joda's
  // PreciseDurationField and ScaledDurationField add their type's identity hash).
  yield { fn: "identityHash", n: 5 };
  // GJLocaleSymbols (Joda's month, weekday, era and AM/PM names): identityHashCode(null), the slot of its
  // fast cache a null Locale takes; the DateFormatSymbols of the two locales the port carries (en_US, the
  // oracle's default, and fr_FR, so the constructor's non-English branch can be replayed); the comparator
  // of its TreeMaps, on case pairs whose Java and JavaScript foldings differ; and the Locale constructor.
  yield { fn: "identityHashNull" };
  for (const [lang, country] of [["en", "US"], ["fr", "FR"]]) yield { fn: "dateFormatSymbols", lang, country };
  const u = (x: string | null): string | null => (x === null ? null : x.replace(/\\u([0-9a-f]{4})/g, (_, h: string) => String.fromCharCode(parseInt(h, 16))));
  const PAIRS: [string | null, string | null][] = [
    ["may", "MAY"], ["May", "may"], ["SEP", "Sep"], ["a", "b"], ["b", "a"], ["abc", "ab"], ["ab", "abc"], ["", ""], ["", "a"],
    ["Apr\\u0131l", "April"], ["Aug\\u017ft", "August"], ["Apr\\u0130l", "April"], ["\\u00df", "SS"], ["\\u00e9", "\\u00c9"],
    ["\\u01c5", "\\u01c6"], ["\\u01c4", "\\u01c6"], ["\\ufb00", "FF"], ["\\u00b5", "\\u039c"], ["\\u212a", "k"], ["i", "I"],
    ["\\u0131", "i"], ["\\u0130", "i"], ["ao\\u00fbt", "AO\\u00dbT"], ["f\\u00e9vr.", "F\\u00c9VR."], ["\\u03c2", "\\u03a3"],
    ["\\ud801\\udc00", "\\ud801\\udc28"], ["a", null], [null, "a"],
  ];
  for (const [a, b] of PAIRS) yield { fn: "caseInsensitive", a: u(a), b: u(b) };
  const LOCALES: [string | null, string, string, string][] = [
    ["en", "US", "en", "US"], ["EN", "us", "en", "US"], ["en", "", "en", "US"], ["", "US", "en", "US"], ["fr", "FR", "fr", "fr"],
    ["he", "IL", "iw", "IL"], ["yi", "", "ji", ""], ["id", "ID", "in", "ID"], ["\\u00c9N", "US", "\\u00e9n", "US"], [null, "US", "en", "US"],
  ];
  for (const [lang, country, lang2, country2] of LOCALES) yield { fn: "locale", lang: u(lang), country: u(country)!, lang2: u(lang2)!, country2: u(country2)! };
  // DataInputStream, as Joda's zone data reader uses it. A modified-UTF-8 string is its two-byte length
  // then its bytes.
  const utf = (...b: number[]) => [b.length >> 8, b.length & 0xff, ...b];
  const DATA: [number[], string[]][] = [
    // Every read at its edges, in one stream.
    [[0x00, 0x01, 0x02, 0x7f, 0x80, 0xff, 0x00, 0xff, 0xff, 0x01, 0x02, 0x80, 0, 0, 0, 0xff, 0xff, 0xff, 0xfe, 0x80, 0, 0, 0, 0, 0, 0, 0, 0x7f, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0, 0, 0, 0, 0, 0, 0, 1],
      ["z", "z", "z", "b", "b", "ub", "ub", "us", "us", "i", "i", "l", "l", "l"]],
    // The stream ends before each read is complete.
    [[], ["z"]], [[], ["b"]], [[], ["ub"]], [[0x12], ["us"]], [[1, 2, 3], ["i"]], [[1, 2, 3, 4, 5, 6, 7], ["l"]],
    [[0x00], ["utf"]], [[0x00, 0x05, 0x61, 0x62, 0x63], ["utf"]], [[0x01, 0x02], ["ub", "ub", "ub"]],
    // Modified UTF-8 that decodes.
    [utf(), ["utf"]], [utf(0x61, 0x62, 0x63), ["utf"]], [utf(0xc3, 0xa9), ["utf"]], [utf(0xe2, 0x82, 0xac), ["utf"]],
    [utf(0xc0, 0x80), ["utf"]], [utf(0x00), ["utf"]], [utf(0xed, 0xa0, 0x80, 0xed, 0xb0, 0x80), ["utf"]],
    [utf(0x61, 0xc3, 0xa9, 0x62, 0xe2, 0x82, 0xac, 0x63), ["utf"]], [utf(0xc3, 0xa9, 0x61), ["utf"]],
    [utf(0xdf, 0xbf, 0xef, 0xbf, 0xbf, 0x7f), ["utf"]],
    [[...utf(0x41, 0x2f, 0x42), ...utf(0x55, 0x54, 0x43), 0x01, 0x02], ["utf", "utf", "us"]],
    // Modified UTF-8 that does not.
    [utf(0xc3, 0x41), ["utf"]], [utf(0xe2, 0x41, 0xac), ["utf"]], [utf(0xe2, 0x82, 0x41), ["utf"]], [utf(0xc3), ["utf"]],
    [utf(0xe2, 0x82), ["utf"]], [utf(0x80), ["utf"]], [utf(0xf0, 0x9f, 0x98, 0x80), ["utf"]], [utf(0x61, 0x80), ["utf"]],
    [utf(0x61, 0xb0, 0x62), ["utf"]], [utf(0x61, 0xc3, 0xa9, 0xff), ["utf"]],
  ];
  for (const [bytes, ops] of DATA) yield { fn: "dataInput", bytes, ops };

  // Arrays, as DateTimeZoneBuilder$PrecalculatedZone uses them: binarySearch over sorted transitions (keys
  // found, between, before the first, after the last, at the long extremes; empty, one, even and odd
  // lengths; duplicates), and equals on each array kind.
  const MIN = "-9223372036854775808";
  const MAX = "9223372036854775807";
  const SORTED: string[][] = [[], ["5"], ["-10", "0", "10", "20"], ["-10", "0", "10", "20", "30"], [MIN, "-1", "0", "1", MAX], ["1", "1", "1"], ["-1830383032000", "1000", "2000000000000"]];
  for (const a of SORTED) {
    const keys = new Set<string>([MIN, MAX, "0", "-11", "-10", "-5", "5", "10", "15", "20", "25", "30", "31", "1", "-1830383032000", "-1830383031999", "2000000000001"]);
    for (const key of keys) yield { fn: "arraysBinarySearch", a, key };
  }
  const EQ: [JdkCase & { fn: "arraysEquals" }][] = [];
  for (const [kind, x, y] of [
    ["J", ["1", MIN, MAX], ["1", MIN, MAX]], ["J", ["1", "2"], ["1", "3"]], ["J", ["1"], ["1", "2"]], ["J", [], []],
    ["I", [1, -2147483648, 2147483647], [1, -2147483648, 2147483647]], ["I", [1, 2], [2, 1]], ["I", [1, 2, 3], [1, 2]], ["I", [], []],
    ["O", ["EST", null, "EDT"], ["EST", null, "EDT"]], ["O", ["EST", null], ["EST", "EDT"]], ["O", [null], [null]], ["O", ["a"], ["A"]], ["O", ["a", "b"], ["a"]],
  ] as ["J" | "I" | "O", (string | number | null)[], (string | number | null)[]][]) {
    EQ.push([{ fn: "arraysEquals", kind, a: x, b: y }]);
  }
  for (const kind of ["J", "I", "O"] as const) {
    const one = kind === "I" ? [7] : ["7"];
    EQ.push([{ fn: "arraysEquals", kind, a: null, b: null }], [{ fn: "arraysEquals", kind, a: null, b: one }], [{ fn: "arraysEquals", kind, a: one, b: null }], [{ fn: "arraysEquals", kind, a: one, b: null, same: true }]);
  }
  for (const [c] of EQ) yield c;
  // Added for phase1/joda-core, after every earlier case: Math.abs(long) at the long edges (Joda's
  // BaseGJChronology checks a year's magnitude with it). Long.MIN_VALUE has no positive counterpart and
  // stays negative.
  for (const a of edges) yield { fn: "long", op: "abs", a, b: "0" };
  // Added for phase1/cts-env, after every earlier case: BufferedReader.readLine (CTSEnvironmentVariable and
  // EnvironmentVariable read a process's first line with it). Each text is read to the null at its end.
  for (const text of ["", "a", "a\r\n", "a\r\nb", "a\rb\nc\r\nd", "\r\n\n\r\r\n", "a\r", "\r", "\n", "\n\r", "x\r\r\ny", "%PATH%\r\n", "C:\\Program Files\\x \r\n", " \t \r\n"]) yield { fn: "readLines", text };
  // Added for phase1/cts-env, after every earlier case: Runtime.exec of a program Windows NT does not have
  // (command.com, which CTSEnvironmentVariable and EnvironmentVariable run when os.name is Windows 95, 98
  // or Me). The IOException's text, which no ADL code reads, is the one the port's exec gives.
  for (const command of ["command.com /c echo %SCORM4ED_TS10ST_HOME%", "command.com /c echo %null%"]) yield { fn: "execMissing", command };
  // Added for phase1/log-formatters, after every earlier case: new File(path).getName() (HTMLMessageFormatter
  // takes an LMS log's file name with it), over Windows path shapes: drives, UNC, both slashes, runs and
  // trailing slashes, colons; and Pattern.split with HTMLMessageFormatter's pattern over suite-shaped names.
  for (const path of ["","a","a.xml","C:","C:\\","C:/","C:a","C:\\a","C:/a/b.xml","C:\\a\\","C:\\a\\\\b","C:\\\\a","\\","/","\\\\","//","\\\\server","\\\\server\\share\\f.xml","//server/share/f.xml","\\a","/a/b","a\\b\\","a//b","a\\/b","/c:/x/y.xml","//c:/x","x:y:z","ab:c\\d","C:\\Program Files (x86)\\ADL\\logs\\2009-04-07_12-30-451-CM-01_DetailedLog.xml","D:/logs/x-API_DetailedLog.xml","logs\\..\\.\\f","f."," C:\\x ","1:\\x","C::\\x","\\\\\\x","a\\\\\\",null]) yield { fn: "fileName", path };
  for (const s of ["","API","x-API_DetailedLog.xml","2009-04-07_12-30-451-CM-01_DetailedLog.xml","x-DDMa_DetailedLog.xml","x-T-01a_DetailedLog.xml","CM-01aCO-02","abc","ABCDEF","x-SX-24ab_SummaryLog.xml","A-1","AB-12abc",null]) yield { fn: "patternSplit", p: "([A-Z]{3})|([A-Z]{1,2})-\\d{2}[a-z]{0,2}", s };
  // Added for phase1/log-formatters: PatternSyntaxException for a quantifier where a term starts (HTMLMessageFormatter
  // compiles pieces of a file name), with valid patterns beside them.
  for (const p of ["*","+","?","*a","+a","?a","a|*","a|+b","(*)","(?:+)","(a|?)","a**","a+*","a*?+","a??*","x|y|?","******************** & <z>","ab(c|*)","a{2}*","a","a*","a+?","(a)*","[*]+","\\*+"]) yield { fn: "patternCompile", p };
  // Added for phase1/log-formatters: paths whose name depends on the normalization (slashes before a drive, a
  // colon past the drive, a UNC start, a root), so each rule of WinNTFileSystem.normalize shows in getName.
  for (const path of ["\\c:x","/c:","\\\\c:","\\c:","//c:","\\/c:x","/c:x","a\\\\","\\\\\\\\x","c:\\\\","c:/","\\\\x\\","//","/\\","\\a:","ab\\\\:x"]) yield { fn: "fileName", path };
  // Added for phase1/log-formatters: the normalized path itself (File.getPath), so each rule of
  // WinNTFileSystem.normalize is held directly, not only where it changes getName.
  for (const path of ["\\\\\\c:","\\\\\\c:x","\\\\/c:","a/\\\\c:"]) yield { fn: "fileName", path };
  for (const path of ["","a","a.xml","C:","C:\\","C:/","C:a","C:\\a","C:/a/b.xml","C:\\a\\","C:\\a\\\\b","C:\\\\a","\\","/","\\\\","//","\\\\server","\\\\server\\share\\f.xml","//server/share/f.xml","\\a","/a/b","a\\b\\","a//b","a\\/b","/c:/x/y.xml","//c:/x","x:y:z","ab:c\\d","C:\\Program Files (x86)\\ADL\\logs\\2009-04-07_12-30-451-CM-01_DetailedLog.xml","D:/logs/x-API_DetailedLog.xml","logs\\..\\.\\f","f."," C:\\x ","1:\\x","C::\\x","\\\\\\x","a\\\\\\",null,"\\c:x","/c:","\\\\c:","\\c:","//c:","\\/c:x","/c:x","a\\\\","\\\\\\\\x","c:\\\\","c:/","\\\\x\\","//","/\\","\\a:","ab\\\\:x","\\\\\\c:","\\\\\\c:x","\\\\/c:","a/\\\\c:"]) yield { fn: "filePath", path };
  // Added for phase1/log-formatters: HTMLMessageFormatter type 24's naming chain over the names LogFileGenerator
  // writes (stamp "yyyy-MM-dd_kk.mm.ssS", one-, two- and three-digit milliseconds), one ID of each package group.
  for (const path of ["C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_24.05.097-CM-01\\2009-04-07_24.05.097-CM-01_DetailedLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_24.05.097-CM-01\\2009-04-07_24.05.097-CM-01_SummaryLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_24.05.097-CO-23\\2009-04-07_24.05.097-CO-23_DetailedLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_24.05.097-CO-23\\2009-04-07_24.05.097-CO-23_SummaryLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_24.05.097-CT-07\\2009-04-07_24.05.097-CT-07_DetailedLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_24.05.097-CT-07\\2009-04-07_24.05.097-CT-07_SummaryLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_24.05.097-MS-03\\2009-04-07_24.05.097-MS-03_DetailedLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_24.05.097-MS-03\\2009-04-07_24.05.097-MS-03_SummaryLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_24.05.097-OB-12\\2009-04-07_24.05.097-OB-12_DetailedLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_24.05.097-OB-12\\2009-04-07_24.05.097-OB-12_SummaryLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_24.05.097-OB-12a\\2009-04-07_24.05.097-OB-12a_DetailedLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_24.05.097-OB-12a\\2009-04-07_24.05.097-OB-12a_SummaryLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_24.05.097-RU-04ab\\2009-04-07_24.05.097-RU-04ab_DetailedLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_24.05.097-RU-04ab\\2009-04-07_24.05.097-RU-04ab_SummaryLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_24.05.097-SX-24\\2009-04-07_24.05.097-SX-24_DetailedLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_24.05.097-SX-24\\2009-04-07_24.05.097-SX-24_SummaryLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_24.05.097-T-01\\2009-04-07_24.05.097-T-01_DetailedLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_24.05.097-T-01\\2009-04-07_24.05.097-T-01_SummaryLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_24.05.097-T-02\\2009-04-07_24.05.097-T-02_DetailedLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_24.05.097-T-02\\2009-04-07_24.05.097-T-02_SummaryLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_24.05.097-API\\2009-04-07_24.05.097-API_DetailedLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_24.05.097-API\\2009-04-07_24.05.097-API_SummaryLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_24.05.097-DMI\\2009-04-07_24.05.097-DMI_DetailedLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_24.05.097-DMI\\2009-04-07_24.05.097-DMI_SummaryLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_24.05.097-DMB\\2009-04-07_24.05.097-DMB_DetailedLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_24.05.097-DMB\\2009-04-07_24.05.097-DMB_SummaryLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_24.05.097-DDMa\\2009-04-07_24.05.097-DDMa_DetailedLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_24.05.097-DDMa\\2009-04-07_24.05.097-DDMa_SummaryLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_24.05.097-DDMb\\2009-04-07_24.05.097-DDMb_DetailedLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_24.05.097-DDMb\\2009-04-07_24.05.097-DDMb_SummaryLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_01.30.4551-CM-01\\2009-04-07_01.30.4551-CM-01_DetailedLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_01.30.4551-CM-01\\2009-04-07_01.30.4551-CM-01_SummaryLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_01.30.4551-CO-23\\2009-04-07_01.30.4551-CO-23_DetailedLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_01.30.4551-CO-23\\2009-04-07_01.30.4551-CO-23_SummaryLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_01.30.4551-CT-07\\2009-04-07_01.30.4551-CT-07_DetailedLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_01.30.4551-CT-07\\2009-04-07_01.30.4551-CT-07_SummaryLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_01.30.4551-MS-03\\2009-04-07_01.30.4551-MS-03_DetailedLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_01.30.4551-MS-03\\2009-04-07_01.30.4551-MS-03_SummaryLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_01.30.4551-OB-12\\2009-04-07_01.30.4551-OB-12_DetailedLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_01.30.4551-OB-12\\2009-04-07_01.30.4551-OB-12_SummaryLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_01.30.4551-OB-12a\\2009-04-07_01.30.4551-OB-12a_DetailedLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_01.30.4551-OB-12a\\2009-04-07_01.30.4551-OB-12a_SummaryLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_01.30.4551-RU-04ab\\2009-04-07_01.30.4551-RU-04ab_DetailedLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_01.30.4551-RU-04ab\\2009-04-07_01.30.4551-RU-04ab_SummaryLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_01.30.4551-SX-24\\2009-04-07_01.30.4551-SX-24_DetailedLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_01.30.4551-SX-24\\2009-04-07_01.30.4551-SX-24_SummaryLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_01.30.4551-T-01\\2009-04-07_01.30.4551-T-01_DetailedLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_01.30.4551-T-01\\2009-04-07_01.30.4551-T-01_SummaryLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_01.30.4551-T-02\\2009-04-07_01.30.4551-T-02_DetailedLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_01.30.4551-T-02\\2009-04-07_01.30.4551-T-02_SummaryLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_01.30.4551-API\\2009-04-07_01.30.4551-API_DetailedLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_01.30.4551-API\\2009-04-07_01.30.4551-API_SummaryLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_01.30.4551-DMI\\2009-04-07_01.30.4551-DMI_DetailedLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_01.30.4551-DMI\\2009-04-07_01.30.4551-DMI_SummaryLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_01.30.4551-DMB\\2009-04-07_01.30.4551-DMB_DetailedLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_01.30.4551-DMB\\2009-04-07_01.30.4551-DMB_SummaryLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_01.30.4551-DDMa\\2009-04-07_01.30.4551-DDMa_DetailedLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_01.30.4551-DDMa\\2009-04-07_01.30.4551-DDMa_SummaryLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_01.30.4551-DDMb\\2009-04-07_01.30.4551-DDMb_DetailedLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2009-04-07_01.30.4551-DDMb\\2009-04-07_01.30.4551-DDMb_SummaryLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2012-12-31_13.59.59999-CM-01\\2012-12-31_13.59.59999-CM-01_DetailedLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2012-12-31_13.59.59999-CM-01\\2012-12-31_13.59.59999-CM-01_SummaryLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2012-12-31_13.59.59999-CO-23\\2012-12-31_13.59.59999-CO-23_DetailedLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2012-12-31_13.59.59999-CO-23\\2012-12-31_13.59.59999-CO-23_SummaryLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2012-12-31_13.59.59999-CT-07\\2012-12-31_13.59.59999-CT-07_DetailedLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2012-12-31_13.59.59999-CT-07\\2012-12-31_13.59.59999-CT-07_SummaryLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2012-12-31_13.59.59999-MS-03\\2012-12-31_13.59.59999-MS-03_DetailedLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2012-12-31_13.59.59999-MS-03\\2012-12-31_13.59.59999-MS-03_SummaryLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2012-12-31_13.59.59999-OB-12\\2012-12-31_13.59.59999-OB-12_DetailedLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2012-12-31_13.59.59999-OB-12\\2012-12-31_13.59.59999-OB-12_SummaryLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2012-12-31_13.59.59999-OB-12a\\2012-12-31_13.59.59999-OB-12a_DetailedLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2012-12-31_13.59.59999-OB-12a\\2012-12-31_13.59.59999-OB-12a_SummaryLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2012-12-31_13.59.59999-RU-04ab\\2012-12-31_13.59.59999-RU-04ab_DetailedLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2012-12-31_13.59.59999-RU-04ab\\2012-12-31_13.59.59999-RU-04ab_SummaryLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2012-12-31_13.59.59999-SX-24\\2012-12-31_13.59.59999-SX-24_DetailedLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2012-12-31_13.59.59999-SX-24\\2012-12-31_13.59.59999-SX-24_SummaryLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2012-12-31_13.59.59999-T-01\\2012-12-31_13.59.59999-T-01_DetailedLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2012-12-31_13.59.59999-T-01\\2012-12-31_13.59.59999-T-01_SummaryLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2012-12-31_13.59.59999-T-02\\2012-12-31_13.59.59999-T-02_DetailedLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2012-12-31_13.59.59999-T-02\\2012-12-31_13.59.59999-T-02_SummaryLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2012-12-31_13.59.59999-API\\2012-12-31_13.59.59999-API_DetailedLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2012-12-31_13.59.59999-API\\2012-12-31_13.59.59999-API_SummaryLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2012-12-31_13.59.59999-DMI\\2012-12-31_13.59.59999-DMI_DetailedLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2012-12-31_13.59.59999-DMI\\2012-12-31_13.59.59999-DMI_SummaryLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2012-12-31_13.59.59999-DMB\\2012-12-31_13.59.59999-DMB_DetailedLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2012-12-31_13.59.59999-DMB\\2012-12-31_13.59.59999-DMB_SummaryLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2012-12-31_13.59.59999-DDMa\\2012-12-31_13.59.59999-DDMa_DetailedLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2012-12-31_13.59.59999-DDMa\\2012-12-31_13.59.59999-DDMa_SummaryLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2012-12-31_13.59.59999-DDMb\\2012-12-31_13.59.59999-DDMb_DetailedLog.xml","C:\\ADL\\TestSuite\\Logs\\LMS\\2012-12-31_13.59.59999-DDMb\\2012-12-31_13.59.59999-DDMb_SummaryLog.xml"]) yield { fn: "lmsLinkName", p: "([A-Z]{3})|([A-Z]{1,2})-\\d{2}[a-z]{0,2}", path };
  // Added for phase1/detailed-log-writer: OutputStreamWriter(ByteArrayOutputStream, "UTF-16"), the bytes the stream
  // holds after each operation (the byte mark, the 8192-byte buffer, surrogates split across writes or left at
  // close, use after close), and FileOutputStream(String)'s exceptions for paths that open nothing.
  for (const ops of [[["w","ab"],["f"],["w","c"],["f"],["c"]],[["c"]],[["w",""],["f"],["c"]],[["w",""],["c"]],[["f"],["w","a"],["c"]],[["w","a"],["c"],["w","b"]],[["w","a"],["c"],["f"]],[["w","a"],["c"],["c"]],[["w",null]],[["w","\udc00"],["f"]],[["w","a\ud800b"],["f"]],[["w","a\ud83d"],["f"],["w","\ude00b"],["f"]],[["w","a\ud800"],["c"]],[["w","\ud800"],["f"],["c"]],[["w","\ud800"],["w","x"],["f"]],[["w","\ud800"],["w","\ud800"],["f"],["c"]],[["w","\ud800"],["w",""],["f"],["w","\udc00"],["f"]],[["w","😀"],["f"]],[["w","\udc00𐀀\ud800"],["c"]],[["w","é中￿﻿"],["f"]],[["r","a",4095],["w","b"],["f"]],[["r","a",4094],["w","😀"],["f"]],[["r","a",4094],["w","\ud83d"],["w","\ude00"],["f"]],[["r","a",4093],["w","\ud800"],["f"],["c"]],[["r","a",5000],["f"]],[["r","a",8200],["w","b"],["c"]],[["w","a"],["r","b",4095],["f"]],[["r","a",4096],["w",""],["f"]]]) yield { fn: "osw", ops };
  for (const ops of [[["r","a",4095],["f"]],[["r","a",4095],["w",""],["f"]],[["w","a"],["r","b",4094],["f"]],[["w","ab"],["r","b",4094],["f"]],[["r","a",8191],["f"]],[["r","a",4094],["w","bc"],["f"]],[["r","a",4094],["w","b"],["w","c"],["f"]],[["r","a",4095],["w","\ud800"],["f"],["c"]],[["r","a",4094],["w","b\ud800"],["f"],["w","\udc00"],["f"]],[["r","a",4093],["w","😀"],["f"]]]) yield { fn: "osw", ops };
  for (const path of ["zz-port-missing\\a.xml","zz-port-missing/a.xml","zz-port-missing\\\\a.xml","zz-port-missing//a.xml",".","..","","a\u0000b",null,"?.xml","a*b.xml","C:\\zz-port-missing\\x\\a.xml","\\\\zz-port-no-such-server\\share\\a.xml"]) yield { fn: "fosOpen", path };
  for (const ops of [["w", "c", "w"], ["c", "f", "c"], ["e", "w", "c", "c", "e", "w", "f"]]) yield { fn: "fosClosed", ops };
  // A held high surrogate, then a write starting with another high surrogate and going on.
  for (const ops of [[["w", "\ud800"], ["w", "\ud800x"], ["f"], ["c"]], [["w", "a\ud83d"], ["w", "\ud83d\ude00b"], ["f"]], [["w", "\ud800"], ["w", "\ud800\ud800\udc00"], ["f"], ["c"]]]) yield { fn: "osw", ops };
  for (const [out, cs] of [[true, "UTF-16"], [true, null], [false, "UTF-16"], [false, null]] as const) yield { fn: "oswNew", out, cs };
  // Added for phase1/launch-info, after every earlier case. decodeHandler: Character.isUpperCase(char) and
  // isLowerCase(char) for every char (encodeObjectiveID), and Character.digit(char, 16) for every char
  // (Integer.parseInt(s, 16) on the two chars after a "%").
  for (const which of ["isCase", "digit16"] as const) yield { fn: "caseTable", which };
  // new String(bytes, cs): decodeHandler and LogFileGenerator.encode decode what getBytes gave; the decoder
  // itself over byte orders, marks, surrogates and odd lengths. Then the name and null checks.
  const BYTES: number[][] = [
    [], [0x61], [0xfe], [0xfe, 0xff], [0xff, 0xfe], [0xfe, 0xff, 0, 0x61], [0xff, 0xfe, 0x61, 0], [0, 0x61, 0, 0x62], [0x61, 0],
    [0xfe, 0xff, 0xfe, 0xff], [0xfe, 0xff, 0xff, 0xfe], [0xff, 0xfe, 0xff, 0xfe], [0xff, 0xfe, 0xfe, 0xff], [0xd8, 0, 0xdc, 0],
    [0xd8, 0], [0xd8, 0, 0], [0xd8, 0, 0xdc], [0xd8, 0, 0, 0x61], [0xd8, 0, 0xd8, 0, 0xdc, 0], [0xdc, 0, 0, 0x61], [0, 0x61, 0xd8],
    [0xfe, 0xff, 0xd8], [0xff, 0xfe, 0, 0xd8, 0, 0xdc], [0xff, 0xfe, 0, 0xd8, 0x61, 0], [0xff, 0xfe, 0x61], [0xfe, 0xff, 0xdb, 0xff, 0xdf, 0xff],
    [0xff, 0xff], [0, 0], [0xfe, 0xff, 0, 0x25, 0, 0x32, 0, 0x30], [0xfe, 0xff, 0xff, 0xfd], [0xd8, 0x3d, 0xde, 0, 0, 0x7a],
  ];
  for (const cs of ["UTF-16", "UTF-16BE"]) for (const bytes of BYTES) yield { fn: "newString", bytes, cs };
  for (const [bytes, cs] of [
    [null, "UTF-16"], [[], null], [[0, 0x61], null], [null, null], [[], ""], [[0, 0x61], ""], [[], "bogus"], [[0, 0x61], "utf16"],
    [[0, 0x61], "UNICODE"], [[0, 0x61], "x-utf-16be"], [[0, 0x61], "unicodebigunmarked"], [[0, 0x61], "ISO-10646-UCS-2"],
  ] as [number[] | null, string | null][]) {
    yield { fn: "newString", bytes, cs };
  }
  // Integer.parseInt(s, 16) over what decodeHandler hands it (two chars after "%", lowercased), with the
  // sign, overflow and radix checks.
  for (const s of [
    "0", "f", "F", "ff", "FF", "2f", "7fffffff", "80000000", "-80000000", "-80000001", "ffffffff", "+7f", "+", "-", "", "g", "1g",
    "０", "ｆ", "Ｆ", "٣", "1 ", " 1", "-0", "+0", "00ff", "%2", "2%", "z", "ｚ", "٣٣", "-ｆ", "+-1", "--1", "7ffffff0", "-7ffffff0", null,
  ]) {
    yield { fn: "parseIntRadix", s, radix: 16 };
  }
  for (const [s, radix] of [["101", 2], ["2", 2], ["zz", 36], ["ZZ", 36], ["1", 1], ["1", 37], ["1", 0], ["1", -16], [null, 1], ["+1", 10], ["2147483647", 10], ["2147483648", 10], ["-2147483648", 10], ["-2147483649", 10], ["1y2p0ij32e8e7", 36], ["-1y2p0ij32e8e8", 36], ["zik0zj", 36], ["-zik0zk", 36], ["zik0zk", 36]] as [string | null, number][]) {
    yield { fn: "parseIntRadix", s, radix };
  }
  // ArrayList's iterator (LaunchInfo's for-each loops): the end, an add after the iterator was made.
  for (const ops of [
    [["add", "a"], ["add", "b"], ["it"], ["hasNext"], ["next"], ["hasNext"], ["next"], ["hasNext"], ["next"]],
    [["it"], ["hasNext"], ["next"]],
    [["add", "a"], ["it"], ["add", "b"], ["hasNext"], ["next"]],
    [["add", "a"], ["it"], ["next"], ["add", "b"], ["hasNext"], ["next"]],
    [["add", "a"], ["it"], ["next"], ["it"], ["next"], ["next"]],
  ] as [string, ...string[]][][]) {
    yield { fn: "arrayListIter", ops };
  }
  for (const msg of [null, "", "years field is unsupported"]) yield { fn: "throwable", cls: "java.util.ConcurrentModificationException", msg };
  // ArrayList.toString() (the oracle records LaunchInfo.getSCOList's list by it).
  for (const ops of [[["str"]], [["add", "a"], ["str"], ["add", ""], ["add", "b c"], ["str"]]] as [string, ...string[]][][]) yield { fn: "arrayListIter", ops };
  // A null element, and the list as its own element (AbstractCollection.toString's two special cases).
  for (const ops of [[["null"], ["str"]], [["add", "a"], ["self"], ["null"], ["str"]], [["self"], ["str"]]] as [string, ...string[]][][]) yield { fn: "arrayListIter", ops };
  // The clock (src/java/Date.ts): new Date() reads the pinned clock (oracle/agent/ClockAgent.java), new Date(long)
  // keeps any long; both through getTime(). Before the epoch, 2^53 and beyond, and the long range's ends.
  for (const ms of ["0", "-1", "1234567890123", "1700000000007", "9007199254740993", "9223372036854775807", "-9223372036854775808"]) {
    yield { fn: "clock", read: "now", ms };
    yield { fn: "clock", read: "long", ms };
  }
  yield* formatCases();
  yield* fileCases();
  yield* loggingCases();
  yield* logFileGeneratorCases();
  yield* linkedListIteratorCases();
  yield* hashOrderCases();
  // An array put through string conversion (LmsDetailedLogWriter.run() prints its OutputStreamWriter[]): the
  // array class's name and the identity hash, the same for every length; null as "null".
  for (const [cls, length] of [["java.io.OutputStreamWriter", 2], ["java.io.OutputStreamWriter", 0], ["java.lang.String", 1], ["java.io.OutputStreamWriter", null]] as const) {
    yield { fn: "arrayString", cls, length };
  }
  yield* calendarSecondCases();
  yield* charIoCases();
  yield* logAppletCases();
  yield* charsCases();
  yield* messageFormatCases();
  yield* printWriterCases();
  yield* everyZoneCases();
}

/**
 * Added for phase2/xerces-xml-message-formatter (#100), after every earlier case: MessageFormat.format as
 * src/java/MessageFormat.ts gives it to XMLMessageFormatter. First the pattern grammar at its edges (quotes
 * in and out of elements, braces unmatched and nested, index texts Integer.parseInt takes and refuses,
 * arguments missing, null, a StringBuffer, and texts that look like patterns), then every value of
 * XMLMessages.properties with five arguments, with none, and with a null array: the three ways
 * XMLMessageFormatter can reach it. Patterns with a format type are left out: the port refuses them.
 */
function* messageFormatCases(): Generator<JdkCase> {
  const three = ["A", "B", "C"];
  const edges = [
    "", "plain", "{0}", "{1}{0}", "x{0}y{0}z", "{3}", "{0}{1}{2}{3}{4}",
    "'", "abc'", "'{0}'", "''{0}''", "'''{0}'''", "a''b", "'a''b'", "it''s {0}", "'{'0}", "{0}'", "'{0}", "{0}'{1}",
    "'{'{0}'}'", "''", "''''", "'''",
    "{0''}", "{'0'}", "{0'}'}", "{0,'x}",
    "{0,}", "{0, }", "{0,,}", "{0,,x,y}", "{0,,{x}}",
    "}", "a}b", "{0}}", "{", "{0", "x{0,y", "{0{", "{0{}", "{0{}}", "a{0{b",
    "{}", "{ 0}", "{0 }", "{00}", "{+1}", "{-1}", "{-0}", "{2147483647}", "{2147483648}", "{-2147483648}",
    "{9999}", "{10000}", "{0}{10000}", "{99999999999}", "{0x1}", "{1.0}", "{\u0661}", "{\uff10}", "{\u0662\u0660}",
  ];
  for (const pattern of edges) yield { fn: "messageFormat", pattern, args: three };
  yield { fn: "messageFormat", pattern: null, args: three };
  for (const args of [null, [], [null], [{ sb: "buffered" }], ["x'{1}}", "y"], [null, { sb: "" }, ""]]) {
    yield { fn: "messageFormat", pattern: "<{0}|{1}|{0}>", args };
  }
  // Every XMLMessages value, in file order: as formatMessage with arguments, with an empty array, and as
  // MessageFormat sees a null array (formatMessage itself does not format then).
  const five = ["a0'{1}", "a1", "a2}", "a3''", "a4"];
  for (const value of parseProperties(carriedLatin1(x2)).values()) {
    yield { fn: "messageFormat", pattern: value, args: five };
    yield { fn: "messageFormat", pattern: value, args: [] };
    yield { fn: "messageFormat", pattern: value, args: null };
  }
}

/**
 * Added for phase2/xerces-strings (#97), after every earlier case: char and char[] as src/java/chars.ts gives
 * them to Xerces. Each op at its bounds: a negative or past-the-end index, an empty range, a range one past
 * either array, a negative length, null arrays, and copies within one array that overlap forward and back.
 */
function* charsCases(): Generator<JdkCase> {
  for (const n of [0, 3, -1]) yield { fn: "chars", op: "newArray", n };
  for (const i of [-1, 0, 2, 3, 4, 5]) yield { fn: "chars", op: "charAt", s: "a\u00e9\ud800\udc00z", i };
  for (const [b, e, dst, db] of [
    [0, 5, "......", 0], [1, 3, "......", 4], [0, 5, "......", 1], [0, 5, "......", 2], [2, 2, "..", 2], [2, 2, "..", 3],
    [-1, 2, "......", 0], [0, 6, "......", 0], [-1, 6, "......", 0], [3, 2, "......", 0], [0, 2, "......", -1], [0, 2, null, 0],
  ] as const) {
    yield { fn: "chars", op: "getChars", s: "hello", b, e, dst, db };
  }
  for (const [src, sp, dst, dp, n] of [
    ["abcdef", 0, "......", 0, 6], ["abcdef", 1, "......", 2, 3], ["abcdef", 6, "......", 6, 0], ["abcdef", 0, "same", 2, 4],
    ["abcdef", 2, "same", 0, 4], ["abcdef", -1, "......", 0, 1], ["abcdef", 0, "......", -1, 1], ["abcdef", 0, "......", 0, -1],
    ["abcdef", 3, "......", 0, 4], ["abcdef", 0, "......", 3, 4], [null, 0, "......", 0, 1], ["abcdef", 0, null, 0, 1],
    ["abcdef", 7, "......", 0, 0],
  ] as const) {
    yield { fn: "chars", op: "arraycopy", src, sp, dst, dp, n };
  }
  yield { fn: "chars", op: "newString", a: "a\u00e9\ud800\udc00z" };
  yield { fn: "chars", op: "newString", a: "" };
  yield { fn: "chars", op: "newString", a: null };
  for (const [off, n] of [[0, 3], [1, 1], [3, 0], [4, 0], [-1, 0], [0, -1], [2, 2], [0, 0], [1, 2147483647], [2147483647, 1]] as const) {
    yield { fn: "chars", op: "newString", a: "abc", off, n };
  }
  yield { fn: "chars", op: "newString", a: null, off: 0, n: 0 };
  yield { fn: "chars", op: "newString", a: null, off: 0, n: 1 };
  yield { fn: "chars", op: "newString", a: null, off: -1, n: 1 };
  // irem (src/java/runtime.ts javaIntRem; SymbolTable's hash % fTableSize): a zero divisor, both signs, and
  // Integer.MIN_VALUE % -1, which is 0 (JavaScript's % gives -0 there).
  const ints = ["-2147483648", "-2147483647", "-101", "-7", "-1", "0", "1", "7", "101", "2039", "2147483647"];
  for (const a of ints) for (const b of ints) yield { fn: "long", op: "irem", a, b };
  // Added for phase2/chars-long (#98): chars.ts builds a string in slices of 8192 code units, so a text of
  // 16,389 crosses two slice boundaries, whole and from offset 5. Every seventh unit is a CJK ideograph, the
  // rest printable ASCII, so a unit lost, doubled or moved at a boundary changes the result.
  const long = Array.from({ length: 16389 }, (_, k) => String.fromCharCode(k % 7 === 0 ? 0x4e00 + (k % 512) : 0x21 + ((k * 31) % 94))).join("");
  yield { fn: "chars", op: "newString", a: long };
  yield { fn: "chars", op: "newString", a: long, off: 5, n: 16384 };
  // Added for phase2/xerces-resources (#99): each bundle the Xerces slice can open, whole, parsed by Java 8's
  // Properties.load and by properties.ts, key for key and value for value.
  for (const r of XERCES_BUNDLES) yield { fn: "properties", text: carriedLatin1(r) };
}

/**
 * Added for phase2/log-applet-shims, after every earlier case: the JDK members LogManagerInterfaceApplet's
 * PrivilegedSaveLog runs on a file (java.io.File.getAbsolutePath, FileWriter.write(String) and close()).
 * getAbsolutePath under several user.dir values: drive-absolute, UNC, relative, drive-relative and
 * directory-relative paths on the user path's own drive, with "/" and doubled separators normalized. A
 * directory-relative path on another drive (and any with a UNC user path) is left out: Java asks Windows for
 * that drive's working folder, which the port refuses (src/java/io.ts). Then FileWriter written directly,
 * with no BufferedWriter, as the save does: the byte buffer's edges, surrogates held across writes and at
 * close, the closed writer, and write(null), which the save reaches when the page never gave the log's
 * content (the file is made, empty, and left open).
 */
function* logAppletCases(): Generator<JdkCase> {
  const anyDrive = ["", "a", "a\\b", "a/b/", "a\\\\b", ".", "..", "\\a", "/a", "\\", "C:\\a", "C:/a", "c:\\a", "\\\\server\\share\\f", "//server/share/f", "TestLog_12_8_1059"];
  const onC = ["C:", "C:a", "C:a\\b", "C:..", "C:/a"];
  for (const userDir of ["C:\\ADL\\SCORM_2004_4th_Ed_TS_V1.0_ST", "C:\\", "C:\\x\\", "C:/a//b/", "C:"]) {
    for (const path of [...anyDrive, ...(userDir === "C:" ? [] : onC)]) yield { fn: "fileAbsolute", userDir, path };
  }
  for (const userDir of ["c:\\low", "\\\\server\\share\\dir", "\\\\server\\share\\"]) {
    for (const path of [...anyDrive, ...(userDir === "c:\\low" ? ["c:", "c:a"] : [])]) yield { fn: "fileAbsolute", userDir, path };
  }
  const T = "${T}";
  const f = T + "\\log.htm";
  // Written and closed; nothing reaches the file before close; "" still checks the stream; the closed writer;
  // write(null) is a NullPointerException even then.
  yield { fn: "charIo", ops: [["fw", "w", f], ["write", "w", "hello", 1], ["bytes", f], ["write", "w", "", 1], ["close", "w"], ["bytes", f], ["close", "w"], ["write", "w", "z", 1], ["write", "w", "", 1], ["write", "w", null, 1], ["bytes", f]] };
  // The save with no content: the file is made empty, write(null) throws, nothing closes it.
  yield { fn: "charIo", ops: [["put", f, [[[97, 98], 1]]], ["fw", "w", f], ["write", "w", null, 1], ["bytes", f], ["write", "w", "after", 1], ["close", "w"], ["bytes", f]] };
  // The 8192-byte buffer: full but not written, then written when the next character does not fit; a long write.
  yield { fn: "charIo", ops: [["fw", "w", f], ["write", "w", "a", 8192], ["bytes", f], ["write", "w", "b", 1], ["bytes", f], ["close", "w"], ["bytes", f]] };
  for (const ch of ["\u00e9", "\u20ac", "\ud83d\ude00"]) {
    yield { fn: "charIo", ops: [["fw", "w", f], ["write", "w", "a", 8191], ["write", "w", ch, 1], ["bytes", f], ["close", "w"], ["bytes", f]] };
  }
  yield { fn: "charIo", ops: [["fw", "w", f], ["write", "w", "0123456789", 2000], ["bytes", f], ["close", "w"], ["bytes", f]] };
  // Surrogates: a pair split across two writes, a high one held at close, a high one before a non-low, lone low.
  yield { fn: "charIo", ops: [["fw", "w", f], ["write", "w", "\ud83d", 1], ["write", "w", "\ude00", 1], ["write", "w", "\ud83d", 1], ["write", "w", "b", 1], ["write", "w", "\udc00", 1], ["write", "w", "\ud83d", 1], ["close", "w"], ["bytes", f]] };
}

/**
 * Added for phase1/scorte-driver-shims, after every earlier case: the character I/O SCORTEDriver's
 * PrivilegedFileOutput and PrivilegedFileInput run (src/java/chario.ts, and readLine / ready / close of
 * src/java/process.ts JavaBufferedReader), in the default charset, UTF-8. What reaches the file between
 * operations shows the two write buffers (8192 chars, 8192 bytes) and a chunk that ends short when a
 * character's bytes do not fit; surrogates split across the char buffer's edge, lone, and held at close;
 * reading with ready() across line endings, the reader's 8192-char edge and malformed bytes; the closed
 * states; the missing file and folder; null arguments. Then the decoder over malformed and truncated
 * sequences, each at the end of input and followed by "Z".
 */
function* charIoCases(): Generator<JdkCase> {
  // Vector(int) (SCORTEDriver's new Vector(12)): an empty Vector of any capacity, and the negative one refused.
  yield { fn: "vector", ops: [["newCap", 12], ["size"], ["add", "a"], ["get", 0], ["size"], ["newCap", 0], ["size"], ["add", "b"], ["size"], ["newCap", -1], ["size"]] };
  // Xerces's DOM: Vector(int, int), whose increment may be anything; ensureCapacity, which changes nothing a caller
  // sees; and clone, a Vector of its own with the same elements (cloneThenAdd changes the first one after copying).
  yield { fn: "vector", ops: [["newCap2", 5, 10], ["size"], ["add", "a"], ["get", 0], ["newCap2", 0, 0], ["add", "b"], ["size"], ["newCap2", 1, -3], ["add", "c"], ["add", "d"], ["size"], ["newCap2", -1, 10], ["size"]] };
  yield { fn: "vector", ops: [["ensureCapacity", 50], ["size"], ["add", "a"], ["ensureCapacity", 0], ["ensureCapacity", -1], ["size"], ["get", 0], ["get", 1]] };
  yield { fn: "vector", ops: [["setSize", 2], ["size"], ["get", 1], ["set", 0, "a"], ["setSize", 1], ["size"], ["get", 0], ["setSize", 0], ["size"], ["setSize", -1], ["add", "b"], ["add", "c"], ["setSize", -2], ["size"], ["get", 0], ["setSize", -1], ["size"]] };
  yield { fn: "vector", ops: [["cloneThenAdd", "x"], ["size"], ["add", "a"], ["addElement", null], ["cloneThenAdd", "x"], ["size"], ["get", 0], ["get", 1], ["contains", "x"], ["newStack"], ["push", "s"], ["cloneThenAdd", "x"], ["size"], ["pop"], ["pop"]] };
  const T = "${T}";
  const p = (...names: string[]): string => T + "\\" + names.join("\\");
  const f = p("a.txt");
  const writer: CharIoOp[] = [["fw", "w", f], ["bw", "b", "w"]];
  // Writing: nothing reaches the file before close, then all; a second close; the closed writer.
  yield { fn: "charIo", ops: [["fw", "w", f], ["bytes", f], ["bw", "b", "w"], ["write", "b", "hello", 1], ["bytes", f], ["newLine", "b"], ["write", "b", "x\u00e9\u20ac\ud83d\ude00", 1], ["bytes", f], ["close", "b"], ["bytes", f], ["close", "b"], ["write", "b", "z", 1], ["newLine", "b"], ["close", "w"], ["write", "b", null, 1], ["str", f]] };
  // An existing file is truncated by the FileWriter's open; the empty write and the empty file.
  yield { fn: "charIo", ops: [["put", f, [[[97, 98, 99], 1]]], ["fw", "w", f], ["bytes", f], ["bw", "b", "w"], ["write", "b", "", 1], ["close", "b"], ["bytes", f]] };
  // The char buffer: 8192 chars pass to the encoder, whose 8192-byte buffer is full but not yet written.
  yield { fn: "charIo", ops: [...writer, ["write", "b", "a", 8191], ["bytes", f], ["write", "b", "a", 1], ["bytes", f], ["write", "b", "b", 1], ["bytes", f], ["write", "b", "c", 8191], ["bytes", f], ["write", "b", "d", 1], ["bytes", f], ["close", "b"], ["bytes", f]] };
  // A character whose bytes do not fit the byte buffer's end: the chunk written ends short.
  for (const ch of ["\u00e9", "\u20ac", "\ud83d\ude00"]) {
    yield { fn: "charIo", ops: [...writer, ["write", "b", "a", 8191], ["write", "b", ch, 1], ["write", "b", "z", 8190], ["bytes", f], ["write", "b", "y", 8192], ["bytes", f], ["close", "b"], ["bytes", f]] };
  }
  // One write longer than the char buffer (BufferedWriter copies it in 8192-char pieces).
  yield { fn: "charIo", ops: [...writer, ["write", "b", "0123456789", 2000], ["bytes", f], ["close", "b"], ["bytes", f]] };
  // The FileWriter closed under an open BufferedWriter: the buffer's next pass and its close fail, and the
  // chars stay; a second close does nothing.
  yield { fn: "charIo", ops: [...writer, ["write", "b", "x", 1], ["close", "w"], ["bytes", f], ["write", "b", "y", 1], ["write", "b", "z", 8192], ["write", "b", "w", 1], ["close", "b"], ["close", "b"], ["bytes", f]] };
  // Surrogates: a pair split by the char buffer's edge, a high one there followed by a non-low and by
  // close, lone ones, a high one before another high one, at the start of a write.
  for (const [a, b] of [["\ud83d", "\ude00"], ["\ud83d", "b"], ["\ud83d", "\ud83d\ude00"], ["\ud83d", "\udc00"], ["\ud83d", null]] as const) {
    const ops: CharIoOp[] = [...writer, ["write", "b", "a", 8191], ["write", "b", a, 1]];
    if (b !== null) ops.push(["write", "b", b, 1]);
    ops.push(["bytes", f], ["close", "b"], ["bytes", f]);
    yield { fn: "charIo", ops };
  }
  yield { fn: "charIo", ops: [...writer, ["write", "b", "\udc00x\ud800y\ud800\ud800\udc00\ud800", 1], ["write", "b", "q", 1], ["write", "b", "\ude00\ud83d", 1], ["close", "b"], ["bytes", f]] };
  // The line separator, and a round trip through the reader.
  yield { fn: "charIo", ops: [...writer, ["write", "b", "line1", 1], ["newLine", "b"], ["write", "b", "line2", 1], ["newLine", "b"], ["close", "b"], ["bytes", f], ["fr", "r", f], ["br", "q", "r"], ["ready", "q"], ["readLine", "q"], ["ready", "q"], ["readLine", "q"], ["ready", "q"], ["readLine", "q"], ["close", "q"], ["close", "q"], ["ready", "q"], ["readLine", "q"], ["close", "r"]] };
  // The characters at each UTF-8 length's edges written, then read back.
  yield { fn: "charIo", ops: [...writer, ["write", "b", "\u0000\u007f\u0080߿ࠀ퟿￿𐀀􏿿", 1], ["close", "b"], ["bytes", f], ["fr", "r", f], ["br", "q", "r"], ["readLine", "q"], ["close", "q"]] };
  // Opening what cannot be opened, the paths' text, and null arguments.
  for (const path of [p("nodir", "a.txt"), p("missing.txt"), T, p(""), "", p("a\u0000b.txt"), null]) {
    yield { fn: "charIo", ops: [["fr", "r", path], ["fw", "w", path], ["str", path]] };
  }
  yield { fn: "charIo", ops: [["bw", "b", null], ["br", "q", null], ["str", p("x", "..", "y.txt")], ["str", "C:/a//b/"], ["str", "a\\"]] };
  // Reading: ready() then readLine() until null, over line endings, the reader's 8192-char edge (a "\r" at
  // its end with the "\n" after it), and bytes the decoder replaces.
  const texts: number[][] = [
    [], [97], [97, 13, 10], [97, 13], [97, 10, 10], [13, 10], [97, 13, 98], [10, 13], [13, 13, 10, 10],
    [97, 0xff, 13, 10, 0xe2, 0x82], [0xc3, 0xa9, 0xe2, 0x82, 0xac, 0xf0, 0x9f, 0x98, 0x80, 10], [0xef, 0xbb, 0xbf, 97], [0xed, 0xa0, 0xbd, 10, 0xc0, 0xaf],
  ];
  for (const bytes of texts) {
    const ops: CharIoOp[] = [["put", f, [[bytes, 1]]], ["fr", "r", f], ["br", "q", "r"]];
    for (let k = 0; k <= 4; k++) ops.push(["ready", "q"], ["readLine", "q"]);
    ops.push(["close", "q"], ["readLine", "q"]);
    yield { fn: "charIo", ops };
  }
  for (const tail of [[13, 10, 98], [13, 10], [13], [10, 98]]) {
    const ops: CharIoOp[] = [["put", f, [[[97], 8191], [tail, 1]]], ["fr", "r", f], ["br", "q", "r"]];
    for (let k = 0; k <= 3; k++) ops.push(["ready", "q"], ["readLine", "q"]);
    ops.push(["close", "q"]);
    yield { fn: "charIo", ops };
  }
  // A multi-byte character across the decoder's 8192-byte read, and a long last line.
  yield { fn: "charIo", ops: [["put", f, [[[97], 8191], [[0xe2, 0x82, 0xac, 10, 98], 1]]], ["fr", "r", f], ["br", "q", "r"], ["readLine", "q"], ["ready", "q"], ["readLine", "q"], ["ready", "q"], ["close", "q"]] };
  yield { fn: "charIo", ops: [["put", f, [[[120, 121], 9000]]], ["fr", "r", f], ["br", "q", "r"], ["ready", "q"], ["readLine", "q"], ["ready", "q"], ["readLine", "q"], ["close", "q"]] };
  // The decoder: lead bytes with up to three more bytes, a sequence ending where it stops.
  const leads = [0x41, 0x7f, 0x80, 0xbf, 0xc0, 0xc1, 0xc2, 0xc3, 0xdf, 0xe0, 0xe1, 0xec, 0xed, 0xee, 0xef, 0xf0, 0xf1, 0xf3, 0xf4, 0xf5, 0xf7, 0xf8, 0xfb, 0xfc, 0xfe, 0xff];
  const seconds = [0x41, 0x80, 0x8f, 0x90, 0x9f, 0xa0, 0xbf, 0xc0];
  const thirds = [0x41, 0x80, 0xbf];
  const fourths = [0x41, 0x80];
  for (const lead of leads) {
    const seqs: number[][] = [];
    const add = (s: number[]): void => {
      seqs.push(s, [...s, 0x5a]);
    };
    add([lead]);
    for (const b2 of seconds) {
      add([lead, b2]);
      for (const b3 of thirds) {
        add([lead, b2, b3]);
        for (const b4 of fourths) add([lead, b2, b3, b4]);
      }
    }
    yield { fn: "utf8Decode", seqs };
  }
}

/** The zones whose offset changes the cases try one by one: New York, with each kind of zone beside it. */
const CASE_ZONES = ["America/New_York", "Australia/Sydney", "Asia/Kolkata", "Europe/London", "UTC"];
/** Zones of the record (oracle/jdk-zone-rules.json), all of them when none are named. */
function recordedZones(ids?: string[]): { start: number; end: number; zones: { id: string; segments: [number, number][] }[] } {
  const rec = JSON.parse(readFileSync(new URL("./jdk-zone-rules.json", import.meta.url), "utf8")) as { start: number; end: number; zones: { id: string; history: number }[]; histories: [number, number][][] };
  const zones = new Map(rec.zones.map((z) => [z.id, rec.histories[z.history]]));
  return { start: rec.start, end: rec.end, zones: (ids ?? [...zones.keys()]).map((id) => ({ id, segments: zones.get(id) ?? [] })) };
}

/**
 * Added for phase1/scorte-shims: Calendar.getInstance().get(SECOND) (SCORTETester.launchSCO), the clock pinned
 * and the default zone set. Five zones the port carries (CASE_ZONES) and
 * two custom ones at instants around the epoch, a second, a minute, their first offset changes, the
 * whole-minute cutoff (1972-01-07T00:44:30Z, src/java/calendar.ts), ADL's pinned clocks and the carried
 * range's end; then past that end, and other zones (Chicago, Kathmandu at +5:45,
 * Chatham at +12:45, Monrovia, whose -0:44:30 ended at the cutoff) from the cutoff on, where the port gives
 * the UTC second; then custom zones before the epoch.
 */
function* calendarSecondCases(): Generator<JdkCase> {
  const rec = recordedZones(CASE_ZONES);
  const CUTOFF = 63593070000;
  const ADL_CLOCKS = [1228694400000, 1234567890123];
  for (const zone of [...rec.zones.map((z) => z.id), "GMT+05:30", "GMT-03:00"]) {
    const segs = rec.zones.find((z) => z.id === zone)?.segments ?? [];
    const at = new Set<number>([0, 999, 1000, 59999, 60000, CUTOFF - 1, CUTOFF, CUTOFF + 1, ...ADL_CLOCKS, rec.end - 1]);
    for (const [s] of segs.slice(1, 4)) for (const d of [-1001, -1, 0, 1000]) at.add(s + d);
    for (const t of [...at].sort((a, b) => a - b)) yield { fn: "calendarSecond", zone, ms: String(t) };
  }
  for (const zone of ["America/New_York", "UTC", "America/Chicago", "Asia/Kathmandu", "Pacific/Chatham", "Africa/Monrovia"]) {
    for (const t of [CUTOFF, CUTOFF + 59999, ...ADL_CLOCKS, rec.end, 253402300799999]) yield { fn: "calendarSecond", zone, ms: String(t) };
  }
  // A custom zone has an offset at any instant, so the port answers before the epoch too: the second floored.
  for (const zone of ["GMT+05:30", "GMT-03:00"]) {
    for (const t of [-1, -999, -1000, -1001, -59999, -60000, -60001, -1234567890123]) yield { fn: "calendarSecond", zone, ms: String(t) };
  }
}

/** HashMap's bucket hash of a String: (h ^ (h >>> 16)), h its String.hashCode(). */
function bucketHash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  return h ^ (h >>> 16);
}
/** The first n strings "<prefix><i>" whose bucket hash has the given low bits (mask, value). */
function sameBucket(prefix: string, mask: number, value: number, n: number): string[] {
  const out: string[] = [];
  for (let i = 0; out.length < n; i++) if ((bucketHash(prefix + i) & mask) === value) out.push(prefix + i);
  return out;
}

/**
 * Iteration order of HashMap.keySet() (CheckerStateData.getValueKeys) and of a HashSet
 * (MetadataLaunchData.getIdentifiers), String and null keys:
 * - the order after each add across the resizes of HashMap() (12, 24, 48 keys) and of HashMap(n) for
 *   n 0, 1, 2, 3, 7, 17 and 100 (tableSizeFor, and thresholds below 16 that are not doubled);
 * - null and "" (both hash 0) first and later; a key put again (no change); equal hash codes ("Aa", "BB",
 *   "AaAa", "BBBB", ...);
 * - nine keys in one bucket of a 16-slot table (treeifyBin resizes instead), then a tenth in the same
 *   bucket of 32, which resizes to 64;
 * - an iterator: to its end and past it, after a new key (ConcurrentModificationException at next, hasNext
 *   unchanged), after a key put again (no exception).
 */
function* hashOrderCases(): Generator<JdkCase> {
  const keysAfterEach = (verb: string, keys: (string | null)[]): [string, ...(string | null)[]][] => keys.flatMap((k) => [[verb, k], ["keys"]] as [string, ...(string | null)[]][]);
  const many = Array.from({ length: 50 }, (_, i) => "key" + i);
  for (const kind of ["map", "set"] as const) {
    const verb = kind === "map" ? "put" : "add";
    yield { fn: "hashOrder", kind, cap: null, ops: [["keys"], ["size"], ...keysAfterEach(verb, many), ["size"]] };
    yield { fn: "hashOrder", kind, cap: null, ops: keysAfterEach(verb, ["b", null, "a", "", "c", "a", null, "Aa", "BB", "AaAa", "BBBB", "AaBB", "BBAa", "zz", "é", "中", "cmi.core.lesson_status", "-1", "x\u0000"]) };
    const nine = sameBucket("s", 15, 5, 9);
    yield { fn: "hashOrder", kind, cap: null, ops: keysAfterEach(verb, nine) };
    const ten = sameBucket("t", 31, 7, 10);
    yield { fn: "hashOrder", kind, cap: null, ops: keysAfterEach(verb, ten) };
    yield {
      fn: "hashOrder", kind, cap: null, ops: [
        ["it"], ["hasNext"], ["next"], [verb, "a"], [verb, "b"], ["it"], ["hasNext"], ["next"], ["hasNext"], ["next"], ["hasNext"], ["next"],
        ["it"], ["next"], [verb, "a"], ["hasNext"], ["next"], [verb, "c"], ["hasNext"], ["next"], ["size"], ["keys"],
      ],
    };
  }
  for (const cap of [0, 1, 2, 3, 7, 17, 100]) yield { fn: "hashOrder", kind: "map", cap, ops: keysAfterEach("put", many.slice(0, 30)) };
  // Two keys in one bucket of a 2-slot table and in buckets 2 and 0 of a 4-slot one: HashMap(1) and HashMap(2)
  // reach 4 slots at the second key (thresholds 0 and 1, truncated), and the order tells the tables apart.
  const [hi] = sameBucket("u", 3, 2, 1);
  const [lo] = sameBucket("v", 3, 0, 1);
  for (const cap of [1, 2]) yield { fn: "hashOrder", kind: "map", cap, ops: keysAfterEach("put", [hi, lo]) };
}

/**
 * LinkedList's iterator (Activity.getCommandsKey over ADLMessageCollection's list): the end, an empty list, and
 * each structural change after the iterator was made (add, removeFirst), with hasNext before and after.
 */
function* linkedListIteratorCases(): Generator<JdkCase> {
  for (const ops of [
    [["add", "a"], ["add", "b"], ["it"], ["hasNext"], ["next"], ["hasNext"], ["next"], ["hasNext"], ["next"]],
    [["it"], ["hasNext"], ["next"]],
    [["add", "a"], ["it"], ["add", "b"], ["hasNext"], ["next"]],
    [["add", "a"], ["it"], ["next"], ["add", "b"], ["hasNext"], ["next"]],
    [["add", "a"], ["add", "b"], ["it"], ["next"], ["removeFirst"], ["hasNext"], ["next"]],
    [["add", "a"], ["it"], ["removeFirst"], ["hasNext"], ["next"]],
    [["add", "a"], ["it"], ["next"], ["it"], ["next"], ["next"]],
    [["removeFirst"], ["it"], ["hasNext"], ["add", "a"], ["it"], ["next"], ["size"]],
  ] as [string, ...string[]][][]) {
    yield { fn: "linkedList", ops };
  }
  // toString (the oracle records ADLMessageCollection's queue by it): empty, strings, a null element, the
  // list as its own element, and after removeFirst.
  for (const ops of [
    [["str"]],
    [["add", "a"], ["str"], ["add", ""], ["add", "b c"], ["str"], ["removeFirst"], ["str"]],
    [["null"], ["str"], ["add", "a"], ["self"], ["str"]],
    [["self"], ["str"]],
  ] as [string, ...string[]][][]) {
    yield { fn: "linkedList", ops };
  }
  // A removeFirst that fails on an empty list is not a change: the iterator made before it still answers.
  yield { fn: "linkedList", ops: [["it"], ["removeFirst"], ["hasNext"], ["next"]] };
  // get(int) (CurrentDetailedLog reads its message list by index): an empty list, each end, one past, a
  // negative index, the int range's ends, a null element and the list itself; get is not a change, so an
  // iterator made before it still answers.
  for (const ops of [
    [["get", "0"], ["get", "-1"]],
    [["add", "a"], ["add", "b"], ["get", "0"], ["get", "1"], ["get", "2"], ["get", "-1"], ["get", "2147483647"], ["get", "-2147483648"]],
    [["null"], ["self"], ["add", "c"], ["get", "0"], ["get", "2"], ["removeFirst"], ["get", "0"], ["get", "2"]],
    [["add", "a"], ["it"], ["get", "0"], ["hasNext"], ["next"]],
  ] as [string, ...string[]][][]) {
    yield { fn: "linkedList", ops };
  }
  // remove(int) (URIHandler.escapeDirectories drops ".." and the name before it): an empty list, -1, size()
  // and the int range's ends (checkElementIndex, nothing removed), the first, the last and a middle element
  // (the rest move down, as get and str show), a null element and the list itself returned; a remove is a
  // structural change, so an iterator made before it throws at next() (hasNext reads the new size), and a
  // failed remove is not one.
  for (const ops of [
    [["remove", "0"], ["remove", "-1"], ["size"]],
    [["add", "a"], ["add", "b"], ["add", "c"], ["add", "d"], ["remove", "4"], ["remove", "-1"], ["remove", "2147483647"], ["remove", "-2147483648"], ["size"], ["str"]],
    [["add", "a"], ["add", "b"], ["add", "c"], ["add", "d"], ["remove", "0"], ["str"], ["remove", "2"], ["str"], ["remove", "0"], ["get", "0"], ["size"], ["remove", "0"], ["size"], ["remove", "0"]],
    [["add", "a"], ["add", "b"], ["add", "c"], ["remove", "1"], ["get", "1"], ["str"]],
    [["null"], ["self"], ["add", "c"], ["remove", "0"], ["remove", "0"], ["str"]],
    [["add", "a"], ["add", "b"], ["it"], ["remove", "1"], ["hasNext"], ["next"]],
    [["add", "a"], ["add", "b"], ["it"], ["next"], ["remove", "0"], ["hasNext"], ["next"]],
    [["add", "a"], ["it"], ["remove", "1"], ["hasNext"], ["next"], ["hasNext"]],
  ] as [string, ...string[]][][]) {
    yield { fn: "linkedList", ops };
  }
  // ArrayList.contains (SpecialResult): an empty list, equal and unequal strings (case, the empty string),
  // null as the argument and as an element, the list as its own element; contains is not a change.
  for (const ops of [
    [["contains", "a"], ["containsNull"]],
    [["add", "a"], ["add", ""], ["add", "b c"], ["contains", "a"], ["contains", ""], ["contains", "b"], ["contains", "b c"], ["contains", "A"], ["containsNull"]],
    [["null"], ["containsNull"], ["contains", "null"], ["add", "x"], ["contains", "x"], ["containsNull"]],
    [["self"], ["contains", "a"], ["containsNull"], ["add", "a"], ["contains", "a"]],
    [["add", "a"], ["it"], ["contains", "a"], ["hasNext"], ["next"]],
  ] as [string, ...string[]][][]) {
    yield { fn: "arrayListIter", ops };
  }
}

/**
 * What LogFileGenerator.encode uses: Integer.toString(c, 16) of each char above 0x7f (and the radix rules
 * around it), and its seven replaceAll patterns, each over text holding every character they touch.
 */
function* logFileGeneratorCases(): Generator<JdkCase> {
  for (const i of [0x80, 0xff, 0x100, 0x7ff, 0x800, 0xd800, 0xdfff, 0xfeff, 0xffff, 0, 1, 15, 16, -1, -16, 2147483647, -2147483648]) {
    for (const radix of [16, 2, 8, 10, 36, 1, 0, 37, -16]) yield { fn: "intToString", i, radix };
  }
  const text = "a%b{c}d^e&f`g#h %{}^&`# 100% {x}";
  for (const [re, rep] of [["%", "%25"], ["[{]", "%7B"], ["[}]", "%7D"], ["\\^", "%5E"], ["&", "%26"], ["`", "%60"], ["#", "%23"]]) {
    for (const s of [text, "", "plain"]) yield { fn: "replaceAll", s, re, rep };
  }
  yield { fn: "fileSeparatorChar" };
}

/** The streams and readers ADLDOMParser and FileHandler put over a manifest (src/java/PushbackInputStream.ts, InputStreamReader.ts). */
function* manifestReaderCases(): Generator<JdkCase> {
  const b = (s: string): number[] => [...Buffer.from(s, "latin1")];
  // ADL's use: up to four bytes read, those past a mark pushed back, then everything read; files shorter than four bytes.
  for (const bytes of [b("\u00ef\u00bb\u00bfabcdef"), b("\u00ef\u00bb\u00bf"), b("\u00ef\u00bb"), b("ab"), b("a"), []]) {
    for (const mark of [0, 2, 3]) yield { fn: "pushback", bytes, size: 4, ops: [["available"], ["read", 4, 0, 4], ["available"], ["unreadAfter", mark], ["available"], ["read", 8, 0, 3], ["read", 8, 1, 7], ["read", 8, 0, 8], ["available"], ["close"], ["close"], ["read", 4, 0, 4]] };
  }
  yield { fn: "pushback", bytes: b("abcdef"), size: 2, ops: [["unread", "xyz", 0, 3], ["unread", "xyz", 1, 2], ["unread", "x", 0, 1], ["byte"], ["unread", "q", 0, 1], ["read", 4, 0, 0], ["read", 4, 1, 2], ["byte"], ["byte"], ["read", 4, 3, 2], ["read", 4, -1, 2], ["read", 4, 0, -1], ["read", 4, 0, 4], ["byte"], ["byte"], ["byte"], ["unread", "\u00ff\u0080", 0, 2], ["byte"], ["read", 2, 0, 2], ["read", 2, 0, 2], ["close"], ["available"], ["byte"], ["unread", "x", 0, 1]] };
  // One byte of room, reads of one byte, and the stream under it after close.
  yield { fn: "pushback", bytes: b("abcd"), size: 1, ops: [["read", 2, 0, 1], ["unread", "z", 0, 1], ["unread", "y", 0, 1], ["read", 2, 1, 1], ["under"], ["read", 2, 0, 1], ["close"], ["under"]] };
  for (const size of [0, -1]) yield { fn: "pushback", bytes: b("ab"), size, ops: [["available"]] };
  // The readers: the default charset (the oracle's is UTF-8), and the two UTF-16 orders, which look for no mark.
  const be = (...units: number[]): number[] => units.flatMap((u) => [u >> 8, u & 0xff]);
  const swap = (x: number[]): number[] => x.map((_, i) => x[i ^ 1] ?? x[i]);
  const utf16 = [be(0x61, 0xe9, 0x20ac), be(0xfeff, 0x61), be(0x61, 0xfffe, 0x62), be(0xfffe, 0x61), be(0xd83d, 0xde00, 0x61), be(0xd83d, 0x61), be(0xde00, 0x61), be(0x61, 0xd83d), [...be(0x61), 0x00], [0x00], []];
  for (const x of utf16) for (const [charset, bytes] of [["UTF-16BE", x], ["UTF-16LE", swap(x)]] as [string, number[]][]) for (const reads of [[8, 8, 8], [1, 1, 1, 1, 1]]) yield { fn: "fileReader", bytes, charset, reads };
  for (const bytes of [b("abc"), [0xc3, 0xa9, 0x78], [0xc3], [0xef, 0xbb, 0xbf, 0x61], []]) yield { fn: "fileReader", bytes, charset: null, reads: [8, 8] };
  // Past StreamDecoder's 8192-byte buffer: the second read starts a new buffer, with a character across the two.
  const long = [...b("x".repeat(8191)), 0xc3, 0xa9, ...b("y".repeat(20))];
  yield { fn: "fileReader", bytes: long, charset: null, reads: [8192, 8192, 8192, 8192] };
  yield { fn: "fileReader", bytes: long, charset: "Cp1252", reads: [8192, 8192, 8192, 8192] };
}

/** The host file system behind LogFileGenerator (src/java/io.ts JavaFile, JavaFileInputStream; test/lib/memory-fs.ts). */
function* fileCases(): Generator<JdkCase> {
  const S = "\\";
  const T = "${T}";
  for (const path of ["zz-port-missing" + S + "a.xml", "zz-port-missing.xml", ".", "..", "", "a\u0000b", null, "?.xml", "a*b.xml", "C:" + S + "zz-port-missing" + S + "x" + S + "a.xml", S + S + "zz-port-no-such-server" + S + "share" + S + "a.xml"]) yield { fn: "fisOpen", path };
  for (const parent of [null, "", "a", "C:", "C:" + S, S, S + S + "srv" + S + "share", "a" + S + "b"]) {
    for (const child of [null, "", "b", S + "b", S + S + "b", "b" + S, "/b/c/", S + S, S, "C:" + S + "x", ".."]) yield { fn: "fileChild", parent, child };
  }
  for (const path of ["C:" + S + "a" + S + "b", "C:" + S + "a", "C:" + S, "C:", "C:a", S + S + "srv" + S + "share" + S + "x", S + S + "srv" + S + "share", S + "a", S, "a" + S + "b", "a", "", "a ", "a " + S + "b"]) yield { fn: "fileParent", path };
  const p = (...names: string[]): string => [T, ...names].join(S);
  // Folders: made twice, found in another case, made under a missing parent, with "..", and the empty path.
  yield { fn: "fsOps", ops: [["exists", T], ["isDirectory", T], ["mkdir", p("a")], ["mkdir", p("a")], ["exists", p("A")], ["isDirectory", p("a")], ["mkdir", p("b", "c")], ["mkdirs", p("b", "c", "d")], ["mkdirs", p("b", "c", "d")], ["list", p("b")], ["mkdirs", p("x", "..", "y", "z")], ["list", T], ["exists", p("x")], ["mkdirs", p("m", "n", "o", "..")], ["list", p("m")], ["list", p("m", "n")], ["exists", ""], ["isDirectory", ""], ["list", p("nothere")], ["listFiles", p("nothere")], ["exists", "a\u0000b"], ["isDirectory", "a\u0000b"], ["mkdir", p("n\u0000")], ["mkdirs", p("n\u0000")], ["list", p("n\u0000")]] };
  // A file: written from an offset, read in pieces, read with an empty array, read after close, not a folder.
  yield { fn: "fsOps", ops: [["mkdir", p("s")], ...["http:", "a|b", "a*"].flatMap((n): (string | number)[][] => [["exists", p("s", "..", n, "x")], ["isDirectory", p("s", "..", n, "x", "a")]]), ["exists", p("s", "..", "a|b")], ["exists", p("s", "..", "s")]] };
  yield { fn: "fsOps", ops: [["write", p("f.txt"), "hello"], ["exists", p("f.txt")], ["isDirectory", p("f.txt")], ["mkdir", p("f.txt")], ["mkdirs", p("f.txt", "sub")], ["list", p("f.txt")], ["listFiles", p("f.txt")], ["read", p("f.txt"), 2], ["read", p("f.txt"), 1024], ["read", p("f.txt"), 0], ["readClosed", p("f.txt")], ["read", p("missing.txt"), 4], ["read", T, 4], ["read", p("nodir", "x.txt"), 4], ["write", p("nodir", "x.txt"), "x"], ["write", p("f.txt"), ""], ["read", p("f.txt"), 4], ["writeClosed", p("g.txt")]] };
  // What ADL's readers ask of a manifest's file: is it a file, and how long is it.
  yield { fn: "fsOps", ops: [["isFile", p("f.xml")], ["length", p("f.xml")], ["write", p("f.xml"), "hello"], ["isFile", p("f.xml")], ["length", p("f.xml")], ["isFile", p("F.XML")], ["length", p("F.XML")], ["write", p("e.xml"), ""], ["isFile", p("e.xml")], ["length", p("e.xml")], ["mkdir", p("d")], ["isFile", p("d")], ["isFile", p("a\u0000b")], ["length", p("a\u0000b")], ["isFile", p("d", "none.xml")], ["length", p("d", "none.xml")]] };
  yield* manifestReaderCases();
  // Order of a listing, and names found in another case.
  yield { fn: "fsOps", ops: [["mkdir", p("b")], ["write", p("A.txt"), ""], ["write", p("c.TXT"), "x"], ["mkdir", p("_u")], ["write", p("10.txt"), "y"], ["write", p("9.txt"), "z"], ["mkdir", p("a b")], ["list", T], ["listFiles", T], ["read", p("A.txt"), 8], ["mkdirs", p("B", "n")], ["list", p("b")], ["read", p("C.txt"), 8]] };
  // The canonical spelling mkdirs builds on: an existing folder in another case.
  yield { fn: "fsOps", ops: [["mkdir", p("Sub")], ["mkdirs", p("SUB", "x", "y")], ["list", p("Sub")], ["listFiles", p("sub")], ["exists", p("sub", "X", "Y")], ["listFiles", p("sub", "x")], ["mkdir", p("SUB", "z")], ["canonical", p("sub", "Z", "new.txt")], ["canonical", p("sub", "x", "..", "X", "Y")], ["canonical", p("nothere", "a")], ["write", p("SUB", "z", "F.txt"), "q"], ["canonical", p("sub", "z", "f.TXT")], ["write", p("sub", "z", "f.TXT"), "r"], ["canonical", p("SUB", "Z", "F.TXT")], ["list", p("Sub", "z")], ["canonical", T], ["canonical", p("n\u0000")]] };
  // Names Windows forbids (LogFileGenerator puts a test name in a folder name: encode keeps these, and
  // "http:x" keeps its colon). One fresh folder per character: mkdirs whose missing parents are fine and whose
  // last name is not (as LogFileGenerator's log folder), then each operation on the bad name, and what exists.
  // getCanonicalPath of a path with "?" or "*" throws IOException, but its message is not repeatable (the same
  // op recorded "The filename, directory name, or volume label syntax is incorrect" in one run and "Invalid
  // argument" in another, 2026-12-07), so those two characters have no canonical op; mkdirs, which discards
  // the exception, records them. For ":" the write and read of "w:x.txt" are left out too: a colon in the last
  // name opens an NTFS alternate data stream (oracle/probes/ads-probe.js), which test/lib/memory-fs.ts refuses
  // rather than model, since no ADL path opens one.
  for (const c of ["<", ">", ":", "\"", "|", "?", "*"]) {
    const wild = c === "?" || c === "*";
    const ops: (string | number)[][] = [["mkdirs", p("m", "n" + c + "o")], ["list", T], ["list", p("m")], ["canonical", p("m", "n" + c + "o")], ["exists", p("m", "n" + c + "o")], ["mkdirs", p("d" + c + "e", "f")], ["exists", p("d" + c + "e")], ["isDirectory", p("d" + c + "e")], ["mkdir", p("d" + c + "e")], ["canonical", p("d" + c + "e", "f")], ["write", p("d" + c + "e", "f", "g.txt"), "x"], ["write", p("w" + c + "x.txt"), "x"], ["read", p("w" + c + "x.txt"), 4], ["list", p("d" + c + "e")], ["listFiles", p("d" + c + "e")], ["list", T]];
    const ads = (op: (string | number)[]): boolean => c === ":" && (op[0] === "write" || op[0] === "read") && String(op[1]).endsWith("x.txt") && String(op[1]).includes("\\w:");
    yield { fn: "fsOps", ops: ops.filter((op) => !(wild && op[0] === "canonical") && !ads(op)) };
  }
  // The same names below a folder that is missing, as LogFileGenerator's copies meet them when mkdirs could not
  // make the test folder: in an earlier name ("q\r?s\t.txt") and in the last ("u\v?w.txt"), each written and
  // read. The ":" in the last name is left out, as above (an alternate data stream).
  for (const c of ["<", ">", ":", "\"", "|", "?", "*"]) {
    const ops: (string | number)[][] = [["write", p("q", "r" + c + "s", "t.txt"), "x"], ["read", p("q", "r" + c + "s", "t.txt"), 4]];
    if (c !== ":") ops.push(["write", p("u", "v" + c + "w.txt"), "x"], ["read", p("u", "v" + c + "w.txt"), 4]);
    ops.push(["list", T]);
    yield { fn: "fsOps", ops };
  }
}

/** A LogRecord for the logging case: level, message, millis, source class and method, logger name. */
export type LogRec = { level: string; msg: string | null; millis: string; cls: string | null; method: string | null; logger: string | null };
/** One op of the logging case (oracle/jdk-oracle.js loggingOps lists them). */
export type LogOp = (string | number | boolean | null | LogRec | (string | null)[])[];

/**
 * java.util.logging as LogConfig uses it (src/java/logging.ts), with System.setProperty and Properties
 * (src/java/system.ts, properties.ts): System properties; SimpleFormatter.format's default format; Properties
 * over a file; LogManager.readConfiguration (a missing file, a file read and reset, levels on loggers made
 * before and after, a bad level, the root's handlers made late, config.class java.lang.Object); and
 * FileHandler's names, locks, appends, failures and output (a folder at the log or lock path, a missing
 * folder, a stale lock, the empty and null pattern, %g %u %%, the 101-lock limit, surrogates split across
 * writes), each publish and close through a formatter, and ErrorManager's one report.
 */
function* loggingCases(): Generator<JdkCase> {
  const S = "\\";
  const T = "${T}";
  const p = (...names: string[]): string => [T, ...names].join(S);
  const rec = (over: Partial<LogRec> = {}): LogRec => ({ level: "INFO", msg: "msg", millis: "1234567890123", cls: "C", method: "m", logger: "org.adl.x", ...over });
  // System.setProperty and clearProperty.
  yield { fn: "logging", ops: [["setProp", "port.k", "v1"], ["setProp", "port.k", "v2"], ["setProp", null, "x"], ["setProp", "", "x"], ["setProp", "port.k", null], ["clearProp", "port.k"], ["clearProp", "port.k"]] };
  // SimpleFormatter: the source as class and method, class alone, the logger name, none; a null message; each
  // level; the epoch; midnight, noon, a morning hour, a single-digit day, summer time; text with format marks.
  const day = Date.UTC(2009, 1, 3, 5); // 2009-02-03 00:00 in New York
  yield {
    fn: "logging",
    ops: [
      ["format", rec()], ["format", rec({ method: null })], ["format", rec({ cls: null })], ["format", rec({ cls: null, logger: null })], ["format", rec({ cls: null, method: "m2" })],
      ["format", rec({ msg: null })], ["format", rec({ msg: "" })], ["format", rec({ msg: "{0} %s 'q' é 😀" })],
      ...["SEVERE", "WARNING", "CONFIG", "FINE", "FINER", "FINEST", "ALL", "OFF"].map((level): LogOp => ["format", rec({ level })]),
      ...[0, day, day + 9 * 3600000 + 5 * 60000 + 7000, day + 12 * 3600000, day + 23 * 3600000 + 59 * 60000 + 59999, Date.UTC(2009, 6, 4, 16), Date.UTC(2038, 0, 19, 3, 14, 8), Date.UTC(1999, 11, 31, 4, 59, 59)].map((ms): LogOp => ["format", rec({ millis: String(ms) })]),
    ],
  };
  // Properties over a file: ADL's lines, separators, blanks, escapes, continuations, comments; a missing key,
  // a null key; a missing file.
  yield {
    fn: "logging",
    ops: [
      ["write", p("a.properties"), "# c\r\n.level= SEVERE\r\nx.print = true\r\nx.trail = false  \r\n! c2\r\ny:1\r\nz 2\r\nesc\\ key=\\u0041\\tb\r\ncont = a\\\r\n   b\r\nempty=\r\n"],
      ["props", p("a.properties"), [".level", "x.print", "x.trail", "y", "z", "esc key", "cont", "empty", "missing", null]],
      ["props", p("none.properties"), ["a"]],
    ],
  };
  // readConfiguration with a missing file: thrown before the reset, so the handler stays.
  yield {
    fn: "logging",
    ops: [["consoleHandler", "c"], ["addHandler", "port.a", "c"], ["setProp", "java.util.logging.config.file", p("missing.properties")], ["readConfig"], ["handlers", "port.a"], ["level", ""]],
  };
  // readConfiguration of a file: the logger made before loses its handler (closed: its tail and lock) and takes
  // its level; one made after takes its level, a bad value gives none (and one line on System.err), a number
  // names a level; the root takes ".level" and makes its ConsoleHandler when first asked; a new ConsoleHandler
  // takes its level from the file; levels then filter what a logger passes on.
  const config = ".level= SEVERE\r\njava.util.logging.ConsoleHandler.level = WARNING\r\nhandlers = java.util.logging.ConsoleHandler\r\nport.b.level = FINE\r\nport.c.level=bogus\r\nport.n.level = 900\r\nport.off.level=OFF\r\n";
  yield {
    fn: "logging",
    ops: [
      ["write", p("log.properties"), config], ["level", "port.b"], ["fileHandler", "f", p("b.log"), false], ["setFormatter", "f", "plain"], ["addHandler", "port.b", "f"], ["files"],
      ["setProp", "java.util.logging.config.file", p("log.properties")], ["readConfig"], ["files"],
      ["level", ""], ["level", "port.b"], ["level", "port.c"], ["level", "port.n"], ["level", "port.off"], ["handlers", "port.b"], ["getProperty", ".level"], ["getProperty", "nothere"],
      ["handlers", ""], ["handlers", ""], ["consoleHandler", "c"], ["handlerLevel", "c"], ["fileHandler", "g", p("g.log"), false], ["handlerLevel", "g"], ["setFormatter", "g", "plain"],
      ["noParent", "port.b"], ["noParent", "port.off"], ["noParent", "port.n"], ["addHandler", "port.b", "g"], ["addHandler", "port.off", "g"], ["addHandler", "port.n", "g"],
      ["log", "port.b", "FINER", "dropped"], ["log", "port.b", "FINE", "kept"], ["log", "port.off", "SEVERE", "off"], ["log", "port.n", "INFO", "below"], ["log", "port.n", "WARNING", "at"], ["close", "g"], ["files"],
      // A second file: the first one's keys and levels are gone.
      ["write", p("x.properties"), "x=1\r\n"], ["setProp", "java.util.logging.config.file", p("x.properties")], ["readConfig"], ["getProperty", "port.b.level"], ["getProperty", "x"], ["level", "port.b"], ["level", ""],
    ],
  };
  // The root's handler level is set again from the value untrimmed: a trailing blank fails there; a
  // ConsoleHandler at OFF passes nothing.
  yield {
    fn: "logging",
    ops: [
      ["write", p("t.properties"), "handlers=java.util.logging.ConsoleHandler\r\njava.util.logging.ConsoleHandler.level=OFF \r\n"], ["setProp", "java.util.logging.config.file", p("t.properties")], ["readConfig"], ["handlers", ""],
      ["consoleHandler", "c"], ["handlerLevel", "c"], ["setFormatter", "c", "simple"], ["publish", "c", rec({ level: "SEVERE" })], ["publish", "c", rec({ level: "OFF" })],
    ],
  };
  // config.class java.lang.Object: readConfiguration reads nothing and keeps every handler and level.
  yield {
    fn: "logging",
    ops: [
      ["write", p("o.properties"), ".level=FINE\r\n"], ["fileHandler", "f", p("o.log"), false], ["setFormatter", "f", "plain"], ["addHandler", "port.d", "f"],
      ["setProp", "java.util.logging.config.class", "java.lang.Object"], ["setProp", "java.util.logging.config.file", p("o.properties")], ["readConfig"], ["level", ""], ["handlers", "port.d"], ["getProperty", ".level"], ["files"],
    ],
  };
  // FileHandler: the lock and the empty log; a second handler numbered .1; output, flushed at once, through a
  // plain formatter and SimpleFormatter; close (the lock deleted, its number free again, truncating; a second
  // close leaves the next holder's lock alone); publish after close and of null; a ConsoleHandler at INFO on
  // System.err.
  yield {
    fn: "logging",
    ops: [
      ["fileHandler", "a", p("d.log"), false], ["files"], ["fileHandler", "b", p("d.log"), true], ["files"], ["handlerLevel", "a"],
      ["setFormatter", "a", "plain"], ["publish", "a", rec({ msg: "hello" })], ["files"], ["setFormatter", "a", "simple"], ["publish", "a", rec()], ["publish", "a", null], ["files"],
      ["close", "a"], ["files"], ["publish", "a", rec()], ["close", "a"], ["fileHandler", "c", p("d.log"), false], ["files"], ["close", "a"], ["files"], ["setFormatter", "b", "plain"], ["close", "b"], ["setFormatter", "c", "plain"], ["close", "c"], ["files"],
      ["consoleHandler", "e"], ["handlerLevel", "e"], ["publish", "e", rec({ level: "FINE" })], ["publish", "e", rec({ level: "WARNING" })], ["close", "e"], ["publish", "e", rec()],
    ],
  };
  // Appending to a file that holds text; appending to one that is missing.
  yield {
    fn: "logging",
    ops: [
      ["write", p("app.log"), "old\n"], ["fileHandler", "a", p("app.log"), true], ["setFormatter", "a", "plain"], ["publish", "a", rec({ msg: "new" })], ["close", "a"],
      ["fileHandler", "b", p("fresh.log"), true], ["setFormatter", "b", "plain"], ["publish", "b", rec({ msg: "first" })], ["close", "b"], ["files"],
    ],
  };
  // A folder at the log path, writing and appending: the open fails and the lock stays held, so the next
  // handler for that pattern is numbered. A folder at the lock path is passed over; a stale lock file is taken.
  yield {
    fn: "logging",
    ops: [
      ["mkdir", p("d.log")], ["fileHandler", "a", p("d.log"), false], ["files"], ["fileHandler", "b", p("d.log"), true], ["files"],
      ["mkdir", p("e.log")], ["fileHandler", "c", p("e.log"), true], ["files"],
      ["mkdir", p("y.log.lck")], ["fileHandler", "d", p("y.log"), false], ["write", p("z.log.lck"), ""], ["fileHandler", "e", p("z.log"), false], ["files"],
      ["setFormatter", "b", "plain"], ["setFormatter", "d", "plain"], ["setFormatter", "e", "plain"], ["close", "b"], ["close", "d"], ["close", "e"], ["files"],
    ],
  };
  // A missing folder, writing and appending; the empty and the null pattern.
  yield { fn: "logging", ops: [["fileHandler", "a", p("nodir", "x.log"), false], ["fileHandler", "b", p("nodir", "x.log"), true], ["fileHandler", "c", "", false], ["fileHandler", "d", null, false], ["files"]] };
  // Pattern tokens: "/" between names, %g, %u, %U, %%, an unknown %x and a trailing %; %u already in the name
  // takes the number in place.
  yield {
    fn: "logging",
    ops: [
      ["mkdir", p("sub")], ["fileHandler", "a", T + "/sub/q.log", false], ["fileHandler", "b", T + "/p%g_%u_%%.log", false], ["fileHandler", "c", T + "/p%g_%u_%%.log", false],
      ["fileHandler", "d", T + "/r%U%x.log%", false], ["fileHandler", "e", T + "/r%U%x.log%", false], ["files"],
      ...["a", "b", "c", "d", "e"].flatMap((id): LogOp[] => [["setFormatter", id, "plain"], ["close", id]]), ["files"],
    ],
  };
  // The lock limit: numbers 0 to 100 are taken, the next handler fails.
  yield { fn: "logging", ops: [["many", 101, p("m.log")], ["fileHandler", "x", p("m.log"), false]] };
  // UTF-8 output, through the formatter that writes the bare message: a surrogate pair split across two
  // records, a lone low surrogate, a high one before another character, and a high one left at the close;
  // ErrorManager reports the first failure only.
  yield {
    fn: "logging",
    ops: [
      ["fileHandler", "a", p("u.log"), false], ["setFormatter", "a", "npe"], ["publish", "a", rec({ msg: "a\ud83d" })], ["publish", "a", rec({ msg: "\ude00b" })], ["publish", "a", rec({ msg: "\udc00c" })],
      ["publish", "a", rec({ msg: "\ud800d" })], ["publish", "a", rec({ msg: "e\ud83d" })], ["files"], ["close", "a"], ["files"],
      ["fileHandler", "n", p("n.log"), false], ["setFormatter", "n", "npe"], ["publish", "n", rec({ msg: null })], ["publish", "n", rec({ msg: "ok" })], ["publish", "n", rec({ msg: null })], ["close", "n"], ["files"],
    ],
  };
  // Heads and tails: written by the first publish and by close, once each, with the formatter set at the time;
  // closed with nothing published, the head then the tail; a handler on a logger closed by a reset.
  yield {
    fn: "logging",
    ops: [
      ["fileHandler", "a", p("h.log"), false], ["setFormatter", "a", "headed"], ["publish", "a", rec({ msg: "m1" })], ["publish", "a", rec({ msg: "m2" })], ["files"], ["close", "a"],
      ["fileHandler", "b", p("i.log"), false], ["setFormatter", "b", "headed"], ["close", "b"],
      ["fileHandler", "c", p("j.log"), false], ["setFormatter", "c", "plain"], ["publish", "c", rec({ msg: "m" })], ["setFormatter", "c", "headed"], ["publish", "c", rec({ msg: "n" })], ["close", "c"],
      ["write", p("r.properties"), ".level=INFO\r\n"], ["fileHandler", "d", p("k.log"), false], ["setFormatter", "d", "headed"], ["addHandler", "port.h", "d"],
      ["setProp", "java.util.logging.config.file", p("r.properties")], ["readConfig"], ["files"],
    ],
  };
  // Null arguments: a null formatter, a null handler.
  yield { fn: "logging", ops: [["fileHandler", "a", p("x.log"), false], ["setFormatter", "a", null], ["addHandler", "port.x", null], ["setFormatter", "a", "plain"], ["close", "a"]] };
}

/**
 * SimpleDateFormat (src/java/SimpleDateFormat.ts) in five zones the port carries offsets for (CASE_ZONES),
 * and two custom zones: ADL's pattern at each recorded transition, 1 ms before
 * and after (the repeated and the skipped hour); local midnight (kk prints 24); milliseconds 0, 7, 42 and 999;
 * the range's ends and 2^31 seconds; 64 spread instants; other letter counts; and the two nulls.
 */
function* formatCases(): Generator<JdkCase> {
  const rec = recordedZones(CASE_ZONES);
  const ADL = "yyyy-MM-dd_kk.mm.ssS";
  const zones = [...rec.zones.map((z) => z.id), "GMT+05:30", "GMT-03:00"];
  for (const zone of zones) {
    const segs = rec.zones.find((z) => z.id === zone)?.segments ?? [[rec.start, 0]];
    const at = new Set<number>();
    for (const [s] of segs.slice(1)) for (const d of [-1, 0, 1]) at.add(s + d);
    // 2012-06-15, local midnight in this zone: the UTC instant whose local time is 00:00 and 00:30.
    const noonUtc = Date.UTC(2012, 5, 15, 12);
    const off = [...segs].reverse().find(([s]) => s <= noonUtc)?.[1] ?? 0;
    const custom = /^GMT([+-])(\d\d):(\d\d)$/.exec(zone);
    const o = custom === null ? off : (custom[1] === "-" ? -1 : 1) * (Number(custom[2]) * 60 + Number(custom[3])) * 60000;
    for (const m of [0, 30 * 60000, 23 * 3600000 + 59 * 60000 + 59999]) at.add(Date.UTC(2012, 5, 15) - o + m);
    for (const ms of [0, 7, 42, 999]) at.add(Date.UTC(2005, 2, 1, 15, 4, 5) + ms);
    for (const t of [rec.start, rec.start + 1, 2147483647000, 2147483648000, rec.end - 1]) at.add(t);
    for (let k = 0; k < 64; k++) at.add(rec.start + Math.floor(((k * 2654435761) % 4096) / 4096 * (rec.end - rec.start)) + k * 37);
    for (const t of [...at].sort((a, b) => a - b)) if (t >= rec.start && t < rec.end) yield { fn: "format", zone, pattern: ADL, ms: String(t) };
  }
  for (const pattern of ["y yy yyy yyyyy", "M MM d dd", "k kk m mm s ss", "S SS SSS SSSS", "yyyy.MM.dd-kk:mm:ss,SSS", ""]) {
    for (const ms of ["0", "1104541199007", "1700000000042"]) yield { fn: "format", zone: "America/New_York", pattern, ms };
  }
  yield { fn: "format", zone: "America/New_York", pattern: null, ms: "0" };
  yield { fn: "format", zone: "America/New_York", pattern: ADL, ms: null };
}

/**
 * SimpleDateFormat in every zone Java 8 knows (oracle/jdk-zone-rules.json): ADL's pattern in a January and a
 * July of 2026 (the two hemispheres' summers), at the epoch (Monrovia's offset held seconds until 1972) and at
 * the zone's last recorded change of offset.
 */
function* everyZoneCases(): Generator<JdkCase> {
  for (const { id, segments } of recordedZones().zones) {
    for (const ms of [0, Date.UTC(2026, 0, 15, 15), Date.UTC(2026, 6, 15, 15), segments[segments.length - 1][0] + 1]) yield { fn: "format", zone: id, pattern: "yyyy-MM-dd_kk.mm.ssS", ms: String(ms) };
  }
}

/**
 * Added for the DefaultErrorHandler pull request (#103), after every earlier case: PrintWriter(OutputStream)
 * as src/java/PrintWriter.ts gives it to DefaultErrorHandler. Its two buffers (8192 chars, then 8192 UTF-8
 * bytes): nothing reaches the stream before a flush until a buffer fills; print(char) on a full char buffer;
 * a 2- and a 3-byte character that do not fit the byte buffer; surrogates split across writes, held over a
 * flush, and alone. Then DefaultErrorHandler's own sequence, a null string, int edges, a null stream.
 */
function* printWriterCases(): Generator<JdkCase> {
  const W = (...ops: PrintWriterOp[]): JdkCase => ({ fn: "printWriter", ops: [["new"], ...ops] });
  // DefaultErrorHandler.printError's sequence, then text after the flush, which stays buffered.
  yield W(["print", "[", 1], ["print", "Warning", 1], ["print", "] ", 1], ["print", "imsmanifest.xml", 1], ["char", 58], ["int", 7], ["char", 58], ["int", -13], ["print", ": ", 1], ["print", "msg", 1], ["bytes"], ["println"], ["bytes"], ["flush"], ["bytes"], ["print", "x", 1], ["bytes"], ["flush"], ["flush"], ["bytes"]);
  yield W(["print", null, 1], ["int", 0], ["int", -2147483648], ["int", 2147483647], ["char", 0], ["char", 233], ["flush"], ["bytes"]);
  // The char buffer: full after 8192 by print(String), passed on at once; by print(char), on the next char.
  yield W(["print", "a", 8191], ["bytes"], ["print", "b", 1], ["bytes"], ["print", "c", 1], ["bytes"], ["flush"], ["bytes"]);
  yield W(["print", "a", 8191], ["char", 98], ["bytes"], ["char", 99], ["bytes"], ["flush"], ["bytes"]);
  // With the encoder already full: print(char) that fills the char buffer writes nothing; the next char does.
  yield W(["print", "a", 8192], ["print", "a", 8191], ["char", 98], ["bytes"], ["char", 99], ["bytes"], ["flush"], ["bytes"]);
  // The byte buffer: past 8192 bytes, what came before the character that does not fit is written.
  yield W(["print", "a", 8193], ["bytes"], ["print", "a", 8191], ["bytes"], ["flush"], ["bytes"]);
  yield W(["print", "a", 8191], ["print", "\u00e9", 1], ["bytes"], ["flush"], ["bytes"]);
  yield W(["print", "a", 8190], ["print", "\u20ac", 1], ["print", "b", 1], ["bytes"], ["flush"], ["bytes"]);
  yield W(["print", "\u00e9", 4097], ["bytes"], ["print", "\u00e9", 4095], ["bytes"], ["flush"], ["bytes"]);
  // Surrogates: a pair split across writes, a high one held over a flush, lone ones.
  yield W(["print", "\ud83d", 1], ["flush"], ["bytes"], ["print", "\ude00", 1], ["flush"], ["bytes"]);
  yield W(["char", 55357], ["char", 56832], ["flush"], ["bytes"], ["char", 55357], ["flush"], ["bytes"], ["char", 98], ["flush"], ["bytes"]);
  yield W(["print", "\udc00", 1], ["print", "\ud83dx", 1], ["flush"], ["bytes"]);
  yield W(["print", "a", 8191], ["print", "\ud83d\ude00", 1], ["bytes"], ["flush"], ["bytes"]);
  yield { fn: "printWriter", ops: [["newNull"]] };
  // Added after the plants: a pair's 4 bytes past the byte buffer where 3 would fit (8189 + 4 > 8192), the
  // char buffer filled exactly so the pair reaches the encoder without a flush.
  yield W(["print", "a", 8189], ["print", "\ud83d\ude00", 1], ["print", "a", 1], ["bytes"], ["flush"], ["bytes"]);
}

/** \b: what stands before and after a place that may be a word boundary, and patterns that show where the boundaries are. */
function* boundaryCases(): Generator<JdkCase> {
  // A letter, a digit, '_', a letter and a digit outside ASCII, a mark after each, two marks, a mark alone, an enclosing
  // mark, a number that is no digit, and characters that are in no word.
  const sides = ["", "a", "7", "_", "/", ":", "\u00e9", "\u4e2d", "\u0660", "\u02b0", "a\u0301", "7\u0301", "_\u0301", "/\u0301", "\u0301", "a\u0301\u0302", "a_\u0301", "a\u20dd", "\u2167", "\u00b2", "\u00a0"];
  const patterns = ["\\b\\s{2,}\\b", "\\b", "a\\b", "\\ba"];
  for (const re of patterns) {
    for (const x of sides) {
      for (const y of sides) yield { fn: "replaceAll", s: x + "  " + y, re, rep: "<R>" };
      yield { fn: "split", s: x + "a" + x + " " + x, re };
      yield { fn: "matches", s: x, re };
    }
    for (const s of ["a b", "a   b  c", "a \t\r\n b", "  a  ", "a.xsd  http://x/  b.xsd", "urn:x  y"]) yield { fn: "replaceAll", s, re, rep: " " };
  }
  // Every 61st character before two spaces, and every 67th after them.
  for (const [step, f] of [[61, (c: string) => c + "  a"], [67, (c: string) => "a  " + c]] as [number, (c: string) => string][]) {
    let s = "";
    for (let u = 0x21; u < 0xd800; u += step) s += f(String.fromCharCode(u)) + "|";
    yield { fn: "replaceAll", s, re: "\\b\\s{2,}\\b", rep: "" };
  }
}

/** ArrayList.remove(int) and addAll(Collection): in and out of range, an iterator that meets the change, nothing added, itself added. */
function* arrayListChanges(): Generator<JdkCase> {
  const abc: [string, ...string[]][] = [["add", "a"], ["add", "b"], ["add", "c"]];
  for (const ops of [
    [["remove", "0"], ["remove", "-1"], ["str"]],
    [...abc, ["remove", "1"], ["str"], ["remove", "1"], ["str"], ["remove", "0"], ["str"], ["remove", "0"]],
    [...abc, ["remove", "3"], ["remove", "-1"], ["str"]],
    [...abc, ["it"], ["next"], ["remove", "0"], ["hasNext"], ["next"]],
    [...abc, ["it"], ["remove", "3"], ["next"]],
    [...abc, ["it"], ["remove", "-1"], ["next"]],
    [["addAll"], ["str"], ["addAll", "x", "y"], ["str"], ["addAll", "x"], ["str"], ["addAllNull"], ["addAllSelf"], ["str"]],
    [...abc, ["it"], ["addAll"], ["next"]],
    [...abc, ["it"], ["addAllNull"], ["next"]],
  ] as [string, ...string[]][][]) {
    yield { fn: "arrayListIter", ops };
  }
}

/** LinkedHashSet, as the Content Package checkers use it: the order, and what an iterator makes of each change. */
function* linkedSets(): Generator<JdkCase> {
  const abc: [string, ...string[]][] = [["add", "b"], ["add", "a"], ["add", "c"]];
  for (const ops of [
    [["size"], ["str"], ["it"], ["hasNext"], ["next"], ["contains", "a"], ["contains", null]],
    [...abc, ["add", "b"], ["str"], ["size"], ["contains", "a"], ["contains", "A"], ["contains", ""], ["add", ""], ["add", null], ["add", null], ["contains", null], ["str"], ["size"]],
    [...abc, ["it"], ["hasNext"], ["next"], ["next"], ["next"], ["hasNext"], ["next"]],
    [...abc, ["it"], ["add", "a"], ["next"], ["add", "d"], ["hasNext"], ["next"]],
    [...abc, ["addAll", "d", "a", "e"], ["str"], ["addAll", "e", "b"], ["addAll"], ["str"], ["addAllNull"], ["addAllSelf"], ["str"]],
    [...abc, ["it"], ["addAll", "a"], ["next"], ["addAll", "d"], ["next"]],
    [...abc, ["removeAll", "a"], ["str"], ["removeAll", "a"], ["removeAll", "x", "c", "y", "z"], ["str"], ["removeAll"], ["add", "a"], ["str"], ["removeAllNull"], ["removeAll", "a", "b"], ["size"], ["str"]],
    [...abc, ["add", null], ["removeAll", null, "B"], ["str"]],
    [...abc, ["it"], ["removeAll", "x"], ["next"], ["removeAll", "b"], ["hasNext"], ["next"]],
    [...abc, ["it"], ["removeAll", "x", "y", "z", "c"], ["next"]],
    [...Array.from({ length: 40 }, (_, i): [string, string] => ["add", "k" + ((i * 7) % 40)]), ["str"], ["removeAll", ...Array.from({ length: 20 }, (_, i) => "k" + i * 2)], ["str"]],
  ] as [string, ...(string | null)[]][][]) {
    yield { fn: "linkedSet", ops };
  }
}

/** Patterns that Java refuses, beside ones much like them that it takes: which error, its index and whether there is a caret. */
const BROKEN = ["(", ")", "a)", "a)b(", "(a", "(a(b)", "((a)", "(a))", "(?:a", "(?:a))", "(a)(b)", "[", "a[", "a[]", "a[]]", "a[]b]", "[]-a]", "[]a", "[^", "[^]", "[^]]", "[^]a]", "[a", "[a-", "[-", "[a-b-", "[ab-", "[a[b", "[a[b]", "[a[]b]c]", "a{", "a{x", "a{x}", "a{}", "a{1", "a{1,", "a{1,2", "a{12", "a{1,x}", "a{,2}", "a{2,1}", "a{10,9}", "a{9,10}", "a{2,2}", "a{0}", "a{1,}", "a{12x}", "a{ab-12}", "{", "{1", "{x}", "({x}", "a|{x}", "^{x}", "\\\\{x}", "\\\\{1}", "\\\\{1", "a{1}{x", "(a{x)", "a[b(", "(a[b", "a)[b", "(a)b)c", "a+{x"];
function* brokenPatterns(): Generator<JdkCase> {
  for (const p of BROKEN) yield { fn: "patternCompile", p };
  for (const p of ["a[]]", "a[]b]", "[]-a]", "[^]]", "[^]a]", "[a[]b]c]", "a{1,}", "a{0}", "a{2,2}", "(a)(b)"]) yield { fn: "replaceAll", s: "aab a]b ab]aa[]c-^_\\", re: p, rep: "<$0>" };
}

/** A package's folder as ExcessBaggageChecker makes a regular expression of it: only its "\\" doubled. */
function* folderPatterns(): Generator<JdkCase> {
  for (const name of ["p", "p.q", "p (1)", "p (1", "p 1)", "p[1]", "p[1", "p]1", "p{1}", "p{1", "p{2,1}", "{p}", "{8c2f-01}", "p[]", "p[]]", "p+", "+p", "$p", "p$", "p^q", "p&&q", "p-q", "#p", "p'q", "p,q;r=s~t!u@v%20w"]) {
    for (const folder of ["C:\\f\\" + name + "\\", "C:\\f\\" + name]) yield { fn: "replaceAll", s: folder + "\\x.txt", re: folder.replace(/\\/g, "\\\\"), rep: "" };
  }
}

export function buildCases(): JdkCase[] {
  return [...cases(), ...boundaryCases(), ...arrayListChanges(), ...linkedSets(), ...brokenPatterns(), ...folderPatterns()];
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, "/")}` || process.argv[1]?.endsWith("jdk-cases.ts")) {
  process.stdout.write(JSON.stringify(buildCases()) + "\n");
}
