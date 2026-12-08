// @port java:org.adl.datamodels.datatypes.InteractionValidator
// Translated from port/decompiled/cfr/cmidatamodel/org/adl/datamodels/datatypes/InteractionValidator.java.
// implements java.io.Serializable: a marker interface with no members.
//
// Kept as the original has them:
// - string3 / string2 is the Java literal "\\[,\\]": as a split() regex it matches the text "[,]".
// - compare case 5 reads stringArray[i] (not [j]) inside its j loop.
// - compare case 8 calls string11.trim() while string11 is null when the pattern has no "[:]" (an NPE).
// - validate case 5 looks for the second "[.]" from n2 + 2, case 6 from n2 + 3.
// - validate case 7 tests for a trailing "[,]" as lastIndexOf("[,]") == length() - 3, which also holds
//   for any two-character string (-1 == -1): those are rejected with 406.
// - `(DMDelimiter) vector.elementAt(i)` is translated as an unchecked cast: the only Vector ADL passes to
//   compare is SCORM_2004_DMElement.mDelimiters, filled only with `new DMDelimiter(...)`
//   (decompiled/cfr/cmidatamodel/org/adl/datamodels/ieee/SCORM_2004_DMElement.java lines 57-61), so a
//   ClassCastException cannot occur (docs/design/translation-conventions.md section 4, "Casts", site C1).
// - `new Boolean(b)` / `new Double(s)` boxes: the Vector<Boolean> holds booleans; `d > d2` unboxes.
import { DMTypeValidator } from "../DMTypeValidator.ts";
import type { DMDelimiter } from "../DMDelimiter.ts";
import { InteractionTrunc } from "./InteractionTrunc.ts";
import { LangStringValidator } from "./LangStringValidator.ts";
import { RealRangeValidator } from "./RealRangeValidator.ts";
import { SPMRangeValidator } from "./SPMRangeValidator.ts";
import { URIValidator } from "./URIValidator.ts";
import { DetailedLogMessageCollection } from "../../logging/DetailedLogMessageCollection.ts";
import { LogMessage } from "../../util/LogMessage.ts";
import { Messages } from "../../util/Messages.ts";
import { JavaVector, at, caught, deref, javaSubstring, javaTrim, parseJavaDouble } from "../../../../java/runtime.ts";
import { JavaHashSet } from "../../../../java/collections.ts";
import { javaEqualsIgnoreCase } from "../../../../java/casing.ts";
import { javaSplit } from "../../../../java/regex.ts";
import { registerClass } from "../../../../java/classes.ts";

export class InteractionValidator extends DMTypeValidator {
  static override readonly $javaName: string = "org.adl.datamodels.datatypes.InteractionValidator";

  // @port java:org.adl.datamodels.datatypes.InteractionValidator#MULTIPLE_CHOICE:I
  static readonly MULTIPLE_CHOICE: number = 1;
  // @port java:org.adl.datamodels.datatypes.InteractionValidator#FILL_IN:I
  static readonly FILL_IN: number = 2;
  // @port java:org.adl.datamodels.datatypes.InteractionValidator#LONG_FILL_IN:I
  static readonly LONG_FILL_IN: number = 3;
  // @port java:org.adl.datamodels.datatypes.InteractionValidator#LIKERT:I
  static readonly LIKERT: number = 4;
  // @port java:org.adl.datamodels.datatypes.InteractionValidator#MATCHING:I
  static readonly MATCHING: number = 5;
  // @port java:org.adl.datamodels.datatypes.InteractionValidator#PERFORMANCE:I
  static readonly PERFORMANCE: number = 6;
  // @port java:org.adl.datamodels.datatypes.InteractionValidator#SEQUENCING:I
  static readonly SEQUENCING: number = 7;
  // @port java:org.adl.datamodels.datatypes.InteractionValidator#NUMERIC:I
  static readonly NUMERIC: number = 8;
  // @port java:org.adl.datamodels.datatypes.InteractionValidator#UNKNOWN_TYPE:I
  static readonly UNKNOWN_TYPE: number = 9;

