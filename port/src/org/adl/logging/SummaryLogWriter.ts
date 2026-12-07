// @port java:org.adl.logging.SummaryLogWriter
// Translated from port/decompiled/cfr/testsuiteutil/org/adl/logging/SummaryLogWriter.java (Vineflower agrees),
// read beside javap -c -p of the class in testsuiteutil.jar on 2026-12-07. The field initializers run in
// declaration order in both constructors (javap), the no-argument one included, so every instance builds an
// XMLLogMessageProcessor, which reads the test home (CTSEnvironmentVariable).
//
// The writer of the summary log: the HTML page's log ("writeLogEntry" on the page of the applet registered
// as "logInterface") and the summary XML file. The writer thread works as DetailedLogWriter's
// (translation-conventions.md section 5, src/java/threads.ts): run() parks the thread where Java blocks
// inside hasMessages() (wait() on the empty queue), and the wake-up continues the inner loop at that call
// (loop(held)), without re-testing mTestIsRunning, as Java, blocked in the inner loop's test, does not. The
// locals the thread held when it parked go with it: the handler prints the text local, which keeps the last
// message's HTML when formatMessage throws on the next one (a type 7 with a null text after a written
// message: recorded in the golden, "type 7 with a null name").
//
// The constructor starts the thread before it asks for the page window and makes its HTMLMessageFormatter
// and stores the LogFileGenerator (javap offsets 84-114), and run() makes a formatter when it finds none.
// On the JVM the thread may test mf before the constructor sets it; the extra formatter it would make
// records nothing (its constructor logs nothing and reads the test home, which the oracle's environment
// has), and the constructor's assignment wins either way. The port runs the thread after the constructor
// returns. A message queued before the constructor would race the window too; the scenarios never queue one.
//
// Kept as the original has them, and recorded in the golden (oracle/golden/summary-log-writer.json):
// - Every message is formatted by the HTMLMessageFormatter first, types 7 and 8 included.
// - A type 7 opens the summary file, named by LogFileGenerator.getLogName("LMS", <text>, false), writes the
//   header and then the backlog: the loop runs while i < backlog.size() + 1 as removeFirst() shrinks it, so
//   of n queued messages it writes floor(n / 2) + 1 and drops the rest. The backlog is then null, so a
//   second type 7 is a NullPointerException in run().
// - A type 8 ends the thread: the closing is written and the file closed. Messages queued after it stay.
// - Every other message goes to the page (type and HTML text) and then to the file, or to the backlog when
//   no summary file was created yet. The flag is static: once any writer has created one, every writer
//   writes to its own fw, null or not. Of the types 0 to 27, only a type 6 fails on the way to the file:
//   XMLMessageFormatter throws NullPointerException on it, after the page has the entry.
// - A NullPointerException in the loop (no page window, a null message, a type 7 with a null name or no
//   LogFileGenerator, a second type 7) prints two lines, logs SEVERE and ends the thread, adding the
//   closing and closing the file; for a null message the second line's getMessageType() throws again
//   inside the handler, so the thread dies there (the JVM prints that on System.err, which nothing records).
import { HTMLMessageFormatter } from "./HTMLMessageFormatter.ts";
import type { LogFileGenerator } from "./LogFileGenerator.ts";
import type { LogMessageProcessor } from "./LogMessageProcessor.ts";
import type { MessageFormatter } from "./MessageFormatter.ts";
import { SummaryLogMessageCollection } from "./SummaryLogMessageCollection.ts";
import { XMLLogMessageProcessor } from "./XMLLogMessageProcessor.ts";
import { LogMessage } from "../util/LogMessage.ts";
import { AppletList } from "../testsuite/util/AppletList.ts";
import { registerClass } from "../../../java/classes.ts";
import { JavaLinkedList } from "../../../java/collections.ts";
import { JavaFile, JavaFileOutputStream, JavaOutputStreamWriter } from "../../../java/io.ts";
import { JSObject } from "../../../java/JSObject.ts";
import { Logger, sourceOf } from "../../../java/logging.ts";
import { asJava, caught, deref, isJava, javaCheckCast, javaValueOf } from "../../../java/runtime.ts";
import { System } from "../../../java/system.ts";
import { JavaRunnableThread, parkCurrentJavaThread } from "../../../java/threads.ts";
import type { JavaRunnable } from "../../../java/threads.ts";

