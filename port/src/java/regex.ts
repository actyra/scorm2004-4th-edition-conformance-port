/**
 * java.util.regex semantics for the patterns ADL's code uses: String.split / replaceAll / replaceFirst /
 * matches, Pattern.compile(...).matcher(s).matches() and Pattern.split.
 *
 * A Java pattern is translated to an equivalent JavaScript RegExp only for the subset of the Java dialect
 * whose meaning is certain: literals, escaped metacharacters, \d \D \w \W \s \S, character classes with
 * ranges and negation, groups (capturing and (?:...)), alternation, greedy and reluctant quantifiers,
 * ^ and $. Anything else (possessive quantifiers, lookaround, flags, \p{...}, class intersections, back
 * references, ...) is refused with a plain Error: that is a gap in the port, never Java behavior, and it
 * fails loudly instead of matching differently.
 *
 * Dialect differences handled in the translation:
 *   .   Java excludes \n \r \u0085    ; JavaScript does not exclude \u0085.
 *   \s  Java is [ \t\n\x0B\f\r]; JavaScript also matches Unicode spaces.
 *   $   Java (no MULTILINE) matches at the end or before a final line terminator; JavaScript only at the end.
 * Java matches by code point and JavaScript (no "u" flag) by UTF-16 unit; with this subset that differs
 * only for "." or a negated class meeting a supplementary character, so both are refused when the
 * subject contains a surrogate pair (see assertBmp).
 */
import { getJavaProfile, throwJava } from "./runtime.ts";
import { System } from "./system.ts";

const LINE_TERMINATORS = "\\n\\r\\u0085\\u2028\\u2029";
const SPACE = " \\t\\n\\x0B\\f\\r";

interface Compiled {
  source: string;
  groups: number;
  usesDot: boolean;
}

const cache = new Map<string, Compiled>();

/**
 * java.util.regex.PatternSyntaxException, as Java 8's getMessage() builds it: the description, " near index
 * <i>", then the pattern and a caret under index i, on lines joined by the system line separator.
 */
function syntaxError(desc: string, p: string, index: number): never {
  const nl = System.getProperty("line.separator");
  throwJava("PatternSyntaxException", desc + " near index " + index + nl + p + nl + " ".repeat(index) + "^");
}

function unsupported(p: string, why: string): never {
  throw new Error(`regex construct not supported by the port (${why}) in Java pattern ${JSON.stringify(p)}`);
}

/** Translates a Java pattern (the supported subset) to JavaScript RegExp source. */
function translate(p: string): Compiled {
  const hit = cache.get(p);
  if (hit) return hit;
  let out = "";
  let groups = 0;
  let usesDot = false;
  let i = 0;
  let atomPending = false; // a quantifier may follow
  while (i < p.length) {
    const c = p[i];
    if (c === "\\") {
      const d = p[i + 1];
      if (d === undefined) unsupported(p, "dangling escape");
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
      let j = i + 1;
      let cls = "[";
      if (p[j] === "^") {
        cls += "^";
        j++;
      }
      let first = true;
      for (;;) {
        const e = p[j];
        if (e === undefined) unsupported(p, "unclosed character class");
        if (e === "]" && first) unsupported(p, "']' as first class member");
        if (e === "]") break;
        if (e === "[" || (e === "&" && p[j + 1] === "&")) unsupported(p, "nested class or intersection");
        if (e === "\\") {
          const d = p[j + 1];
          if (d === undefined) unsupported(p, "dangling escape in class");
          if ("dDwW".includes(d)) cls += "\\" + d;
          else if (d === "s") cls += SPACE;
          else if (/[A-Za-z0-9]/.test(d) && !"tnrf".includes(d)) unsupported(p, "escape \\" + d + " in class");
          else cls += "\\" + d;
          j += 2;
        } else {
          cls += e; // '-' ranges and a non-leading '^' mean the same in both dialects
          j++;
        }
        first = false;
      }
      out += cls + "]";
      i = j + 1;
      atomPending = true;
      continue;
    }
    if (c === "(") {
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
      if (!atomPending) {
        // Java's parser reads "*", "+" or "?" where a new term starts (the pattern's start, after "(",
        // "(?:" or "|", or after a quantifier) as an error. With no atom pending the previous token is one
        // of those or an unescaped "^" / "$" anchor, which Java does quantify. HTMLMessageFormatter compiles
        // pieces of a file name, so this is reachable; jdk-oracle case "patternCompile" holds the message.
        if (c !== "{" && (i === 0 || (p[i - 1] !== "^" && p[i - 1] !== "$"))) syntaxError(`Dangling meta character '${c}'`, p, i);
        unsupported(p, "quantifier without an atom");
      }
      let q = c;
      let j = i + 1;
      if (c === "{") {
        const m = /^\{(\d+)(,(\d*))?\}/.exec(p.slice(i));
        if (!m) unsupported(p, "'{' that is not a bounded quantifier");
        q = m[0];
        j = i + m[0].length;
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
