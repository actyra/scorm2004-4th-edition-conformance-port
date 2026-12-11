/**
 * The page host's JVM (web/host/jvm.ts; docs/design/page-host.md, D5): when it calls an applet's start().
 * The browser check (web/verify/host-spike-e2e.ts) cannot force these orders on SCORTEMain.htm: its log frame
 * binds before its instructions frame loads, and a page's applets are bound when the parser yields, after a
 * page that small is parsed. So the orders are forced here, on the JVM itself, with a stand-in for each window
 * that records what the applets run in it.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { reinitializeClasses } from "../src/java/classes.ts";
import { AppletList } from "../src/org/adl/testsuite/util/AppletList.ts";
import { TestSubjectData } from "../src/org/adl/testsuite/util/TestSubjectData.ts";
import { MessageBox } from "../src/org/adl/util/MessageBox.ts";
import { createJvm, diskPathOf, diskSitePath, DOWNLOADS, javaZone, PICKED, SUITE_HOME, type JvmHost } from "../web/host/jvm.ts";

const DRIVER = "org.adl.testsuite.rte.sco.SCORTEDriver";
const LOG = "org.adl.logging.LogManagerInterfaceApplet";

/** A window as far as the applets use it: what they eval in it, in order. */
function fakeWindow(): Window & { ran: string[] } {
  const ran: string[] = [];
  return { ran, eval: (s: string) => void ran.push(s) } as unknown as Window & { ran: string[] };
}

test("the driver waits for logInterface: made first, it starts only when the log applet registers", () => {
  reinitializeClasses();
  const jvm = createJvm();
  const instructions = fakeWindow();
  const log = fakeWindow();
  jvm.createApplet(DRIVER, instructions);
  jvm.parsed(instructions);
  assert.deepEqual(jvm.made.map((m) => [m.javaName, m.started]), [[DRIVER, false]]);
  assert.deepEqual(instructions.ran, []);
  jvm.createApplet(LOG, log);
  assert.deepEqual(jvm.made.map((m) => [m.javaName, m.started]), [[DRIVER, true], [LOG, false]]);
  assert.deepEqual(instructions.ran, ["loadComplete()"]);
  jvm.parsed(log);
  assert.deepEqual(jvm.made.map((m) => [m.javaName, m.started]), [[DRIVER, true], [LOG, true]]);
  assert.deepEqual(instructions.ran, ["loadComplete()"]);
});

test("an applet waits for its page to be parsed: the driver, with logInterface registered, starts at parsed()", () => {
  reinitializeClasses();
  const jvm = createJvm();
  const instructions = fakeWindow();
  const log = fakeWindow();
  jvm.createApplet(LOG, log);
  jvm.parsed(log);
  jvm.createApplet(DRIVER, instructions);
  assert.deepEqual(jvm.made.map((m) => [m.javaName, m.started]), [[LOG, true], [DRIVER, false]]);
  assert.deepEqual(instructions.ran, []);
  jvm.parsed(instructions);
  assert.deepEqual(jvm.made.map((m) => [m.javaName, m.started]), [[LOG, true], [DRIVER, true]]);
  assert.deepEqual(instructions.ran, ["loadComplete()"]);
});

test("a class the port does not have is refused, and nothing is made", () => {
  reinitializeClasses();
  const jvm = createJvm(quietHost());
  assert.throws(() => jvm.createApplet("org.adl.testsuite.contentpackage.ContentPackageDriver", fakeWindow()), /is not ported/);
  assert.deepEqual(jvm.made, []);
});

/** A host that keeps what it was given instead of drawing on or downloading from a page. */
function quietHost(): { messageDialog: JvmHost["messageDialog"]; download: JvmHost["download"]; files: [string, string][]; boxes: unknown[][] } {
  const files: [string, string][] = [];
  const boxes: unknown[][] = [];
  return {
    files,
    boxes,
    messageDialog: (...a) => void boxes.push(a),
    download: (path, bytes) => void files.push([path, new TextDecoder().decode(bytes)]),
  };
}

/** Log.htm's window as the log applet uses it: its saveLog() hands the applet the log and a file name. */
function logWindow(applet: () => Record<string, (...a: unknown[]) => unknown>, html: string | null, name: string | null): Window & { ran: string[] } {
  const ran: string[] = [];
  return {
    ran,
    eval: (s: string) => {
      ran.push(s);
      if (s === "saveLog()") applet().saveLogContentIE(html, name);
    },
  } as unknown as Window & { ran: string[] };
}

