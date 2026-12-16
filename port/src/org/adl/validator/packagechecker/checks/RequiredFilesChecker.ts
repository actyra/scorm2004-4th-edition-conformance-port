// @port java:org.adl.validator.packagechecker.checks.RequiredFilesChecker
// Translated from port/decompiled/vineflower/adlvalidator/org/adl/validator/packagechecker/checks/RequiredFilesChecker.java
// (CFR's text shares variables between types here), read beside the bytecode. The checker that every schema file a
// manifest and its metadata files need is at the root of the package, and where its schemaLocation says it is.
//
// Kept as the original has them:
// - Every file must be at the root too, whatever folder or web address its schemaLocation gives.
// - A web address that answers with another code than 200, or not at all, adds a message of its own, then "was not found
//   at its specified location". An ftp: address ends in a ClassCastException, which leaves the checker.
// - A file is looked for at the root once, but at its own location for each entry that names it.
// - A file name of one character is "not a file": the test compares the last separator with the length less two.
// - The list is kept in CheckerStateData under a key that is then reserved, so a second check cannot replace it.
// - A file name never set joins the text "null" to the folder (no NullPointerException, unlike WellformednessChecker).
import { registerClass } from "../../../../../java/classes.ts";
import { JavaArrayList } from "../../../../../java/collections.ts";
import { JavaFile } from "../../../../../java/io.ts";
import { isHttpURLConnection } from "../../../../../java/net/URLConnection.ts";
import { javaReplaceAll, javaSplit } from "../../../../../java/regex.ts";
import { caught, deref, isJava, javaCheckCast, javaStringValueOf, javaSubstring } from "../../../../../java/runtime.ts";
import { JavaURL } from "../../../../../java/URL.ts";
import { PackageChecker } from "../PackageChecker.ts";
import { CheckerStateData } from "../../util/CheckerStateData.ts";
import { Result } from "../../util/Result.ts";
import { ValidatorMessage } from "../../util/ValidatorMessage.ts";
import { SchemaHandler } from "../../util/processor/SchemaHandler.ts";
import { URIHandler } from "../../util/processor/URIHandler.ts";

export class RequiredFilesChecker extends PackageChecker {
  static override readonly $javaName: string = "org.adl.validator.packagechecker.checks.RequiredFilesChecker";

  // @port java:org.adl.validator.packagechecker.checks.RequiredFilesChecker#mIMSManifestFile:Ljava/lang/String;
  private mIMSManifestFile$$RequiredFilesChecker: string | null = null;
  // @port java:org.adl.validator.packagechecker.checks.RequiredFilesChecker#mRootDirectory:Ljava/lang/String;
  private mRootDirectory$$RequiredFilesChecker: string | null = null;
  // @port java:org.adl.validator.packagechecker.checks.RequiredFilesChecker#mHandler:Lorg/adl/validator/util/processor/SchemaHandler;
  private mHandler: SchemaHandler | null = null;

  // @port java:org.adl.validator.packagechecker.checks.RequiredFilesChecker#<init>()V
  protected override init$(): void {
    super.init$();
    this.mRootDirectory$$RequiredFilesChecker = javaStringValueOf(deref(CheckerStateData.getInstance().getObjectValue("rootDirectory")));
    this.mIMSManifestFile$$RequiredFilesChecker = this.mRootDirectory$$RequiredFilesChecker + javaStringValueOf(CheckerStateData.getInstance().getObjectValue("xmlFileName"));
    this.mHandler = SchemaHandler.new$S(this.mIMSManifestFile$$RequiredFilesChecker);
    this.mResult = Result.new$();
    this.mResult.setPackageCheckerName("REQUIRED_FILES_AT_ROOT");
  }
  static new$(): RequiredFilesChecker {
    const o = new RequiredFilesChecker();
    o.init$();
    return o;
  }

