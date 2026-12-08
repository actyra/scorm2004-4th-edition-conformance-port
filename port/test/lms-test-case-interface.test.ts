/**
 * LMSTestCaseInterface against the original class: every step of oracle/scenarios/lms-test-case-interface.json,
 * replayed on the translation, must equal oracle/golden/lms-test-case-interface.json (recorded from
 * LMSTest.jar on Java 8 by oracle/call-oracle.js, its confirm dialogs answered by confirmAnswer steps).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "../src/org/adl/testsuite/rte/lms/testcase/LMSTestCaseInterface.ts";
import "../src/org/adl/testsuite/rte/lms/testcase/Activity.ts";
import "../src/org/adl/testsuite/rte/lms/util/Results.ts";
import { JavaJOptionPane, setHostConfirmDialog } from "../src/java/swing.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/lms-test-case-interface.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/lms-test-case-interface.json", import.meta.url));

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

/** The YES scenario with its steps replaced from its confirmAnswer step on. */
function askWith(name: string, steps: unknown[]): Scenario {
  const base = scenarios.find((s) => s.name === "askAboutSequencingStuff: YES");
  assert.ok(base !== undefined);
  const at = base.steps.findIndex((s) => (s as { confirmAnswer?: unknown }).confirmAnswer !== undefined);
  assert.ok(at > 0);
  return { ...base, name, steps: [...base.steps.slice(0, at), ...steps] } as Scenario;
}
const askStep = { call: "t", method: "askAboutSequencingStuff", desc: "()V", args: [] };

test("the replay refuses a confirm dialog with no answer queued, as the oracle does", () => {
  assert.throws(() => replay(askWith("no answer", [askStep])), /a confirm dialog with no answer queued/);
});

test("the replay refuses a confirm answer no dialog took, as the oracle does", () => {
  assert.throws(() => replay(askWith("left over", [{ confirmAnswer: 1 }])), /1 save or confirm answer\(s\) queued that no dialog took/);
});

test("the replay refuses a confirm answer the oracle refuses", () => {
  for (const a of [2, "0", null]) assert.throws(() => replay(askWith("bad answer", [{ confirmAnswer: a }, askStep])), /confirmAnswer step: 0, 1 or -1/);
});

test("showConfirmDialog is refused without a host confirm dialog, and passes the host's answer through", () => {
  setHostConfirmDialog(null);
  assert.throws(() => JavaJOptionPane.showConfirmDialog(null, "q", "", 0), /has not installed a confirm dialog/);
  const seen: unknown[][] = [];
  setHostConfirmDialog((...a) => {
    seen.push(a);
    return 2;
  });
  assert.equal(JavaJOptionPane.showConfirmDialog(null, null, null, 1), 2);
  assert.deepEqual(seen, [[null, "null", null, 1]]);
  setHostConfirmDialog(null);
});
