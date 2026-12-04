// @port java:org.adl.datamodels.DMElementDescriptor
// Translated from port/decompiled/cfr/cmidatamodel/org/adl/datamodels/DMElementDescriptor.java.
// implements java.io.Serializable (a marker interface with no members) and Cloneable (what lets
// Object.clone() copy it; runtime.javaClone).
import type { DMTypeValidator } from "./DMTypeValidator.ts";
import { JavaVector, caught, javaClone, throwJava } from "../../../java/runtime.ts";
import { registerClass } from "../../../java/classes.ts";

export class DMElementDescriptor {
  static readonly $javaName: string = "org.adl.datamodels.DMElementDescriptor";

  // @port java:org.adl.datamodels.DMElementDescriptor#mBinding:Ljava/lang/String;
  mBinding: string | null = null;
  // @port java:org.adl.datamodels.DMElementDescriptor#mChildren:Ljava/util/Vector;
  mChildren: JavaVector<unknown> | null = null;
  // @port java:org.adl.datamodels.DMElementDescriptor#mIsReadable:Z
  mIsReadable: boolean = false;
  // @port java:org.adl.datamodels.DMElementDescriptor#mIsWriteable:Z
  mIsWriteable: boolean = false;
  // @port java:org.adl.datamodels.DMElementDescriptor#mDelimiters:Ljava/util/Vector;
  mDelimiters: JavaVector<unknown> | null = null;
  // @port java:org.adl.datamodels.DMElementDescriptor#mInitial:Ljava/lang/String;
  mInitial: string | null = null;
  // @port java:org.adl.datamodels.DMElementDescriptor#mDependentOn:Ljava/util/Vector;
  mDependentOn: JavaVector<unknown> | null = null;
  // @port java:org.adl.datamodels.DMElementDescriptor#mIsUnique:Z
  mIsUnique: boolean = false;
  // @port java:org.adl.datamodels.DMElementDescriptor#mWriteOnce:Z
  mWriteOnce: boolean = false;
  // @port java:org.adl.datamodels.DMElementDescriptor#mValueSPM:I
  mValueSPM: number = 0;
  // @port java:org.adl.datamodels.DMElementDescriptor#mSPM:I
  mSPM: number = 0;
  // @port java:org.adl.datamodels.DMElementDescriptor#mOldSPM:I
  mOldSPM: number = 0;
  // @port java:org.adl.datamodels.DMElementDescriptor#mMaximum:Z
  mMaximum: boolean = false;
  // @port java:org.adl.datamodels.DMElementDescriptor#mShowChildren:Z
  mShowChildren: boolean = false;
  // @port java:org.adl.datamodels.DMElementDescriptor#mValidator:Lorg/adl/datamodels/DMTypeValidator;
  mValidator: DMTypeValidator | null = null;

  // @port java:org.adl.datamodels.DMElementDescriptor#<init>(Ljava/lang/String;Ljava/util/Vector;I)V
  private init$SOI(string: string | null, vector: JavaVector<unknown> | null, n: number): void {
    // super(): java.lang.Object
    this.mBinding = null;
    this.mChildren = null;
    this.mIsReadable = true;
    this.mIsWriteable = true;
    this.mDelimiters = null;
    this.mInitial = null;
    this.mDependentOn = null;
    this.mIsUnique = false;
    this.mWriteOnce = false;
    this.mValueSPM = -1;
    this.mSPM = -1;
    this.mOldSPM = -1;
    this.mMaximum = false;
    this.mShowChildren = true;
    this.mValidator = null;
    this.mBinding = string;
    this.mChildren = vector;
    this.mSPM = n;
  }
  static new$SOI(string: string | null, vector: JavaVector<unknown> | null, n: number): DMElementDescriptor {
    const o = new DMElementDescriptor();
    o.init$SOI(string, vector, n);
    return o;
  }

