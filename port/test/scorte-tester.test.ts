/**
 * SCORTETester, the SCO test's API adapter, and its Timer thread, against the original class: every step of
 * oracle/scenarios/scorte-tester.json, replayed on the translation, must equal oracle/golden/scorte-tester.json
 * (recorded from the SCO test pages' jars on Java 8 by oracle/call-oracle.js, each step captured after the
 * Timer had made one pass of its loop and the writer threads had taken everything queued). Compared per step:
 * the result, System.out, the java.util.logging records of each thread ("main", "Timer", the two writers),
 * the text each log file gained, and the calls each page double logged (the root page, the "logInterface"
 * applet's window and the "APIImplementation" applet's window).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "../src/org/adl/testsuite/rte/sco/SCORTETester.ts";
import "../src/org/adl/logging/LogFileGenerator.ts";
import "../src/org/adl/logging/SummaryLogMessageCollection.ts";
import "../src/org/adl/logging/DetailedLogMessageCollection.ts";
import "../src/org/adl/testsuite/util/AppletList.ts";
import "../src/java/applet.ts";
import "../src/org/adl/util/LogMessage.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/scorte-tester.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/scorte-tester.json", import.meta.url));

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
