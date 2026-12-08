/**
 * The navigation data model and the data-model core against the original classes: every step of
 * oracle/scenarios/navdm.json, replayed on the translation, must equal oracle/golden/navdm.json (recorded
 * from cmidatamodel.jar on Java 8 by oracle/call-oracle.js). The scenarios (oracle/scenarios/navdm.ts) drive
 * SCORM_2004_NAV_DM through DMRequests as the run-time code does, call its elements directly, and build
 * elements from descriptors made for the purpose; they also cover Count, Children, ieee.Version, ADLTOC,
 * ADLValidRequests, DebugIndicator and DMProcessingInfo. Children's shuffled values compare as sorted
 * parts (canon "commaParts"); everything else compares exactly.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "../src/org/adl/datamodels/nav/SCORM_2004_NAV_DM.ts";
import "../src/org/adl/datamodels/nav/SCORM_2004_NAV_DMElement.ts";
import "../src/org/adl/datamodels/Count.ts";
import "../src/org/adl/datamodels/Children.ts";
import "../src/org/adl/datamodels/ieee/Version.ts";
import "../src/org/adl/datamodels/DMProcessingInfo.ts";
import "../src/org/adl/datamodels/DMRequest.ts";
import "../src/org/adl/datamodels/RequestToken.ts";
import "../src/org/adl/datamodels/DMElementDescriptor.ts";
import "../src/org/adl/datamodels/datatypes/URIValidator.ts";
import "../src/org/adl/sequencer/ADLValidRequests.ts";
import "../src/org/adl/sequencer/ADLTOC.ts";
import "../src/org/adl/util/debug/DebugIndicator.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/navdm.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/navdm.json", import.meta.url));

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
