/**
 * Xerces's XMLChar against the original jar: every step of oracle/scenarios/xerces-xmlchar.json, replayed on
 * the translation, must equal oracle/golden/xerces-xmlchar.json (recorded from xercesImpl.jar on Java 8 by
 * oracle/call-oracle.js). The first scenario compares the static initializer's 65,536-byte table whole; the
 * others call each translated predicate where its branches part, a negative code point included.
 *
 * XMLChar is split (translation-conventions.md section 2): test/xerces-split.test.ts holds its tags to the
 * members step 2 needs (scripts/sax-frontier.ts).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "../src/org/apache/xerces/util/XMLChar.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/xerces-xmlchar.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/xerces-xmlchar.json", import.meta.url));

test("golden matches the scenario file", () => {
  assert.deepEqual(
    golden.scenarios.map((s) => [s.name, s.results.length]),
    scenarios.map((s) => [s.name, s.steps.length]),
  );
});

scenarios.forEach((scenario, k) => {
  test(`${scenario.name}: ${scenario.steps.length} calls equal the original`, () => {
    const got = replay(scenario);
    const problems = diff(scenario, golden.scenarios[k].results, got);
    assert.equal(problems.length, 0, problems.join("\n").slice(0, 4000));
  });
});

test("the table holds every byte, a negative code point throws as the JVM's array read did, and a null name as String.length() does", () => {
  const table = golden.scenarios[0].results[0] as { ret: { bytes: string } };
  assert.equal(table.ret.bytes.length, 2 * 65536);
  const thrown = golden.scenarios.slice(1).flatMap((s) => s.results.filter((r) => (r as { thr?: string }).thr !== undefined).map((r) => (r as { thr: string }).thr));
  assert.deepEqual([...new Set(thrown)].sort(), ["java.lang.ArrayIndexOutOfBoundsException: -1", "java.lang.ArrayIndexOutOfBoundsException: -2147483648", "java.lang.NullPointerException"]);
});

