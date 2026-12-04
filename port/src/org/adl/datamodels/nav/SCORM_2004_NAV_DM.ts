// @port java:org.adl.datamodels.nav.SCORM_2004_NAV_DM
// Translated from port/decompiled/cfr/cmidatamodel/org/adl/datamodels/nav/SCORM_2004_NAV_DM.java, read
// beside Vineflower (the same control flow in every method).
// implements java.io.Serializable: a marker interface with no members.
// The adl.* data model: adl.nav.request, adl.nav.request_valid.{continue,previous,choice,jump} and the
// adl.data records (id, store).
//
// mNavRequests, mCurRequest and mJumpLocation are package-private: SCORM_2004_NAV_DMElement reads and writes
// them. mElements maps the two top-level bindings ("nav", "data") to their elements (filled only here).
// DATA_STORE_SPM and DATA_SPM are compile-time constants, inlined by javac where used.
//
// Kept as the original has them:
// - getNavRequest() maps the current request to the sequencer's request codes as text ("3" continue,
//   "4" previous, ...), and returns a choice request's target itself.
// - setValue(), validate() and equals() expect a SetValue request, whose last token is the value. Handed a
//   GetValue request that names a leaf (DMRequest("adl.nav.request")), no token is left after the element:
//   setValue() reads mValue of its fresh DMProcessingInfo, which only an _access request sets, and
//   validate() and equals() use the missing token; all three throw NullPointerException. A request that
//   names a group is answered 401 by findElement first.
import { DataModel } from "../DataModel.ts";
import type { DMElement } from "../DMElement.ts";
import { DMElementDescriptor } from "../DMElementDescriptor.ts";
import { DMDelimiterDescriptor } from "../DMDelimiterDescriptor.ts";
import { DMProcessingInfo } from "../DMProcessingInfo.ts";
import { DMRequest } from "../DMRequest.ts";
import { SPMRangeValidator } from "../datatypes/SPMRangeValidator.ts";
import { URIValidator } from "../datatypes/URIValidator.ts";
import { VocabularyValidator } from "../datatypes/VocabularyValidator.ts";
import { SCORM_2004_NAV_DMElement } from "./SCORM_2004_NAV_DMElement.ts";
import type { ADLValidRequests } from "../../sequencer/ADLValidRequests.ts";
import { JavaHashtable } from "../../../../java/Hashtable.ts";
import { JavaVector, deref } from "../../../../java/runtime.ts";
import { registerClass } from "../../../../java/classes.ts";

export class SCORM_2004_NAV_DM extends DataModel {
  static override readonly $javaName: string = "org.adl.datamodels.nav.SCORM_2004_NAV_DM";

  // @port java:org.adl.datamodels.nav.SCORM_2004_NAV_DM#DATA_STORE_SPM:I
  static readonly DATA_STORE_SPM: number = 64000;
  // @port java:org.adl.datamodels.nav.SCORM_2004_NAV_DM#DATA_SPM:I
  static readonly DATA_SPM: number = 250;
  // @port java:org.adl.datamodels.nav.SCORM_2004_NAV_DM#mNavRequests:Lorg/adl/sequencer/ADLValidRequests;
  mNavRequests: ADLValidRequests | null = null;
  // @port java:org.adl.datamodels.nav.SCORM_2004_NAV_DM#mCurRequest:Ljava/lang/String;
  mCurRequest: string | null = null;
  // @port java:org.adl.datamodels.nav.SCORM_2004_NAV_DM#mJumpLocation:Ljava/lang/String;
  mJumpLocation: string | null = null;
  // @port java:org.adl.datamodels.nav.SCORM_2004_NAV_DM#mBinding:Ljava/lang/String;
  private mBinding$$SCORM_2004_NAV_DM: string | null = null;
  // @port java:org.adl.datamodels.nav.SCORM_2004_NAV_DM#mElements:Ljava/util/Hashtable;
  private mElements$$SCORM_2004_NAV_DM: JavaHashtable<string | null, DMElement> | null = null;

