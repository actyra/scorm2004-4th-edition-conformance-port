/**
 * SummaryLogWriter's closeFile() handler, which only a failing disk reaches. The oracle cannot record it: on
 * the JVM the close of a freshly opened summary file fails only when the disk or share does, which no
 * scenario can arrange. So a host file system that fails on demand stands in for the disk, as in
 * detailed-log-writer-faults.test.ts, and what is checked is that the handler the original runs is the one
 * that runs: its System.out text, and that the writer stays usable as Java leaves it.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { SummaryLogWriter } from "../src/org/adl/logging/SummaryLogWriter.ts";
import "../src/org/adl/logging/SummaryLogMessageCollection.ts";
import { reinitializeClasses } from "../src/java/classes.ts";
import { JavaFileOutputStream, JavaOutputStreamWriter, setHostFileSystem } from "../src/java/io.ts";
import { Logger } from "../src/java/logging.ts";
import { setHostExec } from "../src/java/process.ts";
import { setJavaProfile, throwJava } from "../src/java/runtime.ts";
import { setSystemOut, setSystemProperty } from "../src/java/system.ts";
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

test("closeFile: a close that fails runs the IOException handler", () => {
  const fs = new FailingFileSystem([DIR]);
  let out = "";
  setJavaProfile("8");
  setSystemProperty("os.name", "Windows 11");
  setHostExec(cmdEchoRunner(undefined));
  setHostFileSystem(fs);
  setSystemOut((t) => (out += t));
  reinitializeClasses();
  const records: string[] = [];
  const prevSink = Logger.recordSink;
  Logger.recordSink = (r) => {
    records.push(`${r.getLevel().getName()} ${r.getMessage()}`);
  };
  try {
    // A writer with no thread of its own, given a summary file the way createSummaryLogFile opens one.
    const w = SummaryLogWriter.new$();
    const fw = JavaOutputStreamWriter.new$OS(JavaFileOutputStream.new$S(DIR + "\\s.xml"), "UTF-16");
    (w as unknown as { fw: JavaOutputStreamWriter }).fw = fw;
    fw.write$S("<logmessages>");
    fs.failCloses = true;
    (w as unknown as { closeFile(): void }).closeFile();
    assert.equal(out, "IOException occurred in SummaryLogWriter.closeFile():java.io.IOException: The specified network name is no longer available\r\n");
    assert.deepEqual(records, ["SEVERE IOException occurred in SummaryLogWriter.closeFile():java.io.IOException: The specified network name is no longer available"]);
    assert.equal(SummaryLogWriter.isLogFileCreated(), false, "the handler leaves the static flag alone");
  } finally {
    Logger.recordSink = prevSink;
    setSystemOut(() => {});
    setHostFileSystem(null);
    setSystemProperty("os.name", null);
    setJavaProfile("6");
  }
});
