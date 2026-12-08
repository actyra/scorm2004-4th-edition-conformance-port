// @port java:org.adl.datamodels.datatypes.ResultValidator
// Translated from port/decompiled/cfr/cmidatamodel/org/adl/datamodels/datatypes/ResultValidator.java.
// implements java.io.Serializable: a marker interface with no members.
import { DMTypeValidator } from "../DMTypeValidator.ts";
import { at, caught, compareJavaDouble, deref, parseJavaDouble } from "../../../../java/runtime.ts";
import type { JavaVector } from "../../../../java/runtime.ts";
import { registerClass } from "../../../../java/classes.ts";

export class ResultValidator extends DMTypeValidator {
  static override readonly $javaName: string = "org.adl.datamodels.datatypes.ResultValidator";

  // @port java:org.adl.datamodels.datatypes.ResultValidator#mVocabList:[Ljava/lang/String;
  private mVocabList$$ResultValidator: (string | null)[] | null = null;

  // @port java:org.adl.datamodels.datatypes.ResultValidator#<init>()V
  protected override init$(): void {
    super.init$();
    this.mVocabList$$ResultValidator = null;
  }
  static new$(): ResultValidator {
    const o = new ResultValidator();
    o.init$();
    return o;
  }

  // @port java:org.adl.datamodels.datatypes.ResultValidator#<init>([Ljava/lang/String;)V
  protected init$AS(stringArray: (string | null)[] | null): void {
    super.init$();
    this.mVocabList$$ResultValidator = null;
    this.mVocabList$$ResultValidator = stringArray;
  }
  static new$AS(stringArray: (string | null)[] | null): ResultValidator {
    const o = new ResultValidator();
    o.init$AS(stringArray);
    return o;
  }

  // @port java:org.adl.datamodels.datatypes.ResultValidator#compare(Ljava/lang/String;Ljava/lang/String;)Z
  compare$SS(string: string | null, string2: string | null): boolean {
    let bl = true;
    let bl2 = false;
    let d = Number.NaN;
    let d2 = Number.NaN;
    try {
      d = parseJavaDouble(string);
      d2 = parseJavaDouble(string2);
    } catch ($e) {
      caught($e, "NumberFormatException");
      bl = deref(string) === string2;
      bl2 = true;
    }
    if (!bl2) {
      bl = compareJavaDouble((d = Math.floor(d * 1000000.0) / 1000000.0), (d2 = Math.floor(d2 * 1000000.0) / 1000000.0)) === 0;
    }
    return bl;
  }

  // @port java:org.adl.datamodels.datatypes.ResultValidator#compare(Ljava/lang/String;Ljava/lang/String;Ljava/util/Vector;)Z
  override compare$SSO(string: string | null, string2: string | null, vector: JavaVector<unknown> | null): boolean {
    let bl = super.compare$SSO(string, string2, vector);
    if (!bl) {
      bl = this.compare$SS(string, string2);
    }
    return bl;
  }

  // @port java:org.adl.datamodels.datatypes.ResultValidator#validate(Ljava/lang/String;)I
  validate(string: string | null): number {
    let n = 406;
    let bl = false;
    if (this.mVocabList$$ResultValidator === null || string === null) {
      n = 9001;
      bl = true;
    }
    if (!bl) {
      for (let i = 0; i < this.mVocabList$$ResultValidator!.length; ++i) {
        const string2 = at(this.mVocabList$$ResultValidator, i);
        if (!(deref(string2) === string)) continue;
        n = 0;
        bl = true;
        break;
      }
      if (!bl) {
        try {
          parseJavaDouble(string);
          n = 0;
        } catch ($e) {
          caught($e, "NumberFormatException");
          n = 406;
        }
      }
    }
    return n;
  }
}

registerClass(ResultValidator);
