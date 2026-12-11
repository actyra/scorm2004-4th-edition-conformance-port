/**
 * Xerces's byte readers (UTF8Reader, ASCIIReader, UCSReader), XMLInputSource, EncodingMap and XMLChar's two
 * encoding-name tests against the original jar: every step of oracle/scenarios/xerces-readers.json, replayed on the
 * translation, must equal oracle/golden/xerces-readers.json (recorded from xercesImpl.jar on Java 8 by
 * oracle/call-oracle.js).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import "../src/java/Locale.ts";
import "../src/org/apache/xerces/impl/io/ASCIIReader.ts";
import "../src/org/apache/xerces/impl/io/UCSReader.ts";
import "../src/org/apache/xerces/impl/io/UTF8Reader.ts";
import "../src/org/apache/xerces/impl/msg/XMLMessageFormatter.ts";
import "../src/org/apache/xerces/util/EncodingMap.ts";
import "../src/org/apache/xerces/util/XMLChar.ts";
import "../src/org/apache/xerces/util/XMLStringBuffer.ts";
import "../src/org/apache/xerces/xni/parser/XMLInputSource.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/xerces-readers.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/xerces-readers.json", import.meta.url));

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

/** The records of the steps of a scenario that call `method`, in order. */
function results(name: string, method: string): unknown[] {
  const k = scenarios.findIndex((s) => s.name === name);
  assert.ok(k >= 0, name);
  return scenarios[k].steps.flatMap((s, i) => (s.method === method || (s.field === method && s.canon === "chars") ? [golden.scenarios[k].results[i]] : []));
}

test("the golden holds what the original is kept for", () => {
  const held = results("UTF8Reader: a surrogate held over, written at n + 1", "ch");
  // The held-over surrogate is written at n + 1, the first character read overwrites it there, and n is never
  // written: three ASCII characters asked for in 16 leave 0000 0061 0062 0063, and the count returned is 4.
  assert.deepEqual((held[0] as { ret: { chars: string } }).ret.chars.slice(0, 16), "0000006100620063");
  assert.equal((results("UTF8Reader: a surrogate held over, written at n + 1", "read")[0] as { ret: number }).ret, 4);
  // ASCIIReader's bytes from 0x80 up become 0xff80 up: the signed byte is never over 128.
  const ascii = results("ASCIIReader: every byte, in pieces", "ch") as { ret: { chars: string } }[];
  assert.ok(ascii.some((r) => r.ret.chars.includes("ff80ff81")));
  // A surrogate's high bits past 0x10 are refused with the bits in hexadecimal, an int read as unsigned.
  const thrown = results("UTF8Reader: its fields, close, and what it is given", "invalidSurrogate") as { thr: string }[];
  assert.deepEqual(
    thrown.map((r) => r.thr),
    ["0xff.", "0xffffffff."].map((h) => `java.io.UTFDataFormatException: High surrogate bits in UTF-8 sequence must not exceed 0x10 but found ${h}`),
  );
  // No scenario is all exceptions.
  for (const s of golden.scenarios) assert.ok(s.results.some((r) => r.ret !== undefined && r.ret !== null), s.name);
});

const slice = (JSON.parse(readFileSync(new URL("../ledger/xerces-slice.json", import.meta.url), "utf8")) as { classes: Record<string, { members: string[] }> }).classes;
const tagsIn = (file: string, cls: string): string[] =>
  [...readFileSync(new URL(`../src/org/apache/xerces/${file}`, import.meta.url), "utf8").matchAll(/^\s*\/\/ @port java:(\S+)$/gm)].map((m) => m[1]).filter((t) => t === cls || t.startsWith(cls + "#"));

for (const [cls, file] of [
  ["org.apache.xerces.impl.io.UTF8Reader", "impl/io/UTF8Reader.ts"],
  ["org.apache.xerces.impl.io.ASCIIReader", "impl/io/ASCIIReader.ts"],
  ["org.apache.xerces.impl.io.UCSReader", "impl/io/UCSReader.ts"],
  ["org.apache.xerces.util.EncodingMap", "util/EncodingMap.ts"],
  ["org.apache.xerces.xni.parser.XMLInputSource", "xni/parser/XMLInputSource.ts"],
]) {
  test(`${cls}: the unit tag, and every member the slice reaches`, () => {
    assert.deepEqual(tagsIn(file, cls).sort(), [cls, ...slice[cls].members.map((m) => `${cls}#${m}`)].sort());
  });
}

test("XMLChar: its two encoding-name tests are tagged, as members of a class split", () => {
  const cls = "org.apache.xerces.util.XMLChar";
  const tags = tagsIn("util/XMLChar.ts", cls);
  for (const m of ["isValidIANAEncoding(Ljava/lang/String;)Z", "isValidJavaEncoding(Ljava/lang/String;)Z"]) assert.ok(tags.includes(`${cls}#${m}`), m);
  assert.ok(!tags.includes(cls));
});
