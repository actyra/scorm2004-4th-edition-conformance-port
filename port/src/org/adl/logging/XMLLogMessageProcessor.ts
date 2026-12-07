// @port java:org.adl.logging.XMLLogMessageProcessor
// Translated from port/decompiled/cfr/testsuiteutil/org/adl/logging/XMLLogMessageProcessor.java (Vineflower
// agrees apart from local names and layout; the constructor's field order follows javap -c -p). Wraps an
// XMLMessageFormatter for the XML summary and detailed logs: the file's header (XML declaration, the
// stylesheet for "Summary" or any other name, the root element, the test home), each message, and the
// closing element.
//
// Kept as the original has them, and recorded in the golden (oracle/golden/log-formatters.json):
// - Any name other than "Summary" (case-sensitive) gets the detailed stylesheet; a null name throws
//   NullPointerException.
// - The header reads the test home through CTSEnvironmentVariable, so it is the value cached by the first
//   lookup in the class loader, whichever variable that read.
// - The first message of each link type (18 metadata, 17 SCO, 24 LMS) is preceded by a heading
//   (type 16, "TH"); mLMSLinkFound has no initializer, so it starts at the JVM default, false, as the
//   other two do. mRtnMsg is set to "" at the start of every call, so a heading goes out once, before the
//   first link of its type only.
// - A null LogMessage throws NullPointerException after the "entering" record; the "exiting" record is
//   then never made.
import type { LogMessageProcessor } from "./LogMessageProcessor.ts";
import type { MessageFormatter } from "./MessageFormatter.ts";
import { XMLMessageFormatter } from "./XMLMessageFormatter.ts";
import { LoggingMessages } from "./LoggingMessages.ts";
import { CTSEnvironmentVariable } from "../testsuite/util/CTSEnvironmentVariable.ts";
import { LogMessage } from "../util/LogMessage.ts";
import { Logger, sourceOf } from "../../../java/logging.ts";
import { deref } from "../../../java/runtime.ts";
import { registerClass } from "../../../java/classes.ts";

const at = sourceOf("org.adl.logging.XMLLogMessageProcessor");

export class XMLLogMessageProcessor implements LogMessageProcessor {
  static readonly $javaName: string = "org.adl.logging.XMLLogMessageProcessor";

  // @port java:org.adl.logging.XMLLogMessageProcessor#mf:Lorg/adl/logging/MessageFormatter;
  mf: MessageFormatter | null = null;
  // @port java:org.adl.logging.XMLLogMessageProcessor#mMDLinkFound:Z
  private mMDLinkFound: boolean = false;
  // @port java:org.adl.logging.XMLLogMessageProcessor#mSCOLinkFound:Z
  private mSCOLinkFound: boolean = false;
  // @port java:org.adl.logging.XMLLogMessageProcessor#mLMSLinkFound:Z
  private mLMSLinkFound: boolean = false;
  // @port java:org.adl.logging.XMLLogMessageProcessor#mRtnMsg:Ljava/lang/String;
  private mRtnMsg: string | null = null;
  // @port java:org.adl.logging.XMLLogMessageProcessor#mStylesheet:Ljava/lang/String;
  private mStylesheet: string | null = null;
  // @port java:org.adl.logging.XMLLogMessageProcessor#mXMLHeader:Ljava/lang/String;
  private mXMLHeader: string | null = null;
  // @port java:org.adl.logging.XMLLogMessageProcessor#mLogger:Ljava/util/logging/Logger;
  private mLogger: Logger | null = null;

  // @port java:org.adl.logging.XMLLogMessageProcessor#<init>(Ljava/lang/String;)V
  private init$S(string: string | null): void {
    // super(): java.lang.Object
    this.mMDLinkFound = false;
    this.mSCOLinkFound = false;
    this.mRtnMsg = "";
    this.mStylesheet = "";
    this.mXMLHeader = "";
    this.mLogger = Logger.getLogger("org.adl.util.debug.testsuite");
    this.mf = XMLMessageFormatter.new$();
    this.mStylesheet = deref(string) === "Summary" ? LoggingMessages.getString$S("XMLLogMessageProcessor.xmlStylesheetSummary") : LoggingMessages.getString$S("XMLLogMessageProcessor.xmlStylesheetDetailed");
    this.mXMLHeader = LoggingMessages.getString$S("XMLLogMessageProcessor.xmlDeclaration") + "\n" + this.mStylesheet + "\n" + LoggingMessages.getString$S("XMLLogMessageProcessor.openingRootElement") + "\n" + LoggingMessages.getString$SS("XMLLogMessageProcessor.envVar", this.mf.formatMessageText(CTSEnvironmentVariable.getCTSEnvironmentVariable())) + "\n";
  }
  static new$S(string: string | null): XMLLogMessageProcessor {
    const o = new XMLLogMessageProcessor();
    o.init$S(string);
    return o;
  }

  // @port java:org.adl.logging.XMLLogMessageProcessor#prepareFile()Ljava/lang/String;
  prepareFile(): string | null {
    return this.mXMLHeader;
  }

  // @port java:org.adl.logging.XMLLogMessageProcessor#formatMessage(Lorg/adl/util/LogMessage;)Ljava/lang/String;
  formatMessage(logMessage: LogMessage | null): string | null {
    deref(this.mLogger).entering("XMLLogMessageProcessor", "formatMessage");
    deref(this.mLogger).finest("messageType is: " + deref(logMessage).getMessageType() + "\tmessageText is: " + deref(logMessage).getMessageText(), at("formatMessage"));
    this.mRtnMsg = "";
    if (deref(logMessage).getMessageType() === 18) {
      if (!this.mMDLinkFound) {
        this.mRtnMsg = deref(this.mf).formatMessage(LogMessage.new$ISS(16, "TH", "MD"));
        this.mMDLinkFound = true;
      }
    } else if (deref(logMessage).getMessageType() === 17) {
      if (!this.mSCOLinkFound) {
        this.mRtnMsg = deref(this.mf).formatMessage(LogMessage.new$ISS(16, "TH", "SCO"));
        this.mSCOLinkFound = true;
      }
    } else if (deref(logMessage).getMessageType() === 24 && !this.mLMSLinkFound) {
      this.mRtnMsg = deref(this.mf).formatMessage(LogMessage.new$ISS(16, "TH", "LMS"));
      this.mLMSLinkFound = true;
    }
    deref(this.mLogger).exiting("XMLLogMessageProcessor", "formatMessage");
    return String(this.mRtnMsg) + String(deref(this.mf).formatMessage(logMessage));
  }

  // @port java:org.adl.logging.XMLLogMessageProcessor#endFile()Ljava/lang/String;
  endFile(): string | null {
    return LoggingMessages.getString$S("XMLLogMessageProcessor.closingRootElement");
  }
}

registerClass(XMLLogMessageProcessor);
