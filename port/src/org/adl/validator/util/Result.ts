// @port java:org.adl.validator.util.Result
// Translated from port/decompiled/cfr/adlvalidator/org/adl/validator/util/Result.java. One package checker's
// result: its name, whether it passed, was skipped or stopped the test, and its messages (the checker's own
// and the overall status). The field initializers run in the constructor, in declaration order: the name
// null, passed true, skipped and stopped false, two new ArrayLists.
//
// addPackageCheckerMessage stores a message whose text holds a "[" and is longer than 1000 characters as a
// new ValidatorMessage of the same type with the text put through processMessage, and any other message as
// it is; addOverallStatusMessage always stores it as it is. processMessage shortens every "[...]" part longer
// than 1000 characters, recursing on the text after each "]". Kept as the original has them: a null message,
// or a message with a null text, is a NullPointerException in addPackageCheckerMessage (addOverallStatusMessage
// takes either); processMessage assumes a "]" follows each "[" (none, or one before it, is a
// StringIndexOutOfBoundsException), and a null text is a NullPointerException.
import { ValidatorMessage } from "./ValidatorMessage.ts";
import { JavaArrayList } from "../../../../java/collections.ts";
import { deref, javaSubstring, javaValueOf } from "../../../../java/runtime.ts";
import { registerClass } from "../../../../java/classes.ts";

export class Result {
  static readonly $javaName: string = "org.adl.validator.util.Result";

  // @port java:org.adl.validator.util.Result#mPackageCheckerName:Ljava/lang/String;
  private mPackageCheckerName: string | null = null;
  // @port java:org.adl.validator.util.Result#mIsPackageCheckerPassed:Z
  private mIsPackageCheckerPassed: boolean = false;
  // @port java:org.adl.validator.util.Result#mIsCheckerSkipped:Z
  private mIsCheckerSkipped: boolean = false;
  // @port java:org.adl.validator.util.Result#mIsTestStopped:Z
  private mIsTestStopped: boolean = false;
  // @port java:org.adl.validator.util.Result#mOverallStatusMessage:Ljava/util/List;
  private mOverallStatusMessage: JavaArrayList<ValidatorMessage | null> | null = null;
  // @port java:org.adl.validator.util.Result#mPackageCheckerMessages:Ljava/util/List;
  private mPackageCheckerMessages: JavaArrayList<ValidatorMessage | null> | null = null;

  // @port java:org.adl.validator.util.Result#<init>()V
  private init$(): void {
    // super(): java.lang.Object
    this.mIsPackageCheckerPassed = true;
    this.mIsCheckerSkipped = false;
    this.mIsTestStopped = false;
    this.mOverallStatusMessage = JavaArrayList.new$<ValidatorMessage | null>();
    this.mPackageCheckerMessages = JavaArrayList.new$<ValidatorMessage | null>();
  }
  static new$(): Result {
    const o = new Result();
    o.init$();
    return o;
  }

  // @port java:org.adl.validator.util.Result#isCheckerSkipped()Z
  isCheckerSkipped(): boolean {
    return this.mIsCheckerSkipped;
  }

  // @port java:org.adl.validator.util.Result#isPackageCheckerPassed()Z
  isPackageCheckerPassed(): boolean {
    return this.mIsPackageCheckerPassed;
  }

  // @port java:org.adl.validator.util.Result#isTestStopped()Z
  isTestStopped(): boolean {
    return this.mIsTestStopped;
  }

  // @port java:org.adl.validator.util.Result#getPackageCheckerMessages()Ljava/util/List;
  getPackageCheckerMessages(): JavaArrayList<ValidatorMessage | null> | null {
    return this.mPackageCheckerMessages;
  }

  // @port java:org.adl.validator.util.Result#getPackageCheckerName()Ljava/lang/String;
  getPackageCheckerName(): string | null {
    return this.mPackageCheckerName;
  }

  // @port java:org.adl.validator.util.Result#getOverallStatusMessage()Ljava/util/List;
  getOverallStatusMessage(): JavaArrayList<ValidatorMessage | null> | null {
    return this.mOverallStatusMessage;
  }

  // @port java:org.adl.validator.util.Result#setCheckerSkipped(Z)V
  setCheckerSkipped(bl: boolean): void {
    this.mIsCheckerSkipped = bl;
  }

  // @port java:org.adl.validator.util.Result#setPackageCheckerPassed(Z)V
  setPackageCheckerPassed(bl: boolean): void {
    this.mIsPackageCheckerPassed = bl;
  }

  // @port java:org.adl.validator.util.Result#setTestStopped(Z)V
  setTestStopped(bl: boolean): void {
    this.mIsTestStopped = bl;
  }

  // @port java:org.adl.validator.util.Result#addPackageCheckerMessage(Lorg/adl/validator/util/ValidatorMessage;)V
  addPackageCheckerMessage(validatorMessage: ValidatorMessage | null): void {
    if (deref(deref(validatorMessage).getMessageText()).indexOf("[") !== -1 && deref(deref(validatorMessage).getMessageText()).length > 1000) {
      deref(this.mPackageCheckerMessages).add(ValidatorMessage.new$IS(deref(validatorMessage).getMessageType(), this.processMessage(deref(validatorMessage).getMessageText())));
    } else {
      deref(this.mPackageCheckerMessages).add(validatorMessage);
    }
  }

  // @port java:org.adl.validator.util.Result#addOverallStatusMessage(Lorg/adl/validator/util/ValidatorMessage;)V
  addOverallStatusMessage(validatorMessage: ValidatorMessage | null): void {
    deref(this.mOverallStatusMessage).add(validatorMessage);
  }

  // @port java:org.adl.validator.util.Result#setPackageCheckerName(Ljava/lang/String;)V
  setPackageCheckerName(string: string | null): void {
    this.mPackageCheckerName = string;
  }

  // @port java:org.adl.validator.util.Result#processMessage(Ljava/lang/String;)Ljava/lang/String;
  processMessage(string: string | null): string | null {
    if (deref(string).indexOf("[") !== -1) {
      const string2: string = deref(string);
      const n = string2.indexOf("[");
      const n2 = string2.indexOf("]");
      const string3 = javaSubstring(string2, 0, n);
      let string4 = javaSubstring(string2, n + 1, n2);
      const string5 = javaSubstring(string2, n2 + 1, string2.length);
      if (string4.length > 1000) {
        string4 = "Original value removed due to size";
      }
      return string3 + "[" + string4 + "]" + javaValueOf(this.processMessage(string5));
    }
    return string;
  }
}

registerClass(Result);
