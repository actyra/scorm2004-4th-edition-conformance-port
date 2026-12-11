/**
 * XMLEntityManager with its nested entities and RewindableInputStream, and the constructors of XMLEntityScanner
 * and EntityScanner, against the original jar: every step of oracle/scenarios/xerces-entity-manager.json,
 * replayed on the translation, must equal oracle/golden/xerces-entity-manager.json (recorded from xercesImpl.jar
 * on Java 8 by oracle/call-oracle.js, with System.err recorded where the doubles print there).
 *
 * Also here: the JDK helpers the translation added (io.ts javaInputStreamSkip, javaInputStreamAvailable,
 * arraycopyBytes; runtime.ts javaPrimitiveArrayStringValueOf) on the arms no recorded step reaches, and the
 * harness's argument forms (an interned string, an Integer for an Object parameter, a byte[]), whose refusals
 * the replay shares with the oracle.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "../src/java/Locale.ts";
import "../src/java/StringReader.ts";
import { JavaBufferedInputStream } from "../src/java/URL.ts";
import { JavaByteInputStream, arraycopyBytes, javaInputStreamAvailable, javaInputStreamSkip, type JavaInputStream } from "../src/java/io.ts";
import { JavaException, javaPrimitiveArrayStringValueOf } from "../src/java/runtime.ts";
import "../src/org/apache/xerces/impl/XMLEntityManager.ts";
import "../src/org/apache/xerces/impl/XMLErrorReporter.ts";
import "../src/org/apache/xerces/impl/io/UTF8Reader.ts";
import "../src/org/apache/xerces/impl/validation/ValidationManager.ts";
import "../src/org/apache/xerces/util/SymbolTable.ts";
import "../src/org/apache/xerces/util/XMLResourceIdentifierImpl.ts";
import "../src/org/apache/xerces/util/XMLStringBuffer.ts";
import "../src/org/apache/xerces/xni/parser/XMLConfigurationException.ts";
import "../src/org/apache/xerces/xni/parser/XMLInputSource.ts";
import "../src/org/apache/xerces/xni/parser/XMLParseException.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/xerces-entity-manager.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/xerces-entity-manager.json", import.meta.url));

test("golden matches the scenario file", () => {
  assert.deepEqual(
    golden.scenarios.map((s) => [s.name, s.results.length]),
    scenarios.map((s) => [s.name, s.steps.length]),
  );
});

scenarios.forEach((scenario, k) => {
  test(`${scenario.name}: ${scenario.steps.length} steps equal the original`, () => {
    const got = replay(scenario);
    const problems = diff(scenario, golden.scenarios[k].results, got);
    assert.equal(problems.length, 0, problems.join("\n").slice(0, 4000));
  });
});

/** A stream of the bytes that overrides no skip or available, as java.io.InputStream's subclasses may not. */
function plainStream(bytes: number[], log: string[]): JavaInputStream {
  let pos = 0;
  return {
    read: () => (pos < bytes.length ? bytes[pos++] : -1),
    read$BII: (b, off, len) => {
      log.push(`read ${off} ${len}`);
      if (pos >= bytes.length) return -1;
      const n = Math.min(len, bytes.length - pos);
      for (let k = 0; k < n; k++) b[off + k] = bytes[pos++];
      return n;
    },
    close: () => {},
  };
}

test("javaInputStreamSkip: InputStream.skip's loop where the stream has no skip of its own", () => {
  const log: string[] = [];
  const s = plainStream([1, 2, 3, 4, 5], log);
  assert.equal(javaInputStreamSkip(s, 0n), 0n);
  assert.equal(javaInputStreamSkip(s, -1n), 0n);
  assert.deepEqual(log, []);
  assert.equal(javaInputStreamSkip(s, 2n), 2n);
  assert.equal(javaInputStreamSkip(s, 5000n), 3n);
  // A buffer of min(2048, n); each read asks for min(size, remaining); the end stops the loop.
  assert.deepEqual(log, ["read 0 2", "read 0 2048", "read 0 2048"]);
  // A stream with its own skip is asked: the port's streams that override InputStream's refuse it.
  assert.throws(() => javaInputStreamSkip(new JavaByteInputStream(new Uint8Array(3)), 1n), (e: unknown) => e instanceof Error && !(e instanceof JavaException) && /skip is not modeled/.test(e.message));
  const buffered = Object.create(JavaBufferedInputStream.prototype) as JavaBufferedInputStream;
  assert.throws(() => javaInputStreamSkip(buffered, 1n), (e: unknown) => e instanceof Error && !(e instanceof JavaException) && /BufferedInputStream.skip is not modeled/.test(e.message));
});

