// @port java:org.adl.testsuite.rte.lms.util.FailedResult
// Translated from port/decompiled/cfr/LMSTest/org/adl/testsuite/rte/lms/util/FailedResult.java (Vineflower
// agrees). A Result whose error code is "-999", with a failure message of its own. Its constructor's super()
// is Result(), which makes the value and the error code "" before this one sets the code; the type stays
// null and the index 0. Serializable in the original; Java serialization is not translated.
import { Result } from "./Result.ts";
import { registerClass } from "../../../../../../java/classes.ts";

export class FailedResult extends Result {
  static override readonly $javaName: string = "org.adl.testsuite.rte.lms.util.FailedResult";

  // @port java:org.adl.testsuite.rte.lms.util.FailedResult#failureMessage:Ljava/lang/String;
  private failureMessage: string | null = null;

  // @port java:org.adl.testsuite.rte.lms.util.FailedResult#<init>(Ljava/lang/String;)V
  protected init$S(string: string | null): void {
    super.init$();
    this.failureMessage = string;
    this.mErrorCode = "-999";
  }
  static new$S(string: string | null): FailedResult {
    const o = new FailedResult();
    o.init$S(string);
    return o;
  }

  // @port java:org.adl.testsuite.rte.lms.util.FailedResult#getMessage()Ljava/lang/String;
  getMessage(): string | null {
    return this.failureMessage;
  }
}

registerClass(FailedResult);
