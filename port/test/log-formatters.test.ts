/**
 * The log formatters that read the test home, against the original classes: every step of
 * oracle/scenarios/log-formatters.json, replayed on the translation, must equal
 * oracle/golden/log-formatters.json (recorded from testsuiteutil.jar on Java 8 by oracle/call-oracle.js, one
 * JVM per scenario environment, the home read through the real cmd.exe). HTMLMessageFormatter is driven
 * through every message type with texts that take each arm of its escape and link handling, and LMS log
 * names; XMLLogMessageProcessor through its constructor's names, every type and the link headings. The
 * java.util.logging records (entering, exiting, finest with the inferred source) are compared too.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "../src/org/adl/logging/HTMLMessageFormatter.ts";
import "../src/org/adl/logging/XMLLogMessageProcessor.ts";
import "../src/org/adl/testsuite/util/AuditorIndicator.ts";
import "../src/org/adl/util/LogMessage.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/log-formatters.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/log-formatters.json", import.meta.url));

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
