/**
 * LmsDetailedLogWriter's handler that only a failing disk reaches: closeFile()'s IOException arm. On the JVM
 * the close of an open log file fails only when the disk or share does, and the close of a closed one
 * returns at once, so no scenario can record it (detailed-log-writer-faults.test.ts does the same for
 * DetailedLogWriter). A host file system that fails on demand stands in for the disk, and what is checked is
 * that the handler the original runs is the one that runs: its System.out text, and the state it leaves.
 *
 * Also what the call golden leaves out: System.err, where run()'s inner and outer catches print the
 * exception (printStackTrace: its toString() and no frames, as in detailed-log-writer-faults.test.ts). The
 * writer thread is driven here by running each task the host is handed.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { LmsDetailedLogWriter } from "../src/org/adl/logging/LmsDetailedLogWriter.ts";
import { DetailedLogMessageCollection } from "../src/org/adl/logging/DetailedLogMessageCollection.ts";
import { LogMessage } from "../src/org/adl/util/LogMessage.ts";
import { reinitializeClasses } from "../src/java/classes.ts";
import { setHostFileSystem } from "../src/java/io.ts";
import { setHostExec } from "../src/java/process.ts";
import { setJavaProfile, throwJava } from "../src/java/runtime.ts";
import { setSystemErr, setSystemOut, setSystemProperty } from "../src/java/system.ts";
import { setHostSchedule } from "../src/java/threads.ts";
import { cmdEchoRunner } from "./lib/cmd-echo.ts";
import { MemoryFileSystem } from "./lib/memory-fs.ts";

const DIR = "C:\\logs";

/** A MemoryFileSystem whose closes throw IOException while the flag is set. */
class FailingFileSystem extends MemoryFileSystem {
  failCloses = false;
  override close(handle: number): void {
    if (this.failCloses) throwJava("IOException", "The specified network name is no longer available");
    super.close(handle);
  }
}

type State = { mCurrentLogWriter: number; mLogFile: unknown[]; mTestIsRunning: boolean };

test("closeFile: a close that fails runs the IOException handler and leaves the writer in its slot", () => {
  const fs = new FailingFileSystem([DIR]);
  let out = "";
  const tasks: (() => void)[] = [];
  setJavaProfile("8");
  setSystemProperty("os.name", "Windows 11");
  setHostExec(cmdEchoRunner(undefined));
  setHostFileSystem(fs);
  setSystemOut((t) => (out += t));
  setSystemErr(() => {});
  setHostSchedule((t) => tasks.push(t));
  reinitializeClasses();
  try {
    // An empty name: the thread is made and scheduled (never run here), and no file is opened.
    const d = LmsDetailedLogWriter.new$S("");
    assert.equal(tasks.length, 1);
    d.initializeSubLog(DIR + "\\a.xml");
    const st = d as unknown as State;
    const writer = st.mLogFile[0];
    assert.notEqual(writer, null);
    fs.failCloses = true;
    d.closeFile();
    assert.equal(out, "IOException occurred in LmsDetailedLogWriter.closeFile():java.io.IOException: The specified network name is no longer available\r\n");
    assert.equal(st.mCurrentLogWriter, 0);
    assert.equal(st.mLogFile[0], writer, "the writer stays in its slot, as after a close that succeeds");
    assert.equal(d.isRunning(), true, "closeFile's handler does not stop the writer");
  } finally {
    setSystemOut(() => {});
    setSystemErr(() => {});
    setHostSchedule(null);
    setHostFileSystem(null);
    setSystemProperty("os.name", null);
    setJavaProfile("6");
  }
});

test("run(): the inner and outer catches print the exception on System.err, which the call golden does not record", () => {
  const fs = new FailingFileSystem([DIR]);
  let err = "";
  const tasks: (() => void)[] = [];
  const drain = (): void => {
    while (tasks.length > 0) tasks.shift()!();
  };
  setJavaProfile("8");
  setSystemProperty("os.name", "Windows 11");
  setHostExec(cmdEchoRunner(undefined));
  setHostFileSystem(fs);
  setSystemOut(() => {});
  setSystemErr((t) => (err += t));
  setHostSchedule((t) => tasks.push(t));
  reinitializeClasses();
  try {
    const add = (type: number, text: string | null): void => {
      DetailedLogMessageCollection.getInstance()!.addMessage(type === -1 ? null : LogMessage.new$IS(type, text));
      drain();
    };
    LmsDetailedLogWriter.new$S("");
    drain();
    assert.equal(err, "");
    add(1, "no log open");
    assert.equal(err, "java.lang.NullPointerException\r\n", "the inner catch's Exception arm");
    add(7, DIR + "\\a.xml");
    add(8, "close");
    add(1, "to the closed writer");
    assert.equal(err, "java.lang.NullPointerException\r\njava.io.IOException: Stream closed\r\n", "the inner catch's IOException arm");
    add(-1, null);
    assert.equal(err, "java.lang.NullPointerException\r\njava.io.IOException: Stream closed\r\njava.lang.NullPointerException\r\n", "the outer catch; the flush's catches print no trace");
  } finally {
    setSystemOut(() => {});
    setSystemErr(() => {});
    setHostSchedule(null);
    setHostFileSystem(null);
    setSystemProperty("os.name", null);
    setJavaProfile("6");
  }
});
