/**
 * java.util.regex semantics for the patterns ADL's code uses: String.split / replaceAll / replaceFirst /
 * matches, Pattern.compile(...).matcher(s).matches() and Pattern.split.
 *
 * A Java pattern is translated to an equivalent JavaScript RegExp only for the subset of the Java dialect
 * whose meaning is certain: literals, escaped metacharacters, \d \D \w \W \s \S, character classes with
 * ranges and negation, nested classes (Java's union; see translateClass), groups (capturing and (?:...)),
 * alternation, greedy and reluctant quantifiers, \b, ^ and $. Anything else (possessive quantifiers,
 * lookaround, flags, \p{...}, class intersections, back references, ...) is refused with a plain Error: that
 * is a gap in the port, never Java behavior, and it fails loudly instead of matching differently. A pattern that Java
 * itself refuses for its groups, classes or repetitions gives Java's PatternSyntaxException: ExcessBaggageChecker makes a
 * pattern of a folder's name.
 *
 * Dialect differences handled in the translation:
 *   .   Java excludes \n \r \u0085    ; JavaScript does not exclude \u0085.
 *   \s  Java is [ \t\n\x0B\f\r]; JavaScript also matches Unicode spaces.
 *   \b  Java's word characters here are '_' and every Unicode letter and digit, with the marks that follow a letter or
 *       digit; JavaScript's are ASCII's (wordBoundary).
 *   $   Java (no MULTILINE) matches at the end or before a final line terminator; JavaScript only at the end.
 * Java matches by code point and JavaScript (no "u" flag) by UTF-16 unit; with this subset that differs
 * only for ".", "\b" or a negated class meeting a supplementary character, so both are refused when the
 * subject contains a surrogate pair (see assertBmp).
 */
import { javaGetType } from "./casing.ts";
import { getJavaProfile, throwJava } from "./runtime.ts";
import { System } from "./system.ts";

const LINE_TERMINATORS = "\\n\\r\\u0085\\u2028\\u2029";
const SPACE = " \\t\\n\\x0B\\f\\r";

interface Compiled {
  source: string;
  groups: number;
  /** Whether a supplementary character could match otherwise: "." or "\b" is used. */
  usesDot: boolean;
}

const cache = new Map<string, Compiled>();

/** The UTF-16 units of the Character.getType values given, as JavaScript class text. */
function unitsOf(types: ReadonlySet<number>): string {
  const hex = (u: number): string => "\\u" + u.toString(16).padStart(4, "0");
  let out = "";
  let start = -1;
  for (let u = 0; u <= 0x10000; u++) {
    const is = u < 0x10000 && types.has(javaGetType(u));
    if (is && start < 0) start = u;
    if (!is && start >= 0) {
      out += hex(start) + "-" + hex(u - 1);
      start = -1;
    }
  }
  return out;
}

let boundary: string | null = null;
/**
 * \b (Pattern.Bound, without UNICODE_CHARACTER_CLASS): whether the character before is a word character differs from
 * whether the one after is. A word character is '_', one that Character.isLetterOrDigit takes (types 1 to 5 and 9), or a
 * NON_SPACING_MARK (type 6) that only marks stand between it and such a letter or digit; after '_' a mark is none.
 */
function wordBoundary(): string {
  if (boundary === null) {
    const base = unitsOf(new Set([1, 2, 3, 4, 5, 9]));
    const mark = unitsOf(new Set([6]));
    const before = `_|[${base}][${mark}]*`;
    const after = `[_${base}]|(?<=[${base}][${mark}]*)[${mark}]`;
    boundary = `(?:(?<=${before})(?!${after})|(?<!${before})(?=${after}))`;
  }
  return boundary;
}

/**
 * java.util.regex.PatternSyntaxException, as Java 8's getMessage() builds it: the description, " near index
 * <i>" (nothing for -1), then the pattern and, for an index within it, a caret under that index, on lines joined by the
 * system line separator.
 */
function syntaxError(desc: string, p: string, index: number): never {
  const nl = System.getProperty("line.separator");
  throwJava("PatternSyntaxException", desc + (index < 0 ? "" : " near index " + index) + nl + p + (index >= 0 && index < p.length ? nl + " ".repeat(index) + "^" : ""));
}

function unsupported(p: string, why: string): never {
  throw new Error(`regex construct not supported by the port (${why}) in Java pattern ${JSON.stringify(p)}`);
}

