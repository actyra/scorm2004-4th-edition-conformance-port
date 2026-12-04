/**
 * java.net.URI: the members ADL uses (ledger/jdk-surface.json: URIValidator's `new URI(String)` and
 * `URI.equals(Object)`), translated statement for statement from JDK 8u
 * src/share/classes/java/net/URI.java (openjdk/jdk8u): the constructor's Parser with `parse(false)`, the
 * character-class masks, and equals with equal / equalIgnoringCase / toLower. Nothing else of URI is
 * ported (no resolve, normalize, toString or getters): ADL calls none of it.
 *
 * Profile site S8 (docs/design/java-profile-sites.md): JDK 6's URI.java (openjdk/jdk6 3e49aa8763)
 * differs from 8u in two places these members reach, and the profile picks between them:
 *   S8a  equal(): Java 8 returns false when s has '%' where t does not; Java 6 compares the two chars
 *        after s's '%' with t's chars at those places whatever t has at the '%'.
 *   S8b  match(): Java 8 rejects U+0000 outright; Java 6 reads bit 0 of the low mask, which is
 *        L_ESCAPED, so NUL passes wherever escapes are allowed.
 *
 * Reference identity (docs/design/translation-conventions.md, R3 and R4): equals compares
 * `this.authority == that.authority` and equal / equalIgnoringCase start with `s == t`. Here they are
 * content comparisons. The results are the same: equal strings pass the content checks that follow the
 * fast path anyway, and the same authority text always parses to the same userInfo, host and port.
 *
 * Character data: scanEscape's Character.isSpaceChar is Java 8's (casing.ts javaIsSpaceChar, over the
 * carried tables, profile site S7; checked char by char by the jdk oracle's spaceIso table), so U+180E, a space separator in Unicode 6.2 but not in the engine's Unicode, is
 * rejected as Java 8 rejects it.
 */
import { javaIsISOControl as isISOControl, javaIsSpaceChar as isSpaceChar } from "../casing.ts";
import { JavaException, caught, getJavaProfile, isJava, javaCharAt, javaSubstring, parseJavaInt } from "../runtime.ts";

/** java.net.URISyntaxException, with getInput / getReason / getIndex and Java's getMessage format. */
export class URISyntaxException extends JavaException {
  private readonly input: string;
  private readonly reason: string;
  private readonly index: number;
  constructor(input: string, reason: string, index = -1) {
    super("URISyntaxException", URISyntaxException.message(input, reason, index));
    this.input = input;
    this.reason = reason;
    this.index = index;
  }
  /** getMessage(): reason, then " at index " and the index when it is not -1, then ": " and the input. */
  private static message(input: string, reason: string, index: number): string {
    let sb = reason;
    if (index > -1) {
      sb += " at index ";
      sb += String(index);
    }
    sb += ": ";
    sb += input;
    return sb;
  }
  getInput(): string {
    return this.input;
  }
  getReason(): string {
    return this.reason;
  }
  getIndex(): number {
    return this.index;
  }
}

/** One UTF-16 unit of s as a number (Java char), with String.charAt's bounds check. */
function ch(s: string, i: number): number {
  return javaCharAt(s, i).charCodeAt(0);
}

export class URI {
  static readonly $javaName: string = "java.net.URI";

  // -- Properties and components of this instance --
  private scheme: string | null = null;
  private fragment: string | null = null;
  private authority: string | null = null;
  private userInfo: string | null = null;
  private host: string | null = null;
  private port: number = -1;
  private path: string | null = null;
  private query: string | null = null;
  private schemeSpecificPart: string | null = null;
  private string: string | null = null;

  private constructor() {}

  /** URI(String str): `new Parser(str).parse(false)`. */
  static new$S(str: string | null): URI {
    const u = new URI();
    new Parser(u, str).parse(false);
    return u;
  }

  /** The raw components, for the parity test only (they are what getRawX() returns in Java). */
  rawComponents(): Record<string, string | number | boolean | null> {
    return {
      scheme: this.scheme,
      ssp: this.schemeSpecificPart,
      authority: this.authority,
      userInfo: this.userInfo,
      host: this.host,
      port: this.port,
      path: this.path,
      query: this.query,
      fragment: this.fragment,
      opaque: this.isOpaque(),
    };
  }

  isOpaque(): boolean {
    return this.path === null;
  }