  // @port java:org.adl.datamodels.datatypes.InteractionValidator#mInteractionType:I
  private mInteractionType: number = 0;
  // @port java:org.adl.datamodels.datatypes.InteractionValidator#mElement:Ljava/lang/String;
  private mElement: string | null = null;
  // @port java:org.adl.datamodels.datatypes.InteractionValidator#mAllowEmpty:Z
  private mAllowEmpty$$InteractionValidator: boolean = false;

  // @port java:org.adl.datamodels.datatypes.InteractionValidator#<init>(ILjava/lang/String;)V
  protected init$IS(n: number, string: string | null): void {
    super.init$();
    this.mInteractionType = 9;
    this.mElement = null;
    this.mAllowEmpty$$InteractionValidator = true;
    this.mInteractionType = n;
    this.mType = string;
    this.mElement = string;
  }
  static new$IS(n: number, string: string | null): InteractionValidator {
    const o = new InteractionValidator();
    o.init$IS(n, string);
    return o;
  }

  // @port java:org.adl.datamodels.datatypes.InteractionValidator#<init>(IZLjava/lang/String;)V
  protected init$IZS(n: number, bl: boolean, string: string | null): void {
    super.init$();
    this.mInteractionType = 9;
    this.mElement = null;
    this.mAllowEmpty$$InteractionValidator = true;
    this.mInteractionType = n;
    this.mAllowEmpty$$InteractionValidator = bl;
    this.mType = string;
    this.mElement = string;
  }
  static new$IZS(n: number, bl: boolean, string: string | null): InteractionValidator {
    const o = new InteractionValidator();
    o.init$IZS(n, bl, string);
    return o;
  }

  // @port java:org.adl.datamodels.datatypes.InteractionValidator#getType()I
  getType(): number {
    return this.mInteractionType;
  }

  // @port java:org.adl.datamodels.datatypes.InteractionValidator#trunc(Ljava/lang/String;)Ljava/lang/String;
  override trunc(string: string | null): string | null {
    return InteractionTrunc.trunc(string, this.mInteractionType);
  }

