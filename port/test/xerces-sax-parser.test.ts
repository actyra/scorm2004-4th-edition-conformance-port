/**
 * cp-xml.md section 6 entry 13b against the original jar: XMLParser, AbstractXMLDocumentParser, AbstractSAXParser
 * (with AttributesProxy and LocatorProxy) and SAXParser of org.apache.xerces.parsers, parsing whole documents into
 * SAX events and called alone. Every step of oracle/scenarios/xerces-sax-parser.json, replayed on the translation,
 * must equal oracle/golden/xerces-sax-parser.json (recorded from xercesImpl.jar on Java 8 by oracle/call-oracle.js).
 *
 * The modules a scenario names by class are imported so that their classes are registered for the replay.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "../src/java/sax.ts";
import "../src/java/StringReader.ts";
import "../src/org/apache/xerces/parsers/SAXParser.ts";
import "../src/org/apache/xerces/util/XMLResourceIdentifierImpl.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/xerces-sax-parser.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/xerces-sax-parser.json", import.meta.url));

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
