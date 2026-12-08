// @port java:org.adl.logging.UIMessageProcessor
// Translated from port/decompiled/cfr/testsuiteutil/org/adl/logging/UIMessageProcessor.java (Vineflower
// agrees apart from local names and layout). Routes a message from the user interface to the detailed log, the summary log or both;
// any other request number prints an error to System.out and logs nothing. Each log gets its own
// LogMessage, so the two queues never share one.
import { DetailedLogMessageCollection } from "./DetailedLogMessageCollection.ts";
import { SummaryLogMessageCollection } from "./SummaryLogMessageCollection.ts";
import { LogMessage } from "../util/LogMessage.ts";
import { System } from "../../../java/system.ts";
import { deref, javaValueOf } from "../../../java/runtime.ts";
import { registerClass } from "../../../java/classes.ts";

export class UIMessageProcessor {
  static readonly $javaName: string = "org.adl.logging.UIMessageProcessor";

  // @port java:org.adl.logging.UIMessageProcessor#BOTH:I
  static readonly BOTH: number = 0;
  // @port java:org.adl.logging.UIMessageProcessor#DLOG:I
  static readonly DLOG: number = 1;
  // @port java:org.adl.logging.UIMessageProcessor#SLOG:I
  static readonly SLOG: number = 2;

  // @port java:org.adl.logging.UIMessageProcessor#<init>()V
  private init$(): void {
    // super(): java.lang.Object
  }
  static new$(): UIMessageProcessor {
    const o = new UIMessageProcessor();
    o.init$();
    return o;
  }

  // @port java:org.adl.logging.UIMessageProcessor#writeLogEntry(IILjava/lang/String;)V
  writeLogEntry(n: number, n2: number, string: string | null): void {
    switch (n) {
      case 0: {
        DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(n2, string));
        deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(n2, string));
        break;
      }
      case 1: {
        DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(n2, string));
        break;
      }
      case 2: {
        deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(n2, string));
        break;
      }
      default: {
        System.out.println("UIMessageProcessor.writeLogEntry() - \tError: Hit the default case.\n\tLog request should have been 0, 1 or 2.\n\tThe log request received was: " + n + "\n\tThe message type received was: " + n2 + "\n\tThe message text received was: " + javaValueOf(string));
      }
    }
  }
}

registerClass(UIMessageProcessor);