  // @port java:org.adl.datamodels.datatypes.InteractionValidator#compare(Ljava/lang/String;Ljava/lang/String;Ljava/util/Vector;)Z
  override compare$SSO(string: string | null, string2: string | null, vector: JavaVector<unknown> | null): boolean {
    let bl = true;
    const string3 = "\\[,\\]";
    const langStringValidator = LangStringValidator.new$();
    const realRangeValidator = RealRangeValidator.new$();
    const uRIValidator = URIValidator.new$IS(250, "short_identifier_type");
    let n = -1;
    switch (this.mInteractionType) {
      case 1: {
        let n2: number;
        const stringArray = javaSplit(string, string3);
        const stringArray2 = javaSplit(string2, string3);
        const hashSet = JavaHashSet.new$();
        const hashSet2 = JavaHashSet.new$();
        let bl2 = false;
        for (n2 = 0; n2 < stringArray.length; ++n2) {
          bl2 = hashSet.add(at(stringArray, n2));
        }
        for (n2 = 0; n2 < stringArray2.length; ++n2) {
          bl2 = hashSet2.add(at(stringArray2, n2));
        }
        void bl2; // assigned and never read, as in the original
        bl = hashSet.equals(hashSet2);
        break;
      }
      case 2: {
        let bl3 = false;
        let bl4 = true;
        const stringArray = javaSplit(string, string3);
        const stringArray3 = javaSplit(string2, string3);
        if (stringArray.length === stringArray3.length) {
          let object: string | null; // Object object: a DMDelimiter in the first loop, then a String
          if (vector !== null) {
            for (let i = 0; i < vector.size(); ++i) {
              const delimiter = vector.elementAt(i) as DMDelimiter; // object = (DMDelimiter)vector.elementAt(i)
              if (deref(deref(delimiter.mDescription).mName) === "order_matters") {
                if (delimiter.mValue === null) continue;
                bl4 = false;
                continue;
              }
              if (!(deref(delimiter.mDescription).mName === "case_matters") || delimiter.mValue === null) continue;
              bl3 = true;
            }
          }
          let string4: string | null = null;
          object = null;
          let string5 = "en";
          let string6 = "en";
          if (bl4) {
            for (let i = 0; i < stringArray.length && bl; ++i) {
              if (at(stringArray, i).startsWith("{lang=")) {
                n = at(stringArray, i).indexOf("}");
                if (n !== -1) {
                  string4 = javaSubstring(at(stringArray, i), n + 1);
                  string5 = javaSubstring(at(stringArray, i), 6, n);
                } else {
                  string5 = "en";
                  string4 = at(stringArray, i);
                }
              } else {
                string5 = "en";
                string4 = at(stringArray, i);
              }
              if (at(stringArray3, i).startsWith("{lang=")) {
                n = at(stringArray3, i).indexOf("}");
                if (n !== -1) {
                  object = javaSubstring(at(stringArray3, i), n + 1);
                  string6 = javaSubstring(at(stringArray3, i), 6, n);
                } else {
                  string6 = "en";
                  object = at(stringArray3, i);
                }
              } else {
                string6 = "en";
                object = at(stringArray3, i);
              }
              bl = langStringValidator.compare$SSO(string5, string6, null);
              if (bl) {
                if (bl3) {
                  bl = string4 === object;
                  continue;
                }
                bl = javaEqualsIgnoreCase(string4, object);
                continue;
              }
              bl = false;
            }
          } else {
            let n3: number;
            const vector2 = new JavaVector<boolean>();
            for (n3 = 0; n3 < stringArray.length; ++n3) {
              vector2.add(false);
            }
            n3 = 0;
            for (let i = 0; i < stringArray.length && bl; ++i) {
              string4 = null;
              object = null;
              string5 = "en";
              string6 = "en";
              if (at(stringArray, i).startsWith("{lang=")) {
                n = at(stringArray, i).indexOf("}");
                if (n !== -1) {
                  string4 = javaSubstring(at(stringArray, i), n + 1);
                  string5 = javaSubstring(at(stringArray, i), 6, n);
                } else {
                  string5 = "en";
                  string4 = at(stringArray, i);
                }
              } else {
                string5 = "en";
                string4 = at(stringArray, i);
              }
              n3 = 0;
              for (let j = 0; j < stringArray3.length && n3 === 0; ++j) {
                if (at(stringArray3, j).startsWith("{lang=")) {
                  n = at(stringArray3, j).indexOf("}");
                  if (n !== -1) {
                    object = javaSubstring(at(stringArray3, j), n + 1);
                    string6 = javaSubstring(at(stringArray3, j), 6, n);
                  } else {
                    string6 = "en";
                    object = at(stringArray3, j);
                  }
                } else {
                  string6 = "en";
                  object = at(stringArray3, j);
                }
                bl = langStringValidator.compare$SSO(string5, string6, null);
                if (bl) {
                  n3 = bl3 ? (string4 === object ? 1 : 0) : javaEqualsIgnoreCase(string4, object) ? 1 : 0;
                }
                if (n3 === 0) continue;
                const bl5 = vector2.elementAt(j);
                if (!bl5) {
                  vector2.set(j, true);
                  continue;
                }
                n3 = 0;
              }
              if (n3 !== 0) continue;
              bl = false;
            }
          }
          break;
        }
        bl = false;
        break;
      }
      case 3: {
        let bl6 = false;
        if (vector !== null) {
          for (let i = 0; i < vector.size(); ++i) {
            const dMDelimiter = vector.elementAt(i) as DMDelimiter;
            if (!(deref(deref(dMDelimiter.mDescription).mName) === "case_matters") || dMDelimiter.mValue === null) continue;
            bl6 = true;
          }
        }
        if (bl6) {
          bl = deref(string) === string2;
          break;
        }
        bl = javaEqualsIgnoreCase(string, string2);
        break;
      }
      case 4: {
        bl = uRIValidator.compare$SSO(string, string2, null);
        break;
      }
      case 5: {
        let stringArray: string[];
        if (this.mAllowEmpty$$InteractionValidator && (javaTrim(deref(string)) === "" || javaTrim(deref(string2)) === "")) {
          bl = javaTrim(string!) === javaTrim(deref(string2));
          break;
        }
        const stringArray4 = javaSplit(string, string3);
        if (stringArray4.length === (stringArray = javaSplit(string2, string3)).length) {
          let n4: number;
          const vector3 = new JavaVector<boolean>();
          for (n4 = 0; n4 < stringArray4.length; ++n4) {
            vector3.add(false);
          }
          n4 = 0;
          for (let i = 0; i < stringArray4.length && bl; ++i) {
            n = at(stringArray4, i).indexOf("[.]");
            const string7 = javaSubstring(at(stringArray4, i), 0, n);
            const string8 = javaSubstring(at(stringArray4, i), n + 3, at(stringArray4, i).length);
            n4 = 0;
            for (let j = 0; j < stringArray.length && n4 === 0; ++j) {
              n = at(stringArray, i).indexOf("[.]");
              const string9 = javaSubstring(at(stringArray, i), 0, n);
              const string10 = javaSubstring(at(stringArray, i), n + 3, at(stringArray, i).length);
              n4 = uRIValidator.compare$SSO(string7, string9, null) ? 1 : 0;
              if (n4 !== 0) {
                n4 = uRIValidator.compare$SSO(string8, string10, null) ? 1 : 0;
              }
              if (n4 === 0) continue;
              const bl7 = vector3.elementAt(j);
              if (!bl7) {
                vector3.set(j, true);
                continue;
              }
              n4 = 0;
            }
            if (n4 !== 0) continue;
            bl = false;
          }
          break;
        }
        bl = false;
        break;
      }
      case 6: {
        if (this.mAllowEmpty$$InteractionValidator && (javaTrim(deref(string)) === "" || javaTrim(deref(string2)) === "")) {
          bl = javaTrim(string!) === javaTrim(deref(string2));
          break;
        }
        const stringArray = javaSplit(string, string3);
        const stringArray5 = javaSplit(string2, string3);
        let bl8 = true;
        if (stringArray.length === stringArray5.length) {
          let n5: number;
          if (vector !== null) {
            for (n5 = 0; n5 < vector.size(); ++n5) {
              const dMDelimiter = vector.elementAt(n5) as DMDelimiter;
              if (!(deref(deref(dMDelimiter.mDescription).mName) === "order_matters") || dMDelimiter.mValue === null) continue;
              bl8 = false;
            }
          }
          if (bl8) {
            for (n5 = 0; n5 < stringArray.length && bl; ++n5) {
              bl = at(stringArray, n5) === at(stringArray5, n5);
            }
          } else {
            let n6: number;
            const vector4 = new JavaVector<boolean>();
            for (n6 = 0; n6 < stringArray.length; ++n6) {
              vector4.add(false);
            }
            n6 = 0;
            for (let i = 0; i < stringArray.length && bl; ++i) {
              n6 = 0;
              for (let j = 0; j < stringArray5.length && n6 === 0; ++j) {
                n6 = at(stringArray, i) === at(stringArray5, j) ? 1 : 0;
                if (n6 === 0) continue;
                const bl9 = vector4.elementAt(j);
                if (!bl9) {
                  vector4.set(j, true);
                  continue;
                }
                n6 = 0;
              }
              if (n6 !== 0) continue;
              bl = false;
            }
          }
          break;
        }
        bl = false;
        break;
      }
      case 7: {
        const stringArray = javaSplit(string, string3);
        const stringArray6 = javaSplit(string2, string3);
        if (stringArray.length === stringArray6.length) {
          for (let i = 0; i < stringArray.length && bl; ++i) {
            bl = uRIValidator.compare$SSO(at(stringArray, i), at(stringArray6, i), null);
          }
          break;
        }
        bl = false;
        break;
      }
      case 8: {
        if (deref(this.mElement) === "cmi.interactions.n.correct_responses.n.pattern") {
          let string11: string | null = null;
          let string12: string | null = null;
          let string13: string | null = null;
          let string14: string | null = null;
          n = deref(string).indexOf("[:]");
          if (n !== -1) {
            string11 = javaSubstring(string!, 0, n);
            string12 = javaSubstring(string!, n + 3);
          }
          if ((n = deref(string2).indexOf("[:]")) !== -1) {
            string13 = javaSubstring(string2!, 0, n);
            string14 = javaSubstring(string2!, n + 3);
          }
          if (javaTrim(deref(string11)).length > 0 || javaTrim(deref(string13)).length > 0) {
            bl = realRangeValidator.compare$SSO(string11, string13, null);
          }
          if (!bl || (javaTrim(deref(string12)).length <= 0 && javaTrim(deref(string14)).length <= 0)) break;
          bl = realRangeValidator.compare$SSO(string12, string14, null);
          break;
        }
        bl = realRangeValidator.compare$SSO(string, string2, null);
        break;
      }
    }
    return bl;
  }

