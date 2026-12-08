/**
 * The suite's environment-variable lookups against the original classes: every step of
 * oracle/scenarios/cts-env.json, replayed on the translation, must equal oracle/golden/cts-env.json (recorded
 * from testsuiteutil.jar and SCOTest.jar on Java 8 by oracle/call-oracle.js, one JVM per scenario
 * environment, each lookup run through the real cmd.exe). The replay answers the command with
 * test/lib/cmd-echo.ts from the same environment, so a match holds both the translation and that double to
 * what the original saw. Then the host boundary itself (src/java/process.ts): what exec refuses, and what
 * the port does with output the scenarios cannot produce through cmd.exe.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "../src/org/adl/testsuite/util/CTSEnvironmentVariable.ts";
import "../src/org/adl/util/EnvironmentVariable.ts";
import "../src/org/adl/testsuite/util/AuditorIndicator.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";
import { JavaBufferedReader, JavaInputStreamReader, JavaRuntime, setHostExec } from "../src/java/process.ts";
import { EnvironmentVariable } from "../src/org/adl/util/EnvironmentVariable.ts";
import { setSystemProperty } from "../src/java/system.ts";
import { asJava } from "../src/java/runtime.ts";
import { cmdEchoRunner } from "./lib/cmd-echo.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/cts-env.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/cts-env.json", import.meta.url));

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

test("exec refuses without a host runner and for an empty command", () => {
  setHostExec(null);
  assert.throws(() => JavaRuntime.getRuntime().exec("cmd.exe /c echo %X%"), /has not installed a command runner/);
  setHostExec(() => ({ stdout: "" }));
  assert.throws(() => JavaRuntime.getRuntime().exec("   "), /empty command/);
  setHostExec(null);
});

test("exec: a program that cannot be started is Java's IOException; waitFor gives the host's exit status", () => {
  setHostExec(() => null);
  try {
    JavaRuntime.getRuntime().exec("  command.com /c echo %X%");
    assert.fail("no exception");
  } catch (e) {
    assert.equal(asJava(e)?.toString(), 'java.io.IOException: Cannot run program "command.com": CreateProcess error=2, The system cannot find the file specified');
  }
  setHostExec(() => ({ stdout: "x", exitValue: 3 }));
  assert.equal(JavaRuntime.getRuntime().exec("a").waitFor(), 3);
  setHostExec(() => ({ stdout: "x" }));
  assert.equal(JavaRuntime.getRuntime().exec("a").waitFor(), 0);
  setHostExec(null);
});

test("readLine splits at \\n, \\r and \\r\\n, keeps empty lines, and needs no final terminator", () => {
  const lines = (text: string): (string | null)[] => {
    const r = new JavaBufferedReader(new JavaInputStreamReader({ text } as never));
    const out: (string | null)[] = [];
    for (let l = r.readLine(); ; l = r.readLine()) {
      out.push(l);
      if (l === null) break;
    }
    r.close();
    return out;
  };
  assert.deepEqual(lines(""), [null]);
  assert.deepEqual(lines("a"), ["a", null]);
  assert.deepEqual(lines("a\r\nb\rc\nd"), ["a", "b", "c", "d", null]);
  assert.deepEqual(lines("\r\n\n\r\r\n"), ["", "", "", "", null]);
  assert.deepEqual(lines("a\r"), ["a", null]);
});

test("EnvironmentVariable takes the first line only", () => {
  setSystemProperty("os.name", "Windows 11");
  setHostExec(() => ({ stdout: "first\r\nsecond\r\n" }));
  assert.equal(EnvironmentVariable.getValue("X"), "first");
  setHostExec(null);
  setSystemProperty("os.name", null);
});

test("the cmd-echo double refuses what it does not model", () => {
  const run = cmdEchoRunner({ SCORM4ED_TS10ST_HOME: "a & b" });
  assert.throws(() => run("cmd.exe /c dir"), /unexpected command/);
  assert.throws(() => run("cmd.exe /c echo %PATH%"), /not in the oracle's environment/);
  assert.throws(() => run("cmd.exe /c echo %SCORM4ED_TS10ST_HOME%"), /metacharacters/);
  assert.deepEqual(run("cmd.exe /c echo %SCORM4ED_UNSET%"), { stdout: "%SCORM4ED_UNSET%\r\n" });
});
