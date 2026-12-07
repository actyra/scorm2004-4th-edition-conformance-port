/**
 * Facts about the carried LMSTestCases.obj that the equivalent plants of scripts/plants-lms-info.mjs rest
 * on, counted by wrapping the reader's methods while it reads the stream once. If the resource changes,
 * these fail and the equivalences have to be looked at again.
 * - Every HashMap's bucket count equals the capacity Java 8's readObject computes from its mapping count
 *   ("fromStream: capacity from the bucket count", "fromStream: default capacity").
 * - Only the test case map (187 mappings, capacity 256) has 12 or more mappings ("fromStream: at least 32").
 * - No null object value is read ("readObject: null is a string").
 * - Back references point only at strings, class descriptors and Activities (187 of them: an LMSTestCase's
 *   mAct is its list's first element), never at a HashMap or an ArrayList ("hashMap: handle not set",
 *   "arrayList: handle not set").
 * - The only boolean field of any class in the stream is LMSTestCase.mDone ("fields: boolean inverted").
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "../src/org/adl/testsuite/rte/lms/testcase/LMSTestCase.ts";
import { JavaClassLoader } from "../src/java/ClassLoader.ts";
import { JavaHashMap } from "../src/java/HashMap.ts";
import { JavaObjectInputStream } from "../src/java/ObjectInputStream.ts";
import { setJavaProfile } from "../src/java/runtime.ts";

const tableSizeFor = (c: number): number => {
  let n = 1;
  while (n < c) n <<= 1;
  return n;
};

test("LMSTestCases.obj: the stream facts the LMSInfo plant equivalents rest on", () => {
  const maps: { mappings: number; buckets: number; java8: number }[] = [];
  const nulls: number[] = [];
  const refKinds = new Map<string, number>();
  const booleans = new Set<string>();

  type FromStream = (lf: number, thr: number, buckets: number, entries: readonly (readonly [unknown, unknown])[]) => JavaHashMap<unknown, unknown>;
  const statics = JavaHashMap as unknown as { fromStream: FromStream };
  const proto = JavaObjectInputStream.prototype as unknown as Record<string, (...a: unknown[]) => unknown>;
  const saved = { fromStream: statics.fromStream, readObject: proto.readObject, reference: proto.reference, classDesc: proto.classDesc };
  statics.fromStream = (lf, thr, buckets, entries) => {
    const fc = Math.fround(Math.fround(entries.length / Math.fround(lf)) + 1);
    maps.push({ mappings: entries.length, buckets, java8: fc < 16 ? 16 : tableSizeFor(Math.trunc(fc)) });
    return saved.fromStream.call(JavaHashMap, lf, thr, buckets, entries) as ReturnType<FromStream>;
  };
  proto.readObject = function (this: unknown) {
    const v = saved.readObject.call(this);
    if (v === null) nulls.push(1);
    return v;
  };
  proto.reference = function (this: unknown) {
    const v = saved.reference.call(this);
    const k = typeof v === "string" ? "string" : (v as object).constructor.name;
    refKinds.set(k, (refKinds.get(k) ?? 0) + 1);
    return v;
  };
  proto.classDesc = function (this: unknown) {
    const d = saved.classDesc.call(this) as { name: string; fields: { code: string; name: string }[] } | null;
    if (d !== null) for (const f of d.fields) if (f.code === "Z") booleans.add(`${d.name}.${f.name}`);
    return d;
  };
  setJavaProfile("8");
  try {
    const ins = JavaClassLoader.APP.getResourceAsStream("org/adl/testsuite/rte/lms/util/LMSTestCases.obj");
    JavaObjectInputStream.new$O(ins).readObject();
  } finally {
    setJavaProfile("6");
    statics.fromStream = saved.fromStream;
    Object.assign(proto, { readObject: saved.readObject, reference: saved.reference, classDesc: saved.classDesc });
  }

  assert.equal(maps.length, 188);
  assert.deepEqual(maps.filter((m) => m.buckets !== m.java8), []);
  assert.deepEqual(maps.at(-1), { mappings: 187, buckets: 256, java8: 256 });
  assert.deepEqual(maps.slice(0, -1).filter((m) => m.mappings >= 12), []);
  assert.equal(nulls.length, 0);
  assert.deepEqual([...refKinds.keys()].sort(), ["Activity", "ClassDesc", "string"]);
  assert.equal(refKinds.get("Activity"), 187);
  assert.deepEqual([...booleans], ["org.adl.testsuite.rte.lms.testcase.LMSTestCase.mDone"]);
});
