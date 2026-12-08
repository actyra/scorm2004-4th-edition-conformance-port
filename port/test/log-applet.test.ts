/**
 * LogManagerInterfaceApplet against the original class: every step of oracle/scenarios/log-applet.json,
 * replayed on the translation, must equal oracle/golden/log-applet.json (recorded from testsuiteutil.jar on
 * Java 8 by oracle/call-oracle.js, with Java's own JFileChooser and only its dialog answered by the oracle's
 * stub, oracle/stubs/portoracle/StubChooser.java). The replay's save-dialog double (test/lib/call-replay.ts)
 * logs the same entry and applies the same queued answers. Then the host boundary itself: what the port's
 * JFileChooser and UIManager refuse, and the harness's own refusals of answers the oracle would refuse too.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "../src/org/adl/logging/LogManagerInterfaceApplet.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";
import { JavaJFileChooser, JavaUIManager, setHostSaveDialog } from "../src/java/swing.ts";
import { JavaFile } from "../src/java/io.ts";
import { System, setSystemProperty } from "../src/java/system.ts";
import { asJava } from "../src/java/runtime.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/log-applet.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/log-applet.json", import.meta.url));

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

/** A scenario of the file's kind (made, given a page, initialized), with these steps after. */
function withSteps(name: string, steps: unknown[]): Scenario {
  const base = scenarios.find((s) => s.name === "saveLog: cancel");
  assert.ok(base !== undefined);
  return { ...base, name, steps: [...base.steps.slice(0, 4), ...steps] } as Scenario;
}
const contentStep = { call: "a", method: "saveLogContentIE", desc: "(Ljava/lang/String;Ljava/lang/String;)V", args: ["<p>x</p>", "n"] };
const saveStep = { call: "a", method: "saveLog", desc: "()V", args: [] };

test("the replay refuses a save dialog with no answer queued, as the oracle does", () => {
  assert.throws(() => replay(withSteps("no answer", [contentStep, saveStep])), /a save dialog with no answer queued/);
});

test("the replay refuses an answer no dialog took, as the oracle does", () => {
  assert.throws(() => replay(withSteps("left over", [{ saveAnswer: [1] }])), /1 save or confirm answer\(s\) queued that no dialog took/);
});

test("the replay refuses answers the oracle refuses", () => {
  for (const [answer, why] of [
    [[0, "${FILES}\\out", "sub\\name"], /plain file name/],
    [[0, "${FILES}\\out", ""], /plain file name/],
    [[0, "${FILES}\\out", ".."], /plain file name/],
    [[0, "${FILES}\\missing", "n"], /does not exist/],
    [[0, "C:\\elsewhere", "n"], /inside the scenario's own/],
    [[1, "${FILES}\\out", "n"], /no folder or name/],
    [[2], /\[0, folder, name\], \[1\] or \[-1\]/],
  ] as const) {
    assert.throws(() => replay(withSteps(`answer ${JSON.stringify(answer)}`, [{ saveAnswer: answer }])), why);
  }
});

test("a save dialog with no host dialog installed is refused", () => {
  setHostSaveDialog(null);
  assert.throws(() => JavaJFileChooser.new$().showSaveDialog(null), /has not installed a save dialog/);
});

test("the port's JFileChooser refuses what only the machine knows, and answers it cannot apply", () => {
  try {
    const c = JavaJFileChooser.new$();
    assert.throws(() => c.getCurrentDirectory(), /before a save dialog is approved/);
    assert.throws(() => c.setSelectedFile(new JavaFile("C:\\x\\y.htm")), /is absolute/);
    assert.throws(() => c.setSelectedFile(new JavaFile("\\\\server\\share\\y.htm")), /is absolute/);
    // Drive-relative is not absolute in Java (File.isAbsolute): kept, as Java keeps it.
    c.setSelectedFile(new JavaFile("\\x\\y.htm"));
    assert.equal(c.getSelectedFile()?.getPath(), "\\x\\y.htm");
    c.setSelectedFile(new JavaFile("y.htm"));
    assert.equal(c.getSelectedFile()?.getPath(), "y.htm");
    setHostSaveDialog(() => ({ option: 2 }));
    assert.throws(() => c.showSaveDialog(null), /answered 2/);
    setHostSaveDialog(() => ({ option: 0 }));
    assert.throws(() => c.showSaveDialog(null), /names the folder and the name/);
    setHostSaveDialog(() => ({ option: 0, directory: "C:\\d", name: "a/b" }));
    assert.throws(() => c.showSaveDialog(null), /not a plain file name/);
    setHostSaveDialog(() => ({ option: 1 }));
    assert.equal(c.showSaveDialog(null), 1);
    assert.throws(() => c.getCurrentDirectory(), /before a save dialog is approved/);
    let offered: string | null = "unset";
    setHostSaveDialog((_p, selected) => {
      offered = selected;
      return { option: 0, directory: "C:\\d", name: "log" };
    });
    assert.equal(c.showSaveDialog(null), 0);
    assert.equal(offered, "y.htm");
    assert.equal(c.getCurrentDirectory()?.getPath(), "C:\\d");
    assert.equal(c.getSelectedFile()?.getPath(), "C:\\d\\log");
  } finally {
    setHostSaveDialog(null);
  }
});

test("the port's UIManager: the system look from swing.systemlaf or a Windows os.name, refused elsewhere", () => {
  const prev = { laf: System.getProperty("swing.systemlaf"), os: System.getProperty("os.name") };
  const put = (k: string, v: string | null): void => setSystemProperty(k, v);
  try {
    put("swing.systemlaf", null);
    put("os.name", "Windows XP");
    assert.equal(JavaUIManager.getSystemLookAndFeelClassName(), "com.sun.java.swing.plaf.windows.WindowsLookAndFeel");
    put("os.name", "Linux");
    assert.throws(() => JavaUIManager.getSystemLookAndFeelClassName(), /is not Windows/);
    put("swing.systemlaf", "x.Y");
    assert.equal(JavaUIManager.getSystemLookAndFeelClassName(), "x.Y");
    JavaUIManager.setLookAndFeel("com.sun.java.swing.plaf.windows.WindowsLookAndFeel");
    JavaUIManager.setLookAndFeel("javax.swing.plaf.metal.MetalLookAndFeel");
    assert.throws(() => JavaUIManager.setLookAndFeel("javax.swing.plaf.nimbus.NimbusLookAndFeel"), /not modeled/);
    let thrown: unknown = null;
    try {
      JavaUIManager.setLookAndFeel("x.Y");
    } catch (e) {
      thrown = e;
    }
    assert.equal(asJava(thrown)?.toString(), "java.lang.ClassNotFoundException: x.Y");
    assert.equal(asJava((() => { try { JavaUIManager.setLookAndFeel(null); } catch (e) { return e; } return null; })())?.toString(), "java.lang.NullPointerException");
  } finally {
    put("swing.systemlaf", prev.laf);
    put("os.name", prev.os);
  }
});