  // @port java:org.adl.datamodels.DMElementDescriptor#<init>(Ljava/lang/String;Ljava/util/Vector;)V
  private init$SO(string: string | null, vector: JavaVector<unknown> | null): void {
    // super(): java.lang.Object
    this.mBinding = null;
    this.mChildren = null;
    this.mIsReadable = true;
    this.mIsWriteable = true;
    this.mDelimiters = null;
    this.mInitial = null;
    this.mDependentOn = null;
    this.mIsUnique = false;
    this.mWriteOnce = false;
    this.mValueSPM = -1;
    this.mSPM = -1;
    this.mOldSPM = -1;
    this.mMaximum = false;
    this.mShowChildren = true;
    this.mValidator = null;
    this.mBinding = string;
    this.mChildren = vector;
  }
  static new$SO(string: string | null, vector: JavaVector<unknown> | null): DMElementDescriptor {
    const o = new DMElementDescriptor();
    o.init$SO(string, vector);
    return o;
  }

  // @port java:org.adl.datamodels.DMElementDescriptor#<init>(Ljava/lang/String;Ljava/lang/String;Lorg/adl/datamodels/DMTypeValidator;)V
  private init$SSO(string: string | null, string2: string | null, dMTypeValidator: DMTypeValidator | null): void {
    // super(): java.lang.Object
    this.mBinding = null;
    this.mChildren = null;
    this.mIsReadable = true;
    this.mIsWriteable = true;
    this.mDelimiters = null;
    this.mInitial = null;
    this.mDependentOn = null;
    this.mIsUnique = false;
    this.mWriteOnce = false;
    this.mValueSPM = -1;
    this.mSPM = -1;
    this.mOldSPM = -1;
    this.mMaximum = false;
    this.mShowChildren = true;
    this.mValidator = null;
    this.mBinding = string;
    this.mInitial = string2;
    this.mValidator = dMTypeValidator;
  }
  static new$SSO(string: string | null, string2: string | null, dMTypeValidator: DMTypeValidator | null): DMElementDescriptor {
    const o = new DMElementDescriptor();
    o.init$SSO(string, string2, dMTypeValidator);
    return o;
  }

  // @port java:org.adl.datamodels.DMElementDescriptor#<init>(Ljava/lang/String;Ljava/lang/String;ILorg/adl/datamodels/DMTypeValidator;)V
  private init$SSIO(string: string | null, string2: string | null, n: number, dMTypeValidator: DMTypeValidator | null): void {
    // super(): java.lang.Object
    this.mBinding = null;
    this.mChildren = null;
    this.mIsReadable = true;
    this.mIsWriteable = true;
    this.mDelimiters = null;
    this.mInitial = null;
    this.mDependentOn = null;
    this.mIsUnique = false;
    this.mWriteOnce = false;
    this.mValueSPM = -1;
    this.mSPM = -1;
    this.mOldSPM = -1;
    this.mMaximum = false;
    this.mShowChildren = true;
    this.mValidator = null;
    this.mBinding = string;
    this.mInitial = string2;
    this.mValueSPM = n;
    this.mValidator = dMTypeValidator;
  }
  static new$SSIO(string: string | null, string2: string | null, n: number, dMTypeValidator: DMTypeValidator | null): DMElementDescriptor {
    const o = new DMElementDescriptor();
    o.init$SSIO(string, string2, n, dMTypeValidator);
    return o;
  }

  // @port java:org.adl.datamodels.DMElementDescriptor#clone()Ljava/lang/Object;
  clone(): object {
    try {
      return javaClone(this); // super.clone()
      // Dead in the original: the class implements Cloneable, so Object.clone() never throws CloneNotSupportedException.
      /* node:coverage ignore next */
    } catch ($e) { const cloneNotSupportedException = caught($e, "CloneNotSupportedException"); throwJava("InternalError", cloneNotSupportedException.toString()); }
  }
}

registerClass(DMElementDescriptor);
