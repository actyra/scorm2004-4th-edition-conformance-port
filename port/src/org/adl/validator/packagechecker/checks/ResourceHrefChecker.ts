// @port java:org.adl.validator.packagechecker.checks.ResourceHrefChecker
// Translated from port/decompiled/cfr/adlvalidator/org/adl/validator/packagechecker/checks/ResourceHrefChecker.java, read
// beside the bytecode. Vineflower's text loses a variable: it shows a name that cannot be decoded as null from then on,
// where the bytecode, like CFR's text, goes on with the name as the manifest has it. The checker that every file a
// manifest names is in the package.
//
// Kept as the original has them:
// - It reads imsmanifest.xml whatever the package's xmlFileName is, but leaves xmlFileName out of the package's files.
// - A file that is there but not among the package's files as spelled gets a warning about "case or file separators".
//   Those files leave out schema files (".xsd" or ".dtd" anywhere in the name) and every file called xmlFileName, in
//   any folder, so an href to one of those is warned about however it is written.
// - A web address must answer 200. A well-formed "ftp:" one ends in a ClassCastException and "http:" alone in a RuntimeException, which
//   leave the checker; "ftps:" is malformed, as Java has no handler for it.
// - ".." is folded out first, so a path can become a web address ("x/../http://h/a"), and "\" counts as "/".
// - A name that cannot be decoded gets a message that says FAILED, once as a file and once as a resource, and fails nothing.
// - A resource on the web fails nothing, but stops the test when all files are found.
// - The files are kept in CheckerStateData under a key that is then reserved, so a second check cannot replace them.
// - The private int constants are never read: javac inlined them where the source used them.
import { registerClass } from "../../../../../java/classes.ts";
import { JavaLinkedHashSet } from "../../../../../java/collections.ts";
import { JavaFile } from "../../../../../java/io.ts";
import { isHttpURLConnection } from "../../../../../java/net/URLConnection.ts";
import { javaReplaceAll } from "../../../../../java/regex.ts";
import { at, caught, deref, isJava, javaCheckCast, javaEquals, javaStringValueOf, javaSubstring } from "../../../../../java/runtime.ts";
import { JavaURL } from "../../../../../java/URL.ts";
import { PackageChecker } from "../PackageChecker.ts";
import { ResourceHrefSaxParser } from "../parsers/ResourceHrefSaxParser.ts";
import { CheckerStateData } from "../../util/CheckerStateData.ts";
import { Result } from "../../util/Result.ts";
import { ValidatorMessage } from "../../util/ValidatorMessage.ts";
import { URIHandler } from "../../util/processor/URIHandler.ts";

export class ResourceHrefChecker extends PackageChecker {
  static override readonly $javaName: string = "org.adl.validator.packagechecker.checks.ResourceHrefChecker";

  // @port java:org.adl.validator.packagechecker.checks.ResourceHrefChecker#BASE_LENGTH:I
  private static readonly BASE_LENGTH: number = 3;
  // @port java:org.adl.validator.packagechecker.checks.ResourceHrefChecker#FTP_LENGTH:I
  private static readonly FTP_LENGTH: number = 4;
  // @port java:org.adl.validator.packagechecker.checks.ResourceHrefChecker#HTTP_LENGTH:I
  private static readonly HTTP_LENGTH: number = 5;
  // @port java:org.adl.validator.packagechecker.checks.ResourceHrefChecker#FTPS_LENGTH:I
  private static readonly FTPS_LENGTH: number = 5;
  // @port java:org.adl.validator.packagechecker.checks.ResourceHrefChecker#HTTPS_LENGTH:I
  private static readonly HTTPS_LENGTH: number = 6;

  // @port java:org.adl.validator.packagechecker.checks.ResourceHrefChecker#mIMSManifestFile:Ljava/lang/String;
  private mIMSManifestFile$$ResourceHrefChecker: string | null = null;
  // @port java:org.adl.validator.packagechecker.checks.ResourceHrefChecker#mRootDirectory:Ljava/lang/String;
  private mRootDirectory$$ResourceHrefChecker: string | null = null;

  // @port java:org.adl.validator.packagechecker.checks.ResourceHrefChecker#<init>()V
  protected override init$(): void {
    super.init$();
    this.mRootDirectory$$ResourceHrefChecker = javaStringValueOf(deref(CheckerStateData.getInstance().getObjectValue("rootDirectory")));
    this.mResult = Result.new$();
    this.mResult.setPackageCheckerName("RESOURCE_HREF");
  }
  static new$(): ResourceHrefChecker {
    const o = new ResourceHrefChecker();
    o.init$();
    return o;
  }

