// @port java:org.adl.validator.packagechecker.checks.IMSManifestAtRootChecker
// Translated from port/decompiled/cfr/adlvalidator/org/adl/validator/packagechecker/checks/IMSManifestAtRootChecker.java
// (Vineflower agrees apart from local names and layout). The checker that an imsmanifest.xml sits at the root
// of the package: its constructor reads the root folder and the file name from CheckerStateData, and check()
// looks for the file on the host.
//
// Kept as the original has them, and recorded in the golden (oracle/golden/ims-manifest-at-root-checker.json):
// - The constructor calls toString() on both values, so an unset name fails it with NullPointerException;
//   the root folder is joined to "imsmanifest.xml" with no separator, and the join goes through
//   URIHandler.decode, whose null (a bad escape, such as a "%" in the folder's name) check() reports as an
//   XML error.
// - A file name other than "imsmanifest.xml" is reported unless it contains ".zip" in any case; the report
//   does not stop the check.
import { PackageChecker } from "../PackageChecker.ts";
import { Result } from "../../util/Result.ts";
import { ValidatorMessage } from "../../util/ValidatorMessage.ts";
import { CheckerStateData } from "../../util/CheckerStateData.ts";
import { URIHandler } from "../../util/processor/URIHandler.ts";
import { JavaFile } from "../../../../../java/io.ts";
import { deref, javaStringValueOf } from "../../../../../java/runtime.ts";
import { javaToLowerCase } from "../../../../../java/casing.ts";
import { registerClass } from "../../../../../java/classes.ts";

export class IMSManifestAtRootChecker extends PackageChecker {
  static override readonly $javaName: string = "org.adl.validator.packagechecker.checks.IMSManifestAtRootChecker";

  // @port java:org.adl.validator.packagechecker.checks.IMSManifestAtRootChecker#mIMSManifestFile:Ljava/lang/String;
  private mIMSManifestFile$$IMSManifestAtRootChecker: string | null = null;
  // @port java:org.adl.validator.packagechecker.checks.IMSManifestAtRootChecker#mFileName:Ljava/lang/String;
  private mFileName: string | null = null;

  // @port java:org.adl.validator.packagechecker.checks.IMSManifestAtRootChecker#<init>()V
  protected override init$(): void {
    super.init$();
    this.mResult = Result.new$();
    deref(this.mResult).setPackageCheckerName("MANIFEST_AT_ROOT");
    this.mIMSManifestFile$$IMSManifestAtRootChecker = javaStringValueOf(deref(CheckerStateData.getInstance().getObjectValue("rootDirectory"))) + "imsmanifest.xml";
    this.mIMSManifestFile$$IMSManifestAtRootChecker = URIHandler.decode(this.mIMSManifestFile$$IMSManifestAtRootChecker, "UTF-16");
    this.mFileName = javaStringValueOf(deref(CheckerStateData.getInstance().getObjectValue("xmlFileName")));
  }
  static new$(): IMSManifestAtRootChecker {
    const o = new IMSManifestAtRootChecker();
    o.init$();
    return o;
  }

  // @port java:org.adl.validator.packagechecker.checks.IMSManifestAtRootChecker#check()Lorg/adl/validator/util/Result;
  check(): Result | null {
    if (this.mIMSManifestFile$$IMSManifestAtRootChecker === null || this.mFileName === null) {
      deref(this.mResult).addOverallStatusMessage(ValidatorMessage.new$IS(3, "The error ocurred when attempting to validate the XML"));
      deref(this.mResult).setPackageCheckerPassed(false);
      deref(this.mResult).setTestStopped(true);
      return this.mResult;
    }
    let string = "";
    const file = new JavaFile(this.mIMSManifestFile$$IMSManifestAtRootChecker);
    deref(this.mResult).setCheckerSkipped(false);
    if (!(this.mFileName === "imsmanifest.xml") && javaToLowerCase(this.mFileName).indexOf(".zip") === -1) {
      string = "The file given for validation was not imsmanifest.xml";
      deref(this.mResult).addPackageCheckerMessage(ValidatorMessage.new$IS(1, string));
    }
    if (file.exists()) {
      deref(this.mResult).setPackageCheckerPassed(true);
      deref(this.mResult).setTestStopped(false);
    } else {
      deref(this.mResult).setPackageCheckerPassed(false);
      deref(this.mResult).setTestStopped(true);
      string = "The imsmanifest.xml is not located at the root of the package";
      deref(this.mResult).addOverallStatusMessage(ValidatorMessage.new$IS(3, string));
      deref(this.mResult).addPackageCheckerMessage(ValidatorMessage.new$IS(3, string));
    }
    return this.mResult;
  }
}

registerClass(IMSManifestAtRootChecker);
