// Started as a copy of actyra/scorm12-conformance-port port/src/java/runtime.ts (commit eec5008).
// Extended for the 2004 port (profile "6", exception text and hierarchy, NPE mapping, bounds-checked
// access, Vector messages); every extension is checked against the jdk oracle (oracle/jdk-oracle.js).
/**
 * Java-semantics shim.
 *
 * The ADL test suite's behavior depends on JVM details (StringTokenizer collapsing empty
 * tokens, Integer/Double parsing rules, Vector bounds checks, Double.compareTo ordering,
 * exceptions that are swallowed or propagated). This module reproduces those details so
 * the TypeScript port answers exactly like the original classes.
 *
 * Profiles:
 *   "1.4" - rules of the JRE the SCORM 1.2 suite shipped for (1.3.1 / 1.4.2).
 *   "6"   - rules of the JRE the SCORM 2004 4th Ed. suite names (Java 5.0 u10+ / Java 6 u1-7). DEFAULT.
 *   "8"   - rules of the Java 8 runtime used to generate the oracle vectors.
 * Known differences: Java 7+ Integer.parseInt accepts a leading '+'; Java 5+ Double parsing
 * accepts hexadecimal floating-point literals ("0x1.8p1"). Regex differences: see regex.ts.
 */
import { javaClassOf, registerClass } from "./classes.ts";
// casing.ts imports throwJava from this module. The cycle is safe: neither module calls into the other
// while it is being evaluated, only later from functions.
import { javaGetType } from "./casing.ts";
import { System } from "./system.ts";


export type JavaProfile = "1.4" | "6" | "8";

let profile: JavaProfile = "6";

export function setJavaProfile(p: JavaProfile): void {
  profile = p;
}

export function getJavaProfile(): JavaProfile {
  return profile;
}

/** Exception hierarchy, by simple class name -> parent simple class name. */
const HIERARCHY: Record<string, string> = {
  Exception: "Throwable",
  Error: "Throwable",
  VirtualMachineError: "Error",
  InternalError: "VirtualMachineError",
  RuntimeException: "Exception",
  IllegalArgumentException: "RuntimeException",
  NumberFormatException: "IllegalArgumentException",
  IllegalStateException: "RuntimeException",
  UnsupportedOperationException: "RuntimeException",
  IndexOutOfBoundsException: "RuntimeException",
  ArrayIndexOutOfBoundsException: "IndexOutOfBoundsException",
  StringIndexOutOfBoundsException: "IndexOutOfBoundsException",
  NoSuchElementException: "RuntimeException",
  EmptyStackException: "RuntimeException",
  ConcurrentModificationException: "RuntimeException",
  NullPointerException: "RuntimeException",
  ArithmeticException: "RuntimeException",
  ClassCastException: "RuntimeException",
  NegativeArraySizeException: "RuntimeException",
  SecurityException: "RuntimeException",
  MissingResourceException: "RuntimeException",
  PatternSyntaxException: "IllegalArgumentException",
  CloneNotSupportedException: "Exception",
  ReflectiveOperationException: "Exception",
  ClassNotFoundException: "ReflectiveOperationException",
  PrivilegedActionException: "Exception",
  LinkageError: "Error",
  NoClassDefFoundError: "LinkageError",
  InterruptedException: "Exception",
  URISyntaxException: "Exception",
  IOException: "Exception",
  FileNotFoundException: "IOException",
  EOFException: "IOException",
  UTFDataFormatException: "IOException",
  UnsupportedEncodingException: "IOException",
  FileSystemException: "IOException",
  NoSuchFileException: "FileSystemException",
  AccessDeniedException: "FileSystemException",
  // Translated library classes that extend a JDK exception (their modules subclass JavaException).
  IllegalFieldValueException: "IllegalArgumentException",
  XNIException: "RuntimeException",
  XMLParseException: "XNIException",
  XMLConfigurationException: "XNIException",
  DVFactoryException: "RuntimeException",
  DatatypeException: "Exception",
  InvalidDatatypeValueException: "DatatypeException",
  URI$MalformedURIException: "IOException",
  MalformedURLException: "IOException",
  // org.xml.sax (src/java/sax.ts).
  ParserConfigurationException: "Exception",
  // org.jdom (src/java/jdom.ts).
  JDOMException: "Exception",
  JDOMParseException: "JDOMException",
  IllegalNameException: "IllegalArgumentException",
  IllegalTargetException: "IllegalArgumentException",
  IllegalDataException: "IllegalArgumentException",
  // org.jaxen (src/java/jaxen.ts).
  JaxenException: "Exception",
  XPathSyntaxException: "JaxenException",
  UnresolvableException: "JaxenException",
  FunctionCallException: "JaxenException",
  SAXException: "Exception",
  SAXParseException: "SAXException",
  SAXNotRecognizedException: "SAXException",
  SAXNotSupportedException: "SAXException",
  ObjectFactory$ConfigurationError: "Error",
  // org.w3c.dom (src/java/dom.ts).
  DOMException: "RuntimeException",
  EventException: "RuntimeException",
};

/** The simple name of an exception class's superclass, following the table above; null for Throwable. */
export function javaSuperclassName(cls: string): string | null {
  if (cls === "Throwable") return null;
  const parent = HIERARCHY[cls];
  if (parent === undefined) throw new Error(`javaSuperclassName: ${cls} is not a modeled exception class`);
  return parent;
}

