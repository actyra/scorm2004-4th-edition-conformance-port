// @port java:org.adl.validator.packagechecker.checks.ExcessBaggageChecker
// Translated from port/decompiled/cfr/adlvalidator/org/adl/validator/packagechecker/checks/ExcessBaggageChecker.java
// (Vineflower agrees apart from local names and layout), read beside the bytecode. The checker that looks for files in the
// package that its manifest does not name. It only warns: every package it can read passes.
//
// Kept as the original has them:
// - The package's folder is taken off a file's name as a regular expression with only "\" escaped. A folder with a
//   special character in its name ("course (1)") is not found, so the whole path is shown; one that is no regular
//   expression ("course (1") ends in a PatternSyntaxException, which leaves the checker.
// - Names are compared as spelled, so a file the manifest names in another case is reported.
// - What follows "?" in an href is part of the name, so the file it names is reported too.
// - A name that cannot be decoded ends in a NullPointerException, where ResourceHrefChecker goes on with it as it is.
// - Schema files (".xsd" or ".dtd" anywhere in the name) and every file called xmlFileName, in any folder, are left out.
import { registerClass } from "../../../../../java/classes.ts";
import { JavaHashSet, JavaLinkedHashSet } from "../../../../../java/collections.ts";
import { JavaFile } from "../../../../../java/io.ts";
import { javaReplaceAll } from "../../../../../java/regex.ts";
import { at, deref, javaEquals, javaStringValueOf } from "../../../../../java/runtime.ts";
import { PackageChecker } from "../PackageChecker.ts";
import { ExcessBaggageSaxParser } from "../parsers/ExcessBaggageSaxParser.ts";
import { CheckerStateData } from "../../util/CheckerStateData.ts";
import { Result } from "../../util/Result.ts";
import { ValidatorMessage } from "../../util/ValidatorMessage.ts";
import { URIHandler } from "../../util/processor/URIHandler.ts";

export class ExcessBaggageChecker extends PackageChecker {
  static override readonly $javaName: string = "org.adl.validator.packagechecker.checks.ExcessBaggageChecker";

  // @port java:org.adl.validator.packagechecker.checks.ExcessBaggageChecker#mResourceFiles:Ljava/util/Set;
  private mResourceFiles: JavaLinkedHashSet | null = null;
  // @port java:org.adl.validator.packagechecker.checks.ExcessBaggageChecker#mPackageFiles:Ljava/util/Set;
  private mPackageFiles: JavaLinkedHashSet | null = null;
  // @port java:org.adl.validator.packagechecker.checks.ExcessBaggageChecker#mRootDirectory:Ljava/lang/String;
  private mRootDirectory$$ExcessBaggageChecker: string | null = null;

  // @port java:org.adl.validator.packagechecker.checks.ExcessBaggageChecker#<init>()V
  protected override init$(): void {
    super.init$();
    this.mResult = Result.new$();
    this.mResult.setPackageCheckerName("EXCESS_BAGGAGE");
    this.mRootDirectory$$ExcessBaggageChecker = javaStringValueOf(deref(CheckerStateData.getInstance().getObjectValue("rootDirectory")));
  }
  static new$(): ExcessBaggageChecker {
    const o = new ExcessBaggageChecker();
    o.init$();
    return o;
  }

