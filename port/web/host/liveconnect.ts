/**
 * LiveConnect for the page host (docs/design/page-host.md, D6): a page's call of an applet's method, made as the
 * Java 8 plug-in made it. Translated from plugin.jar of JRE 8u491 (decompiled with CFR 0.152):
 *
 *  - sun.plugin2.liveconnect.JavaClass: invoke0 (the method by name, else by name in lower case;
 *    NoSuchMethodException), MemberBundle.invoke (by argument count, then the least total conversion cost;
 *    "No method found matching name ..."), argsToString;
 *  - sun.plugin2.main.client.LiveConnectSupport$PerAppletInfo$DefaultConversionDelegate: conversionCost and
 *    convert, the one conversion delegate an applet has (no ADL class registers another).
 *
 * Only what ADL's page applets reach (web/host/applet-methods.ts) is modeled: parameters of String, boolean,
 * Boolean and File; results of String, boolean and void. Any other parameter or result type is refused, and so is
 * a Double whose text needs Java 8's Double.toString (not an integer, or beyond 2^53: its digits are not always
 * the shortest, so 2e23 is "1.9999999999999998E23"). Two methods of equal least cost are refused too: the
 * plug-in's message names them in reflection's order, which is not recorded, and no ADL page applet has two
 * methods of one name. Checked against the plug-in itself: oracle/golden/liveconnect.json
 * (test/liveconnect.test.ts).
 *
 * Which Java value the browser hands over for a JavaScript value (fromJs) is NOT from the plug-in's Java code:
 * the browser side made it. It is assumed here, and D6 lists what the IE-mode recording is to settle.
 */
import { asJava } from "../../src/java/runtime.ts";

/** A Java value as the browser side hands it to the plug-in (sun.plugin2.liveconnect.ArgumentHelper's tags). */
export type JavaArg =
  | { t: "null" }
  | { t: "String"; v: string }
  | { t: "Boolean"; v: boolean }
  | { t: "Integer"; v: number }
  | { t: "Double"; v: number }
  /** A page object: its class name, and its toString(), which the plug-in asked the page for (String(value)). */
  | { t: "JSObject"; className: string; text: () => string };

/** One public method of an applet class: its Java name and descriptor, its name in the port, and whether static. */
export interface JavaMethod {
  name: string;
  descriptor: string;
  ts: string;
  static?: boolean;
}

/** A Java exception the plug-in threw back to the page; its message is Throwable.toString()'s text. */
export class JavaException extends Error {
  readonly javaClass: string;
  readonly javaMessage: string;
  constructor(javaClass: string, javaMessage: string) {
    super(`${javaClass}: ${javaMessage}`);
    this.javaClass = javaClass;
    this.javaMessage = javaMessage;
  }
}

/** The class the plug-in hands a page object over as (ADL's applets see it only in argsToString's text). */
export const PAGE_OBJECT_CLASS = "sun.plugin2.main.client.MessagePassingJSObject";

const STRING = "Ljava/lang/String;";
const BOOLEAN = "Ljava/lang/Boolean;";
const FILE = "Ljava/io/File;";

function notModeled(what: string): Error {
  return new Error(`LiveConnect: ${what} is not modeled (web/host/liveconnect.ts)`);
}

/** The parameter types of a method descriptor, as field descriptors ("Ljava/lang/String;", "Z", "[I"). */
export function parameterTypes(descriptor: string): string[] {
  const m = /^\(([^)]*)\)/.exec(descriptor);
  if (m === null) throw new Error(`LiveConnect: not a method descriptor: ${descriptor}`);
  return m[1].match(/\[*(?:L[^;]+;|[ZBCSIJFD])/g) ?? [];
}

function returnType(descriptor: string): string {
  return descriptor.slice(descriptor.indexOf(")") + 1);
}

/** DefaultConversionDelegate.conversionCost: -1 when the value cannot be converted to the type. */
function conversionCost(a: JavaArg, type: string): number {
  if (type === STRING) {
    if (a.t === "null" || a.t === "String") return 0; // null: any reference type; String: the same class
    if (a.t === "JSObject") return 2500; // JSOBJECT_CONVERSION_PENALTY: canConvert(JSObject, String) holds
    return 50; // TOSTRING_CONVERSION_PENALTY
  }
  if (type === "Z" || type === BOOLEAN) {
    if (a.t === "null") return type === "Z" ? -1 : 0; // null to a primitive: none
    if (a.t === "JSObject") return -1; // a JSObject converts to a String or an array only
    return a.t === "Boolean" ? 0 : 1; // the box itself, else a String, Number or Boolean to Boolean
  }
  if (type === FILE) return a.t === "null" ? 0 : -1; // none of the browser's values is a File or converts to one
  throw notModeled(`a parameter of type ${type}`);
}