  equals(ob: unknown): boolean {
    // Dead in the original: URIValidator.compare, the only caller, passes a URI it has just constructed, never the receiver.
    /* node:coverage ignore next */
    if (ob === this) return true;
    // Dead in the original: URIValidator.compare, the only caller, always passes a URI.
    /* node:coverage ignore next */
    if (!(ob instanceof URI)) return false;
    const that = ob;
    if (this.isOpaque() !== that.isOpaque()) return false;
    if (!equalIgnoringCase(this.scheme, that.scheme)) return false;
    if (!equal(this.fragment, that.fragment)) return false;

    // Opaque
    if (this.isOpaque()) return equal(this.schemeSpecificPart, that.schemeSpecificPart);

    // Hierarchical
    if (!equal(this.path, that.path)) return false;
    if (!equal(this.query, that.query)) return false;

    // Authorities
    if (this.authority === that.authority) return true; // R3: == in Java, see the header
    if (this.host !== null) {
      // Server-based
      if (!equal(this.userInfo, that.userInfo)) return false;
      if (!equalIgnoringCase(this.host, that.host)) return false;
      if (this.port !== that.port) return false;
    } else if (this.authority !== null) {
      // Registry-based
      if (!equal(this.authority, that.authority)) return false;
    } else if (this.authority !== that.authority) {
      return false;
    }

    return true;
  }

  /** The parser writes the components; package access for Parser, as Java's inner class had. */
  static set(u: URI, field: "scheme" | "fragment" | "authority" | "userInfo" | "host" | "path" | "query" | "schemeSpecificPart" | "string", v: string | null): void {
    u[field] = v;
  }
  static setPort(u: URI, v: number): void {
    u.port = v;
  }
}

// -- Equality, comparison, hash code, toString, and serialization --

// US-ASCII only
function toLower(c: number): number {
  if (c >= 0x41 && c <= 0x5a) return c + (0x61 - 0x41);
  return c;
}

function equal(s: string | null, t: string | null): boolean {
  if (s === t) return true; // R4: == in Java, see the header
  if (s !== null && t !== null) {
    if (s.length !== t.length) return false;
    if (s.indexOf("%") < 0) return s === t;
    const n = s.length;
    for (let i = 0; i < n; ) {
      const c = ch(s, i);
      const d = ch(t, i);
      if (c !== 0x25) {
        if (c !== d) return false;
        i++;
        continue;
      }
      // S8a: added in Java 7/8; Java 6 compares the escape's digits whatever t has at the '%'.
      if (getJavaProfile() === "8" && d !== 0x25) return false;
      i++;
      if (toLower(ch(s, i)) !== toLower(ch(t, i))) return false;
      i++;
      if (toLower(ch(s, i)) !== toLower(ch(t, i))) return false;
      i++;
    }
    return true;
  }
  return false;
}

// US-ASCII only
function equalIgnoringCase(s: string | null, t: string | null): boolean {
  if (s === t) return true; // R4
  if (s !== null && t !== null) {
    const n = s.length;
    if (t.length !== n) return false;
    for (let i = 0; i < n; i++) {
      if (toLower(ch(s, i)) !== toLower(ch(t, i))) return false;
    }
    return true;
  }
  return false;
}

// -- Character classes for parsing --

// Compute the low-order mask for the characters in the given string
function lowMask(chars: string): bigint {
  const n = chars.length;
  let m = 0n;
  for (let i = 0; i < n; i++) {
    const c = ch(chars, i);
    if (c < 64) m |= 1n << BigInt(c);
  }
  return m;
}

// Compute the high-order mask for the characters in the given string
function highMask(chars: string): bigint {
  const n = chars.length;
  let m = 0n;
  for (let i = 0; i < n; i++) {
    const c = ch(chars, i);
    if (c >= 64 && c < 128) m |= 1n << BigInt(c - 64);
  }
  return m;
}

// Compute a low-order mask for the characters between first and last, inclusive
function lowMaskRange(first: string, last: string): bigint {
  let m = 0n;
  const f = Math.max(Math.min(first.charCodeAt(0), 63), 0);
  const l = Math.max(Math.min(last.charCodeAt(0), 63), 0);
  for (let i = f; i <= l; i++) m |= 1n << BigInt(i);
  return m;
}

