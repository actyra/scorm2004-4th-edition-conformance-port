/**
 * cp-xml.md section 6 entry 12a (#127) against the original jar: ErrorHandlerWrapper (with ErrorHandlerWrapper$1)
 * and EntityResolverWrapper of org.apache.xerces.util, between the saxErrorHandler and saxEntityResolver doubles
 * and the XNI side, and the org.xml.sax types they use as src/java/sax.ts shims them. Every step of
 * oracle/scenarios/xerces-sax-wrappers.json, replayed on the translation, must equal
 * oracle/golden/xerces-sax-wrappers.json (recorded from xercesImpl.jar and the JDK on Java 8 by oracle/call-oracle.js).
 *
 * The modules a scenario names by class are imported so that their classes are registered for the replay.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "../src/java/sax.ts";
import "../src/java/StringReader.ts";
import "../src/org/apache/xerces/util/EntityResolverWrapper.ts";
import "../src/org/apache/xerces/util/ErrorHandlerWrapper.ts";
import "../src/org/apache/xerces/util/XMLResourceIdentifierImpl.ts";
import "../src/org/apache/xerces/xni/XNIException.ts";
import "../src/org/apache/xerces/xni/parser/XMLInputSource.ts";
import "../src/org/apache/xerces/xni/parser/XMLParseException.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/xerces-sax-wrappers.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/xerces-sax-wrappers.json", import.meta.url));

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