  // @port java:org.adl.validator.packagechecker.checks.RequiredFilesChecker#check()Lorg/adl/validator/util/Result;
  check(): Result | null {
    const mResult = deref(this.mResult);
    mResult.setCheckerSkipped(false);
    // Dead in the original: the constructor has made both names by joining strings or by toString, so neither is null.
    /* node:coverage ignore next */
    if (this.mIMSManifestFile$$RequiredFilesChecker === null || this.mRootDirectory$$RequiredFilesChecker === null) { mResult.addOverallStatusMessage(ValidatorMessage.new$IS(3, "The error ocurred when attempting to validate the XML")); mResult.setPackageCheckerPassed(false); mResult.setTestStopped(true); return this.mResult; }
    let bl = true;
    const string = deref(this.mHandler).createRequiredFilesList();
    // The original tests the list for null, which SchemaHandler's constructor rules out.
    const list = deref(deref(this.mHandler).getErrorMessages());
    mResult.addPackageCheckerMessage(ValidatorMessage.new$IS(0, "Testing for the Controlling Document(s) Required For XML Parsing"));
    for (const iterator = list.iterator(); iterator.hasNext(); ) {
      const validatorMessage = iterator.next(); // (ValidatorMessage): cannot fail, translation-conventions.md section 4 "Casts", site C37
      if (deref(validatorMessage).getMessageType() === 3) {
        bl = false;
      }
      mResult.addPackageCheckerMessage(validatorMessage);
    }
    CheckerStateData.getInstance().setObject("controllingSchemas", string);
    CheckerStateData.getInstance().addReservedKey("controllingSchemas");
    if (string !== "") {
      let string2 = "";
      const stringArray = javaSplit(string, " ");
      const arrayList = JavaArrayList.new$<string>();
      for (let i = 0; i < stringArray.length; ++i) {
        string2 = stringArray[i];
        let string3 = javaReplaceAll(string2, "/", JavaFile.separator + JavaFile.separator);
        const n = string3.lastIndexOf(JavaFile.separator);
        if (n >= string3.length - 2) {
          bl = false;
          mResult.addPackageCheckerMessage(ValidatorMessage.new$IS(3, string3 + " is not a file."));
          continue;
        }
        string3 = javaSubstring(string3, n + 1);
        const string4 = this.mRootDirectory$$RequiredFilesChecker + string3;
        if (!arrayList.contains(string4)) {
          arrayList.add(string4);
          if (this.fileExists(string4)) {
            mResult.addPackageCheckerMessage(ValidatorMessage.new$IS(2, "The Controlling Document [" + string3 + "] Found at Root of the Content Package"));
          } else {
            bl = false;
            mResult.addPackageCheckerMessage(ValidatorMessage.new$IS(3, "The Controlling Document [" + string3 + "] was not found at root of the Content Package.  All directly referenced XML Control Documents (XSD, DTD, etc.) must be placed at the root of the Content Package"));
          }
        }
        if (URIHandler.isURL(stringArray[i])) {
          string2 = stringArray[i];
        } else {
          string2 = this.mRootDirectory$$RequiredFilesChecker + stringArray[i];
        }
        if (string4 === string2) continue;
        if (this.fileExists(string2)) {
          mResult.addPackageCheckerMessage(ValidatorMessage.new$IS(2, "The Controlling Document [" + stringArray[i] + "] was found at its specified location in the Content Package"));
          continue;
        }
        bl = false;
        mResult.addPackageCheckerMessage(ValidatorMessage.new$IS(3, "The Controlling Document [" + stringArray[i] + "] was not found at its specified location"));
      }
    }
    if (bl) {
      mResult.setPackageCheckerPassed(true);
      mResult.addOverallStatusMessage(ValidatorMessage.new$IS(2, "Controlling Document(s) Required For XML Parsing Found at Root of the Content Package"));
      mResult.setTestStopped(false);
    } else {
      mResult.setPackageCheckerPassed(false);
      mResult.addOverallStatusMessage(ValidatorMessage.new$IS(3, "Controlling Document(s) Required For XML Parsing not Found at Root of the Content Package"));
      mResult.setTestStopped(true);
    }
    const string5 = deref(this.mHandler).isExtensionsFound() ? "The IMS Manifest contains extensions" : "The IMS Manifest does not contain extensions";
    mResult.addOverallStatusMessage(ValidatorMessage.new$IS(2, string5));
    return this.mResult;
  }

  // @port java:org.adl.validator.packagechecker.checks.RequiredFilesChecker#fileExists(Ljava/lang/String;)Z
  private fileExists(string: string | null): boolean {
    let bl = true;
    try {
      if (URIHandler.isURL(string)) {
        const uRL = JavaURL.new$S(string);
        const uRLConnection = uRL.openConnection();
        const httpURLConnection = deref(javaCheckCast(uRLConnection, isHttpURLConnection, "java.net.HttpURLConnection"));
        const n = httpURLConnection.getResponseCode();
        if (n === 200) {
          deref(this.mResult).addPackageCheckerMessage(ValidatorMessage.new$IS(2, "The URL " + string + " was detected"));
          bl = true;
        } else {
          deref(this.mResult).addPackageCheckerMessage(ValidatorMessage.new$IS(3, "The URL " + string + " could not be detected"));
          bl = false;
        }
      } else {
        const uRIHandler = URIHandler.new$();
        string = URIHandler.decode(string, "UTF-16");
        string = uRIHandler.escapeDirectories(string);
        string = javaReplaceAll(string, "/", JavaFile.separator + JavaFile.separator);
        const file = new JavaFile(string);
        bl = file.exists();
      }
    } catch ($e) {
      if (isJava($e, "MalformedURLException")) {
        deref(this.mResult).addPackageCheckerMessage(ValidatorMessage.new$IS(3, "The URL " + string + " is malformed"));
        bl = false;
      } else {
        caught($e, "IOException");
        deref(this.mResult).addPackageCheckerMessage(ValidatorMessage.new$IS(3, "The URL " + string + " could not be opened"));
        bl = false;
      }
    }
    return bl;
  }
}

registerClass(RequiredFilesChecker);
