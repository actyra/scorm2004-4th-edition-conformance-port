// @port java:org.adl.datamodels.DMElement
// Translated from port/decompiled/cfr/cmidatamodel/org/adl/datamodels/DMElement.java (Vineflower's text is
// the same).
// implements java.io.Serializable: a marker interface with no members.
//
// The protected collections are typed by what fills them (translation-conventions.md section 4, "Casts",
// site C6): every write is in cmidatamodel, by the five subclasses and putChild. mChildrenBindings holds
// descriptor bindings (String), mChildren maps a binding to a DMElement, mDelimiters holds DMDelimiter and
// mRecords holds DMElement.
//
// Kept as the original has them:
// - getDMElementBindingString() reads mDescription.mBinding with no null check: an element with no
//   descriptor throws NullPointerException. Count, Children and Version override it.
// - getDotNotation walks up mParent to the root and asks the data model for its binding there; a descriptor
//   or binding missing on the way makes that level "ERROR", and the parent's text before it is dropped.
import type { DMElementDescriptor } from "./DMElementDescriptor.ts";
import type { DMDelimiter } from "./DMDelimiter.ts";
import type { DMProcessingInfo } from "./DMProcessingInfo.ts";
import type { DMRequest } from "./DMRequest.ts";
import type { DataModel } from "./DataModel.ts";
import type { RequestToken } from "./RequestToken.ts";
import { JavaHashtable } from "../../../java/Hashtable.ts";
import { deref, javaValueOf, type JavaVector } from "../../../java/runtime.ts";
import { registerClass } from "../../../java/classes.ts";

export abstract class DMElement {
  static readonly $javaName: string = "org.adl.datamodels.DMElement";

  // @port java:org.adl.datamodels.DMElement#mDescription:Lorg/adl/datamodels/DMElementDescriptor;
  protected mDescription: DMElementDescriptor | null = null;
  // @port java:org.adl.datamodels.DMElement#mParent:Lorg/adl/datamodels/DMElement;
  protected mParent: DMElement | null = null;
  // @port java:org.adl.datamodels.DMElement#mChildrenBindings:Ljava/util/Vector;
  protected mChildrenBindings: JavaVector<string | null> | null = null;
  // @port java:org.adl.datamodels.DMElement#mChildren:Ljava/util/Hashtable;
  protected mChildren: JavaHashtable<string | null, DMElement | null> | null = null;
  // @port java:org.adl.datamodels.DMElement#mRecords:Ljava/util/Vector;
  protected mRecords: JavaVector<DMElement> | null = null;
  // @port java:org.adl.datamodels.DMElement#mValue:Ljava/lang/String;
  protected mValue: string | null = null;
  // @port java:org.adl.datamodels.DMElement#mDelimiters:Ljava/util/Vector;
  protected mDelimiters: JavaVector<DMDelimiter> | null = null;
  // @port java:org.adl.datamodels.DMElement#mInitialized:Z
  protected mInitialized: boolean = false;
  // @port java:org.adl.datamodels.DMElement#mTruncSPM:Z
  protected mTruncSPM: boolean = false;
  // @port java:org.adl.datamodels.DMElement#mSetBySCO:Z
  protected mSetBySCO: boolean = false;

