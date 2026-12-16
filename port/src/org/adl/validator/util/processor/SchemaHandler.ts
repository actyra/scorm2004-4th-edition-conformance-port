// @port java:org.adl.validator.util.processor.SchemaHandler
// Translated from port/decompiled/cfr/adlvalidator/org/adl/validator/util/processor/SchemaHandler.java (Vineflower agrees
// apart from local names and layout), read beside the bytecode. Finds the schema files a manifest and its metadata files
// need: each namespace used is given the file its schemaLocation names, or else the one the suite knows for it.
//
// Kept as the original has them:
// - The lists pass through HashSets, so the order of the files, and of the messages about them, is the hash's.
// - Lists are texts joined with spaces and split again: a namespace or a file name with a space comes apart, and the
//   pairs after it are wrong, or end in an ArrayIndexOutOfBoundsException.
// - createRequiredFilesList and createSchemaValidationList read the manifest again at each call, adding the messages
//   again.
// - A schemaLocation with an odd number of entries gives no files at all for that document, and one message.
// - A namespace with no file in a schemaLocation is reported as an error even when the suite knows its file, unless the
//   document has no schemaLocation, which is a warning.
// - findExtensions looks only at the pairs found by then: a namespace with no file, and a metadata file's, is no
//   extension.
// - A list ends at the first number the bundle does not have. knownNamespaces has no 6, so its 7 to 9 (xml's, xsi's and
//   xmlns's) are never read.
// - noSchemaLocation is joined after a space. With no schemaLocation that space makes an empty first entry, so the pairs
//   are odd and it is reported as not well-formed.
// - isKnownNamespace is true of any part of the list of namespaces, "" and "http" among them.
import { registerClass } from "../../../../../java/classes.ts";
import { JavaArrayList, JavaHashSet } from "../../../../../java/collections.ts";
import { JavaFile } from "../../../../../java/io.ts";
import { getBundle, type PropertyResourceBundle } from "../../../../../java/properties.ts";
import { javaSplit } from "../../../../../java/regex.ts";
import { at, caught, deref, javaTrim } from "../../../../../java/runtime.ts";
import { RequiredFilesSaxParser } from "../../packagechecker/parsers/RequiredFilesSaxParser.ts";
import { ValidatorMessage } from "../ValidatorMessage.ts";
import { URIHandler } from "./URIHandler.ts";
import "../../../../../resources/bundles.ts";

export class SchemaHandler {
  static readonly $javaName: string = "org.adl.validator.util.processor.SchemaHandler";

  // @port java:org.adl.validator.util.processor.SchemaHandler#TWO:I
  private static readonly TWO: number = 2;
  // @port java:org.adl.validator.util.processor.SchemaHandler#STOP:Ljava/lang/String;
  private static readonly STOP: string = "STOP";
  // @port java:org.adl.validator.util.processor.SchemaHandler#BUNDLE_NAME:Ljava/lang/String;
  private static readonly BUNDLE_NAME: string = "org.adl.validator.properties.knownSchemas";
  // @port java:org.adl.validator.util.processor.SchemaHandler#RESOURCE_BUNDLE:Ljava/util/ResourceBundle;
  private static RESOURCE_BUNDLE: PropertyResourceBundle | null = null;
  // @port java:org.adl.validator.util.processor.SchemaHandler#NS_BUNDLE_NAME:Ljava/lang/String;
  private static readonly NS_BUNDLE_NAME: string = "org.adl.validator.properties.knownNamespaces";
  // @port java:org.adl.validator.util.processor.SchemaHandler#NS_RESOURCE_BUNDLE:Ljava/util/ResourceBundle;
  private static NS_RESOURCE_BUNDLE: PropertyResourceBundle | null = null;
  // @port java:org.adl.validator.util.processor.SchemaHandler#SPACE:Ljava/lang/String;
  private static readonly SPACE: string = " ";

  // @port java:org.adl.validator.util.processor.SchemaHandler#mParser:Lorg/adl/validator/packagechecker/parsers/RequiredFilesSaxParser;
  private mParser: RequiredFilesSaxParser | null = null;
  // @port java:org.adl.validator.util.processor.SchemaHandler#mFileName:Ljava/lang/String;
  private mFileName: string | null = null;
  // @port java:org.adl.validator.util.processor.SchemaHandler#mErrorMessages:Ljava/util/List;
  private mErrorMessages: JavaArrayList<ValidatorMessage | null> | null = null;
  // @port java:org.adl.validator.util.processor.SchemaHandler#mUriHandler:Lorg/adl/validator/util/processor/URIHandler;
  private mUriHandler: URIHandler | null = null;
  // @port java:org.adl.validator.util.processor.SchemaHandler#mIsExtensionsFound:Z
  private mIsExtensionsFound: boolean = false;

