/**
 * java.net.URL(String) and openStream() for file: URLs, and the BufferedInputStream it gives (src/java/URL.ts), against Java 8: every step of
 * oracle/scenarios/jdk-url-stream.json, replayed on the shim, must equal
 * oracle/golden/jdk-url-stream.json (recorded by oracle/call-oracle.js).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "../src/java/Locale.ts";
import { JavaURL } from "../src/java/URL.ts";
import { setHostFileSystem } from "../src/java/io.ts";
import { JavaException } from "../src/java/runtime.ts";
import { MemoryFileSystem } from "./lib/memory-fs.ts";
import "../src/org/apache/xerces/impl/io/ASCIIReader.ts";
import "../src/org/apache/xerces/impl/msg/XMLMessageFormatter.ts";
import "../src/org/apache/xerces/util/XMLStringBuffer.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/jdk-url-stream.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/jdk-url-stream.json", import.meta.url));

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

// What the port refuses (src/java/URL.ts header) is a plain Error, which no translated catch takes, so a parse
// that reaches it stops instead of going on with an answer Java would not give.
test("URL refuses the jar: and mailto: protocols and an IPv6 host with a plain Error", () => {
  for (const spec of ["jar:file:/C:/a.jar!/x", "MAILTO:a@b", "file://[::1]/C:/x", "http://u@[v1.x]:80/"]) {
    assert.throws(() => JavaURL.new$S(spec), (e: unknown) => e instanceof Error && !(e instanceof JavaException) && /is not supported by the port/.test(e.message), spec);
  }
});

test("openStream refuses all but a file: URL naming a file by an absolute path, with a plain Error", () => {
  const fs = new MemoryFileSystem(["C:\\R"]);
  fs.createDirectory("C:\\R\\d");
  const w = fs.openForWrite("C:\\R\\f.txt");
  assert.ok("handle" in w);
  fs.write(w.handle, Uint8Array.of(0x61));
  fs.close(w.handle);
  setHostFileSystem(fs);
  try {
    assert.equal(JavaURL.new$S("file:///C:/R/f.txt").openStream().read(), 0x61);
    // The file handler turns '|' into ':' (sun.net.www.protocol.file.Handler.openConnection, read from rt.jar
    // 1.8.0_491). Not in the recording: a scenario names its folder by ${FILES}, whose drive is spelled with ':'.
    assert.equal(JavaURL.new$S("file:///C|/R/f.txt").openStream().read(), 0x61);
    const refused: [string, RegExp][] = [
      ["http://h/x", /the http: protocol/],
      ["ftp://h/x", /the ftp: protocol/],
      ["file://server/share/x", /with the host server \(a UNC share, then FTP\)/],
      ["file:////server/share/x", /the UNC path \\\\server\\share\\x \(a network share\)/],
      ["file://///server/share/x", /the UNC path \\\\server\\share\\x \(a network share\)/],
      ["file:x.txt", /the file: path x\.txt is relative to the working folder/],
      ["file:/R/f.txt", /the file: path \\R\\f\.txt is relative to the working folder/],
      ["file:///C:/R/d", /the folder C:\\R\\d, which Java lists/],
      ["file:///C:/R/d/", /the folder C:\\R\\d, which Java lists/],
    ];
    for (const [spec, why] of refused) {
      assert.throws(() => JavaURL.new$S(spec).openStream(), (e: unknown) => e instanceof Error && !(e instanceof JavaException) && why.test(e.message), spec);
    }
  } finally {
    setHostFileSystem(null);
  }
});
