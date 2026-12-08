/**
 * java.text.MessageFormat.format(String, Object...), the one MessageFormat member the port uses: Xerces's
 * XMLMessageFormatter.formatMessage puts each message pattern of its bundle through it. Java 8's code path,
 * step for step: `new MessageFormat(pattern)` runs applyPattern, then format(Object) runs subformat.
 *
 * applyPattern walks the pattern once. Outside braces, a quote pair `''` is one quote and a lone quote
 * toggles quoting; an unquoted `{` starts a format element. Inside an element the text up to the first
 * comma is the argument index, then the type, then the modifier (later commas go into the modifier);
 * nested braces are counted and kept, a quote is kept and quotes up to the next quote, and spaces are kept
 * except leading ones of the type. The closing `}` makes the element: Integer.parseInt of the index text
 * (so "+1", "00" and non-ASCII digits parse, " 0" and "" do not), IllegalArgumentException "can't parse
 * argument number: <text>" if it fails, "negative argument number: <n>" below zero and "<n> exceeds the
 * ArgumentIndex implementation limit" from 10000 (an update-release check the oracle's 8u491 has). At the end, a
 * pattern still inside an element with no open nested brace throws IllegalArgumentException "Unmatched
 * braces in the pattern."; one with a nested brace open drops that element silently.
 *
 * subformat appends the literal text and, per element, "{<n>}" when the arguments are null or too few,
 * "null" for a null argument, a String as itself and any other object through toString(). Numbers and
 * Dates go through NumberFormat and DateFormat in Java, and an element with a type (`{0,number}`) through
 * a sub-format: the port has neither, so each is refused with a plain Error, which no Java catch takes
 * (runtime.ts caught()), rather than given a text that might differ. No XMLMessages.properties pattern has a
 * type (jdk-oracle case "messageFormat" formats every one). Of the 1381 Object[] literals in the Xerces
 * slice's source files, the only boxes in message arguments are XSDHandler's two Integers (src-redefine.6.1.1
 * and 7.1, schema messages): the schema formatter's translation must port Number formatting first.
 */
import { caught, javaStringValueOf, parseJavaInt, throwJava } from "./runtime.ts";
import { JavaDate } from "./Date.ts";

const SEG_RAW = 0;
const SEG_INDEX = 1;
const SEG_TYPE = 2;
const SEG_MODIFIER = 3;
/** The JRE 8u491 the oracle runs refuses an index of 10000 or more (9999 formats); jdk-oracle cases pin it. */
const ARGUMENT_INDEX_LIMIT = 10000;

interface Element {
  /** Where in the literal text the element's value goes. */
  offset: number;
  argumentNumber: number;
}

/** MessageFormat.format(String pattern, Object... arguments). */
export function messageFormat(pattern: string | null, args: readonly unknown[] | null): string {
  const { text, elements } = applyPattern(pattern);
  return subformat(text, elements, args);
}

function applyPattern(pattern: string | null): { text: string; elements: Element[] } {
  if (pattern === null) throwJava("NullPointerException");
  const segments: (string | null)[] = ["", null, null, null];
  const elements: Element[] = [];
  let part = SEG_RAW;
  let inQuote = false;
  let braceStack = 0;
  for (let i = 0; i < pattern.length; ++i) {
    const ch = pattern[i];
    if (part === SEG_RAW) {
      if (ch === "'") {
        if (i + 1 < pattern.length && pattern[i + 1] === "'") {
          segments[part] += ch;
          ++i;
        } else {
          inQuote = !inQuote;
        }
      } else if (ch === "{" && !inQuote) {
        part = SEG_INDEX;
        if (segments[SEG_INDEX] === null) segments[SEG_INDEX] = "";
      } else {
        segments[part] += ch;
      }
    } else if (inQuote) {
      segments[part] += ch;
      if (ch === "'") inQuote = false;
    } else {
      switch (ch) {
        case ",":
          if (part < SEG_MODIFIER) {
            ++part;
            if (segments[part] === null) segments[part] = "";
          } else {
            segments[part] += ch;
          }
          break;
        case "{":
          ++braceStack;
          segments[part] += ch;
          break;
        case "}":
          if (braceStack === 0) {
            part = SEG_RAW;
            elements.push(makeFormat(segments));
            segments[SEG_INDEX] = null;
            segments[SEG_TYPE] = null;
            segments[SEG_MODIFIER] = null;
          } else {
            --braceStack;
            segments[part] += ch;
          }
          break;
        case " ":
          // Leading spaces of the type are skipped.
          if (part !== SEG_TYPE || segments[SEG_TYPE] !== "") segments[part] += ch;
          break;
        case "'":
          inQuote = true;
          segments[part] += ch;
          break;
        default:
          segments[part] += ch;
          break;
      }
    }
  }
  if (braceStack === 0 && part !== SEG_RAW) throwJava("IllegalArgumentException", "Unmatched braces in the pattern.");
  return { text: segments[SEG_RAW]!, elements };
}

function makeFormat(segments: readonly (string | null)[]): Element {
  const index = segments[SEG_INDEX] ?? "";
  let argumentNumber: number;
  try {
    argumentNumber = parseJavaInt(index);
  } catch (e) {
    caught(e, "NumberFormatException");
    throwJava("IllegalArgumentException", "can't parse argument number: " + index);
  }
  if (argumentNumber < 0) throwJava("IllegalArgumentException", "negative argument number: " + argumentNumber);
  if (argumentNumber >= ARGUMENT_INDEX_LIMIT) throwJava("IllegalArgumentException", argumentNumber + " exceeds the ArgumentIndex implementation limit");
  if ((segments[SEG_TYPE] ?? "") !== "") {
    throw new Error("MessageFormat: a format type (" + segments[SEG_TYPE] + ") is not supported by the port");
  }
  return { offset: segments[SEG_RAW]!.length, argumentNumber };
}

function subformat(text: string, elements: readonly Element[], args: readonly unknown[] | null): string {
  let result = "";
  let lastOffset = 0;
  for (const el of elements) {
    result += text.substring(lastOffset, el.offset);
    lastOffset = el.offset;
    if (args === null || el.argumentNumber >= args.length) {
      result += "{" + el.argumentNumber + "}";
      continue;
    }
    const obj = args[el.argumentNumber];
    if (obj === null || obj === undefined) {
      result += "null";
    } else if (typeof obj === "string") {
      result += obj;
    } else if (typeof obj !== "object" || obj instanceof JavaDate) {
      throw new Error("MessageFormat: a Number, Boolean or Date argument is not supported by the port: " + String(obj));
    } else {
      result += javaStringValueOf(obj);
    }
  }
  return result + text.substring(lastOffset);
}
