/**
 * APIErrorManager against the original class: every step of oracle/scenarios/errors.json, replayed on the
 * translation, must equal oracle/golden/errors.json (recorded from cmidatamodel.jar on Java 8 by
 * oracle/call-oracle.js). The scenarios read every entry of the four private tables in both API modes.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "../src/org/adl/api/ecmascript/APIErrorManager.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/errors.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/errors.json", import.meta.url));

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
    assert.equal(problems.length, 0, problems.join("\n"));
  });
});
