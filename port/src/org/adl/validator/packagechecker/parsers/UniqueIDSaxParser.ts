// @port java:org.adl.validator.packagechecker.parsers.UniqueIDSaxParser
// Translated from port/decompiled/cfr/adlvalidator/org/adl/validator/packagechecker/parsers/UniqueIDSaxParser.java
// (Vineflower agrees apart from local names and layout). Finds the identifiers a manifest gives more than once. Only
// SchematronValidationDOMParser uses it.
//
// Kept as the original has them:
// - getIdentiferList and getIDList give the repeated values, not all of them, and a value once for each repeat.
// - Nothing is looked at unless the file's name holds "imsmanifest.xml", in lower case.
// - Identifiers of manifests, organizations, items and resources share one list; a sequencing element's ID has its own.
//   The attribute is found by its qualified name, so one with a prefix is not.
import { registerClass } from "../../../../../java/classes.ts";
import { JavaArrayList } from "../../../../../java/collections.ts";
import { deref } from "../../../../../java/runtime.ts";
import type { JavaSaxAttributes } from "../../../../../java/sax.ts";
import type { ValidatorMessage } from "../../util/ValidatorMessage.ts";
import { ValidatorSaxParser } from "./ValidatorSaxParser.ts";

export class UniqueIDSaxParser extends ValidatorSaxParser {
  static override readonly $javaName: string = "org.adl.validator.packagechecker.parsers.UniqueIDSaxParser";

  // @port java:org.adl.validator.packagechecker.parsers.UniqueIDSaxParser#mIdentiferList:Ljava/util/List;
  private mIdentiferList: JavaArrayList<string> = JavaArrayList.new$<string>();
  // @port java:org.adl.validator.packagechecker.parsers.UniqueIDSaxParser#mIDList:Ljava/util/List;
  private mIDList: JavaArrayList<string> = JavaArrayList.new$<string>();
  // @port java:org.adl.validator.packagechecker.parsers.UniqueIDSaxParser#mIdentifierDoubles:Ljava/util/List;
  private mIdentifierDoubles: JavaArrayList<string> = JavaArrayList.new$<string>();
  // @port java:org.adl.validator.packagechecker.parsers.UniqueIDSaxParser#mIDDoubles:Ljava/util/List;
  private mIDDoubles: JavaArrayList<string> = JavaArrayList.new$<string>();

  // @port java:org.adl.validator.packagechecker.parsers.UniqueIDSaxParser#<init>()V
  protected override init$(): void {
    super.init$(); // then the field initializers above
    this.mParseSuccess = true;
    this.mParseMessages = JavaArrayList.new$<ValidatorMessage | null>();
    this.configureParser();
  }
  static override new$(): UniqueIDSaxParser {
    const o = new UniqueIDSaxParser();
    o.init$();
    return o;
  }

  // @port java:org.adl.validator.packagechecker.parsers.UniqueIDSaxParser#startElement(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Lorg/xml/sax/Attributes;)V
  override startElement(string: string | null, string2: string | null, _string3: string | null, attributes: JavaSaxAttributes | null): void {
    const bl = deref(this.mFileName).indexOf("imsmanifest.xml") !== -1;
    let string4: string | null = "";
    if (bl) {
      if ((deref(string2) === "manifest" && deref(string) === UniqueIDSaxParser.IMSCP) || (string2 === "organization" && deref(string) === UniqueIDSaxParser.IMSCP) || (string2 === "item" && deref(string) === UniqueIDSaxParser.IMSCP) || (string2 === "resource" && deref(string) === UniqueIDSaxParser.IMSCP)) {
        string4 = deref(attributes).getValue$S("identifier");
        if (string4 !== null) {
          if (this.mIdentiferList.contains(string4)) {
            this.mIdentifierDoubles.add(string4);
          } else {
            this.mIdentiferList.add(string4);
          }
          string4 = null;
        }
      } else if (string2 === "sequencing" && deref(string) === UniqueIDSaxParser.IMSSS && (string4 = deref(attributes).getValue$S("ID")) !== null) {
        if (this.mIDList.contains(string4)) {
          this.mIDDoubles.add(string4);
        } else {
          this.mIDList.add(string4);
        }
        string4 = null;
      }
    }
  }

  // @port java:org.adl.validator.packagechecker.parsers.UniqueIDSaxParser#getIdentiferList()Ljava/util/List;
  getIdentiferList(): JavaArrayList<string> {
    return this.mIdentifierDoubles;
  }

  // @port java:org.adl.validator.packagechecker.parsers.UniqueIDSaxParser#getIDList()Ljava/util/List;
  getIDList(): JavaArrayList<string> {
    return this.mIDDoubles;
  }
}

registerClass(UniqueIDSaxParser);