  // @port java:org.adl.datamodels.DMElement#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
    this.mDescription = null;
    this.mParent = null;
    this.mChildrenBindings = null;
    this.mChildren = null;
    this.mRecords = null;
    this.mValue = null;
    this.mDelimiters = null;
    this.mInitialized = false;
    this.mTruncSPM = false;
    this.mSetBySCO = false;
  }

  // @port java:org.adl.datamodels.DMElement#getDMElementBindingString()Ljava/lang/String;
  getDMElementBindingString(): string | null {
    return deref(this.mDescription).mBinding;
  }

  // @port java:org.adl.datamodels.DMElement#isInitialized()Z
  isInitialized(): boolean {
    return this.mInitialized;
  }

  // @port java:org.adl.datamodels.DMElement#getDescription()Lorg/adl/datamodels/DMElementDescriptor;
  getDescription(): DMElementDescriptor | null {
    return this.mDescription;
  }

  // @port java:org.adl.datamodels.DMElement#setDescription(Lorg/adl/datamodels/DMElementDescriptor;)V
  setDescription(dMElementDescriptor: DMElementDescriptor | null): void {
    this.mDescription = dMElementDescriptor;
  }

  // @port java:org.adl.datamodels.DMElement#putChild(Ljava/lang/String;Lorg/adl/datamodels/DMElement;)V
  putChild(string: string | null, dMElement: DMElement | null): void {
    if (this.mChildren === null) {
      this.mChildren = new JavaHashtable<string | null, DMElement | null>();
    }
    this.mChildren.put(string, dMElement);
  }

  // @port java:org.adl.datamodels.DMElement#getValue(Lorg/adl/datamodels/RequestToken;ZZLorg/adl/datamodels/DMProcessingInfo;)I
  abstract getValue(var1: RequestToken | null, var2: boolean, var3: boolean, var4: DMProcessingInfo | null): number;

  // @port java:org.adl.datamodels.DMElement#setValue(Lorg/adl/datamodels/RequestToken;Z)I
  abstract setValue(var1: RequestToken | null, var2: boolean): number;

  // @port java:org.adl.datamodels.DMElement#equals(Lorg/adl/datamodels/RequestToken;Z)I
  abstract equals$OZ(var1: RequestToken | null, var2: boolean): number;

  // @port java:org.adl.datamodels.DMElement#equals(Lorg/adl/datamodels/RequestToken;)I
  equals$RequestToken(requestToken: RequestToken | null): number {
    return this.equals$OZ(requestToken, true);
  }

  // @port java:org.adl.datamodels.DMElement#validate(Lorg/adl/datamodels/RequestToken;)I
  abstract validate(var1: RequestToken | null): number;

  // @port java:org.adl.datamodels.DMElement#processRequest(Lorg/adl/datamodels/DMRequest;Lorg/adl/datamodels/DMProcessingInfo;)I
  abstract processRequest(var1: DMRequest | null, var2: DMProcessingInfo | null): number;

  // @port java:org.adl.datamodels.DMElement#getDotNotation(Lorg/adl/datamodels/DataModel;)Ljava/lang/String;
  protected getDotNotation(dataModel: DataModel | null): string | null {
    let string: string | null = "";
    if (this.mParent !== null) {
      string = string + this.mParent.getDotNotation(dataModel);
      if (this.mDescription !== null) {
        if (this.mDescription.mBinding !== null) {
          string = string + "." + this.mDescription.mBinding;
          if (this.mDescription.mOldSPM > 0) {
            string = string + ".n";
          }
        } else {
          string = "ERROR";
        }
      } else {
        string = "ERROR";
      }
    } else {
      string = deref(dataModel).getDMBindingString();
    }
    return string;
  }

  // @port java:org.adl.datamodels.DMElement#setBySCO(Z)V
  setBySCO(bl: boolean): void {
    this.mSetBySCO = bl;
  }

  // @port java:org.adl.datamodels.DMElement#doGeneralGet(ZZLorg/adl/datamodels/DMProcessingInfo;)I
  protected doGeneralGet(bl: boolean, bl2: boolean, dMProcessingInfo: DMProcessingInfo | null): number {
    let n = 0;
    if (deref(this.mDescription).mSPM === -1) {
      if (this.mDescription!.mIsReadable || bl) {
        if (this.mInitialized) {
          deref(dMProcessingInfo).mValue = "";
          if (this.mDelimiters !== null) {
            for (let i = 0; i < this.mDelimiters.size(); ++i) {
              const dMDelimiter = this.mDelimiters.elementAt(i);
              dMProcessingInfo!.mValue = dMProcessingInfo!.mValue + deref(dMDelimiter).getDotNotation(bl2);
            }
          }
          dMProcessingInfo!.mValue = dMProcessingInfo!.mValue + javaValueOf(this.mValue); // string concatenation: null is "null"
        } else {
          n = 403;
        }
      } else {
        n = 405;
      }
    } else {
      n = 401;
    }
    return n;
  }
}

registerClass(DMElement);
