// @port java:org.adl.datamodels.datatypes.VocabularyValidator
// Translated from port/decompiled/cfr/cmidatamodel/org/adl/datamodels/datatypes/VocabularyValidator.java.
// implements java.io.Serializable: a marker interface with no members.
import { DMTypeValidator } from "../DMTypeValidator.ts";
import { at } from "../../../../java/runtime.ts";
import { registerClass } from "../../../../java/classes.ts";

export class VocabularyValidator extends DMTypeValidator {
  static override readonly $javaName: string = "org.adl.datamodels.datatypes.VocabularyValidator";

  // @port java:org.adl.datamodels.datatypes.VocabularyValidator#mVocabList:[Ljava/lang/String;
  // Package-private in Java, so not `private` here.
  mVocabList$$VocabularyValidator: (string | null)[] | null = null;

  // @port java:org.adl.datamodels.datatypes.VocabularyValidator#<init>([Ljava/lang/String;)V
  protected init$AS(stringArray: (string | null)[] | null): void {
    super.init$();
    this.mVocabList$$VocabularyValidator = null;
    this.mVocabList$$VocabularyValidator = stringArray;
  }
  static new$AS(stringArray: (string | null)[] | null): VocabularyValidator {
    const o = new VocabularyValidator();
    o.init$AS(stringArray);
    return o;
  }

  // @port java:org.adl.datamodels.datatypes.VocabularyValidator#validate(Ljava/lang/String;)I
  validate(string: string | null): number {
    let n = 406;
    if (this.mVocabList$$VocabularyValidator !== null) {
      for (let i = 0; i < this.mVocabList$$VocabularyValidator.length; ++i) {
        const string2 = at(this.mVocabList$$VocabularyValidator, i);
        if (string2 === null || !(string2 === string)) continue;
        n = 0;
        break;
      }
    } else {
      n = 9001;
    }
    return n;
  }
}

registerClass(VocabularyValidator);
