/**
 * The data-model request layer against the original classes: every step of oracle/scenarios/datamodel.json,
 * replayed on the translations, must equal oracle/golden/datamodel.json (recorded from the ADL jars on
 * Java 8 by oracle/call-oracle.js).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "../src/org/adl/datamodels/RequestDelimiter.ts";
import "../src/org/adl/datamodels/RequestToken.ts";
import "../src/org/adl/datamodels/DMRequest.ts";
import "../src/org/adl/datamodels/DMElementDescriptor.ts";
import "../src/org/adl/datamodels/DMTimeUtility.ts";
import "../src/org/adl/datamodels/datatypes/SPMRangeValidator.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/datamodel.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/datamodel.json", import.meta.url));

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
