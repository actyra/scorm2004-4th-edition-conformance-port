// @port java:org.adl.logging.CurrentDetailedLog
// Translated from port/decompiled/cfr/testsuiteutil/org/adl/logging/CurrentDetailedLog.java (Vineflower agrees
// apart from local names and layout). Writes the detailed log's messages so far to "<folder>currentLog.xml"
// (UTF-16, as the detailed log itself is written) so the running test's log can be viewed, and returns that
// file's path.
//
// Kept as the original has them: the folder is joined to the name with no separator; messages of type 7 are left out; the writer is flushed and never closed; only an
// IOException is caught (it is logged at SEVERE and the path is still returned), so a null list, an element
// that is not a LogMessage (ClassCastException) or a null element (NullPointerException) end the method.
import { XMLLogMessageProcessor } from "./XMLLogMessageProcessor.ts";
import { LogMessage } from "../util/LogMessage.ts";
import { Logger, sourceOf } from "../../../java/logging.ts";
import { JavaFile, JavaFileOutputStream, JavaOutputStreamWriter } from "../../../java/io.ts";
import type { JavaLinkedList } from "../../../java/collections.ts";
import { caught, deref, javaCheckCast } from "../../../java/runtime.ts";
import { registerClass } from "../../../java/classes.ts";

const at = sourceOf("org.adl.logging.CurrentDetailedLog");
const isLogMessage = (v: unknown): v is LogMessage => v instanceof LogMessage;

export class CurrentDetailedLog {
  static readonly $javaName: string = "org.adl.logging.CurrentDetailedLog";

  // @port java:org.adl.logging.CurrentDetailedLog#proc:Lorg/adl/logging/XMLLogMessageProcessor;
  private proc: XMLLogMessageProcessor | null = null;
  // @port java:org.adl.logging.CurrentDetailedLog#mLogger:Ljava/util/logging/Logger;
  private mLogger: Logger | null = null;

  // @port java:org.adl.logging.CurrentDetailedLog#<init>()V
  private init$(): void {
    // super(): java.lang.Object
    this.proc = XMLLogMessageProcessor.new$S("Detailed");
  }
  static new$(): CurrentDetailedLog {
    const o = new CurrentDetailedLog();
    o.init$();
    return o;
  }

  // @port java:org.adl.logging.CurrentDetailedLog#viewLog(Ljava/lang/String;Ljava/util/LinkedList;)Ljava/lang/String;
  viewLog(string: string | null, linkedList: JavaLinkedList<unknown> | null): string {
    this.mLogger = Logger.getLogger("org.adl.util.debug.testsuite");
    deref(this.mLogger).entering("CurrentDetailedLog", "viewLog()");
    deref(this.mLogger).finer("size of msgs collection is: " + deref(linkedList).size(), at("viewLog"));
    const string2 = string + "currentLog.xml";
    deref(this.mLogger).info("value of currentLog is: " + string2, at("viewLog"));
    const file = new JavaFile(string2);
    try {
      const outputStreamWriter = JavaOutputStreamWriter.new$OS(JavaFileOutputStream.new$File(file), "UTF-16");
      outputStreamWriter.write$S(deref(this.proc).prepareFile());
      for (let i = 0; i < deref(linkedList).size(); ++i) {
        if (deref(javaCheckCast(deref(linkedList).get(i), isLogMessage, "org.adl.util.LogMessage")).getMessageType() === 7) continue;
        outputStreamWriter.write$S(deref(this.proc).formatMessage(javaCheckCast(deref(linkedList).get(i), isLogMessage, "org.adl.util.LogMessage")));
      }
      outputStreamWriter.write$S(deref(this.proc).endFile());
      outputStreamWriter.flush();
    } catch ($e) {
      caught($e, "IOException");
      deref(this.mLogger).severe("IOException occurred in CurrentDetailedLog()", at("viewLog"));
    }
    deref(this.mLogger).exiting("CurrentDetailedLog", "viewLog()");
    return file.getPath();
  }
}

registerClass(CurrentDetailedLog);
