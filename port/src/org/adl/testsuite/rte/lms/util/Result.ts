// @port java:org.adl.testsuite.rte.lms.util.Result
// Translated from port/decompiled/cfr/LMSTest/org/adl/testsuite/rte/lms/util/Result.java (Vineflower's text
// is the same). The result of one API call the LMS test made: the value, the error code, and a type or an
// index. Serializable in the original (a saved session holds them); no serialization is translated yet.
//
// The fields are package-private in the original, so other classes of the package may read them; they are
// public here. mIndex's initializer (0) runs in every constructor before its body. Kept as the original has
// them: the no-argument constructor makes the value and the error code "" (new String()) and leaves the type
// null, and each other constructor leaves what it is not given at null (type) or 0 (index).
import { registerClass } from "../../../../../../java/classes.ts";

export class Result {
  static readonly $javaName: string = "org.adl.testsuite.rte.lms.util.Result";

  // @port java:org.adl.testsuite.rte.lms.util.Result#mValue:Ljava/lang/String;
  mValue: string | null = null;
  // @port java:org.adl.testsuite.rte.lms.util.Result#mErrorCode:Ljava/lang/String;
  mErrorCode: string | null = null;
  // @port java:org.adl.testsuite.rte.lms.util.Result#mType:Ljava/lang/String;
  mType: string | null = null;
  // @port java:org.adl.testsuite.rte.lms.util.Result#mIndex:I
  mIndex: number = 0;

  private fields(): void {
    this.mIndex = 0;
  }

  // @port java:org.adl.testsuite.rte.lms.util.Result#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
    this.fields();
    this.mValue = "";
    this.mErrorCode = "";
  }
  static new$(): Result {
    const o = new Result();
    o.init$();
    return o;
  }

  // @port java:org.adl.testsuite.rte.lms.util.Result#<init>(Ljava/lang/String;Ljava/lang/String;)V
  private init$SS(string: string | null, string2: string | null): void {
    // super(): java.lang.Object
    this.fields();
    this.mValue = string;
    this.mErrorCode = string2;
  }
  static new$SS(string: string | null, string2: string | null): Result {
    const o = new Result();
    o.init$SS(string, string2);
    return o;
  }

  // @port java:org.adl.testsuite.rte.lms.util.Result#<init>(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)V
  private init$SSS(string: string | null, string2: string | null, string3: string | null): void {
    // super(): java.lang.Object
    this.fields();
    this.mValue = string;
    this.mErrorCode = string2;
    this.mType = string3;
  }
  static new$SSS(string: string | null, string2: string | null, string3: string | null): Result {
    const o = new Result();
    o.init$SSS(string, string2, string3);
    return o;
  }

  // @port java:org.adl.testsuite.rte.lms.util.Result#<init>(Ljava/lang/String;Ljava/lang/String;I)V
  private init$SSI(string: string | null, string2: string | null, n: number): void {
    // super(): java.lang.Object
    this.fields();
    this.mValue = string;
    this.mErrorCode = string2;
    this.mIndex = n;
  }
  static new$SSI(string: string | null, string2: string | null, n: number): Result {
    const o = new Result();
    o.init$SSI(string, string2, n);
    return o;
  }

  // @port java:org.adl.testsuite.rte.lms.util.Result#getValue()Ljava/lang/String;
  getValue(): string | null {
    return this.mValue;
  }

  // @port java:org.adl.testsuite.rte.lms.util.Result#getErrorCode()Ljava/lang/String;
  getErrorCode(): string | null {
    return this.mErrorCode;
  }

  // @port java:org.adl.testsuite.rte.lms.util.Result#getType()Ljava/lang/String;
  getType(): string | null {
    return this.mType;
  }

  // @port java:org.adl.testsuite.rte.lms.util.Result#getIndex()I
  getIndex(): number {
    return this.mIndex;
  }
}

registerClass(Result);
