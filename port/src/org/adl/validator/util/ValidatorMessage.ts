// @port java:org.adl.validator.util.ValidatorMessage
// Translated from port/decompiled/cfr/adlvalidator/org/adl/validator/util/ValidatorMessage.java, read
// beside Vineflower (the same control flow). The field initializers ("" for mMessageText and mTestID) run
// before the constructor body (javap: offsets 4-13), and nothing assigns mTestID after them.
//
// Kept as the original has them:
// - findMessageType upper-cases its argument with the default locale (en_US) and compares it with each
//   name in turn; anything else, including "OTHER" and "", is 9. A null argument throws
//   NullPointerException.
// - toString names the type for 0-3 and says "OTHER" for every other value, 9 or not, and prints a null
//   text as "null".
import { javaToUpperCase } from "../../../../java/casing.ts";
import { javaValueOf } from "../../../../java/runtime.ts";
import { registerClass } from "../../../../java/classes.ts";

export class ValidatorMessage {
  static readonly $javaName: string = "org.adl.validator.util.ValidatorMessage";

  // @port java:org.adl.validator.util.ValidatorMessage#INFO:I
  static readonly INFO: number = 0;
  // @port java:org.adl.validator.util.ValidatorMessage#WARNING:I
  static readonly WARNING: number = 1;
  // @port java:org.adl.validator.util.ValidatorMessage#PASSED:I
  static readonly PASSED: number = 2;
  // @port java:org.adl.validator.util.ValidatorMessage#FAILED:I
  static readonly FAILED: number = 3;
  // @port java:org.adl.validator.util.ValidatorMessage#OTHER:I
  static readonly OTHER: number = 9;

  // @port java:org.adl.validator.util.ValidatorMessage#mMessageType:I
  private mMessageType: number = 0;
  // @port java:org.adl.validator.util.ValidatorMessage#mMessageText:Ljava/lang/String;
  private mMessageText: string | null = null;
  // @port java:org.adl.validator.util.ValidatorMessage#mTestID:Ljava/lang/String;
  private mTestID: string | null = null;

  // @port java:org.adl.validator.util.ValidatorMessage#<init>(ILjava/lang/String;)V
  private init$IS(n: number, string: string | null): void {
    // super(): java.lang.Object
    this.mMessageText = "";
    this.mTestID = "";
    this.mMessageType = n;
    this.mMessageText = string;
  }
  static new$IS(n: number, string: string | null): ValidatorMessage {
    const o = new ValidatorMessage();
    o.init$IS(n, string);
    return o;
  }

  // @port java:org.adl.validator.util.ValidatorMessage#getMessageType()I
  getMessageType(): number {
    return this.mMessageType;
  }

  // @port java:org.adl.validator.util.ValidatorMessage#getMessageText()Ljava/lang/String;
  getMessageText(): string | null {
    return this.mMessageText;
  }

  // @port java:org.adl.validator.util.ValidatorMessage#getTestID()Ljava/lang/String;
  getTestID(): string | null {
    return this.mTestID;
  }

  // @port java:org.adl.validator.util.ValidatorMessage#findMessageType(Ljava/lang/String;)I
  static findMessageType(string: string | null): number {
    let n = -1;
    n = javaToUpperCase(string) === "PASSED" ? 2 : (javaToUpperCase(string) === "FAILED" ? 3 : (javaToUpperCase(string) === "WARNING" ? 1 : (javaToUpperCase(string) === "INFO" ? 0 : 9)));
    return n;
  }

  // @port java:org.adl.validator.util.ValidatorMessage#toString()Ljava/lang/String;
  toString(): string | null {
    let string = ""; // new String("")
    string = this.mMessageType === 0 ? "INFO" : (this.mMessageType === 1 ? "WARNING" : (this.mMessageType === 2 ? "PASSED" : (this.mMessageType === 3 ? "FAILED" : "OTHER")));
    string = string + " : " + javaValueOf(this.mMessageText);
    return string;
  }
}

registerClass(ValidatorMessage);
