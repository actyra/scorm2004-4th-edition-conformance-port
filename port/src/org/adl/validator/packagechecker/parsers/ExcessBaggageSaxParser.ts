// @port java:org.adl.validator.packagechecker.parsers.ExcessBaggageSaxParser
// Translated from port/decompiled/cfr/adlvalidator/org/adl/validator/packagechecker/parsers/ExcessBaggageSaxParser.java
// (Vineflower agrees apart from local names and layout). Collects, from a manifest, the files it names, for the checker
// that looks for files it does not name.
//
// Kept as the original has them, each unlike ResourceHrefSaxParser:
// - A manifest inside the manifest counts too, and its start clears every xml:base: the outer manifest's resources after
//   it have lost theirs.
// - What follows "?" or "#" stays on a resource's href, so the file it names is not found among the package's.
// - href is found by its local name, so one with a prefix counts.
import { stringFromChars } from "../../../../../java/chars.ts";
import { registerClass } from "../../../../../java/classes.ts";
import { JavaArrayList, JavaLinkedHashSet } from "../../../../../java/collections.ts";
import { aset, at, deref } from "../../../../../java/runtime.ts";
import type { JavaSaxAttributes } from "../../../../../java/sax.ts";
import type { ValidatorMessage } from "../../util/ValidatorMessage.ts";
import { ValidatorSaxParser } from "./ValidatorSaxParser.ts";

export class ExcessBaggageSaxParser extends ValidatorSaxParser {
  static override readonly $javaName: string = "org.adl.validator.packagechecker.parsers.ExcessBaggageSaxParser";

  // @port java:org.adl.validator.packagechecker.parsers.ExcessBaggageSaxParser#mCurrentElement:Ljava/lang/String;
  protected mCurrentElement$$ExcessBaggageSaxParser: string | null = null;
  // @port java:org.adl.validator.packagechecker.parsers.ExcessBaggageSaxParser#mCharData:Ljava/lang/String;
  private mCharData$$ExcessBaggageSaxParser: string = "";
  // @port java:org.adl.validator.packagechecker.parsers.ExcessBaggageSaxParser#mFileHrefs:Ljava/util/Set;
  private mFileHrefs$$ExcessBaggageSaxParser: JavaLinkedHashSet | null = null;
  // @port java:org.adl.validator.packagechecker.parsers.ExcessBaggageSaxParser#mXMLBase:[Ljava/lang/String;
  private mXMLBase$$ExcessBaggageSaxParser: (string | null)[] | null = null;

  // @port java:org.adl.validator.packagechecker.parsers.ExcessBaggageSaxParser#<init>()V
  protected override init$(): void {
    super.init$();
    this.mParseSuccess = true;
    this.mParseMessages = JavaArrayList.new$<ValidatorMessage | null>();
    this.mCurrentElement$$ExcessBaggageSaxParser = "";
    this.configureParser();
    this.mXMLBase$$ExcessBaggageSaxParser = ["", "", ""];
    this.mCharData$$ExcessBaggageSaxParser = "";
    this.mFileHrefs$$ExcessBaggageSaxParser = JavaLinkedHashSet.new$();
  }
  static override new$(): ExcessBaggageSaxParser {
    const o = new ExcessBaggageSaxParser();
    o.init$();
    return o;
  }

