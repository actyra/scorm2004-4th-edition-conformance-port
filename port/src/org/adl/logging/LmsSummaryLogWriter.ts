// @port java:org.adl.logging.LmsSummaryLogWriter
// Translated from port/decompiled/cfr/testsuiteutil/org/adl/logging/LmsSummaryLogWriter.java (Vineflower
// agrees), read beside javap -c -p of the class in testsuiteutil.jar on 2026-12-07. Both constructors'
// super() is SummaryLogWriter(), which runs that class's field initializers (an XMLLogMessageProcessor, the
// logger, mTestIsRunning true, an empty backlog) and nothing else: no page window, no formatter.
//
// The LMS test's summary writer: the summary XML file only, no page. Its thread shares SummaryLogWriter's
// static, so whichever of the two classes is made first owns the one writer thread. The thread works as
// SummaryLogWriter's (see that file's header): run() parks where Java blocks inside hasMessages(), and the
// wake-up continues the inner loop at that call with the locals the thread held (lmsLoop(held)).
//
// Kept as the original has them, and recorded in the golden (oracle/golden/summary-log-writer.json):
// - The LogFileGenerator constructor logs no entering/exiting; the OutputStreamWriter one does, and stores
//   the writer after it has started the thread.
// - A type 7 opens the summary file named "LMS", whatever its text; a type 8 ends the thread (the closing,
//   then the close); every other message is written to fw, null or not (a NullPointerException with no file
//   open), and never to the backlog.
// - The NullPointerException handler prints "msgText is:" with the text always "" (nothing assigns it), and
//   for a null message throws again inside the handler, so the thread dies there.
import { SummaryLogWriter } from "./SummaryLogWriter.ts";
import type { LogFileGenerator } from "./LogFileGenerator.ts";
import { SummaryLogMessageCollection } from "./SummaryLogMessageCollection.ts";
import type { LogMessage } from "../util/LogMessage.ts";
import { registerClass } from "../../../java/classes.ts";
import type { JavaOutputStreamWriter } from "../../../java/io.ts";
import { sourceOf } from "../../../java/logging.ts";
import { caught, deref, javaValueOf } from "../../../java/runtime.ts";
import { System } from "../../../java/system.ts";
import { JavaRunnableThread, parkCurrentJavaThread } from "../../../java/threads.ts";
import type { JavaRunnable } from "../../../java/threads.ts";

const at = sourceOf("org.adl.logging.LmsSummaryLogWriter");

export class LmsSummaryLogWriter extends SummaryLogWriter implements JavaRunnable {
  static override readonly $javaName: string = "org.adl.logging.LmsSummaryLogWriter";

  // @port java:org.adl.logging.LmsSummaryLogWriter#<init>(Lorg/adl/logging/LogFileGenerator;)V
  protected init$LogFileGenerator(logFileGenerator: LogFileGenerator | null): void {
    super.init$();
    this.mLfg = logFileGenerator;
    this.init();
  }
  static new$LogFileGenerator(logFileGenerator: LogFileGenerator | null): LmsSummaryLogWriter {
    const o = new LmsSummaryLogWriter();
    o.init$LogFileGenerator(logFileGenerator);
    return o;
  }

  // @port java:org.adl.logging.LmsSummaryLogWriter#<init>(Ljava/io/OutputStreamWriter;)V
  protected init$OutputStreamWriter(outputStreamWriter: JavaOutputStreamWriter | null): void {
    super.init$();
    deref(this.mLogger).entering("LmsSummaryLogWriter", "LmsSummaryLogWriter()");
    this.init();
    this.fw = outputStreamWriter;
    deref(this.mLogger).exiting("LmsSummaryLogWriter", "LmsSummaryLogWriter()");
  }
  static new$OutputStreamWriter(outputStreamWriter: JavaOutputStreamWriter | null): LmsSummaryLogWriter {
    const o = new LmsSummaryLogWriter();
    o.init$OutputStreamWriter(outputStreamWriter);
    return o;
  }

  // @port java:org.adl.logging.LmsSummaryLogWriter#init()V
  private init(): void {
    if (SummaryLogWriter.mSummaryLogWriterThread === null) {
      deref(this.mLogger).info("Starting LmsSummaryLogWriterThread", at("init"));
      SummaryLogWriter.mSummaryLogWriterThread = JavaRunnableThread.new$RunnableS(this, "LmsSummaryLogWriter");
      SummaryLogWriter.mSummaryLogWriterThread.start();
    }
  }

  // @port java:org.adl.logging.LmsSummaryLogWriter#run()V
  override run(): void {
    deref(this.mLogger).entering("LmsSummaryLogWriter", "run()");
    this.lmsLoop(null);
  }

  /**
   * run() from its loop on: from the start (resumed null), or from the wait() inside hasMessages() that the
   * thread parked in, with the locals it held there (see SummaryLogWriter's header).
   */
  private lmsLoop(resumed: { logMessage: LogMessage | null; n: number } | null): void {
    let resuming = resumed;
    block2: while (resuming !== null || this.mTestIsRunning) {
      let { logMessage, n } = resuming ?? { logMessage: null as LogMessage | null, n: -1 };
      // Nothing assigns the text local after its "", so it is the same whether the thread parked or not.
      const string: string | null = "";
      resuming = null;
      try {
        while (deref(SummaryLogMessageCollection.getInstance()).hasMessages()) {
          logMessage = deref(SummaryLogMessageCollection.getInstance()).getMessage();
          n = deref(logMessage).getMessageType();
          if (n === 7 || n === 8) {
            if (n === 7) {
              this.createSummaryLogFile("LMS");
              continue;
            }
            this.stopLogWritingThread();
            continue block2;
          }
          this.writeToFile(logMessage);
        }
        // hasMessages() returned false: it waited on the empty queue, where Java stays blocked.
        const held = { logMessage, n };
        parkCurrentJavaThread(() => this.lmsLoop(held));
        return;
      } catch ($e) {
        const e = caught($e, "NullPointerException");
        System.out.println("NullPointerException in LmsSummaryLogWriter.run():\n" + e);
        System.out.println("msgText is:" + javaValueOf(string) + "\nmsgType is:" + String(deref(logMessage).getMessageType()));
        deref(this.mLogger).severe("NullPointerException in LmsSummaryLogWriter.run()\nmsgType is: " + String(deref(logMessage).getMessageType()) + "\nmsgText is: " + javaValueOf(deref(logMessage).getMessageText()), at("run"));
        this.mTestIsRunning = false;
      }
    }
    this.addClosing();
    this.closeFile();
    deref(this.mLogger).exiting("LmsSummaryLogWriter", "run()");
  }
}

registerClass(LmsSummaryLogWriter);