/**
 * The character class that starts at p[i] ("["): its members as JavaScript class text, whether it is
 * negated, and the index after its "]". A nested class is Java's union ("[a[b-d]]" is a, b, c or d) and is
 * flattened into its parent's members; ParameterHandler's URI pattern is built from three of them. So that
 * flattening cannot join a member to its neighbor, a literal '-' is written "\-"; '-' is a range only
 * between two single characters, and before a nested class it is a literal, as Java's range() reads it
 * ("[a-[x]]" is a, '-' or x). A literal '^' needs no escape: it can come first in the flattened class only
 * as a negated class's own '^' or a negated nested class's, and the second is refused. A negated class that
 * holds a nested class, and a negated nested class, are refused: Java 8 negates only the members outside
 * the nested classes (a bug Java 9 changed), and nothing ADL compiles needs either. A "]" that comes first is a member.
 * The index Java gives for a class with no "]" is the pattern's last character.
 */
function translateClass(p: string, i: number): { members: string; negated: boolean; end: number } {
  let j = i + 1;
  let negated = false;
  if (p[j] === "^") {
    negated = true;
    j++;
  }
  let members = "";
  let first = true;
  let hasNested = false;
  let rangeStart = false; // the last member was a single character a '-' can make a range from
  let rangeEnd = false; // the last member was a range's '-': the next character ends the range
  for (;;) {
    const e = p[j];
    if (e === undefined) syntaxError("Unclosed character class", p, p.length - 1);
    if (e === "]" && !first) break;
    if (e === "&" && p[j + 1] === "&") unsupported(p, "class intersection");
    if (e === "[") {
      const sub = translateClass(p, j);
      if (sub.negated) unsupported(p, "negated nested class");
      members += sub.members;
      hasNested = true;
      j = sub.end;
      rangeStart = false;
    } else if (e === "\\") {
      const d = p[j + 1];
      if (d === undefined) unsupported(p, "dangling escape in class");
      if ("dDwWsS".includes(d) && rangeEnd) unsupported(p, "a range ending in \\" + d);
      if ("dDwW".includes(d)) members += "\\" + d;
      else if (d === "s") members += SPACE;
      else if (/[A-Za-z0-9]/.test(d) && !"tnrf".includes(d)) unsupported(p, "escape \\" + d + " in class");
      else members += "\\" + d;
      rangeStart = !rangeEnd && !"dDwWs".includes(d);
      j += 2;
    } else if (e === "-" && rangeStart && p[j + 1] !== "]" && p[j + 1] !== "[" && p[j + 1] !== undefined) {
      members += "-";
      rangeStart = false;
      rangeEnd = true;
      j++;
      first = false;
      continue;
    } else {
      if (e === "-" && rangeStart && p[j + 1] === undefined) syntaxError("Illegal character range", p, p.length);
      members += e === "-" || e === "]" ? "\\" + e : e;
      rangeStart = !rangeEnd;
      j++;
    }
    rangeEnd = false;
    first = false;
  }
  if (negated && hasNested) unsupported(p, "negated class with a nested class");
  return { members, negated, end: j + 1 };
}

