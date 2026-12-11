/**
 * The page host's LiveConnect (web/host/liveconnect.ts, docs/design/page-host.md D6) against the Java 8 plug-in's
 * own: every call of oracle/golden/liveconnect.json, recorded by oracle/liveconnect-oracle.js on
 * portoracle.LiveConnectProbe, is made here on a mirror of that class, with the same Java arguments. A record
 * the plug-in answered must be answered the same (the method's text, or the exception's class and message);
 * the scenario of numbers the port does not model must be refused. Then the parts the golden cannot reach: the
 * browser's values (fromJs, assumed), and the refusals.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { throwJava } from "../src/java/runtime.ts";
import { fromJs, invokeJava, JavaException, PAGE_OBJECT_CLASS, parameterTypes, type JavaArg, type JavaMethod } from "../web/host/liveconnect.ts";

type ScenarioArg = { t: "null" } | { t: "String"; v: string } | { t: "Boolean"; v: boolean } | { t: "Integer"; v: number } | { t: "Double"; v: string } | { t: "JSObject"; text: string };
type GoldenRecord = { type: string | null; value: string | null } | { threw: string; message: string | null };

const scenarios = (JSON.parse(readFileSync(new URL("../oracle/scenarios/liveconnect.json", import.meta.url), "utf8")) as { scenarios: { name: string; calls: { method: string; args: ScenarioArg[] }[] }[] }).scenarios;
const golden = JSON.parse(readFileSync(new URL("../oracle/golden/liveconnect.json", import.meta.url), "utf8")) as { jvm: string; scenarios: { name: string; records: GoldenRecord[] }[] };

const show = (s: string | null): string => (s === null ? "null" : `"${s}"`);

/** portoracle.LiveConnectProbe, method for method (oracle/stubs/portoracle/LiveConnectProbe.java). */
class Probe {
  s(a: string | null): string {
    return `s(${show(a)})`;
  }
  z(a: boolean): string {
    return `z(${a})`;
  }
  zb(a: boolean | null): string {
    return `zb(${a})`;
  }
  f(a: unknown): string {
    return `f(${a === null ? "null" : "a File"})`;
  }
  sz(a: string | null, b: boolean): string {
    return `sz(${show(a)}, ${b})`;
  }
  zzz(a: boolean, b: boolean, c: boolean): string {
    return `zzz(${a}, ${b}, ${c})`;
  }
  ssss(a: string | null, b: string | null, c: string | null, d: string | null): string {
    return `ssss(${show(a)}, ${show(b)}, ${show(c)}, ${show(d)})`;
  }
  none(): string {
    return "none()";
  }
  nothing(): string | null {
    return null;
  }
  yes(): boolean {
    return true;
  }
  no(): boolean {
    return false;
  }
  v(_a: string | null): void {}
  static st(a: string | null): string {
    return `st(${show(a)})`;
  }
  getPath(): string {
    return "getPath()";
  }
  o$S(a: string | null): string {
    return `o(String ${show(a)})`;
  }
  o$Z(a: boolean): string {
    return `o(boolean ${a})`;
  }
}

const S = "Ljava/lang/String;";
const PROBE_METHODS: JavaMethod[] = [
  { name: "s", descriptor: `(${S})${S}`, ts: "s" },
  { name: "z", descriptor: `(Z)${S}`, ts: "z" },
  { name: "zb", descriptor: `(Ljava/lang/Boolean;)${S}`, ts: "zb" },
  { name: "f", descriptor: `(Ljava/io/File;)${S}`, ts: "f" },
  { name: "sz", descriptor: `(${S}Z)${S}`, ts: "sz" },
  { name: "zzz", descriptor: `(ZZZ)${S}`, ts: "zzz" },
  { name: "ssss", descriptor: `(${S}${S}${S}${S})${S}`, ts: "ssss" },
  { name: "none", descriptor: `()${S}`, ts: "none" },
  { name: "nothing", descriptor: `()${S}`, ts: "nothing" },
  { name: "yes", descriptor: "()Z", ts: "yes" },
  { name: "no", descriptor: "()Z", ts: "no" },
  { name: "v", descriptor: `(${S})V`, ts: "v" },
  { name: "st", descriptor: `(${S})${S}`, ts: "st", static: true },
  { name: "getPath", descriptor: `()${S}`, ts: "getPath" },
  { name: "o", descriptor: `(${S})${S}`, ts: "o$S" },
  { name: "o", descriptor: `(Z)${S}`, ts: "o$Z" },
];
const PROBE = "portoracle.LiveConnectProbe";

function javaArg(a: ScenarioArg): JavaArg {
  switch (a.t) {
    case "Double":
      return { t: "Double", v: Number(a.v) }; // "NaN", "-0", "Infinity", "1e-4": Number reads them as Double.parseDouble does
    case "JSObject":
      return { t: "JSObject", className: "portoracle.PageObject", text: () => a.text };
    default:
      return a;
  }
}

