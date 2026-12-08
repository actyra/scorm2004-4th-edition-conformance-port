/**
 * LogConfig.configure's IOException handler around the properties read, which only a failing disk reaches.
 * The oracle cannot record it: opening adllog.properties fails only with FileNotFoundException (recorded in
 * oracle/golden/log-config.json: no folder, no file), and on the JVM a read or close of a file it has just
 * opened fails only when the disk or share does, which no scenario can arrange. So a host file system that
 * fails on demand stands in for the disk, as in summary-log-writer-faults.test.ts, and what is checked is
 * that the handler the original runs is the one that runs (its System.out text) and what configure goes on
 * to do with the flags read before the failure: none when the read fails, all of them when only the close
 * does (javap: the close is the last call inside the try, after the 24 getProperty calls).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { LogConfig } from "../src/org/adl/util/debug/LogConfig.ts";
import { setHostFileSystem } from "../src/java/io.ts";
import { Level, Logger, forgetFileHandlerLocks } from "../src/java/logging.ts";
import { throwJava } from "../src/java/runtime.ts";
import { setSystemOut, setSystemProperty } from "../src/java/system.ts";
import { MemoryFileSystem } from "./lib/memory-fs.ts";

const HOME = "C:\\TS";
const NAMES = ["testsuite", "sequencer", "samplerte", "validator", "datamodel", "misc"];

/** A MemoryFileSystem whose reads, or closes, throw IOException while the flag is set. */
class FailingFileSystem extends MemoryFileSystem {
  failReads = false;
  failCloses = false;
  override read(handle: number, max: number): Uint8Array {
    if (this.failReads) throwJava("IOException", "The specified network name is no longer available");
    return super.read(handle, max);
  }
  override close(handle: number): void {
    if (this.failCloses) throwJava("IOException", "The specified network name is no longer available");
    super.close(handle);
  }
}

/** adllog.properties with every console switch on (ADLSimpleFormatter) and every file switch off. */
function propsText(): string {
  return NAMES.map((n) => [`org.adl.util.debug.print.console.${n}=true`, `org.adl.util.debug.timestamp.console.${n}=false`, `org.adl.util.debug.print.file.${n}=false`, `org.adl.util.debug.timestamp.file.${n}=false`].join("\n")).join("\n") + "\n";
}

/** Runs configure over a fresh file system with the fault set; returns System.out and each logger's handler classes. */
function run(fault: "read" | "close"): { out: string; handlers: string[][] } {
  const fs = new FailingFileSystem([HOME + "\\config"]);
  const opened = fs.openForWrite(HOME + "\\config\\adllog.properties");
  if (!("handle" in opened)) throw new Error(opened.reason);
  fs.write(opened.handle, new TextEncoder().encode(propsText()));
  fs.close(opened.handle);
  let out = "";
  setHostFileSystem(fs);
  setSystemOut((t) => (out += t));
  // As the oracle's harness: readConfiguration reads nothing.
  setSystemProperty("java.util.logging.config.class", "java.lang.Object");
  forgetFileHandlerLocks();
  for (const n of NAMES) {
    const l = Logger.getLogger(`org.adl.util.debug.${n}`);
    for (const h of l.getHandlers()) l.removeHandler(h);
    l.setLevel(Level.ALL);
  }
  try {
    const c = LogConfig.new$();
    if (fault === "read") fs.failReads = true;
    else fs.failCloses = true;
    c.configure(HOME, false);
    const handlers = NAMES.map((n) => Logger.getLogger(`org.adl.util.debug.${n}`).getHandlers().map((h) => {
      const f = h.getFormatter();
      return `${(h.constructor as unknown as { $javaName: string }).$javaName} ${f === null ? null : (f.constructor as unknown as { $javaName: string }).$javaName}`;
    }).join(", "));
    return { out, handlers: [handlers] };
  } finally {
    setSystemOut(() => {});
    setHostFileSystem(null);
    setSystemProperty("java.util.logging.config.class", null);
  }
}

const FAILED = "IOException java.io.IOException: The specified network name is no longer available\r\n";

test("a read that fails runs the IOException handler, and every switch stays off", () => {
  const r = run("read");
  assert.equal(r.out, FAILED);
  assert.deepEqual(r.handlers, [["", "", "", "", "", ""]]);
});

test("a close that fails runs the IOException handler after every flag was read, so the switches still apply", () => {
  const r = run("close");
  assert.equal(r.out, FAILED);
  const console = "java.util.logging.ConsoleHandler org.adl.util.debug.ADLSimpleFormatter";
  assert.deepEqual(r.handlers, [[console, console, console, console, console, console]]);
});