// Compute a high-order mask for the characters between first and last, inclusive
function highMaskRange(first: string, last: string): bigint {
  let m = 0n;
  const f = Math.max(Math.min(first.charCodeAt(0), 127), 64) - 64;
  const l = Math.max(Math.min(last.charCodeAt(0), 127), 64) - 64;
  for (let i = f; i <= l; i++) m |= 1n << BigInt(i);
  return m;
}

// Tell whether the given character is permitted by the given mask pair
function match(c: number, lowMask: bigint, highMask: bigint): boolean {
  // S8b: added in Java 8; in Java 6, bit 0 (L_ESCAPED) admits U+0000 wherever escapes are allowed.
  if (getJavaProfile() === "8" && c === 0)
    // 0 doesn't have a slot in the mask. So, it never matches.
    return false;
  if (c < 64) return ((1n << BigInt(c)) & lowMask) !== 0n;
  if (c < 128) return ((1n << BigInt(c - 64)) & highMask) !== 0n;
  return false;
}

// Character-class masks, in reverse order from RFC2396 because
// initializers for static fields cannot make forward references.

const L_DIGIT = lowMaskRange("0", "9");
const H_DIGIT = 0n;
const L_UPALPHA = 0n;
const H_UPALPHA = highMaskRange("A", "Z");
const L_LOWALPHA = 0n;
const H_LOWALPHA = highMaskRange("a", "z");
const L_ALPHA = L_LOWALPHA | L_UPALPHA;
const H_ALPHA = H_LOWALPHA | H_UPALPHA;
const L_ALPHANUM = L_DIGIT | L_ALPHA;
const H_ALPHANUM = H_DIGIT | H_ALPHA;
const L_HEX = L_DIGIT;
const H_HEX = highMaskRange("A", "F") | highMaskRange("a", "f");
const L_MARK = lowMask("-_.!~*'()");
const H_MARK = highMask("-_.!~*'()");
const L_UNRESERVED = L_ALPHANUM | L_MARK;
const H_UNRESERVED = H_ALPHANUM | H_MARK;
const L_RESERVED = lowMask(";/?:@&=+$,[]");
const H_RESERVED = highMask(";/?:@&=+$,[]");
// The zero'th bit is used to indicate that escape pairs and non-US-ASCII
// characters are allowed; this is handled by the scanEscape method below.
const L_ESCAPED = 1n;
const H_ESCAPED = 0n;
const L_URIC = L_RESERVED | L_UNRESERVED | L_ESCAPED;
const H_URIC = H_RESERVED | H_UNRESERVED | H_ESCAPED;
const L_PCHAR = L_UNRESERVED | L_ESCAPED | lowMask(":@&=+$,");
const H_PCHAR = H_UNRESERVED | H_ESCAPED | highMask(":@&=+$,");
const L_PATH = L_PCHAR | lowMask(";/");
const H_PATH = H_PCHAR | highMask(";/");
const L_DASH = lowMask("-");
const H_DASH = highMask("-");
const L_DOT = lowMask(".");
const H_DOT = highMask(".");
const L_USERINFO = L_UNRESERVED | L_ESCAPED | lowMask(";:&=+$,");
const H_USERINFO = H_UNRESERVED | H_ESCAPED | highMask(";:&=+$,");
const L_REG_NAME = L_UNRESERVED | L_ESCAPED | lowMask("$,;:@&=+");
const H_REG_NAME = H_UNRESERVED | H_ESCAPED | highMask("$,;:@&=+");
const L_SERVER = L_USERINFO | L_ALPHANUM | L_DASH | lowMask(".:@[]");
const H_SERVER = H_USERINFO | H_ALPHANUM | H_DASH | highMask(".:@[]");
// Special case of server authority that represents an IPv6 address
// In this case, a % does not signify an escape sequence
const L_SERVER_PERCENT = L_SERVER | lowMask("%");
const H_SERVER_PERCENT = H_SERVER | highMask("%");
const L_LEFT_BRACKET = lowMask("[");
const H_LEFT_BRACKET = highMask("[");
const L_SCHEME = L_ALPHA | L_DIGIT | lowMask("+-.");
const H_SCHEME = H_ALPHA | H_DIGIT | highMask("+-.");

