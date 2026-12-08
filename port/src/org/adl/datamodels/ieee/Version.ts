// @port java:org.adl.datamodels.ieee.Version
// Translated from port/decompiled/cfr/cmidatamodel/org/adl/datamodels/ieee/Version.java (Vineflower's text
// is the same).
// The value of a _version request, fixed when the element is made.
//
// Kept as the original has them: equals() compares the token's value with equals(), so a token with no
// value (null) throws NullPointerException; a version of null makes every comparison 9502.
import { DMElement } from "../DMElement.ts";
import type { DMProcessingInfo } from "../DMProcessingInfo.ts";
import type { DMRequest } from "../DMRequest.ts";
import type { RequestToken } from "../RequestToken.ts";
import { deref } from "../../../../java/runtime.ts";
import { registerClass } from "../../../../java/classes.ts";

export class Version extends DMElement {
  static override readonly $javaName: string = "org.adl.datamodels.ieee.Version";

  // @port java:org.adl.datamodels.ieee.Version#mBinding:Ljava/lang/String;
  private mBinding$$Version: string | null = null;
  // @port java:org.adl.datamodels.ieee.Version#mVersion:Ljava/lang/String;
  private mVersion: string | null = null;

  // @port java:org.adl.datamodels.ieee.Version#<init>(Ljava/lang/String;)V
  protected init$S(string: string | null): void {
    super.init$();
    this.mBinding$$Version = "_version";
    this.mVersion = null;
    this.mVersion = string;
  }
  static new$S(string: string | null): Version {
    const o = new Version();
    o.init$S(string);
    return o;
  }

  // @port java:org.adl.datamodels.ieee.Version#equals(Lorg/adl/datamodels/RequestToken;Z)I
  equals$OZ(requestToken: RequestToken | null, bl: boolean): number {
    let n = 9500;
    if (requestToken !== null) {
      n = requestToken.getDelimiterCount() === 0 ? (deref(requestToken.getValue()) === this.mVersion ? 9501 : 9502) : 9502;
    }
    return n;
  }

  // @port java:org.adl.datamodels.ieee.Version#getDMElementBindingString()Ljava/lang/String;
  override getDMElementBindingString(): string | null {
    return this.mBinding$$Version;
  }

  // @port java:org.adl.datamodels.ieee.Version#getValue(Lorg/adl/datamodels/RequestToken;ZZLorg/adl/datamodels/DMProcessingInfo;)I
  getValue(requestToken: RequestToken | null, bl: boolean, bl2: boolean, dMProcessingInfo: DMProcessingInfo | null): number {
    deref(dMProcessingInfo).mValue = this.mVersion;
    return 0;
  }

  // @port java:org.adl.datamodels.ieee.Version#processRequest(Lorg/adl/datamodels/DMRequest;Lorg/adl/datamodels/DMProcessingInfo;)I
  processRequest(dMRequest: DMRequest | null, dMProcessingInfo: DMProcessingInfo | null): number {
    let n = 0;
    n = deref(dMRequest).hasMoreTokens() ? 401 : 9001;
    return n;
  }

  // @port java:org.adl.datamodels.ieee.Version#setValue(Lorg/adl/datamodels/RequestToken;Z)I
  setValue(requestToken: RequestToken | null, bl: boolean): number {
    return 2000;
  }

  // @port java:org.adl.datamodels.ieee.Version#validate(Lorg/adl/datamodels/RequestToken;)I
  validate(requestToken: RequestToken | null): number {
    return 0;
  }
}

registerClass(Version);
