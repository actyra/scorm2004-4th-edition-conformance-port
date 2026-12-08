// @port java:org.adl.testsuite.contentpackage.util.validator.ValidatorResult
// Translated from port/decompiled/cfr/ContentPackageTest/org/adl/testsuite/contentpackage/util/validator/ValidatorResult.java.
// The content package validator's outcome: the manifest's, each metadata record's (a list), and whether a
// sub-manifest or an external file was referenced and SCO testing should run. The field initializers run in
// the constructor, in declaration order: false, a new ArrayList, false, false, false.
import { JavaArrayList } from "../../../../../../java/collections.ts";
import { registerClass } from "../../../../../../java/classes.ts";

export class ValidatorResult {
  static readonly $javaName: string = "org.adl.testsuite.contentpackage.util.validator.ValidatorResult";

  // @port java:org.adl.testsuite.contentpackage.util.validator.ValidatorResult#mManifestOutcome:Z
  private mManifestOutcome: boolean = false;
  // @port java:org.adl.testsuite.contentpackage.util.validator.ValidatorResult#mMetadataOutcomes:Ljava/util/List;
  private mMetadataOutcomes: unknown = null;
  // @port java:org.adl.testsuite.contentpackage.util.validator.ValidatorResult#mSubmanifestReferenced:Z
  private mSubmanifestReferenced: boolean = false;
  // @port java:org.adl.testsuite.contentpackage.util.validator.ValidatorResult#mExternalFileReferenced:Z
  private mExternalFileReferenced: boolean = false;
  // @port java:org.adl.testsuite.contentpackage.util.validator.ValidatorResult#mExecuteScoTesting:Z
  private mExecuteScoTesting: boolean = false;

  // @port java:org.adl.testsuite.contentpackage.util.validator.ValidatorResult#<init>()V
  private init$(): void {
    // super(): java.lang.Object
    this.mManifestOutcome = false;
    this.mMetadataOutcomes = JavaArrayList.new$<unknown>();
    this.mSubmanifestReferenced = false;
    this.mExternalFileReferenced = false;
    this.mExecuteScoTesting = false;
  }
  static new$(): ValidatorResult {
    const o = new ValidatorResult();
    o.init$();
    return o;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.ValidatorResult#getManifestOutcome()Z
  getManifestOutcome(): boolean {
    return this.mManifestOutcome;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.ValidatorResult#setManifestOutcome(Z)V
  setManifestOutcome(bl: boolean): void {
    this.mManifestOutcome = bl;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.ValidatorResult#getMetadataOutcomes()Ljava/util/List;
  getMetadataOutcomes(): unknown {
    return this.mMetadataOutcomes;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.ValidatorResult#setMetadataOutcomes(Ljava/util/List;)V
  setMetadataOutcomes(list: unknown): void {
    this.mMetadataOutcomes = list;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.ValidatorResult#getSubmanifestReferenced()Z
  getSubmanifestReferenced(): boolean {
    return this.mSubmanifestReferenced;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.ValidatorResult#setSubmanifestReferenced(Z)V
  setSubmanifestReferenced(bl: boolean): void {
    this.mSubmanifestReferenced = bl;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.ValidatorResult#getExternalFileReferenced()Z
  getExternalFileReferenced(): boolean {
    return this.mExternalFileReferenced;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.ValidatorResult#setExternalFileReferenced(Z)V
  setExternalFileReferenced(bl: boolean): void {
    this.mExternalFileReferenced = bl;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.ValidatorResult#getExecuteScoTesting()Z
  getExecuteScoTesting(): boolean {
    return this.mExecuteScoTesting;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.ValidatorResult#setExecuteScoTesting(Z)V
  setExecuteScoTesting(bl: boolean): void {
    this.mExecuteScoTesting = bl;
  }
}

registerClass(ValidatorResult);
