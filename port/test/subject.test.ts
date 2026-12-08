/**
 * TestSubjectData, VersionHandler, UIMessageProcessor and ValidatorWriter against the original classes:
 * every step of oracle/scenarios/subject.json, replayed on the translation, must equal
 * oracle/golden/subject.json (recorded from testsuiteutil.jar and ContentPackageTest.jar on Java 8 by
 * oracle/call-oracle.js). The scenarios read back everything these classes put on the detailed and summary
 * log queues, the array getPreliminaryInfo returns (element by element), and what UIMessageProcessor
 * prints for a request number it does not know.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "../src/org/adl/testsuite/util/TestSubjectData.ts";
import "../src/org/adl/testsuite/util/VersionHandler.ts";
import "../src/org/adl/testsuite/util/AuditorIndicator.ts";
import "../src/org/adl/logging/UIMessageProcessor.ts";
import "../src/org/adl/testsuite/contentpackage/util/logging/ValidatorWriter.ts";
import "../src/org/adl/logging/DetailedLogMessageCollection.ts";
import "../src/org/adl/logging/SummaryLogMessageCollection.ts";
import "../src/org/adl/util/LogMessage.ts";
import "../src/org/adl/datamodels/datatypes/VocabularyValidator.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/subject.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/subject.json", import.meta.url));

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
