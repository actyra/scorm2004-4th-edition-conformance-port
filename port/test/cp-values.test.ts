/**
 * ValidatorMessageWriter, MetadataData, ValidatorResult and org.adl.validator.util.Result against the
 * original classes: every step of oracle/scenarios/cp-values.json, replayed on the translation, must equal
 * oracle/golden/cp-values.json (recorded from ContentPackageTest.jar, adlvalidator.jar and util.jar on
 * Java 8 by oracle/call-oracle.js).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "../src/org/adl/testsuite/contentpackage/util/logging/ValidatorMessageWriter.ts";
import "../src/org/adl/testsuite/contentpackage/util/validator/MetadataData.ts";
import "../src/org/adl/testsuite/contentpackage/util/validator/ValidatorResult.ts";
import "../src/org/adl/validator/util/Result.ts";
import "../src/org/adl/logging/SummaryLogMessageCollection.ts";
import "../src/org/adl/logging/DetailedLogMessageCollection.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/cp-values.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/cp-values.json", import.meta.url));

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
