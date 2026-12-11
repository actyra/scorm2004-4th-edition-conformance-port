/**
 * Xerces's DefaultErrorHandler against the original jar: every step of
 * oracle/scenarios/xerces-default-error-handler.json, replayed on the translation, must equal
 * oracle/golden/xerces-default-error-handler.json (recorded from xercesImpl.jar on Java 8 by
 * oracle/call-oracle.js, with System.err recorded per step: the scenarios' "err" flag).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import "../src/org/apache/xerces/util/DefaultErrorHandler.ts";
import "../src/org/apache/xerces/xni/parser/XMLParseException.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/xerces-default-error-handler.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/xerces-default-error-handler.json", import.meta.url));

test("golden matches the scenario file", () => {
  assert.deepEqual(
    golden.scenarios.map((s) => [s.name, s.results.length]),
    scenarios.map((s) => [s.name, s.steps.length]),
  );
  assert.ok(scenarios.every((s) => s.err === true));
});

scenarios.forEach((scenario, k) => {
  test(`${scenario.name}: ${scenario.steps.length} steps equal the original`, () => {
    const got = replay(scenario);
    const problems = diff(scenario, golden.scenarios[k].results, got);
    assert.equal(problems.length, 0, problems.join("\n").slice(0, 4000));
  });
});

test("the golden holds the cases the scenarios were written for", () => {
  const errs = golden.scenarios.flatMap((s) => s.results.map((r) => r.err).filter((e) => e !== undefined));
  // Each severity's label, the id cut after its last "/", one without "/" whole, a missing one left out,
  // and the starts a null exception left in the buffer, out with the next flush.
  for (const want of [
    "[Warning] imsmanifest.xml:7:13: ",
    "[Error] imsmanifest.xml:7:13: ",
    "[Fatal Error] imsmanifest.xml:7:13: ",
    "[Warning] bare.xml:1:0: ",
    "[Warning] :-1:-1: null\r\n",
    "[Warning] [Error] [Fatal Error] [Warning] imsmanifest.xml:7:13: msg\r\n",
  ]) {
    assert.ok(errs.some((e) => e!.startsWith(want)), want);
  }
  // fatalError rethrows: the record is XMLParseException.toString().
  const thrown = golden.scenarios.flatMap((s) => s.results.map((r) => r.thr));
  assert.ok(thrown.includes("::bare.xml:bare.xml::1:0:The markup in the document following the root element must be well-formed."));
});

test("without the err flag, System.err is not recorded", () => {
  // The capture is opt-in: the same steps with the flag left out record no err.
  const plain = { ...scenarios[0] };
  delete (plain as { err?: true }).err;
  const got = replay(plain);
  assert.ok(got.every((r) => r.err === undefined));
  assert.ok(replay(scenarios[0]).some((r) => r.err !== undefined));
});

test("every member the slice reaches is tagged, and the file carries its unit tag", () => {
  // Translated beyond oracle/sax-touched.json (the SAX parse runs none of it): the tags are held to the slice.
  const slice = JSON.parse(readFileSync(new URL("../ledger/xerces-slice.json", import.meta.url), "utf8")) as { classes: Record<string, { members: string[] }> };
  const cls = "org.apache.xerces.util.DefaultErrorHandler";
  const text = readFileSync(new URL("../src/org/apache/xerces/util/DefaultErrorHandler.ts", import.meta.url), "utf8");
  const tagged = [...text.matchAll(/^\s*\/\/ @port java:org\.apache\.xerces\.util\.DefaultErrorHandler(#\S+)?$/gm)].map((m) => m[1] ?? "(unit)");
  assert.deepEqual(tagged.sort(), ["(unit)", ...slice.classes[cls].members.map((m) => "#" + m)].sort());
});
