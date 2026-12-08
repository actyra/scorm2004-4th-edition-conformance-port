// Writes oracle/plants/summary-log-writer.json, run against test/summary-log-writer.test.ts: plants for the
// statements of SummaryLogWriter and LmsSummaryLogWriter and for JSObject.getWindow, which this replay is
// the first to use; and oracle/plants/summary-log-writer-faults.json, run against
// test/summary-log-writer-faults.test.ts: closeFile()'s IOException handler, which only a failing disk reaches.
// Checks that every "from" occurs exactly once in its file. Equivalents are planted, run and missed before
// their reasons are written.
// Run from port/: node scripts/plants-summary-log-writer.mjs
import { readFileSync, writeFileSync } from "node:fs";
const R = String.raw;
const p = (file) => (name, from, to) => ({ name, file, from, to });
const s = p("src/org/adl/logging/SummaryLogWriter.ts");
const l = p("src/org/adl/logging/LmsSummaryLogWriter.ts");
const j = p("src/java/JSObject.ts");

const plants = [
  // SummaryLogWriter: statics and fields.
  s("clinit: file flag starts true", R`    SummaryLogWriter.mSummaryLogFileCreated = false;
    // Not in`, R`    SummaryLogWriter.mSummaryLogFileCreated = true;
    // Not in`),
  s("fields: detailed processor", R`XMLLogMessageProcessor.new$S("Summary")`, R`XMLLogMessageProcessor.new$S("Detailed")`),
  s("fields: not running", R`    this.mTestIsRunning = true;`, R`    this.mTestIsRunning = false;`),
  s("fields: no backlog", R`    this.backlog = JavaLinkedList.new$() as JavaLinkedList<LogMessage | null>;`, R`    this.backlog = null;`),
  // The constructor.
  s("ctor: no entering", R`    deref(this.mLogger).entering("SummaryLogWriter", "SummaryLogWriter()");
`, ""),
  s("ctor: no exiting", R`    deref(this.mLogger).exiting("SummaryLogWriter", "SummaryLogWriter()");
`, ""),
  s("ctor: no start log", R`      deref(this.mLogger).info("Starting SummaryLogWriterThread", at("<init>"));
`, ""),
  s("ctor: thread every time", R`    if (SummaryLogWriter.mSummaryLogWriterThread === null) {
      deref(this.mLogger).info("Starting SummaryLogWriterThread"`, R`    if (true) {
      deref(this.mLogger).info("Starting SummaryLogWriterThread"`),
  s("ctor: thread named Lms", R`JavaRunnableThread.new$RunnableS(this, "SummaryLogWriter")`, R`JavaRunnableThread.new$RunnableS(this, "LmsSummaryLogWriter")`),
  s("ctor: another applet", R`AppletList.getApplet("logInterface")`, R`AppletList.getApplet("APIImplementation")`),
  s("ctor: no window", R`      this.mJsroot = JSObject.getWindow(applet);
`, ""),
  s("ctor: no formatter", R`      this.mf = HTMLMessageFormatter.new$();
      this.mLfg`, R`      this.mLfg`),
  s("ctor: generator not kept", R`      this.mLfg = logFileGenerator;
`, ""),
  s("ctor: generator kept outside the test", R`      this.mLfg = logFileGenerator;
    }`, R`    }
    this.mLfg = logFileGenerator;`),
  // run().
  s("run: no entering", R`    deref(this.mLogger).entering("SummaryLogWriter", "run()");
`, ""),
  s("run: no formatter made", R`    if (this.mf === null) {
      this.mf = HTMLMessageFormatter.new$();
    }
    this.loop(null);`, R`    this.loop(null);`),
  s("loop: locals not held", R`      let { logMessage, string, n } = resuming ?? {`, R`      let { logMessage, string, n } = null ?? {`),
  s("loop: text starts empty-null", R`string: "" as string | null, n: -1 }`, R`string: null as string | null, n: -1 }`),
  s("loop: no HTML formatting", R`          string = deref(this.mf).formatMessage(logMessage);
`, ""),
  s("loop: type 7 ignored", R`            if (n === 7) {
              this.createSummaryLogFile`, R`            if (n === 70) {
              this.createSummaryLogFile`),
  s("loop: type 7 with the message type", R`this.createSummaryLogFile(deref(logMessage).getMessageText());`, R`this.createSummaryLogFile(String(n));`),
  s("loop: type 7 also to the page", R`              this.createSummaryLogFile(deref(logMessage).getMessageText());
              continue;`, R`              this.createSummaryLogFile(deref(logMessage).getMessageText());`),
  s("loop: no ENDLOG log", R`            deref(this.mLogger).finest("ENDLOG message received in SummaryLogWriter.run()", at("run"));
`, ""),
  s("loop: type 8 does not stop", R`            this.stopLogWritingThread();
            continue block2;`, R`            continue block2;`),
  s("loop: type 8 keeps reading", R`            this.stopLogWritingThread();
            continue block2;`, R`            this.stopLogWritingThread();
            continue;`),
  s("loop: page gets the message text", R`          objectArray[1] = string;`, R`          objectArray[1] = deref(logMessage).getMessageText();`),
  s("loop: page type off by one", R`          objectArray[0] = String(deref(logMessage).getMessageType());`, R`          objectArray[0] = String(deref(logMessage).getMessageType() + 1);`),
  s("loop: another page function", R`.call("writeLogEntry", objectArray)`, R`.call("writeLog", objectArray)`),
  s("loop: no page", R`          deref(this.mJsroot).call("writeLogEntry", objectArray);
`, ""),
  s("loop: page null-safe", R`          deref(this.mJsroot).call("writeLogEntry", objectArray);`, R`          this.mJsroot?.call("writeLogEntry", objectArray);`),
  s("loop: file flag ignored", R`          if (SummaryLogWriter.mSummaryLogFileCreated) {
            this.writeToFile`, R`          if (this.fw !== null) {
            this.writeToFile`),
  s("loop: no backlog", R`          deref(this.backlog).add(logMessage);
`, ""),
  s("loop: both file and backlog", R`            this.writeToFile(logMessage);
            continue;`, R`            this.writeToFile(logMessage);`),
  s("handler: first line text", R`System.out.println("NullPointerException in SummaryLogWriter.run():\n" + e);`, R`System.out.println("NullPointerException in SummaryLogWriter.run(): " + e);`),
  s("handler: msgText from the message", R`"msgText is:" + javaValueOf(string)`, R`"msgText is:" + javaValueOf(deref(logMessage).getMessageText())`),
  s("handler: null message tolerated", R`"\nmsgType is:" + String(deref(logMessage).getMessageType()));`, R`"\nmsgType is:" + String(logMessage?.getMessageType()));`),
  s("handler: no severe", R`        deref(this.mLogger).severe("NullPointerException in SummaryLogWriter.run()\nmsgType is: "`, R`        deref(this.mLogger).fine("NullPointerException in SummaryLogWriter.run()\nmsgType is: "`),
  s("handler: keeps running", R`        this.mTestIsRunning = false;
      }
    }
    this.addClosing();`, R`      }
    }
    this.addClosing();`),
  s("after loop: no closing", R`    this.addClosing();
    this.closeFile();
    deref(this.mLogger).exiting("SummaryLogWriter", "run()");`, R`    this.closeFile();
    deref(this.mLogger).exiting("SummaryLogWriter", "run()");`),
  s("after loop: no close", R`    this.addClosing();
    this.closeFile();
    deref(this.mLogger).exiting("SummaryLogWriter", "run()");`, R`    this.addClosing();
    deref(this.mLogger).exiting("SummaryLogWriter", "run()");`),
  s("after loop: no exiting", R`    deref(this.mLogger).exiting("SummaryLogWriter", "run()");
`, ""),
  // The other methods.
  s("stop: still running", R`  protected stopLogWritingThread(): void {
    this.mTestIsRunning = false;`, R`  protected stopLogWritingThread(): void {`),
  s("stop: no log", R`    deref(this.mLogger).info("stopping SummaryLogWriter Thread", at("stopLogWritingThread"));
`, ""),
  s("writeToFile: no flush", R`      deref(this.fw).write$S(string);
      deref(this.fw).flush();`, R`      deref(this.fw).write$S(string);`),
  s("writeToFile: no severe", R`      deref(this.mLogger).severe("IOException in SummaryLogWriter.writeToFile():\n" + e, at("writeToFile"));
`, ""),
  s("writeToFile: no println", R`      System.out.println("IOException in SummaryLogWriter.writeToFile():\n" + e);
`, ""),
  s("create: detailed name", R`getLogName("LMS", string, false)`, R`getLogName("LMS", string, true)`),
  s("create: SCO name", R`getLogName("LMS", string, false)`, R`getLogName("SCO", string, false)`),
  s("create: no header", R`      deref(this.fw).write$S(deref(this.mLogMsgProc).prepareFile());
`, ""),
  s("create: whole backlog", R`i < deref(this.backlog).size() + 1;`, R`deref(this.backlog).size() > 0;`),
  s("create: backlog bound without + 1", R`i < deref(this.backlog).size() + 1;`, R`i < deref(this.backlog).size();`),
  s("create: backlog kept", R`      this.backlog = null;
`, ""),
  s("create: flag not set", R`      SummaryLogWriter.mSummaryLogFileCreated = true;
`, ""),
  s("create: no severe", R`      deref(this.mLogger).severe("IOException in SummaryLogWriter.createSummaryLogFile():\n" + e, at("createSummaryLogFile"));
`, ""),
  s("create: no println", R`      System.out.println("IOException in SummaryLogWriter.createSummaryLogFile():\n" + e);
`, ""),
  s("create: flag set on failure", R`      System.out.println("IOException in SummaryLogWriter.createSummaryLogFile():\n" + e);`, R`      System.out.println("IOException in SummaryLogWriter.createSummaryLogFile():\n" + e);
      SummaryLogWriter.mSummaryLogFileCreated = true;`),
  s("addClosing: no entering", R`    deref(this.mLogger).entering("SummaryLogWriter", "addClosing()");
`, ""),
  s("addClosing: no closing written", R`        this.fw.write$S(deref(this.mLogMsgProc).endFile());
`, ""),
  s("addClosing: no flush", R`        this.fw.write$S(deref(this.mLogMsgProc).endFile());
        this.fw.flush();`, R`        this.fw.write$S(deref(this.mLogMsgProc).endFile());`),
  s("addClosing: no severe", R`        deref(this.mLogger).severe("IOException occurred in SummaryLogWriter.addClosing():" + e, at("addClosing"));
`, ""),
  s("addClosing: no println", R`        System.out.println("IOException occurred in SummaryLogWriter.addClosing():" + e);
`, ""),
  s("addClosing: no exiting", R`    deref(this.mLogger).exiting("SummaryLogWriter", "addClosing()");
`, ""),
  s("closeFile: not closed", R`        this.fw.close();
`, ""),
  s("isLogFileCreated: inverted", R`    return SummaryLogWriter.mSummaryLogFileCreated;`, R`    return !SummaryLogWriter.mSummaryLogFileCreated;`),

  // LmsSummaryLogWriter.
  l("Lms ctor G: generator not kept", R`    this.mLfg = logFileGenerator;
`, ""),
  l("Lms ctor G: no thread", R`    this.mLfg = logFileGenerator;
    this.init();`, R`    this.mLfg = logFileGenerator;`),
  l("Lms ctor G: logs entering", R`    super.init$();
    this.mLfg = logFileGenerator;`, R`    super.init$();
    deref(this.mLogger).entering("LmsSummaryLogWriter", "LmsSummaryLogWriter()");
    this.mLfg = logFileGenerator;`),
  l("Lms ctor W: no entering", R`    deref(this.mLogger).entering("LmsSummaryLogWriter", "LmsSummaryLogWriter()");
    this.init();`, R`    this.init();`),
  l("Lms ctor W: writer not kept", R`    this.fw = outputStreamWriter;
`, ""),
  l("Lms ctor W: no exiting", R`    deref(this.mLogger).exiting("LmsSummaryLogWriter", "LmsSummaryLogWriter()");
`, ""),
  l("Lms init: no start log", R`      deref(this.mLogger).info("Starting LmsSummaryLogWriterThread", at("init"));
`, ""),
  l("Lms init: thread named Summary", R`JavaRunnableThread.new$RunnableS(this, "LmsSummaryLogWriter")`, R`JavaRunnableThread.new$RunnableS(this, "SummaryLogWriter")`),
  l("Lms init: thread every time", R`    if (SummaryLogWriter.mSummaryLogWriterThread === null) {`, R`    if (true) {`),
  l("Lms run: no entering", R`    deref(this.mLogger).entering("LmsSummaryLogWriter", "run()");
`, ""),
  l("Lms loop: file named by the text", R`this.createSummaryLogFile("LMS");`, R`this.createSummaryLogFile(deref(logMessage).getMessageText());`),
  l("Lms loop: type 7 written too", R`              this.createSummaryLogFile("LMS");
              continue;`, R`              this.createSummaryLogFile("LMS");`),
  l("Lms loop: type 8 does not stop", R`            this.stopLogWritingThread();
            continue block2;`, R`            continue block2;`),
  l("Lms loop: nothing written", R`          this.writeToFile(logMessage);
`, ""),
  l("Lms loop: written only with a file", R`          this.writeToFile(logMessage);`, R`          if (this.fw !== null) this.writeToFile(logMessage);`),
  l("Lms handler: first line text", R`System.out.println("NullPointerException in LmsSummaryLogWriter.run():\n" + e);`, R`System.out.println("NullPointerException in SummaryLogWriter.run():\n" + e);`),
  l("Lms handler: null message tolerated", R`"\nmsgType is:" + String(deref(logMessage).getMessageType()));`, R`"\nmsgType is:" + String(logMessage?.getMessageType()));`),
  l("Lms handler: msgText from the message", R`"msgText is:" + javaValueOf(string)`, R`"msgText is:" + javaValueOf(deref(logMessage).getMessageText())`),
  l("Lms handler: no severe", R`        deref(this.mLogger).severe("NullPointerException in LmsSummaryLogWriter.run()`, R`        deref(this.mLogger).fine("NullPointerException in LmsSummaryLogWriter.run()`),
  l("Lms handler: keeps running", R`        this.mTestIsRunning = false;
      }
    }
    this.addClosing();`, R`      }
    }
    this.addClosing();`),
  l("Lms after loop: no closing", R`    this.addClosing();
    this.closeFile();`, R`    this.closeFile();`),
  l("Lms after loop: no exiting", R`    deref(this.mLogger).exiting("LmsSummaryLogWriter", "run()");
`, ""),

  // JSObject.getWindow.
  j("getWindow: always null", R`    return hostWindows(applet);`, R`    return hostWindows(applet) === null ? null : null;`),
  j("getWindow: the null applet's page for every applet", R`    return hostWindows(applet);`, R`    return hostWindows(null);`),
];

