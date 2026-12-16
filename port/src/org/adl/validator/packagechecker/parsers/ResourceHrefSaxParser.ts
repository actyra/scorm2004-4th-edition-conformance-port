// @port java:org.adl.validator.packagechecker.parsers.ResourceHrefSaxParser
// Translated from port/decompiled/cfr/adlvalidator/org/adl/validator/packagechecker/parsers/ResourceHrefSaxParser.java
// (Vineflower agrees apart from local names and layout). Collects, from a manifest, the files it names: each resource's
// and each file's href, and the metadata files of adlcp:location.
//
// Kept as the original has them:
// - xml:base is joined to the name as text: manifest's, resources' and the current resource's. A resource's is cleared
//   at the next resource, manifest or resources, not at its end.
// - What follows "?" or "#" is taken off a resource's href only. An href that is nothing else ("?", "##") gives no parts,
//   and the ArrayIndexOutOfBoundsException leaves the parse.
// - href is found by its qualified name, so one with a prefix is not seen. Only the first manifest's files count.
// - adlcp:location counts wherever it is. Its text is kept until any element ends.
import { stringFromChars } from "../../../../../java/chars.ts";
import { registerClass } from "../../../../../java/classes.ts";
import { JavaArrayList, JavaLinkedHashSet } from "../../../../../java/collections.ts";
import { aset, at, deref } from "../../../../../java/runtime.ts";
import type { JavaSaxAttributes } from "../../../../../java/sax.ts";
import type { ValidatorMessage } from "../../util/ValidatorMessage.ts";
import { ParameterHandler } from "../../util/processor/ParameterHandler.ts";
import { SchemaHandler } from "../../util/processor/SchemaHandler.ts";
import { ValidatorSaxParser } from "./ValidatorSaxParser.ts";

export class ResourceHrefSaxParser extends ValidatorSaxParser {
  static override readonly $javaName: string = "org.adl.validator.packagechecker.parsers.ResourceHrefSaxParser";

  // @port java:org.adl.validator.packagechecker.parsers.ResourceHrefSaxParser#mCurrentElement:Ljava/lang/String;
  protected mCurrentElement$$ResourceHrefSaxParser: string | null = null;
  // @port java:org.adl.validator.packagechecker.parsers.ResourceHrefSaxParser#mCharData:Ljava/lang/String;
  private mCharData$$ResourceHrefSaxParser: string = "";
  // @port java:org.adl.validator.packagechecker.parsers.ResourceHrefSaxParser#mFileHrefs:Ljava/util/Set;
  private mFileHrefs$$ResourceHrefSaxParser: JavaLinkedHashSet | null = null;
  // @port java:org.adl.validator.packagechecker.parsers.ResourceHrefSaxParser#mResourceFileHrefs:Ljava/util/Set;
  private mResourceFileHrefs: JavaLinkedHashSet | null = null;
  // @port java:org.adl.validator.packagechecker.parsers.ResourceHrefSaxParser#mManifestCount:I
  private mManifestCount$$ResourceHrefSaxParser: number = 0;
  // @port java:org.adl.validator.packagechecker.parsers.ResourceHrefSaxParser#mXMLBase:[Ljava/lang/String;
  private mXMLBase$$ResourceHrefSaxParser: (string | null)[] | null = null;

  // @port java:org.adl.validator.packagechecker.parsers.ResourceHrefSaxParser#<init>()V
  protected override init$(): void {
    super.init$();
    this.mParseSuccess = true;
    this.mManifestCount$$ResourceHrefSaxParser = 0;
    this.mParseMessages = JavaArrayList.new$<ValidatorMessage | null>();
    this.mCurrentElement$$ResourceHrefSaxParser = "";
    this.configureParser();
    this.mXMLBase$$ResourceHrefSaxParser = ["", "", ""];
    this.mCharData$$ResourceHrefSaxParser = "";
    this.mFileHrefs$$ResourceHrefSaxParser = JavaLinkedHashSet.new$();
    this.mResourceFileHrefs = JavaLinkedHashSet.new$();
  }
  static override new$(): ResourceHrefSaxParser {
    const o = new ResourceHrefSaxParser();
    o.init$();
    return o;
  }

