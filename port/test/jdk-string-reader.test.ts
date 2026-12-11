/**
 * java.io.StringReader (src/java/StringReader.ts) against Java 8: every step of
 * oracle/scenarios/jdk-string-reader.json, replayed on the shim, must equal
 * oracle/golden/jdk-string-reader.json (recorded by oracle/call-oracle.js).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "../src/java/StringReader.ts";
import "../src/org/apache/xerces/util/XMLStringBuffer.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/jdk-string-reader.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/jdk-string-reader.json", import.meta.url));

test("golden matches the scenario file", () => {
  assert.deepEqual(
    golden.scenarios.map((s) => [s.name, s.results.length]),
    scenarios.map((s) => [s.name, s.steps.length]),
  );
});

scenarios.forEach((scenario, k) => {
  test(`${scenario.name}: ${scenario.steps.length} steps equal the original`, () => {
    const got = replay(scenario);
    const problems = diff(scenario, golden.scenarios[k].results, got);
    assert.equal(problems.length, 0, problems.join("\n").slice(0, 4000));
  });
});