/** Package of each class above, for Throwable.toString(). */
const PACKAGE: Record<string, string> = {
  NoSuchElementException: "java.util",
  EmptyStackException: "java.util",
  ConcurrentModificationException: "java.util",
  MissingResourceException: "java.util",
  PatternSyntaxException: "java.util.regex",
  URISyntaxException: "java.net",
  IOException: "java.io",
  FileNotFoundException: "java.io",
  EOFException: "java.io",
  UTFDataFormatException: "java.io",
  UnsupportedEncodingException: "java.io",
  FileSystemException: "java.nio.file",
  NoSuchFileException: "java.nio.file",
  AccessDeniedException: "java.nio.file",
  IllegalFieldValueException: "org.joda.time",
  XNIException: "org.apache.xerces.xni",
  XMLParseException: "org.apache.xerces.xni.parser",
  XMLConfigurationException: "org.apache.xerces.xni.parser",
  DVFactoryException: "org.apache.xerces.impl.dv",
  DatatypeException: "org.apache.xerces.impl.dv",
  InvalidDatatypeValueException: "org.apache.xerces.impl.dv",
  URI$MalformedURIException: "org.apache.xerces.util",
  MalformedURLException: "java.net",
  ParserConfigurationException: "javax.xml.parsers",
  JDOMException: "org.jdom",
  JDOMParseException: "org.jdom.input",
  IllegalNameException: "org.jdom",
  IllegalTargetException: "org.jdom",
  IllegalDataException: "org.jdom",
  JaxenException: "org.jaxen",
  XPathSyntaxException: "org.jaxen",
  UnresolvableException: "org.jaxen",
  FunctionCallException: "org.jaxen",
  SAXException: "org.xml.sax",
  SAXParseException: "org.xml.sax",
  SAXNotRecognizedException: "org.xml.sax",
  SAXNotSupportedException: "org.xml.sax",
  PrivilegedActionException: "java.security",
  ObjectFactory$ConfigurationError: "org.apache.xerces.util",
  DOMException: "org.w3c.dom",
  EventException: "org.w3c.dom.events",
};

/** A Java exception thrown by ported code. `javaClass` is the simple class name. */
export class JavaException extends Error {
  /**
   * The Throwable methods a call step may name on a translated exception that does not declare them
   * (test/lib/call-replay.ts method(); a subclass inherits the table): toString and getMessage, as the oracle
   * calls them on the JVM's object (replay xerces-dtd-dv.test.ts: DVFactoryException and DatatypeException).
   */
  static readonly $jdkMethods: Readonly<Record<string, string>> = { "toString()Ljava/lang/String;": "toString", "getMessage()Ljava/lang/String;": "getMessage" };
  readonly javaClass: string;
  /**
   * Throwable.getMessage(): null when the exception was created without a message. An empty message stays
   * empty, as in Java ("java.lang.X: " from toString(); jdk-oracle case "throwable").
   */
  readonly javaMessage: string | null;
  constructor(javaClass: string, message: string | null = null) {
    super(message === null || message === "" ? javaClass : `${javaClass}: ${message}`);
    this.name = "JavaException";
    this.javaClass = javaClass;
    this.javaMessage = message;
  }
  /** instanceof by Java class name, following the hierarchy above. */
  isA(cls: string): boolean {
    let c: string | undefined = this.javaClass;
    while (c !== undefined) {
      if (c === cls) return true;
      c = HIERARCHY[c];
    }
    return false;
  }
  getMessage(): string | null {
    return this.javaMessage;
  }
  /** getClass().getName(): the binary name, its package from the table above (java.lang when not listed). */
  className(): string {
    return (PACKAGE[this.javaClass] ?? "java.lang") + "." + this.javaClass;
  }
  /**
   * Throwable.toString(): the binary class name, then ": " and the message when there is one. The message is
   * getLocalizedMessage(), which is getMessage(), so a subclass that overrides getMessage (Xerces's
   * DatatypeException formats its key from a bundle) prints its own (#120).
   */
  override toString(): string {
    const name = this.className();
    const message = this.getMessage();
    return message === null ? name : name + ": " + message;
  }
  /**
   * Throwable.printStackTrace(): toString() on System.err, without the "\tat ..." frames, which name the
   * JVM's call stack and cannot be reproduced. A fidelity limit, recorded in translation-conventions.md
   * section 4 "printStackTrace": the oracle never records System.err, so nothing compares it.
   */
  printStackTrace(): void {
    System.err.println(this.toString());
  }
}

/**
 * A JavaScript TypeError from reading or writing a property of null is Java's NullPointerException.
 * Only null: Java has no undefined, so a read of undefined (a misspelled or uninitialized field, a plain
 * index out of range) is always a defect in the port, and must not pass for an NPE the original threw.
 */
const NULL_DEREF = /^Cannot (read|set) properties of null\b/;

/**
 * Maps anything thrown by ported code to the Java exception it stands for: JavaException as is, a null
 * dereference TypeError to NullPointerException (no message, as the JVM of the time gave none). Anything
 * else is a defect in the port and is returned as null so the caller rethrows it.
 */
export function asJava(e: unknown): JavaException | null {
  if (e instanceof JavaException) return e;
  if (e instanceof TypeError && NULL_DEREF.test(e.message)) return new JavaException("NullPointerException");
  return null;
}

export function isJava(e: unknown, cls: string): boolean {
  const j = asJava(e);
  return j !== null && j.isA(cls);
}

