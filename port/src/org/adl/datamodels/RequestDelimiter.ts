// @port java:org.adl.datamodels.RequestDelimiter
// Translated from port/decompiled/cfr/cmidatamodel/org/adl/datamodels/RequestDelimiter.java.
import { throwJava } from "../../../java/runtime.ts";
import { registerClass } from "../../../java/classes.ts";

export class RequestDelimiter {
  static readonly $javaName: string = "org.adl.datamodels.RequestDelimiter";

  // @port java:org.adl.datamodels.RequestDelimiter#mName:Ljava/lang/String;
  private mName: string | null = null;
  // @port java:org.adl.datamodels.RequestDelimiter#mValue:Ljava/lang/String;
  private mValue: string | null = null;

  // @port java:org.adl.datamodels.RequestDelimiter#<init>(Ljava/lang/String;Ljava/lang/String;)V
  private init$SS(string: string | null, string2: string | null): void {
    // super(): java.lang.Object
    this.mName = null;
    this.mValue = null;
    if (string === null || string2 === null) {
      throwJava("NullPointerException", "Delimiter not specified");
    }
    if (string.length === 0) {
      throwJava("IllegalArgumentException", "Delimiter name is blank");
    }
    this.mName = string;
    this.mValue = string2;
  }
  static new$SS(string: string | null, string2: string | null): RequestDelimiter {
    const o = new RequestDelimiter();
    o.init$SS(string, string2);
    return o;
  }

  // @port java:org.adl.datamodels.RequestDelimiter#getName()Ljava/lang/String;
  getName(): string | null {
    return this.mName;
  }

  // @port java:org.adl.datamodels.RequestDelimiter#getValue()Ljava/lang/String;
  getValue(): string | null {
    return this.mValue;
  }

  // @port java:org.adl.datamodels.RequestDelimiter#showDotNotation()Ljava/lang/String;
  showDotNotation(): string {
    let string = "";
    string = "{" + this.mName + "=" + this.mValue + "}";
    return string;
  }
}

registerClass(RequestDelimiter);
