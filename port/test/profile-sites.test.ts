/**
 * Java 6 vs Java 8 sites (docs/design/java-profile-sites.md). The Java 8 side of each is checked against
 * the real JDK elsewhere (jdk-shim.test.ts, the replay tests); these tests pin down that the two profiles
 * really do differ where the document says they do, so a site cannot quietly disappear or appear.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { setJavaProfile } from "../src/java/runtime.ts";
import type { JavaProfile } from "../src/java/runtime.ts";
import { PropertyResourceBundle } from "../src/java/properties.ts";
import { carriedLatin1 } from "../src/resources/carried.ts";
import loggingRes from "../src/resources/org/adl/logging/loggingMessages.properties.ts";
import { javaSplit, javaReplaceAll } from "../src/java/regex.ts";
import { asJava, javaRound, parseJavaInt } from "../src/java/runtime.ts";

function under<T>(p: JavaProfile, f: () => T): T {
  setJavaProfile(p);
  try {
    return f();
  } finally {
    setJavaProfile("6");
  }
}

function keys(p: JavaProfile): string[] {
  return under(p, () => {
    const e = new PropertyResourceBundle("org.adl.logging.loggingMessages", carriedLatin1(loggingRes)).getKeys();
    const out: string[] = [];
    while (e.hasMoreElements()) out.push(e.nextElement());
    return out;
  });
}

function thrown(f: () => unknown): string {
  try {
    return "ret " + JSON.stringify(f());
  } catch (e) {
    const j = asJava(e);
    if (j === null) throw e;
    return j.toString();
  }
}

test("site S1: PropertyResourceBundle.getKeys order (LoggingMessages.printKeys/getKeys) differs, same key set", () => {
  const six = keys("6");
  const eight = keys("8");
  assert.equal(six.length, 72); // as many lines as the golden printKeys output (oracle/golden/messages.json)
  assert.deepEqual([...six].sort(), [...eight].sort());
  assert.notDeepEqual(six, eight);
});

test("site S2: String.split with a zero-width match at index 0 keeps a leading empty string only in Java 6", () => {
  assert.deepEqual(under("6", () => javaSplit("abc", "")), ["", "a", "b", "c"]);
  assert.deepEqual(under("8", () => javaSplit("abc", "")), ["a", "b", "c"]);
});

test("site S3: replacement ending in a lone backslash or dollar: Java 6 StringIndexOutOfBounds, Java 8 IllegalArgument", () => {
  assert.equal(under("6", () => thrown(() => javaReplaceAll("a", "a", "\\"))), "java.lang.StringIndexOutOfBoundsException: String index out of range: 1");
  assert.equal(under("8", () => thrown(() => javaReplaceAll("a", "a", "\\"))), "java.lang.IllegalArgumentException: character to be escaped is missing");
  assert.equal(under("6", () => thrown(() => javaReplaceAll("a", "a", "$"))), "java.lang.StringIndexOutOfBoundsException: String index out of range: 1");
  assert.equal(under("8", () => thrown(() => javaReplaceAll("a", "a", "$"))), "java.lang.IllegalArgumentException: Illegal group reference: group index is missing");
});

test("site S4: Integer.parseInt accepts a leading '+' only from Java 7", () => {
  assert.equal(under("6", () => thrown(() => parseJavaInt("+1"))), 'java.lang.NumberFormatException: For input string: "+1"');
  assert.equal(under("8", () => thrown(() => parseJavaInt("+1"))), "ret 1");
});

test("site S6: Math.round is floor(a + 0.5) in Java 6, correctly rounded from Java 7", () => {
  assert.equal(under("6", () => javaRound(0.49999999999999994)), 1n);
  assert.equal(under("8", () => javaRound(0.49999999999999994)), 0n);
  assert.equal(under("6", () => javaRound(4503599627370497)), 4503599627370498n);
  assert.equal(under("8", () => javaRound(4503599627370497)), 4503599627370497n);
  // Where the two agree: ties toward positive infinity, NaN, clamping to the long range.
  for (const p of ["6", "8"] as const) {
    assert.equal(under(p, () => javaRound(-2.5)), -2n);
    assert.equal(under(p, () => javaRound(Number.NaN)), 0n);
    assert.equal(under(p, () => javaRound(1e300)), 9223372036854775807n);
  }
});