const isLogMessage = (v: unknown): v is LogMessage => v instanceof LogMessage;

/** run()'s locals of the outer loop body, held across the wait in hasMessages(). */
type Locals = { logMessage: LogMessage | null; string: string | null; n: number; objectArray: (string | null)[] };
const at = sourceOf("org.adl.logging.SummaryLogWriter");

export class SummaryLogWriter implements JavaRunnable {
  static readonly $javaName: string = "org.adl.logging.SummaryLogWriter";

  // @port java:org.adl.logging.SummaryLogWriter#mSummaryLogWriterThread:Ljava/lang/Thread;
  protected static mSummaryLogWriterThread: JavaRunnableThread | null = null;
  // @port java:org.adl.logging.SummaryLogWriter#mf:Lorg/adl/logging/MessageFormatter;
  protected mf: MessageFormatter | null = null;
  // @port java:org.adl.logging.SummaryLogWriter#mLogMsgProc:Lorg/adl/logging/LogMessageProcessor;
  private mLogMsgProc: LogMessageProcessor | null = null;
  // @port java:org.adl.logging.SummaryLogWriter#mJsroot:Lnetscape/javascript/JSObject;
  private mJsroot: JSObject | null = null;
  // @port java:org.adl.logging.SummaryLogWriter#mLogger:Ljava/util/logging/Logger;
  protected mLogger: Logger | null = null;
  // @port java:org.adl.logging.SummaryLogWriter#mTestIsRunning:Z
  protected mTestIsRunning: boolean = false;
  // @port java:org.adl.logging.SummaryLogWriter#mSummaryLogFileCreated:Z
  private static mSummaryLogFileCreated: boolean = false;
  // @port java:org.adl.logging.SummaryLogWriter#backlog:Ljava/util/LinkedList;
  private backlog: JavaLinkedList<LogMessage | null> | null = null;
  // @port java:org.adl.logging.SummaryLogWriter#summaryLog:Ljava/io/File;
  private summaryLog: JavaFile | null = null;
  // @port java:org.adl.logging.SummaryLogWriter#fw:Ljava/io/OutputStreamWriter;
  protected fw: JavaOutputStreamWriter | null = null;
  // @port java:org.adl.logging.SummaryLogWriter#mLfg:Lorg/adl/logging/LogFileGenerator;
  protected mLfg: LogFileGenerator | null = null;

  // @port java:org.adl.logging.SummaryLogWriter#<clinit>()V
  static $clinit(): void {
    SummaryLogWriter.mSummaryLogFileCreated = false;
    // Not in the class file's <clinit>: the thread static starts at its JVM default, restored here so that
    // reinitializeClasses() resets it as a fresh class loader would.
    SummaryLogWriter.mSummaryLogWriterThread = null;
  }

  /** The field initializers, which javac puts at the start of every constructor. */
  private fields(): void {
    this.mLogMsgProc = XMLLogMessageProcessor.new$S("Summary");
    this.mLogger = Logger.getLogger("org.adl.util.debug.testsuite");
    this.mTestIsRunning = true;
    this.backlog = JavaLinkedList.new$() as JavaLinkedList<LogMessage | null>;
  }

