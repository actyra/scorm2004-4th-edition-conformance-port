// @port java:org.adl.logging.HTMLMessageFormatter
// Translated from port/decompiled/cfr/testsuiteutil/org/adl/logging/HTMLMessageFormatter.java (Vineflower
// agrees apart from local names and layout; the constructor's field order follows javap -c -p). Formats a
// LogMessage as one table cell of the HTML log: an icon (an <img> under the test home's images folder) and
// the text in a span whose class comes from the message type, or a link for the link types.
//
// Kept as the original has them, and recorded in the golden (oracle/golden/log-formatters.json):
// - The test home is read once, in the constructor, through CTSEnvironmentVariable (the class loader's
//   cached value); its "\" become "/" for the icon path.
// - The text is escaped (formatMessageText) unless it holds "file:///", twenty "*", "<br", "<BR", "<HR",
//   "<hr" or "&nbsp;" anywhere; the link types then use that escaped or raw text as the href.
// - Type 0 turns each "\\" (two backslashes) into "/"; no other type does.
// - Types 7, 8, 22 and 23 give "". Every other type outside the cases goes to the default, which gives the
//   <hr> cell when the text holds "HR" anywhere (so a text like "HREF" too).
// - Type 24 (an LMS log link) names the link by the log's file name with every piece around the test ID
//   removed: the pieces are split off by "([A-Z]{3})|([A-Z]{1,2})-\d{2}[a-z]{0,2}" and then removed with
//   replaceAll, which reads each piece as a regex ("." matches any character). So "DDMa" and "DDMb" are
//   both named "DDM" (two tests, one label), "AB-12abc" "AB-12ab", and a piece that starts with "*" (a text of twenty "*") throws
//   PatternSyntaxException out of formatMessage. A piece outside the port's regex subset (an unbalanced
//   "(", an unclosed "[", ...) is refused (src/java/regex.ts) where Java would match it or throw its own
//   PatternSyntaxException; the suite's own log names (LogFileGenerator: "<stamp>-<test>_DetailedLog.xml")
//   give pieces in the subset: jdk-oracle case "lmsLinkName" runs this chain over those names (three stamp
//   shapes, both log kinds, one ID of each package group) and holds the port's result to the JVM's.
// - A null LogMessage throws NullPointerException after the "entering" record; a null text throws it from
//   indexOf. The "exiting" record is then never made.
import { MessageFormatter } from "./MessageFormatter.ts";
import { LoggingMessages } from "./LoggingMessages.ts";
import { CTSEnvironmentVariable } from "../testsuite/util/CTSEnvironmentVariable.ts";
import type { LogMessage } from "../util/LogMessage.ts";
import { Logger, sourceOf } from "../../../java/logging.ts";
import { JavaFile } from "../../../java/io.ts";
import { Pattern, javaReplaceAll } from "../../../java/regex.ts";
import { at, deref } from "../../../java/runtime.ts";
import { registerClass } from "../../../java/classes.ts";

const src = sourceOf("org.adl.logging.HTMLMessageFormatter");

export class HTMLMessageFormatter extends MessageFormatter {
  static override readonly $javaName: string = "org.adl.logging.HTMLMessageFormatter";

  // @port java:org.adl.logging.HTMLMessageFormatter#mWarnStr:Ljava/lang/String;
  private mWarnStr: string | null = null;
  // @port java:org.adl.logging.HTMLMessageFormatter#mErrorStr:Ljava/lang/String;
  private mErrorStr: string | null = null;
  // @port java:org.adl.logging.HTMLMessageFormatter#mADLHome:Ljava/lang/String;
  private mADLHome: string | null = null;
  // @port java:org.adl.logging.HTMLMessageFormatter#mInfoIcon:Ljava/lang/String;
  private mInfoIcon: string | null = null;
  // @port java:org.adl.logging.HTMLMessageFormatter#mWarningIcon:Ljava/lang/String;
  private mWarningIcon: string | null = null;
  // @port java:org.adl.logging.HTMLMessageFormatter#mPassedIcon:Ljava/lang/String;
  private mPassedIcon: string | null = null;
  // @port java:org.adl.logging.HTMLMessageFormatter#mFailedIcon:Ljava/lang/String;
  private mFailedIcon: string | null = null;
  // @port java:org.adl.logging.HTMLMessageFormatter#mTerminateIcon:Ljava/lang/String;
  private mTerminateIcon: string | null = null;
  // @port java:org.adl.logging.HTMLMessageFormatter#mCompIcon:Ljava/lang/String;
  private mCompIcon: string | null = null;
  // @port java:org.adl.logging.HTMLMessageFormatter#mLogger:Ljava/util/logging/Logger;
  protected mLogger$$HTMLMessageFormatter: Logger | null = null;

