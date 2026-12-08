/**
 * The SCO run-time test's session record and its report against the original classes: every step of
 * oracle/scenarios/sco-session.json, replayed on the translation, must equal oracle/golden/sco-session.json
 * (recorded from SCOTest.jar on Java 8 by oracle/call-oracle.js). The scenarios
 * (oracle/scenarios/sco-session.ts) drive SCOSession through every method, reading its whole state, private
 * fields included, after each change, and SCOComplianceReporter with sessions in each state its report
 * distinguishes; both log queues are then drained message by message, and the java.util.logging records
 * (entering, and finest with the source the JDK infers) are compared too.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "../src/org/adl/testsuite/rte/sco/SCOSession.ts";
import "../src/org/adl/testsuite/rte/sco/SCOComplianceReporter.ts";
import "../src/org/adl/logging/SummaryLogMessageCollection.ts";
import "../src/org/adl/logging/DetailedLogMessageCollection.ts";
import "../src/org/adl/testsuite/util/AuditorIndicator.ts";
import "../src/org/adl/util/LogMessage.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/sco-session.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/sco-session.json", import.meta.url));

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