  // @port java:org.adl.logging.SummaryLogWriter#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
    this.fields();
  }
  static new$(): SummaryLogWriter {
    const o = new SummaryLogWriter();
    o.init$();
    return o;
  }

  // @port java:org.adl.logging.SummaryLogWriter#<init>(Lorg/adl/logging/LogFileGenerator;)V
  protected init$O(logFileGenerator: LogFileGenerator | null): void {
    // super(): java.lang.Object
    this.fields();
    deref(this.mLogger).entering("SummaryLogWriter", "SummaryLogWriter()");
    if (SummaryLogWriter.mSummaryLogWriterThread === null) {
      deref(this.mLogger).info("Starting SummaryLogWriterThread", at("<init>"));
      SummaryLogWriter.mSummaryLogWriterThread = JavaRunnableThread.new$RunnableS(this, "SummaryLogWriter");
      SummaryLogWriter.mSummaryLogWriterThread.start();
      const applet = AppletList.getApplet("logInterface");
      this.mJsroot = JSObject.getWindow(applet);
      this.mf = HTMLMessageFormatter.new$();
      this.mLfg = logFileGenerator;
    }
    deref(this.mLogger).exiting("SummaryLogWriter", "SummaryLogWriter()");
  }
  static new$O(logFileGenerator: LogFileGenerator | null): SummaryLogWriter {
    const o = new SummaryLogWriter();
    o.init$O(logFileGenerator);
    return o;
  }

  // @port java:org.adl.logging.SummaryLogWriter#run()V
  run(): void {
    deref(this.mLogger).entering("SummaryLogWriter", "run()");
    if (this.mf === null) {
      this.mf = HTMLMessageFormatter.new$();
    }
    this.loop(null);
  }

  /**
   * run() from its loop on: from the start (resumed null), or from the wait() inside hasMessages() that the
   * thread parked in, with the locals it held there (see the header).
   */
  private loop(resumed: Locals | null): void {
    let resuming = resumed;
    block2: while (resuming !== null || this.mTestIsRunning) {
      let { logMessage, string, n } = resuming ?? { logMessage: null as LogMessage | null, string: "" as string | null, n: -1 };
      const objectArray: (string | null)[] = resuming?.objectArray ?? ["init0", "init1"];
      resuming = null;
      try {
        while (deref(SummaryLogMessageCollection.getInstance()).hasMessages()) {
          logMessage = deref(SummaryLogMessageCollection.getInstance()).getMessage();
          n = deref(logMessage).getMessageType();
          string = deref(this.mf).formatMessage(logMessage);
          if (n === 7 || n === 8) {
            if (n === 7) {
              this.createSummaryLogFile(deref(logMessage).getMessageText());
              continue;
            }
            deref(this.mLogger).finest("ENDLOG message received in SummaryLogWriter.run()", at("run"));
            this.stopLogWritingThread();
            continue block2;
          }
          objectArray[0] = String(deref(logMessage).getMessageType());
          objectArray[1] = string;
          deref(this.mJsroot).call("writeLogEntry", objectArray);
          if (SummaryLogWriter.mSummaryLogFileCreated) {
            this.writeToFile(logMessage);
            continue;
          }
          deref(this.backlog).add(logMessage);
        }
        // hasMessages() returned false: it waited on the empty queue, where Java stays blocked (see the header).
        const held: Locals = { logMessage, string, n, objectArray };
        parkCurrentJavaThread(() => this.loop(held));
        return;
      } catch ($e) {
        const e = caught($e, "NullPointerException");
        System.out.println("NullPointerException in SummaryLogWriter.run():\n" + e);
        System.out.println("msgText is:" + javaValueOf(string) + "\nmsgType is:" + String(deref(logMessage).getMessageType()));
        deref(this.mLogger).severe("NullPointerException in SummaryLogWriter.run()\nmsgType is: " + String(deref(logMessage).getMessageType()) + "\nmsgText is: " + javaValueOf(deref(logMessage).getMessageText()), at("run"));
        this.mTestIsRunning = false;
      }
    }
    this.addClosing();
    this.closeFile();
    deref(this.mLogger).exiting("SummaryLogWriter", "run()");
  }

  // @port java:org.adl.logging.SummaryLogWriter#stopLogWritingThread()V
  protected stopLogWritingThread(): void {
    this.mTestIsRunning = false;
    deref(this.mLogger).info("stopping SummaryLogWriter Thread", at("stopLogWritingThread"));
  }

  // @port java:org.adl.logging.SummaryLogWriter#writeToFile(Lorg/adl/util/LogMessage;)V
  protected writeToFile(logMessage: LogMessage | null): void {
    try {
      const string = deref(this.mLogMsgProc).formatMessage(logMessage);
      deref(this.fw).write$S(string);
      deref(this.fw).flush();
    } catch ($e) {
      const e = caught($e, "IOException");
      deref(this.mLogger).severe("IOException in SummaryLogWriter.writeToFile():\n" + e, at("writeToFile"));
      System.out.println("IOException in SummaryLogWriter.writeToFile():\n" + e);
    }
  }

  // @port java:org.adl.logging.SummaryLogWriter#createSummaryLogFile(Ljava/lang/String;)V
  protected createSummaryLogFile(string: string | null): void {
    try {
      this.summaryLog = new JavaFile(deref(this.mLfg).getLogName("LMS", string, false));
      this.fw = JavaOutputStreamWriter.new$OS(JavaFileOutputStream.new$File(this.summaryLog), "UTF-16");
      deref(this.fw).write$S(deref(this.mLogMsgProc).prepareFile());
      deref(this.fw).flush();
      if (deref(this.backlog).size() > 0) {
        for (let i = 0; i < deref(this.backlog).size() + 1; i++) {
          const logMessage = javaCheckCast(deref(this.backlog).removeFirst(), isLogMessage, "org.adl.util.LogMessage");
          deref(this.fw).write$S(deref(this.mLogMsgProc).formatMessage(logMessage));
        }
        deref(this.fw).flush();
      }
      this.backlog = null;
      SummaryLogWriter.mSummaryLogFileCreated = true;
    } catch ($e) {
      const e = caught($e, "IOException");
      deref(this.mLogger).severe("IOException in SummaryLogWriter.createSummaryLogFile():\n" + e, at("createSummaryLogFile"));
      System.out.println("IOException in SummaryLogWriter.createSummaryLogFile():\n" + e);
    }
  }

  // @port java:org.adl.logging.SummaryLogWriter#addClosing()V
  protected addClosing(): void {
    deref(this.mLogger).entering("SummaryLogWriter", "addClosing()");
    try {
      if (this.fw !== null) {
        this.fw.write$S(deref(this.mLogMsgProc).endFile());
        this.fw.flush();
      }
    } catch ($e) {
      if (isJava($e, "IOException")) {
        const e = deref(asJava($e));
        deref(this.mLogger).severe("IOException occurred in SummaryLogWriter.addClosing():" + e, at("addClosing"));
        System.out.println("IOException occurred in SummaryLogWriter.addClosing():" + e);
        // Dead in the original: fw is tested first, endFile() returns a bundle string (never null), and OutputStreamWriter.write and flush throw only IOException.
        /* node:coverage ignore next */
      } else { const e = caught($e, "NullPointerException"); deref(this.mLogger).severe("NullPointerException in SummaryLogWriter.addClosing():\n" + e, at("addClosing")); }
    }
    deref(this.mLogger).exiting("SummaryLogWriter", "addClosing()");
  }

  // @port java:org.adl.logging.SummaryLogWriter#closeFile()V
  protected closeFile(): void {
    try {
      if (this.fw !== null) {
        this.fw.close();
      }
    } catch ($e) {
      // A close fails only when the disk does: test/summary-log-writer-faults.test.ts.
      if (isJava($e, "IOException")) {
        const e = deref(asJava($e));
        deref(this.mLogger).severe("IOException occurred in SummaryLogWriter.closeFile():" + e, at("closeFile"));
        System.out.println("IOException occurred in SummaryLogWriter.closeFile():" + e);
        // Dead in the original: fw is tested first, and OutputStreamWriter.close throws only IOException.
        /* node:coverage ignore next */
      } else { const e = caught($e, "NullPointerException"); deref(this.mLogger).severe("NullPointerException in SummaryLogWriter.closeFile():\n" + e, at("closeFile")); }
    }
  }

  // @port java:org.adl.logging.SummaryLogWriter#isLogFileCreated()Z
  static isLogFileCreated(): boolean {
    return SummaryLogWriter.mSummaryLogFileCreated;
  }
}

registerClass(SummaryLogWriter);