test("the log applet is the port's: Log.htm's getters answer the original's titles and the suite's home", () => {
  reinitializeClasses();
  const jvm = createJvm(quietHost());
  const log = jvm.createApplet(LOG, fakeWindow()) as unknown as Record<string, () => unknown>;
  assert.equal(AppletList.getApplet("logInterface"), log);
  assert.equal(log.getPath(), SUITE_HOME);
  assert.equal(log.getADLTitle(), "Advanced Distributed Learning (ADL)");
  assert.equal(log.getSCORMTitle(), "Sharable Content Object Reference Model (SCORM<sup>&reg;</sup>) 2004 4<sup>th</sup> Edition");
  assert.equal(log.getTSTitle(), "Test Suite Version 1.0");
  assert.equal(log.getTestLogTitle(), "Self Test Log");
});

test("writeEnvInfo reports the host's machine: Windows XP SP 3 and Java 1.6.0_07, both supported", () => {
  reinitializeClasses();
  const jvm = createJvm(quietHost());
  const log = jvm.createApplet(LOG, fakeWindow()) as unknown as Record<string, (...a: unknown[]) => unknown>;
  log.writeEnvInfo("5.0 (Windows)", "Netscape", true);
  const t = TestSubjectData.getInstance()!;
  assert.equal(t.getCurrentOS(), "Operating  System: Windows XP - SP 3");
  assert.equal(t.getCurrentJRE(), "Java Run-Time Environment: 1.6.0_07");
  assert.equal(t.getCurrentBrowser(), "Web Browser: Netscape 5.0 (Windows)");
  assert.deepEqual([log.verifyOSSupportBoolean(), log.verifyJRESupportBoolean()], [true, true]);
});

test("saveLog approves the offered name in the downloads folder and hands the written file to the host", () => {
  reinitializeClasses();
  const host = quietHost();
  const jvm = createJvm(host);
  let log: Record<string, (...a: unknown[]) => unknown> = {};
  const html = "<html><body>café</body></html>";
  const win = logWindow(() => log, html, "TestLog_12_8_1059");
  log = jvm.createApplet(LOG, win) as unknown as Record<string, (...a: unknown[]) => unknown>;
  log.saveLog();
  assert.deepEqual(win.ran, ["saveLog()"]);
  assert.deepEqual(host.files, [[`${DOWNLOADS}\\TestLog_12_8_1059.htm`, html]]);
  // FileWriter's default charset is UTF-8 (src/java/chario.ts): the e with an acute accent is two bytes.
  assert.deepEqual(jvm.downloads, [{ path: `${DOWNLOADS}\\TestLog_12_8_1059.htm`, bytes: new TextEncoder().encode(html).length }]);
});

test("saveLog with an empty name is cancelled: nothing is written or downloaded", () => {
  reinitializeClasses();
  const host = quietHost();
  const jvm = createJvm(host);
  let log: Record<string, (...a: unknown[]) => unknown> = {};
  const win = logWindow(() => log, null, null);
  log = jvm.createApplet(LOG, win) as unknown as Record<string, (...a: unknown[]) => unknown>;
  log.saveLog();
  assert.deepEqual(win.ran, ["saveLog()"]);
  assert.deepEqual(host.files, []);
  assert.deepEqual(jvm.downloads, []);
});

test("a message box goes to the host's dialog; a severe box's System.exit ends the JVM and its applets", () => {
  reinitializeClasses();
  const host = quietHost();
  const jvm = createJvm(host);
  jvm.createApplet(LOG, fakeWindow());
  MessageBox.new$ISS(1, "an error", "Title");
  assert.deepEqual(host.boxes, [["javax.swing.JFrame", "an error", "Title", 0]]);
  assert.deepEqual(jvm.messages, [["javax.swing.JFrame", "an error", "Title", 0]]);
  assert.equal(jvm.exitStatus, null);
  assert.throws(() => MessageBox.new$ISS(0, "fatal", "Severe"), /System\.exit\(0\): the JVM has ended/);
  assert.equal(jvm.exitStatus, 0);
  assert.equal(host.boxes.length, 2);
  assert.throws(() => jvm.createApplet(LOG, fakeWindow()), /the JVM ended with System\.exit\(0\)/);
});

test("a page's call goes through LiveConnect (D6): the class's own public methods, the page's values converted", () => {
  reinitializeClasses();
  const jvm = createJvm(quietHost());
  const log = jvm.createApplet(LOG, fakeWindow());
  const names = jvm.methodNames(LOG);
  assert.equal(names.length, 19);
  assert.ok(names.includes("getADLTitle") && names.includes("writeEnvInfo") && names.includes("init"));
  // H9: what the class inherits from java.applet.Applet is not offered.
  assert.ok(!names.includes("getAppletContext") && !names.includes("isActive"));
  assert.equal(jvm.call(log, LOG, "getADLTitle", []), "Advanced Distributed Learning (ADL)");
  // A number to a String parameter, as the plug-in made its text; a string to a boolean parameter.
  assert.equal(jvm.call(log, LOG, "writeEnvInfo", [5, "Netscape", "false"]), undefined);
  assert.equal(TestSubjectData.getInstance()!.getCurrentBrowser(), "Web Browser: Netscape 5");
  // The plug-in's errors: another argument count, a name no method has.
  assert.throws(() => jvm.call(log, LOG, "getADLTitle", ["x"]), /java\.lang\.IllegalArgumentException: No method found matching name getADLTitle and arguments \[java\.lang\.String\]/);
  assert.throws(() => jvm.call(log, LOG, "nope", []), /java\.lang\.NoSuchMethodException: nope in class: org\.adl\.logging\.LogManagerInterfaceApplet/);
  // The plug-in's lookup in lower case holds for a call; it is the element that cannot answer such a name (H9).
  assert.equal(jvm.call(log, LOG, "GETADLTITLE", []), "Advanced Distributed Learning (ADL)");
  assert.deepEqual(jvm.methodNames("org.example.NotAnApplet"), []);
  assert.throws(() => jvm.call(log, "org.example.NotAnApplet", "x", []), /org\.example\.NotAnApplet has no method table/);
});

