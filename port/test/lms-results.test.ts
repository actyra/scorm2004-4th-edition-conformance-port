/**
 * LMSTestCase, Results, FailedResult and ResultCollection against the original classes: every step of
 * oracle/scenarios/lms-results.json, replayed on the translation, must equal oracle/golden/lms-results.json
 * (recorded on Java 8 by oracle/call-oracle.js: the LMS classes with the LMS test applet's jars,
 * ResultCollection with adlvalidator.jar).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "../src/org/adl/testsuite/rte/lms/testcase/LMSTestCase.ts";
import "../src/org/adl/testsuite/rte/lms/testcase/Activity.ts";
import "../src/org/adl/testsuite/rte/lms/util/Results.ts";
import "../src/org/adl/testsuite/rte/lms/util/FailedResult.ts";
import "../src/org/adl/testsuite/rte/lms/util/Result.ts";
import "../src/org/adl/validator/util/ResultCollection.ts";
import "../src/org/adl/validator/util/Result.ts";
import "../src/org/adl/logging/DetailedLogMessageCollection.ts";
import "../src/org/adl/util/LogMessage.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/lms-results.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/lms-results.json", import.meta.url));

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
