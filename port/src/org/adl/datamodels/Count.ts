// @port java:org.adl.datamodels.Count
// Translated from port/decompiled/cfr/cmidatamodel/org/adl/datamodels/Count.java, read beside Vineflower:
// equals() follows Vineflower's if/else, where CFR breaks out of a labeled block after setting 9501; the two
// set the same result on every path.
// The value of a _count request: the number of records, fixed when the element is made.
//
// Kept as the original has them:
// - equals() parses the token with new Integer(String), so "+3", "007" and non-ASCII digits compare as
//   numbers (Java profile site S4) and a null value is a NumberFormatException, caught as 9502.
// - getDescription() is null unless setDescription is called (the data models set "_count").
import { DMElement } from "./DMElement.ts";
import type { DMProcessingInfo } from "./DMProcessingInfo.ts";
import type { DMRequest } from "./DMRequest.ts";
import type { RequestToken } from "./RequestToken.ts";
import { caught, deref, parseJavaInt } from "../../../java/runtime.ts";
import { registerClass } from "../../../java/classes.ts";

export class Count extends DMElement {
  static override readonly $javaName: string = "org.adl.datamodels.Count";

  // @port java:org.adl.datamodels.Count#mBinding:Ljava/lang/String;
  private mBinding$$Count: string | null = null;
  // @port java:org.adl.datamodels.Count#mCount:I
  private mCount: number = 0;

  // @port java:org.adl.datamodels.Count#<init>(I)V
  protected init$I(n: number): void {
    super.init$();
    this.mBinding$$Count = "_count";
    this.mCount = 0;
    this.mCount = n;
  }
  static new$I(n: number): Count {
    const o = new Count();
    o.init$I(n);
    return o;
  }

  // @port java:org.adl.datamodels.Count#equals(Lorg/adl/datamodels/RequestToken;Z)I
  equals$OZ(requestToken: RequestToken | null, bl: boolean): number {
    let n = 9500;
    if (requestToken !== null) {
      if (requestToken.getDelimiterCount() === 0) {
        try {
          const n2 = parseJavaInt(requestToken.getValue()); // new Integer(String), unboxed
          if (n2 === this.mCount) {
            n = 9501;
          } else {
            n = 9502;
          }
        } catch ($e) {
          caught($e, "NumberFormatException");
          n = 9502;
        }
      } else {
        n = 9502;
      }
    }
    return n;
  }

  // @port java:org.adl.datamodels.Count#getDMElementBindingString()Ljava/lang/String;
  override getDMElementBindingString(): string | null {
    return this.mBinding$$Count;
  }

  // @port java:org.adl.datamodels.Count#getValue(Lorg/adl/datamodels/RequestToken;ZZLorg/adl/datamodels/DMProcessingInfo;)I
  getValue(requestToken: RequestToken | null, bl: boolean, bl2: boolean, dMProcessingInfo: DMProcessingInfo | null): number {
    deref(dMProcessingInfo).mValue = String(this.mCount); // String.valueOf(int)
    return 0;
  }

  // @port java:org.adl.datamodels.Count#processRequest(Lorg/adl/datamodels/DMRequest;Lorg/adl/datamodels/DMProcessingInfo;)I
  processRequest(dMRequest: DMRequest | null, dMProcessingInfo: DMProcessingInfo | null): number {
    let n = 0;
    n = deref(dMRequest).hasMoreTokens() ? 401 : 9001;
    return n;
  }

  // @port java:org.adl.datamodels.Count#setValue(Lorg/adl/datamodels/RequestToken;Z)I
  setValue(requestToken: RequestToken | null, bl: boolean): number {
    return 2000;
  }

  // @port java:org.adl.datamodels.Count#validate(Lorg/adl/datamodels/RequestToken;)I
  validate(requestToken: RequestToken | null): number {
    return 2000;
  }
}

registerClass(Count);
