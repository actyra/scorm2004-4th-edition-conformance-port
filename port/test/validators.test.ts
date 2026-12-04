/**
 * The data-model type validators against the original classes: every step of
 * oracle/scenarios/validators.json, replayed on the translations, must equal oracle/golden/validators.json
 * (recorded from the ADL jars on Java 8 by oracle/call-oracle.js).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "../src/org/adl/datamodels/datatypes/DurationValidator.ts";
import "../src/org/adl/datamodels/datatypes/IntRangeValidator.ts";
import "../src/org/adl/datamodels/datatypes/InteractionTrunc.ts";
import "../src/org/adl/datamodels/datatypes/InteractionValidator.ts";
import "../src/org/adl/datamodels/DMDelimiter.ts";
import "../src/org/adl/datamodels/DMDelimiterDescriptor.ts";
import "../src/org/adl/logging/ADLMessageCollection.ts";
import "../src/org/adl/logging/DetailedLogMessageCollection.ts";
import "../src/org/adl/util/LogMessage.ts";
import "../src/org/adl/datamodels/datatypes/LangStringValidator.ts";
import "../src/org/adl/datamodels/datatypes/RealRangeValidator.ts";
import "../src/org/adl/datamodels/datatypes/ResultValidator.ts";
import "../src/org/adl/datamodels/datatypes/SPMRangeValidator.ts";
import "../src/org/adl/datamodels/datatypes/URIValidator.ts";
import "../src/org/adl/datamodels/datatypes/VocabularyValidator.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/validators.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/validators.json", import.meta.url));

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
