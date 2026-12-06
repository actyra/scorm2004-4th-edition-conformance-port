/**
 * The run-time API's way into the data models against the original classes: every step of
 * oracle/scenarios/dm-interface.json, replayed on the translation, must equal oracle/golden/dm-interface.json
 * (recorded from cmidatamodel.jar on Java 8 by oracle/call-oracle.js). The scenarios
 * (oracle/scenarios/dm-interface.ts) drive DMFactory, SCODataManager and DMInterface: every model type,
 * managers with no, one and both models, and a sweep of element names and values through each of
 * DMInterface's entry points, including the exceptions its handlers do not catch. Every get also reads the
 * element's set-by-SCO mark, so the setValue flag the two classes pass along is compared too.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "../src/org/adl/datamodels/DMFactory.ts";
import "../src/org/adl/datamodels/SCODataManager.ts";
import "../src/org/adl/datamodels/DMInterface.ts";
import "../src/org/adl/datamodels/DMProcessingInfo.ts";
import "../src/org/adl/datamodels/DMRequest.ts";
import "../src/org/adl/datamodels/RequestToken.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/dm-interface.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/dm-interface.json", import.meta.url));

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
