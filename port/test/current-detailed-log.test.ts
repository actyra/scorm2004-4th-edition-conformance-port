/**
 * CurrentDetailedLog against the original class: every step of oracle/scenarios/current-detailed-log.json,
 * replayed on the translation, must equal oracle/golden/current-detailed-log.json (recorded on Java 8 by
 * oracle/call-oracle.js with the LMS test applet's jars). Compared per step: the result, System.out, the
 * java.util.logging records, and the text each currentLog.xml gained.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "../src/org/adl/logging/CurrentDetailedLog.ts";
import "../src/org/adl/logging/DetailedLogMessageCollection.ts";
import "../src/org/adl/logging/XMLLogMessageProcessor.ts";
import "../src/org/adl/util/LogMessage.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/current-detailed-log.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/current-detailed-log.json", import.meta.url));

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
