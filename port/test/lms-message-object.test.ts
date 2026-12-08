/**
 * LMSMessageObject against the original class: every step of oracle/scenarios/lms-message-object.json,
 * replayed on the translation, must equal oracle/golden/lms-message-object.json (recorded from LMSTest.jar
 * on Java 8 by oracle/call-oracle.js). The scenarios pin the host clock, as the oracle pins its JVM's.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "../src/org/adl/testsuite/rte/lms/comm/LMSMessageObject.ts";
import "../src/org/adl/testsuite/rte/lms/util/Command.ts";
import "../src/org/adl/testsuite/rte/lms/util/Results.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/lms-message-object.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/lms-message-object.json", import.meta.url));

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