  // @port java:org.adl.logging.HTMLMessageFormatter#<init>()V
  protected override init$(): void {
    super.init$();
    this.mLogger$$HTMLMessageFormatter = Logger.getLogger("org.adl.util.debug.testsuite");
    this.mWarnStr = LoggingMessages.getString$S("MessageFormatter.warningString");
    this.mErrorStr = LoggingMessages.getString$S("MessageFormatter.errorString");
    this.mInfoIcon = LoggingMessages.getString$S("HTMLMessageFormatter.infoIcon");
    this.mWarningIcon = LoggingMessages.getString$S("HTMLMessageFormatter.warningIcon");
    this.mPassedIcon = LoggingMessages.getString$S("HTMLMessageFormatter.passedIcon");
    this.mFailedIcon = LoggingMessages.getString$S("HTMLMessageFormatter.failedIcon");
    this.mTerminateIcon = LoggingMessages.getString$S("HTMLMessageFormatter.terminateIcon");
    this.mCompIcon = LoggingMessages.getString$S("HTMLMessageFormatter.complianceIcon");
    this.mADLHome = CTSEnvironmentVariable.getCTSEnvironmentVariable();
  }
  static new$(): HTMLMessageFormatter {
    const o = new HTMLMessageFormatter();
    o.init$();
    return o;
  }

