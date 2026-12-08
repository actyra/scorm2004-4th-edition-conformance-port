// @port java:org.adl.testsuite.contentpackage.util.logging.ValidatorMessageWriter
// Translated from port/decompiled/cfr/ContentPackageTest/org/adl/testsuite/contentpackage/util/logging/ValidatorMessageWriter.java.
// A ValidatorWriter that keeps the messages in two lists instead of putting them on the logs. Kept as the
// original has it: addSummaryLogMessage(int, String) adds the bare text and drops the type, so the summary
// list mixes strings and LogMessages.
import { ValidatorWriter } from "./ValidatorWriter.ts";
import type { LogMessage } from "../../../../util/LogMessage.ts";
import { JavaArrayList } from "../../../../../../java/collections.ts";
import { deref } from "../../../../../../java/runtime.ts";
import { registerClass } from "../../../../../../java/classes.ts";

export class ValidatorMessageWriter extends ValidatorWriter {
  static override readonly $javaName: string = "org.adl.testsuite.contentpackage.util.logging.ValidatorMessageWriter";

  // @port java:org.adl.testsuite.contentpackage.util.logging.ValidatorMessageWriter#mSummaryMessages:Ljava/util/List;
  private mSummaryMessages: JavaArrayList<unknown> | null = null;
  // @port java:org.adl.testsuite.contentpackage.util.logging.ValidatorMessageWriter#mDetailedMessages:Ljava/util/List;
  private mDetailedMessages: JavaArrayList<unknown> | null = null;

  // @port java:org.adl.testsuite.contentpackage.util.logging.ValidatorMessageWriter#<init>()V
  protected override init$(): void {
    super.init$();
    this.mSummaryMessages = JavaArrayList.new$<unknown>();
    this.mDetailedMessages = JavaArrayList.new$<unknown>();
  }
  static override new$(): ValidatorMessageWriter {
    const o = new ValidatorMessageWriter();
    o.init$();
    return o;
  }

  // @port java:org.adl.testsuite.contentpackage.util.logging.ValidatorMessageWriter#addSummaryLogMessage(ILjava/lang/String;)V
  override addSummaryLogMessage$IS(_n: number, string: string | null): void {
    deref(this.mSummaryMessages).add(string);
  }

  // @port java:org.adl.testsuite.contentpackage.util.logging.ValidatorMessageWriter#addSummaryLogMessage(Lorg/adl/util/LogMessage;)V
  override addSummaryLogMessage$O(logMessage: LogMessage | null): void {
    deref(this.mSummaryMessages).add(logMessage);
  }

  // @port java:org.adl.testsuite.contentpackage.util.logging.ValidatorMessageWriter#addDetailedLogMessage(Lorg/adl/util/LogMessage;)V
  override addDetailedLogMessage(logMessage: LogMessage | null): void {
    deref(this.mDetailedMessages).add(logMessage);
  }

  // @port java:org.adl.testsuite.contentpackage.util.logging.ValidatorMessageWriter#getSummaryLogMessages()Ljava/util/List;
  protected getSummaryLogMessages(): JavaArrayList<unknown> | null {
    return this.mSummaryMessages;
  }

  // @port java:org.adl.testsuite.contentpackage.util.logging.ValidatorMessageWriter#getDetailedLogMessages()Ljava/util/List;
  protected getDetailedLogMessages(): JavaArrayList<unknown> | null {
    return this.mDetailedMessages;
  }
}

registerClass(ValidatorMessageWriter);
