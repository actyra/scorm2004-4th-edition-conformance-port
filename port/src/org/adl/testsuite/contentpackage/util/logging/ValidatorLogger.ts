// @port java:org.adl.testsuite.contentpackage.util.logging.ValidatorLogger
// Translated from port/decompiled/cfr/ContentPackageTest/org/adl/testsuite/contentpackage/util/logging/ValidatorLogger.java
// (Vineflower agrees; it writes the outcome's ternary as an if/else). Turns the content package checkers'
// results into summary and detailed log messages, through a ValidatorWriter (the logs) or a
// ValidatorMessageWriter (two lists).
//
// Kept as the original has them:
// - logCheckerResults() tests getOverallStatusMessage().equals("[]"): a List never equals a String, so the
//   overall status messages are always walked (an empty list adds nothing), and a null list is a
//   NullPointerException.
// - logResultCollectionMessages() always logs type 19, never 17: its flag is false where it is tested. The
//   summary header comes first, so a null collection fails after the header is logged.
// - A stopped result whose checker name is null is a NullPointerException (the name is compared with
//   equals); one that is not stopped is never compared.
// - The outcome reads getPackageResult("SUBMANIFEST") and ("RESOURCE_HREF"), which make a new empty Result
//   when the name is missing, and fail on a nameless result met before the name.
import { ValidatorWriter } from "./ValidatorWriter.ts";
import type { ValidatorMessageWriter } from "./ValidatorMessageWriter.ts";
import { LogMessage } from "../../../../util/LogMessage.ts";
import { Messages } from "../../../../util/Messages.ts";
import { Result } from "../../../../validator/util/Result.ts";
import type { ResultCollection } from "../../../../validator/util/ResultCollection.ts";
import { ValidatorMessage } from "../../../../validator/util/ValidatorMessage.ts";
import { JavaArrayList } from "../../../../../../java/collections.ts";
import { deref, javaCheckCast, javaEquals } from "../../../../../../java/runtime.ts";
import { registerClass } from "../../../../../../java/classes.ts";

/** java.util.List as this class uses it (size, get). */
interface ValidatorLoggerList {
  size(): number;
  get(index: number): unknown;
}

const isResult = (v: unknown): v is Result => v instanceof Result;
const isValidatorMessage = (v: unknown): v is ValidatorMessage => v instanceof ValidatorMessage;

export class ValidatorLogger {
  static readonly $javaName: string = "org.adl.testsuite.contentpackage.util.logging.ValidatorLogger";

  // @port java:org.adl.testsuite.contentpackage.util.logging.ValidatorLogger#mDetailedLogFileURL:Ljava/lang/String;
  private mDetailedLogFileURL: string | null = null;
  // @port java:org.adl.testsuite.contentpackage.util.logging.ValidatorLogger#mLinespace:Ljava/lang/String;
  private mLinespace: string | null = null;
  // @port java:org.adl.testsuite.contentpackage.util.logging.ValidatorLogger#mValidatorWriter:Lorg/adl/testsuite/contentpackage/util/logging/ValidatorWriter;
  private mValidatorWriter: ValidatorWriter | null = null;

  // @port java:org.adl.testsuite.contentpackage.util.logging.ValidatorLogger#<init>()V
  private init$(): void {
    // super(): java.lang.Object
    this.mLinespace = "";
    this.mValidatorWriter = ValidatorWriter.new$();
  }
  static new$(): ValidatorLogger {
    const o = new ValidatorLogger();
    o.init$();
    return o;
  }

  // @port java:org.adl.testsuite.contentpackage.util.logging.ValidatorLogger#<init>(Lorg/adl/testsuite/contentpackage/util/logging/ValidatorMessageWriter;)V
  private init$O(validatorMessageWriter: ValidatorMessageWriter | null): void {
    // super(): java.lang.Object
    this.mLinespace = "";
    this.mValidatorWriter = validatorMessageWriter;
  }
  static new$O(validatorMessageWriter: ValidatorMessageWriter | null): ValidatorLogger {
    const o = new ValidatorLogger();
    o.init$O(validatorMessageWriter);
    return o;
  }

  // @port java:org.adl.testsuite.contentpackage.util.logging.ValidatorLogger#logResultCollectionMessages(Lorg/adl/validator/util/ResultCollection;ZLjava/lang/String;Ljava/lang/String;)V
  logResultCollectionMessages(resultCollection: ResultCollection | null, bl: boolean, string: string | null, string2: string | null): void {
    let list: ValidatorLoggerList | null = JavaArrayList.new$<unknown>();
    let bl2 = false;
    let bl3 = false;
    this.mDetailedLogFileURL = string2;
    this.setSummaryHeader(string, bl);
    list = deref(resultCollection).getPackageResultsCollection();
    bl2 = this.logCheckerResults(list);
    if (!bl3) {
      this.addSummaryLogMessage$IS(19, this.mDetailedLogFileURL + "~ ");
      bl3 = true;
      // Dead in the original: bl3 is false where it is tested.
      /* node:coverage ignore next */
    } else { this.addSummaryLogMessage$IS(17, this.mDetailedLogFileURL + "~ "); }
    this.addSummaryLogMessage$IS(9, Messages.getString$S("ContentPackageTester.36"));
    const logMessage = deref(deref(resultCollection).getPackageResult("SUBMANIFEST")).isTestStopped() || deref(deref(resultCollection).getPackageResult("RESOURCE_HREF")).isTestStopped() ? LogMessage.new$IS(26, Messages.getString$S("ContentPackageTester.46")) : (bl2 ? LogMessage.new$IS(2, Messages.getString$S("ContentPackageTester.96")) : LogMessage.new$IS(3, Messages.getString$S("ContentPackageTester.100")));
    this.addDetailedLogMessage(logMessage);
  }