// uric_no_slash = unreserved | escaped | ";" | "?" | ":" | "@" |
//                 "&" | "=" | "+" | "$" | ","
// (LEFT_BRACKET and URIC_NO_SLASH are declared in JDK 8u and used nowhere in it; carried as fields.)
const L_URIC_NO_SLASH = L_UNRESERVED | L_ESCAPED | lowMask(";?:@&=+$,");
const H_URIC_NO_SLASH = H_UNRESERVED | H_ESCAPED | highMask(";?:@&=+$,");

/** Every mask field of java.net.URI (JDK 8u declares 44), for the parity test: the jdk oracle reads the JVM's
 * own static long L_ / H_ fields by reflection, so a missing, extra or wrong mask fails it. */
export const URI_MASKS: Record<string, bigint> = {
  L_DIGIT, H_DIGIT, L_UPALPHA, H_UPALPHA, L_LOWALPHA, H_LOWALPHA, L_ALPHA, H_ALPHA, L_ALPHANUM, H_ALPHANUM, L_HEX, H_HEX,
  L_MARK, H_MARK, L_UNRESERVED, H_UNRESERVED, L_RESERVED, H_RESERVED, L_ESCAPED, H_ESCAPED, L_URIC, H_URIC, L_PCHAR, H_PCHAR,
  L_PATH, H_PATH, L_DASH, H_DASH, L_DOT, H_DOT, L_USERINFO, H_USERINFO, L_REG_NAME, H_REG_NAME, L_SERVER, H_SERVER,
  L_SERVER_PERCENT, H_SERVER_PERCENT, L_LEFT_BRACKET, H_LEFT_BRACKET, L_SCHEME, H_SCHEME, L_URIC_NO_SLASH, H_URIC_NO_SLASH,
};

// -- Parsing --

class Parser {
  private readonly u: URI;
  private readonly input: string;
  private requireServerAuthority: boolean = false;
  private ipv6byteCount: number = 0;

  constructor(u: URI, s: string | null) {
    this.u = u;
    this.input = s as string; // a null s fails at input.length() in parse, as in Java
    URI.set(u, "string", s);
  }

  // -- Methods for throwing URISyntaxException in various ways --

  private fail(reason: string, p = -1): never {
    throw new URISyntaxException(this.input, reason, p);
  }

  private failExpecting(expected: string, p: number): never {
    this.fail("Expected " + expected, p);
  }

  // -- Simple access to the input string --

  private substring(start: number, end: number): string {
    return javaSubstring(this.input, start, end);
  }

  private charAt(p: number): number {
    return ch(this.input, p);
  }

  // Tells whether start < end and, if so, whether charAt(start) == c
  private atChar(start: number, end: number, c: string): boolean {
    return start < end && this.charAt(start) === c.charCodeAt(0);
  }

  // Tells whether start + s.length() < end and, if so,
  // whether the chars at the start position match s exactly
  private atString(start: number, end: number, s: string): boolean {
    let p = start;
    const sn = s.length;
    if (sn > end - p) return false;
    let i = 0;
    while (i < sn) {
      if (this.charAt(p++) !== ch(s, i)) {
        break;
      }
      i++;
    }
    return i === sn;
  }

  // -- Scanning --

  // Scan a specific char: If the char at the given start position is
  // equal to c, return the index of the next char; otherwise, return the
  // start position.
  private scanChar(start: number, end: number, c: string): number {
    if (start < end && this.charAt(start) === c.charCodeAt(0)) return start + 1;
    return start;
  }

  // Scan forward from the given start position.  Stop at the first char
  // in the err string (in which case -1 is returned), or the first char
  // in the stop string (in which case the index of the preceding char is
  // returned), or the end of the input string (in which case the length
  // of the input string is returned).  May return the start position if
  // nothing matches.
  private scanStop(start: number, end: number, err: string, stop: string): number {
    let p = start;
    while (p < end) {
      const c = this.charAt(p);
      if (err.indexOf(String.fromCharCode(c)) >= 0) return -1;
      if (stop.indexOf(String.fromCharCode(c)) >= 0) break;
      p++;
    }
    return p;
  }

  // Scan a potential escape sequence, starting at the given position,
  // with the given first char (i.e., charAt(start) == c).
  //
  // This method assumes that if escapes are allowed then visible
  // non-US-ASCII chars are also allowed.
  private scanEscape(start: number, n: number, first: number): number {
    const p = start;
    const c = first;
    if (c === 0x25) {
      // Process escape pair
      if (p + 3 <= n && match(this.charAt(p + 1), L_HEX, H_HEX) && match(this.charAt(p + 2), L_HEX, H_HEX)) {
        return p + 3;
      }
      this.fail("Malformed escape pair", p);
    } else if (c > 128 && !isSpaceChar(c) && !isISOControl(c)) {
      // Allow unescaped but visible non-US-ASCII chars
      return p + 1;
    }
    return p;
  }