test("javaInputStreamAvailable: the stream's own, and a refusal where the port does not model it", () => {
  const withAvailable = Object.assign(plainStream([], []), { available: () => 7 });
  assert.equal(javaInputStreamAvailable(withAvailable), 7);
  assert.throws(() => javaInputStreamAvailable(new JavaByteInputStream(new Uint8Array(3))), (e: unknown) => e instanceof Error && !(e instanceof JavaException) && /available: not modeled/.test(e.message));
});

test("arraycopyBytes: System.arraycopy's checks, and bytes kept across Int8Array and Uint8Array", () => {
  const npe = (e: unknown): boolean => e instanceof JavaException && e.toString() === "java.lang.NullPointerException";
  const aioobe = (e: unknown): boolean => e instanceof JavaException && e.toString() === "java.lang.ArrayIndexOutOfBoundsException";
  assert.throws(() => arraycopyBytes(null, 0, new Int8Array(1), 0, 0), npe);
  assert.throws(() => arraycopyBytes(new Int8Array(1), 0, null, 0, 0), npe);
  assert.throws(() => arraycopyBytes(new Int8Array(2), -1, new Int8Array(2), 0, 1), aioobe);
  assert.throws(() => arraycopyBytes(new Int8Array(2), 0, new Int8Array(2), -1, 1), aioobe);
  assert.throws(() => arraycopyBytes(new Int8Array(2), 0, new Int8Array(2), 0, -1), aioobe);
  assert.throws(() => arraycopyBytes(new Int8Array(2), 1, new Int8Array(2), 0, 2), aioobe);
  assert.throws(() => arraycopyBytes(new Int8Array(2), 0, new Int8Array(2), 1, 2), aioobe);
  const u = new Uint8Array(3);
  arraycopyBytes(Int8Array.from([-1, 65, -128]), 0, u, 0, 3);
  assert.deepEqual([...u], [255, 65, 128]);
  const s = new Int8Array(3);
  arraycopyBytes(Uint8Array.from([255, 65, 128]), 0, s, 0, 3);
  assert.deepEqual([...s], [-1, 65, -128]);
});

test("javaPrimitiveArrayStringValueOf: null, and the array class's name with the pinned identity hash", () => {
  assert.equal(javaPrimitiveArrayStringValueOf(null, "[C"), "null");
  assert.equal(javaPrimitiveArrayStringValueOf(new Uint16Array(2), "[C"), "[C@1");
});

/** A one-step scenario calling XMLEntityManager.expandSystemId(String) with the argument given. */
const expandWith = (arg: unknown, desc = "(Ljava/lang/String;)Ljava/lang/String;"): Scenario => ({
  name: "argument form",
  userDir: "C:\\work",
  steps: [{ static: "org.apache.xerces.impl.XMLEntityManager", method: "expandSystemId", desc, args: [arg] }],
});

test("argument forms: {intern} for a String, an int for an Object, bytes for a byte[]; the rest refused", () => {
  assert.deepEqual(replay(expandWith({ intern: "http://h/a" }))[0], { ret: "http://h/a" });
  assert.throws(() => replay(expandWith({ intern: 5 })), /\{intern\} argument must be text/);
  const internForObject: Scenario = { name: "x", steps: [{ new: "org.apache.xerces.impl.XMLEntityManager", desc: "()V", args: [], as: "m" }, { call: "m", method: "setProperty", desc: "(Ljava/lang/String;Ljava/lang/Object;)V", args: ["x", { intern: "y" }] }] };
  assert.throws(() => replay(internForObject), /\{intern\} argument for parameter type Ljava\/lang\/Object;/);
  const objectArg = (v: unknown): Scenario => ({ name: "x", steps: [{ new: "org.apache.xerces.impl.XMLEntityManager", desc: "()V", args: [], as: "m" }, { call: "m", method: "setProperty", desc: "(Ljava/lang/String;Ljava/lang/Object;)V", args: ["http://apache.org/xml/properties/input-buffer-size", v] }, { get: "m", field: "fBufferSize" }] });
  assert.deepEqual(replay(objectArg(77))[2], { ret: 77 });
  assert.throws(() => replay(objectArg(1.5)), /Object argument 1.5 is not an int/);
  assert.throws(() => replay(objectArg(2147483648)), /Object argument 2147483648 is not an int/);
  const bytesArg = (v: unknown): Scenario => ({ name: "x", steps: [{ new: "org.apache.xerces.impl.XMLEntityManager", desc: "()V", args: [], as: "m" }, { call: "m", method: "getEncodingName", desc: "([BI)[Ljava/lang/Object;", args: [v, 2], as: "r" }, { element: "r", index: 0 }] });
  assert.deepEqual(replay(bytesArg([-2, -1]))[2], { ret: "UTF-16BE" });
  assert.throws(() => replay(bytesArg([254, 255])), /byte\[\] argument must be bytes, -128 to 127/);
  assert.throws(() => replay(bytesArg([0.5, 0])), /byte\[\] argument must be bytes, -128 to 127/);
});