  // @port java:org.adl.datamodels.nav.SCORM_2004_NAV_DM#<init>()V
  protected override init$(): void {
    super.init$();
    this.mNavRequests = null;
    this.mCurRequest = null;
    this.mJumpLocation = null;
    this.mBinding$$SCORM_2004_NAV_DM = "adl";
    this.mElements$$SCORM_2004_NAV_DM = null;
    let vector: JavaVector<unknown> | null = null;
    let sCORM_2004_NAV_DMElement: SCORM_2004_NAV_DMElement | null = null;
    let dMElementDescriptor: DMElementDescriptor | null = null;
    let dMDelimiterDescriptor: DMDelimiterDescriptor | null = null;
    this.mElements$$SCORM_2004_NAV_DM = new JavaHashtable<string | null, DMElement>();
    vector = new JavaVector<unknown>();
    const stringArray: (string | null)[] = ["continue", "previous", "choice", "exit", "exitAll", "abandon", "abandonAll", "suspendAll", "_none_", "jump"];
    dMElementDescriptor = DMElementDescriptor.new$SSO("request", "_none_", VocabularyValidator.new$AS(stringArray));
    dMDelimiterDescriptor = DMDelimiterDescriptor.new$SSO("target", null, URIValidator.new$());
    dMElementDescriptor.mDelimiters = new JavaVector<unknown>();
    dMElementDescriptor.mDelimiters.add(dMDelimiterDescriptor);
    vector.add(dMElementDescriptor);
    const vector2 = new JavaVector<unknown>();
    const stringArray2: (string | null)[] = ["true", "false", "unknown"];
    dMElementDescriptor = DMElementDescriptor.new$SSO("continue", "unknown", VocabularyValidator.new$AS(stringArray2));
    dMElementDescriptor.mIsWriteable = false;
    vector2.add(dMElementDescriptor);
    dMElementDescriptor = DMElementDescriptor.new$SSO("previous", "unknown", VocabularyValidator.new$AS(stringArray2));
    dMElementDescriptor.mIsWriteable = false;
    vector2.add(dMElementDescriptor);
    dMElementDescriptor = DMElementDescriptor.new$SSO("choice", "unknown", VocabularyValidator.new$AS(stringArray2));
    dMElementDescriptor.mIsWriteable = false;
    vector2.add(dMElementDescriptor);
    dMElementDescriptor = DMElementDescriptor.new$SSO("jump", "unknown", VocabularyValidator.new$AS(stringArray2));
    dMElementDescriptor.mIsWriteable = false;
    vector2.add(dMElementDescriptor);
    dMElementDescriptor = DMElementDescriptor.new$SO("request_valid", vector2);
    vector.add(dMElementDescriptor);
    dMElementDescriptor = DMElementDescriptor.new$SO("nav", vector);
    sCORM_2004_NAV_DMElement = SCORM_2004_NAV_DMElement.new$OOO(dMElementDescriptor, null, this);
    this.mElements$$SCORM_2004_NAV_DM.put(dMElementDescriptor.mBinding, sCORM_2004_NAV_DMElement);
    vector = new JavaVector<unknown>();
    dMElementDescriptor = DMElementDescriptor.new$SSIO("id", null, 4000, URIValidator.new$IS(4000, "long_identifier_type"));
    dMElementDescriptor.mIsWriteable = false;
    dMElementDescriptor.mIsUnique = true;
    vector.add(dMElementDescriptor);
    dMElementDescriptor = DMElementDescriptor.new$SSIO("store", null, 64000, SPMRangeValidator.new$I(64000));
    dMElementDescriptor.mDependentOn = new JavaVector<unknown>();
    dMElementDescriptor.mDependentOn.add("id"); // new String("id")
    vector.add(dMElementDescriptor);
    dMElementDescriptor = DMElementDescriptor.new$SOI("data", vector, 250);
    sCORM_2004_NAV_DMElement = SCORM_2004_NAV_DMElement.new$OOO(dMElementDescriptor, null, this);
    this.mElements$$SCORM_2004_NAV_DM.put(dMElementDescriptor.mBinding, sCORM_2004_NAV_DMElement);
  }
  static new$(): SCORM_2004_NAV_DM {
    const o = new SCORM_2004_NAV_DM();
    o.init$();
    return o;
  }

  // @port java:org.adl.datamodels.nav.SCORM_2004_NAV_DM#equals(Lorg/adl/datamodels/DMRequest;Z)I
  equals$OZ(dMRequest: DMRequest | null, bl: boolean): number {
    let n = 0;
    const dMProcessingInfo = DMProcessingInfo.new$();
    n = this.findElement$$SCORM_2004_NAV_DM(dMRequest, dMProcessingInfo);
    if (n === 0) {
      const requestToken = dMRequest!.getNextToken();
      n = !dMRequest!.hasMoreTokens() ? (deref(requestToken).getType() === 3 ? deref(dMProcessingInfo.mElement).equals$RequestToken(requestToken) : 9000) : 9000;
    }
    return n;
  }