test("a disk path and its site path: each name escaped, the drive in capitals, and back", () => {
  assert.equal(diskSitePath("C:\\fakepath\\test sco #1 100%.htm"), "disk/C/fakepath/test%20sco%20%231%20100%25.htm");
  assert.equal(diskSitePath("c:\\a\\\\b\\"), "disk/C/a/b");
  assert.equal(diskSitePath("\\\\server\\share\\x.htm"), null);
  assert.equal(diskSitePath("fakepath\\x.htm"), null);
  assert.equal(diskPathOf("disk/C/fakepath/test%20sco%20%231%20100%25.htm"), "C:\\fakepath\\test sco #1 100%.htm");
  assert.equal(diskPathOf("disk/c/a/b.htm"), "C:\\a\\b.htm");
  for (const bad of ["disk/C/", "disk/CD/x", "TestSuite/main.htm", "disk/C/a/../b", "disk/C/a/./b", "disk/C/a//b", "disk/C/a%5Cb", "disk/C/%E0%A4%A"]) {
    assert.equal(diskPathOf(bad), null, bad);
  }
});

test("a picked file goes on the disk with its folders, and the worker's site path serves its bytes", () => {
  reinitializeClasses();
  const jvm = createJvm(quietHost());
  const bytes = new TextEncoder().encode("<html>sco</html>");
  assert.equal(jvm.readFile(`${PICKED}\\sco.htm`), null);
  assert.equal(jvm.serveDisk("disk/C/fakepath/sco.htm"), null);
  jvm.placeFile(`${PICKED}\\sco.htm`, bytes);
  assert.deepEqual(jvm.readFile(`${PICKED}\\sco.htm`), bytes);
  assert.deepEqual(jvm.readFile("c:\\FAKEPATH\\SCO.HTM"), bytes, "the disk is blind to case, as Windows is");
  assert.deepEqual(jvm.serveDisk(jvm.diskSitePath(`${PICKED}\\sco.htm`)!), bytes);
  // A second pick of the same name replaces the first, as a file written again does.
  jvm.placeFile(`${PICKED}\\sco.htm`, new TextEncoder().encode("x"));
  assert.equal(new TextDecoder().decode(jvm.readFile(`${PICKED}\\sco.htm`)!), "x");
  // Deeper folders are made; a big file is read whole, past one read's 64 KiB.
  const big = new Uint8Array(200000).map((_, i) => i % 251);
  jvm.placeFile("C:\\courses\\one\\big.bin", big);
  assert.deepEqual(jvm.serveDisk("disk/C/courses/one/big.bin"), big);
  // A folder, a missing file, a path the disk will not model, and a site path naming no file serve nothing.
  assert.equal(jvm.readFile("C:\\courses\\one"), null);
  assert.equal(jvm.readFile("C:\\courses\\one\\none.htm"), null);
  assert.equal(jvm.readFile("\\\\server\\share\\x.htm"), null);
  assert.equal(jvm.serveDisk("disk/C/a/../b"), null);
  assert.throws(() => jvm.placeFile("sco.htm", bytes), /not a file path in a folder: sco\.htm/);
  assert.throws(() => jvm.placeFile("C:\\sco.htm", bytes), /not a file path in a folder/);
});

test("the host's zone is Java's own when Java knows it, and otherwise a custom zone at the clock's offset", () => {
  for (const id of ["Asia/Singapore", "America/New_York", "UTC", ...Intl.supportedValuesOf("timeZone")]) assert.equal(javaZone(id, 300), id);
  assert.equal(javaZone("Etc/Unknown", 0), "GMT");
  assert.equal(javaZone(undefined, 0), "GMT");
  assert.equal(javaZone("Not/AZone", 300), "GMT-05:00");
  assert.equal(javaZone("Not/AZone", -345), "GMT+05:45");
  assert.equal(javaZone("Not/AZone", -765), "GMT+12:45");
  assert.equal(javaZone("Not/AZone", 30), "GMT-00:30");
});
