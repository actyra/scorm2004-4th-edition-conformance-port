// @port java:org.adl.logging.XMLMessageFormatter
// Translated from port/decompiled/cfr/testsuiteutil/org/adl/logging/XMLMessageFormatter.java (Vineflower
// agrees apart from local names and layout). Formats a LogMessage as one line of the XML log: the element
// and the CSS class come from the message type, the text is escaped by MessageFormatter.formatMessageText
// after each "&nbsp;" becomes a space.
//
// Kept as the original has them:
// - msgTypes has 27 slots and the constructor fills all but 6, 7, 8 and 16. Types 6, 7 and 8 reach the
//   default case with a null class name, and LoggingMessages.getString throws NullPointerException on it
//   (its mkRegxReady dereferences the argument; recorded on Java 8). Type 16 has its own case and never
//   reads its slot. A type outside 0..26 throws ArrayIndexOutOfBoundsException. Either way the "entering"
//   log record is made and the "exiting" one is not.
// - The link types (17, 18, 19, 24) keep the text after the last File.separator ("\" on Windows, see
//   src/java/io.ts), the file name of a path.
// - Type 23 ("retry") puts the raw message text in the element, not the escaped text; type 16 puts the
//   escaped text and the test ID.
// - A null message text throws NullPointerException from replaceAll; a null LogMessage from
//   getMessageType, after the "entering" record.
import { MessageFormatter } from "./MessageFormatter.ts";
import { LoggingMessages } from "./LoggingMessages.ts";
import type { LogMessage } from "../util/LogMessage.ts";
import { Logger } from "../../../java/logging.ts";
import { JavaFile } from "../../../java/io.ts";
import { at, aset, deref, javaSubstring } from "../../../java/runtime.ts";
import { javaReplaceAll } from "../../../java/regex.ts";
import { registerClass } from "../../../java/classes.ts";

export class XMLMessageFormatter extends MessageFormatter {
  static override readonly $javaName: string = "org.adl.logging.XMLMessageFormatter";

  // @port java:org.adl.logging.XMLMessageFormatter#msgTypes:[Ljava/lang/String;
  private msgTypes: (string | null)[] | null = null;
  // @port java:org.adl.logging.XMLMessageFormatter#mLogger:Ljava/util/logging/Logger;
  private mLogger$$XMLMessageFormatter: Logger | null = null;

  // @port java:org.adl.logging.XMLMessageFormatter#<init>()V
  protected override init$(): void {
    super.init$();
    this.msgTypes = new Array<string | null>(27).fill(null);
    this.mLogger$$XMLMessageFormatter = Logger.getLogger("org.adl.util.debug.testsuite");
    aset(this.msgTypes, 0, LoggingMessages.getString$S("MessageFormatter.info"));
    aset(this.msgTypes, 1, LoggingMessages.getString$S("MessageFormatter.warn"));
    aset(this.msgTypes, 2, LoggingMessages.getString$S("MessageFormatter.pass"));
    aset(this.msgTypes, 3, LoggingMessages.getString$S("MessageFormatter.fail"));
    aset(this.msgTypes, 4, LoggingMessages.getString$S("MessageFormatter.term"));
    aset(this.msgTypes, 5, LoggingMessages.getString$S("MessageFormatter.conf"));
    aset(this.msgTypes, 9, LoggingMessages.getString$S("MessageFormatter.other"));
    aset(this.msgTypes, 10, LoggingMessages.getString$S("MessageFormatter.head"));
    aset(this.msgTypes, 11, LoggingMessages.getString$S("MessageFormatter.title"));
    aset(this.msgTypes, 12, LoggingMessages.getString$S("MessageFormatter.sub"));
    aset(this.msgTypes, 13, LoggingMessages.getString$S("MessageFormatter.headinfo"));
    aset(this.msgTypes, 14, LoggingMessages.getString$S("MessageFormatter.headwarn"));
    aset(this.msgTypes, 15, LoggingMessages.getString$S("MessageFormatter.sublogSubheading"));
    aset(this.msgTypes, 17, LoggingMessages.getString$S("MessageFormatter.scoLinkTxt"));
    aset(this.msgTypes, 18, LoggingMessages.getString$S("MessageFormatter.mdLinkTxt"));
    aset(this.msgTypes, 19, LoggingMessages.getString$S("MessageFormatter.cpLinkTxt"));
    aset(this.msgTypes, 20, LoggingMessages.getString$S("MessageFormatter.manifestLinkTxt"));
    aset(this.msgTypes, 21, LoggingMessages.getString$S("MessageFormatter.head"));
    aset(this.msgTypes, 22, LoggingMessages.getString$S("MessageFormatter.save"));
    aset(this.msgTypes, 23, LoggingMessages.getString$S("MessageFormatter.retry"));
    aset(this.msgTypes, 24, LoggingMessages.getString$S("MessageFormatter.lmsLinkTxt"));
    aset(this.msgTypes, 25, LoggingMessages.getString$S("MessageFormatter.abort"));
    aset(this.msgTypes, 26, LoggingMessages.getString$S("MessageFormatter.stop"));
  }
  static new$(): XMLMessageFormatter {
    const o = new XMLMessageFormatter();
    o.init$();
    return o;
  }

