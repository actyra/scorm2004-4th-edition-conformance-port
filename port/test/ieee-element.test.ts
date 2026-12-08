/**
 * SCORM_2004_DMElement (the cmi.* data model's element) against the original class: every step of
 * oracle/scenarios/ieee-element.json, replayed on the translation, must equal oracle/golden/ieee-element.json
 * (recorded from cmidatamodel.jar on Java 8 by oracle/call-oracle.js). The scenarios build elements from
 * descriptors made for the purpose (SCORM_2004_DM, which builds them from the cmi.* descriptors, is not
 * translated yet), and read return codes, values, the elements processRequest finds, the descriptors and
 * validators a "type" change installs, and DetailedLogMessageCollection's warnings.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "../src/org/adl/datamodels/ieee/SCORM_2004_DMElement.ts";
import "../src/org/adl/datamodels/nav/SCORM_2004_NAV_DM.ts";
import "../src/org/adl/datamodels/Count.ts";
import "../src/org/adl/datamodels/Children.ts";
import "../src/org/adl/datamodels/DMProcessingInfo.ts";
import "../src/org/adl/datamodels/DMRequest.ts";
import "../src/org/adl/datamodels/RequestToken.ts";
import "../src/org/adl/datamodels/DMElementDescriptor.ts";
import "../src/org/adl/datamodels/DMDelimiterDescriptor.ts";
import "../src/org/adl/datamodels/datatypes/URIValidator.ts";
import "../src/org/adl/datamodels/datatypes/SPMRangeValidator.ts";
import "../src/org/adl/datamodels/datatypes/LangStringValidator.ts";
import "../src/org/adl/logging/DetailedLogMessageCollection.ts";
import "../src/org/adl/util/LogMessage.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/ieee-element.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/ieee-element.json", import.meta.url));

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
