// @port java:org.adl.testsuite.contentpackage.util.logging.ValidatorWriter
// Translated from port/decompiled/cfr/ContentPackageTest/org/adl/testsuite/contentpackage/util/logging/ValidatorWriter.java
// (Vineflower agrees apart from local names and layout). Puts the content package validator's messages on the summary and
// detailed logs.
//
// Kept as the original has them: addSummaryLogMessage(int, String) splits the text on "~" (String.split,
// so trailing empty parts are dropped); one part is the message, two are the message and a test ID, and
// three or more (or none: the text "~") log nothing. A null text throws NullPointerException.
import { DetailedLogMessageCollection } from "../../../../logging/DetailedLogMessageCollection.ts";
import { SummaryLogMessageCollection } from "../../../../logging/SummaryLogMessageCollection.ts";
import { LogMessage } from "../../../../util/LogMessage.ts";
import { deref } from "../../../../../../java/runtime.ts";
import { javaSplit } from "../../../../../../java/regex.ts";
import { registerClass } from "../../../../../../java/classes.ts";

export class ValidatorWriter {
  static readonly $javaName: string = "org.adl.testsuite.contentpackage.util.logging.ValidatorWriter";

  // @port java:org.adl.testsuite.contentpackage.util.logging.ValidatorWriter#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
  }
  static new$(): ValidatorWriter {
    const o = new ValidatorWriter();
    o.init$();
    return o;
  }

  // @port java:org.adl.testsuite.contentpackage.util.logging.ValidatorWriter#addSummaryLogMessage(Lorg/adl/util/LogMessage;)V
  addSummaryLogMessage$O(logMessage: LogMessage | null): void {
    deref(SummaryLogMessageCollection.getInstance()).addMessage(logMessage);
  }

  // @port java:org.adl.testsuite.contentpackage.util.logging.ValidatorWriter#addSummaryLogMessage(ILjava/lang/String;)V
  addSummaryLogMessage$IS(n: number, string: string | null): void {
    const stringArray = javaSplit(deref(string), "~");
    if (stringArray.length === 1) {
      deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(n, stringArray[0]));
    } else if (stringArray.length === 2) {
      deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$ISS(n, stringArray[0], stringArray[1]));
    }
  }

  // @port java:org.adl.testsuite.contentpackage.util.logging.ValidatorWriter#addDetailedLogMessage(Lorg/adl/util/LogMessage;)V
  addDetailedLogMessage(logMessage: LogMessage | null): void {
    DetailedLogMessageCollection.getInstance().addMessage(logMessage);
  }
}

registerClass(ValidatorWriter);
