/**
 * SCORTEDriver, the SCO test page's applet, and its four PrivilegedAction classes, against the original classes:
 * every step of oracle/scenarios/scorte-driver.json, replayed on the translation, must equal
 * oracle/golden/scorte-driver.json (recorded from the SCO test pages' jars on Java 8 by oracle/call-oracle.js,
 * each step captured after the Timer had made one pass of its loop and the writer threads had taken everything
 * queued). Compared per step: the result, System.out, the java.util.logging records of each thread, the text
 * each file in the scenario's folder gained, and the calls and evals each page double logged (the driver's
 * page, which is also the "APIImplementation" applet's window, and the "logInterface" applet's).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "../src/org/adl/testsuite/rte/sco/SCORTEDriver.ts";
import "../src/org/adl/logging/LogFileGenerator.ts";
import "../src/org/adl/logging/SummaryLogMessageCollection.ts";
import "../src/org/adl/logging/DetailedLogMessageCollection.ts";
import "../src/org/adl/testsuite/util/AppletList.ts";
import "../src/org/adl/testsuite/util/TestSubjectData.ts";
import "../src/java/applet.ts";
import "../src/org/adl/util/LogMessage.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/scorte-driver.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/scorte-driver.json", import.meta.url));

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
