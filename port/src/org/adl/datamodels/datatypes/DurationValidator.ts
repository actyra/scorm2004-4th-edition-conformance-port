// @port java:org.adl.datamodels.datatypes.DurationValidator
// Translated from port/decompiled/cfr/cmidatamodel/org/adl/datamodels/datatypes/DurationValidator.java.
// implements java.io.Serializable: a marker interface with no members.
// The decompiler renders char arguments of indexOf as ints: 84 'T', 89 'Y', 77 'M', 68 'D', 72 'H', 83 'S'.
import { DMTypeValidator } from "../DMTypeValidator.ts";
import { caught, compareJavaDouble, javaSubstring, parseJavaDouble, parseJavaLong, toJavaLong } from "../../../../java/runtime.ts";
import type { JavaVector } from "../../../../java/runtime.ts";
import { Pattern } from "../../../../java/regex.ts";
import { registerClass } from "../../../../java/classes.ts";

export class DurationValidator extends DMTypeValidator {
  static override readonly $javaName: string = "org.adl.datamodels.datatypes.DurationValidator";

  // @port java:org.adl.datamodels.datatypes.DurationValidator#<init>()V
  protected override init$(): void {
    super.init$();
  }
  static new$(): DurationValidator {
    const o = new DurationValidator();
    o.init$();
    return o;
  }

  // @port java:org.adl.datamodels.datatypes.DurationValidator#compare(Ljava/lang/String;Ljava/lang/String;Ljava/util/Vector;)Z
  override compare$SSO(string: string | null, string2: string | null, vector: JavaVector<unknown> | null): boolean {
    let bl = true;
    if (string === null || string2 === null) {
      bl = false;
    } else if (vector !== null) {
      bl = false;
    } else {
      const d = this.numSec(string);
      const d2 = this.numSec(string2);
      bl = d !== null && d2 !== null ? compareJavaDouble(d, d2) === 0 : false;
    }
    return bl;
  }

  // @port java:org.adl.datamodels.datatypes.DurationValidator#validate(Ljava/lang/String;)I
  validate(string: string | null): number {
    let n = 406;
    if (string !== null) {
      const string2 = "P(([0-9]+Y)?([0-9]+M)?([0-9]+D)?)?(T([0-9]+H)?([0-9]+M)?([0-9]+(\\.[0-9]{1,2})?S)?)?";
      const pattern = Pattern.compile(string2);
      const matcher = pattern.matcher(string);
      if (matcher.matches() && !string.endsWith("P") && !string.endsWith("T") && string.length !== 1) {
        n = 0;
      }
    } else {
      n = 9001;
    }
    return n;
  }

  // @port java:org.adl.datamodels.datatypes.DurationValidator#numSec(Ljava/lang/String;)Ljava/lang/Double;
  private numSec(string: string | null): number | null {
    let l = 0n;
    let d: number | null = null;
    let n = 1;
    const n2 = string!.indexOf("T");
    let n3 = -1;
    let string2: string | null = null;
    let bl = false;
    n3 = string!.indexOf("Y");
    if (n3 !== -1) {
      string2 = javaSubstring(string!, n, n3);
      n = n3 + 1;
      try {
        l = toJavaLong(l + toJavaLong(parseJavaLong(string2) * 31536000n));
      } catch ($e) {
        caught($e, "NumberFormatException");
        bl = true;
      }
    }
    n3 = string!.indexOf("M");
    if (n2 > -1 && n3 >= n2) {
      n3 = -1;
    }
    if (!bl && n3 !== -1) {
      string2 = javaSubstring(string!, n, n3);
      n = n3 + 1;
      try {
        l = toJavaLong(l + toJavaLong(parseJavaLong(string2) * 2628029n));
      } catch ($e) {
        caught($e, "NumberFormatException");
        bl = true;
      }
    }
    n3 = string!.indexOf("D");
    if (!bl && n3 !== -1) {
      string2 = javaSubstring(string!, n, n3);
      n = n3 + 1;
      try {
        l = toJavaLong(l + toJavaLong(parseJavaLong(string2) * 86400n));
      } catch ($e) {
        caught($e, "NumberFormatException");
        bl = true;
      }
    }
    n3 = string!.indexOf("H");
    if (!bl && n3 !== -1) {
      string2 = javaSubstring(string!, n, n3);
      if (string2.startsWith("T")) {
        string2 = javaSubstring(string2, 1);
      }
      n = n3 + 1;
      try {
        l = toJavaLong(l + toJavaLong(parseJavaLong(string2) * 3600n));
      } catch ($e) {
        caught($e, "NumberFormatException");
        bl = true;
      }
    }
    n3 = -1;
    if (n2 !== -1) {
      n3 = string!.indexOf("M", n2);
    }
    if (!bl && n3 !== -1) {
      string2 = javaSubstring(string!, n, n3);
      if (string2.startsWith("T")) {
        string2 = javaSubstring(string2, 1);
      }
      n = n3 + 1;
      try {
        l = toJavaLong(l + toJavaLong(parseJavaLong(string2) * 60n));
      } catch ($e) {
        caught($e, "NumberFormatException");
        bl = true;
      }
    }
    let d2 = Number.NaN;
    n3 = string!.indexOf("S");
    if (!bl && n3 !== -1) {
      string2 = javaSubstring(string!, n, n3);
      if (string2.startsWith("T")) {
        string2 = javaSubstring(string2, 1);
      }
      try {
        d2 = parseJavaDouble(string2);
      } catch ($e) {
        caught($e, "NumberFormatException");
        d2 = Number.NaN;
        bl = true;
      }
    }
    if (!bl && l >= 0n) {
      const d3 = parseJavaDouble(l.toString());
      if (compareJavaDouble(Number.NaN, d2) !== 0) {
        d2 = Math.floor(d2 * 100.0) / 100.0;
        d = d2 + d3;
      } else {
        d = d3;
      }
    }
    return d;
  }
}

registerClass(DurationValidator);