  // @port java:org.adl.logging.HTMLMessageFormatter#formatMessage(Lorg/adl/util/LogMessage;)Ljava/lang/String;
  formatMessage(logMessage: LogMessage | null): string | null {
    deref(this.mLogger$$HTMLMessageFormatter).entering("HTMLMessageFormatter", "formatMessage()");
    const n = deref(logMessage).getMessageType();
    let string = deref(logMessage).getMessageText();
    let string2: string | null = "";
    let string3: string | null = "";
    let string4: string | null = "";
    let string5: string | null = this.replace(this.mADLHome, "\\", "/");
    let string6: string | null = "";
    if (deref(string).indexOf("file:///") === -1 && deref(string).indexOf("********************") === -1 && deref(string).indexOf("<br") === -1 && deref(string).indexOf("<BR") === -1 && deref(string).indexOf("<HR") === -1 && deref(string).indexOf("<hr") === -1 && deref(string).indexOf("&nbsp;") === -1) {
      string = this.formatMessageText(string);
    }
    switch (n) {
      case 0: {
        if (deref(string).indexOf("\\\\") !== -1) {
          string = this.replace(string, "\\\\", "/");
        }
        string5 = String(string5) + LoggingMessages.getString$S("HTMLMessageFormatter.imgPath") + String(this.mInfoIcon);
        string5 = LoggingMessages.getString$SS("HTMLMessageFormatter.imgElement", this.formatMessageText(string5));
        string4 = LoggingMessages.getString$S("MessageFormatter.info");
        string2 = LoggingMessages.getString$SSSS("HTMLMessageFormatter.spanElement", string4, string3, string);
        string6 = LoggingMessages.getString$SSS("HTMLMessageFormatter.td", string5, string2);
        break;
      }
      case 1: {
        string3 = this.mWarnStr;
        string5 = String(string5) + LoggingMessages.getString$S("HTMLMessageFormatter.imgPath") + String(this.mWarningIcon);
        string5 = LoggingMessages.getString$SS("HTMLMessageFormatter.imgElement", this.formatMessageText(string5));
        string4 = LoggingMessages.getString$S("MessageFormatter.warn");
        string2 = LoggingMessages.getString$SSSS("HTMLMessageFormatter.spanElement", string4, string3, string);
        string6 = LoggingMessages.getString$SSS("HTMLMessageFormatter.td", string5, string2);
        break;
      }
      case 2: {
        string5 = String(string5) + LoggingMessages.getString$S("HTMLMessageFormatter.imgPath") + String(this.mPassedIcon);
        string5 = LoggingMessages.getString$SS("HTMLMessageFormatter.imgElement", this.formatMessageText(string5));
        string4 = LoggingMessages.getString$S("MessageFormatter.pass");
        string2 = LoggingMessages.getString$SSSS("HTMLMessageFormatter.spanElement", string4, string3, string);
        string6 = LoggingMessages.getString$SSS("HTMLMessageFormatter.td", string5, string2);
        break;
      }
      case 3: {
        string3 = this.mErrorStr;
        string5 = String(string5) + LoggingMessages.getString$S("HTMLMessageFormatter.imgPath") + String(this.mFailedIcon);
        string5 = LoggingMessages.getString$SS("HTMLMessageFormatter.imgElement", this.formatMessageText(string5));
        string4 = LoggingMessages.getString$S("MessageFormatter.fail");
        string2 = LoggingMessages.getString$SSSS("HTMLMessageFormatter.spanElement", string4, string3, string);
        string6 = LoggingMessages.getString$SSS("HTMLMessageFormatter.td", string5, string2);
        break;
      }
      case 4: {
        string3 = this.mErrorStr;
        string5 = String(string5) + LoggingMessages.getString$S("HTMLMessageFormatter.imgPath") + String(this.mTerminateIcon);
        string5 = LoggingMessages.getString$SS("HTMLMessageFormatter.imgElement", this.formatMessageText(string5));
        string4 = LoggingMessages.getString$S("MessageFormatter.term");
        string2 = LoggingMessages.getString$SSSS("HTMLMessageFormatter.spanElement", string4, string3, string);
        string6 = LoggingMessages.getString$SSS("HTMLMessageFormatter.td", string5, string2);
        break;
      }
      case 26: {
        string5 = String(string5) + LoggingMessages.getString$S("HTMLMessageFormatter.imgPath") + String(this.mTerminateIcon);
        string5 = LoggingMessages.getString$SS("HTMLMessageFormatter.imgElement", this.formatMessageText(string5));
        string4 = LoggingMessages.getString$S("MessageFormatter.stop");
        string2 = LoggingMessages.getString$SSSS("HTMLMessageFormatter.spanElement", string4, string3, string);
        string6 = LoggingMessages.getString$SSS("HTMLMessageFormatter.td", string5, string2);
        break;
      }
      case 5: {
        string5 = String(string5) + LoggingMessages.getString$S("HTMLMessageFormatter.imgPath") + String(this.mCompIcon);
        string5 = LoggingMessages.getString$SS("HTMLMessageFormatter.imgElement", this.formatMessageText(string5));
        string4 = LoggingMessages.getString$S("MessageFormatter.conf");
        string2 = LoggingMessages.getString$SSSS("HTMLMessageFormatter.spanElement", string4, string3, string);
        string6 = LoggingMessages.getString$SSS("HTMLMessageFormatter.td", string5, string2);
        break;
      }
      case 7:
      case 8:
      case 22:
      case 23: {
        break;
      }
      case 18: {
        string2 = LoggingMessages.getString$SSS("HTMLMessageFormatter.ahrefElement", this.replace(string, "\\", "/"), LoggingMessages.getString$S("MessageFormatter.mdLinkTxt"));
        string6 = LoggingMessages.getString$SSS("HTMLMessageFormatter.td", " ", string2);
        break;
      }
      case 17: {
        string2 = LoggingMessages.getString$SSS("HTMLMessageFormatter.ahrefElement", this.replace(string, "\\", "/"), LoggingMessages.getString$S("MessageFormatter.scoLinkTxt"));
        string6 = LoggingMessages.getString$SSS("HTMLMessageFormatter.td", " ", string2);
        break;
      }
      case 19: {
        string2 = LoggingMessages.getString$SSS("HTMLMessageFormatter.ahrefElement", this.replace(string, "\\", "/"), LoggingMessages.getString$S("MessageFormatter.cpLinkTxt"));
        string6 = LoggingMessages.getString$SSS("HTMLMessageFormatter.td", " ", string2);
        break;
      }
      case 20: {
        string2 = LoggingMessages.getString$SSS("HTMLMessageFormatter.ahrefElement", this.replace(string, "\\", "/"), LoggingMessages.getString$S("MessageFormatter.manifestLinkTxt"));
        string6 = LoggingMessages.getString$SSS("HTMLMessageFormatter.td", " ", string2);
        break;
      }
      case 24: {
        let string7 = string;
        string7 = new JavaFile(string7).getName();
        const pattern = Pattern.compile("([A-Z]{3})|([A-Z]{1,2})-\\d{2}[a-z]{0,2}");
        const stringArray = pattern.split(string7);
        let string8 = string7;
        for (let i = 0; i < stringArray.length; ++i) {
          string8 = javaReplaceAll(string8, deref(at(stringArray, i)), "");
        }
        string2 = LoggingMessages.getString$SSS("HTMLMessageFormatter.ahrefElement", this.replace(string, "\\", "/"), LoggingMessages.getString$SS("MessageFormatter.lmsLinkTxt", string8));
        string6 = LoggingMessages.getString$SSS("HTMLMessageFormatter.td", " ", string2);
        break;
      }
      case 15: {
        string4 = LoggingMessages.getString$S("MessageFormatter.sublogHeading");
        string2 = LoggingMessages.getString$SSSS("HTMLMessageFormatter.spanElement", string4, string3, string);
        string6 = LoggingMessages.getString$SSS("HTMLMessageFormatter.td", " ", string2);
        break;
      }
      case 21: {
        string4 = LoggingMessages.getString$S("MessageFormatter.sublogSubheading");
        string2 = LoggingMessages.getString$SSSS("HTMLMessageFormatter.spanElement", string4, string3, string);
        string6 = LoggingMessages.getString$SSS("HTMLMessageFormatter.td", " ", string2);
        break;
      }
      case 13: {
        string4 = LoggingMessages.getString$S("MessageFormatter.pass");
        string2 = LoggingMessages.getString$SSSS("HTMLMessageFormatter.spanElement", string4, string3, string);
        string6 = LoggingMessages.getString$SSS("HTMLMessageFormatter.td", " ", string2);
        break;
      }
      case 14: {
        string4 = LoggingMessages.getString$S("MessageFormatter.warn");
        string2 = LoggingMessages.getString$SSSS("HTMLMessageFormatter.spanElement", string4, string3, string);
        string6 = LoggingMessages.getString$SSS("HTMLMessageFormatter.td", " ", string2);
        break;
      }
      default: {
        if (deref(string).indexOf("HR") !== -1) {
          string6 = "<td>" + LoggingMessages.getString$S("HTMLMessageFormatter.hr") + "</td>";
          break;
        }
        string2 = LoggingMessages.getString$SSSS("HTMLMessageFormatter.spanElement", LoggingMessages.getString$S("MessageFormatter.other"), string3, string);
        string6 = LoggingMessages.getString$SSS("HTMLMessageFormatter.td", " ", string2);
      }
    }
    deref(this.mLogger$$HTMLMessageFormatter).finest("Formatted message is: " + string6, src("formatMessage"));
    deref(this.mLogger$$HTMLMessageFormatter).exiting("HTMLMessageFormatter", "formatMessage()");
    return string6;
  }
}

registerClass(HTMLMessageFormatter);