  // @port java:org.adl.datamodels.nav.SCORM_2004_NAV_DM#getDMBindingString()Ljava/lang/String;
  getDMBindingString(): string | null {
    return this.mBinding$$SCORM_2004_NAV_DM;
  }

  // @port java:org.adl.datamodels.nav.SCORM_2004_NAV_DM#getDMElement(Ljava/lang/String;)Lorg/adl/datamodels/DMElement;
  getDMElement(string: string | null): DMElement | null {
    const dMElement = this.mElements$$SCORM_2004_NAV_DM!.get(string);
    return dMElement;
  }

  // @port java:org.adl.datamodels.nav.SCORM_2004_NAV_DM#getNavRequest()Ljava/lang/String;
  getNavRequest(): string | null {
    let string: string | null = null;
    let n = 0;
    if (this.mCurRequest !== null) {
      if (this.mCurRequest === "continue") {
        n = 3;
      } else if (this.mCurRequest === "previous") {
        n = 4;
      } else if (this.mCurRequest === "exit") {
        n = 8;
      } else if (this.mCurRequest === "exitAll") {
        n = 9;
      } else if (this.mCurRequest === "abandon") {
        n = 5;
      } else if (this.mCurRequest === "abandonAll") {
        n = 6;
      } else if (this.mCurRequest === "suspendAll") {
        n = 7;
      } else if (this.mCurRequest === "_none_") {
        n = 0;
      } else if (this.mCurRequest === "jump") {
        n = 10;
      } else {
        string = this.mCurRequest;
      }
    }
    if (string === null) {
      string = String(n); // Integer.toString(int)
    }
    return string;
  }

  // @port java:org.adl.datamodels.nav.SCORM_2004_NAV_DM#getValue(Lorg/adl/datamodels/DMRequest;Lorg/adl/datamodels/DMProcessingInfo;)I
  getValue(dMRequest: DMRequest | null, dMProcessingInfo: DMProcessingInfo | null): number {
    let n = 0;
    const dMProcessingInfo2 = DMProcessingInfo.new$();
    n = this.findElement$$SCORM_2004_NAV_DM(dMRequest, dMProcessingInfo2);
    if (n === 0) {
      const requestToken = dMRequest!.getNextToken();
      n = !dMRequest!.hasMoreTokens() ? deref(dMProcessingInfo2.mElement).getValue(requestToken, dMRequest!.isAdminRequest(), dMRequest!.supplyDefaultDelimiters(), dMProcessingInfo) : 9000;
    }
    return n;
  }

  // @port java:org.adl.datamodels.nav.SCORM_2004_NAV_DM#initialize()I
  initialize(): number {
    return 0;
  }

  // @port java:org.adl.datamodels.nav.SCORM_2004_NAV_DM#setValidRequests(Lorg/adl/sequencer/ADLValidRequests;)V
  setValidRequests(aDLValidRequests: ADLValidRequests | null): void {
    this.mNavRequests = aDLValidRequests;
  }

  // @port java:org.adl.datamodels.nav.SCORM_2004_NAV_DM#setValue(Lorg/adl/datamodels/DMRequest;)I
  setValue$O(dMRequest: DMRequest | null): number {
    return this.setValue$OZ(dMRequest, false);
  }

  // @port java:org.adl.datamodels.nav.SCORM_2004_NAV_DM#setValue(Lorg/adl/datamodels/DMRequest;Z)I
  setValue$OZ(dMRequest: DMRequest | null, bl: boolean): number {
    let n = 0;
    const dMProcessingInfo = DMProcessingInfo.new$();
    n = this.findElement$$SCORM_2004_NAV_DM(dMRequest, dMProcessingInfo);
    if (n === 0) {
      const requestToken = dMRequest!.getNextToken();
      if (requestToken === null && deref(dMProcessingInfo.mValue) === "_access") {
        return n;
      }
      if (!dMRequest!.hasMoreTokens()) {
        if (deref(requestToken).getType() === 3) {
          if (n === 0 && (n = deref(dMProcessingInfo.mElement).setValue(requestToken, dMRequest!.isAdminRequest())) === 0) {
            dMProcessingInfo.mElement!.setBySCO(bl);
          }
        } else {
          n = 9000;
        }
      } else {
        n = 9000;
      }
    }
    return n;
  }