/**
 * The type filter of a Java `catch (Cls name)`: returns the exception when it is a `cls` (or subclass),
 * otherwise rethrows it unchanged, as the JVM passes on an exception no handler matches. Translations
 * write `catch ($e) { const name = caught($e, "Cls"); ... }`, so the filter's branch is tested here once
 * instead of appearing (mostly unreachable) in every translated handler.
 */
export function caught(e: unknown, cls: string): JavaException {
  const j = asJava(e);
  if (j === null || !j.isA(cls)) throw e;
  return j;
}

export function throwJava(cls: string, message: string | null = null): never {
  throw new JavaException(cls, message);
}

/**
 * A checked reference cast `(T) o` that can fail (translation-conventions.md section 4, "Casts"): null and
 * every T pass unchanged; anything else throws ClassCastException with HotSpot's message, "<class of o>
 * cannot be cast to <T>". `isT` is the T test the site can make (an `instanceof` of the translated classes
 * that implement T); `target` is T's Java name. A value whose Java class the port cannot name (a number
 * stands for several boxed types) is refused rather than given a guessed message.
 * Evidence: replay joda-format (AbstractInstant.compareTo given a String), recorded on Java 8.
 */
export function javaCheckCast<T>(o: unknown, isT: (v: unknown) => v is T, target: string): T | null {
  if (o === null || isT(o)) return o as T | null;
  const name = typeof o === "string" ? "java.lang.String" : typeof o === "object" ? javaClassOf(o as object) : undefined;
  if (name === undefined) throw new Error(`javaCheckCast: the Java class of a ${typeof o} is not known to the port`);
  throwJava("ClassCastException", `${name} cannot be cast to ${target}`);
}

/**
 * `new T[n]` (anewarray, newarray) as a JavaScript array: n elements of `fill`, which is null for a reference
 * type, 0 for a number and false for a boolean; a negative n is NegativeArraySizeException, without a message
 * on Java 8's HotSpot, where a plain `new Array(n)` would throw a RangeError. (A char[] is chars.newChars, a
 * byte[] an Int8Array.) Evidence: replay xerces-dtd-dv.test.ts (MixedContentModel and DFAContentModel given
 * a negative count).
 */
export function newArray<T>(n: number, fill: T): T[] {
  if (n < 0) throwJava("NegativeArraySizeException");
  return new Array<T>(n).fill(fill);
}

/** Java array read with bounds check (ArrayIndexOutOfBoundsException carries the index, as the JVM's did). */
export function at<T>(a: ArrayLike<T> | null, i: number): T {
  if (a === null) throwJava("NullPointerException");
  if (i < 0 || i >= a.length) throwJava("ArrayIndexOutOfBoundsException", String(i));
  return a[i];
}

/** Java array write with bounds check. */
export function aset<T>(a: { readonly length: number; [i: number]: T } | null, i: number, v: T): void {
  if (a === null) throwJava("NullPointerException");
  if (i < 0 || i >= a.length) throwJava("ArrayIndexOutOfBoundsException", String(i));
  a[i] = v;
}

/** String.charAt with Java's StringIndexOutOfBoundsException. */
export function javaCharAt(s: string, i: number): string {
  if (i < 0 || i >= s.length) throwJava("StringIndexOutOfBoundsException", "String index out of range: " + i);
  return s.charAt(i);
}

/** java.util.StringTokenizer with returnDelims=false: delimiters are a SET of chars; empty tokens never appear. */
/**
 * java.util.StringTokenizer(str, delims) without returned delimiters. The loop walks code points; Java
 * walks UTF-16 units unless a delimiter is a supplementary character. For a delimiter set of BMP
 * characters the two give the same tokens (a surrogate is never a BMP delimiter, and a lone one is its
 * own step either way), and every set ADL passes is BMP: ".", ",", " ", "&", File.separator. Checked
 * against the JVM by the jdk oracle's tokenizer cases. The (str, delims, true) form is a different
 * constructor and is not ported. StringTokenizer(str), which Xerces's list validators use, is
 * (str, " \t\n\r\f"): space, tab, newline, carriage return and form feed, all BMP (jdk-oracle tokenizer
 * cases with no delimiter argument).
 */
export class StringTokenizer {
  private readonly tokens: string[];
  private pos = 0;
  constructor(str: string | null, delims: string = " \t\n\r\f") {
    if (str === null) throwJava("NullPointerException");
    this.tokens = [];
    let cur = "";
    for (const ch of str) {
      if (delims.includes(ch)) {
        if (cur !== "") this.tokens.push(cur);
        cur = "";
      } else {
        cur += ch;
      }
    }
    if (cur !== "") this.tokens.push(cur);
  }
  countTokens(): number {
    return this.tokens.length - this.pos;
  }
  hasMoreTokens(): boolean {
    return this.pos < this.tokens.length;
  }
  nextToken(): string {
    if (this.pos >= this.tokens.length) throwJava("NoSuchElementException");
    return this.tokens[this.pos++];
  }
}

const DECIMAL_DIGIT_NUMBER = 9;

/**
 * Character.digit(ch, 10) for one UTF-16 code unit; -1 when not a decimal digit. The digit set is Java 8's
 * (javaGetType over the carried character data, profile site S7), not the engine's \p{Nd}: Node's newer
 * Unicode adds digits Java 8 rejects, such as U+A9F0..U+A9F9 (Unicode 7.0).
 */