  // @port java:org.adl.validator.util.processor.SchemaHandler#<clinit>()V
  static $clinit(): void {
    SchemaHandler.RESOURCE_BUNDLE = getBundle("org.adl.validator.properties.knownSchemas");
    SchemaHandler.NS_RESOURCE_BUNDLE = getBundle("org.adl.validator.properties.knownNamespaces");
  }

  // @port java:org.adl.validator.util.processor.SchemaHandler#<init>(Ljava/lang/String;)V
  private init$S(string: string | null): void {
    // super(): java.lang.Object
    this.mFileName = string;
    this.mUriHandler = URIHandler.new$();
    this.mErrorMessages = JavaArrayList.new$<ValidatorMessage | null>();
    this.mIsExtensionsFound = false;
  }
  static new$S(string: string | null): SchemaHandler {
    const o = new SchemaHandler();
    o.init$S(string);
    return o;
  }

  // @port java:org.adl.validator.util.processor.SchemaHandler#createSchemaLocationList()Ljava/lang/String;
  createSchemaLocationList(): string {
    const mErrorMessages = deref(this.mErrorMessages);
    const hashSet = JavaHashSet.new$();
    let string2 = "";
    const string3 = new JavaFile(this.mFileName).getParent();
    this.mParser = RequiredFilesSaxParser.new$();
    const bl = this.mParser.performParse(this.mFileName);
    if (!bl) {
      mErrorMessages.add(ValidatorMessage.new$IS(3, "An error occurred during imsmanifest.xml parsing"));
      mErrorMessages.addAll(this.mParser.getParseMessages());
      return this.setToString(hashSet);
    }
    const set = this.mParser.getNamespaceURIs();
    string2 = this.mParser.getSchemaLocation();
    const set2 = this.mParser.getMetadataFiles();
    if (this.mParser.getNoSchemaLocation() !== "") {
      string2 = string2 + " " + this.mParser.getNoSchemaLocation();
    }
    const separators = JavaFile.separator + JavaFile.separator;
    const string = at(javaSplit(this.mFileName, separators), javaSplit(this.mFileName, separators).length - 1);
    const stringArray = javaSplit(this.assembleValidationList(string, this.setToString(set), string2), " ");
    if (stringArray.length >= 2) {
      let string4 = "";
      for (let i = 0; i < stringArray.length; i += 2) {
        string4 = at(stringArray, i + 1);
        string4 = deref(this.mUriHandler).escapeDirectories(string4);
        const n = deref(this.mUriHandler).wasRootExceeded();
        if (n > 0) {
          mErrorMessages.add(ValidatorMessage.new$IS(3, "The schemaLocation value [" + string4 + "] is located above the package root"));
        }
        hashSet.add(stringArray[i] + " " + string4);
      }
    }
    this.mIsExtensionsFound = this.findExtensions(hashSet);
    // The original tests set2 for null here, which the parser's constructor rules out, and makes a parser it does not use.
    const iterator = set2.iterator();
    while (iterator.hasNext()) {
      const requiredFilesSaxParser = RequiredFilesSaxParser.new$();
      let string4 = "";
      const string5 = deref(iterator.next());
      let string6 = new JavaFile(string5).getParent();
      string6 = string6 === null ? "" : string6 + "/";
      this.mUriHandler = URIHandler.new$();
      let string7: string | null = string3 + JavaFile.separator + string5;
      string7 = this.mUriHandler.escapeDirectories(string7);
      string7 = URIHandler.decode(string7, "UTF-16");
      const bl2 = this.mUriHandler.wasRootExceeded() > 0;
      const file = new JavaFile(string7);
      const bl3 = file.exists();
      let bl4 = true;
      if (bl2 || !bl3) {
        bl4 = false;
        if (javaTrim(string5) === "") {
          mErrorMessages.add(ValidatorMessage.new$IS(3, "The file [" + string5 + "] does not exist"));
          continue;
        }
        mErrorMessages.add(ValidatorMessage.new$IS(3, "The Controlling Document(s) Required for [" + string5 + "] cannot be Tested since [" + string5 + "] does not exist"));
        continue;
      }
      string7 = string3 + JavaFile.separator + string5;
      string7 = this.mUriHandler.escapeDirectories(string7);
      bl4 = requiredFilesSaxParser.performParse(string7);
      if (bl4) {
        const set3 = requiredFilesSaxParser.getNamespaceURIs();
        string4 = requiredFilesSaxParser.getSchemaLocation();
        if (requiredFilesSaxParser.getNoSchemaLocation() !== "") {
          string4 = string4 + " " + requiredFilesSaxParser.getNoSchemaLocation();
        }
        const stringArray2 = javaSplit(this.assembleValidationList(string5, this.setToString(set3), string4), " ");
        if (stringArray2.length < 2) continue;
        let string8 = "";
        for (let i = 0; i < stringArray2.length; i += 2) {
          if (URIHandler.isURL(at(stringArray2, i + 1))) {
            string8 = stringArray2[i + 1];
          } else {
            string8 = string6 + stringArray2[i + 1];
            const uRIHandler = URIHandler.new$();
            string8 = uRIHandler.escapeDirectories(string8);
            const n = uRIHandler.wasRootExceeded();
            if (n > 0) {
              mErrorMessages.add(ValidatorMessage.new$IS(3, "The schemaLocation value [" + string8 + "] is located above the package root"));
            }
          }
          hashSet.add(stringArray2[i] + " " + string8);
        }
        continue;
      }
      mErrorMessages.add(ValidatorMessage.new$IS(3, "The metadata instance [" + string5 + "] is not wellformed"));
      const iterator2 = deref(requiredFilesSaxParser.getParseMessages()).iterator();
      while (iterator2.hasNext()) {
        mErrorMessages.add(iterator2.next());
      }
    }
    return this.setToString(hashSet);
  }