  // Scan chars that match the given mask pair
  private scanMask(start: number, n: number, lowMask: bigint, highMask: bigint): number {
    let p = start;
    while (p < n) {
      const c = this.charAt(p);
      if (match(c, lowMask, highMask)) {
        p++;
        continue;
      }
      if ((lowMask & L_ESCAPED) !== 0n) {
        const q = this.scanEscape(p, n, c);
        if (q > p) {
          p = q;
          continue;
        }
      }
      break;
    }
    return p;
  }

  // Check that each of the chars in [start, end) matches the given mask
  private checkChars(start: number, end: number, lowMask: bigint, highMask: bigint, what: string): void {
    const p = this.scanMask(start, end, lowMask, highMask);
    if (p < end) this.fail("Illegal character in " + what, p);
  }

  // Check that the char at position p matches the given mask
  private checkChar(p: number, lowMask: bigint, highMask: bigint, what: string): void {
    this.checkChars(p, p + 1, lowMask, highMask, what);
  }

  // -- Parsing --

  // [<scheme>:]<scheme-specific-part>[#<fragment>]
  parse(rsa: boolean): void {
    this.requireServerAuthority = rsa;
    let ssp: number; // Start of scheme-specific part
    const n = this.input.length;
    let p = this.scanStop(0, n, "/?#", ":");
    if (p >= 0 && this.atChar(p, n, ":")) {
      if (p === 0) this.failExpecting("scheme name", 0);
      this.checkChar(0, L_ALPHA, H_ALPHA, "scheme name");
      this.checkChars(1, p, L_SCHEME, H_SCHEME, "scheme name");
      URI.set(this.u, "scheme", this.substring(0, p));
      p++; // Skip ':'
      ssp = p;
      if (this.atChar(p, n, "/")) {
        p = this.parseHierarchical(p, n);
      } else {
        const q = this.scanStop(p, n, "", "#");
        if (q <= p) this.failExpecting("scheme-specific part", p);
        this.checkChars(p, q, L_URIC, H_URIC, "opaque part");
        p = q;
      }
    } else {
      ssp = 0;
      p = this.parseHierarchical(0, n);
    }
    URI.set(this.u, "schemeSpecificPart", this.substring(ssp, p));
    if (this.atChar(p, n, "#")) {
      this.checkChars(p + 1, n, L_URIC, H_URIC, "fragment");
      URI.set(this.u, "fragment", this.substring(p + 1, n));
      p = n;
    }
    // Dead in the original: every branch above stops only at '#' or the end, and a '#' is consumed to the end as the fragment, so p == n here.
    /* node:coverage ignore next */
    if (p < n) this.fail("end of URI", p);
  }

  // [//authority]<path>[?<query>]
  //
  // DEVIATION from RFC2396: We allow an empty authority component as
  // long as it's followed by a non-empty path, query component, or
  // fragment component.  This is so that URIs such as "file:///foo/bar"
  // will parse.  This seems to be the intent of RFC2396, though the
  // grammar does not permit it.  If the authority is empty then the
  // userInfo, host, and port components are undefined.
  //
  // DEVIATION from RFC2396: We allow empty relative paths.  This seems
  // to be the intent of RFC2396, but the grammar does not permit it.
  // The primary consequence of this deviation is that "#f" parses as a
  // relative URI with an empty path.
  private parseHierarchical(start: number, n: number): number {
    let p = start;
    if (this.atChar(p, n, "/") && this.atChar(p + 1, n, "/")) {
      p += 2;
      const q = this.scanStop(p, n, "", "/?#");
      if (q > p) {
        p = this.parseAuthority(p, q);
      } else if (q < n) {
        // DEVIATION: Allow empty authority prior to non-empty
        // path, query component or fragment identifier
      } else this.failExpecting("authority", p);
    }
    let q = this.scanStop(p, n, "", "?#"); // DEVIATION: May be empty
    this.checkChars(p, q, L_PATH, H_PATH, "path");
    URI.set(this.u, "path", this.substring(p, q));
    p = q;
    if (this.atChar(p, n, "?")) {
      p++;
      q = this.scanStop(p, n, "", "#");
      this.checkChars(p, q, L_URIC, H_URIC, "query");
      URI.set(this.u, "query", this.substring(p, q));
      p = q;
    }
    return p;
  }