/** A Number's text as convert() makes it: NumberFormat.getNumberInstance().parse(n.toString()).toString(). */
function numberText(a: { t: "Integer" | "Double"; v: number }): string {
  if (a.t === "Integer") return String(a.v); // parsed as a Long: the same digits
  const d = a.v;
  // NaN and the infinities: DecimalFormat (en_US) does not parse Double.toString's text, so it is kept as it is.
  if (Number.isNaN(d)) return "NaN";
  if (d === Infinity) return "Infinity";
  if (d === -Infinity) return "-Infinity";
  if (Object.is(d, -0)) return "-0.0"; // DecimalFormat parses "-0.0" as the Double -0.0
  // An integer up to 2^53: Double.toString's digits are the integer's (in E notation from 10^7 on), and
  // DecimalFormat parses them as a Long, which prints them without a point.
  if (Number.isInteger(d) && Math.abs(d) <= 2 ** 53) return BigInt(d).toString();
  throw notModeled(`the text of the Double ${String(d)} (Java 8's Double.toString)`);
}

/** DefaultConversionDelegate.convert, for a value whose cost to the type is not -1. */
function convert(a: JavaArg, type: string): unknown {
  if (a.t === "null") return null;
  if (type === STRING) {
    if (a.t === "String") return a.v;
    if (a.t === "Integer" || a.t === "Double") return numberText(a);
    if (a.t === "Boolean") return a.v ? "true" : "false";
    return a.text();
  }
  // boolean or Boolean (a File takes only null)
  if (a.t === "Boolean") return a.v;
  if (a.t === "Integer" || a.t === "Double") return !(Number.isNaN(a.v) || a.v === 0);
  return (a as { v: string }).v.length !== 0;
}

/** JavaClass.argsToString: the argument classes, "null" for null. */
function argsToString(args: JavaArg[]): string {
  const names = args.map((a) => (a.t === "null" ? "null" : a.t === "JSObject" ? a.className : `java.lang.${a.t}`));
  return `[${names.join(", ")}]`;
}

/** What the method's result becomes in the page: a String or null, a boolean, or undefined for void. */
function checkResultType(m: JavaMethod): void {
  const r = returnType(m.descriptor);
  if (r !== "V" && r !== "Z" && r !== STRING) throw notModeled(`a result of type ${r} (${m.name})`);
}

/**
 * Calls the named method of `target` (an instance of the port's class `className`, whose public methods are
 * `methods`) with the browser's arguments, as the plug-in did. Throws a JavaException where the plug-in threw.
 */
export function invokeJava(methods: readonly JavaMethod[], className: string, target: object, name: string, args: JavaArg[]): unknown {
  let bundle = methods.filter((m) => m.name === name);
  if (bundle.length === 0) bundle = methods.filter((m) => m.name.toLowerCase() === name.toLowerCase());
  if (bundle.length === 0) throw new JavaException("java.lang.NoSuchMethodException", `${name} in class: ${className}`);
  let best: JavaMethod | null = null;
  let bestCost = 0;
  let tie = false;
  for (const m of bundle) {
    const types = parameterTypes(m.descriptor);
    if (types.length !== args.length) continue;
    let cost = 0;
    for (let i = 0; i < types.length; i++) {
      const c = conversionCost(args[i], types[i]);
      if (c < 0) {
        cost = -1;
        break;
      }
      cost += c;
    }
    if (cost < 0) continue;
    if (best === null || cost < bestCost) {
      best = m;
      bestCost = cost;
      tie = false;
    } else if (cost === bestCost) {
      tie = true;
    }
  }
  if (best === null) throw new JavaException("java.lang.IllegalArgumentException", `No method found matching name ${bundle[0].name} and arguments ${argsToString(args)}`);
  if (tie) throw notModeled(`a choice between methods of equal cost (${best.name})`);
  checkResultType(best);
  const types = parameterTypes(best.descriptor);
  const javaArgs = args.map((a, i) => convert(a, types[i]));
  const owner = (best.static ? (target as { constructor: unknown }).constructor : target) as Record<string, (...a: unknown[]) => unknown>;
  const f = owner[best.ts];
  if (typeof f !== "function") throw new Error(`LiveConnect: ${className} has no ${best.static ? "static " : ""}method ${best.ts} in the port (${best.name}${best.descriptor})`);
  let r: unknown;
  try {
    r = f.apply(owner, javaArgs);
  } catch (e) {
    // An exception the method throws reaches the page as the plug-in's own do: an error with the exception's text.
    const j = asJava(e);
    throw j === null ? e : new Error(j.toString());
  }
  return returnType(best.descriptor) === "V" ? undefined : r;
}

/**
 * The Java value a browser hands over for a JavaScript value. ASSUMED, not recorded (D6's open list): a string
 * as a String; a boolean as a Boolean; a number as an Integer when it is an integer in int's range other than
 * -0, else as a Double; null and undefined as null; any object or function as a JSObject whose toString() is the
 * page's String(value).
 */
export function fromJs(value: unknown): JavaArg {
  if (value === null || value === undefined) return { t: "null" };
  switch (typeof value) {
    case "string":
      return { t: "String", v: value };
    case "boolean":
      return { t: "Boolean", v: value };
    case "number":
      return Number.isInteger(value) && value >= -2147483648 && value <= 2147483647 && !Object.is(value, -0) ? { t: "Integer", v: value } : { t: "Double", v: value };
    case "object":
    case "function":
      return { t: "JSObject", className: PAGE_OBJECT_CLASS, text: () => String(value) };
    default:
      throw notModeled(`a JavaScript ${typeof value} argument`);
  }
}
