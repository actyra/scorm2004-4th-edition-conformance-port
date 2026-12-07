// @port java:org.adl.logging.MessageFormatter
// Translated from port/decompiled/cfr/testsuiteutil/org/adl/logging/MessageFormatter.java (Vineflower agrees
// apart from local names and layout). The base of the log formatters (XMLMessageFormatter,
// HTMLMessageFormatter): formatMessage is theirs; this class escapes message text for the log files.
//
// Kept as the original has them:
// - formatMessageText escapes & " < > [ ] ' one character class at a time, in that order, each pass only if
//   the text still holds that character; the "&" pass comes first, so the entities the later passes write
//   are not escaped again. The exact text "&lt;HR&gt;" is returned unchanged (it is the log's horizontal
//   rule); any other text with "&" in it has its "&" escaped, including ones already part of an entity.
// - The test for "\" has an empty body in the class file (javac kept the indexOf call and the branch).
// - replace(s, target, replacement) replaces left to right, resuming after the inserted text. With an
//   empty target it never ends (indexOf("") finds a match at every position, and an empty replacement
//   does not move past it), so no scenario passes one; no ADL caller does (each passes a literal).
import type { LogMessage } from "../util/LogMessage.ts";
import { deref, javaSubstring } from "../../../java/runtime.ts";
import { registerClass } from "../../../java/classes.ts";

export abstract class MessageFormatter {
  static readonly $javaName: string = "org.adl.logging.MessageFormatter";

  // @port java:org.adl.logging.MessageFormatter#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
  }

  // @port java:org.adl.logging.MessageFormatter#formatMessage(Lorg/adl/util/LogMessage;)Ljava/lang/String;
  abstract formatMessage(var1: LogMessage | null): string | null;

  // @port java:org.adl.logging.MessageFormatter#formatMessageText(Ljava/lang/String;)Ljava/lang/String;
  // Java protected, which includes package access: XMLLogMessageProcessor calls it on its formatter.
  formatMessageText(string: string | null): string | null {
    if (deref(string).indexOf("&") !== -1) {
      if (string === "&lt;HR&gt;") {
        return string;
      }
      string = this.replace(string, "&", "&amp;");
    }
    if (deref(string).indexOf("\"") !== -1) {
      string = this.replace(string, "\"", "&quot;");
    }
    if (deref(string).indexOf("<") !== -1) {
      string = this.replace(string, "<", "&lt;");
    }
    if (deref(string).indexOf(">") !== -1) {
      string = this.replace(string, ">", "&gt;");
    }
    if (deref(string).indexOf("[") !== -1) {
      string = this.replace(string, "[", "&#91;");
    }
    if (deref(string).indexOf("]") !== -1) {
      string = this.replace(string, "]", "&#93;");
    }
    if (deref(string).indexOf("'") !== -1) {
      string = this.replace(string, "'", "&#39;");
    }
    if (deref(string).indexOf("\\") !== -1) {
      // empty if block (as in the class file)
    }
    return string;
  }

  // @port java:org.adl.logging.MessageFormatter#replace(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;
  protected replace(string: string | null, string2: string | null, string3: string | null): string | null {
    let n = 0;
    let n2 = -1;
    while ((n2 = deref(string).indexOf(deref(string2), n)) !== -1) {
      const string4 = javaSubstring(deref(string), 0, n2) + String(string3) + javaSubstring(deref(string), n2 + deref(string2).length);
      string = string4;
      n = n2 + deref(string3).length;
    }
    return string;
  }
}

registerClass(MessageFormatter);
