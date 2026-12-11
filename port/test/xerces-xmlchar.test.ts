/**
 * Xerces's XMLChar against the original jar: every step of oracle/scenarios/xerces-xmlchar.json, replayed on
 * the translation, must equal oracle/golden/xerces-xmlchar.json (recorded from xercesImpl.jar on Java 8 by
 * oracle/call-oracle.js). The first scenario compares the static initializer's 65,536-byte table whole; the
 * others call each translated predicate where its branches part, a negative code point included.
 *
 * XMLChar is split (translation-conventions.md section 2): the members tagged in the translation must be the
 * ones the SAX parse runs (oracle/sax-touched.json), the CHARS table they read, and nothing else.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { openCalls } from "../scripts/xerces-open-calls.ts";
import "../src/org/apache/xerces/util/XMLChar.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/xerces-xmlchar.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/xerces-xmlchar.json", import.meta.url));

test("golden matches the scenario file", () => {
  assert.deepEqual(
    golden.scenarios.map((s) => [s.name, s.results.length]),
    scenarios.map((s) => [s.name, s.steps.length]),
  );
});

scenarios.forEach((scenario, k) => {
  test(`${scenario.name}: ${scenario.steps.length} calls equal the original`, () => {
    const got = replay(scenario);
    const problems = diff(scenario, golden.scenarios[k].results, got);
    assert.equal(problems.length, 0, problems.join("\n").slice(0, 4000));
  });
});

test("the table holds every byte, and a negative code point throws as the JVM's array read did", () => {
  const table = golden.scenarios[0].results[0] as { ret: { bytes: string } };
  assert.equal(table.ret.bytes.length, 2 * 65536);
  const thrown = golden.scenarios.slice(1).flatMap((s) => s.results.filter((r) => (r as { thr?: string }).thr !== undefined).map((r) => (r as { thr: string }).thr));
  assert.deepEqual([...new Set(thrown)].sort(), ["java.lang.ArrayIndexOutOfBoundsException: -1", "java.lang.ArrayIndexOutOfBoundsException: -2147483648"]);
});

test("the tagged members are those the SAX parse runs, the table, and the two the entity manager has branches to", () => {
  const text = readFileSync(new URL("../src/org/apache/xerces/util/XMLChar.ts", import.meta.url), "utf8");
  const tagged = [...text.matchAll(/^\s*\/\/ @port java:org\.apache\.xerces\.util\.XMLChar(#\S+)?$/gm)].map((m) => m[1] ?? "(unit)");
  const ran = (JSON.parse(readFileSync(new URL("../oracle/sax-touched.json", import.meta.url), "utf8")) as { executed: Record<string, string[]> }).executed["org.apache.xerces.util.XMLChar"];
  // The encoding-name tests (#109): methods the parse runs call them on branches it does not take.
  const called = openCalls(["org.apache.xerces.impl.XMLEntityManager"]).map((c) => c.member).filter((m) => m.startsWith("org.apache.xerces.util.XMLChar#"));
  assert.deepEqual(called, ["org.apache.xerces.util.XMLChar#isValidIANAEncoding(Ljava/lang/String;)Z", "org.apache.xerces.util.XMLChar#isValidJavaEncoding(Ljava/lang/String;)Z"]);
  assert.deepEqual(tagged.sort(), [...ran.map((m) => "#" + m), "#CHARS:[B", ...called.map((m) => m.slice(m.indexOf("#")))].sort());
});