  // @port java:org.adl.validator.packagechecker.parsers.ExcessBaggageSaxParser#startElement(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Lorg/xml/sax/Attributes;)V
  override startElement(string: string | null, string2: string | null, _string3: string | null, attributes: JavaSaxAttributes | null): void {
    const { MANIFEST, RESOURCES, RESOURCE, LOCATION, FILE, HREF, IMSCP, ADLCP, XML } = ExcessBaggageSaxParser;
    let string4: string | null;
    this.mCurrentElement$$ExcessBaggageSaxParser = deref(string2) === LOCATION && deref(string) === ADLCP ? "adlcp:location" : string2;
    if (string2 === MANIFEST && deref(string) === IMSCP) {
      aset(this.mXMLBase$$ExcessBaggageSaxParser, 0, "");
      aset(this.mXMLBase$$ExcessBaggageSaxParser, 1, "");
      aset(this.mXMLBase$$ExcessBaggageSaxParser, 2, "");
    }
    if ((string2 === MANIFEST && deref(string) === IMSCP) || (string2 === RESOURCES && deref(string) === IMSCP) || (string2 === RESOURCE && deref(string) === IMSCP)) {
      string4 = "";
      aset(this.mXMLBase$$ExcessBaggageSaxParser, 2, "");
      if (attributes !== null) {
        const n = attributes.getLength();
        for (let i = 0; i < n; ++i) {
          if (deref(attributes.getLocalName(i)) !== "base" || deref(attributes.getURI(i)) !== XML) continue;
          string4 = attributes.getValue(i);
          if (string2 === MANIFEST) {
            aset(this.mXMLBase$$ExcessBaggageSaxParser, 0, string4);
          } else if (string2 === RESOURCES) {
            aset(this.mXMLBase$$ExcessBaggageSaxParser, 1, string4);
          } else if (string2 === RESOURCE) {
            aset(this.mXMLBase$$ExcessBaggageSaxParser, 2, string4);
          }
          string4 = "";
        }
      }
    }
    if (string2 === RESOURCE && deref(string) === IMSCP && attributes !== null) {
      const n = attributes.getLength();
      for (let i = 0; i < n; ++i) {
        if (deref(attributes.getLocalName(i)) !== HREF) continue;
        const string5 = "" + at(this.mXMLBase$$ExcessBaggageSaxParser, 0) + at(this.mXMLBase$$ExcessBaggageSaxParser, 1) + at(this.mXMLBase$$ExcessBaggageSaxParser, 2) + attributes.getValue(i);
        deref(this.mFileHrefs$$ExcessBaggageSaxParser).add(string5);
      }
    }
    string4 = "";
    if (string2 === FILE && deref(string) === IMSCP && attributes !== null) {
      const n = attributes.getLength();
      for (let i = 0; i < n; ++i) {
        if (deref(attributes.getLocalName(i)) !== HREF) continue;
        string4 = "" + at(this.mXMLBase$$ExcessBaggageSaxParser, 0) + at(this.mXMLBase$$ExcessBaggageSaxParser, 1) + at(this.mXMLBase$$ExcessBaggageSaxParser, 2) + attributes.getValue(i);
        deref(this.mFileHrefs$$ExcessBaggageSaxParser).add(string4);
      }
    }
  }

  // @port java:org.adl.validator.packagechecker.parsers.ExcessBaggageSaxParser#endElement(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)V
  override endElement(_string: string | null, _string2: string | null, _string3: string | null): void {
    this.mCurrentElement$$ExcessBaggageSaxParser = "";
    if (this.mCharData$$ExcessBaggageSaxParser !== "") {
      this.mCharData$$ExcessBaggageSaxParser = "" + at(this.mXMLBase$$ExcessBaggageSaxParser, 0) + at(this.mXMLBase$$ExcessBaggageSaxParser, 1) + at(this.mXMLBase$$ExcessBaggageSaxParser, 2) + this.mCharData$$ExcessBaggageSaxParser;
      deref(this.mFileHrefs$$ExcessBaggageSaxParser).add(this.mCharData$$ExcessBaggageSaxParser);
      this.mCharData$$ExcessBaggageSaxParser = "";
    }
  }

  // @port java:org.adl.validator.packagechecker.parsers.ExcessBaggageSaxParser#characters([CII)V
  override characters(cArray: Uint16Array | null, n: number, n2: number): void {
    if (deref(this.mCurrentElement$$ExcessBaggageSaxParser) === "adlcp:location") {
      this.mCharData$$ExcessBaggageSaxParser = this.mCharData$$ExcessBaggageSaxParser + stringFromChars(cArray, n, n2);
    }
  }

  // @port java:org.adl.validator.packagechecker.parsers.ExcessBaggageSaxParser#getFileHrefs()Ljava/util/Set;
  getFileHrefs(): JavaLinkedHashSet {
    return deref(this.mFileHrefs$$ExcessBaggageSaxParser);
  }
}

registerClass(ExcessBaggageSaxParser);
