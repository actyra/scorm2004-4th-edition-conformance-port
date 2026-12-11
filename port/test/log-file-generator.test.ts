/**
 * LogFileGenerator against the original class: every step of oracle/scenarios/log-file-generator.json,
 * replayed on the translation over the in-memory file system, must equal
 * oracle/golden/log-file-generator.json (recorded from testsuiteutil.jar on Java 8 by oracle/call-oracle.js,
 * with the scenario's seed in a real folder on Windows): returns, logging records, printed lines, the
 * folders made and the bytes copied.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "../src/org/adl/logging/LogFileGenerator.ts";
import { FILES_AT, diff, fileDeltas, loadJson, replay, seedFiles } from "./lib/call-replay.ts";
import { MemoryFileSystem } from "./lib/memory-fs.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/log-file-generator.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/log-file-generator.json", import.meta.url));

test("golden matches the scenario file", () => {
  assert.deepEqual(
    golden.scenarios.map((s) => [s.name, s.results.length]),
    scenarios.map((s) => [s.name, s.steps.length]),
  );
});

// The replay refuses what the oracle refuses (oracle/call-oracle.js header), so a scenario cannot pass here
// with an input the oracle would never have recorded.
test("the replay refuses a clock that is not decimal milliseconds", () => {
  assert.throws(() => replay({ name: "c", clock: "1.5", steps: [] }), /the clock must be decimal milliseconds/);
  assert.throws(() => replay({ name: "c", clock: "1", steps: [{ clock: "x" }] }), /the clock must be decimal milliseconds/);
});

test("the replay refuses a seed the oracle would refuse", () => {
  assert.throws(() => replay({ name: "s", seed: { "a.txt": "x" }, steps: [] }), /a seed needs files: true/);
  const seeded = (seed: Record<string, string | { hex: string } | null>): Scenario => ({ name: "s", files: true, seed, steps: [] });
  assert.throws(() => replay(seeded({ "a/": "x" })), /a folder ends in \/ with null, a file is text or hex/);
  assert.throws(() => replay(seeded({ "a/": { hex: "00" } })), /a folder ends in \/ with null, a file is text or hex/);
  for (const bad of [{ hex: "0" }, { hex: "0A" }, { hex: "zz" }, { hex: 1 }, { hex: "00", more: "" }]) {
    assert.throws(() => replay(seeded({ "a.bin": bad as unknown as { hex: string } })), /hex is lowercase, two digits a byte/);
  }
  assert.doesNotThrow(() => replay(seeded({ "a.bin": { hex: "" }, "b.bin": { hex: "00ff80c3" } })));
  assert.throws(() => replay(seeded({ "a.txt": null })), /a folder ends in \/ with null, a file is text/);
  assert.throws(() => replay(seeded({ "a.txt": "caf\u00e9" })), /printable ASCII or line breaks/);
  assert.throws(() => replay(seeded({ "a.txt": "a\tb" })), /printable ASCII or line breaks/);
  assert.doesNotThrow(() => replay(seeded({ "a.txt": "a\r\nb\n" })));
  for (const rel of ["../a.txt", "a/./b.txt", "a\\b.txt", "/a.txt"]) assert.throws(() => replay(seeded({ [rel]: "x" })), /a relative path with \/ between plain names/);
});

// A file seeded as bytes is left out of the text the replay compares while its bytes stay the seed's (the
// jdk-url-stream scenarios read one); a step that rewrites it ends the replay, since that is not modeled.
test("the replay refuses a step that changes a file seeded as bytes", () => {
  const fs = new MemoryFileSystem([FILES_AT]);
  const seen = new Map<string, string>();
  seedFiles(fs, { "a.bin": { hex: "ff00" }, "t.txt": "x" }, "s", seen);
  assert.deepEqual(fileDeltas(fs, seen), { "t.txt": "x" });
  assert.deepEqual(fileDeltas(fs, seen), {});
  const opened = fs.openForWrite(FILES_AT + "\\a.bin");
  assert.ok("handle" in opened);
  fs.write(opened.handle, Uint8Array.of(0xff, 0x01));
  fs.close(opened.handle);
  assert.throws(() => fileDeltas(fs, seen), /a\.bin, seeded as bytes, was changed by a step; comparing its text is not modeled/);
});

scenarios.forEach((scenario, k) => {
  test(`${scenario.name}: ${scenario.steps.length} calls equal the original`, () => {
    const got = replay(scenario);
    const problems = diff(scenario, golden.scenarios[k].results, got);
    assert.equal(problems.length, 0, problems.slice(0, 40).join("\n") + (problems.length > 40 ? `\n... ${problems.length - 40} more` : ""));
  });
});
