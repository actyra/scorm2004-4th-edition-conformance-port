/**
 * DetailedLogWriter's handlers that only a failing disk reaches, and the thread host contract its writer
 * thread relies on (src/java/threads.ts). The oracle cannot record these: on the JVM a write or close of a
 * freshly opened log file fails only when the disk or share does, which no scenario can arrange. So a host
 * file system that fails on demand stands in for the disk here (src/java/io.ts HostFileSystem: write and
 * close may throw a Java IOException), and what is checked is that the handler the original runs is the one
 * that runs: its System.out text, and the state it leaves (mTestIsRunning, the writer slot).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { DetailedLogWriter } from "../src/org/adl/logging/DetailedLogWriter.ts";
import "../src/org/adl/logging/DetailedLogMessageCollection.ts";
import { reinitializeClasses } from "../src/java/classes.ts";
import { setHostFileSystem } from "../src/java/io.ts";
import { setHostExec } from "../src/java/process.ts";
import { asJava, setJavaProfile, throwJava } from "../src/java/runtime.ts";
import { setSystemErr, setSystemOut, setSystemProperty } from "../src/java/system.ts";
import { JavaRunnableThread, currentJavaThreadName, parkCurrentJavaThread, setHostSchedule } from "../src/java/threads.ts";
import { cmdEchoRunner } from "./lib/cmd-echo.ts";
import { MemoryFileSystem } from "./lib/memory-fs.ts";

const DIR = "C:\\logs";

/** A MemoryFileSystem whose writes or closes throw IOException while the flag is set. */
class FailingFileSystem extends MemoryFileSystem {
  failWrites = false;
  failCloses = false;
  override write(handle: number, bytes: Uint8Array): void {
    if (this.failWrites) throwJava("IOException", "There is not enough space on the disk");
    super.write(handle, bytes);
  }
  override close(handle: number): void {
    if (this.failCloses) throwJava("IOException", "The specified network name is no longer available");
    super.close(handle);
  }
}

type State = { mCurrentLogWriter: number; mLogFile: unknown[]; mTestIsRunning: boolean };

/** Runs body with the failing file system, the test home read as in the replays, and System.out/err kept. */
function withHost(body: (fs: FailingFileSystem, out: () => string, err: () => string) => void): void {
  const fs = new FailingFileSystem([DIR]);
  let out = "";
  let err = "";
  setJavaProfile("8");
  setSystemProperty("os.name", "Windows 11");
  setHostExec(cmdEchoRunner(undefined));
  setHostFileSystem(fs);
  setSystemOut((t) => (out += t));
  setSystemErr((t) => (err += t));
  reinitializeClasses();
  try {
    body(fs, () => out, () => err);
  } finally {
    setSystemOut(() => {});
    setSystemErr(() => {});
    setHostFileSystem(null);
    setSystemProperty("os.name", null);
    setJavaProfile("6");
  }
}

test("prepareFile: a write that fails runs the IOException handler, which stops the writer", () => {
  withHost((fs, out, err) => {
    const d = DetailedLogWriter.new$();
    fs.failWrites = true;
    assert.equal(d.initializeDetailedFile(DIR + "\\a.xml"), DIR + "\\a.xml");
    assert.equal(out(), "IOException occurred in DetailedLogWriter.prepareFile():java.io.IOException: There is not enough space on the disk\r\n");
    assert.equal(err(), "java.io.IOException: There is not enough space on the disk\r\n", "printStackTrace: toString() on System.err, no frames");
    assert.equal(d.isRunning(), false);
    assert.notEqual((d as unknown as State).mLogFile[0], null, "the writer stays in its slot");
  });
});

test("closeFile: a close that fails runs the IOException handler and leaves the slot as it was", () => {
  withHost((fs, out) => {
    const d = DetailedLogWriter.new$();
    d.initializeSubLog(DIR + "\\sub.xml");
    fs.failCloses = true;
    d.closeFile();
    assert.equal(out(), "IOException occurred in DetailedLogWriter.closeFile():java.io.IOException: The specified network name is no longer available\r\n");
    const st = d as unknown as State;
    assert.equal(st.mCurrentLogWriter, 1, "the handler runs before the slot is cleared and the writer switched back");
    assert.notEqual(st.mLogFile[1], null);
    assert.equal(d.isRunning(), true, "closeFile's handler does not stop the writer");
    // The failed close left the OutputStreamWriter open but its FileOutputStream closed (Java marks it
    // closed before the native close): the closing that follows fails in the flush with "Stream Closed"
    // (jdk case fosClosed), and the file keeps only what was written before.
    const before = fs.files.get(DIR + "\\sub.xml")!.length;
    fs.failCloses = false;
    d.addClosing();
    assert.equal(out().split("\r\n")[1], "IOException occurred in DetailedLogWriter.addClosing():java.io.IOException: Stream Closed");
    assert.equal(fs.files.get(DIR + "\\sub.xml")!.length, before);
  });
});

test("a Java exception that leaves a thread's run() ends the thread as the JVM's default handler does", () => {
  let err = "";
  setSystemErr((t) => (err += t));
  const tasks: (() => void)[] = [];
  setHostSchedule((t) => tasks.push(t));
  try {
    const names: string[] = [];
    const t = JavaRunnableThread.new$RunnableS({ run: () => { names.push(currentJavaThreadName()); throwJava("IllegalStateException", "boom"); } }, "W");
    t.start();
    assert.deepEqual(names, [], "start() only schedules: run() never runs inside the caller");
    tasks.shift()!();
    assert.deepEqual(names, ["W"], "run() runs as the thread");
    assert.equal(currentJavaThreadName(), "main", "the thread ends and the caller is main again");
    assert.equal(err, "Exception in thread \"W\" java.lang.IllegalStateException: boom\r\n");
  } finally {
    setSystemErr(() => {});
    setHostSchedule(null);
  }
});

test("thread refusals: a null name, a second start, no host schedule, parking without a wait or on main", () => {
  assert.equal(asJava(catchIt(() => JavaRunnableThread.new$RunnableS(null, null)))!.toString(), "java.lang.NullPointerException: name cannot be null");
  assert.throws(() => JavaRunnableThread.new$RunnableS(null, "W").start(), /has not installed a schedule/);
  const tasks: (() => void)[] = [];
  setHostSchedule((t) => tasks.push(t));
  try {
    const t = JavaRunnableThread.new$RunnableS({ run: () => parkCurrentJavaThread(() => {}) }, "W");
    t.start();
    assert.throws(() => t.start(), /started thread W is not supported/);
    assert.throws(() => tasks.shift()!(), /parks without having waited/);
    assert.throws(() => parkCurrentJavaThread(() => {}), /main thread cannot park/);
    const idle = JavaRunnableThread.new$RunnableS(null, "idle");
    idle.start();
    tasks.shift()!();
  } finally {
    setHostSchedule(null);
  }
});

function catchIt(f: () => unknown): unknown {
  try {
    f();
  } catch (e) {
    return e;
  }
  throw new Error("expected a throw");
}
