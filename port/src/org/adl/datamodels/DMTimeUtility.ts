// @port java:org.adl.datamodels.DMTimeUtility
// Translated from port/decompiled/cfr/cmidatamodel/org/adl/datamodels/DMTimeUtility.java.
//
// Kept as the original has them:
// - int arithmetic: the per-field sums wrap at 32 bits (`| 0`), so very large parts can go negative, and
//   negative parts are never carried (only a part above its limit is).
// - timeStringParse catches only NumberFormatException. A short split result read at [1]
//   (ArrayIndexOutOfBoundsException) or a null array element split again (NullPointerException) escapes
//   to add()'s caller. Parts parsed before the failure stay in the array.
// - Seconds are read only when the time part contains "S", and fractions only when it holds a "." anywhere;
//   a one-digit fraction is scaled to hundredths ("x.5" is 50), a longer one is read as written.
// The int[7] arrays are indexed only by the constants 0-6 and the loop counter, so plain indexing is in
// range (translation-conventions.md section 4); the split results are read through at()/aset().
import { aset, at, caught, parseJavaInt } from "../../../java/runtime.ts";
import { javaSplit } from "../../../java/regex.ts";
import { registerClass } from "../../../java/classes.ts";

export class DMTimeUtility {
  static readonly $javaName: string = "org.adl.datamodels.DMTimeUtility";

  // @port java:org.adl.datamodels.DMTimeUtility#<init>()V
  private init$(): void {
    // super(): java.lang.Object
  }
  static new$(): DMTimeUtility {
    const o = new DMTimeUtility();
    o.init$();
    return o;
  }

  // @port java:org.adl.datamodels.DMTimeUtility#add(Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;
  static add(string: string | null, string2: string | null): string {
    let n: number;
    let string3: string | null = null;
    let n2 = 1;
    const nArray: number[] = new Array<number>(7).fill(0);
    const nArray2: number[] = new Array<number>(7).fill(0);
    for (n = 0; n < 7; ++n) {
      nArray[n] = 0;
      nArray2[n] = 0;
    }
    DMTimeUtility.timeStringParse(string, nArray);
    DMTimeUtility.timeStringParse(string2, nArray2);
    for (n = 0; n < 7; ++n) {
      const n3 = n;
      nArray[n3] = (nArray[n3] + nArray2[n]) | 0;
    }
    if (nArray[6] > 99) {
      n2 = (nArray[6] / 100) | 0;
      nArray[6] = nArray[6] % 100;
      nArray[5] = (nArray[5] + n2) | 0;
    }
    if (nArray[5] > 59) {
      n2 = (nArray[5] / 60) | 0;
      nArray[5] = nArray[5] % 60;
      nArray[4] = (nArray[4] + n2) | 0;
    }
    if (nArray[4] > 59) {
      n2 = (nArray[4] / 60) | 0;
      nArray[4] = nArray[4] % 60;
      nArray[3] = (nArray[3] + n2) | 0;
    }
    if (nArray[3] > 23) {
      n2 = (nArray[3] / 24) | 0;
      nArray[3] = nArray[3] % 24;
      nArray[2] = (nArray[2] + n2) | 0;
    }
    string3 = "P";
    if (nArray[0] !== 0) {
      const n4 = nArray[0]; // new Integer(nArray[0])
      string3 = string3 + String(n4); // n4.toString()
      string3 = string3 + "Y";
    }
    if (nArray[1] !== 0) {
      const n5 = nArray[1];
      string3 = string3 + String(n5);
      string3 = string3 + "M";
    }
    if (nArray[2] !== 0) {
      const n6 = nArray[2];
      string3 = string3 + String(n6);
      string3 = string3 + "D";
    }
    if (nArray[3] !== 0 || nArray[4] !== 0 || nArray[5] !== 0 || nArray[6] !== 0) {
      string3 = string3 + "T";
    }
    if (nArray[3] !== 0) {
      const n7 = nArray[3];
      string3 = string3 + String(n7);
      string3 = string3 + "H";
    }
    if (nArray[4] !== 0) {
      const n8 = nArray[4];
      string3 = string3 + String(n8);
      string3 = string3 + "M";
    }
    if (nArray[5] !== 0) {
      const n9 = nArray[5];
      string3 = string3 + String(n9);
    }
    if (nArray[6] !== 0) {
      if (nArray[5] === 0) {
        string3 = string3 + "0";
      }
      string3 = string3 + ".";
      if (nArray[6] < 10) {
        string3 = string3 + "0";
      }
      const n10 = nArray[6];
      string3 = string3 + String(n10);
    }
    if (nArray[5] !== 0 || nArray[6] !== 0) {
      string3 = string3 + "S";
    }
    return string3;
  }

