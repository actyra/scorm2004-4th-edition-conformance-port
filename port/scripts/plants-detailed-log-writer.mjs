// Writes oracle/plants/detailed-log-writer.json, run against test/detailed-log-writer.test.ts, and
// oracle/plants/detailed-log-writer-faults.json, run against test/detailed-log-writer-faults.test.ts: hand
// plants for every DetailedLogWriter member (each branch test inverted, each write, flush, close and state
// change dropped, each printed text changed, the resume and park points of the writer loop), the thread
// host (src/java/threads.ts) and printStackTrace. Two equivalents were planted, run and missed before their
// reasons were written. Run from port/: node scripts/plants-detailed-log-writer.mjs
import { writeFileSync } from "node:fs";
const F = "src/org/adl/logging/DetailedLogWriter.ts";
const T = "src/java/threads.ts";
const p = (name, from, to, file = F) => ({ name, file, from, to });
const replay = [
  p("init(S): thread test inverted", "    deref(this.mLogger).entering(\"DetailedLogWriter\", \"DetailedLogWriter(S)\");\n    if (DetailedLogWriter.DetailedLogWriterThread === null) {", "    deref(this.mLogger).entering(\"DetailedLogWriter\", \"DetailedLogWriter(S)\");\n    if (DetailedLogWriter.DetailedLogWriterThread !== null) {"),
  p("init(S): a null name is not dereferenced", "      if (!(deref(string) === \"\")) {", "      if (!(string === \"\")) {"),
  p("init(S): empty-name test inverted", "      if (!(deref(string) === \"\")) {", "      if (deref(string) === \"\") {"),
  p("init(S): the second constructor queues type 1, not 7", "addMessage(LogMessage.new$IS(7, string));", "addMessage(LogMessage.new$IS(1, string));"),
  p("init(S): the second constructor queues nothing", "      deref(DetailedLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(7, string));\n", ""),
  p("init(S): thread started before the file is opened", "      if (!(deref(string) === \"\")) {\n        this.initializeDetailedFile(string);\n      }\n      DetailedLogWriter.DetailedLogWriterThread.start();", "      DetailedLogWriter.DetailedLogWriterThread.start();\n      if (!(deref(string) === \"\")) {\n        this.initializeDetailedFile(string);\n      }"),
  p("init(S): info text changed", "    if (DetailedLogWriter.DetailedLogWriterThread === null) {\n      deref(this.mLogger).info(\"Starting DetailedLogWriterThread\", at(\"<init>\"));\n      DetailedLogWriter.DetailedLogWriterThread = JavaRunnableThread.new$RunnableS(this, \"DetailedLogWriter\");\n      if", "    if (DetailedLogWriter.DetailedLogWriterThread === null) {\n      deref(this.mLogger).info(\"Starting DetailedLogWriter thread\", at(\"<init>\"));\n      DetailedLogWriter.DetailedLogWriterThread = JavaRunnableThread.new$RunnableS(this, \"DetailedLogWriter\");\n      if"),
  p("init(S): thread named differently", "      DetailedLogWriter.DetailedLogWriterThread = JavaRunnableThread.new$RunnableS(this, \"DetailedLogWriter\");\n      if", "      DetailedLogWriter.DetailedLogWriterThread = JavaRunnableThread.new$RunnableS(this, \"DetailedLogWriterThread\");\n      if"),
  p("init(OSW): the writer is not stored", "      deref(this.mLogFile)[this.mCurrentLogWriter] = outputStreamWriter;\n", ""),
  p("init(OSW): thread test inverted", "    deref(this.mLogger).entering(\"DetailedLogWriter\", \"DetailedLogWriter(OSW)\");\n    if (DetailedLogWriter.DetailedLogWriterThread === null) {", "    deref(this.mLogger).entering(\"DetailedLogWriter\", \"DetailedLogWriter(OSW)\");\n    if (DetailedLogWriter.DetailedLogWriterThread !== null) {"),
  p("init(OSW): exiting source changed", "    deref(this.mLogger).exiting(\"DetailedLogWriter\", \"DetailedLogWriter(OSW)\");", "    deref(this.mLogger).exiting(\"DetailedLogWriter\", \"DetailedLogWriter(S)\");"),
  p("addClosing: no flush", "        deref(deref(this.mLogFile)[this.mCurrentLogWriter]).write$S(deref(this.mLogMsgProc).endFile());\n        deref(deref(this.mLogFile)[this.mCurrentLogWriter]).flush();\n", "        deref(deref(this.mLogFile)[this.mCurrentLogWriter]).write$S(deref(this.mLogMsgProc).endFile());\n"),
  p("addClosing: writes the header instead of the closing", "write$S(deref(this.mLogMsgProc).endFile());", "write$S(deref(this.mLogMsgProc).prepareFile());"),
  p("addClosing: IOException println text", "        System.out.println(\"IOException occurred in DetailedLogWriter.addClosing():\" + e);", "        System.out.println(\"IOException occurred in DetailedLogWriter.addClosing(): \" + e);"),
  p("addClosing: IOException handler logs nothing", "        deref(this.mLogger).severe(\"IOException occurred in DetailedLogWriter.addClosing():\" + e, at(\"addClosing\"));\n", ""),
  p("closeFile: the second writer test inverted", "      if (this.mCurrentLogWriter === 1) {", "      if (this.mCurrentLogWriter === 0) {"),
  p("closeFile: stays on the second writer", "        deref(this.mLogFile)[this.mCurrentLogWriter] = null;\n        this.mCurrentLogWriter = 0;\n", "        deref(this.mLogFile)[this.mCurrentLogWriter] = null;\n"),
  p("closeFile: the first slot is kept", "      } else {\n        deref(this.mLogFile)[this.mCurrentLogWriter] = null;\n      }\n    } catch ($e) {", "      } else {\n      }\n    } catch ($e) {"),
  p("closeFile: no close", "        deref(deref(this.mLogFile)[this.mCurrentLogWriter]).close();\n", ""),
  p("closeFile: info source changed", "closing file: \" + this.mDetailedFileName, at(\"closeFile\"));", "closing file: \" + this.mDetailedFileName, at(\"addClosing\"));"),
  p("initializeDetailedFile: the name is not stored", "    this.mDetailedFileName = string;\n", ""),
  p("initializeDetailedFile: no header", "      this.prepareFile();\n", ""),
  p("initializeDetailedFile: IOException does not stop the writer", "        e.printStackTrace();\n        this.mTestIsRunning = false;\n      } else {\n        deref(this.mLogger).severe(\"Exception occurred in DetailedLogWriter.initializeDetailedFile():\"", "        e.printStackTrace();\n      } else {\n        deref(this.mLogger).severe(\"Exception occurred in DetailedLogWriter.initializeDetailedFile():\""),
  p("initializeDetailedFile: other Exception does not stop the writer", "        System.out.println(\"Exception occurred in DetailedLogWriter.initializeDetailedFile():\" + e);\n        e.printStackTrace();\n        this.mTestIsRunning = false;\n", "        System.out.println(\"Exception occurred in DetailedLogWriter.initializeDetailedFile():\" + e);\n        e.printStackTrace();\n"),
  p("initializeDetailedFile: IOException println text", "        System.out.println(\"IOException occurred in DetailedLogWriter.initializeDetailedFile(): \" + e);", "        System.out.println(\"IOException occurred in DetailedLogWriter.initializeDetailedFile():\" + e);"),
  p("initializeDetailedFile: returns the argument", "    return this.mDetailedFileName;", "    return string;"),
  p("initializeSubLog: no switch to the second writer", "    if (this.mCurrentLogWriter === 0) {\n      this.mCurrentLogWriter = 1;\n    }\n", ""),
  p("isRunning: always true", "    return this.mTestIsRunning;", "    return true;"),
  p("run: entering not logged", "    deref(this.mLogger).entering(\"DetailedLogWriter\", \"run()\");\n", ""),
  p("loop: type 8 written as a message", "            if (n !== 7 && n !== 8) {", "            if (n !== 7) {"),
  p("loop: a message with no log open is written", "              if (deref(this.mLogFile)[this.mCurrentLogWriter] === null) continue;\n", ""),
  p("loop: no flush after a message", "              deref(deref(this.mLogFile)[this.mCurrentLogWriter]).write$S(deref(this.mLogMsgProc).formatMessage(logMessage));\n              deref(deref(this.mLogFile)[this.mCurrentLogWriter]).flush();\n", "              deref(deref(this.mLogFile)[this.mCurrentLogWriter]).write$S(deref(this.mLogMsgProc).formatMessage(logMessage));\n"),
  p("loop: type 8 closes without the closing", "              this.addClosing();\n              this.closeFile();\n              continue;", "              this.closeFile();\n              continue;"),
  p("loop: type 7 opens in the current writer", "            this.initializeSubLog(string);", "            this.initializeDetailedFile(string);"),
  p("loop: inner IOException println text", "              System.out.println(\"An IOException occurred in DetailedLogWriter.run() inner catch: \" + e", "              System.out.println(\"An IOException occurred in DetailedLogWriter.run() inner catch:\" + e"),
  p("loop: inner Exception println text", "              System.out.println(\"An Exception occurred in DetailedLogWriter.run() inner catch:\" + e", "              System.out.println(\"An Exception occurred in DetailedLogWriter.run() inner catch: \" + e"),
  p("loop: inner handler reports the text before the message's", "          string = deref(logMessage).getMessageText();\n", "          string = \"\";\n"),
  p("loop: a resume tests mTestIsRunning", "    while (resuming || this.mTestIsRunning) {", "    while (this.mTestIsRunning) {"),
  p("loop: drain leaves the loop when the queue is empty", "        parkCurrentJavaThread(() => this.loop(true));\n        return;\n", "        this.mTestIsRunning = false;\n        break;\n"),
  p("loop: outer catch does not stop", "        e.printStackTrace();\n        this.mTestIsRunning = false;\n      }\n    }\n    try {", "        e.printStackTrace();\n        resuming = false;\n        return;\n      }\n    }\n    try {"),
  p("loop: outer catch println text", "        System.out.println(\"Exception in DetailedLogWriter.run() outer catch:\" + e);", "        System.out.println(\"Exception in DetailedLogWriter.run() outer catch: \" + e);"),
  p("loop: no flush after the loop", "    try {\n      deref(deref(this.mLogFile)[this.mCurrentLogWriter]).flush();\n    } catch ($e) {\n      caught($e, \"Exception\");", "    try {\n    } catch ($e) {\n      caught($e, \"Exception\");"),
  p("loop: flush handler arms swapped", "        System.out.println(\"IOException occurred in DetailedLogWriter.run() when attempting to flush after stopping thread\");", "        System.out.println(\"Exception occurred in DetailedLogWriter.run() when attempting to flush after stopping thread\");"),
  p("loop: flush Exception handler prints nothing", "        System.out.println(\"Exception occurred in DetailedLogWriter.run() when attempting to flush after stopping thread\");\n", ""),
  p("loop: no closing after the loop", "      if (deref(this.mLogFile)[this.mCurrentLogWriter] !== null) {\n        this.addClosing();\n        this.closeFile();\n      }\n    }\n    deref(this.mLogger).exiting(\"DetailedLogWriter\", \"run()\");", "    }\n    deref(this.mLogger).exiting(\"DetailedLogWriter\", \"run()\");"),
  p("loop: exiting not logged", "    deref(this.mLogger).exiting(\"DetailedLogWriter\", \"run()\");\n", ""),
  p("loop: severe source is loop", "\"Exception in DetailedLogWriter.run() outer catch:\" + e, at(\"run\"));", "\"Exception in DetailedLogWriter.run() outer catch:\" + e, at(\"loop\"));"),
  p("stopLogWritingThread: does not clear mTestIsRunning", "    this.mTestIsRunning = false;\n    deref(this.mLogger).info(\"stopping DetailedLogWriter Thread\"", "    deref(this.mLogger).info(\"stopping DetailedLogWriter Thread\""),
  p("prepareFile: no flush", "      deref(deref(this.mLogFile)[this.mCurrentLogWriter]).write$S(deref(this.mLogMsgProc).prepareFile());\n      deref(deref(this.mLogFile)[this.mCurrentLogWriter]).flush();\n", "      deref(deref(this.mLogFile)[this.mCurrentLogWriter]).write$S(deref(this.mLogMsgProc).prepareFile());\n"),
  p("fields: the processor is not Detailed", "    this.mLogMsgProc = XMLLogMessageProcessor.new$S(\"Detailed\");", "    this.mLogMsgProc = XMLLogMessageProcessor.new$S(\"Summary\");"),
  p("fields: mTestIsRunning starts false", "    this.mTestIsRunning = true;", "    this.mTestIsRunning = false;"),
  p("$clinit: the thread is kept between loaders", "    DetailedLogWriter.DetailedLogWriterThread = null;\n  }", "  }"),
  p("threads: start runs inside the caller", "    hostSchedule(() => this.runAs(task));", "    this.runAs(task);", T),
  p("threads: the current thread is not set while a task runs", "    current = this;\n", "", T),
  p("threads: a notify wakes the parked thread twice", "      onJavaNotify(monitor, null);\n", "", T),
];
const faults = [
  p("prepareFile: IOException does not stop the writer", "        e.printStackTrace();\n        this.mTestIsRunning = false;\n        // Dead in the original: prepareFile()", "        e.printStackTrace();\n        // Dead in the original: prepareFile()"),
  p("prepareFile: IOException println text", "        System.out.println(\"IOException occurred in DetailedLogWriter.prepareFile():\" + e);", "        System.out.println(\"IOException occurred in DetailedLogWriter.prepareFile(): \" + e);"),
  p("prepareFile: IOException handler prints no trace", "        System.out.println(\"IOException occurred in DetailedLogWriter.prepareFile():\" + e);\n        e.printStackTrace();\n", "        System.out.println(\"IOException occurred in DetailedLogWriter.prepareFile():\" + e);\n"),
  p("closeFile: IOException println text", "        System.out.println(\"IOException occurred in DetailedLogWriter.closeFile():\" + e);", "        System.out.println(\"IOException occurred in DetailedLogWriter.closeFile(): \" + e);"),
  p("closeFile: the slot cleared before the close", "      if (deref(this.mLogFile)[this.mCurrentLogWriter] !== null) {\n        deref(deref(this.mLogFile)[this.mCurrentLogWriter]).close();\n      }\n      if (this.mCurrentLogWriter === 1) {\n        deref(this.mLogFile)[this.mCurrentLogWriter] = null;\n        this.mCurrentLogWriter = 0;", "      const w = deref(this.mLogFile)[this.mCurrentLogWriter];\n      if (this.mCurrentLogWriter === 1) {\n        deref(this.mLogFile)[this.mCurrentLogWriter] = null;\n        this.mCurrentLogWriter = 0;\n      }\n      if (w !== null) w.close();\n      if (false) {\n        deref(this.mLogFile)[this.mCurrentLogWriter] = null;\n        this.mCurrentLogWriter = 0;"),
  p("printStackTrace: prints nothing", "    System.err.println(this.toString());", "", "src/java/runtime.ts"),
  p("threads: an exception leaving run() is not reported", "      System.err.print(`Exception in thread \"${this.name}\" `);\n", "", T),
  p("threads: a null name is accepted", "    if (name === null) throwJava(\"NullPointerException\", \"name cannot be null\");\n", "", T),
];
const EQUIV = {
  "initializeDetailedFile: returns the argument": "initializeDetailedFile sets mDetailedFileName to the argument before its try, and nothing it runs (the FileOutputStream, the OutputStreamWriter, prepareFile, the handlers) writes the field again, so the returned field and the argument are the same string. Planted and run: missed.",
  "threads: a notify wakes the parked thread twice": "The waker stays registered after it fires, but ADLMessageCollection calls notify() only while mLogWriterIsWaiting is set, and only the writer sets it, in the hasMessages() call that makes it park again, which registers a new waker for the same queue in place of the old one. So the old waker is never called a second time. Planted and run: missed.",
};
const kept = replay.filter((x) => !(x.name in EQUIV));
if (kept.length !== replay.length - 2) throw new Error("equivalents not found");
writeFileSync("oracle/plants/detailed-log-writer.json", JSON.stringify({ plants: kept, equivalent: Object.entries(EQUIV).map(([name, reason]) => ({ name, reason })) }, null, 2) + "\n");
writeFileSync("oracle/plants/detailed-log-writer-faults.json", JSON.stringify({ plants: faults }, null, 2) + "\n");
console.log(replay.length, faults.length);
