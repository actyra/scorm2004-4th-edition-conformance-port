// @port java:org.adl.validator.packagechecker.parsers.RequiredFilesSaxParser
// Translated from port/decompiled/cfr/adlvalidator/org/adl/validator/packagechecker/parsers/RequiredFilesSaxParser.java
// (Vineflower agrees apart from local names and layout). Collects, from a manifest or a metadata file, what says which
// schema files it needs: the namespaces it uses, its schema locations, and the metadata files it names in
// adlcp:location.
//
// Kept as the original has them:
// - The namespaces are those of elements and of attributes with a prefix; one only declared is not among them.
// - The attribute looked for is xsi:noSchemaLocation. XML Schema's is xsi:noNamespaceSchemaLocation, which is ignored.
// - Two or more spaces in a schema location become one only between two word characters: after a namespace that ends in
//   "/" they stay, and the pairs read from it are then wrong.
// - A metadata file is named by an element with the qualified name "adlcp:location", whatever its namespace, or
//   "location" in ADLCP's, whose parent's qualified name is "metadata". Its text is kept until any element ends.
// - xml:base is joined to the name as text: manifest's, resources' and the current resource's. A resource's is cleared
//   at the next resource, not at its end.
import { stringFromChars } from "../../../../../java/chars.ts";
import { registerClass } from "../../../../../java/classes.ts";
import { JavaArrayList, JavaHashSet } from "../../../../../java/collections.ts";
import { javaReplaceAll } from "../../../../../java/regex.ts";
import { aset, at, deref, javaTrim } from "../../../../../java/runtime.ts";
import type { JavaSaxAttributes } from "../../../../../java/sax.ts";
import type { ValidatorMessage } from "../../util/ValidatorMessage.ts";
import { ValidatorSaxParser } from "./ValidatorSaxParser.ts";

export class RequiredFilesSaxParser extends ValidatorSaxParser {
  static override readonly $javaName: string = "org.adl.validator.packagechecker.parsers.RequiredFilesSaxParser";

  // @port java:org.adl.validator.packagechecker.parsers.RequiredFilesSaxParser#mCurrentElement:Ljava/lang/String;
  protected mCurrentElement$$RequiredFilesSaxParser: string | null = null;
  // @port java:org.adl.validator.packagechecker.parsers.RequiredFilesSaxParser#mCurrentElementNS:Ljava/lang/String;
  protected mCurrentElementNS: string | null = null;
  // @port java:org.adl.validator.packagechecker.parsers.RequiredFilesSaxParser#mCharData:Ljava/lang/String;
  private mCharData$$RequiredFilesSaxParser: string = "";
  // @port java:org.adl.validator.packagechecker.parsers.RequiredFilesSaxParser#mNamespaceURIs:Ljava/util/Set;
  private mNamespaceURIs: JavaHashSet | null = null;
  // @port java:org.adl.validator.packagechecker.parsers.RequiredFilesSaxParser#mManifestCount:I
  private mManifestCount$$RequiredFilesSaxParser: number = 0;
  // @port java:org.adl.validator.packagechecker.parsers.RequiredFilesSaxParser#mMetadataFiles:Ljava/util/Set;
  private mMetadataFiles: JavaHashSet | null = null;
  // @port java:org.adl.validator.packagechecker.parsers.RequiredFilesSaxParser#mSchemaLocation:Ljava/lang/String;
  private mSchemaLocation: string = "";
  // @port java:org.adl.validator.packagechecker.parsers.RequiredFilesSaxParser#mNoSchemaLocation:Ljava/lang/String;
  private mNoSchemaLocation: string = "";
  // @port java:org.adl.validator.packagechecker.parsers.RequiredFilesSaxParser#mXMLBase:[Ljava/lang/String;
  private mXMLBase$$RequiredFilesSaxParser: (string | null)[] | null = null;
  // @port java:org.adl.validator.packagechecker.parsers.RequiredFilesSaxParser#mElementList:Ljava/util/List;
  private mElementList: JavaArrayList<string | null> | null = null;

  // @port java:org.adl.validator.packagechecker.parsers.RequiredFilesSaxParser#<init>()V
  protected override init$(): void {
    super.init$();
    this.mParseSuccess = true;
    this.mParseMessages = JavaArrayList.new$<ValidatorMessage | null>();
    this.mMetadataFiles = JavaHashSet.new$();
    this.configureParser();
    this.mXMLBase$$RequiredFilesSaxParser = ["", "", ""];
    this.mElementList = JavaArrayList.new$<string | null>();
    this.mNamespaceURIs = JavaHashSet.new$();
    this.mSchemaLocation = "";
    this.mNoSchemaLocation = "";
    this.mCharData$$RequiredFilesSaxParser = "";
  }
  static override new$(): RequiredFilesSaxParser {
    const o = new RequiredFilesSaxParser();
    o.init$();
    return o;
  }

  // @port java:org.adl.validator.packagechecker.parsers.RequiredFilesSaxParser#getNamespaceURIs()Ljava/util/Set;
  getNamespaceURIs(): JavaHashSet {
    return deref(this.mNamespaceURIs);
  }

  // @port java:org.adl.validator.packagechecker.parsers.RequiredFilesSaxParser#getNoSchemaLocation()Ljava/lang/String;
  getNoSchemaLocation(): string {
    return javaTrim(javaReplaceAll(this.mNoSchemaLocation, "\\b\\s{2,}\\b", " "));
  }