  // @port java:org.adl.datamodels.DMTimeUtility#timeStringParse(Ljava/lang/String;[I)V
  private static timeStringParse(string: string | null, nArray: number[]): void {
    let stringArray: (string | null)[] = ["0", "0", "0"];
    let string2: string | null = "0";
    let string3: string | null = "0";
    if (string === null) {
      return;
    }
    if (string.length === 1 || string.indexOf("P") === -1) {
      return;
    }
    try {
      let n: number;
      let stringArray2: (string | null)[] = javaSplit(string, "P");
      if (at(stringArray2, 1)!.indexOf("T") !== -1) {
        stringArray = javaSplit(at(stringArray2, 1), "T");
        string2 = at(stringArray, 0);
        string3 = at(stringArray, 1);
      } else {
        string2 = at(stringArray2, 1);
      }
      if (string2!.indexOf("Y") !== -1) {
        stringArray2 = javaSplit(string2, "Y");
        n = parseJavaInt(at(stringArray2, 0)); // new Integer(stringArray2[0])
        nArray[0] = n;
      } else {
        aset(stringArray2, 1, string2);
      }
      if (string2!.indexOf("M") !== -1) {
        stringArray = javaSplit(at(stringArray2, 1), "M");
        n = parseJavaInt(at(stringArray, 0));
        nArray[1] = n;
      } else {
        aset(stringArray, 1, stringArray2.length !== 2 ? "" : at(stringArray2, 1));
      }
      if (string2!.indexOf("D") !== -1) {
        stringArray2 = javaSplit(at(stringArray, 1), "D");
        n = parseJavaInt(at(stringArray2, 0));
        nArray[2] = n;
      } else {
        stringArray2 = [null, null]; // new String[2]
      }
      if (!(string3 === "0")) {
        stringArray2 = [null, null];
        if (string3!.indexOf("H") !== -1) {
          stringArray2 = javaSplit(string3, "H");
          n = parseJavaInt(at(stringArray2, 0));
          nArray[3] = n;
        } else {
          aset(stringArray2, 1, string3);
        }
        if (string3!.indexOf("M") !== -1) {
          stringArray = javaSplit(at(stringArray2, 1), "M");
          n = parseJavaInt(at(stringArray, 0));
          nArray[4] = n;
        } else {
          aset(stringArray, 1, stringArray2.length !== 2 ? "" : at(stringArray2, 1));
        }
        if (string3!.indexOf("S") !== -1) {
          stringArray2 = javaSplit(at(stringArray, 1), "S");
          if (string3!.indexOf(".") !== -1) {
            stringArray = javaSplit(at(stringArray2, 0), "[.]");
            if (at(stringArray, 1)!.length === 1) {
              aset(stringArray, 1, at(stringArray, 1) + "0");
            }
            n = parseJavaInt(at(stringArray, 1));
            nArray[6] = n;
            const n2 = parseJavaInt(at(stringArray, 0)); // Integer n2 = new Integer(stringArray[0])
            nArray[5] = n2;
          } else {
            n = parseJavaInt(at(stringArray2, 0));
            nArray[5] = n;
          }
        }
      }
    } catch ($e) {
      caught($e, "NumberFormatException");
    }
  }
}

registerClass(DMTimeUtility);
