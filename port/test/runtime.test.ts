/**
 * src/java/runtime.ts helpers that translations rely on for control flow, tested directly because the
 * oracle scenarios rarely reach their non-Java paths (those paths exist to surface port defects).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { caught, JavaException, throwJava } from "../src/java/runtime.ts";

function thrownBy(f: () => void): unknown {
  try {
    f();
  } catch (e) {
    return e;
  }
  assert.fail("expected a throw");
}

test("caught returns a matching Java exception", () => {
  const e = thrownBy(() => throwJava("NumberFormatException", "x"));
  const j = caught(e, "NumberFormatException");
  assert.ok(j instanceof JavaException);
  assert.equal(j.toString(), "java.lang.NumberFormatException: x");
});

test("caught matches a superclass, as a Java handler does", () => {
  const e = thrownBy(() => throwJava("NumberFormatException"));
  assert.equal(caught(e, "IllegalArgumentException"), e);
  assert.equal(caught(e, "RuntimeException"), e);
  assert.equal(caught(e, "Exception"), e);
});

test("caught rethrows a Java exception of another class unchanged", () => {
  const e = thrownBy(() => throwJava("MissingResourceException"));
  assert.equal(thrownBy(() => caught(e, "NumberFormatException")), e);
});

test("caught maps a dereference of null to NullPointerException", () => {
  const e = thrownBy(() => (null as unknown as { length: number }).length);
  assert.ok(e instanceof TypeError);
  assert.equal(caught(e, "NullPointerException").toString(), "java.lang.NullPointerException");
});

test("caught rethrows anything that is not Java behavior (a port defect) unchanged", () => {
  const undef = thrownBy(() => (undefined as unknown as { length: number }).length);
  assert.equal(thrownBy(() => caught(undef, "Exception")), undef);
  const plain = new Error("boom");
  assert.equal(thrownBy(() => caught(plain, "Throwable")), plain);
});
