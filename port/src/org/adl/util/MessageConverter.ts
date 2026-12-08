// @port java:org.adl.util.MessageConverter
// Translated from port/decompiled/cfr/util/org/adl/util/MessageConverter.java (Vineflower agrees apart from
// local names and layout). Reads one line of a written XML log (<header>, <message>, <link> or <other>) back
// into a LogMessage; a link's text is prefixed with the log folder.
//
// Kept as the original has them: a line with none of the four prefixes leaves the message null, and the
// fine record's getMessageType() throws NullPointerException; a type attribute that names no known type gives
// type -1; the text runs from the first '>' to the first closing tag of the kind, so a line without one, or
// with them out of order, fails in substring with StringIndexOutOfBoundsException; a link's name is read
// from six characters after "name=" to the first "\">", whatever lies between.
import { LogMessage } from "./LogMessage.ts";
import { Logger, sourceOf } from "../../../java/logging.ts";
import { deref, javaSubstring } from "../../../java/runtime.ts";
import { registerClass } from "../../../java/classes.ts";

const at = sourceOf("org.adl.util.MessageConverter");

export class MessageConverter {
  static readonly $javaName: string = "org.adl.util.MessageConverter";

  // @port java:org.adl.util.MessageConverter#mLogFolder:Ljava/lang/String;
  private mLogFolder: string | null = null;
  // @port java:org.adl.util.MessageConverter#mLogger:Ljava/util/logging/Logger;
  private mLogger: Logger | null = null;

  // @port java:org.adl.util.MessageConverter#<init>(Ljava/lang/String;)V
  private init$S(string: string | null): void {
    // super(): java.lang.Object
    this.mLogger = Logger.getLogger("org.adl.util.debug.testsuite");
    this.mLogFolder = string;
  }
  static new$S(string: string | null): MessageConverter {
    const o = new MessageConverter();
    o.init$S(string);
    return o;
  }

  // @port java:org.adl.util.MessageConverter#convertToLogMessage(Ljava/lang/String;)Lorg/adl/util/LogMessage;
  convertToLogMessage(string: string | null): LogMessage | null {
    deref(this.mLogger).entering("MessageConverter", "convertToLogMessage()");
    deref(this.mLogger).finest("inMsg is: " + string, at("convertToLogMessage"));
    let logMessage: LogMessage | null = null;
    if (deref(string).startsWith("<header")) {
      logMessage = this.parseHeader(deref(string));
    } else if (deref(string).startsWith("<message")) {
      logMessage = this.parseMessage(deref(string));
    } else if (deref(string).startsWith("<link")) {
      logMessage = this.parseLink(deref(string));
    } else if (deref(string).startsWith("<other")) {
      logMessage = this.parseOther(deref(string));
    }
    deref(this.mLogger).fine("returning msgType: " + deref(logMessage).getMessageType() + " msgText: " + deref(logMessage).getMessageText(), at("convertToLogMessage"));
    deref(this.mLogger).exiting("MessageConverter", "convertToLogMessage()");
    return logMessage;
  }

  // @port java:org.adl.util.MessageConverter#parseHeader(Ljava/lang/String;)Lorg/adl/util/LogMessage;
  private parseHeader(string: string): LogMessage {
    let n = -1;
    if (string.indexOf('type="head') > 0) {
      n = 10;
    } else if (string.indexOf('type="warn') > 0) {
      n = 14;
    } else if (string.indexOf('type="info') > 0) {
      n = 13;
    }
    const string2 = this.getMessageText(string, 1);
    const logMessage = LogMessage.new$IS(n, string2);
    return logMessage;
  }

  // @port java:org.adl.util.MessageConverter#parseMessage(Ljava/lang/String;)Lorg/adl/util/LogMessage;
  private parseMessage(string: string): LogMessage {
    let n = -1;
    if (string.indexOf('type="warn') > 0) {
      n = 1;
    } else if (string.indexOf('type="other') > 0) {
      n = 9;
    } else if (string.indexOf('type="info') > 0) {
      n = 0;
    } else if (string.indexOf('type="pass') > 0) {
      n = 2;
    } else if (string.indexOf('type="fail') > 0) {
      n = 3;
    }
    const string2 = this.getMessageText(string, 2);
    const logMessage = LogMessage.new$IS(n, string2);
    return logMessage;
  }

  // @port java:org.adl.util.MessageConverter#parseLink(Ljava/lang/String;)Lorg/adl/util/LogMessage;
  private parseLink(string: string): LogMessage {
    let n = -1;
    if (string.indexOf('type="LMS') > 0) {
      n = 24;
    }
    const string2 = javaSubstring(string, string.indexOf("name=") + 6, string.indexOf('">'));
    const string3 = this.mLogFolder + String(this.getMessageText(string, 3));
    const logMessage = LogMessage.new$ISS(n, string3, string2);
    return logMessage;
  }

  // @port java:org.adl.util.MessageConverter#parseOther(Ljava/lang/String;)Lorg/adl/util/LogMessage;
  private parseOther(string: string): LogMessage {
    const n = 16;
    const string2 = this.getMessageText(string, 4);
    const string3 = javaSubstring(string, string.indexOf('"') + 1, string.lastIndexOf('"'));
    const logMessage = LogMessage.new$ISS(n, string2, string3);
    return logMessage;
  }

  // @port java:org.adl.util.MessageConverter#getMessageText(Ljava/lang/String;I)Ljava/lang/String;
  private getMessageText(string: string, n: number): string | null {
    let string2: string | null = null;
    switch (n) {
      case 1: {
        string2 = javaSubstring(string, string.indexOf(">") + 1, string.indexOf("</head"));
        break;
      }
      case 2: {
        string2 = javaSubstring(string, string.indexOf(">") + 1, string.indexOf("</mess"));
        break;
      }
      case 3: {
        string2 = javaSubstring(string, string.indexOf(">") + 1, string.indexOf("</link"));
        break;
      }
      case 4: {
        string2 = javaSubstring(string, string.indexOf(">") + 1, string.indexOf("</other"));
      }
    }
    return string2;
  }
}

registerClass(MessageConverter);
