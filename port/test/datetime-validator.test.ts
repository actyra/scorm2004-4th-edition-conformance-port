/**
 * DateTimeValidator against the original classes: every step of oracle/scenarios/datetime-validator.json,
 * replayed on the translation, must equal oracle/golden/datetime-validator.json (recorded from the ADL and
 * Joda jars on Java 8 by oracle/call-oracle.js). validate over every step of its scan, with and without
 * sub-seconds; compare under five default zones, DST gaps and overlaps included
 * (oracle/scenarios/datetime-validator.ts).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "../src/org/joda/time/cycle.ts"; // the Joda class cycle, in its order (src/org/joda/time/cycle.ts)
import "../src/org/adl/datamodels/datatypes/DateTimeValidator.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/datetime-validator.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/datetime-validator.json", import.meta.url));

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
