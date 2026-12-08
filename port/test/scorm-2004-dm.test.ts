/**
 * The cmi.* data model and the message collection against the original classes: every step of
 * oracle/scenarios/scorm-2004-dm.json, replayed on the translation, must equal
 * oracle/golden/scorm-2004-dm.json (recorded from cmidatamodel.jar and util.jar on Java 8 by
 * oracle/call-oracle.js). The scenarios (oracle/scenarios/scorm-2004-dm.ts) drive SCORM_2004_DM through
 * DMRequests as the run-time code does: reads of the whole tree, sets with valid and refused values,
 * unique and write-once record ids, and terminate() in each state its branches test.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "../src/org/adl/datamodels/ieee/SCORM_2004_DM.ts";
import "../src/org/adl/datamodels/ieee/SCORM_2004_DMElement.ts";
import "../src/org/adl/datamodels/DMProcessingInfo.ts";
import "../src/org/adl/datamodels/DMRequest.ts";
import "../src/org/adl/datamodels/RequestToken.ts";
import "../src/org/adl/util/MessageCollection.ts";
import "../src/org/adl/util/LogMessage.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/scorm-2004-dm.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/scorm-2004-dm.json", import.meta.url));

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