  // @port java:org.adl.datamodels.datatypes.InteractionValidator#validate(Ljava/lang/String;)I
  validate(string: string | null): number {
    let n = 0;
    if (string === null) {
      return 9001;
    }
    const realRangeValidator = RealRangeValidator.new$();
    const langStringValidator = LangStringValidator.new$();
    const sPMRangeValidator = SPMRangeValidator.new$I(250);
    const sPMRangeValidator2 = SPMRangeValidator.new$I(4000);
    const uRIValidator = URIValidator.new$IS(250, "short_identifier_type");
    const string2 = "\\[,\\]";
    let string3: string | null = null;
    let n2 = -1;
    let n3 = 0;
    block2: switch (this.mInteractionType) {
      case 1: {
        if (string.length === 0) break;
        const string4 = javaTrim(string);
        n2 = string4.lastIndexOf("[,]");
        if (n2 !== -1 && n2 === string4.length - 3) {
          n = 406;
          break;
        }
        const stringArray = javaSplit(string, string2);
        if (stringArray.length > 36) {
          string3 = Messages.getString$SS("InteractionValidator.0", this.mElement);
          DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(1, string3));
        }
        const hashSet = JavaHashSet.new$();
        let bl = false;
        for (let i = 0; i < stringArray.length; ++i) {
          if (javaTrim(at(stringArray, i)) === "") {
            n = 406;
            break block2;
          }
          n3 = uRIValidator.validate(at(stringArray, i));
          if (n3 === 9002) {
            string3 = Messages.getString$SSI("InteractionValidator.39", this.mElement, i);
            DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(1, string3));
          }
          if (n3 === 0 || n3 === 9002) {
            bl = hashSet.add(at(stringArray, i));
            if (bl) continue;
            n = 406;
            break block2;
          }
          n = n3;
          break block2;
        }
        break;
      }
      case 2: {
        const stringArray = javaSplit(string, string2);
        if (stringArray.length > 10) {
          string3 = Messages.getString$SS("InteractionValidator.41", this.mElement);
          DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(1, string3));
        }
        for (let i = 0; i < stringArray.length; ++i) {
          let string5: string | null = null;
          let string6: string | null = null;
          if (at(stringArray, i).startsWith("{lang=")) {
            n2 = at(stringArray, i).indexOf("}");
            if (n2 !== -1) {
              string5 = javaSubstring(at(stringArray, i), n2 + 1);
              string6 = javaSubstring(at(stringArray, i), 6, n2);
              n3 = langStringValidator.validate(string6);
              if (n3 === 9002) {
                string3 = Messages.getString$SSI("InteractionValidator.43", this.mElement, i);
                DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(1, string3));
              } else if (n3 !== 0) {
                n = n3;
                break block2;
              }
            } else {
              string5 = at(stringArray, i);
            }
          } else {
            string5 = at(stringArray, i);
          }
          n3 = sPMRangeValidator.validate(string5);
          if (n3 === 9002) {
            string3 = Messages.getString$SSI("InteractionValidator.45", this.mElement, i);
            DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(1, string3));
            continue;
          }
          // Dead in the original: string5 is an array element or a substring, never null, and SPMRangeValidator.validate returns 9001 only for null and otherwise 0 or 9002. The original's `if (n3 == 0) continue; n = n3; break block2;` at the end of the loop body, the test inverted.
          /* node:coverage ignore next */
          if (n3 !== 0) { n = n3; break block2; }
        }
        break;
      }
      case 3: {
        n3 = sPMRangeValidator2.validate(string);
        if (n3 === 9002) {
          string3 = Messages.getString$SS("InteractionValidator.47", this.mElement);
          DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(1, string3));
          break;
        }
        // Dead in the original: string was checked for null on entry, and SPMRangeValidator.validate returns 9001 only for null and otherwise 0 or 9002. The original's `if (n3 == 0) break; n = n3; break;`, the test inverted.
        /* node:coverage ignore next */
        if (n3 !== 0) n = n3;
        break;
      }
      case 4: {
        n3 = uRIValidator.validate(string);
        if (n3 === 9002) {
          string3 = Messages.getString$SS("InteractionValidator.48", this.mElement);
          DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(1, string3));
          break;
        }
        if (n3 === 0) break;
        n = n3;
        break;
      }
      case 5: {
        let string7: string;
        if (!this.mAllowEmpty$$InteractionValidator) {
          if (javaTrim(string).length === 0) {
            n = 406;
            break;
          }
        } else if (javaTrim(string).length === 0) break;
        if ((n2 = (string7 = javaTrim(string)).lastIndexOf("[,]")) !== -1 && n2 === string7.length - 3) {
          n = 406;
          break;
        }
        const stringArray = javaSplit(string, string2);
        if (stringArray.length > 36) {
          string3 = Messages.getString$SS("InteractionValidator.50", this.mElement);
          DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(1, string3));
        }
        for (let i = 0; i < stringArray.length; ++i) {
          if (at(stringArray, i).length === 0) {
            n = 406;
            break block2;
          }
          n2 = at(stringArray, i).indexOf("[.]");
          if (n2 === -1) {
            n = 406;
            break block2;
          }
          const n4 = at(stringArray, i).indexOf("[.]", n2 + 2);
          if (n4 !== -1) {
            n = 406;
            break block2;
          }
          const string8 = javaSubstring(at(stringArray, i), 0, n2);
          const string9 = javaSubstring(at(stringArray, i), n2 + 3, at(stringArray, i).length);
          if (string8.length === 0 || string9.length === 0) {
            n = 406;
            break block2;
          }
          n3 = uRIValidator.validate(string9);
          if (n3 === 9002) {
            string3 = Messages.getString$SSI("InteractionValidator.53", this.mElement, i);
            DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(1, string3));
          }
          if (n3 !== 406) {
            n3 = uRIValidator.validate(string8);
            if (n3 === 9002) {
              string3 = Messages.getString$SSI("InteractionValidator.55", this.mElement, i);
              DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(1, string3));
            } else if (n3 !== 0) {
              n = n3;
            }
          } else {
            n = 406;
          }
          if (n === 406) break block2;
        }
        break;
      }
      case 6: {
        const string10 = javaTrim(string);
        n2 = string10.lastIndexOf("[,]");
        if (n2 !== -1 && n2 === string10.length - 3) {
          n = 406;
          break;
        }
        const stringArray = javaSplit(string, string2);
        if (stringArray.length > 125) {
          string3 = Messages.getString$SS("InteractionValidator.58", this.mElement);
          DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(1, string3));
        }
        for (let i = 0; i < stringArray.length; ++i) {
          if (at(stringArray, i).length === 0) {
            n = 406;
            break block2;
          }
          n2 = at(stringArray, i).indexOf("[.]");
          if (n2 === -1) {
            n = 406;
            break block2;
          }
          const n5 = at(stringArray, i).indexOf("[.]", n2 + 3);
          if (n5 !== -1) {
            n = 406;
            break block2;
          }
          const string11 = javaSubstring(at(stringArray, i), 0, n2);
          const string12 = javaSubstring(at(stringArray, i), n2 + 3, at(stringArray, i).length);
          if (string11.length === 0 && string12.length === 0) {
            n = 406;
            break block2;
          }
          if (string11.length > 0) {
            n3 = uRIValidator.validate(string11);
            if (n3 === 9002) {
              string3 = Messages.getString$SSI("InteractionValidator.61", this.mElement, i);
              DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(1, string3));
            } else if (n3 !== 0) {
              n = n3;
            }
          }
          if (n === 406) continue;
          n2 = string12.indexOf("[:]");
          if (n2 !== -1) {
            const n6 = string12.indexOf("[:]", n2 + 3);
            if (n6 !== -1) {
              n = 406;
              continue;
            }
            const string13 = javaSubstring(string12, 0, n2);
            const string14 = javaSubstring(string12, n2 + 3);
            try {
              let d: number | null = null;
              let d2: number | null = null;
              if (javaTrim(string13).length > 0) {
                d = parseJavaDouble(string13); // new Double(string13)
              }
              if (javaTrim(string14).length > 0) {
                d2 = parseJavaDouble(string14);
              }
              if (d === null || d2 === null || !(d > d2)) continue;
              n = 406;
            } catch ($e) {
              caught($e, "NumberFormatException");
              n = 406;
            }
            continue;
          }
          n3 = sPMRangeValidator.validate(string12);
          if (n3 === 9002) {
            string3 = Messages.getString$SSI("InteractionValidator.65", this.mElement, i);
            DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(1, string3));
            continue;
          }
          // Dead in the original: string12 is a substring, never null, and SPMRangeValidator.validate returns 9001 only for null and otherwise 0 or 9002. The original's `if (n3 == 0) continue; n = n3;` at the end of the loop body, the test inverted.
          /* node:coverage ignore next */
          if (n3 !== 0) n = n3;
        }
        break;
      }
      case 7: {
        const stringArray = javaSplit(string, string2);
        if (stringArray.length === 0) {
          n = 406;
          break;
        }
        if (string.lastIndexOf("[,]") === string.length - 3) {
          n = 406;
          break;
        }
        if (stringArray.length > 36) {
          string3 = Messages.getString$SS("InteractionValidator.68", this.mElement);
          DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(1, string3));
        }
        if (stringArray.length !== 1 || at(stringArray, 0).length !== 0) {
          for (let i = 0; i < stringArray.length; ++i) {
            n3 = uRIValidator.validate(at(stringArray, i));
            if (n3 === 9002) {
              string3 = Messages.getString$SSI("InteractionValidator.69", this.mElement, i);
              DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(1, string3));
              continue;
            }
            if (n3 === 0) continue;
            n = n3;
          }
          break;
        }
        n = 406;
        break;
      }
      case 8: {
        if (deref(this.mElement) === "cmi.interactions.n.correct_responses.n.pattern") {
          n2 = string.indexOf("[:]");
          if (n2 !== -1) {
            const n7 = string.indexOf("[:]", n2 + 3);
            if (n7 !== -1) {
              n = 406;
              break;
            }
            const string15 = javaSubstring(string, 0, n2);
            const string16 = javaSubstring(string, n2 + 3);
            try {
              let d: number | null = null;
              let d3: number | null = null;
              if (javaTrim(string15).length > 0) {
                d = parseJavaDouble(string15); // new Double(string15)
              }
              if (javaTrim(string16).length > 0) {
                d3 = parseJavaDouble(string16);
              }
              if (d === null || d3 === null || !(d > d3)) break;
              n = 406;
            } catch ($e) {
              caught($e, "NumberFormatException");
              n = 406;
            }
            break;
          }
          n = 406;
          break;
        }
        n = realRangeValidator.validate(string);
        break;
      }
      case 9: {
        n = 9001;
        break;
      }
      default: {
        n = 9001;
      }
    }
    void string3; // the last message text is not read again, as in the original
    return n;
  }
}

registerClass(InteractionValidator);