/** Translates a Java pattern (the supported subset) to JavaScript RegExp source. */
function translate(p: string): Compiled {
  const hit = cache.get(p);
  if (hit) return hit;
  let out = "";
  let groups = 0;
  let open = 0; // groups not closed yet
  let usesDot = false;
  let i = 0;
  let atomPending = false; // a quantifier may follow
  while (i < p.length) {
    const c = p[i];
    if (c === "\\") {
      const d = p[i + 1];
      if (d === undefined) unsupported(p, "dangling escape");
      if (d === "b") {
        out += wordBoundary();
        usesDot = true;
        i += 2;
        atomPending = false;
        continue;
      }
      if ("dDwW".includes(d)) out += "\\" + d;
      else if (d === "s") out += "[" + SPACE + "]";
      else if (d === "S") out += "[^" + SPACE + "]";
      else if (d === "t") out += "\\t";
      else if (d === "n") out += "\\n";
      else if (d === "r") out += "\\r";
      else if (d === "f") out += "\\f";
      else if (/[A-Za-z0-9]/.test(d)) unsupported(p, "escape \\" + d);
      else out += "\\" + d; // escaped non-alphanumeric: always that literal character in both dialects
      i += 2;
      atomPending = true;
      continue;
    }
    if (c === "[") {
      const cls = translateClass(p, i);
      out += "[" + (cls.negated ? "^" : "") + cls.members + "]";
      i = cls.end;
      atomPending = true;
      continue;
    }
    if (c === "(") {
      open++;
      if (p[i + 1] === "?") {
        if (p[i + 2] !== ":") unsupported(p, "group construct (?" + (p[i + 2] ?? "") + ")");
        out += "(?:";
        i += 3;
      } else {
        out += "(";
        groups++;
        i++;
      }
      atomPending = false;
      continue;
    }
    if (c === ")") {
      if (--open < 0) syntaxError("Unmatched closing ')'", p, i - 1);
      out += ")";
      i++;
      atomPending = true;
      continue;
    }
    if (c === "|") {
      out += "|";
      i++;
      atomPending = false;
      continue;
    }
    if (c === "*" || c === "+" || c === "?" || c === "{") {
      let q = c;
      let j = i + 1;
      if (c === "{") {
        const m = /^\{(\d+)(,(\d*))?/.exec(p.slice(i));
        if (m === null) syntaxError("Illegal repetition", p, i - 1);
        j = i + m[0].length;
        if (p[j] !== "}") syntaxError("Unclosed counted closure", p, j);
        // Java counts in an int and does not look whether the number fits it.
        if (m[1].length > 9 || (m[3] ?? "").length > 9) unsupported(p, "a repetition of more than 9 digits");
        if (m[3] !== undefined && m[3] !== "" && Number(m[3]) < Number(m[1])) syntaxError("Illegal repetition range", p, j);
        j++;
        q = m[0] + "}";
      }
      if (!atomPending) {
        // Java's parser reads "*", "+" or "?" where a new term starts (the pattern's start, after "(",
        // "(?:" or "|", or after a quantifier) as an error. With no atom pending the previous token is one
        // of those or an unescaped "^" / "$" anchor, which Java does quantify. HTMLMessageFormatter compiles
        // pieces of a file name, so this is reachable; jdk-oracle case "patternCompile" holds the message.
        if (c !== "{" && (i === 0 || (p[i - 1] !== "^" && p[i - 1] !== "$"))) syntaxError(`Dangling meta character '${c}'`, p, i);
        unsupported(p, "quantifier without an atom");
      }
      if (p[j] === "+") unsupported(p, "possessive quantifier");
      if (p[j] === "?") {
        q += "?";
        j++;
      }
      out += q;
      i = j;
      atomPending = false;
      continue;
    }
    if (c === ".") {
      out += "[^" + LINE_TERMINATORS + "]";
      usesDot = true;
      i++;
      atomPending = true;
      continue;
    }
    if (c === "$") {
      out += "(?=(?:\\r\\n|[" + LINE_TERMINATORS + "])?$)";
      i++;
      atomPending = false;
      continue;
    }
    if (c === "^") {
      out += "^";
      i++;
      atomPending = false;
      continue;
    }
    if (c === "/") {
      out += "\\/";
      i++;
      atomPending = true;
      continue;
    }
    out += c;
    i++;
    atomPending = true;
  }
  if (open > 0) syntaxError("Unclosed group", p, p.length);
  const compiled = { source: out, groups, usesDot };
  cache.set(p, compiled);
  return compiled;
}

function assertBmp(subject: string, c: Compiled, pattern: string): void {
  if ((c.usesDot || c.source.includes("[^")) && /[\uD800-\uDBFF][\uDC00-\uDFFF]/.test(subject)) {
    unsupported(pattern, "code-point matching of a supplementary character");
  }
}

function nn(s: string | null): string {
  if (s === null) throwJava("NullPointerException");
  return s;
}

/** All matches of a Java pattern, found as Matcher.find() finds them (an empty match advances by one). */
function findAll(pattern: string, s: string): RegExpExecArray[] {
  const c = translate(pattern);
  assertBmp(s, c, pattern);
  const re = new RegExp(c.source, "g");
  const out: RegExpExecArray[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(s)) !== null) {
    out.push(m);
    if (m[0].length === 0) re.lastIndex++;
  }
  return out;
}

/**
 * java.util.regex.Pattern, for translations that build a pattern and a matcher as separate statements.
 * Only the members ADL code calls; each delegates to the parity-tested functions in this module.
 */
export class Pattern {
  private readonly source: string;

  private constructor(regex: string) {
    this.source = regex;
  }

  /** Pattern.compile(regex): null throws NullPointerException; a construct the port lacks is refused here. */
  static compile(regex: string | null): Pattern {
    const p = nn(regex);
    translate(p);
    return new Pattern(p);
  }

  pattern(): string {
    return this.source;
  }

  /** Pattern.split(input): String.split(regex) is defined as this call, with limit 0; null throws NPE. */
  split(input: string | null): string[] {
    return javaSplit(input, this.source);
  }

  /** Pattern.matcher(input): Java reads input.length() here, so null throws NullPointerException now. */
  matcher(input: string | null): Matcher {
    return new Matcher(this.source, nn(input));
  }
}

/** java.util.regex.Matcher: the members ADL code calls. */
export class Matcher {
  private readonly pattern: string;
  private readonly input: string;

  constructor(pattern: string, input: string) {
    this.pattern = pattern;
    this.input = input;
  }

