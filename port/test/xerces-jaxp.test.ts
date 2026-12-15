/**
 * cp-xml.md section 6 entry 13c against the original jar: SAXParserFactoryImpl, SAXParserImpl and
 * DefaultValidationErrorHandler of org.apache.xerces.jaxp, under the JDK's SAXParserFactory, SAXParser and
 * DefaultHandler (src/java/jaxp.ts, sax.ts). Every step of oracle/scenarios/xerces-jaxp.json, replayed on the
 * translation, must equal oracle/golden/xerces-jaxp.json (recorded from xercesImpl.jar on Java 8 by
 * oracle/call-oracle.js).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "../src/java/sax.ts";
import "../src/java/StringReader.ts";
import "../src/org/apache/xerces/jaxp/SAXParserFactoryImpl.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/xerces-jaxp.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/xerces-jaxp.json", import.meta.url));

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
