/**
 * java.io.InputStreamReader(InputStream, String) (src/java/InputStreamReader.ts) against Java 8: every step of
 * oracle/scenarios/jdk-input-stream-reader.json, replayed on the shim, must equal
 * oracle/golden/jdk-input-stream-reader.json (recorded by oracle/call-oracle.js). Also:
 * - src/java/Charsets.ts is what scripts/gen-charsets.ts renders now from oracle/jdk-charsets.json;
 * - the record covers every Java name Xerces's EncodingMap gives, and nothing else;
 * - the names the port does not carry are refused with a plain Error, which no Java catch takes.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JavaInputStreamReader } from "../src/java/InputStreamReader.ts";
import { CHARSETS } from "../src/java/Charsets.ts";
import { JavaException } from "../src/java/runtime.ts";
import { EncodingMap } from "../src/org/apache/xerces/util/EncodingMap.ts";
import "../src/org/apache/xerces/util/XMLStringBuffer.ts";
import { OUT, render } from "../scripts/gen-charsets.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/jdk-input-stream-reader.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/jdk-input-stream-reader.json", import.meta.url));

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

test("src/java/Charsets.ts is what scripts/gen-charsets.ts renders from the record", () => {
  assert.equal(readFileSync(OUT, "utf8"), render());
});

test("the record holds every Java name EncodingMap gives, once, and no other", () => {
  const names = new Set<string>();
  // Its static table, read as the oracle reads it, past protected.
  const map = (EncodingMap as unknown as { fIANA2JavaMap: { elements(): { hasMoreElements(): boolean; nextElement(): unknown } } }).fIANA2JavaMap;
  for (const e = map.elements(); e.hasMoreElements(); ) names.add(e.nextElement() as string);
  assert.deepEqual([...CHARSETS.keys()].sort(), [...names].sort());
  const kinds: Record<string, number> = {};
  for (const spec of CHARSETS.values()) kinds[spec.kind] = (kinds[spec.kind] ?? 0) + 1;
  assert.deepEqual(kinds, { single: 65, other: 12, refused: 1, utf16: 3 });
});

test("a name the port does not carry is refused with a plain Error, not a Java exception", () => {
  const empty = { read: () => -1, read$BII: () => -1, close: () => {}, available: () => 0 };
  const other = [...CHARSETS].filter(([, s]) => s.kind === "other").map(([n]) => n);
  assert.deepEqual(other.sort(), ["Big5", "EUCJIS", "GB2312", "ISO2022CN", "ISO2022KR", "JIS", "JIS0208", "JIS0212", "KSC5601", "MS932", "SJIS", "UTF8"]);
  for (const name of [...other, "x-not-a-charset", "iso8859_1"]) {
    assert.throws(
      () => JavaInputStreamReader.new$OS(empty, name),
      (e: unknown) => e instanceof Error && !(e instanceof JavaException) && e.message === `InputStreamReader charset ${name} is not supported by the port`,
      name,
    );
  }
});