  // @port java:org.adl.testsuite.contentpackage.util.logging.ValidatorLogger#logMDResultCollectionMessages(Lorg/adl/validator/util/ResultCollection;Ljava/lang/String;Ljava/lang/String;)V
  logMDResultCollectionMessages(resultCollection: ResultCollection | null, string: string | null, string2: string | null): void {
    let list: ValidatorLoggerList | null = JavaArrayList.new$<unknown>();
    list = deref(resultCollection).getPackageResultsCollection();
    this.mDetailedLogFileURL = string;
    this.logCheckerResults(list);
    this.addSummaryLogMessage$IS(18, this.mDetailedLogFileURL + "~" + string2);
  }

  // @port java:org.adl.testsuite.contentpackage.util.logging.ValidatorLogger#logCheckerResults(Ljava/util/List;)Z
  private logCheckerResults(list: ValidatorLoggerList | null): boolean {
    const list2 = list;
    let bl = false;
    let bl2 = true;
    let result: Result | null = Result.new$();
    for (let i = 0; i < deref(list2).size(); ++i) {
      let n: number;
      let list3: ValidatorLoggerList | null;
      result = javaCheckCast(deref(list2).get(i), isResult, "org.adl.validator.util.Result");
      bl = deref(result).isPackageCheckerPassed();
      if (!javaEquals(deref(deref(result).getOverallStatusMessage()), "[]")) {
        list3 = JavaArrayList.new$<unknown>();
        list3 = deref(result).getOverallStatusMessage();
        for (n = 0; n < deref(list3).size(); ++n) {
          this.addSummaryLogMessage$O(this.convertToLogMessage(javaCheckCast(deref(list3).get(n), isValidatorMessage, "org.adl.validator.util.ValidatorMessage")));
        }
      }
      if (!deref(result).isCheckerSkipped()) {
        list3 = JavaArrayList.new$<unknown>();
        list3 = deref(result).getPackageCheckerMessages();
        this.addDetailedLogMessage(LogMessage.new$IS(9, this.mLinespace));
        for (n = 0; n < deref(list3).size(); ++n) {
          this.addDetailedLogMessage(this.convertToLogMessage(javaCheckCast(deref(list3).get(n), isValidatorMessage, "org.adl.validator.util.ValidatorMessage")));
        }
        if (deref(list3).size() !== 0) {
          this.addDetailedLogMessage(LogMessage.new$IS(9, this.mLinespace));
          this.addDetailedLogMessage(LogMessage.new$IS(9, Messages.getString$S("ContentPackageTester.36")));
        }
      }
      if ((deref(result).isTestStopped() && deref(deref(result).getPackageCheckerName()) === "SUBMANIFEST") || (deref(result).isTestStopped() && deref(deref(result).getPackageCheckerName()) === "RESOURCE_HREF")) {
        this.addSummaryLogMessage$IS(26, Messages.getString$S("ContentPackageTester.46"));
      } else if (deref(result).isTestStopped()) {
        this.addSummaryLogMessage$IS(4, Messages.getString$S("ContentPackageTester.46"));
      }
      bl2 = bl && bl2;
    }
    return bl2;
  }

  // @port java:org.adl.testsuite.contentpackage.util.logging.ValidatorLogger#convertToLogMessage(Lorg/adl/validator/util/ValidatorMessage;)Lorg/adl/util/LogMessage;
  protected convertToLogMessage(validatorMessage: ValidatorMessage | null): LogMessage {
    const n = deref(validatorMessage).getMessageType();
    const string = deref(validatorMessage).getMessageText();
    return LogMessage.new$IS(n, string);
  }

  // @port java:org.adl.testsuite.contentpackage.util.logging.ValidatorLogger#addSummaryLogMessage(Lorg/adl/util/LogMessage;)V
  protected addSummaryLogMessage$O(logMessage: LogMessage | null): void {
    deref(this.mValidatorWriter).addSummaryLogMessage$O(logMessage);
  }

  // @port java:org.adl.testsuite.contentpackage.util.logging.ValidatorLogger#addSummaryLogMessage(ILjava/lang/String;)V
  protected addSummaryLogMessage$IS(n: number, string: string | null): void {
    deref(this.mValidatorWriter).addSummaryLogMessage$IS(n, string);
  }

  // @port java:org.adl.testsuite.contentpackage.util.logging.ValidatorLogger#addDetailedLogMessage(Lorg/adl/util/LogMessage;)V
  protected addDetailedLogMessage(logMessage: LogMessage | null): void {
    deref(this.mValidatorWriter).addDetailedLogMessage(logMessage);
  }

  // @port java:org.adl.testsuite.contentpackage.util.logging.ValidatorLogger#setSummaryHeader(Ljava/lang/String;Z)V
  private setSummaryHeader(string: string | null, bl: boolean): void {
    let string2 = "";
    string2 = deref(string) === "contentaggregation" ? "Content Aggregation" : "Resource";
    const string3 = bl ? "Manifest" : "Content Package";
    this.addSummaryLogMessage$IS(21, Messages.getString$SS("ContentPackageTester.62", string3));
    this.addSummaryLogMessage$IS(0, Messages.getString$SS("ContentPackageTester.63", string2));
  }
}

registerClass(ValidatorLogger);
