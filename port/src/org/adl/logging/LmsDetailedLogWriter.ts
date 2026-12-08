// @port java:org.adl.logging.LmsDetailedLogWriter
// Translated from port/decompiled/vineflower/testsuiteutil/org/adl/logging/LmsDetailedLogWriter.java: CFR marks
// run() "Removed try catching itself - possible behaviour change", as it does DetailedLogWriter's, so run()
// follows Vineflower, whose structure (two catch clauses in the loop, then the flush with its catches and
// finally) the exception table in javap -c -p confirms. The constructor, initializeSubLog() and closeFile()
// read the same in both. The constructor's super() is DetailedLogWriter(), which runs that class's field
// initializers (an XMLLogMessageProcessor, the two-slot writer array, the logger, mTestIsRunning true).
//
// The writer thread works as DetailedLogWriter's (see that file's header): run() parks the thread where Java
// blocks inside hasMessages(), and the wake-up continues the loop at that call (loop(true)).
//
// Kept as the original has them, and recorded in the golden (oracle/golden/lms-detailed-log-writer.json):
// - The constructor logs entering() but not exiting() (javap shows no call). Like DetailedLogWriter's, a null
//   file name throws NullPointerException after the static thread is stored but before it starts.
// - initializeSubLog() stays on the first writer and opens the new file there, over the writer already in
//   it, which is never closed and never gets its closing element.
// - closeFile() closes the current writer but leaves it in its slot (DetailedLogWriter's sets the slot to
//   null). A message written after a type 8 goes to the closed writer and fails with IOException "Stream
//   closed"; so do the flush after the loop and the closing added after it.
// - A message to write when no log is open is not dropped: the write is a NullPointerException, caught and
//   reported by the inner catch. A type 8 with no log open makes closeFile() fail the same way.
// - The inner catch's text puts mLogFile, the writer array itself, through string conversion:
//   "[Ljava.io.OutputStreamWriter;@" and the array's identity hash (1 under the oracle's -XX:hashCode=2).
import { DetailedLogWriter } from "./DetailedLogWriter.ts";
import { DetailedLogMessageCollection } from "./DetailedLogMessageCollection.ts";
import { LogMessage } from "../util/LogMessage.ts";
import { sourceOf } from "../../../java/logging.ts";
import { JavaRunnableThread, parkCurrentJavaThread } from "../../../java/threads.ts";
import type { JavaRunnable } from "../../../java/threads.ts";
import { caught, deref, isJava, javaObjectArrayStringValueOf } from "../../../java/runtime.ts";
import { System } from "../../../java/system.ts";
import { registerClass } from "../../../java/classes.ts";

const at = sourceOf("org.adl.logging.LmsDetailedLogWriter");

export class LmsDetailedLogWriter extends DetailedLogWriter implements JavaRunnable {
  static override readonly $javaName: string = "org.adl.logging.LmsDetailedLogWriter";

  // @port java:org.adl.logging.LmsDetailedLogWriter#<init>(Ljava/lang/String;)V
  protected override init$S(string: string | null): void {
    super.init$();
    deref(this.mLogger).entering("LmsDetailedLogWriter", "LmsDetailedLogWriter()");
    if (DetailedLogWriter.DetailedLogWriterThread === null) {
      deref(this.mLogger).info("Starting LmsDetailedLogWriterThread", at("<init>"));
      DetailedLogWriter.DetailedLogWriterThread = JavaRunnableThread.new$RunnableS(this, "LmsDetailedLogWriter");
      if (!(deref(string) === "")) {
        this.initializeDetailedFile(string);
      }
      DetailedLogWriter.DetailedLogWriterThread.start();
    } else {
      deref(DetailedLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(7, string));
    }
  }
  static override new$S(string: string | null): LmsDetailedLogWriter {
    const o = new LmsDetailedLogWriter();
    o.init$S(string);
    return o;
  }

  // @port java:org.adl.logging.LmsDetailedLogWriter#initializeSubLog(Ljava/lang/String;)V
  override initializeSubLog(string: string | null): void {
    deref(this.mLogger).entering("LmsDetailedLogWriter", "initializeSubLog()");
    this.initializeDetailedFile(string);
    deref(this.mLogger).exiting("LmsDetailedLogWriter", "initializeSubLog()");
  }

  // @port java:org.adl.logging.LmsDetailedLogWriter#run()V
  override run(): void {
    deref(this.mLogger).entering("LmsDetailedLogWriter", "run()");
    this.lmsLoop(false);
  }

