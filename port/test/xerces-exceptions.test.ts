/**
 * Xerces's XNIException and XMLParseException against the original jar: every step of
 * oracle/scenarios/xerces-exceptions.json, replayed on the translation, must equal
 * oracle/golden/xerces-exceptions.json (recorded from xercesImpl.jar on Java 8 by oracle/call-oracle.js).
 * With them, what the call harness does not show: how each prints and which catches take it.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { XNIException } from "../src/org/apache/xerces/xni/XNIException.ts";
import { XMLParseException } from "../src/org/apache/xerces/xni/parser/XMLParseException.ts";
import { asJava, caught } from "../src/java/runtime.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/xerces-exceptions.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/xerces-exceptions.json", import.meta.url));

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

test("the golden holds the cases the scenarios were written for", () => {
  const all = golden.scenarios.flatMap((s) => s.results.map((r) => JSON.stringify(r)));
  // Each locator value copied into its own field, and the initializers kept without a locator.
  for (const v of ["-//ADL//PUBLIC", "imsmanifest.xml", "file:///C:/pkg/imsmanifest.xml", "file:///C:/pkg/", 7, 13, -1]) {
    assert.ok(all.includes(JSON.stringify({ ret: v })), String(v));
  }
});

test("each prints as its own class and is taken by its superclasses' catches", () => {
  // Throwable.toString() for XNIException, which does not override it: the binary name and the message.
  assert.equal(XNIException.new$S("x").toString(), "org.apache.xerces.xni.XNIException: x");
  assert.equal(XNIException.new$S(null).toString(), "org.apache.xerces.xni.XNIException");
  const pe = XMLParseException.new$OS(null, "m");
  for (const cls of ["XMLParseException", "XNIException", "RuntimeException", "Exception", "Throwable"]) {
    assert.equal(caught(pe, cls), pe, cls);
  }
  assert.equal(asJava(pe)?.getMessage(), "m");
  assert.throws(() => caught(pe, "IllegalArgumentException"), (e) => e === pe);
  assert.throws(() => caught(XNIException.new$S("x"), "XMLParseException"));
});

test("the golden keeps the original's toString: the public id twice, and the exception's message when there is none", () => {
  const all = golden.scenarios.flatMap((s) => s.results.map((r) => r.ret));
  const id = "-//ADL//PUBLIC";
  const tail = ":imsmanifest.xml:file:///C:/pkg/imsmanifest.xml:file:///C:/pkg/:7:13:";
  for (const end of ["own", "inner message", ""]) assert.ok(all.includes(id + ":" + id + tail + end), end);
  assert.ok(all.includes(":::::-1:-1:"));
  // A thrown XMLParseException is recorded by this text, as the oracle records it.
  assert.equal(asJava(XMLParseException.new$OS(null, "m"))?.toString(), ":::::-1:-1:m");
});

test("every member the slice reaches is tagged, and the files carry their unit tags", () => {
  // Both classes are whole (translation-conventions.md section 2, the members translated early): more than
  // the SAX parse runs, so the tags are held to the slice's members, not to oracle/sax-touched.json.
  const slice = JSON.parse(readFileSync(new URL("../ledger/xerces-slice.json", import.meta.url), "utf8")) as { classes: Record<string, { members: string[] }> };
  const FILES: [string, string][] = [
    ["xni/XNIException.ts", "org.apache.xerces.xni.XNIException"],
    ["xni/parser/XMLParseException.ts", "org.apache.xerces.xni.parser.XMLParseException"],
  ];
  for (const [file, cls] of FILES) {
    const text = readFileSync(new URL(`../src/org/apache/xerces/${file}`, import.meta.url), "utf8");
    const esc = cls.replace(/[.$]/g, (c) => "\\" + c);
    const tagged = [...text.matchAll(new RegExp(`^\\s*// @port java:${esc}(#\\S+)?$`, "gm"))].map((m) => m[1] ?? "(unit)");
    assert.deepEqual(tagged.sort(), ["(unit)", ...slice.classes[cls].members.map((m) => "#" + m)].sort(), cls);
  }
});
