// @port java:org.adl.logging.DetailedLogWriter
// Translated from port/decompiled/vineflower/testsuiteutil/org/adl/logging/DetailedLogWriter.java: CFR marks
// run() "Removed try catching itself - possible behaviour change", so run() follows Vineflower, whose
// structure (two catch clauses, then the flush with its catches and finally) the exception table in javap
// -c -p confirms. The other methods read the same in both. The field initializers run in declaration order
// in every constructor (javap), the no-argument one included, so every instance builds an
// XMLLogMessageProcessor, which reads the test home (CTSEnvironmentVariable).
//
// The writer thread (translation-conventions.md section 5, src/java/threads.ts): the first constructor that
// finds the static DetailedLogWriterThread null makes the thread and starts it; run() then takes messages
// off DetailedLogMessageCollection as they come. On the JVM run() blocks inside hasMessages() (wait() on the
// empty queue) and every later message wakes it there. Here wait() returns at once, so hasMessages() returns
// false exactly when Java would be blocked in it: run() parks the thread at that point, and the wake-up
// continues the loop at the same call (loop(true)), where Java's hasMessages() returns true. The loop's
// `while (mTestIsRunning)` test is not made on the way back in, as Java, blocked inside the inner loop's
// test, does not make it either. The local message text restarts as "" there; every path reassigns it before
// anything reads it.
//
// Kept as the original has them, and recorded in the golden (oracle/golden/detailed-log-writer.json):
// - stopLogWritingThread() only clears mTestIsRunning; a writer blocked in wait() never tests it again, so
//   the thread keeps writing every later message. run() leaves its loop only after the outer catch (a
//   message the loop cannot read, such as a null one), and then flushes, adds the closing element and closes.
// - A constructor whose file name is null throws NullPointerException after it has stored the new thread
//   but before starting it: the static is set, so every later constructor queues a message that nothing
//   will ever write.
// - initializeSubLog() switches to the second writer and opens a file there without closing one a previous
//   sublog left open in it.
// - A message of type 7 opens a sublog from its text; one of type 8 closes the current log; other types go
//   to the current log, or are dropped when no log is open.
import type { LogMessageProcessor } from "./LogMessageProcessor.ts";
import { XMLLogMessageProcessor } from "./XMLLogMessageProcessor.ts";
import { DetailedLogMessageCollection } from "./DetailedLogMessageCollection.ts";
import { LogMessage } from "../util/LogMessage.ts";
import { Logger, sourceOf } from "../../../java/logging.ts";
import { JavaFileOutputStream, JavaOutputStreamWriter } from "../../../java/io.ts";
import { JavaRunnableThread, parkCurrentJavaThread } from "../../../java/threads.ts";
import type { JavaRunnable } from "../../../java/threads.ts";
import { caught, deref, isJava } from "../../../java/runtime.ts";
import { System } from "../../../java/system.ts";
import { registerClass } from "../../../java/classes.ts";

const at = sourceOf("org.adl.logging.DetailedLogWriter");

export class DetailedLogWriter implements JavaRunnable {
  static readonly $javaName: string = "org.adl.logging.DetailedLogWriter";

  // @port java:org.adl.logging.DetailedLogWriter#DetailedLogWriterThread:Ljava/lang/Thread;
  protected static DetailedLogWriterThread: JavaRunnableThread | null = null;

  // @port java:org.adl.logging.DetailedLogWriter#mCurrentLogWriter:I
  protected mCurrentLogWriter: number = 0;
  // @port java:org.adl.logging.DetailedLogWriter#mLogMsgProc:Lorg/adl/logging/LogMessageProcessor;
  protected mLogMsgProc: LogMessageProcessor | null = null;
  // @port java:org.adl.logging.DetailedLogWriter#mDetailedFileName:Ljava/lang/String;
  protected mDetailedFileName: string | null = null;
  // @port java:org.adl.logging.DetailedLogWriter#mLogFile:[Ljava/io/OutputStreamWriter;
  protected mLogFile: (JavaOutputStreamWriter | null)[] | null = null;
  // @port java:org.adl.logging.DetailedLogWriter#mLogger:Ljava/util/logging/Logger;
  protected mLogger: Logger | null = null;
  // @port java:org.adl.logging.DetailedLogWriter#mTestIsRunning:Z
  protected mTestIsRunning: boolean = false;

  // No @port tag: the class file has no <clinit>. The static starts at its JVM default, as in a fresh class
  // loader.
  static $clinit(): void {
    DetailedLogWriter.DetailedLogWriterThread = null;
  }

