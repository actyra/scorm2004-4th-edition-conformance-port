/**
 * cp-xml.md section 6 entry 13a against the original jar: BasicParserConfiguration, DTDConfiguration and
 * StandardParserConfiguration of org.apache.xerces.parsers, parsing whole documents through the parts their
 * constructors make. Every step of oracle/scenarios/xerces-parser-configurations.json, replayed on the
 * translation, must equal oracle/golden/xerces-parser-configurations.json (recorded from xercesImpl.jar on Java 8
 * by oracle/call-oracle.js).
 *
 * Then the held arm of StandardParserConfiguration.configurePipeline (ledger/held-arms.json), which the original
 * runs and the port refuses, so no golden can hold it: the refusal, from the parse's two entry points and from
 * the method.
 *
 * The modules a scenario names by class are imported so that their classes are registered for the replay.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import "../src/java/Locale.ts";
import { JavaStringReader } from "../src/java/StringReader.ts";
import { JavaException } from "../src/java/runtime.ts";
import "../src/org/apache/xerces/impl/XMLErrorReporter.ts";
import "../src/org/apache/xerces/impl/validation/ValidationManager.ts";
import "../src/org/apache/xerces/parsers/DTDConfiguration.ts";
import { StandardParserConfiguration } from "../src/org/apache/xerces/parsers/StandardParserConfiguration.ts";
import "../src/org/apache/xerces/util/SymbolTable.ts";
import { XMLInputSource } from "../src/org/apache/xerces/xni/parser/XMLInputSource.ts";
import type { XMLDocumentHandler } from "../src/org/apache/xerces/xni/XMLDocumentHandler.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/xerces-parser-configurations.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/xerces-parser-configurations.json", import.meta.url));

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

const SCHEMA = "http://apache.org/xml/features/validation/schema";
const held = (JSON.parse(readFileSync(new URL("../ledger/held-arms.json", import.meta.url), "utf8")) as { holds: { method: string; text: string }[] }).holds.find((h) =>
  h.method.startsWith("java:org.apache.xerces.parsers.StandardParserConfiguration#configurePipeline"),
)!;
const source = (): XMLInputSource => XMLInputSource.new$SSSReaderS(null, "http://h/a/a.xml", "http://h/a/", JavaStringReader.new$S("<a/>"), null);
/** The protected members the tests read and call. */
interface Open {
  fParseInProgress$$DTDConfiguration: boolean;
  fInputSource$$DTDConfiguration: XMLInputSource | null;
  fEntityManager$$DTDConfiguration: { closeReaders(): void };
  configurePipeline(): void;
}
const open = (c: StandardParserConfiguration): Open => c as unknown as Open;
/** The hold itself: a plain Error with the ledger's text, so no translated catch can take it for a Java exception. */
const refusal = (e: unknown): boolean => {
  assert.ok(e instanceof Error);
  assert.ok(!(e instanceof JavaException));
  assert.equal(e.message, held.text);
  return true;
};

test("the held schema arm: refused out of parse(XMLInputSource) unchanged, the finally run", () => {
  const c = StandardParserConfiguration.new$();
  c.setFeature(SCHEMA, true);
  let closed = 0;
  const em = open(c).fEntityManager$$DTDConfiguration;
  const close = em.closeReaders.bind(em);
  em.closeReaders = () => { closed++; close(); };
  assert.throws(() => c.parse$O(source()), refusal);
  assert.equal(open(c).fParseInProgress$$DTDConfiguration, false);
  assert.equal(closed, 1);
  // The same configuration parses once the feature is off.
  c.setFeature(SCHEMA, false);
  c.parse$O(source());
  assert.equal(closed, 2);
});

test("the held schema arm: refused out of parse(boolean) and the method, and not with the feature off", () => {
  const c = StandardParserConfiguration.new$();
  open(c).configurePipeline();
  c.setFeature(SCHEMA, true);
  assert.throws(() => open(c).configurePipeline(), refusal);
  const s = source();
  c.setInputSource(s);
  assert.throws(() => c.parse$Z(false), refusal);
  assert.equal(open(c).fInputSource$$DTDConfiguration, s);
});

test("parse called by a handler while the document is parsed: FWK005, and the flag cleared by the outer parse", () => {
  // No double of the harness calls back into the configuration, so this reads the original's text: the scenario
  // "FWK005" records the refusal on Java 8 with the flag set by hand.
  const c = StandardParserConfiguration.new$();
  let inner: unknown = null;
  const seen: boolean[] = [];
  const handler = {
    startDocument: () => {
      seen.push(open(c).fParseInProgress$$DTDConfiguration);
      try {
        c.parse$O(source());
      } catch (e) {
        inner = e;
      }
      seen.push(open(c).fParseInProgress$$DTDConfiguration);
    },
    emptyElement: () => {},
    endDocument: () => {},
  };
  c.setDocumentHandler(handler as unknown as XMLDocumentHandler);
  c.parse$O(source());
  assert.equal(String(inner), "org.apache.xerces.xni.XNIException: FWK005 parse may not be called while parsing.");
  assert.deepEqual(seen, [true, true]);
  assert.equal(open(c).fParseInProgress$$DTDConfiguration, false);
});