/** The record the plug-in would have written for the port's answer. */
function record(method: string, args: ScenarioArg[]): GoldenRecord {
  try {
    const r = invokeJava(PROBE_METHODS, PROBE, new Probe(), method, args.map(javaArg));
    if (r === undefined) return { type: "void", value: null };
    if (r === null) return { type: null, value: null };
    if (typeof r === "boolean") return { type: "java.lang.Boolean", value: String(r) };
    if (typeof r === "string") return { type: "java.lang.String", value: r };
    throw new Error(`unexpected result ${String(r)}`);
  } catch (e) {
    if (e instanceof JavaException) return { threw: e.javaClass, message: e.javaMessage };
    throw e;
  }
}

const UNMODELED = "String parameter, numbers not modeled";

test("liveconnect: the golden is the Java 8 plug-in's, and covers each scenario", () => {
  assert.match(golden.jvm, /^1\.8\.0_/);
  assert.deepEqual(
    golden.scenarios.map((s) => [s.name, s.records.length]),
    scenarios.map((s) => [s.name, s.calls.length]),
  );
});

for (const [i, sc] of scenarios.entries()) {
  if (sc.name === UNMODELED) continue;
  test(`liveconnect replay: ${sc.name}`, () => {
    sc.calls.forEach((c, j) => {
      assert.deepEqual(record(c.method, c.args), golden.scenarios[i].records[j], `${c.method}(${JSON.stringify(c.args)})`);
    });
  });
}

test(`liveconnect replay: ${UNMODELED} are refused, not guessed`, () => {
  const i = scenarios.findIndex((s) => s.name === UNMODELED);
  assert.ok(i >= 0);
  for (const c of scenarios[i].calls) {
    assert.throws(() => record(c.method, c.args), /LiveConnect: the text of the Double .* is not modeled/, JSON.stringify(c.args));
  }
});

test("liveconnect: a JavaException's message is Throwable.toString()'s text", () => {
  const e = new JavaException("java.lang.IllegalArgumentException", "No method found");
  assert.ok(e instanceof Error);
  assert.equal(e.message, "java.lang.IllegalArgumentException: No method found");
});

test("liveconnect: parameterTypes reads a descriptor's parameters", () => {
  assert.deepEqual(parameterTypes("(Ljava/lang/String;Z[I[[Ljava/lang/Object;J)V"), ["Ljava/lang/String;", "Z", "[I", "[[Ljava/lang/Object;", "J"]);
  assert.deepEqual(parameterTypes("()Z"), []);
  assert.throws(() => parameterTypes("Ljava/lang/String;"), /not a method descriptor/);
});

