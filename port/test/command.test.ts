/**
 * Command against the original class: every step of oracle/scenarios/command.json, replayed on the
 * translation, must equal oracle/golden/command.json (recorded from LMSTest.jar on Java 8 by
 * oracle/call-oracle.js). The page is the jsobject test double on both sides (test/lib/doubles.ts), and the
 * calls steps compare what Command asked of it.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "../src/org/adl/testsuite/rte/lms/util/Command.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/command.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/command.json", import.meta.url));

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