  // @port java:org.adl.validator.packagechecker.parsers.ResourceHrefSaxParser#startElement(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Lorg/xml/sax/Attributes;)V
  override startElement(string: string | null, string2: string | null, _string3: string | null, attributes: JavaSaxAttributes | null): void {
    const { MANIFEST, RESOURCES, RESOURCE, LOCATION, FILE, HREF, IMSCP, ADLCP, XML } = ResourceHrefSaxParser;
    this.mCurrentElement$$ResourceHrefSaxParser = deref(string2) === LOCATION && deref(string) === ADLCP ? "adlcp:location" : string2;
    if (SchemaHandler.isKnownNamespace(string)) {
      if (string2 === MANIFEST && deref(string) === IMSCP) {
        ++this.mManifestCount$$ResourceHrefSaxParser;
      }
      let string4: string | null = "";
      if (this.mManifestCount$$ResourceHrefSaxParser <= 1) {
        if ((string2 === MANIFEST && deref(string) === IMSCP) || (string2 === RESOURCES && deref(string) === IMSCP) || (string2 === RESOURCE && deref(string) === IMSCP)) {
          aset(this.mXMLBase$$ResourceHrefSaxParser, 2, "");
          if (attributes !== null) {
            const n = attributes.getLength();
            for (let i = 0; i < n; ++i) {
              if (deref(attributes.getLocalName(i)) !== "base" || deref(attributes.getURI(i)) !== XML) continue;
              string4 = attributes.getValue(i);
              if (string2 === MANIFEST && string === IMSCP) {
                aset(this.mXMLBase$$ResourceHrefSaxParser, 0, string4);
              } else if (string2 === RESOURCES && string === IMSCP) {
                aset(this.mXMLBase$$ResourceHrefSaxParser, 1, string4);
              } else if (string2 === RESOURCE && string === IMSCP) {
                aset(this.mXMLBase$$ResourceHrefSaxParser, 2, string4);
              }
              string4 = "";
            }
          }
        }
        if (string2 === RESOURCE && deref(string) === IMSCP && attributes !== null) {
          const n = attributes.getLength();
          for (let i = 0; i < n; ++i) {
            if (deref(attributes.getQName(i)) !== HREF) continue;
            let string5: string | null = "" + at(this.mXMLBase$$ResourceHrefSaxParser, 0) + at(this.mXMLBase$$ResourceHrefSaxParser, 1) + at(this.mXMLBase$$ResourceHrefSaxParser, 2) + attributes.getValue(i);
            string5 = ParameterHandler.removeParameters(string5);
            deref(this.mFileHrefs$$ResourceHrefSaxParser).add(string5);
            deref(this.mResourceFileHrefs).add(string5);
          }
        }
        let string6 = "";
        if (string2 === FILE && deref(string) === IMSCP && attributes !== null) {
          const n = attributes.getLength();
          for (let i = 0; i < n; ++i) {
            if (deref(attributes.getQName(i)) !== HREF) continue;
            string6 = "" + at(this.mXMLBase$$ResourceHrefSaxParser, 0) + at(this.mXMLBase$$ResourceHrefSaxParser, 1) + at(this.mXMLBase$$ResourceHrefSaxParser, 2) + attributes.getValue(i);
            deref(this.mFileHrefs$$ResourceHrefSaxParser).add(string6);
          }
        }
      }
    }
  }

  // @port java:org.adl.validator.packagechecker.parsers.ResourceHrefSaxParser#endElement(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)V
  override endElement(_string: string | null, _string2: string | null, _string3: string | null): void {
    this.mCurrentElement$$ResourceHrefSaxParser = "";
    if (this.mCharData$$ResourceHrefSaxParser !== "") {
      this.mCharData$$ResourceHrefSaxParser = "" + at(this.mXMLBase$$ResourceHrefSaxParser, 0) + at(this.mXMLBase$$ResourceHrefSaxParser, 1) + at(this.mXMLBase$$ResourceHrefSaxParser, 2) + this.mCharData$$ResourceHrefSaxParser;
      deref(this.mFileHrefs$$ResourceHrefSaxParser).add(this.mCharData$$ResourceHrefSaxParser);
      this.mCharData$$ResourceHrefSaxParser = "";
    }
  }

  // @port java:org.adl.validator.packagechecker.parsers.ResourceHrefSaxParser#characters([CII)V
  override characters(cArray: Uint16Array | null, n: number, n2: number): void {
    if (this.mManifestCount$$ResourceHrefSaxParser <= 1 && deref(this.mCurrentElement$$ResourceHrefSaxParser) === "adlcp:location") {
      this.mCharData$$ResourceHrefSaxParser = this.mCharData$$ResourceHrefSaxParser + stringFromChars(cArray, n, n2);
    }
  }

  // @port java:org.adl.validator.packagechecker.parsers.ResourceHrefSaxParser#getFileHrefs()Ljava/util/Set;
  getFileHrefs(): JavaLinkedHashSet {
    return deref(this.mFileHrefs$$ResourceHrefSaxParser);
  }

  // @port java:org.adl.validator.packagechecker.parsers.ResourceHrefSaxParser#getResourceFileHrefs()Ljava/util/Set;
  getResourceFileHrefs(): JavaLinkedHashSet {
    return deref(this.mResourceFileHrefs);
  }
}

registerClass(ResourceHrefSaxParser);
