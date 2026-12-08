// Writes oracle/plants/lms-detailed-log-writer.json, run against test/lms-detailed-log-writer.test.ts, and
// oracle/plants/lms-detailed-log-writer-faults.json, run against test/lms-detailed-log-writer-faults.test.ts:
// hand plants for every statement of LmsDetailedLogWriter (each call dropped, each test crossed or dropped,
// DetailedLogWriter's behavior put back where this class differs from it) and, in the faults file, for the
// handlers only that test reaches (closeFile's IOException arm, the traces on System.err). Adds to
// oracle/plants/jdk-shim.json, run against test/jdk-shim.test.ts, the plants of javaObjectArrayStringValueOf
// (src/java/runtime.ts). Checks that every "from" occurs exactly once in its file. Equivalents are planted,
// run and missed before their reasons are written.
// Run from port/: node scripts/plants-lms-detailed-log-writer.mjs
import { readFileSync, writeFileSync } from "node:fs";
const R = String.raw;
const L = "src/org/adl/logging/LmsDetailedLogWriter.ts";
const RT = "src/java/runtime.ts";
const p = (file, name, from, to) => ({ name, file, from, to });
const l = (name, from, to) => p(L, name, from, to);
const plants = [
  // The constructor
  l("ctor: super() skipped", R`    super.init$();
    deref(this.mLogger).entering("LmsDetailedLogWriter", "LmsDetailedLogWriter()");`, R`    deref(this.mLogger).entering("LmsDetailedLogWriter", "LmsDetailedLogWriter()");`),
  l("ctor: entering not logged", R`    deref(this.mLogger).entering("LmsDetailedLogWriter", "LmsDetailedLogWriter()");
`, ""),
  l("ctor: exiting logged", R`      deref(DetailedLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(7, string));
    }
  }`, R`      deref(DetailedLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(7, string));
    }
    deref(this.mLogger).exiting("LmsDetailedLogWriter", "LmsDetailedLogWriter()");
  }`),
  l("ctor: starting not logged", R`      deref(this.mLogger).info("Starting LmsDetailedLogWriterThread", at("<init>"));
`, ""),
  l("ctor: thread named DetailedLogWriter", R`JavaRunnableThread.new$RunnableS(this, "LmsDetailedLogWriter");`, R`JavaRunnableThread.new$RunnableS(this, "DetailedLogWriter");`),
  l("ctor: an empty name opens a file", R`      if (!(deref(string) === "")) {`, R`      if (deref(string) !== null) {`),
  l("ctor: a null name not refused", R`      if (!(deref(string) === "")) {`, R`      if (!(string === "")) {`),
  l("ctor: thread not started", R`      DetailedLogWriter.DetailedLogWriterThread.start();
`, ""),
  l("ctor: a later constructor queues nothing", R`      deref(DetailedLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(7, string));
`, ""),
  l("ctor: a later constructor queues a message to write", R`addMessage(LogMessage.new$IS(7, string));`, R`addMessage(LogMessage.new$IS(1, string));`),
  // initializeSubLog
  l("sublog: switches to the second writer", R`    deref(this.mLogger).entering("LmsDetailedLogWriter", "initializeSubLog()");
    this.initializeDetailedFile(string);`, R`    deref(this.mLogger).entering("LmsDetailedLogWriter", "initializeSubLog()");
    if (this.mCurrentLogWriter === 0) {
      this.mCurrentLogWriter = 1;
    }
    this.initializeDetailedFile(string);`),
  l("sublog: closes the open log first", R`    deref(this.mLogger).entering("LmsDetailedLogWriter", "initializeSubLog()");
    this.initializeDetailedFile(string);`, R`    deref(this.mLogger).entering("LmsDetailedLogWriter", "initializeSubLog()");
    this.addClosing();
    this.initializeDetailedFile(string);`),
  l("sublog: file not opened", R`    deref(this.mLogger).entering("LmsDetailedLogWriter", "initializeSubLog()");
    this.initializeDetailedFile(string);`, R`    deref(this.mLogger).entering("LmsDetailedLogWriter", "initializeSubLog()");`),
  l("sublog: entering not logged", R`    deref(this.mLogger).entering("LmsDetailedLogWriter", "initializeSubLog()");
`, ""),
  l("sublog: exiting not logged", R`    deref(this.mLogger).exiting("LmsDetailedLogWriter", "initializeSubLog()");
`, ""),
  // run()
  l("run: entering not logged", R`    deref(this.mLogger).entering("LmsDetailedLogWriter", "run()");
`, ""),
  l("run: exiting not logged", R`    deref(this.mLogger).exiting("LmsDetailedLogWriter", "run()");
`, ""),
  l("run: the resumed loop tests mTestIsRunning", R`    while (resuming || this.mTestIsRunning) {`, R`    while (this.mTestIsRunning) {`),
  l("run: the message text not kept", R`          string = deref(logMessage).getMessageText();`, R`          deref(logMessage).getMessageText();`),
  l("run: type 7 written as a message", R`            if (n !== 7 && n !== 8) {`, R`            if (n !== 8) {`),
  l("run: types 7 and 8 swapped", R`            } else if (n === 8) {`, R`            } else if (n === 7) {`),
  l("run: written without the formatter", R`              deref(deref(this.mLogFile)[this.mCurrentLogWriter]).write$S(string2);`, R`              deref(deref(this.mLogFile)[this.mCurrentLogWriter]).write$S(string);`),
  l("run: written message not flushed", R`              deref(deref(this.mLogFile)[this.mCurrentLogWriter]).write$S(string2);
              deref(deref(this.mLogFile)[this.mCurrentLogWriter]).flush();`, R`              deref(deref(this.mLogFile)[this.mCurrentLogWriter]).write$S(string2);`),
  l("run: a message with no log open dropped", R`              const string2 = deref(this.mLogMsgProc).formatMessage(logMessage);`, R`              if (deref(this.mLogFile)[this.mCurrentLogWriter] === null) continue;
              const string2 = deref(this.mLogMsgProc).formatMessage(logMessage);`),
  l("run: type 8 adds no closing", R`              this.addClosing();
              this.closeFile();
            } else {`, R`              this.closeFile();
            } else {`),
  l("run: type 8 does not close", R`              this.addClosing();
              this.closeFile();
            } else {`, R`              this.addClosing();
            } else {`),
  l("run: type 7 opens no sublog", R`            } else {
              this.initializeSubLog(string);
            }`, R`            }`),
  l("run: inner IOException reported as an Exception", R`            if (isJava($e, "IOException")) {
              deref(this.mLogger).severe("An IOException`, R`            if (false) {
              deref(this.mLogger).severe("An IOException`),
  l("run: inner IOException's record without the writer array", R`javaObjectArrayStringValueOf(this.mLogFile, "java.io.OutputStreamWriter") + "\nmCurrentLogWriter(element) is: " + this.mCurrentLogWriter, at("run"));
              System.out.println("An IOException`, R`null + "\nmCurrentLogWriter(element) is: " + this.mCurrentLogWriter, at("run"));
              System.out.println("An IOException`),
  l("run: inner IOException not printed", R`              System.out.println("An IOException occurred in LmsDetailedLogWriter.run() inner catch:"`, R`              System.out.println(""`),
  l("run: inner Exception's record without the message type", R`              deref(this.mLogger).severe("An Exception occurred in LmsDetailedLogWriter.run() inner catch:" + e + "\nmessage type is: " + deref(logMessage).getMessageType()`, R`              deref(this.mLogger).severe("An Exception occurred in LmsDetailedLogWriter.run() inner catch:" + e + "\nmessage type is: "`),
  l("run: inner Exception's System.out without the element", R`+ this.mCurrentLogWriter);
              e.printStackTrace();
            }
          }
        }`, R`);
              e.printStackTrace();
            }
          }
        }`),
  l("run: outer catch does not stop the writer", R`        e.printStackTrace();
        this.mTestIsRunning = false;`, R`        e.printStackTrace();`),
  l("run: outer catch not printed", R`        System.out.println("Exception in LmsDetailedLogWriter.run() outer catch:" + e);
`, ""),
  l("run: outer catch not logged", R`        deref(this.mLogger).severe("Exception in LmsDetailedLogWriter.run() outer catch:" + e, at("run"));
`, ""),
  l("run: no flush after the loop", R`    try {
      deref(deref(this.mLogFile)[this.mCurrentLogWriter]).flush();
    } catch ($e) {`, R`    try {
    } catch ($e) {`),
  l("run: flush's IOException reported as an Exception", R`      if (isJava($e, "IOException")) {
        deref(this.mLogger).severe("IOException occurred in LmsDetailedLogWriter.run() when`, R`      if (false) {
        deref(this.mLogger).severe("IOException occurred in LmsDetailedLogWriter.run() when`),
  l("run: flush's Exception not printed", R`        System.out.println("Exception occurred in LmsDetailedLogWriter.run() when attempting to flush after stopping thread");
`, ""),
  l("run: no closing after the loop", R`      if (deref(this.mLogFile)[this.mCurrentLogWriter] !== null) {
        this.addClosing();
        this.closeFile();
      }
    }`, R`      if (deref(this.mLogFile)[this.mCurrentLogWriter] !== null) {
        this.closeFile();
      }
    }`),
  l("run: no close after the loop", R`      if (deref(this.mLogFile)[this.mCurrentLogWriter] !== null) {
        this.addClosing();
        this.closeFile();
      }
    }`, R`      if (deref(this.mLogFile)[this.mCurrentLogWriter] !== null) {
        this.addClosing();
      }
    }`),
  l("run: finally's null check dropped", R`      if (deref(this.mLogFile)[this.mCurrentLogWriter] !== null) {
        this.addClosing();
        this.closeFile();
      }
    }`, R`      {
        this.addClosing();
        this.closeFile();
      }
    }`),
  // closeFile()
  l("closeFile: entering not logged", R`    deref(this.mLogger).entering("LmsDetailedLogWriter", "closeFile()");
`, ""),
  l("closeFile: exiting not logged", R`    deref(this.mLogger).exiting("LmsDetailedLogWriter", "closeFile()");
`, ""),
  l("closeFile: closing not logged", R`    deref(this.mLogger).info("LmsDetailedLogWriter:closeFile() - closing file: " + this.mDetailedFileName, at("closeFile"));
`, ""),
  l("closeFile: writer not closed", R`      deref(deref(this.mLogFile)[this.mCurrentLogWriter]).close();
`, ""),
  l("closeFile: slot cleared", R`      deref(deref(this.mLogFile)[this.mCurrentLogWriter]).close();
`, R`      deref(deref(this.mLogFile)[this.mCurrentLogWriter]).close();
      deref(this.mLogFile)[this.mCurrentLogWriter] = null;
`),
  l("closeFile: no log open skipped", R`      deref(deref(this.mLogFile)[this.mCurrentLogWriter]).close();
`, R`      if (deref(this.mLogFile)[this.mCurrentLogWriter] !== null) deref(deref(this.mLogFile)[this.mCurrentLogWriter]).close();
`),
  l("closeFile: Exception reported as an IOException", R`      if (isJava($e, "IOException")) {
        deref(this.mLogger).severe("IOException occurred in LmsDetailedLogWriter.closeFile():" + e, at("closeFile"));`, R`      if (true) {
        deref(this.mLogger).severe("IOException occurred in LmsDetailedLogWriter.closeFile():" + e, at("closeFile"));`),
  l("closeFile: Exception not printed", R`        System.out.println("Exception occurred in LmsDetailedLogWriter.closeFile():" + e);
`, ""),
];
const faultPlants = [
  l("closeFile: IOException reported as an Exception", R`      if (isJava($e, "IOException")) {
        deref(this.mLogger).severe("IOException occurred in LmsDetailedLogWriter.closeFile():" + e, at("closeFile"));`, R`      if (false) {
        deref(this.mLogger).severe("IOException occurred in LmsDetailedLogWriter.closeFile():" + e, at("closeFile"));`),
  l("closeFile: IOException not printed", R`        System.out.println("IOException occurred in LmsDetailedLogWriter.closeFile():" + e);
`, ""),
  l("run: inner IOException's trace not printed", R`+ this.mCurrentLogWriter);
              e.printStackTrace();
            } else {`, R`+ this.mCurrentLogWriter);
            } else {`),
  l("run: inner Exception's trace not printed", R`+ this.mCurrentLogWriter);
              e.printStackTrace();
            }
          }
        }`, R`+ this.mCurrentLogWriter);
            }
          }
        }`),
  l("run: outer catch's trace not printed", R`        System.out.println("Exception in LmsDetailedLogWriter.run() outer catch:" + e);
        e.printStackTrace();`, R`        System.out.println("Exception in LmsDetailedLogWriter.run() outer catch:" + e);`),
];
const shimPlants = [
  p(RT, "array string: no identity hash", R`  return "[L" + elementClass + ";@" + (JAVA_IDENTITY_HASH >>> 0).toString(16);`, R`  return "[L" + elementClass + ";";`),
  p(RT, "array string: null not named", R`  if (a === null) return "null";
  return "[L" + elementClass`, R`  return "[L" + elementClass`),
  p(RT, "array string: no L prefix", R`  return "[L" + elementClass + ";@"`, R`  return "[" + elementClass + ";@"`),
  p(RT, "array string: hash in decimal", R`";@" + (JAVA_IDENTITY_HASH >>> 0).toString(16);`, R`";@" + String(JAVA_IDENTITY_HASH + 15);`),
];
let bad = 0;
for (const pl of [...plants, ...faultPlants, ...shimPlants]) {
  const text = readFileSync(pl.file, "utf8");
  const n = text.split(pl.from).length - 1;
  if (n !== 1) { console.log(`from occurs ${n} times: ${pl.name}`); bad++; }
}
const names = new Set();
for (const pl of [...plants, ...faultPlants, ...shimPlants]) { if (names.has(pl.name)) { console.log("duplicate name " + pl.name); bad++; } names.add(pl.name); }
if (bad > 0) process.exit(1);
const write = (file, list, equiv) => {
  const out = { plants: list.filter((pl) => !(pl.name in equiv)), equivalent: list.filter((pl) => pl.name in equiv).map((pl) => ({ name: pl.name, reason: equiv[pl.name] })) };
  writeFileSync(file, JSON.stringify(out, null, 2) + "\n");
  console.log(`${file}: plants ${out.plants.length} equivalent ${out.equivalent.length}`);
};
write("oracle/plants/lms-detailed-log-writer.json", plants, {});
write("oracle/plants/lms-detailed-log-writer-faults.json", faultPlants, {});
const SHIM_EQUIV = {};
const f = "oracle/plants/jdk-shim.json";
const j = JSON.parse(readFileSync(f, "utf8"));
const mine = new Set(shimPlants.map((x) => x.name));
j.plants = [...j.plants.filter((x) => !mine.has(x.name)), ...shimPlants.filter((x) => !(x.name in SHIM_EQUIV))];
j.equivalent = [...(j.equivalent ?? []).filter((x) => !mine.has(x.name)), ...shimPlants.filter((x) => x.name in SHIM_EQUIV).map((x) => ({ name: x.name, reason: SHIM_EQUIV[x.name] }))];
writeFileSync(f, JSON.stringify(j, null, 2) + "\n");
console.log("jdk-shim plants", j.plants.length, "of which this script's", shimPlants.length - Object.keys(SHIM_EQUIV).length);
