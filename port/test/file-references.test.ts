/**
 * The files a manifest names and those it does not (ResourceHrefSaxParser, ExcessBaggageSaxParser, ResourceHrefChecker,
 * ExcessBaggageChecker), against the original classes: every step of oracle/scenarios/file-references.json, replayed on
 * the translation, must equal oracle/golden/file-references.json (recorded on Java 8 by oracle/call-oracle.js with the
 * default jar list).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { setDefaultCharset } from "../src/java/defaultCharset.ts";
import "../src/org/adl/validator/packagechecker/checks/ResourceHrefChecker.ts";
import "../src/org/apache/xerces/util/XMLStringBuffer.ts";
import { JavaFile, JavaFileOutputStream, setHostFileSystem } from "../src/java/io.ts";
import { JavaException } from "../src/java/runtime.ts";
import { ExcessBaggageChecker } from "../src/org/adl/validator/packagechecker/checks/ExcessBaggageChecker.ts";
import { CheckerStateData } from "../src/org/adl/validator/util/CheckerStateData.ts";
import { createJvm } from "../web/host/jvm.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";
import { MemoryFileSystem } from "./lib/memory-fs.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/file-references.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/file-references.json", import.meta.url));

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
    assert.equal(problems.length, 0, problems.slice(0, 40).join("\n") + (problems.length > 40 ? `\n... ${problems.length - 40} more` : ""));
  });
});

// Not a recording: the exception's message holds the folder, which would be the recording machine's. Java's own messages for
// these two patterns are in oracle/jdk-golden.json ("replaceAll", folderPatterns in oracle/jdk-cases.ts).
for (const [folder, message] of [
  ["C:\\f\\p (1\\", "Unclosed group near index 13\r\nC:\\\\f\\\\p (1\\\\"],
  ["C:\\f\\{p}\\", "Illegal repetition near index 6\r\nC:\\\\f\\\\{p}\\\\\r\n      ^"],
]) {
  test(`ExcessBaggageChecker: the folder ${folder} is no regular expression, once there is a file to report`, () => {
    createJvm({ store: null });
    setHostFileSystem(new MemoryFileSystem(["C:\\f", folder.slice(0, -1)]));
    const write = (name: string, text: string): void => {
      const w = JavaFileOutputStream.new$File(new JavaFile(folder + name));
      const bytes = new TextEncoder().encode(text);
      w.write$BII(bytes, 0, bytes.length);
      w.close();
    };
    CheckerStateData.getInstance().clearCollection();
    const state = CheckerStateData.getInstance();
    state.setObject("rootDirectory", folder);
    state.setObject("xmlFileName", "imsmanifest.xml");
    try {
      write("imsmanifest.xml", "<manifest/>");
      assert.equal(ExcessBaggageChecker.new$().check()!.isPackageCheckerPassed(), true, "nothing to report, so no pattern is made");
      write("a.htm", "");
      assert.throws(() => ExcessBaggageChecker.new$().check(), (e: unknown) => e instanceof JavaException && e.toString() === "java.util.regex.PatternSyntaxException: " + message);
    } finally {
      state.clearCollection();
      setHostFileSystem(null);
    }
  });
}
