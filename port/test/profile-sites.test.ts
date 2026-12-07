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
import { asJava, javaRound, parseJavaInt, parseJavaIntRadix } from "../src/java/runtime.ts";
import { URI } from "../src/java/net/URI.ts";
import { URIValidator } from "../src/org/adl/datamodels/datatypes/URIValidator.ts";
import { LMSInfo } from "../src/org/adl/testsuite/rte/lms/util/LMSInfo.ts";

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

function packageNames(p: JavaProfile): string[] {
  return under(p, () => {
    LMSInfo.$clinit();
    try {
      const l = LMSInfo.getInstance().getTestPackageNames();
      const out: string[] = [];
      for (let i = 0; i < l.size(); i++) out.push(l.get(i) as string);
      return out;
    } finally {
      LMSInfo.$clinit();
    }
  });
}

test("site S1: LMSInfo.getTestPackageNames order (HashMap.readObject of LMSTestCases.obj) differs, same name set", () => {
  const six = packageNames("6");
  const eight = packageNames("8");
  assert.equal(six.length, 187); // getNumOfTestCases in the golden (oracle/golden/lms-info.json)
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
  // Integer.parseInt(s, radix), as decodeHandler.decodeName calls it on the two chars after a "%".
  assert.equal(under("6", () => thrown(() => parseJavaIntRadix("+f", 16))), 'java.lang.NumberFormatException: For input string: "+f"');
  assert.equal(under("8", () => thrown(() => parseJavaIntRadix("+f", 16))), "ret 15");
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

test("site S8a: URI.equals with '%' in one URI where the other has another char: equal only in Java 6", () => {
  const eq = (p: JavaProfile, a: string, b: string): boolean => under(p, () => URI.new$S(a).equals(URI.new$S(b)));
  assert.equal(eq("6", "http://a/%41", "http://a/x41"), true);
  assert.equal(eq("8", "http://a/%41", "http://a/x41"), false);
  // Where the two agree: the escape's digits still have to match, and a '%' only in the argument is plain text.
  for (const p of ["6", "8"] as const) {
    assert.equal(eq(p, "http://a/%41", "http://a/x42"), false);
    assert.equal(eq(p, "http://a/x41", "http://a/%41"), false);
    assert.equal(eq(p, "http://a/%4a", "http://a/%4A"), true);
  }
});

test("site S8b: U+0000 is a legal URI char wherever escapes are allowed only in Java 6", () => {
  const parses = (p: JavaProfile, s: string): boolean =>
    under(p, () => {
      try {
        URI.new$S(s);
        return true;
      } catch (e) {
        if (asJava(e)?.isA("URISyntaxException")) return false;
        throw e;
      }
    });
  // The port number does not allow escapes, but a server authority that fails falls back to a registry
  // name, which does: so a NUL in the port still parses in Java 6 (as a registry-based authority).
  for (const s of ["http://h/a\u0000b", "http://h/p?\u0000", "http://h/p#\u0000", "s:\u0000", "http://u\u0000@h/", "http://h:8\u00000/"]) {
    assert.equal(parses("6", s), true, JSON.stringify(s));
    assert.equal(parses("8", s), false, JSON.stringify(s));
  }
  // The scheme does not allow escapes and has no fallback: no difference there.
  assert.equal(parses("6", "a\u0000b:c"), false);
  assert.equal(parses("8", "a\u0000b:c"), false);
});

test("site S8 through URIValidator: validate and compare follow URI's profile difference", () => {
  const v = (): URIValidator => URIValidator.new$();
  // S8b: a NUL inside a path
  assert.equal(under("6", () => v().validate("http://h/a\u0000b")), 0);
  assert.equal(under("8", () => v().validate("http://h/a\u0000b")), 406);
  assert.equal(under("6", () => v().compare$SSO("http://h/a\u0000b", "http://h/a\u0000b", null)), true);
  assert.equal(under("8", () => v().compare$SSO("http://h/a\u0000b", "http://h/a\u0000b", null)), false);
  // S8a: '%' against another char
  assert.equal(under("6", () => v().compare$SSO("http://a/%41", "http://a/x41", null)), true);
  assert.equal(under("8", () => v().compare$SSO("http://a/%41", "http://a/x41", null)), false);
  // A NUL alone is blank to trim(): 406 and false before any URI is built, in both profiles. (In profile 6
  // a NUL would parse, so here the trim() test is what decides: see oracle/plants/profile-sites.json.)
  for (const p of ["6", "8"] as const) {
    assert.equal(under(p, () => v().validate("\u0000")), 406);
    assert.equal(under(p, () => v().compare$SSO("\u0000", "\u0000", null)), false);
    assert.equal(under(p, () => v().compare$SSO("a", "\u0000", null)), false);
  }
});
