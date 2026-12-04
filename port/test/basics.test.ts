/**
 * The small classes of phase1/basics against the original classes: every step of
 * oracle/scenarios/basics.json, replayed on the translation, must equal oracle/golden/basics.json
 * (recorded from the ADL jars on Java 8 by oracle/call-oracle.js). Covers the six constants classes,
 * AuditorIndicator, LogFlagHandler, SummaryLogMessageCollection, DataMapData and ValidatorMessage.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "../src/org/adl/api/ecmascript/APIErrorCodes.ts";
import "../src/org/adl/datamodels/DMErrorCodes.ts";
import "../src/org/adl/sequencer/SeqNavRequests.ts";
import "../src/org/adl/util/MessageType.ts";
import "../src/org/adl/validator/util/ValidatorCheckerNames.ts";
import "../src/org/adl/validator/util/ValidatorKeyNames.ts";
import "../src/org/adl/testsuite/util/AuditorIndicator.ts";
import "../src/org/adl/logging/LogFlagHandler.ts";
import "../src/org/adl/logging/SummaryLogMessageCollection.ts";
import "../src/org/adl/util/LogMessage.ts";
import "../src/org/adl/testsuite/contentpackage/util/validator/DataMapData.ts";
import "../src/org/adl/validator/util/ValidatorMessage.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/basics.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/basics.json", import.meta.url));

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