test("liveconnect: types and results ADL's applets do not have are refused", () => {
  const t = { i: (_n: number) => "", arr: () => [], two$S: (_s: string) => "", two$Z: (_b: boolean) => "" };
  assert.throws(() => invokeJava([{ name: "i", descriptor: "(I)V", ts: "i" }], "X", t, "i", [{ t: "Integer", v: 1 }]), /a parameter of type I is not modeled/);
  assert.throws(() => invokeJava([{ name: "arr", descriptor: "()[Ljava/lang/Object;", ts: "arr" }], "X", t, "arr", []), /a result of type \[Ljava\/lang\/Object; \(arr\) is not modeled/);
  // Two methods of one name at the same least cost: the plug-in's message order is reflection's, not recorded.
  const two: JavaMethod[] = [
    { name: "two", descriptor: `(${S})V`, ts: "two$S" },
    { name: "two", descriptor: `(Ljava/lang/Boolean;)V`, ts: "two$Z" },
  ];
  assert.throws(() => invokeJava(two, "X", t, "two", [{ t: "null" }]), /a choice between methods of equal cost \(two\) is not modeled/);
  // A tie broken by a later, cheaper method is not a tie: a Boolean costs 0 to Boolean and 50 to String.
  assert.equal(invokeJava(two, "X", t, "two", [{ t: "Boolean", v: true }]), undefined);
});

test("liveconnect: an exception a method throws reaches the page as an Error with Throwable.toString()'s text", () => {
  const one = (f: () => void): unknown => invokeJava([{ name: "f", descriptor: "()V", ts: "f" }], "X", { f }, "f", []);
  const message = (f: () => void): string => {
    try {
      one(f);
    } catch (e) {
      assert.ok(e instanceof Error);
      return e.message;
    }
    throw new Error("nothing thrown");
  };
  assert.equal(message(() => throwJava("IllegalArgumentException", "Element improperly specified")), "java.lang.IllegalArgumentException: Element improperly specified");
  assert.equal(message(() => throwJava("NoSuchElementException")), "java.util.NoSuchElementException");
  assert.equal(message(() => void (null as unknown as { x: number }).x), "java.lang.NullPointerException");
  // Anything else is an error of the port, and passes as it is.
  const own = new Error("the JVM has ended");
  assert.throws(() => one(() => { throw own; }), (e: unknown) => e === own);
});

test("liveconnect: a method the port's class lacks is an error of the port, not a Java exception", () => {
  assert.throws(
    () => invokeJava([{ name: "gone", descriptor: `()${S}`, ts: "gone" }], "X", {}, "gone", []),
    (e: unknown) => e instanceof Error && !(e instanceof JavaException) && /X has no method gone in the port \(gone\(\)Ljava\/lang\/String;\)/.test(e.message),
  );
  assert.throws(() => invokeJava([{ name: "gone", descriptor: `()${S}`, ts: "gone", static: true }], "X", {}, "gone", []), /X has no static method gone/);
});

test("liveconnect: a page object's text is asked for only when it is converted to a String", () => {
  let asked = 0;
  const obj: JavaArg = { t: "JSObject", className: PAGE_OBJECT_CLASS, text: () => (asked++, "[object Object]") };
  assert.throws(() => invokeJava(PROBE_METHODS, PROBE, new Probe(), "z", [obj]), /No method found matching name z and arguments \[sun\.plugin2\.main\.client\.MessagePassingJSObject\]/);
  assert.equal(asked, 0);
  assert.equal(invokeJava(PROBE_METHODS, PROBE, new Probe(), "s", [obj]), `s("[object Object]")`);
  assert.equal(asked, 1);
  // The same from a page's own object: its toString runs only for the conversion.
  let calls = 0;
  const pageObject = { toString: () => (calls++, "mine") };
  const arg = fromJs(pageObject);
  assert.equal(calls, 0);
  assert.throws(() => invokeJava(PROBE_METHODS, PROBE, new Probe(), "z", [arg]), /No method found/);
  assert.equal(calls, 0);
  assert.equal(invokeJava(PROBE_METHODS, PROBE, new Probe(), "s", [arg]), `s("mine")`);
  assert.equal(calls, 1);
});

test("liveconnect: fromJs, the browser's values (assumed, D6's open list)", () => {
  assert.deepEqual(fromJs(null), { t: "null" });
  assert.deepEqual(fromJs(undefined), { t: "null" });
  assert.deepEqual(fromJs("x"), { t: "String", v: "x" });
  assert.deepEqual(fromJs(""), { t: "String", v: "" });
  assert.deepEqual(fromJs(true), { t: "Boolean", v: true });
  assert.deepEqual(fromJs(false), { t: "Boolean", v: false });
  assert.deepEqual(fromJs(0), { t: "Integer", v: 0 });
  assert.deepEqual(fromJs(85), { t: "Integer", v: 85 });
  assert.deepEqual(fromJs(2147483647), { t: "Integer", v: 2147483647 });
  assert.deepEqual(fromJs(-2147483648), { t: "Integer", v: -2147483648 });
  assert.deepEqual(fromJs(2147483648), { t: "Double", v: 2147483648 });
  assert.deepEqual(fromJs(-2147483649), { t: "Double", v: -2147483649 });
  assert.ok(Object.is((fromJs(-0) as { v: number }).v, -0));
  assert.equal(fromJs(-0).t, "Double");
  assert.deepEqual(fromJs(0.5), { t: "Double", v: 0.5 });
  assert.ok(Number.isNaN((fromJs(NaN) as { v: number }).v));
  assert.equal(fromJs(Infinity).t, "Double");
  for (const o of [{}, [1, 2], () => 1, new String("s")]) {
    const a = fromJs(o);
    assert.equal(a.t, "JSObject");
    assert.equal((a as { className: string }).className, PAGE_OBJECT_CLASS);
    assert.equal((a as { text: () => string }).text(), String(o));
  }
  assert.throws(() => fromJs(Symbol("s")), /a JavaScript symbol argument is not modeled/);
  assert.throws(() => fromJs(1n), /a JavaScript bigint argument is not modeled/);
});

test("liveconnect: a page's call end to end, from JavaScript values", () => {
  const call = (name: string, ...v: unknown[]): unknown => invokeJava(PROBE_METHODS, PROBE, new Probe(), name, v.map(fromJs));
  // ContentPackageInstructions.htm: endTest(false, true, iReportResults) with the button's 'true'; "false" too is true.
  assert.equal(call("zzz", false, true, "true"), "zzz(false, true, true)");
  assert.equal(call("zzz", false, true, "false"), "zzz(false, true, true)");
  // API_13.js: Initialize() with no argument passes undefined, which reaches Java as null (assumed).
  assert.equal(call("s", undefined), "s(null)");
  // SCORTEInstructions.htm: timeoutValue starts as the number 0.
  assert.equal(call("s", 0), `s("0")`);
  assert.equal(call("s", 12.5 * 2), `s("25")`);
  assert.throws(() => call("s", 0.85), /the text of the Double 0.85/);
  assert.equal(call("yes"), true);
  assert.equal(call("v", "x"), undefined);
});