  // @port java:org.adl.logging.XMLMessageFormatter#formatMessage(Lorg/adl/util/LogMessage;)Ljava/lang/String;
  formatMessage(logMessage: LogMessage | null): string | null {
    deref(this.mLogger$$XMLMessageFormatter).entering("XMLMessageFormatter", "formatMessage");
    const n = deref(logMessage).getMessageType();
    const string = this.formatMessageText(javaReplaceAll(deref(logMessage).getMessageText(), "&nbsp;", " "));
    switch (n) {
      case 10:
      case 13:
      case 14: {
        const string2 = LoggingMessages.getString$SSS("XMLMessageFormatter.headerElement", at(this.msgTypes, n), string) + "\n";
        deref(this.mLogger$$XMLMessageFormatter).exiting("XMLMessageFormatter", "formatMessage");
        return string2;
      }
      case 11:
      case 12: {
        const string3 = LoggingMessages.getString$SSS("XMLMessageFormatter.titleElement", at(this.msgTypes, n), string) + "\n";
        deref(this.mLogger$$XMLMessageFormatter).exiting("XMLMessageFormatter", "formatMessage");
        return string3;
      }
      case 18: {
        const string4 = javaSubstring(deref(string), deref(string).lastIndexOf(JavaFile.separator) + 1, deref(string).length);
        const string5 = LoggingMessages.getString$SSSS("XMLMessageFormatter.linkElement", "MD", deref(logMessage).getTestID(), string4) + "\n";
        deref(this.mLogger$$XMLMessageFormatter).exiting("XMLMessageFormatter", "formatMessage");
        return string5;
      }
      case 17: {
        const string6 = javaSubstring(deref(string), deref(string).lastIndexOf(JavaFile.separator) + 1, deref(string).length);
        const string7 = LoggingMessages.getString$SSSS("XMLMessageFormatter.linkElement", "SCO", deref(logMessage).getTestID(), string6) + "\n";
        deref(this.mLogger$$XMLMessageFormatter).exiting("XMLMessageFormatter", "formatMessage");
        return string7;
      }
      case 19: {
        const string8 = javaSubstring(deref(string), deref(string).lastIndexOf(JavaFile.separator) + 1, deref(string).length);
        const string9 = LoggingMessages.getString$SSSS("XMLMessageFormatter.linkElement", "CP", deref(logMessage).getTestID(), string8) + "\n";
        deref(this.mLogger$$XMLMessageFormatter).exiting("XMLMessageFormatter", "formatMessage");
        return string9;
      }
      case 24: {
        const string10 = javaSubstring(deref(string), deref(string).lastIndexOf(JavaFile.separator) + 1, deref(string).length);
        const string11 = LoggingMessages.getString$SSSS("XMLMessageFormatter.linkElement", "LMS", deref(logMessage).getTestID(), string10) + "\n";
        deref(this.mLogger$$XMLMessageFormatter).exiting("XMLMessageFormatter", "formatMessage");
        return string11;
      }
      case 16: {
        const string12 = LoggingMessages.getString$SSS("XMLMessageFormatter.otherElement", string, deref(logMessage).getTestID()) + "\n";
        deref(this.mLogger$$XMLMessageFormatter).exiting("XMLMessageFormatter", "formatMessage");
        return string12;
      }
      case 23: {
        const string13 = LoggingMessages.getString$SSS("XMLMessageFormatter.otherElement", "retry", deref(logMessage).getMessageText()) + "\n";
        deref(this.mLogger$$XMLMessageFormatter).exiting("XMLMessageFormatter", "formatMessage");
        return string13;
      }
    }
    const string14 = LoggingMessages.getString$SSS("XMLMessageFormatter.msgElement", at(this.msgTypes, n), string) + "\n";
    deref(this.mLogger$$XMLMessageFormatter).exiting("XMLMessageFormatter", "formatMessage");
    return string14;
  }
}

registerClass(XMLMessageFormatter);
