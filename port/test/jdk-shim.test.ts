/**
 * Differential test of the Java-semantics shim (port/src/java/) against the real JDK.
 * Golden data: oracle/jdk-golden.json, produced by oracle/jdk-oracle.js on Java 8 from oracle/jdk-cases.json.
 * The shim runs with profile "8" here, because that is the runtime the golden came from; the profile-"6"
 * differences are tested separately against their documented JDK 6 behavior.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { JdkCase } from "../oracle/jdk-cases.ts";
import { UNSUPPORTED } from "../oracle/jdk-cases.ts";
import { JavaVector, asJava, compareJavaDouble, javaCharAt, javaRound, javaSubstring, javaTrim, parseJavaDouble, parseJavaInt, parseJavaLong, setJavaProfile } from "../src/java/runtime.ts";
import { javaMatches, javaReplaceAll, javaReplaceFirst, javaSplit } from "../src/java/regex.ts";
import { JavaHashtable } from "../src/java/Hashtable.ts";
import { PropertyResourceBundle, parseProperties } from "../src/java/properties.ts";

type Result = { ret: unknown } | { thr: string };

const root = new URL("../oracle/", import.meta.url);
const cases = JSON.parse(readFileSync(new URL("jdk-cases.json", root), "utf8")) as JdkCase[];
const golden = JSON.parse(readFileSync(new URL("jdk-golden.json", root), "utf8")) as { results: Result[] };

function doubleBits(d: number): string {
  const v = new DataView(new ArrayBuffer(8));
  v.setFloat64(0, d);
  return v.getBigInt64(0).toString();
}

function fromBits(bits: string): number {
  const v = new DataView(new ArrayBuffer(8));
  v.setBigInt64(0, BigInt(bits));
  return v.getFloat64(0);
}

function vectorOps(ops: [string, ...(string | number)[]][]): Result[] {
  const v = new JavaVector<string>();
  return ops.map(([op, a, b]) => {
    try {
      let r: unknown;
      switch (op) {
        case "add": r = v.add(a as string); break;
        case "get": r = v.get(a as number); break;
        case "elementAt": r = v.elementAt(a as number); break;
        case "insertElementAt": v.insertElementAt(a as string, b as number); r = null; break;
        case "removeElementAt": v.removeElementAt(a as number); r = null; break;
        case "removeAt": r = v.removeAt(a as number); break;
        case "set": r = v.set(a as number, b as string); break;
        case "setElementAt": v.setElementAt(a as string, b as number); r = null; break;
        case "firstElement": r = v.firstElement(); break;
        case "lastElement": r = v.lastElement(); break;
        case "indexOf": r = v.indexOf(a); break;
        case "contains": r = v.contains(a); break;
        default: throw new Error("bad op " + op);
      }
      return { ret: r };
    } catch (e) {
      const j = asJava(e);
      if (j === null) throw e;
      return { thr: j.toString() };
    }
  });
}

function run(c: JdkCase): unknown {
  switch (c.fn) {
    case "split": return javaSplit(c.s, c.re, c.limit ?? 0);
    case "replaceAll": return javaReplaceAll(c.s, c.re, c.rep);
    case "replaceFirst": return javaReplaceFirst(c.s, c.re, c.rep);
    case "matches": return javaMatches(c.re, c.s);
    case "hashtable": {
      const h = new JavaHashtable<string | number, string>();
      for (const op of c.ops) {
        if (op[0] === "put") h.put(op[1], op[2]);
        else h.remove(op[1]);
      }
      const keys: unknown[] = [];
      for (let e = h.keys(); e.hasMoreElements(); ) {
        const k = e.nextElement();
        keys.push(k);
      }
      const values: unknown[] = [];
      for (let e = h.elements(); e.hasMoreElements(); ) values.push(e.nextElement());
      return { keys, values };
    }
    case "properties": {
      const text = Buffer.from(c.text, "latin1").toString("latin1");
      return [...parseProperties(text)].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
    }
    case "bundleKeys": {
      const e = new PropertyResourceBundle("case", c.text).getKeys();
      const keys: string[] = [];
      while (e.hasMoreElements()) keys.push(e.nextElement());
      return keys;
    }
    case "parseInt": return parseJavaInt(c.s);
    case "parseLong": return parseJavaLong(c.s).toString();
    case "parseDouble": return doubleBits(parseJavaDouble(c.s));
    case "substring": return javaSubstring(c.s, c.begin, c.end);
    case "charAt": return javaCharAt(c.s, c.i);
    case "trim": return javaTrim(c.s);
    case "compareDouble": return compareJavaDouble(fromBits(c.a), fromBits(c.b));
    case "floor": return doubleBits(Math.floor(fromBits(c.x)));
    case "round": return javaRound(fromBits(c.x)).toString();
    case "vector": return vectorOps(c.ops);
  }
}

function result(c: JdkCase): Result {
  try {
    return { ret: run(c) };
  } catch (e) {
    const j = asJava(e);
    if (j === null) throw e;
    return { thr: j.toString() };
  }
}

test("golden covers every case", () => {
  assert.equal(golden.results.length, cases.length);
});

const byFn = new Map<string, number[]>();
cases.forEach((c, i) => byFn.set(c.fn, [...(byFn.get(c.fn) ?? []), i]));

for (const [fn, idx] of byFn) {
  test(`jdk parity: ${fn} (${idx.length} cases)`, () => {
    setJavaProfile("8");
    const failures: string[] = [];
    for (const i of idx) {
      const c = cases[i];
      const want = golden.results[i];
      const got = result(c);
      try {
        assert.deepEqual(got, want);
      } catch {
        failures.push(`#${i} ${JSON.stringify(c).slice(0, 160)}\n   want ${JSON.stringify(want).slice(0, 300)}\n   got  ${JSON.stringify(got).slice(0, 300)}`);
      }
    }
    setJavaProfile("6");
    assert.equal(failures.length, 0, `${failures.length} mismatches:\n` + failures.slice(0, 15).join("\n"));
  });
}

test("patterns the shim refuses are not used by the SCO test, and are refused loudly", () => {
  const scanned = JSON.parse(readFileSync(new URL("regex-literals.json", root), "utf8")) as { literals: { pattern: string; tests: string[] }[] };
  for (const p of UNSUPPORTED) {
    const lit = scanned.literals.find((l) => l.pattern === p);
    assert.ok(lit, `UNSUPPORTED lists ${p}, which ADL does not use`);
    assert.ok(!lit.tests.includes("sco"), `${p} is used by the SCO test but the shim refuses it`);
    assert.throws(() => javaSplit("x", p), /not supported by the port/);
  }
});
