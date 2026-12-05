/**
 * MessageFormatter, XMLMessageFormatter and ComplianceLabel against the original classes: every step of
 * oracle/scenarios/formatter.json, replayed on the translation, must equal oracle/golden/formatter.json
 * (recorded from testsuiteutil.jar on Java 8 by oracle/call-oracle.js), including the java.util.logging
 * records formatMessage makes on the org.adl.util.debug.testsuite logger.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "../src/org/adl/logging/MessageFormatter.ts";
import "../src/org/adl/logging/XMLMessageFormatter.ts";
import "../src/org/adl/testsuite/util/ComplianceLabel.ts";
import "../src/org/adl/util/LogMessage.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/formatter.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/formatter.json", import.meta.url));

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