  // authority     = server | reg_name
  //
  // Ambiguity: An authority that is a registry name rather than a server
  // might have a prefix that parses as a server.  We use the fact that
  // the authority component is always followed by '/' or the end of the
  // input string to resolve this: If the complete authority did not
  // parse as a server then we try to parse it as a registry name.
  private parseAuthority(start: number, n: number): number {
    const p = start;
    let q = p;
    let ex: URISyntaxException | null = null;

    let serverChars: boolean;
    let regChars: boolean;

    if (this.scanStop(p, n, "", "]") > p) {
      // contains a literal IPv6 address, therefore % is allowed
      serverChars = this.scanMask(p, n, L_SERVER_PERCENT, H_SERVER_PERCENT) === n;
    } else {
      serverChars = this.scanMask(p, n, L_SERVER, H_SERVER) === n;
    }
    regChars = this.scanMask(p, n, L_REG_NAME, H_REG_NAME) === n;

    // Must be a registry-based authority. (One line: an exemption covers one line.)
    // Dead in the original: every reg_name char is a server char (L_REG_NAME & ~L_SERVER and the high, and the same with L_SERVER_PERCENT, are 0: test/jdk-shim.test.ts), and both masks scan escapes alike, so regChars implies serverChars.
    /* node:coverage ignore next */
    if (regChars && !serverChars) { URI.set(this.u, "authority", this.substring(p, n)); return n; }

    if (serverChars) {
      // Might be (probably is) a server-based authority, so attempt
      // to parse it as such.  If the attempt fails, try to treat it
      // as a registry-based authority.
      try {
        q = this.parseServer(p, n);
        // Dead in the original: parseServer ends with "if (p < n) failExpecting(...)", so it returns n or throws.
        /* node:coverage ignore next */
        if (q < n) this.failExpecting("end of authority", q);
        URI.set(this.u, "authority", this.substring(p, n));
      } catch ($e) {
        const x = caught($e, "URISyntaxException") as URISyntaxException;
        // Undo results of failed parse
        URI.set(this.u, "userInfo", null);
        URI.set(this.u, "host", null);
        URI.setPort(this.u, -1);
        // If we're insisting upon a server-based authority, then just re-throw the exception.
        // Dead in the original: URI(String) always calls parse(false), so requireServerAuthority is false.
        /* node:coverage ignore next */
        if (this.requireServerAuthority) { throw x; } else {
          // Save the exception in case it doesn't parse as a
          // registry either
          ex = x;
          q = p;
        }
      }
    }

    if (q < n) {
      if (regChars) {
        // Registry-based authority
        URI.set(this.u, "authority", this.substring(p, n));
      } else if (ex !== null) {
        // Re-throw exception; it was probably due to
        // a malformed IPv6 address
        throw ex;
      } else {
        this.fail("Illegal character in authority", q);
      }
    }

    return n;
  }

  // [<userinfo>@]<host>[:<port>]
  private parseServer(start: number, n: number): number {
    let p = start;
    let q: number;

    // userinfo
    q = this.scanStop(p, n, "/?#", "@");
    if (q >= p && this.atChar(q, n, "@")) {
      this.checkChars(p, q, L_USERINFO, H_USERINFO, "user info");
      URI.set(this.u, "userInfo", this.substring(p, q));
      p = q + 1; // Skip '@'
    }

    // hostname, IPv4 address, or IPv6 address
    if (this.atChar(p, n, "[")) {
      // DEVIATION from RFC2396: Support IPv6 addresses, per RFC2732
      p++;
      q = this.scanStop(p, n, "/?#", "]");
      if (q > p && this.atChar(q, n, "]")) {
        // look for a "%" scope id
        const r = this.scanStop(p, q, "", "%");
        if (r > p) {
          this.parseIPv6Reference(p, r);
          if (r + 1 === q) {
            this.fail("scope id expected");
          }
          this.checkChars(r + 1, q, L_ALPHANUM, H_ALPHANUM, "scope id");
        } else {
          this.parseIPv6Reference(p, q);
        }
        URI.set(this.u, "host", this.substring(p - 1, q + 1));
        p = q + 1;
      } else {
        this.failExpecting("closing bracket for IPv6 address", q);
      }
    } else {
      q = this.parseIPv4Address(p, n);
      if (q <= p) q = this.parseHostname(p, n);
      p = q;
    }

    // port
    if (this.atChar(p, n, ":")) {
      p++;
      q = this.scanStop(p, n, "", "/");
      if (q > p) {
        this.checkChars(p, q, L_DIGIT, H_DIGIT, "port number");
        try {
          URI.setPort(this.u, parseJavaInt(this.substring(p, q)));
        } catch ($e) {
          caught($e, "NumberFormatException");
          this.fail("Malformed port number", p);
        }
        p = q;
      }
    }
    if (p < n) this.failExpecting("port number", p);

    return p;
  }