  // @port java:org.adl.datamodels.nav.SCORM_2004_NAV_DM#showAllElements()V
  showAllElements(): void {}

  // @port java:org.adl.datamodels.nav.SCORM_2004_NAV_DM#terminate()I
  terminate(): number {
    const dMRequest = DMRequest.new$SSZ("adl.nav.request", "_none_", true);
    dMRequest.getNextToken();
    this.setValue$O(dMRequest);
    this.mCurRequest = null;
    this.mNavRequests = null;
    return 0;
  }

  // @port java:org.adl.datamodels.nav.SCORM_2004_NAV_DM#validate(Lorg/adl/datamodels/DMRequest;)I
  validate(dMRequest: DMRequest | null): number {
    let n = 0;
    const dMProcessingInfo = DMProcessingInfo.new$();
    n = this.findElement$$SCORM_2004_NAV_DM(dMRequest, dMProcessingInfo);
    if (n === 0) {
      const requestToken = dMRequest!.getNextToken();
      n = !dMRequest!.hasMoreTokens() ? (deref(requestToken).getType() === 3 ? deref(dMProcessingInfo.mElement).validate(requestToken) : 9000) : 9000;
    }
    return n;
  }

  // @port java:org.adl.datamodels.nav.SCORM_2004_NAV_DM#getJumpLocation()Ljava/lang/String;
  getJumpLocation(): string | null {
    return this.mJumpLocation;
  }

  // @port java:org.adl.datamodels.nav.SCORM_2004_NAV_DM#findElement(Lorg/adl/datamodels/DMRequest;Lorg/adl/datamodels/DMProcessingInfo;)I
  private findElement$$SCORM_2004_NAV_DM(dMRequest: DMRequest | null, dMProcessingInfo: DMProcessingInfo): number {
    let n = 0;
    let requestToken = deref(dMRequest).getNextToken();
    if (requestToken !== null && requestToken.getType() === 1) {
      let dMElement = this.mElements$$SCORM_2004_NAV_DM!.get(requestToken.getValue());
      if (dMElement !== null) {
        dMProcessingInfo.mElement = dMElement;
        requestToken = dMRequest!.getCurToken();
        let bl = false;
        if (requestToken !== null) {
          if (dMRequest!.isGetValueRequest()) {
            if (requestToken.getType() === 4) {
              bl = true;
            // Dead in the original: a GetValue request (DMRequest(String) or DMRequest(String, boolean, boolean)) has no value token; parseElement makes tokens of types 0, 1, 2 and 4, and only parseValue makes type 3.
            /* node:coverage ignore next */
            } else if (requestToken.getType() === 3) { n = 9000; bl = true; }
          } else if (requestToken.getType() === 3) {
            bl = true;
          } else if (requestToken.getType() === 4) {
            n = 9000;
            bl = true;
          }
        }
        // The loop is Vineflower's text (an if/else like the one above); CFR writes the same tests with continue.
        while (!bl && dMRequest!.hasMoreTokens() && n === 0) {
          n = deref(dMElement).processRequest(dMRequest, dMProcessingInfo);
          if (n === 0) {
            dMElement = dMProcessingInfo.mElement;
          } else {
            dMProcessingInfo.mElement = null;
          }
          requestToken = dMRequest!.getCurToken();
          if (requestToken !== null) {
            if (dMRequest!.isGetValueRequest()) {
              if (requestToken.getType() === 4) {
                bl = true;
              // Dead in the original: as above, a GetValue request has no type 3 token.
              /* node:coverage ignore next */
              } else if (requestToken.getType() === 3) { n = 9000; bl = true; }
            } else if (requestToken.getType() === 3) {
              bl = true;
            } else if (requestToken.getType() === 4) {
              n = 9000;
              bl = true;
            }
          }
        }
      } else {
        n = 401;
      }
    } else {
      n = 9000;
    }
    if (n === 0 && deref(deref(dMProcessingInfo.mElement).getDescription()).mChildren !== null) {
      n = 401;
    }
    return n;
  }
}

registerClass(SCORM_2004_NAV_DM);
