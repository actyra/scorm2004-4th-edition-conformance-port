// @port java:org.adl.datamodels.DMDelimiter
// Translated from port/decompiled/cfr/cmidatamodel/org/adl/datamodels/DMDelimiter.java.
// implements java.io.Serializable: a marker interface with no members.
import type { DMDelimiterDescriptor } from "./DMDelimiterDescriptor.ts";
import { registerClass } from "../../../java/classes.ts";

export class DMDelimiter {
  static readonly $javaName: string = "org.adl.datamodels.DMDelimiter";

  // @port java:org.adl.datamodels.DMDelimiter#mDescription:Lorg/adl/datamodels/DMDelimiterDescriptor;
  mDescription: DMDelimiterDescriptor | null = null;
  // @port java:org.adl.datamodels.DMDelimiter#mValue:Ljava/lang/String;
  mValue: string | null = null;

  // @port java:org.adl.datamodels.DMDelimiter#<init>()V
  private init$(): void {
    // super(): java.lang.Object
    this.mDescription = null;
    this.mValue = null;
  }
  static new$(): DMDelimiter {
    const o = new DMDelimiter();
    o.init$();
    return o;
  }

  // @port java:org.adl.datamodels.DMDelimiter#<init>(Lorg/adl/datamodels/DMDelimiterDescriptor;)V
  private init$O(dMDelimiterDescriptor: DMDelimiterDescriptor | null): void {
    // super(): java.lang.Object
    this.mDescription = null;
    this.mValue = null;
    this.mDescription = dMDelimiterDescriptor;
  }
  static new$O(dMDelimiterDescriptor: DMDelimiterDescriptor | null): DMDelimiter {
    const o = new DMDelimiter();
    o.init$O(dMDelimiterDescriptor);
    return o;
  }

  // @port java:org.adl.datamodels.DMDelimiter#getDotNotation(Z)Ljava/lang/String;
  getDotNotation(bl: boolean): string {
    let string = "";
    // String concatenation: a null field prints as "null", in Java and here; a null mDescription is an NPE.
    if (this.mValue !== null) {
      string = "{" + this.mDescription!.mName + "=" + this.mValue + "}";
    } else if (bl) {
      string = "{" + this.mDescription!.mName + "=" + this.mDescription!.mDefault + "}";
    }
    return string;
  }
}

registerClass(DMDelimiter);