  // @port java:org.adl.validator.packagechecker.checks.ResourceHrefChecker#check()Lorg/adl/validator/util/Result;
  check(): Result | null {
    const mResult = deref(this.mResult);
    // Dead in the original: the field is set from toString(), which gives no null.
    /* node:coverage ignore next */
    if (this.mRootDirectory$$ResourceHrefChecker === null) { mResult.addOverallStatusMessage(ValidatorMessage.new$IS(3, "The error ocurred when attempting to validate the XML")); mResult.setPackageCheckerPassed(false); return this.mResult; }
    this.mIMSManifestFile$$ResourceHrefChecker = this.mRootDirectory$$ResourceHrefChecker + "imsmanifest.xml";
    if (CheckerStateData.getInstance().getObjectValue("manifestOnly") !== null && javaStringValueOf(CheckerStateData.getInstance().getObjectValue("manifestOnly")) === "true") {
      mResult.setCheckerSkipped(true);
      return this.mResult;
    }
    let string = "";
    mResult.setCheckerSkipped(false);
    let bl = true;
    let bl2 = false;
    let bl3 = false;
    const uRIHandler = URIHandler.new$();
    let string2: string | null = "";
    let string3 = "";
    let string4: string | null = "";
    const resourceHrefSaxParser = ResourceHrefSaxParser.new$();
    mResult.addPackageCheckerMessage(ValidatorMessage.new$IS(0, "Testing the location of referenced files"));
    const bl4 = resourceHrefSaxParser.performParse(this.mIMSManifestFile$$ResourceHrefChecker);
    if (!bl4) {
      mResult.setPackageCheckerPassed(false);
      mResult.addPackageCheckerMessage(ValidatorMessage.new$IS(3, "An error occurred during imsmanifest.xml parsing"));
      mResult.addOverallStatusMessage(ValidatorMessage.new$IS(3, "All referenced files not located in content package"));
    } else {
      const set = resourceHrefSaxParser.getFileHrefs();
      const set2 = this.getPackageFiles$$ResourceHrefChecker(URIHandler.decode(this.mRootDirectory$$ResourceHrefChecker, "UTF-16"));
      CheckerStateData.getInstance().setObject("resourceFileList", set);
      CheckerStateData.getInstance().addReservedKey("resourceFileList");
      for (const iterator = set.iterator(); iterator.hasNext(); ) {
        bl2 = true;
        string4 = string2 = iterator.next();
        string2 = URIHandler.decode(string2, "UTF-16");
        if (string2 === null) {
          mResult.addPackageCheckerMessage(ValidatorMessage.new$IS(3, "The file [" + string4 + "] contains an invalid character encoding"));
          string2 = string4;
        }
        string3 = uRIHandler.escapeDirectories(string2);
        const n = uRIHandler.wasRootExceeded();
        if (n > 0) {
          mResult.addPackageCheckerMessage(ValidatorMessage.new$IS(3, "The file [" + string2 + "] exceeded the package root by " + n + " directories"));
        }
        if ((string3.length > 4 && javaSubstring(string3, 0, 5) === "http:") || (string3.length > 5 && javaSubstring(string3, 0, 6) === "https:") || (string3.length > 3 && javaSubstring(string3, 0, 4) === "ftp:") || (string3.length > 4 && javaSubstring(string3, 0, 5) === "ftps:")) {
          try {
            const uRL = JavaURL.new$S(string3);
            const uRLConnection = uRL.openConnection();
            const httpURLConnection = deref(javaCheckCast(uRLConnection, isHttpURLConnection, "java.net.HttpURLConnection"));
            const n2 = httpURLConnection.getResponseCode();
            if (n2 === 200) {
              mResult.addPackageCheckerMessage(ValidatorMessage.new$IS(2, "The URL [" + string2 + "] was detected"));
              continue;
            }
            mResult.addPackageCheckerMessage(ValidatorMessage.new$IS(3, "The URL [" + string2 + "] could not be detected"));
            bl = false;
          } catch ($e) {
            if (isJava($e, "MalformedURLException")) {
              mResult.addPackageCheckerMessage(ValidatorMessage.new$IS(3, "The URL [" + string2 + "] is malformed"));
              bl = false;
            } else {
              caught($e, "IOException");
              mResult.addPackageCheckerMessage(ValidatorMessage.new$IS(3, "The URL [" + string2 + "] could not be opened"));
              bl = false;
            }
          }
          continue;
        }
        const file = new JavaFile(URIHandler.decode(this.mRootDirectory$$ResourceHrefChecker, "UTF-16") + string3);
        if (file.exists() && n === 0) {
          mResult.addPackageCheckerMessage(ValidatorMessage.new$IS(2, "The file [" + string2 + "] has been found at the specified location"));
          if (!set2.contains(javaReplaceAll(URIHandler.decode(this.mRootDirectory$$ResourceHrefChecker, "UTF-16") + string3, "/", JavaFile.separator + JavaFile.separator))) {
            mResult.addPackageCheckerMessage(ValidatorMessage.new$IS(1, "The href [" + string2 + "] exists in the manifest with a difference in case or file separators. Some LMSs might not be able to differentiate between the two filenames"));
          }
        } else {
          bl = false;
          mResult.addPackageCheckerMessage(ValidatorMessage.new$IS(3, "The file [" + string2 + "] could not be found at the specified location"));
        }
      }
      const set3 = resourceHrefSaxParser.getResourceFileHrefs();
      let string5: string | null = "";
      let string6: string | null = "";
      for (const iterator2 = set3.iterator(); iterator2.hasNext(); ) {
        string6 = string5 = iterator2.next();
        string5 = URIHandler.decode(string5, "UTF-16");
        if (string5 === null) {
          mResult.addPackageCheckerMessage(ValidatorMessage.new$IS(3, "The path [" + string6 + "] contains an invalid character encoding"));
          string5 = string6;
        }
        string3 = uRIHandler.escapeDirectories(string5);
        if (!((string3.length > 4 && javaSubstring(string3, 0, 5) === "http:") || (string3.length > 5 && javaSubstring(string3, 0, 6) === "https:") || (string3.length > 3 && javaSubstring(string3, 0, 4) === "ftp:") || (string3.length > 4 && javaSubstring(string3, 0, 5) === "ftps:"))) continue;
        mResult.addPackageCheckerMessage(ValidatorMessage.new$IS(1, "The external URL [" + string6 + "] was detected on a <resource> element.  Due to the possibility of cross-domain scripting issues, the use of external file references is discouraged"));
        bl3 = true;
      }
      if (!bl2) {
        string = "This package contains no resource files";
        mResult.addOverallStatusMessage(ValidatorMessage.new$IS(2, string));
        mResult.addPackageCheckerMessage(ValidatorMessage.new$IS(2, string));
      } else if (!bl) {
        mResult.addOverallStatusMessage(ValidatorMessage.new$IS(3, "All referenced files not located in content package"));
      } else if (bl3) {
        string = "This package contains references to external files";
        mResult.addOverallStatusMessage(ValidatorMessage.new$IS(1, string));
        mResult.setTestStopped(true);
      } else {
        // The original asks here whether every file was found, which the second arm has settled.
        mResult.addOverallStatusMessage(ValidatorMessage.new$IS(2, "All referenced files located in content package"));
      }
      mResult.setPackageCheckerPassed(bl);
    }
    return this.mResult;
  }

  // @port java:org.adl.validator.packagechecker.checks.ResourceHrefChecker#getPackageFiles(Ljava/lang/String;)Ljava/util/Set;
  private getPackageFiles$$ResourceHrefChecker(string: string | null): JavaLinkedHashSet {
    const file = new JavaFile(string);
    const linkedHashSet = JavaLinkedHashSet.new$();
    if (file.isDirectory()) {
      const stringArray = deref(file.list());
      for (let i = 0; i < stringArray.length; ++i) {
        const file2 = new JavaFile(string + JavaFile.separator + at(stringArray, i));
        if (file2.isDirectory()) {
          linkedHashSet.addAll(this.getPackageFiles$$ResourceHrefChecker(file2.getAbsolutePath()));
          continue;
        }
        if (file2.getName().indexOf(".xsd") >= 0 || file2.getName().indexOf(".dtd") >= 0 || CheckerStateData.getInstance().getObjectValue("xmlFileName") === null || javaEquals(file2.getName(), CheckerStateData.getInstance().getObjectValue("xmlFileName"))) continue;
        linkedHashSet.add(file2.getAbsolutePath());
      }
    }
    return linkedHashSet;
  }
}

registerClass(ResourceHrefChecker);
