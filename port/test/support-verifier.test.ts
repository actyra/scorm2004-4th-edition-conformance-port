/**
 * SupportVerifier and MessageBox against the original classes: every step of
 * oracle/scenarios/support-verifier.json, replayed on the translation, must equal
 * oracle/golden/support-verifier.json (recorded from util.jar on Java 8 by oracle/call-oracle.js, with the
 * message dialogs and System.exit logged by the oracle's stub in their place, and os.name, java.version and
 * sun.os.patch.level pinned per scenario). The replay's dialog and exit doubles (test/lib/call-replay.ts) log
 * the same entries. Then the host boundary itself: what the port does with no dialog or exit installed, and
 * with an exit that returns.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "../src/org/adl/util/support/SupportVerifier.ts";
import "../src/org/adl/util/MessageBox.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";
import { JavaJFrame, JavaJOptionPane, setHostMessageDialog } from "../src/java/swing.ts";
import { System, setHostExit } from "../src/java/system.ts";
import { asJava } from "../src/java/runtime.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/support-verifier.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/support-verifier.json", import.meta.url));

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

test("a message dialog with no host dialog installed is refused", () => {
  setHostMessageDialog(null);
  assert.throws(() => JavaJOptionPane.showMessageDialog(JavaJFrame.new$(), "m", "t", 1), /has not installed a message dialog/);
});

test("System.exit is refused with no host exit, and when the host's exit returns", () => {
  setHostExit(null);
  assert.throws(() => System.exit(0), /has not installed an exit/);
  setHostExit((() => undefined) as unknown as (status: number) => never);
  assert.throws(() => System.exit(3), /the host's exit returned/);
  setHostExit(null);
});

test("System.getProperty checks its key as Java's checkKey does", () => {
  assert.equal(asJava(captured(() => System.getProperty(null)))?.toString(), "java.lang.NullPointerException: key can't be null");
  assert.equal(asJava(captured(() => System.getProperty("")))?.toString(), "java.lang.IllegalArgumentException: key can't be empty");
});

function captured(f: () => unknown): unknown {
  try {
    f();
  } catch (e) {
    return e;
  }
  assert.fail("no exception");
}
