/**
 * cp-xml.md section 6 entry 10 (#125) against the original jar: XMLDTDScannerImpl of org.apache.xerces.impl,
 * scanning internal and external subsets through a real XMLEntityManager and, for whole documents, the real
 * XMLDocumentScannerImpl, with a real error reporter, symbol table and validation manager, the xniSink double as
 * its handlers and the xmlEntityResolver double answering each external entity by its system id. Every step of
 * oracle/scenarios/xerces-dtd-scanner.json, replayed on the translation, must equal
 * oracle/golden/xerces-dtd-scanner.json (recorded from xercesImpl.jar on Java 8 by oracle/call-oracle.js).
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
import "../src/org/apache/xerces/impl/XMLDTDScannerImpl.ts";
import "../src/org/apache/xerces/impl/msg/XMLMessageFormatter.ts";
import "../src/org/apache/xerces/impl/validation/ValidationManager.ts";
import "../src/org/apache/xerces/util/SymbolTable.ts";
import "../src/org/apache/xerces/xni/parser/XMLInputSource.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/xerces-dtd-scanner.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/xerces-dtd-scanner.json", import.meta.url));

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
