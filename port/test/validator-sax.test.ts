/**
 * How the Content Package validator opens and parses a manifest with SAX, against the original classes: every step of oracle/scenarios/validator-sax.json, replayed on the
 * translation, must equal oracle/golden/validator-sax.json (recorded on Java 8 by oracle/call-oracle.js with
 * the default jar list).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { setDefaultCharset } from "../src/java/defaultCharset.ts";
import "../src/org/adl/validator/packagechecker/checks/WellformednessChecker.ts";
import "../src/org/adl/validator/packagechecker/parsers/UniqueIDSaxParser.ts";
import "../src/org/apache/xerces/util/XMLStringBuffer.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/validator-sax.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/validator-sax.json", import.meta.url));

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