  // Scan a string of decimal digits whose value fits in a byte
  private scanByte(start: number, n: number): number {
    const p = start;
    const q = this.scanMask(p, n, L_DIGIT, H_DIGIT);
    if (q <= p) return q;
    if (parseJavaInt(this.substring(p, q)) > 255) return p;
    return q;
  }

  // Scan an IPv4 address.
  //
  // If the strict argument is true then we require that the given
  // interval contain nothing besides an IPv4 address; if it is false
  // then we only require that it start with an IPv4 address.
  //
  // If the interval does not contain or start with (depending upon the
  // strict argument) a legal IPv4 address characters then we return -1
  // immediately; otherwise we insist that these characters parse as a
  // legal IPv4 address and throw an exception on failure.
  //
  // We assume that any string of decimal digits and dots must be an IPv4
  // address.  It won't parse as a hostname anyway, so making that
  // assumption here allows more meaningful exceptions to be thrown.
  private scanIPv4Address(start: number, n: number, strict: boolean): number {
    let p = start;
    let q: number;
    const m = this.scanMask(p, n, L_DIGIT | L_DOT, H_DIGIT | H_DOT);
    if (m <= p || (strict && m !== n)) return -1;
    for (;;) {
      // Per RFC2732: At most three digits per byte
      // Further constraint: Each element fits in a byte
      if ((q = this.scanByte(p, m)) <= p) break;
      p = q;
      if ((q = this.scanChar(p, m, ".")) <= p) break;
      p = q;
      if ((q = this.scanByte(p, m)) <= p) break;
      p = q;
      if ((q = this.scanChar(p, m, ".")) <= p) break;
      p = q;
      if ((q = this.scanByte(p, m)) <= p) break;
      p = q;
      if ((q = this.scanChar(p, m, ".")) <= p) break;
      p = q;
      if ((q = this.scanByte(p, m)) <= p) break;
      p = q;
      if (q < m) break;
      return q;
    }
    this.fail("Malformed IPv4 address", q);
    // Java's `return -1;` after fail() is only there for the compiler: fail always throws.
  }

  // Take an IPv4 address: Throw an exception if the given interval
  // contains anything except an IPv4 address
  private takeIPv4Address(start: number, n: number, expected: string): number {
    const p = this.scanIPv4Address(start, n, true);
    if (p <= start) this.failExpecting(expected, start);
    return p;
  }

  // Attempt to parse an IPv4 address, returning -1 on failure but
  // allowing the given interval to contain [:<characters>] after
  // the IPv4 address.
  private parseIPv4Address(start: number, n: number): number {
    let p: number;

    try {
      p = this.scanIPv4Address(start, n, false);
    } catch ($e) {
      // catch (URISyntaxException x) { return -1; }
      if (isJava($e, "URISyntaxException")) return -1;
      // catch (NumberFormatException nfe) { return -1; }
      caught($e, "NumberFormatException");
      return -1;
    }

    if (p > start && p < n) {
      // IPv4 address is followed by something - check that
      // it's a ":" as this is the only valid character to
      // follow an address.
      if (this.charAt(p) !== 0x3a) {
        p = -1;
      }
    }

    if (p > start) URI.set(this.u, "host", this.substring(start, p));

    return p;
  }