  // @port java:org.adl.validator.util.processor.SchemaHandler#setToString(Ljava/util/Set;)Ljava/lang/String;
  private setToString(set: JavaHashSet | null): string {
    const iterator = deref(set).iterator();
    let string = "";
    let bl = true;
    while (iterator.hasNext()) {
      if (!bl) {
        string = string + " ";
      }
      bl = false;
      string = string + deref(iterator.next());
    }
    return string;
  }

  // @port java:org.adl.validator.util.processor.SchemaHandler#assembleValidationList(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;
  private assembleValidationList(string: string, string2: string, string3: string): string {
    const mErrorMessages = deref(this.mErrorMessages);
    let bl = true;
    let string4 = "";
    const stringArray = javaSplit(string2, " ");
    const stringArray2 = javaSplit(string3, " ");
    if (string3 !== "" && stringArray2.length % 2 !== 0) {
      mErrorMessages.add(ValidatorMessage.new$IS(3, "The Schemalocation attribute is not wellformed"));
    }
    if (stringArray2.length <= 1) {
      mErrorMessages.add(ValidatorMessage.new$IS(1, "No Schemalocation has been declared in [" + string + "]"));
      bl = false;
    }
    if (stringArray.length > 0) {
      const stringArray3: [string, string | null][] = stringArray.map((s) => [s, null]);
      if (bl) {
        if (stringArray2.length % 2 > 0) {
          return "";
        }
        const hashSet = JavaHashSet.new$();
        for (let n = 0; n < stringArray2.length; n += 2) {
          hashSet.add(at(stringArray2, n) + " " + at(stringArray2, n + 1));
        }
        for (let n = 0; n < stringArray3.length; ++n) {
          // The original skips an entry that has its file already: none has yet.
          const iterator = hashSet.iterator();
          let bl2 = false;
          while (iterator.hasNext() && !bl2) {
            const stringArray4 = javaSplit(iterator.next(), " ");
            if (stringArray3[n][0] !== at(stringArray4, 0)) continue;
            stringArray3[n][1] = at(stringArray4, 1);
            bl2 = true;
          }
        }
      }
      const stringArray5 = javaSplit(this.getKnownSchemaLocations(), " ");
      for (let n = 0; n < stringArray3.length; ++n) {
        if (stringArray3[n][1] !== null) continue;
        if (bl) {
          mErrorMessages.add(ValidatorMessage.new$IS(3, "The namespace [" + stringArray3[n][0] + "] is used in the XML instance, however the namespace is not mapped to a controlling document in the schemaLocation attribute"));
        }
        for (let i = 0; i < stringArray5.length; i += 2) {
          if (stringArray3[n][0] !== at(stringArray5, i)) continue;
          stringArray3[n][1] = at(stringArray5, i + 1);
          break;
        }
      }
      for (let n = 0; n < stringArray3.length; ++n) {
        if (stringArray3[n][1] !== null) {
          if (n > 0) {
            string4 = string4 + " ";
          }
          string4 = string4 + stringArray3[n][0] + " " + stringArray3[n][1];
          continue;
        }
        mErrorMessages.add(ValidatorMessage.new$IS(3, "The namespace [" + stringArray3[n][0] + "] was detected without a way to map the namespace to a controlling document"));
      }
    }
    return javaTrim(string4);
  }