export function javaDigit(unit: string): number {
  if (unit >= "0" && unit <= "9") return unit.charCodeAt(0) - 48;
  const cp = unit.charCodeAt(0);
  if (javaGetType(cp) !== DECIMAL_DIGIT_NUMBER) return -1;
  // Decimal digits occur in contiguous runs of ten starting at the digit zero (checked for every char by
  // jdk-oracle:caseTable digit).
  let start = cp;
  while (start > 0 && javaGetType(start - 1) === DECIMAL_DIGIT_NUMBER) start--;
  return (cp - start) % 10;
}

/**
 * Character.digit(ch, radix) for one UTF-16 code unit: a decimal digit (javaDigit), or a Latin letter, ASCII
 * or fullwidth (U+FF21..U+FF3A, U+FF41..U+FF5A), as 10 plus its place in the alphabet; -1 when the value is
 * not below the radix. Checked for every char at radix 16 by jdk-oracle:caseTable digit16.
 */
export function javaDigitRadix(unit: string, radix: number): number {
  const c = unit.charCodeAt(0);
  let d = javaDigit(unit);
  if (d < 0) {
    if (c >= 0x41 && c <= 0x5a) d = c - 0x41 + 10;
    else if (c >= 0x61 && c <= 0x7a) d = c - 0x61 + 10;
    else if (c >= 0xff21 && c <= 0xff3a) d = c - 0xff21 + 10;
    else if (c >= 0xff41 && c <= 0xff5a) d = c - 0xff41 + 10;
  }
  return d < radix ? d : -1;
}

/**
 * Integer.toString(int i, int radix), Java 8's code: a radix outside 2..36 becomes 10; digits are 0-9 then
 * lower-case a-z, with a "-" for a negative i (Integer.MIN_VALUE included, which Java builds from the negative
 * side). JavaScript's Number.prototype.toString(radix) gives the same text for every int in 2..36.
 */
export function javaIntegerToString(i: number, radix: number): string {
  const r = radix < 2 || radix > 36 ? 10 : radix;
  return (i | 0).toString(r);
}

/**
 * Integer.parseInt(String, int radix), Java 8's code: the radix checked against 2..36, an optional sign
 * ("+" only under profile "8", site S4, as parseJavaInt), and the overflow tests against limit and multmin,
 * so every rejected string gives the same message as Java's.
 */
export function parseJavaIntRadix(s: string | null, radix: number): number {
  if (s === null) throwJava("NumberFormatException", "null");
  if (radix < 2) throwJava("NumberFormatException", "radix " + radix + " less than Character.MIN_RADIX");
  if (radix > 36) throwJava("NumberFormatException", "radix " + radix + " greater than Character.MAX_RADIX");
  const bad = `For input string: "${s}"`;
  const len = s.length;
  if (len === 0) throwJava("NumberFormatException", bad);
  let result = 0;
  let negative = false;
  let i = 0;
  let limit = -2147483647;
  const first = s[0];
  if (first < "0") {
    if (first === "-") {
      negative = true;
      limit = -2147483648;
    } else if (first !== "+" || profile !== "8") {
      throwJava("NumberFormatException", bad);
    }
    if (len === 1) throwJava("NumberFormatException", bad);
    i++;
  }
  const multmin = Math.trunc(limit / radix);
  while (i < len) {
    const digit = javaDigitRadix(s[i++], radix);
    if (digit < 0) throwJava("NumberFormatException", bad);
    if (result < multmin) throwJava("NumberFormatException", bad);
    result *= radix;
    if (result < limit + digit) throwJava("NumberFormatException", bad);
    result -= digit;
  }
  return negative ? result : 0 - result;
}

/** new Integer(String) / Integer.parseInt(String) (radix 10). */
export function parseJavaInt(s: string | null): number {
  if (s === null) throwJava("NumberFormatException", "null");
  const len = s.length;
  if (len === 0) throwJava("NumberFormatException", `For input string: "${s}"`);
  let i = 0;
  let negative = false;
  const first = s[0];
  if (first === "-" || (first === "+" && profile === "8")) {
    negative = first === "-";
    i = 1;
    if (len === 1) throwJava("NumberFormatException", `For input string: "${s}"`);
  }
  let result = 0;
  for (; i < len; i++) {
    const d = javaDigit(s[i]);
    if (d < 0) throwJava("NumberFormatException", `For input string: "${s}"`);
    result = result * 10 + d;
    if (result > 2147483648) throwJava("NumberFormatException", `For input string: "${s}"`);
  }
  if (!negative && result > 2147483647) throwJava("NumberFormatException", `For input string: "${s}"`);
  return negative ? -result : result;
}

/**
 * A Java `long` result: arithmetic on longs wraps at 64 bits (two's complement), BigInt does not. Every
 * long-typed `+`, `-`, `*` in a translation is wrapped: `l = toJavaLong(l + toJavaLong(a * 60n))`.
 */
export function toJavaLong(v: bigint): bigint {
  return BigInt.asIntN(64, v);
}

/*
 * The long instructions BigInt does not match by itself (jdk-oracle case "long", against the JVM's own
 * ldiv, lrem, lshl, lshr, lushr and l2i through oracle/stubs/portoracle/LongOps.java):
 *  - ldiv and lrem truncate toward zero, as BigInt's / and % do, but a zero divisor is ArithmeticException
 *    "/ by zero" (BigInt throws a RangeError), and Long.MIN_VALUE / -1 wraps back to Long.MIN_VALUE;
 *  - the shift count is masked to its low 6 bits (x << 64 is x, x << -1 is x << 63), and >>> shifts the
 *    unsigned 64-bit value;
 *  - (int) of a long keeps its low 32 bits as a signed int.
 */