  // @port java:org.adl.validator.packagechecker.checks.ExcessBaggageChecker#check()Lorg/adl/validator/util/Result;
  check(): Result | null {
    const mResult = deref(this.mResult);
    // Dead in the original: the field is set from toString(), which gives no null.
    /* node:coverage ignore next */
    if (this.mRootDirectory$$ExcessBaggageChecker === null) { mResult.addOverallStatusMessage(ValidatorMessage.new$IS(3, "The error ocurred when attempting to validate the Content Package")); mResult.setPackageCheckerPassed(false); return this.mResult; }
    if (CheckerStateData.getInstance().getObjectValue("manifestOnly") !== null && javaStringValueOf(CheckerStateData.getInstance().getObjectValue("manifestOnly")) === "true") {
      mResult.setCheckerSkipped(true);
      return this.mResult;
    }
    this.mResourceFiles = this.getResourceFiles();
    const hashSet = JavaHashSet.new$();
    const uRIHandler = URIHandler.new$();
    if (this.mResourceFiles === null) {
      return this.mResult;
    }
    let string: string | null = "";
    for (const iterator = this.mResourceFiles.iterator(); iterator.hasNext(); ) {
      string = iterator.next();
      string = URIHandler.decode(string, "UTF-16");
      string = uRIHandler.escapeDirectories(string);
      string = javaReplaceAll(string, "/", JavaFile.separator + JavaFile.separator);
      hashSet.add(string);
    }
    // The original tests the new set for null here, which it never is.
    this.mPackageFiles = this.getPackageFiles$$ExcessBaggageChecker(URIHandler.decode(this.mRootDirectory$$ExcessBaggageChecker, "UTF-16"));
    mResult.setCheckerSkipped(false);
    mResult.setPackageCheckerPassed(true);
    this.mPackageFiles.removeAll(hashSet);
    const string2 = javaReplaceAll(this.mRootDirectory$$ExcessBaggageChecker, JavaFile.separator + JavaFile.separator, JavaFile.separator + JavaFile.separator + JavaFile.separator + JavaFile.separator);
    let string3: string | null = "";
    for (const iterator2 = this.mPackageFiles.iterator(); iterator2.hasNext(); ) {
      string3 = iterator2.next();
      string3 = javaReplaceAll(string3, string2, "");
      mResult.addPackageCheckerMessage(ValidatorMessage.new$IS(1, "The file [" + string3 + "] was not referenced in the manifest"));
    }
    return this.mResult;
  }

  // @port java:org.adl.validator.packagechecker.checks.ExcessBaggageChecker#getResourceFiles()Ljava/util/Set;
  private getResourceFiles(): JavaLinkedHashSet | null {
    const excessBaggageSaxParser = ExcessBaggageSaxParser.new$();
    const string = javaStringValueOf(deref(CheckerStateData.getInstance().getObjectValue("rootDirectory"))) + javaStringValueOf(deref(CheckerStateData.getInstance().getObjectValue("xmlFileName")));
    // The original tests the joined name for null here, which it never is.
    const bl = excessBaggageSaxParser.performParse(string);
    if (!bl) {
      deref(this.mResult).setPackageCheckerPassed(false);
      for (const iterator = deref(excessBaggageSaxParser.getParseMessages()).iterator(); iterator.hasNext(); ) {
        const validatorMessage = iterator.next(); // (ValidatorMessage): cannot fail, translation-conventions.md section 4 "Casts", site C38
        deref(this.mResult).addPackageCheckerMessage(validatorMessage);
      }
      return null;
    }
    const set = excessBaggageSaxParser.getFileHrefs();
    const linkedHashSet = JavaLinkedHashSet.new$();
    for (const iterator = set.iterator(); iterator.hasNext(); ) {
      let string2 = "";
      string2 = this.mRootDirectory$$ExcessBaggageChecker + javaStringValueOf(iterator.next());
      string2 = javaReplaceAll(string2, "/", JavaFile.separator + JavaFile.separator);
      linkedHashSet.add(string2);
    }
    return linkedHashSet;
  }

  // @port java:org.adl.validator.packagechecker.checks.ExcessBaggageChecker#getPackageFiles(Ljava/lang/String;)Ljava/util/Set;
  private getPackageFiles$$ExcessBaggageChecker(string: string | null): JavaLinkedHashSet {
    const file = new JavaFile(string);
    const linkedHashSet = JavaLinkedHashSet.new$();
    if (file.isDirectory()) {
      const stringArray = deref(file.list());
      for (let i = 0; i < stringArray.length; ++i) {
        const file2 = new JavaFile(string + JavaFile.separator + at(stringArray, i));
        if (file2.isFile() && file2.getName().indexOf(".xsd") < 0 && file2.getName().indexOf(".dtd") < 0 && CheckerStateData.getInstance().getObjectValue("xmlFileName") !== null && !javaEquals(file2.getName(), CheckerStateData.getInstance().getObjectValue("xmlFileName"))) {
          linkedHashSet.add(file2.getAbsolutePath());
          continue;
        }
        linkedHashSet.addAll(this.getPackageFiles$$ExcessBaggageChecker(file2.getAbsolutePath()));
      }
    }
    return linkedHashSet;
  }
}

registerClass(ExcessBaggageChecker);