  // @port java:org.adl.validator.util.processor.SchemaHandler#getKnownSchemaLocations()Ljava/lang/String;
  private getKnownSchemaLocations(): string {
    let string = "";
    let string2 = "";
    let n = 0;
    while (string2 !== "STOP") {
      string2 = SchemaHandler.getString("knownSchema" + n);
      if (string2 !== "STOP") {
        string = string + " " + string2;
      }
      ++n;
    }
    return javaTrim(string);
  }

  // @port java:org.adl.validator.util.processor.SchemaHandler#getKnownNamespaces()Ljava/lang/String;
  private static getKnownNamespaces(): string {
    let string = "";
    let string2 = "";
    let n = 0;
    while (string2 !== "STOP") {
      string2 = SchemaHandler.getNSString("knownNamespace" + n);
      if (string2 !== "STOP") {
        string = string + " " + string2;
      }
      ++n;
    }
    return javaTrim(string);
  }

  // @port java:org.adl.validator.util.processor.SchemaHandler#getString(Ljava/lang/String;)Ljava/lang/String;
  private static getString(string: string): string {
    try {
      return deref(SchemaHandler.RESOURCE_BUNDLE).getString(string);
    } catch ($e) {
      caught($e, "MissingResourceException");
      return "STOP";
    }
  }

  // @port java:org.adl.validator.util.processor.SchemaHandler#getNSString(Ljava/lang/String;)Ljava/lang/String;
  private static getNSString(string: string): string {
    try {
      return deref(SchemaHandler.NS_RESOURCE_BUNDLE).getString(string);
    } catch ($e) {
      caught($e, "MissingResourceException");
      return "STOP";
    }
  }

  // @port java:org.adl.validator.util.processor.SchemaHandler#createRequiredFilesList()Ljava/lang/String;
  createRequiredFilesList(): string {
    let string = "";
    const string2 = this.createSchemaLocationList();
    const stringArray = javaSplit(string2, " ");
    for (let i = 1; i < stringArray.length; i += 2) {
      if (i > 1) {
        string = string + " ";
      }
      string = string + stringArray[i];
    }
    return string;
  }

  // @port java:org.adl.validator.util.processor.SchemaHandler#createSchemaValidationList()Ljava/lang/String;
  createSchemaValidationList(): string {
    const stringArray = javaSplit(this.getKnownSchemaLocations(), " ");
    const stringArray2 = javaSplit(this.createSchemaLocationList(), " ");
    let string = "";
    for (let i = 0; i < stringArray2.length; i += 2) {
      for (let j = 0; j < stringArray.length; j += 2) {
        if (at(stringArray2, i) !== at(stringArray, j) || at(stringArray2, i + 1) !== at(stringArray, j + 1)) continue;
        string = string + " " + stringArray2[i] + " " + stringArray2[i + 1];
        break;
      }
    }
    return javaTrim(string);
  }

  // @port java:org.adl.validator.util.processor.SchemaHandler#findExtensions(Ljava/util/Set;)Z
  findExtensions(set: JavaHashSet | null): boolean {
    const stringArray = javaSplit(this.setToString(set), " ");
    const stringArray2 = javaSplit(SchemaHandler.getKnownNamespaces(), " ");
    let bl = false;
    for (let i = 0; i < stringArray.length; i += 2) {
      let bl2 = false;
      for (let j = 0; j < stringArray2.length; ++j) {
        if (at(stringArray, i) !== at(stringArray2, j)) continue;
        bl2 = true;
        break;
      }
      if (bl2) continue;
      bl = true;
    }
    return bl;
  }

  // @port java:org.adl.validator.util.processor.SchemaHandler#isExtensionsFound()Z
  isExtensionsFound(): boolean {
    return this.mIsExtensionsFound;
  }

  // @port java:org.adl.validator.util.processor.SchemaHandler#getErrorMessages()Ljava/util/List;
  getErrorMessages(): JavaArrayList<ValidatorMessage | null> | null {
    return this.mErrorMessages;
  }

  // @port java:org.adl.validator.util.processor.SchemaHandler#isKnownNamespace(Ljava/lang/String;)Z
  static isKnownNamespace(string: string | null): boolean {
    const string2 = SchemaHandler.getKnownNamespaces();
    return string2.indexOf(deref(string)) !== -1;
  }
}

registerClass(SchemaHandler);