/** `a / b` on longs (ldiv). */
export function javaLongDiv(a: bigint, b: bigint): bigint {
  if (b === 0n) throwJava("ArithmeticException", "/ by zero");
  return toJavaLong(a / b);
}

/**
 * `a % b` on ints (irem): the sign of the dividend, a zero divisor ArithmeticException "/ by zero" (JavaScript's
 * % gives NaN), and Integer.MIN_VALUE % -1 is 0 (JavaScript's gives -0). Checked against the JVM's irem
 * (jdk-oracle case "long", op "irem").
 */
export function javaIntRem(a: number, b: number): number {
  if (b === 0) throwJava("ArithmeticException", "/ by zero");
  return (a % b) | 0;
}

/** `a % b` on longs (lrem): the sign of the dividend. */
export function javaLongRem(a: bigint, b: bigint): bigint {
  if (b === 0n) throwJava("ArithmeticException", "/ by zero");
  return a % b;
}

/** `a << n` on a long (lshl); n is the int shift count. */
export function javaLongShl(a: bigint, n: number): bigint {
  return toJavaLong(a << BigInt(n & 63));
}

/** `a >> n` on a long (lshr): sign-extending. */
export function javaLongShr(a: bigint, n: number): bigint {
  return a >> BigInt(n & 63);
}

/** `a >>> n` on a long (lushr): zero-filling. */
export function javaLongUshr(a: bigint, n: number): bigint {
  return toJavaLong(BigInt.asUintN(64, a) >> BigInt(n & 63));
}

/** `(int) a` for a long (l2i). */
export function javaLongToInt(a: bigint): number {
  return Number(BigInt.asIntN(32, a));
}

/**
 * Long.parseLong(String) (radix 10), returned as a bigint because a JavaScript number cannot hold every
 * long; callers do their long arithmetic in BigInt. Same sign rules and messages as parseJavaInt.
 */
export function parseJavaLong(s: string | null): bigint {
  if (s === null) throwJava("NumberFormatException", "null");
  const len = s.length;
  const bad = (): never => throwJava("NumberFormatException", `For input string: "${s}"`);
  if (len === 0) bad();
  let i = 0;
  let negative = false;
  const first = s[0];
  if (first === "-" || (first === "+" && profile === "8")) {
    negative = first === "-";
    i = 1;
    if (len === 1) bad();
  }
  let result = 0n;
  for (; i < len; i++) {
    const d = javaDigit(s[i]);
    if (d < 0) bad();
    result = result * 10n + BigInt(d);
    if (result > 9223372036854775808n) bad();
  }
  if (!negative && result > 9223372036854775807n) bad();
  return negative ? -result : result;
}