  /**
   * run() from its loop on: from the start (resumed false), or from the wait() inside hasMessages() that the
   * thread parked in (resumed true; see DetailedLogWriter's header).
   */
  private lmsLoop(resumed: boolean): void {
    let resuming = resumed;
    while (resuming || this.mTestIsRunning) {
      resuming = false;
      let string: string | null = "";
      try {
        while (deref(DetailedLogMessageCollection.getInstance()).hasMessages()) {
          const logMessage = deref(DetailedLogMessageCollection.getInstance()).getMessage();
          string = deref(logMessage).getMessageText();
          try {
            const n = deref(logMessage).getMessageType();
            if (n !== 7 && n !== 8) {
              const string2 = deref(this.mLogMsgProc).formatMessage(logMessage);
              deref(deref(this.mLogFile)[this.mCurrentLogWriter]).write$S(string2);
              deref(deref(this.mLogFile)[this.mCurrentLogWriter]).flush();
            } else if (n === 8) {
              this.addClosing();
              this.closeFile();
            } else {
              this.initializeSubLog(string);
            }
          } catch ($e) {
            const e = caught($e, "Exception");
            if (isJava($e, "IOException")) {
              deref(this.mLogger).severe("An IOException occurred in LmsDetailedLogWriter.run() inner catch:" + e + "\nmessage type is: " + deref(logMessage).getMessageType() + "\ncurrent log is: " + this.mDetailedFileName + "\ncurrent message is: " + string + "\nmLogFile(writer) is: " + javaObjectArrayStringValueOf(this.mLogFile, "java.io.OutputStreamWriter") + "\nmCurrentLogWriter(element) is: " + this.mCurrentLogWriter, at("run"));
              System.out.println("An IOException occurred in LmsDetailedLogWriter.run() inner catch:" + e + "\nmessage type is: " + deref(logMessage).getMessageType() + "\ncurrent log is: " + this.mDetailedFileName + "\ncurrent message is: " + string + "\nmLogFile(writer) is: " + javaObjectArrayStringValueOf(this.mLogFile, "java.io.OutputStreamWriter") + "\nmCurrentLogWriter(element) is: " + this.mCurrentLogWriter);
              e.printStackTrace();
            } else {
              deref(this.mLogger).severe("An Exception occurred in LmsDetailedLogWriter.run() inner catch:" + e + "\nmessage type is: " + deref(logMessage).getMessageType() + "\ncurrent log is: " + this.mDetailedFileName + "\ncurrent message is: " + string + "\nmLogFile(writer) is: " + javaObjectArrayStringValueOf(this.mLogFile, "java.io.OutputStreamWriter") + "\nmCurrentLogWriter(element) is: " + this.mCurrentLogWriter, at("run"));
              System.out.println("An Exception occurred in LmsDetailedLogWriter.run() inner catch:" + e + "\nmessage type is: " + deref(logMessage).getMessageType() + "\ncurrent log is: " + this.mDetailedFileName + "\ncurrent message is: " + string + "\nmLogFile(writer) is: " + javaObjectArrayStringValueOf(this.mLogFile, "java.io.OutputStreamWriter") + "\nmCurrentLogWriter(element) is: " + this.mCurrentLogWriter);
              e.printStackTrace();
            }
          }
        }
        // hasMessages() returned false: it waited on the empty queue, where Java stays blocked (see the header).
        parkCurrentJavaThread(() => this.lmsLoop(true));
        return;
      } catch ($e) {
        const e = caught($e, "Exception");
        deref(this.mLogger).severe("Exception in LmsDetailedLogWriter.run() outer catch:" + e, at("run"));
        System.out.println("Exception in LmsDetailedLogWriter.run() outer catch:" + e);
        e.printStackTrace();
        this.mTestIsRunning = false;
      }
    }
    try {
      deref(deref(this.mLogFile)[this.mCurrentLogWriter]).flush();
    } catch ($e) {
      caught($e, "Exception");
      if (isJava($e, "IOException")) {
        deref(this.mLogger).severe("IOException occurred in LmsDetailedLogWriter.run() when attempting to flush after stopping thread", at("run"));
        System.out.println("IOException occurred in LmsDetailedLogWriter.run() when attempting to flush after stopping thread");
      } else {
        deref(this.mLogger).severe("Exception occurred in LmsDetailedLogWriter.run() when attempting to flush after stopping thread", at("run"));
        System.out.println("Exception occurred in LmsDetailedLogWriter.run() when attempting to flush after stopping thread");
      }
    } finally {
      if (deref(this.mLogFile)[this.mCurrentLogWriter] !== null) {
        this.addClosing();
        this.closeFile();
      }
    }
    deref(this.mLogger).exiting("LmsDetailedLogWriter", "run()");
  }

  // @port java:org.adl.logging.LmsDetailedLogWriter#closeFile()V
  override closeFile(): void {
    deref(this.mLogger).entering("LmsDetailedLogWriter", "closeFile()");
    deref(this.mLogger).info("LmsDetailedLogWriter:closeFile() - closing file: " + this.mDetailedFileName, at("closeFile"));
    try {
      deref(deref(this.mLogFile)[this.mCurrentLogWriter]).close();
    } catch ($e) {
      const e = caught($e, "Exception");
      if (isJava($e, "IOException")) {
        deref(this.mLogger).severe("IOException occurred in LmsDetailedLogWriter.closeFile():" + e, at("closeFile"));
        System.out.println("IOException occurred in LmsDetailedLogWriter.closeFile():" + e);
      } else {
        deref(this.mLogger).severe("Exception occurred in LmsDetailedLogWriter.closeFile():" + e, at("closeFile"));
        System.out.println("Exception occurred in LmsDetailedLogWriter.closeFile():" + e);
      }
    }
    deref(this.mLogger).exiting("LmsDetailedLogWriter", "closeFile()");
  }
}

registerClass(LmsDetailedLogWriter);