  // @port java:org.adl.validator.packagechecker.parsers.RequiredFilesSaxParser#getSchemaLocation()Ljava/lang/String;
  getSchemaLocation(): string {
    return javaTrim(javaReplaceAll(this.mSchemaLocation, "\\b\\s{2,}\\b", " "));
  }

  // @port java:org.adl.validator.packagechecker.parsers.RequiredFilesSaxParser#getMetadataFiles()Ljava/util/Set;
  getMetadataFiles(): JavaHashSet {
    return deref(this.mMetadataFiles);
  }

  // @port java:org.adl.validator.packagechecker.parsers.RequiredFilesSaxParser#startElement(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Lorg/xml/sax/Attributes;)V
  override startElement(string: string | null, string2: string | null, string3: string | null, attributes: JavaSaxAttributes | null): void {
    const { MANIFEST, RESOURCES, RESOURCE, IMSCP, XML, XSI } = RequiredFilesSaxParser;
    deref(this.mElementList).add(string3);
    this.mCurrentElement$$RequiredFilesSaxParser = string3;
    this.mCurrentElementNS = string;
    if (deref(string2) === MANIFEST && deref(string) === IMSCP) {
      ++this.mManifestCount$$RequiredFilesSaxParser;
    }
    let string4: string | null = "";
    if (deref(string) !== "" && string !== XSI) {
      deref(this.mNamespaceURIs).add(string);
    }
    if (string2 === RESOURCE && string === IMSCP && this.mManifestCount$$RequiredFilesSaxParser <= 1) {
      aset(this.mXMLBase$$RequiredFilesSaxParser, 2, "");
    }
    if (attributes !== null) {
      const n = attributes.getLength();
      for (let i = 0; i < n; ++i) {
        if (deref(attributes.getLocalName(i)) === "base" && deref(attributes.getURI(i)) === XML) {
          string4 = attributes.getValue(i);
          if (string2 === MANIFEST && string === IMSCP && this.mManifestCount$$RequiredFilesSaxParser <= 1) {
            aset(this.mXMLBase$$RequiredFilesSaxParser, 0, string4);
          } else if (string2 === RESOURCES && string === IMSCP && this.mManifestCount$$RequiredFilesSaxParser <= 1) {
            aset(this.mXMLBase$$RequiredFilesSaxParser, 1, string4);
          } else if (string2 === RESOURCE && string === IMSCP && this.mManifestCount$$RequiredFilesSaxParser <= 1) {
            aset(this.mXMLBase$$RequiredFilesSaxParser, 2, string4);
          }
          string4 = "";
        }
        if (deref(attributes.getLocalName(i)) === "schemaLocation" && deref(attributes.getURI(i)) === XSI) {
          this.mSchemaLocation = this.mSchemaLocation + attributes.getValue(i) + " ";
        }
        if (deref(attributes.getLocalName(i)) === "noSchemaLocation" && deref(attributes.getURI(i)) === XSI) {
          this.mNoSchemaLocation = this.mNoSchemaLocation + attributes.getValue(i) + " ";
        }
        if (deref(attributes.getURI(i)) === "" || deref(attributes.getURI(i)) === "http://www.w3.org/2001/XMLSchema-instance" || deref(attributes.getURI(i)) === "http://www.w3.org/XML/1998/namespace") continue;
        deref(this.mNamespaceURIs).add(attributes.getURI(i));
      }
    }
  }

  // @port java:org.adl.validator.packagechecker.parsers.RequiredFilesSaxParser#endElement(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)V
  override endElement(_string: string | null, _string2: string | null, _string3: string | null): void {
    deref(this.mElementList).remove$I(deref(this.mElementList).size() - 1);
    this.mCurrentElement$$RequiredFilesSaxParser = "";
    if (this.mCharData$$RequiredFilesSaxParser !== "") {
      this.mCharData$$RequiredFilesSaxParser = "" + at(this.mXMLBase$$RequiredFilesSaxParser, 0) + at(this.mXMLBase$$RequiredFilesSaxParser, 1) + at(this.mXMLBase$$RequiredFilesSaxParser, 2) + this.mCharData$$RequiredFilesSaxParser;
      deref(this.mMetadataFiles).add(this.mCharData$$RequiredFilesSaxParser);
      this.mCharData$$RequiredFilesSaxParser = "";
    }
  }

  // @port java:org.adl.validator.packagechecker.parsers.RequiredFilesSaxParser#characters([CII)V
  override characters(cArray: Uint16Array | null, n: number, n2: number): void {
    if (this.mManifestCount$$RequiredFilesSaxParser <= 1 && (deref(this.mCurrentElement$$RequiredFilesSaxParser) === "adlcp:location" || (this.mCurrentElement$$RequiredFilesSaxParser === RequiredFilesSaxParser.LOCATION && deref(this.mCurrentElementNS) === RequiredFilesSaxParser.ADLCP)) && deref(this.mElementList).size() > 1 && deref(deref(this.mElementList).get(deref(this.mElementList).size() - 2)) === "metadata") {
      this.mCharData$$RequiredFilesSaxParser = this.mCharData$$RequiredFilesSaxParser + stringFromChars(cArray, n, n2);
    }
  }
}

registerClass(RequiredFilesSaxParser);