const DEC_RE =/^[+-]?(?:(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)[fFdD]?$/;
const SPECIAL_RE = /^([+-]?)(NaN|Infinity)$/;
const HEX_RE = /^([+-]?)0[xX]([0-9a-fA-F]*)(?:\.([0-9a-fA-F]*))?[pP]([+-]?\d+)[fFdD]?$/;

/** String.trim(): strips every char <= U+0020 from both ends. */
/**
 * String.replace(char oldChar, char newChar): every occurrence of the one char, chars carried as one-unit
 * strings (so a surrogate half matches alone, inside a pair too). Not a regex. The receiver is the caller's
 * deref.
 */
export function javaReplaceChar(s: string, oldChar: string, newChar: string): string {
  return s.split(oldChar).join(newChar);
}

export function javaTrim(s: string): string {
  let a = 0;
  let b = s.length;
  while (a < b && s.charCodeAt(a) <= 32) a++;
  while (b > a && s.charCodeAt(b - 1) <= 32) b--;
  return s.slice(a, b);
}

/** new Double(String) / Double.valueOf(String). */
export function parseJavaDouble(s: string | null): number {
  if (s === null) throwJava("NullPointerException");
  const t = javaTrim(s);
  const bad = (): never => throwJava("NumberFormatException", t === "" ? "empty String" : `For input string: "${t}"`);
  if (t === "") bad();
  const sp = SPECIAL_RE.exec(t);
  if (sp) {
    if (sp[2] === "NaN") return Number.NaN;
    return sp[1] === "-" ? -Infinity : Infinity;
  }
  if (DEC_RE.test(t)) {
    const body = /[fFdD]$/.test(t) ? t.slice(0, -1) : t;
    return Number(body);
  }
  if (profile !== "1.4") {
    const hx = HEX_RE.exec(t);
    if (hx && (hx[2] + (hx[3] ?? "")).length > 0) {
      const intPart = hx[2];
      const frac = hx[3] ?? "";
      let mant = 0;
      for (const c of intPart + frac) mant = mant * 16 + parseInt(c, 16);
      const v = mant * Math.pow(2, parseInt(hx[4], 10) - 4 * frac.length);
      return hx[1] === "-" ? -v : v;
    }
  }
  return bad();
}

/** Double.compareTo: total order with -0.0 < 0.0 and NaN greater than everything (NaN == NaN). */
export function compareJavaDouble(a: number, b: number): number {
  if (Number.isNaN(a)) return Number.isNaN(b) ? 0 : 1;
  if (Number.isNaN(b)) return -1;
  if (a < b) return -1;
  if (a > b) return 1;
  if (a === 0 && b === 0) {
    const na = Object.is(a, -0);
    const nb = Object.is(b, -0);
    if (na === nb) return 0;
    return na ? -1 : 1;
  }
  return 0;
}

/** (byte) v for an int v: the low 8 bits, as a signed value (-128..127). */
export function toJavaByte(v: number): number {
  return (v << 24) >> 24;
}

/** (long) d, the JVM's d2l: NaN is 0, values beyond the long range clamp to Long.MIN_VALUE / MAX_VALUE. */
export function doubleToJavaLong(d: number): bigint {
  if (Number.isNaN(d)) return 0n;
  if (d >= 9223372036854775807) return 9223372036854775807n; // 2^63 as a double
  if (d <= -9223372036854775808) return -9223372036854775808n;
  return BigInt(Math.trunc(d));
}

/**
 * Math.round(double) -> long. Profile site S6 (docs/design/java-profile-sites.md): Java 5 and 6 define it
 * as (long) Math.floor(a + 0.5), which rounds 0.49999999999999994 to 1 and odd integers above 2^52 up
 * by one (the + 0.5 itself rounds); Java 7 and later round to the nearest long, ties toward positive
 * infinity, which is JavaScript's Math.round. Both then convert as (long) does.
 */
export function javaRound(d: number): bigint {
  return doubleToJavaLong(profile === "8" ? Math.round(d) : Math.floor(d + 0.5));
}

/**
 * The null check the JVM makes on every method call through a reference (`s.equals(x)`, `v.size()`):
 * NullPointerException for null, otherwise the value. Needed where a translation turns the call into an
 * operator that does not dereference (`deref(s) === x` for `s.equals(x)`), so Java's NPE is not lost.
 */
/**
 * Object.clone() on a class that implements Cloneable: a new object of the same runtime class whose fields
 * hold the same values (a shallow copy; a Vector field is shared, not copied, as in Java). Translated
 * fields are own enumerable properties, so Object.assign copies every one of them, private ones included.
 */
export function javaClone<T extends object>(o: T): T {
  return Object.assign(Object.create(Object.getPrototypeOf(o) as object) as T, o);
}

export function deref<T>(v: T | null): T {
  if (v === null) throwJava("NullPointerException");
  return v;
}

/**
 * Object.hashCode() for an object whose class does not override it (System.identityHashCode). Java leaves
 * the value unspecified; HotSpot run with -XX:hashCode=2 gives every object 1, and the oracle records with
 * that flag (oracle/run-oracle.ts), so 1 is a value the original itself produces. jdk-oracle case
 * "identityHash" checks the flag's effect on the oracle's JVM.
 */
export const JAVA_IDENTITY_HASH = 1;

/**
 * System.identityHashCode(o): JAVA_IDENTITY_HASH for every object, 0 for null (jdk-oracle cases
 * "identityHash" and "identityHashNull").
 */
export function javaIdentityHashCode(o: object | null): number {
  return o === null ? 0 : JAVA_IDENTITY_HASH;
}

/**
 * o.hashCode() as a virtual call on an object: its class's own hashCode() when the translation defines one,
 * otherwise Object's, the identity hash above. A null receiver is a NullPointerException, as the call is.
 * Strings and numbers are refused: their hashCode is String's or the box's, not this one.
 */
export function javaObjectHashCode(o: object | null): number {
  if (o === null) throwJava("NullPointerException");
  if (typeof o !== "object") throw new Error("javaObjectHashCode: not an object: " + String(o));
  const h = (o as { hashCode?: unknown }).hashCode;
  if (typeof h === "function") return (h as () => number).call(o) | 0;
  return JAVA_IDENTITY_HASH;
}

/**
 * String.valueOf(Object): "null" for null, a String as itself, an object through its own toString() when its
 * class defines one, otherwise Object.toString(): the Java class name, "@" and hashCode() in hex (the
 * identity hash above for a class that does not override hashCode). Numbers and booleans are refused: their
 * text depends on the box's type, which a bare JavaScript value does not carry.
 */
export function javaStringValueOf(o: unknown): string {
  if (o === null || o === undefined) return "null";
  if (typeof o === "string") return o;
  if (typeof o !== "object") throw new Error("javaStringValueOf: not a String or object: " + String(o));
  const t = (o as { toString(): string }).toString;
  if (t !== Object.prototype.toString) return t.call(o);
  const name = javaClassOf(o);
  if (name === undefined) throw new Error("javaStringValueOf: not an instance of a translated class");
  return name + "@" + (javaObjectHashCode(o) >>> 0).toString(16);
}

/**
 * String.valueOf(Object) for an array whose elements are objects of the class named: "null" for null,
 * otherwise Object.toString(), as arrays do not override it: the array class's name ("[L", the element
 * class, ";"), "@" and the identity hash in hex (jdk-oracle case "arrayString"). LmsDetailedLogWriter.run()
 * puts its OutputStreamWriter[] through string conversion this way.
 */
export function javaObjectArrayStringValueOf(a: readonly unknown[] | null, elementClass: string): string {
  if (a === null) return "null";
  return "[L" + elementClass + ";@" + (JAVA_IDENTITY_HASH >>> 0).toString(16);
}

/**
 * String.valueOf(Object) for an array of a primitive type: "null" for null, otherwise Object.toString(), the
 * array class's name (its descriptor, "[C" for a char[]), "@" and the identity hash in hex.
 * XMLEntityManager$ScannedEntity.toString puts its char[] through string conversion this way. Evidence: replay
 * xerces-entity-manager.test.ts (ScannedEntity.toString, its ch an array and null).
 */
export function javaPrimitiveArrayStringValueOf(a: object | null, descriptor: string): string {
  if (a === null) return "null";
  return descriptor + "@" + (JAVA_IDENTITY_HASH >>> 0).toString(16);
}

/** Java equals(): String/number by value, objects through their own equals() when they define one. */
export function javaEquals(a: unknown, b: unknown): boolean {
  if (a === null || a === undefined) return b === null || b === undefined;
  if (typeof a === "object" && typeof (a as { equals?: unknown }).equals === "function") {
    return (a as { equals(o: unknown): boolean }).equals(b);
  }
  return a === b;
}

/**
 * java.util.Vector with the JDK's bounds checks and exception messages, as recorded on Java 8 (Java 6 is
 * not checked):
 * get/set/remove(int) say "Array index out of range: i", elementAt/setElementAt/removeElementAt say
 * "i >= size", insertElementAt/add(int, E) say "i > size"; a negative index mostly fails on the backing
 * array, whose message is the bare index. Two exceptions, recorded on Java 8 (jdk-oracle:vector):
 * removeElementAt checks a negative index itself and throws ArrayIndexOutOfBoundsException(int), "Array
 * index out of range: i"; insertElementAt (and add(int, E)) fails inside System.arraycopy, with no message.
 */
export class JavaVector<T> {
  /** Registered (bottom of module) so call scenarios can construct one as `new java.util.Vector()`. */
  static readonly $javaName: string = "java.util.Vector";
  /** The method a call scenario may name (test/lib/call-replay.ts). */
  static readonly $jdkMethods: Readonly<Record<string, string>> = { "addElement(Ljava/lang/Object;)V": "addElement" };
  static new$(): JavaVector<unknown> {
    return new JavaVector<unknown>();
  }
  /**
   * new Vector(int initialCapacity): an empty Vector; the capacity is not observable apart from the refusal of
   * a negative one, IllegalArgumentException "Illegal Capacity: <n>" (Vector(int, int)).
   */
  static new$I(initialCapacity: number): JavaVector<unknown> {
    if (initialCapacity < 0) throwJava("IllegalArgumentException", "Illegal Capacity: " + initialCapacity);
    return new JavaVector<unknown>();
  }
  /** new Vector(int initialCapacity, int capacityIncrement): as new$I; the increment is not observable. */
  static new$II(initialCapacity: number, _capacityIncrement: number): JavaVector<unknown> {
    return JavaVector.new$I(initialCapacity);
  }
  /**
   * new Vector(Collection): the collection's elements in its toArray() order; NullPointerException for a null
   * collection, as Java's c.toArray() gives. Its one ADL caller, MessageCollection.add(Collection), throws
   * right after it in every case (src/org/adl/util/MessageCollection.ts), so the copy is never observed there.
   */
  static new$Collection<T>(c: { toArray(): T[] } | null): JavaVector<T> {
    if (c === null) throwJava("NullPointerException");
    const v = new JavaVector<T>();
    v.items = [...c.toArray()];
    return v;
  }

  private items: T[] = [];

  /**
   * AbstractCollection.toString(): "[a, b]", each element by String.valueOf. A number element is refused:
   * Java prints an Integer and a Double differently ("1" / "1.0") and a JS number does not say which.
   */
  toString(): string {
    return (
      "[" +
      this.items
        .map((x) => {
          if (x === (this as unknown)) return "(this Collection)";
          if (typeof x === "number") throw new Error("JavaVector.toString: number element (Integer or Double?) is not ported");
          return String(x);
        })
        .join(", ") +
      "]"
    );
  }
  private neg(i: number): void {
    if (i < 0) throwJava("ArrayIndexOutOfBoundsException", String(i));
  }
  size(): number {
    return this.items.length;
  }
  isEmpty(): boolean {
    return this.items.length === 0;
  }
  elementAt(i: number): T {
    if (i >= this.items.length) throwJava("ArrayIndexOutOfBoundsException", i + " >= " + this.items.length);
    this.neg(i);
    return this.items[i];
  }
  get(i: number): T {
    if (i >= this.items.length) throwJava("ArrayIndexOutOfBoundsException", "Array index out of range: " + i);
    this.neg(i);
    return this.items[i];
  }
  set(i: number, v: T): T {
    if (i >= this.items.length) throwJava("ArrayIndexOutOfBoundsException", "Array index out of range: " + i);
    this.neg(i);
    const old = this.items[i];
    this.items[i] = v;
    return old;
  }
  setElementAt(v: T, i: number): void {
    if (i >= this.items.length) throwJava("ArrayIndexOutOfBoundsException", i + " >= " + this.items.length);
    this.neg(i);
    this.items[i] = v;
  }
  /** add(E): always true. */
  add(v: T): boolean {
    this.items.push(v);
    return true;
  }
  /** add(int, E) == insertElementAt(E, int) */
  addAt(i: number, v: T): void {
    this.insertElementAt(v, i);
  }
  insertElementAt(v: T, i: number): void {
    if (i > this.items.length) throwJava("ArrayIndexOutOfBoundsException", i + " > " + this.items.length);
    if (i < 0) throwJava("ArrayIndexOutOfBoundsException"); // System.arraycopy: no message
    this.items.splice(i, 0, v);
  }
  addElement(v: T): void {
    this.items.push(v);
  }
  /** remove(int) */
  removeAt(i: number): T {
    if (i >= this.items.length) throwJava("ArrayIndexOutOfBoundsException", "Array index out of range: " + i);
    this.neg(i);
    return this.items.splice(i, 1)[0];
  }
  removeElementAt(i: number): void {
    if (i >= this.items.length) throwJava("ArrayIndexOutOfBoundsException", i + " >= " + this.items.length);
    if (i < 0) throwJava("ArrayIndexOutOfBoundsException", "Array index out of range: " + i); // new ArrayIndexOutOfBoundsException(int)
    this.items.splice(i, 1);
  }
  /** remove(Object) */
  remove(o: unknown): boolean {
    const i = this.indexOf(o);
    if (i < 0) return false;
    this.items.splice(i, 1);
    return true;
  }
  indexOf(o: unknown): number {
    for (let i = 0; i < this.items.length; i++) if (javaEquals(o, this.items[i])) return i;
    return -1;
  }
  contains(o: unknown): boolean {
    return this.indexOf(o) >= 0;
  }
  firstElement(): T {
    if (this.items.length === 0) throwJava("NoSuchElementException");
    return this.items[0];
  }
  lastElement(): T {
    if (this.items.length === 0) throwJava("NoSuchElementException");
    return this.items[this.items.length - 1];
  }
  removeAllElements(): void {
    this.items = [];
  }
  /** setSize(int): cut, or filled up with nulls; a negative size fails at elementData[-1] before anything is cut. */
  setSize(newSize: number): void {
    if (newSize < 0) {
      throwJava("ArrayIndexOutOfBoundsException", String(newSize));
    }
    while (this.items.length < newSize) this.items.push(null as T);
    this.items.length = newSize;
  }
  clear(): void {
    this.items = [];
  }
  toArray(): T[] {
    return [...this.items];
  }
  /** clone(): a new Vector of the same elements; a Stack's is a Stack. */
  clone(): JavaVector<T> {
    const v = javaClone(this);
    v.items = [...this.items];
    return v;
  }
  /** ensureCapacity(int): the capacity is not observable, so nothing happens. */
  ensureCapacity(_minCapacity: number): void {}
}

/** The test of a cast to java.util.Vector. */
export const isJavaVector = (o: unknown): o is JavaVector<unknown> => o instanceof JavaVector;

/**
 * java.util.Stack, as XMLEntityManager's entity stack uses it: push, pop, and Vector's size, elementAt and
 * removeAllElements. Java 8: push is addElement and returns its argument; pop takes the top through peek,
 * which throws EmptyStackException (no message) on an empty stack, then removes it. Evidence: jdk-oracle
 * case "vector" (the newStack ops).
 */
export class JavaStack<T> extends JavaVector<T> {
  static override readonly $javaName: string = "java.util.Stack";
  /** The methods a replayed call may use (test/lib/call-replay.ts): a parser's stack seen from outside. */
  static override readonly $jdkMethods: Readonly<Record<string, string>> = { ...JavaVector.$jdkMethods, "size()I": "size" };
  static override new$(): JavaStack<unknown> {
    return new JavaStack<unknown>();
  }
  push(e: T): T {
    this.addElement(e);
    return e;
  }
  pop(): T {
    const n = this.size();
    const e = this.peek();
    this.removeElementAt(n - 1);
    return e;
  }
  peek(): T {
    const n = this.size();
    if (n === 0) throwJava("EmptyStackException");
    return this.elementAt(n - 1);
  }
}

/**
 * String.valueOf(Object) for a String: null becomes "null". Used for values arriving from JavaScript through
 * LiveConnect, and where string concatenation (`+`) joins two Strings that may both be null, which JavaScript
 * also writes as "null" but TypeScript will not type-check.
 */
export function javaValueOf(s: string | null): string {
  return s === null ? "null" : s;
}

/** s.concat(t): t appended; a null t is a NullPointerException (Java reads t's length first). */
export function javaConcat(s: string, t: string | null): string {
  if (t === null) throwJava("NullPointerException");
  return s + t;
}

/**
 * System.arraycopy between arrays the port keeps as plain ones (int[], Object[]); char[]s have arraycopyChars (chars.ts),
 * with the same checks: NullPointerException for a null array, ArrayIndexOutOfBoundsException without a message for a
 * range outside either array or a negative length. A copy within one array is made as through a temporary array.
 */
export function arraycopy<T>(src: readonly T[] | null, srcPos: number, dst: T[] | null, dstPos: number, length: number): void {
  if (src === null || dst === null) throwJava("NullPointerException");
  if (srcPos < 0 || dstPos < 0 || length < 0 || srcPos + length > src.length || dstPos + length > dst.length) throwJava("ArrayIndexOutOfBoundsException");
  const run = src.slice(srcPos, srcPos + length);
  for (let i = 0; i < length; i++) dst[dstPos + i] = run[i];
}

/** String.compareTo(String): the difference of the first UTF-16 units that differ, otherwise of the lengths. */
export function javaStringCompare(s: string, t: string): number {
  const n = Math.min(s.length, t.length);
  for (let i = 0; i < n; i++) {
    const d = s.charCodeAt(i) - t.charCodeAt(i);
    if (d !== 0) return d;
  }
  return s.length - t.length;
}

/** String.substring(begin[, end]) with the JDK's checks and messages (same in Java 6 and 8). */
export function javaSubstring(s: string, begin: number, end: number = s.length): string {
  const oor = (i: number): never => throwJava("StringIndexOutOfBoundsException", "String index out of range: " + i);
  if (begin < 0) oor(begin);
  if (end > s.length) oor(end);
  if (end - begin < 0) oor(end - begin);
  return s.substring(begin, end);
}

registerClass(JavaVector);
registerClass(JavaStack);
