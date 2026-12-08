// @port java:org.adl.datamodels.datatypes.IntRangeValidator
// Translated from port/decompiled/cfr/cmidatamodel/org/adl/datamodels/datatypes/IntRangeValidator.java.
// implements java.io.Serializable: a marker interface with no members.
import { DMTypeValidator } from "../DMTypeValidator.ts";
import { caught, parseJavaInt } from "../../../../java/runtime.ts";
import type { JavaVector } from "../../../../java/runtime.ts";
import { registerClass } from "../../../../java/classes.ts";

export class IntRangeValidator extends DMTypeValidator {
  static override readonly $javaName: string = "org.adl.datamodels.datatypes.IntRangeValidator";

  // @port java:org.adl.datamodels.datatypes.IntRangeValidator#mMax:I
  private mMax$$IntRangeValidator: number = 0;
  // @port java:org.adl.datamodels.datatypes.IntRangeValidator#mMin:I
  private mMin$$IntRangeValidator: number = 0;

  // @port java:org.adl.datamodels.datatypes.IntRangeValidator#<init>()V
  protected override init$(): void {
    super.init$();
    this.mMax$$IntRangeValidator = 0;
    this.mMin$$IntRangeValidator = 0;
  }
  static new$(): IntRangeValidator {
    const o = new IntRangeValidator();
    o.init$();
    return o;
  }

  // @port java:org.adl.datamodels.datatypes.IntRangeValidator#<init>(I)V
  protected init$I(n: number): void {
    super.init$();
    this.mMax$$IntRangeValidator = 0;
    this.mMin$$IntRangeValidator = 0;
    this.mMax$$IntRangeValidator = n;
  }
  static new$I(n: number): IntRangeValidator {
    const o = new IntRangeValidator();
    o.init$I(n);
    return o;
  }

  // @port java:org.adl.datamodels.datatypes.IntRangeValidator#<init>(II)V
  protected init$II(n: number, n2: number): void {
    super.init$();
    this.mMax$$IntRangeValidator = 0;
    this.mMin$$IntRangeValidator = 0;
    this.mMax$$IntRangeValidator = n2;
    this.mMin$$IntRangeValidator = n;
  }
  static new$II(n: number, n2: number): IntRangeValidator {
    const o = new IntRangeValidator();
    o.init$II(n, n2);
    return o;
  }

  // @port java:org.adl.datamodels.datatypes.IntRangeValidator#compare(Ljava/lang/String;Ljava/lang/String;Ljava/util/Vector;)Z
  override compare$SSO(string: string | null, string2: string | null, vector: JavaVector<unknown> | null): boolean {
    let bl = true;
    let bl2 = false;
    let n = 0;
    let n2 = 0;
    try {
      n = parseJavaInt(string);
      n2 = parseJavaInt(string2);
    } catch ($e) {
      caught($e, "NumberFormatException");
      bl = false;
      bl2 = true;
    }
    if (!bl2) {
      bl = n === n2;
    }
    return bl;
  }

  // @port java:org.adl.datamodels.datatypes.IntRangeValidator#validate(Ljava/lang/String;)I
  validate(string: string | null): number {
    let n = 0;
    if (string === null) {
      return 9001;
    }
    try {
      const n2 = parseJavaInt(string);
      if (n2 < this.mMin$$IntRangeValidator || n2 > this.mMax$$IntRangeValidator) {
        n = 406;
      }
    } catch ($e) {
      caught($e, "NumberFormatException");
      n = 406;
    }
    return n;
  }
}

registerClass(IntRangeValidator);
