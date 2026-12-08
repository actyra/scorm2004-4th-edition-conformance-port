// @port java:org.adl.datamodels.datatypes.InteractionTrunc
// Translated from port/decompiled/cfr/cmidatamodel/org/adl/datamodels/datatypes/InteractionTrunc.java.
//
// Kept as the original has them:
// - string3 is the Java literal "\\[,\\]", the five characters \[,\]. indexOf() looks for that text
//   literally, so trunc() returns its input unchanged unless the input contains a literal \[,\]; split()
//   reads the same text as the regex \[,\], which matches "[,]".
// - Case 4 returns "" for a value of 250 characters or fewer; case 7 replaces string2 instead of
//   appending to it (`: stringArray[i]`); case 2 reads string5.length() while string5 can be null.
import { at, deref, javaSubstring, javaTrim } from "../../../../java/runtime.ts";
import { javaSplit } from "../../../../java/regex.ts";
import { registerClass } from "../../../../java/classes.ts";

export class InteractionTrunc {
  static readonly $javaName: string = "org.adl.datamodels.datatypes.InteractionTrunc";

  // @port java:org.adl.datamodels.datatypes.InteractionTrunc#<init>()V
  init$(): void {
    // super(): java.lang.Object
  }
  static new$(): InteractionTrunc {
    const o = new InteractionTrunc();
    o.init$();
    return o;
  }

  // @port java:org.adl.datamodels.datatypes.InteractionTrunc#trunc(Ljava/lang/String;I)Ljava/lang/String;
  static trunc(string: string | null, n: number): string | null {
    let string2: string = ""; // new String(""): an identity copy (translation-conventions.md 4, "Reference identity")
    const string3: string = "\\[,\\]"; // new String("\\[,\\]")
    if (deref(string) === "" || string!.indexOf(string3) === -1) {
      return string;
    }
    let n2 = -1;
    switch (n) {
      case 1: {
        // Dead in the original: the guard above returned unless string contains the non-blank text \[,\], so trim() is never empty.
        /* node:coverage ignore next */
        if (javaTrim(string!).length === 0) break;
        const stringArray = javaSplit(string, string3);
        string2 = "";
        for (let i = 0; i < 36; ++i) {
          string2 = at(stringArray, i).length > 250 ? string2 + javaSubstring(at(stringArray, i), 0, 250) : string2 + at(stringArray, i);
          if (i === 35) continue;
          string2 = string2 + "[,]";
        }
        break;
      }
      case 2: {
        const stringArray = javaSplit(string, string3);
        string2 = "";
        for (let i = 0; i < 10; ++i) {
          let string4: string | null = null;
          let string5: string | null = null;
          if (at(stringArray, i).startsWith("{lang=")) {
            n2 = at(stringArray, i).indexOf("}");
            if (n2 !== -1) {
              string4 = javaSubstring(at(stringArray, i), n2 + 1);
              string5 = javaSubstring(at(stringArray, i), 6, n2);
            } else {
              string4 = at(stringArray, i);
            }
          } else {
            string4 = at(stringArray, i);
          }
          string2 = string5!.length > 250 ? string2 + "{lang=" + javaSubstring(string5!, 0, 250) + "}" : string2 + "{lang=" + string5 + "}";
          string2 = string4.length > 250 ? string2 + javaSubstring(string4, 0, 250) : string2 + string4;
          if (i === 9) continue;
          string2 = string2 + "[,]";
        }
        break;
      }
      case 3: {
        if (string!.length > 4000) {
          string2 = javaSubstring(string!, 0, 4000);
          break;
        }
        string2 = string!;
        break;
      }
      case 4: {
        if (string!.length <= 250) break;
        string2 = javaSubstring(string!, 0, 250);
        break;
      }
      case 5: {
        // Dead in the original: the guard above returned unless string contains the non-blank text \[,\], so trim() is never empty.
        /* node:coverage ignore next */
        if (javaTrim(string!).length === 0) break;
        const stringArray = javaSplit(string, string3);
        string2 = "";
        for (let i = 0; i < 36; ++i) {
          n2 = at(stringArray, i).indexOf("[.]");
          const string6 = javaSubstring(at(stringArray, i), 0, n2);
          const string7 = javaSubstring(at(stringArray, i), n2 + 3, at(stringArray, i).length);
          string2 = string6.length > 250 ? string2 + javaSubstring(string6, 0, 250) : string2 + string6;
          string2 = string2 + "[.]";
          string2 = string7.length > 250 ? string2 + javaSubstring(string7, 0, 250) : string2 + string7;
          if (i === 35) continue;
          string2 = string2 + "[,]";
        }
        break;
      }
      case 6: {
        const stringArray = javaSplit(string, string3);
        string2 = "";
        for (let i = 0; i < 125; ++i) {
          n2 = at(stringArray, i).indexOf("[.]");
          const string8 = javaSubstring(at(stringArray, i), 0, n2);
          const string9 = javaSubstring(at(stringArray, i), n2 + 3, at(stringArray, i).length);
          string2 = string8.length > 250 ? string2 + javaSubstring(string8, 0, 250) : string2 + string8;
          string2 = string2 + "[.]";
          string2 = string9.length > 250 ? string2 + javaSubstring(string9, 0, 250) : string2 + string9;
          if (i === 124) continue;
          string2 = string2 + "[,]";
        }
        break;
      }
      case 7: {
        const stringArray = javaSplit(string, string3);
        string2 = "";
        for (let i = 0; i < 36; ++i) {
          string2 = at(stringArray, i).length > 250 ? string2 + javaSubstring(at(stringArray, i), 0, 250) : at(stringArray, i);
          if (i === 35) continue;
          string2 = string2 + "[,]";
        }
        break;
      }
      case 8: {
        string2 = string!;
        break;
      }
    }
    return string2;
  }
}

registerClass(InteractionTrunc);