const faults = [
  s("closeFile: no severe", R`        deref(this.mLogger).severe("IOException occurred in SummaryLogWriter.closeFile():" + e, at("closeFile"));
`, ""),
  s("closeFile: no println", R`        System.out.println("IOException occurred in SummaryLogWriter.closeFile():" + e);
`, ""),
  s("closeFile: println text", R`System.out.println("IOException occurred in SummaryLogWriter.closeFile():" + e);`, R`System.out.println("IOException in SummaryLogWriter.closeFile():" + e);`),
  s("closeFile: handler sets the flag", R`        System.out.println("IOException occurred in SummaryLogWriter.closeFile():" + e);`, R`        System.out.println("IOException occurred in SummaryLogWriter.closeFile():" + e);
        SummaryLogWriter.mSummaryLogFileCreated = true;`),
];

let bad = 0;
const names = new Set();
for (const pl of [...plants, ...faults]) {
  const n = readFileSync(pl.file, "utf8").split(pl.from).length - 1;
  if (n !== 1) { console.log(`from occurs ${n} times: ${pl.name}`); bad++; }
  if (names.has(pl.file + pl.name)) { console.log("duplicate name " + pl.name); bad++; }
  names.add(pl.file + pl.name);
}
if (bad > 0) process.exit(1);

const EQUIV = {
  "ctor: no formatter": "The constructor sets mf only when it starts the thread, and that thread runs run() on the same instance, which makes an HTMLMessageFormatter when mf is null (javap -c SummaryLogWriter.run, offsets 11-26); mf has no other reader (formatMessage in run's loop). HTMLMessageFormatter's constructor reads bundle strings and the test home and records nothing (no log record, no output; the oracle's run()-on-main scenario, which makes it in run(), shows none), so a formatter made in run() instead is the same. Planted, run and missed 2026-12-07.",
};
const out = { plants: plants.filter((pl) => !(pl.name in EQUIV)), equivalent: plants.filter((pl) => pl.name in EQUIV).map((pl) => ({ name: pl.name, reason: EQUIV[pl.name] })) };
writeFileSync("oracle/plants/summary-log-writer.json", JSON.stringify(out, null, 2) + "\n");
writeFileSync("oracle/plants/summary-log-writer-faults.json", JSON.stringify({ plants: faults }, null, 2) + "\n");
console.log(`oracle/plants/summary-log-writer.json: plants ${out.plants.length} equivalent ${out.equivalent.length}; faults ${faults.length}`);
