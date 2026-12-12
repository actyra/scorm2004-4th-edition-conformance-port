/**
 * cp-xml.md section 6 entry 7 (#122) against the original jar: XMLDTDProcessor and XMLDTDValidator of
 * org.apache.xerces.impl.dtd, in the parser's pipeline with a real error reporter, symbol table, validation
 * manager and datatype validator factory. Every step of oracle/scenarios/xerces-dtd-processor.json, replayed on
 * the translation, must equal oracle/golden/xerces-dtd-processor.json (recorded from xercesImpl.jar on Java 8 by
 * oracle/call-oracle.js).
 *
 * The modules a scenario names by class are imported so that their classes are registered for the replay.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "../src/org/apache/xerces/xni/QName.ts";
import "../src/org/apache/xerces/xni/XMLString.ts";
import "../src/org/apache/xerces/util/XMLResourceIdentifierImpl.ts";
import "../src/org/apache/xerces/util/XMLAttributesImpl.ts";
import "../src/org/apache/xerces/util/SymbolTable.ts";
import "../src/org/apache/xerces/impl/XMLErrorReporter.ts";
import "../src/org/apache/xerces/impl/msg/XMLMessageFormatter.ts";
import "../src/org/apache/xerces/impl/validation/ValidationManager.ts";
import "../src/org/apache/xerces/impl/dv/dtd/DTDDVFactoryImpl.ts";
import "../src/org/apache/xerces/impl/dtd/DTDGrammar.ts";
import "../src/org/apache/xerces/impl/dtd/XMLDTDDescription.ts";
import "../src/org/apache/xerces/impl/dtd/XMLAttributeDecl.ts";
import "../src/org/apache/xerces/impl/dtd/XMLEntityDecl.ts";
import "../src/org/apache/xerces/impl/dtd/XMLDTDProcessor.ts";
import "../src/org/apache/xerces/impl/dtd/XMLDTDValidator.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/xerces-dtd-processor.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/xerces-dtd-processor.json", import.meta.url));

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
