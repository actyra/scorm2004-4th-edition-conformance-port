// @port java:org.adl.validator.packagechecker.checks.WellformednessChecker
// Translated from port/decompiled/cfr/adlvalidator/org/adl/validator/packagechecker/checks/WellformednessChecker.java
// (Vineflower agrees apart from local names and layout). The checker that the manifest is well-formed XML: a parse by
// WellformednessSaxParser, whose messages it passes on when the parse fails.
//
// Kept as the original has them:
// - The file is named when the checker is made, from CheckerStateData; a name not set yet is a NullPointerException.
// - An exception out of the parse (a file of one byte or none) leaves check() before the message that the check is
//   running has been added.
import { registerClass } from "../../../../../java/classes.ts";
import { deref, javaStringValueOf } from "../../../../../java/runtime.ts";
import { PackageChecker } from "../PackageChecker.ts";
import { CheckerStateData } from "../../util/CheckerStateData.ts";
import { Result } from "../../util/Result.ts";
import { ValidatorMessage } from "../../util/ValidatorMessage.ts";
import { WellformednessSaxParser } from "../parsers/WellformednessSaxParser.ts";

export class WellformednessChecker extends PackageChecker {
  static override readonly $javaName: string = "org.adl.validator.packagechecker.checks.WellformednessChecker";

  // @port java:org.adl.validator.packagechecker.checks.WellformednessChecker#mIMSManifestFile:Ljava/lang/String;
  private mIMSManifestFile$$WellformednessChecker: string | null = null;

  // @port java:org.adl.validator.packagechecker.checks.WellformednessChecker#<init>()V
  protected override init$(): void {
    super.init$();
    this.mIMSManifestFile$$WellformednessChecker = javaStringValueOf(deref(CheckerStateData.getInstance().getObjectValue("rootDirectory"))) + javaStringValueOf(deref(CheckerStateData.getInstance().getObjectValue("xmlFileName")));
    this.mResult = Result.new$();
    this.mResult.setPackageCheckerName("WELLFORMEDNESS");
  }
  static new$(): WellformednessChecker {
    const o = new WellformednessChecker();
    o.init$();
    return o;
  }

  // @port java:org.adl.validator.packagechecker.checks.WellformednessChecker#check()Lorg/adl/validator/util/Result;
  check(): Result | null {
    let string = "";
    const mResult = deref(this.mResult);
    mResult.setCheckerSkipped(false);
    // Dead in the original: the constructor has joined the name from two strings, so it is never null.
    /* node:coverage ignore next */
    if (this.mIMSManifestFile$$WellformednessChecker === null) { mResult.addOverallStatusMessage(ValidatorMessage.new$IS(3, "The error ocurred when attempting to validate the XML")); mResult.setPackageCheckerPassed(false); mResult.setTestStopped(true); return this.mResult; }
    const wellformednessSaxParser = WellformednessSaxParser.new$();
    mResult.setPackageCheckerPassed(wellformednessSaxParser.performParse(this.mIMSManifestFile$$WellformednessChecker));
    mResult.addPackageCheckerMessage(ValidatorMessage.new$IS(0, "Validating the XML for Wellformedness"));
    if (!mResult.isPackageCheckerPassed()) {
      mResult.setTestStopped(true);
      const list = deref(wellformednessSaxParser.getParseMessages());
      const iterator = list.iterator();
      while (iterator.hasNext()) {
        mResult.addPackageCheckerMessage(iterator.next()); // (ValidatorMessage): cannot fail, translation-conventions.md section 4 "Casts", site C36
      }
      mResult.addOverallStatusMessage(ValidatorMessage.new$IS(3, "The XML is Not Well-formed"));
    } else {
      mResult.setTestStopped(false);
      string = "The XML is Well-formed";
      mResult.addOverallStatusMessage(ValidatorMessage.new$IS(2, string));
      mResult.addPackageCheckerMessage(ValidatorMessage.new$IS(2, string));
    }
    return this.mResult;
  }
}

registerClass(WellformednessChecker);
