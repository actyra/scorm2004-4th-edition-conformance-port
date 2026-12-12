/**
 * The Object methods the JDK calls back on translated Xerces classes (#119, scripts/sax-frontier.ts
 * JDK_CALLBACKS) against the original jar: QName's hashCode, equals and toString, and the toString of
 * AugmentationsImpl and its SmallContainer. Every step of oracle/scenarios/xerces-object-methods.json,
 * replayed on the translation, must equal oracle/golden/xerces-object-methods.json (recorded from
 * xercesImpl.jar on Java 8 by oracle/call-oracle.js).
 *
 * QName, AugmentationsImpl and its SmallContainer are split (translation-conventions.md section 2):
 * test/xerces-split.test.ts holds their tags to the members step 2 needs.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "../src/org/apache/xerces/xni/QName.ts";
import "../src/org/apache/xerces/util/SymbolTable.ts";
import "../src/org/apache/xerces/util/AugmentationsImpl.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/xerces-object-methods.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/xerces-object-methods.json", import.meta.url));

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
