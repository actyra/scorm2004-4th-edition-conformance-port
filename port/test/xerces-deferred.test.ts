/**
 * cp-xml.md section 6 entry 14d against the original jar: Xerces's deferred DOM (DeferredDocumentImpl and the
 * nodes it makes). Every step of oracle/scenarios/xerces-deferred.json, replayed on the translation, must
 * equal oracle/golden/xerces-deferred.json (recorded from xercesImpl.jar on Java 8 by oracle/call-oracle.js).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "../src/org/apache/xerces/dom/DeferredDocumentImpl.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/xerces-deferred.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/xerces-deferred.json", import.meta.url));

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