  // hostname      = domainlabel [ "." ] | 1*( domainlabel "." ) toplabel [ "." ]
  // domainlabel   = alphanum | alphanum *( alphanum | "-" ) alphanum
  // toplabel      = alpha | alpha *( alphanum | "-" ) alphanum
  private parseHostname(start: number, n: number): number {
    let p = start;
    let q: number;
    let l = -1; // Start of last parsed label

    do {
      // domainlabel = alphanum [ *( alphanum | "-" ) alphanum ]
      q = this.scanMask(p, n, L_ALPHANUM, H_ALPHANUM);
      if (q <= p) break;
      l = p;
      // Dead in the original: q <= p broke out of the loop just above, so q > p here.
      /* node:coverage ignore next */
      if (q > p) {
        p = q;
        q = this.scanMask(p, n, L_ALPHANUM | L_DASH, H_ALPHANUM | H_DASH);
        if (q > p) {
          if (this.charAt(q - 1) === 0x2d) this.fail("Illegal character in hostname", q - 1);
          p = q;
        }
      }
      q = this.scanChar(p, n, ".");
      if (q <= p) break;
      p = q;
    } while (p < n);

    if (p < n && !this.atChar(p, n, ":")) this.fail("Illegal character in hostname", p);

    if (l < 0) this.failExpecting("hostname", start);

    // for a fully qualified hostname check that the rightmost
    // label starts with an alpha character.
    if (l > start && !match(this.charAt(l), L_ALPHA, H_ALPHA)) {
      this.fail("Illegal character in hostname", l);
    }

    URI.set(this.u, "host", this.substring(start, p));
    return p;
  }

  // IPv6 address parsing, from RFC2373: IPv6 Addressing Architecture (see the JDK source for the
  // revised grammar). Additionally: addresses without compressed zeros contain exactly 16 bytes, and
  // addresses with compressed zeros contain less than 16 bytes.
  private parseIPv6Reference(start: number, n: number): number {
    let p = start;
    let q: number;
    let compressedZeros = false;

    q = this.scanHexSeq(p, n);

    if (q > p) {
      p = q;
      if (this.atString(p, n, "::")) {
        compressedZeros = true;
        p = this.scanHexPost(p + 2, n);
      } else if (this.atChar(p, n, ":")) {
        p = this.takeIPv4Address(p + 1, n, "IPv4 address");
        this.ipv6byteCount += 4;
      }
    } else if (this.atString(p, n, "::")) {
      compressedZeros = true;
      p = this.scanHexPost(p + 2, n);
    }
    if (p < n) this.fail("Malformed IPv6 address", start);
    if (this.ipv6byteCount > 16) this.fail("IPv6 address too long", start);
    if (!compressedZeros && this.ipv6byteCount < 16) this.fail("IPv6 address too short", start);
    if (compressedZeros && this.ipv6byteCount === 16) this.fail("Malformed IPv6 address", start);

    return p;
  }

  private scanHexPost(start: number, n: number): number {
    let p = start;
    let q: number;

    if (p === n) return p;

    q = this.scanHexSeq(p, n);
    if (q > p) {
      p = q;
      if (this.atChar(p, n, ":")) {
        p++;
        p = this.takeIPv4Address(p, n, "hex digits or IPv4 address");
        this.ipv6byteCount += 4;
      }
    } else {
      p = this.takeIPv4Address(p, n, "hex digits or IPv4 address");
      this.ipv6byteCount += 4;
    }
    return p;
  }

  // Scan a hex sequence; return -1 if one could not be scanned
  private scanHexSeq(start: number, n: number): number {
    let p = start;
    let q: number;

    q = this.scanMask(p, n, L_HEX, H_HEX);
    if (q <= p) return -1;
    if (this.atChar(q, n, ".")) return -1; // Beginning of IPv4 address
    if (q > p + 4) this.fail("IPv6 hexadecimal digit sequence too long", p);
    this.ipv6byteCount += 2;
    p = q;
    while (p < n) {
      if (!this.atChar(p, n, ":")) break;
      if (this.atChar(p + 1, n, ":")) break; // "::"
      p++;
      q = this.scanMask(p, n, L_HEX, H_HEX);
      if (q <= p) this.failExpecting("digits for an IPv6 address", p);
      if (this.atChar(q, n, ".")) {
        // Beginning of IPv4 address
        p--;
        break;
      }
      if (q > p + 4) this.fail("IPv6 hexadecimal digit sequence too long", p);
      this.ipv6byteCount += 2;
      p = q;
    }

    return p;
  }
}
