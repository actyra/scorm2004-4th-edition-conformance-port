// @port java:org.adl.datamodels.datatypes.RealRangeValidator
// Translated from port/decompiled/cfr/cmidatamodel/org/adl/datamodels/datatypes/RealRangeValidator.java.
// implements java.io.Serializable: a marker interface with no members.
import { DMTypeValidator } from "../DMTypeValidator.ts";
import { caught, compareJavaDouble, javaRound, parseJavaDouble } from "../../../../java/runtime.ts";
import type { JavaVector } from "../../../../java/runtime.ts";
import { registerClass } from "../../../../java/classes.ts";

export class RealRangeValidator extends DMTypeValidator {
  static override readonly $javaName: string = "org.adl.datamodels.datatypes.RealRangeValidator";

  // @port java:org.adl.datamodels.datatypes.RealRangeValidator#mMax:Ljava/lang/Double;
  private mMax$$RealRangeValidator: number | null = null;
  // @port java:org.adl.datamodels.datatypes.RealRangeValidator#mMin:Ljava/lang/Double;
  private mMin$$RealRangeValidator: number | null = null;

  // @port java:org.adl.datamodels.datatypes.RealRangeValidator#<init>()V
  protected override init$(): void {
    super.init$();
    this.mMax$$RealRangeValidator = null;
    this.mMin$$RealRangeValidator = null;
  }
  static new$(): RealRangeValidator {
    const o = new RealRangeValidator();
    o.init$();
    return o;
  }

  // @port java:org.adl.datamodels.datatypes.RealRangeValidator#<init>(Ljava/lang/Double;Ljava/lang/Double;)V
  protected init$OO(d: number | null, d2: number | null): void {
    super.init$();
    this.mMax$$RealRangeValidator = null;
    this.mMin$$RealRangeValidator = null;
    this.mMax$$RealRangeValidator = d2;
    this.mMin$$RealRangeValidator = d;
  }
  static new$OO(d: number | null, d2: number | null): RealRangeValidator {
    const o = new RealRangeValidator();
    o.init$OO(d, d2);
    return o;
  }

  // @port java:org.adl.datamodels.datatypes.RealRangeValidator#compare(Ljava/lang/String;Ljava/lang/String;Ljava/util/Vector;)Z
  override compare$SSO(string: string | null, string2: string | null, vector: JavaVector<unknown> | null): boolean {
    let bl = true;
    let bl2 = false;
    let d = Number.NaN;
    let d2 = Number.NaN;
    try {
      d = parseJavaDouble(string);
      d2 = parseJavaDouble(string2);
    } catch ($e) {
      caught($e, "NumberFormatException");
      bl = false;
      bl2 = true;
    }
    if (!bl2) {
      // Decompiled as `boolean bl3 = bl = ...`: bl3 is never read.
      bl = compareJavaDouble((d = Math.floor(d * 1000000.0) / 1000000.0), (d2 = Math.floor(d2 * 1000000.0) / 1000000.0)) === 0;
      if (!bl) {
        d = parseJavaDouble(string);
        d2 = parseJavaDouble(string2);
        bl = compareJavaDouble((d = Number(javaRound(d * 1000000.0)) / 1000000.0), (d2 = Number(javaRound(d2 * 1000000.0)) / 1000000.0)) === 0;
      }
    }
    return bl;
  }

  // @port java:org.adl.datamodels.datatypes.RealRangeValidator#validate(Ljava/lang/String;)I
  validate(string: string | null): number {
    let n = 0;
    let bl = false;
    if (string === null) {
      return 9001;
    }
    try {
      const d = parseJavaDouble(string);
      if (this.mMin$$RealRangeValidator === null && this.mMax$$RealRangeValidator === null) {
        bl = true;
      }
      if (!bl) {
        if (this.mMin$$RealRangeValidator !== null && this.mMax$$RealRangeValidator === null) {
          if (d < this.mMin$$RealRangeValidator) {
            n = 407;
          }
        } else if (this.mMin$$RealRangeValidator === null && this.mMax$$RealRangeValidator !== null) {
          if (d < 0.0 || d > this.mMax$$RealRangeValidator) {
            n = 407;
          }
        } else if (
          this.mMin$$RealRangeValidator !== null &&
          this.mMax$$RealRangeValidator !== null &&
          (d < this.mMin$$RealRangeValidator || d > this.mMax$$RealRangeValidator)
        ) {
          n = 407;
        }
      }
    } catch ($e) {
      caught($e, "NumberFormatException");
      n = 406;
    }
    return n;
  }
}

registerClass(RealRangeValidator);
