// @port java:org.adl.util.LogMessage
// Translated from port/decompiled/cfr/util/org/adl/util/LogMessage.java.
import { registerClass } from "../../../java/classes.ts";

export class LogMessage {
  static readonly $javaName: string = "org.adl.util.LogMessage";

  // @port java:org.adl.util.LogMessage#mMessageType:I
  private mMessageType: number = 0;
  // @port java:org.adl.util.LogMessage#mMessageText:Ljava/lang/String;
  private mMessageText: string | null = null;
  // @port java:org.adl.util.LogMessage#mTestID:Ljava/lang/String;
  private mTestID: string | null = null;

  // @port java:org.adl.util.LogMessage#<init>()V
  private init$(): void {
    // super(): java.lang.Object
    this.mMessageText = "";
    this.mTestID = "";
    this.mMessageType = 0;
  }
  private static new$(): LogMessage {
    const o = new LogMessage();
    o.init$();
    return o;
  }

  // @port java:org.adl.util.LogMessage#<init>(ILjava/lang/String;)V
  private init$IS(n: number, string: string | null): void {
    // super(): java.lang.Object
    this.mMessageText = "";
    this.mTestID = "";
    this.mMessageType = n;
    this.mMessageText = string;
  }
  static new$IS(n: number, string: string | null): LogMessage {
    const o = new LogMessage();
    o.init$IS(n, string);
    return o;
  }

  // @port java:org.adl.util.LogMessage#<init>(ILjava/lang/String;Ljava/lang/String;)V
  private init$ISS(n: number, string: string | null, string2: string | null): void {
    // super(): java.lang.Object
    this.mMessageText = "";
    this.mTestID = "";
    this.mTestID = string2;
    this.mMessageType = n;
    this.mMessageText = string;
  }
  static new$ISS(n: number, string: string | null, string2: string | null): LogMessage {
    const o = new LogMessage();
    o.init$ISS(n, string, string2);
    return o;
  }

  // @port java:org.adl.util.LogMessage#getMessageType()I
  getMessageType(): number {
    return this.mMessageType;
  }

  // @port java:org.adl.util.LogMessage#getMessageText()Ljava/lang/String;
  getMessageText(): string | null {
    return this.mMessageText;
  }

  // @port java:org.adl.util.LogMessage#getTestID()Ljava/lang/String;
  getTestID(): string | null {
    return this.mTestID;
  }

  // @port java:org.adl.util.LogMessage#toString()Ljava/lang/String;
  toString(): string {
    let string = ""; // new String("")
    string = this.mMessageType === 0 ? "INFO" : this.mMessageType === 1 ? "WARNING" : this.mMessageType === 2 ? "PASSED" : this.mMessageType === 3 ? "FAILED" : "OTHER";
    // String concatenation: a null text prints as "null", in Java and here.
    string = string + " : " + this.mMessageText;
    return string;
  }
}

registerClass(LogMessage);
