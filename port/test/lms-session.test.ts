/**
 * LMSSession and its memento against the original classes: every step of oracle/scenarios/lms-session.json,
 * replayed on the translation, must equal oracle/golden/lms-session.json (recorded from LMSTest.jar
 * on Java 8 by oracle/call-oracle.js).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "../src/org/adl/testsuite/rte/lms/util/LMSSession.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/lms-session.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/lms-session.json", import.meta.url));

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
    assert.equal(problems.length, 0, problems.slice(0, 40).join("\n") + (problems.length > 40 ? `\n... ${problems.length - 40} more` : ""));
  });
});
