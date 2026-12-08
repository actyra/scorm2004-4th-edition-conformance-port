/**
 * Xerces's SymbolTable (with its Entry), XMLString, XMLStringBuffer and QName against the original jar: every
 * step of oracle/scenarios/xerces-strings.json, replayed on the translation, must equal
 * oracle/golden/xerces-strings.json (recorded from xercesImpl.jar on Java 8 by oracle/call-oracle.js).
 *
 * The classes are split (translation-conventions.md section 2): the members tagged in each translation must be
 * the ones the SAX parse runs (oracle/sax-touched.json) and the fields those read, and nothing else.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import "../src/org/apache/xerces/util/SymbolTable.ts";
import "../src/org/apache/xerces/xni/XMLString.ts";
import "../src/org/apache/xerces/util/XMLStringBuffer.ts";
import "../src/org/apache/xerces/xni/QName.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/xerces-strings.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/xerces-strings.json", import.meta.url));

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
  // Java's hash, wrapped past 2^31 and masked to 27 bits: eight U+FFFF and eight 'z'.
  assert.ok(all.includes(JSON.stringify({ ret: 90776328 })));
  assert.ok(all.includes(JSON.stringify({ ret: 34950704 })));
  for (const thr of [
    "java.lang.ArithmeticException: / by zero",
    "java.lang.NegativeArraySizeException",
    "java.lang.ArrayIndexOutOfBoundsException: 3",
    "java.lang.ArrayIndexOutOfBoundsException: -2",
    "java.lang.ArrayIndexOutOfBoundsException",
    "java.lang.StringIndexOutOfBoundsException: String index out of range: 3",
    "java.lang.StringIndexOutOfBoundsException: String index out of range: -1",
    "java.lang.NullPointerException",
  ]) {
    assert.ok(all.includes(JSON.stringify({ thr })), thr);
  }
  // Growth: 32 more than needed, from 32 to 84 to 176, and from an empty buffer to 33.
  for (const n of [84, 176, 33]) assert.ok(all.includes(JSON.stringify({ ret: { array: n } })), String(n));
});

const FILES: [string, string, string[]][] = [
  ["util/SymbolTable.ts", "org.apache.xerces.util.SymbolTable", ["fBuckets:[Lorg/apache/xerces/util/SymbolTable$Entry;", "fTableSize:I"]],
  ["util/SymbolTable.ts", "org.apache.xerces.util.SymbolTable$Entry", ["symbol:Ljava/lang/String;", "characters:[C", "next:Lorg/apache/xerces/util/SymbolTable$Entry;"]],
  ["xni/XMLString.ts", "org.apache.xerces.xni.XMLString", ["ch:[C", "offset:I", "length:I"]],
  ["util/XMLStringBuffer.ts", "org.apache.xerces.util.XMLStringBuffer", ["fOneCharBuffer:[C"]],
  ["xni/QName.ts", "org.apache.xerces.xni.QName", ["prefix:Ljava/lang/String;", "localpart:Ljava/lang/String;", "rawname:Ljava/lang/String;", "uri:Ljava/lang/String;"]],
];
const executed = (JSON.parse(readFileSync(new URL("../oracle/sax-touched.json", import.meta.url), "utf8")) as { executed: Record<string, string[]> }).executed;
const slice = (JSON.parse(readFileSync(new URL("../ledger/xerces-slice.json", import.meta.url), "utf8")) as { classes: Record<string, { members: string[] }> }).classes;

for (const [file, cls, fields] of FILES) {
  test(`${cls}: the tagged members are those the SAX parse runs, and the fields they read`, () => {
    const text = readFileSync(new URL(`../src/org/apache/xerces/${file}`, import.meta.url), "utf8");
    const esc = cls.replace(/[.$]/g, (c) => "\\" + c);
    const tagged = [...text.matchAll(new RegExp(`^\\s*// @port java:${esc}(#\\S+)?$`, "gm"))].map((m) => m[1] ?? "(unit)");
    assert.deepEqual(tagged.sort(), [...executed[cls], ...fields].map((m) => "#" + m).sort());
    // Each field is one the class itself declares (the slice lists the class file's own members).
    for (const f of fields) assert.ok(slice[cls].members.includes(f), `${cls} declares ${f}`);
  });
}