  /** The field initializers, which javac puts at the start of every constructor. */
  private fields(): void {
    this.mCurrentLogWriter = 0;
    this.mLogMsgProc = XMLLogMessageProcessor.new$S("Detailed");
    this.mLogFile = [null, null];
    this.mLogger = Logger.getLogger("org.adl.util.debug.testsuite");
    this.mTestIsRunning = true;
  }

  // @port java:org.adl.logging.DetailedLogWriter#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
    this.fields();
  }
  static new$(): DetailedLogWriter {
    const o = new DetailedLogWriter();
    o.init$();
    return o;
  }

  // @port java:org.adl.logging.DetailedLogWriter#<init>(Ljava/lang/String;)V
  protected init$S(string: string | null): void {
    // super(): java.lang.Object
    this.fields();
    deref(this.mLogger).entering("DetailedLogWriter", "DetailedLogWriter(S)");
    if (DetailedLogWriter.DetailedLogWriterThread === null) {
      deref(this.mLogger).info("Starting DetailedLogWriterThread", at("<init>"));
      DetailedLogWriter.DetailedLogWriterThread = JavaRunnableThread.new$RunnableS(this, "DetailedLogWriter");
      if (!(deref(string) === "")) {
        this.initializeDetailedFile(string);
      }
      DetailedLogWriter.DetailedLogWriterThread.start();
    } else {
      deref(DetailedLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(7, string));
    }
    deref(this.mLogger).exiting("DetailedLogWriter", "DetailedLogWriter(S)");
  }
  static new$S(string: string | null): DetailedLogWriter {
    const o = new DetailedLogWriter();
    o.init$S(string);
    return o;
  }

  // @port java:org.adl.logging.DetailedLogWriter#<init>(Ljava/io/OutputStreamWriter;)V
  protected init$O(outputStreamWriter: JavaOutputStreamWriter | null): void {
    // super(): java.lang.Object
    this.fields();
    deref(this.mLogger).entering("DetailedLogWriter", "DetailedLogWriter(OSW)");
    if (DetailedLogWriter.DetailedLogWriterThread === null) {
      deref(this.mLogger).info("Starting DetailedLogWriterThread", at("<init>"));
      DetailedLogWriter.DetailedLogWriterThread = JavaRunnableThread.new$RunnableS(this, "DetailedLogWriter");
      deref(this.mLogFile)[this.mCurrentLogWriter] = outputStreamWriter;
      DetailedLogWriter.DetailedLogWriterThread.start();
    }
    deref(this.mLogger).exiting("DetailedLogWriter", "DetailedLogWriter(OSW)");
  }
  static new$O(outputStreamWriter: JavaOutputStreamWriter | null): DetailedLogWriter {
    const o = new DetailedLogWriter();
    o.init$O(outputStreamWriter);
    return o;
  }

  // @port java:org.adl.logging.DetailedLogWriter#addClosing()V
  addClosing(): void {
    deref(this.mLogger).entering("DetailedLogWriter", "addClosing()");
    try {
      if (deref(this.mLogFile)[this.mCurrentLogWriter] !== null) {
        deref(deref(this.mLogFile)[this.mCurrentLogWriter]).write$S(deref(this.mLogMsgProc).endFile());
        deref(deref(this.mLogFile)[this.mCurrentLogWriter]).flush();
      }
    } catch ($e) {
      const e = caught($e, "Exception");
      if (isJava($e, "IOException")) {
        System.out.println("IOException occurred in DetailedLogWriter.addClosing():" + e);
        deref(this.mLogger).severe("IOException occurred in DetailedLogWriter.addClosing():" + e, at("addClosing"));
        // The arm's text puts the writer and the processor through string conversion, which in Java gives
        // "<class>@<identity hash>"; JS gives "[object Object]". Not modeled, as no input reaches the arm.
        // Dead in the original: the writer is not null here and endFile() is a resource string, so write and flush throw only IOException.
        /* node:coverage ignore next */
      } else { deref(this.mLogger).severe("Exception occurred in DetailedLogWriter.addClosing():" + e + "\nmlogFile[] = " + deref(this.mLogFile)[this.mCurrentLogWriter] + "\nlmp = " + this.mLogMsgProc, at("addClosing")); System.out.println("mlogFile[] = " + deref(this.mLogFile)[this.mCurrentLogWriter]); System.out.println("lmp = " + this.mLogMsgProc); e.printStackTrace(); }
    }
    deref(this.mLogger).exiting("DetailedLogWriter", "addClosing()");
  }

  // @port java:org.adl.logging.DetailedLogWriter#closeFile()V
  closeFile(): void {
    deref(this.mLogger).info("DetailedLogWriter:closeFile() - closing file: " + this.mDetailedFileName, at("closeFile"));
    try {
      if (deref(this.mLogFile)[this.mCurrentLogWriter] !== null) {
        deref(deref(this.mLogFile)[this.mCurrentLogWriter]).close();
      }
      if (this.mCurrentLogWriter === 1) {
        deref(this.mLogFile)[this.mCurrentLogWriter] = null;
        this.mCurrentLogWriter = 0;
      } else {
        deref(this.mLogFile)[this.mCurrentLogWriter] = null;
      }
    } catch ($e) {
      const e = caught($e, "Exception");
      if (isJava($e, "IOException")) {
        System.out.println("IOException occurred in DetailedLogWriter.closeFile():" + e);
        deref(this.mLogger).severe("IOException occurred in DetailedLogWriter.closeFile():" + e, at("closeFile"));
        // Dead in the original: close() is reached only on a writer that is not null, and throws only IOException.
        /* node:coverage ignore next */
      } else { System.out.println("Exception occurred in DetailedLogWriter.closeFile():" + e); deref(this.mLogger).severe("Exception occurred in DetailedLogWriter.closeFile():" + e, at("closeFile")); }
    }
  }

  // @port java:org.adl.logging.DetailedLogWriter#initializeDetailedFile(Ljava/lang/String;)Ljava/lang/String;
  initializeDetailedFile(string: string | null): string | null {
    deref(this.mLogger).entering("DetailedLogWriter", "initializeDetailedFile()");
    deref(this.mLogger).info("mDetailedFileName is:" + string, at("initializeDetailedFile"));
    this.mDetailedFileName = string;
    try {
      deref(this.mLogFile)[this.mCurrentLogWriter] = JavaOutputStreamWriter.new$OS(JavaFileOutputStream.new$S(string), "UTF-16");
      this.prepareFile();
    } catch ($e) {
      const e = caught($e, "Exception");
      if (isJava($e, "IOException")) {
        deref(this.mLogger).severe("IOException occurred in DetailedLogWriter.initializeDetailedFile(): " + e, at("initializeDetailedFile"));
        System.out.println("IOException occurred in DetailedLogWriter.initializeDetailedFile(): " + e);
        e.printStackTrace();
        this.mTestIsRunning = false;
      } else {
        deref(this.mLogger).severe("Exception occurred in DetailedLogWriter.initializeDetailedFile():" + e, at("initializeDetailedFile"));
        System.out.println("Exception occurred in DetailedLogWriter.initializeDetailedFile():" + e);
        e.printStackTrace();
        this.mTestIsRunning = false;
      }
    }
    deref(this.mLogger).exiting("DetailedLogWriter", "initializeDetailedFile()");
    return this.mDetailedFileName;
  }

  // @port java:org.adl.logging.DetailedLogWriter#initializeSubLog(Ljava/lang/String;)V
  initializeSubLog(string: string | null): void {
    deref(this.mLogger).entering("DetailedLogWriter", "initializeSubLog()");
    if (this.mCurrentLogWriter === 0) {
      this.mCurrentLogWriter = 1;
    }
    this.initializeDetailedFile(string);
    deref(this.mLogger).exiting("DetailedLogWriter", "initializeSubLog()");
  }

  // @port java:org.adl.logging.DetailedLogWriter#isRunning()Z
  isRunning(): boolean {
    return this.mTestIsRunning;
  }

  // @port java:org.adl.logging.DetailedLogWriter#run()V
  run(): void {
    deref(this.mLogger).entering("DetailedLogWriter", "run()");
    this.loop(false);
  }

  /**
   * run() from its loop on: from the start (resumed false), or from the wait() inside hasMessages() that the
   * thread parked in (resumed true; see the header).
   */
  private loop(resumed: boolean): void {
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
              if (deref(this.mLogFile)[this.mCurrentLogWriter] === null) continue;
              deref(deref(this.mLogFile)[this.mCurrentLogWriter]).write$S(deref(this.mLogMsgProc).formatMessage(logMessage));
              deref(deref(this.mLogFile)[this.mCurrentLogWriter]).flush();
              continue;
            }
            if (n === 8) {
              this.addClosing();
              this.closeFile();
              continue;
            }
            this.initializeSubLog(string);
          } catch ($e) {
            const e = caught($e, "Exception");
            if (isJava($e, "IOException")) {
              deref(this.mLogger).severe("An IOException occurred in DetailedLogWriter.run() inner catch: " + e + "\nmessage type is: " + deref(logMessage).getMessageType() + "\ncurrent log is: " + this.mDetailedFileName + "\ncurrent message is: " + string, at("run"));
              System.out.println("An IOException occurred in DetailedLogWriter.run() inner catch: " + e + "\nmessage type is: " + deref(logMessage).getMessageType() + "\ncurrent log is: " + this.mDetailedFileName + "\ncurrent message is: " + string);
              e.printStackTrace();
            } else {
              deref(this.mLogger).severe("An Exception occurred in DetailedLogWriter.run() inner catch:" + e + "\nmessage type is: " + deref(logMessage).getMessageType() + "\ncurrent log is: " + this.mDetailedFileName + "\ncurrent message is: " + string, at("run"));
              System.out.println("An Exception occurred in DetailedLogWriter.run() inner catch:" + e + "\nmessage type is: " + deref(logMessage).getMessageType() + "\ncurrent log is: " + this.mDetailedFileName + "\ncurrent message is: " + string);
              e.printStackTrace();
            }
          }
        }
        // hasMessages() returned false: it waited on the empty queue, where Java stays blocked (see the header).
        parkCurrentJavaThread(() => this.loop(true));
        return;
      } catch ($e) {
        const e = caught($e, "Exception");
        deref(this.mLogger).severe("Exception in DetailedLogWriter.run() outer catch:" + e, at("run"));
        System.out.println("Exception in DetailedLogWriter.run() outer catch:" + e);
        e.printStackTrace();
        this.mTestIsRunning = false;
      }
    }
    try {
      deref(deref(this.mLogFile)[this.mCurrentLogWriter]).flush();
    } catch ($e) {
      caught($e, "Exception");
      if (isJava($e, "IOException")) {
        deref(this.mLogger).severe("IOException occurred in DetailedLogWriter.run() when attempting to flush after stopping thread", at("run"));
        System.out.println("IOException occurred in DetailedLogWriter.run() when attempting to flush after stopping thread");
      } else {
        deref(this.mLogger).severe("Exception occurred in DetailedLogWriter.run() when attempting to flush after stopping thread", at("run"));
        System.out.println("Exception occurred in DetailedLogWriter.run() when attempting to flush after stopping thread");
      }
    } finally {
      if (deref(this.mLogFile)[this.mCurrentLogWriter] !== null) {
        this.addClosing();
        this.closeFile();
      }
    }
    deref(this.mLogger).exiting("DetailedLogWriter", "run()");
  }

  // @port java:org.adl.logging.DetailedLogWriter#stopLogWritingThread()V
  stopLogWritingThread(): void {
    this.mTestIsRunning = false;
    deref(this.mLogger).info("stopping DetailedLogWriter Thread", at("stopLogWritingThread"));
  }

  // @port java:org.adl.logging.DetailedLogWriter#prepareFile()V
  private prepareFile(): void {
    deref(this.mLogger).entering("DetailedLogWriter", "prepareFile()");
    try {
      deref(deref(this.mLogFile)[this.mCurrentLogWriter]).write$S(deref(this.mLogMsgProc).prepareFile());
      deref(deref(this.mLogFile)[this.mCurrentLogWriter]).flush();
    } catch ($e) {
      const e = caught($e, "Exception");
      if (isJava($e, "IOException")) {
        deref(this.mLogger).severe("IOException occurred in DetailedLogWriter.prepareFile():" + e, at("prepareFile"));
        System.out.println("IOException occurred in DetailedLogWriter.prepareFile():" + e);
        e.printStackTrace();
        this.mTestIsRunning = false;
        // Dead in the original: prepareFile() runs only right after the writer was made, and the header is a resource string, so write and flush throw only IOException.
        /* node:coverage ignore next */
      } else { deref(this.mLogger).severe("Exception occurred in DetailedLogWriter.prepareFile():" + e, at("prepareFile")); System.out.println("Exception occurred in DetailedLogWriter.prepareFile():" + e); e.printStackTrace(); this.mTestIsRunning = false; }
    }
    deref(this.mLogger).exiting("DetailedLogWriter", "prepareFile()");
  }
}

registerClass(DetailedLogWriter);
