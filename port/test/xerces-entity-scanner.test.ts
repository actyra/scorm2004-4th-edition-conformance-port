/**
 * XMLEntityManager$EntityScanner, every member, against the original jar: every step of
 * oracle/scenarios/xerces-entity-scanner.json, replayed on the translation, must equal
 * oracle/golden/xerces-entity-scanner.json (recorded from xercesImpl.jar on Java 8 by oracle/call-oracle.js, with
 * System.err recorded where the doubles print there).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "../src/java/Locale.ts";
import "../src/java/StringReader.ts";
import "../src/org/apache/xerces/impl/XMLEntityManager.ts";
import "../src/org/apache/xerces/impl/XMLErrorReporter.ts";
import "../src/org/apache/xerces/impl/io/UTF8Reader.ts";
import "../src/org/apache/xerces/util/SymbolTable.ts";
import "../src/org/apache/xerces/xni/QName.ts";
import "../src/org/apache/xerces/xni/XMLString.ts";
import "../src/org/apache/xerces/xni/parser/XMLInputSource.ts";
import "../src/org/apache/xerces/xni/parser/XMLParseException.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/xerces-entity-scanner.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/xerces-entity-scanner.json", import.meta.url));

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
