/**
 * org.adl.util.Messages and org.adl.logging.LoggingMessages against the original classes: every step of
 * oracle/scenarios/messages.json, replayed on the translations, must equal oracle/golden/messages.json
 * (recorded from the ADL jars on Java 8 by oracle/call-oracle.js).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { Messages } from "../src/org/adl/util/Messages.ts";
import { LoggingMessages } from "../src/org/adl/logging/LoggingMessages.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, JavaClass, Scenario } from "./lib/call-replay.ts";

const CLASSES: Record<string, JavaClass> = {
  "org.adl.util.Messages": Messages as unknown as JavaClass,
  "org.adl.logging.LoggingMessages": LoggingMessages as unknown as JavaClass,
};

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/messages.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/messages.json", import.meta.url));

test("golden matches the scenario file", () => {
  assert.deepEqual(
    golden.scenarios.map((s) => [s.name, s.results.length]),
    scenarios.map((s) => [s.name, s.steps.length]),
  );
});

scenarios.forEach((scenario, k) => {
  test(`${scenario.name}: ${scenario.steps.length} calls equal the original`, () => {
    const got = replay(CLASSES, scenario);
    const problems = diff(scenario, golden.scenarios[k].results, got);
    assert.equal(problems.length, 0, problems.join("\n"));
  });
});
