/**
 * SummaryLogWriter, LmsSummaryLogWriter and their writer thread, against the original classes: every step
 * of oracle/scenarios/summary-log-writer.json, replayed on the translation, must equal
 * oracle/golden/summary-log-writer.json (recorded from the LMS test applet's jars on Java 8 by
 * oracle/call-oracle.js, each step captured after the writer thread had taken everything queued). Compared
 * per step: the result, System.out, the java.util.logging records of each thread ("main",
 * "SummaryLogWriter", "LmsSummaryLogWriter"), the text each log file gained, and the page calls the
 * jsobject double logged.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "../src/org/adl/logging/SummaryLogWriter.ts";
import "../src/org/adl/logging/LmsSummaryLogWriter.ts";
import "../src/org/adl/logging/SummaryLogMessageCollection.ts";
import "../src/org/adl/logging/LogFileGenerator.ts";
import "../src/org/adl/testsuite/util/AppletList.ts";
import "../src/java/applet.ts";
import "../src/org/adl/util/LogMessage.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/summary-log-writer.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/summary-log-writer.json", import.meta.url));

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
