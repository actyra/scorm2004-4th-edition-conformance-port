/**
 * The Joda cycle's core batch (phase1/joda-core) against the original jar: every step of
 * oracle/scenarios/joda-direct.json, replayed on the translation, must equal oracle/golden/joda-direct.json
 * (recorded from joda-time-1.1.jar on Java 8 by oracle/call-oracle.js). The scenarios
 * (oracle/scenarios/joda-direct.ts) drive the reached members neither ADL's use nor the generated chronology
 * scenarios call: the printers ISO never prints with, DateTimeParserBucket's getters, builder shapes, and a
 * few zone and utility members.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "../src/org/joda/time/cycle.ts"; // the Joda class cycle, in its order (src/org/joda/time/cycle.ts)
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/joda-direct.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/joda-direct.json", import.meta.url));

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