  /** Matcher.matches(): the whole input must match. */
  matches(): boolean {
    return javaMatches(this.pattern, this.input);
  }
}

/** Pattern.compile(p).matcher(s).matches(): the whole input must match. */
export function javaMatches(pattern: string, s: string | null): boolean {
  const subject = nn(s);
  const c = translate(pattern);
  assertBmp(subject, c, pattern);
  return new RegExp("^(?:" + c.source + ")$(?![\\s\\S])").test(subject);
}

/**
 * String.split(regex[, limit]) / Pattern.split. Java 8 drops the empty leading string a zero-width match
 * at index 0 would produce; Java 6 does not. limit == 0 drops trailing empty strings (both versions).
 */
export function javaSplit(s: string | null, pattern: string, limit = 0): string[] {
  const input = nn(s);
  let index = 0;
  const matchLimited = limit > 0;
  const list: string[] = [];
  for (const m of findAll(pattern, input)) {
    const start = m.index;
    const end = start + m[0].length;
    if (!matchLimited || list.length < limit - 1) {
      if (getJavaProfile() === "8" && index === 0 && start === 0 && start === end) continue;
      list.push(input.substring(index, start));
      index = end;
    } else if (list.length === limit - 1) {
      break;
    }
  }
  if (index === 0) return [input];
  if (!matchLimited || list.length < limit) list.push(input.substring(index));
  let size = list.length;
  if (limit === 0) while (size > 0 && list[size - 1] === "") size--;
  return list.slice(0, size);
}

/** Matcher.appendReplacement's expansion of a replacement string for one match. */
function expand(replacement: string, m: RegExpExecArray, groupCount: number): string {
  let out = "";
  let cursor = 0;
  const java8 = getJavaProfile() === "8";
  while (cursor < replacement.length) {
    const ch = replacement[cursor];
    if (ch === "\\") {
      cursor++;
      if (cursor === replacement.length) {
        if (java8) throwJava("IllegalArgumentException", "character to be escaped is missing");
        throwJava("StringIndexOutOfBoundsException", "String index out of range: " + cursor); // Java 6: charAt
      }
      out += replacement[cursor];
      cursor++;
    } else if (ch === "$") {
      cursor++;
      if (cursor === replacement.length) {
        if (java8) throwJava("IllegalArgumentException", "Illegal group reference: group index is missing");
        throwJava("StringIndexOutOfBoundsException", "String index out of range: " + cursor);
      }
      const next = replacement[cursor];
      if (next === "{" && java8) {
        cursor++;
        let name = "";
        while (cursor < replacement.length && /[A-Za-z0-9]/.test(replacement[cursor])) name += replacement[cursor++];
        if (name.length === 0) throwJava("IllegalArgumentException", "named capturing group has 0 length name");
        if (replacement[cursor] !== "}") throwJava("IllegalArgumentException", "named capturing group is missing trailing '}'");
        throwJava("IllegalArgumentException", "No group with name {" + name + "}");
      }
      let ref = next.charCodeAt(0) - 48;
      if (ref < 0 || ref > 9) throwJava("IllegalArgumentException", "Illegal group reference");
      cursor++;
      while (cursor < replacement.length) {
        const d = replacement.charCodeAt(cursor) - 48;
        if (d < 0 || d > 9) break;
        const candidate = ref * 10 + d;
        if (groupCount < candidate) break;
        ref = candidate;
        cursor++;
      }
      if (ref > groupCount) throwJava("IndexOutOfBoundsException", "No group " + ref);
      const g = m[ref];
      if (g !== undefined) out += g;
    } else {
      out += ch;
      cursor++;
    }
  }
  return out;
}

function replace(s: string | null, pattern: string, replacement: string | null, all: boolean): string {
  const input = nn(s);
  const rep = nn(replacement);
  const groups = translate(pattern).groups;
  const matches = findAll(pattern, input);
  if (matches.length === 0) return input;
  let out = "";
  let last = 0;
  for (const m of all ? matches : matches.slice(0, 1)) {
    out += input.substring(last, m.index) + expand(rep, m, groups);
    last = m.index + m[0].length;
  }
  return out + input.substring(last);
}

/** String.replaceAll(regex, replacement) */
export function javaReplaceAll(s: string | null, pattern: string, replacement: string | null): string {
  return replace(s, pattern, replacement, true);
}

/** String.replaceFirst(regex, replacement) */
export function javaReplaceFirst(s: string | null, pattern: string, replacement: string | null): string {
  return replace(s, pattern, replacement, false);
}

/** Exposed for the jdk oracle test: the JavaScript source a Java pattern becomes. */
export function translatedSource(pattern: string): string {
  return translate(pattern).source;
}
