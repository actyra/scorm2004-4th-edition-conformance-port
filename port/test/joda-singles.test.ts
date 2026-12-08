/**
 * The first translated Joda-Time classes against the original jar: every step of
 * oracle/scenarios/joda-singles.json, replayed on the translations, must equal
 * oracle/golden/joda-singles.json (recorded from joda-time-1.1.jar on Java 8 by oracle/call-oracle.js).
 * DurationField has no scenario of its own: it is abstract, and its constructor runs under every
 * UnsupportedDurationField made here.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "../src/org/joda/time/DurationFieldType.ts";
import "../src/org/joda/time/DurationField.ts";
import "../src/org/joda/time/field/UnsupportedDurationField.ts";
import "../src/org/joda/time/format/FormatUtils.ts";
import "../src/org/joda/time/tz/DefaultNameProvider.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/joda-singles.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/joda-singles.json", import.meta.url));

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
