/**
 * The Xerces utilities of step 2 part (d) against the original jar: XMLSymbols, NamespaceContext,
 * NamespaceSupport with its Context, AugmentationsImpl with its containers, XMLAttributesImpl with its
 * Attribute, ValidationState, ValidationManager's addValidationState and setEntityState, and
 * ParserConfigurationSettings. Every step of oracle/scenarios/xerces-utilities.json, replayed on the
 * translation, must equal oracle/golden/xerces-utilities.json (recorded from xercesImpl.jar on Java 8 by
 * oracle/call-oracle.js).
 *
 * XMLAttributesImpl, AugmentationsImpl, its SmallContainer and ValidationState are split
 * (translation-conventions.md section 2): test/xerces-split.test.ts holds their tags to the members step 2
 * needs (scripts/sax-frontier.ts). The rest are whole.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "../src/org/apache/xerces/util/SymbolTable.ts";
import "../src/org/apache/xerces/util/XMLSymbols.ts";
import "../src/org/apache/xerces/xni/NamespaceContext.ts";
import "../src/org/apache/xerces/xni/QName.ts";
import "../src/org/apache/xerces/util/NamespaceSupport.ts";
import "../src/org/apache/xerces/util/AugmentationsImpl.ts";
import "../src/org/apache/xerces/util/XMLAttributesImpl.ts";
import "../src/org/apache/xerces/impl/validation/ValidationState.ts";
import "../src/org/apache/xerces/impl/validation/ValidationManager.ts";
import "../src/org/apache/xerces/util/ParserConfigurationSettings.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/xerces-utilities.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/xerces-utilities.json", import.meta.url));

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
