// @port java:org.adl.datamodels.datatypes.SPMRangeValidator
// Translated from port/decompiled/cfr/cmidatamodel/org/adl/datamodels/datatypes/SPMRangeValidator.java.
// implements java.io.Serializable: a marker interface with no members.
import { DMTypeValidator } from "../DMTypeValidator.ts";
import { javaSubstring } from "../../../../java/runtime.ts";
import { registerClass } from "../../../../java/classes.ts";

export class SPMRangeValidator extends DMTypeValidator {
  static override readonly $javaName: string = "org.adl.datamodels.datatypes.SPMRangeValidator";

  // @port java:org.adl.datamodels.datatypes.SPMRangeValidator#mSPM:I
  private mSPM$$SPMRangeValidator: number = 0;

  // @port java:org.adl.datamodels.datatypes.SPMRangeValidator#<init>()V
  protected override init$(): void {
    super.init$();
    this.mSPM$$SPMRangeValidator = -1;
    this.mType = "characterstring";
  }
  static new$(): SPMRangeValidator {
    const o = new SPMRangeValidator();
    o.init$();
    return o;
  }

  // @port java:org.adl.datamodels.datatypes.SPMRangeValidator#<init>(I)V
  protected init$I(n: number): void {
    super.init$();
    this.mSPM$$SPMRangeValidator = -1;
    this.mSPM$$SPMRangeValidator = n;
    this.mType = "characterstring";
  }
  static new$I(n: number): SPMRangeValidator {
    const o = new SPMRangeValidator();
    o.init$I(n);
    return o;
  }

  // @port java:org.adl.datamodels.datatypes.SPMRangeValidator#trunc(Ljava/lang/String;)Ljava/lang/String;
  override trunc(string: string | null): string | null {
    let string2 = string;
    if (this.mSPM$$SPMRangeValidator > 0 && string!.length > this.mSPM$$SPMRangeValidator) {
      string2 = javaSubstring(string2!, 0, this.mSPM$$SPMRangeValidator);
    }
    return string2;
  }

  // @port java:org.adl.datamodels.datatypes.SPMRangeValidator#validate(Ljava/lang/String;)I
  validate(string: string | null): number {
    let n = 0;
    if (string !== null) {
      const n2 = string.length;
      if (this.mSPM$$SPMRangeValidator > -1 && n2 > this.mSPM$$SPMRangeValidator) {
        n = 9002;
      }
    } else {
      n = 9001;
    }
    return n;
  }
}

registerClass(SPMRangeValidator);
