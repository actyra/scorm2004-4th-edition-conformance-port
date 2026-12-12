/**
 * cp-xml.md section 6 entries 8 and 9 (#123) against the original jar: XMLScanner, XMLDocumentFragmentScannerImpl
 * and XMLDocumentScannerImpl of org.apache.xerces.impl, scanning whole documents read from a StringReader through
 * a real XMLEntityManager, with a real error reporter, symbol table and validation manager and the xmlDTDScanner
 * double for the DTD. Every step of oracle/scenarios/xerces-scanners.json, replayed on the translation, must equal
 * oracle/golden/xerces-scanners.json (recorded from xercesImpl.jar on Java 8 by oracle/call-oracle.js).
 *
 * The modules a scenario names by class are imported so that their classes are registered for the replay.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "../src/java/Locale.ts";
import "../src/java/StringReader.ts";
import "../src/org/apache/xerces/impl/XMLEntityManager.ts";
import "../src/org/apache/xerces/impl/XMLErrorReporter.ts";
import "../src/org/apache/xerces/impl/XMLDocumentScannerImpl.ts";
import "../src/org/apache/xerces/impl/msg/XMLMessageFormatter.ts";
import "../src/org/apache/xerces/impl/validation/ValidationManager.ts";
import "../src/org/apache/xerces/util/SymbolTable.ts";
import "../src/org/apache/xerces/xni/parser/XMLInputSource.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/xerces-scanners.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/xerces-scanners.json", import.meta.url));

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
