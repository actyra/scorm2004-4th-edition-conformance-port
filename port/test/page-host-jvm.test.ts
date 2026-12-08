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
import { createJvm } from "../web/host/jvm.ts";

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
  const jvm = createJvm();
  assert.throws(() => jvm.createApplet("org.adl.testsuite.contentpackage.ContentPackageDriver", fakeWindow()), /is not ported/);
  assert.deepEqual(jvm.made, []);
});
