// @port java:org.adl.validator.packagechecker.PackageChecker
// Translated from port/decompiled/cfr/adlvalidator/org/adl/validator/packagechecker/PackageChecker.java
// (Vineflower's text is the same). The abstract base of the content package validator's checkers: a result
// field its subclasses fill (null until they do), and check(). The constructor is the implicit one.
import type { Result } from "../util/Result.ts";
import { registerClass } from "../../../../java/classes.ts";

export abstract class PackageChecker {
  static readonly $javaName: string = "org.adl.validator.packagechecker.PackageChecker";

  // @port java:org.adl.validator.packagechecker.PackageChecker#mResult:Lorg/adl/validator/util/Result;
  protected mResult: Result | null = null;

  // @port java:org.adl.validator.packagechecker.PackageChecker#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
  }

  // @port java:org.adl.validator.packagechecker.PackageChecker#check()Lorg/adl/validator/util/Result;
  abstract check(): Result | null;
}

registerClass(PackageChecker);
