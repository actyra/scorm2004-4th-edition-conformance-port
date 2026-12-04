// @port java:org.adl.datamodels.nav.SCORM_2004_NAV_DMElement
// Translated from port/decompiled/cfr/cmidatamodel/org/adl/datamodels/nav/SCORM_2004_NAV_DMElement.java, read
// beside Vineflower. Two methods follow Vineflower's text, where CFR's is not what the class file does:
// - validate(): CFR declares the delimiter index `n` without a value and assigns it only inside the
//   `mDelimiters != null` branch, then reads it after (Java would not compile that). Vineflower and the
//   class file set it to 0 first (javap: iconst_0 istore before the ifnull on mDelimiters).
// - equals(): CFR's `int n5 = n3 = (Boolean)... == false ? 1 : 0` is Vineflower's `!(Boolean)...` test;
//   the loops are written as Vineflower has them.
// The other methods are CFR's text; Vineflower's is the same control flow.
// implements java.io.Serializable: a marker interface with no members.
//
// Casts (translation-conventions.md section 4, site C8): elements of a descriptor's mChildren are
// DMElementDescriptor, of its mDelimiters DMDelimiterDescriptor, of its mDependentOn String. Those Vectors
// are filled only by the data models' constructors (SCORM_2004_DM, SCORM_2004_NAV_DM) and by
// SCORM_2004_DMElement for interactions, each with that one type. mChoice values are ADLTOC (site C9):
// no Test Suite class fills mChoice or calls setValidRequests, so that comes from whoever embeds the model.
//
// Kept as the original has them:
// - getValue() for a request_valid element is answered from the ADLValidRequests given to
//   SCORM_2004_NAV_DM.setValidRequests only for "choice" and "jump" with a {target=...} delimiter. For "continue" and "previous" (and for choice/jump
//   with no target) doGeneralGet answers: the stored value, "unknown" as initialized. The lookups written
//   for continue and previous cannot be reached; they are exempted below with the reason.
// - setValue() marks a delimiter as seen with add(i, false), which inserts rather than replaces, so a
//   delimiter name given twice is taken twice, and the seen-list grows.
// - A record's descriptor is a clone of the parent's ("data"), with mSPM set to -1.
import { DMElement } from "../DMElement.ts";
import { DMDelimiter } from "../DMDelimiter.ts";
import type { DMDelimiterDescriptor } from "../DMDelimiterDescriptor.ts";
import { DMElementDescriptor } from "../DMElementDescriptor.ts";
import type { DMProcessingInfo } from "../DMProcessingInfo.ts";
import type { DMRequest } from "../DMRequest.ts";
import type { RequestToken } from "../RequestToken.ts";
import { Children } from "../Children.ts";
import { Count } from "../Count.ts";
import { URIValidator } from "../datatypes/URIValidator.ts";
import type { SCORM_2004_NAV_DM } from "./SCORM_2004_NAV_DM.ts";
import type { ADLTOC } from "../../sequencer/ADLTOC.ts";
import { JavaHashtable } from "../../../../java/Hashtable.ts";
import { JavaVector, at, deref, javaValueOf, parseJavaInt } from "../../../../java/runtime.ts";
import { javaSplit } from "../../../../java/regex.ts";
import { javaBooleanValueOf } from "../../../../java/casing.ts";
import { registerClass } from "../../../../java/classes.ts";

export class SCORM_2004_NAV_DMElement extends DMElement {
  static override readonly $javaName: string = "org.adl.datamodels.nav.SCORM_2004_NAV_DMElement";

  // @port java:org.adl.datamodels.nav.SCORM_2004_NAV_DMElement#mDM:Lorg/adl/datamodels/nav/SCORM_2004_NAV_DM;
  private mDM$$SCORM_2004_NAV_DMElement: SCORM_2004_NAV_DM | null = null;

  // @port java:org.adl.datamodels.nav.SCORM_2004_NAV_DMElement#<init>()V
  protected override init$(): void {
    super.init$();
    this.mDM$$SCORM_2004_NAV_DMElement = null;
  }
  static new$(): SCORM_2004_NAV_DMElement {
    const o = new SCORM_2004_NAV_DMElement();
    o.init$();
    return o;
  }

  // @port java:org.adl.datamodels.nav.SCORM_2004_NAV_DMElement#<init>(Lorg/adl/datamodels/DMElementDescriptor;Lorg/adl/datamodels/DMElement;Lorg/adl/datamodels/nav/SCORM_2004_NAV_DM;)V
  protected init$OOO(dMElementDescriptor: DMElementDescriptor | null, dMElement: DMElement | null, sCORM_2004_NAV_DM: SCORM_2004_NAV_DM | null): void {
    super.init$();
    this.mDM$$SCORM_2004_NAV_DMElement = null;
    this.mDescription = dMElementDescriptor;
    this.mParent = dMElement;
    this.mDM$$SCORM_2004_NAV_DMElement = sCORM_2004_NAV_DM;
    if (deref(this.mDescription).mSPM !== -1 && this.mDescription!.mChildren !== null) {
      this.mRecords = new JavaVector<DMElement>();
    }
    if (this.mDescription!.mChildren !== null) {
      this.mChildrenBindings = new JavaVector<string | null>();
      for (let i = 0; i < this.mDescription!.mChildren.size(); ++i) {
        const dMElementDescriptor2 = this.mDescription!.mChildren.elementAt(i) as DMElementDescriptor | null;
        this.mChildrenBindings.add(deref(dMElementDescriptor2).mBinding);
        if (this.mRecords !== null) continue;
        if (this.mChildren === null) {
          this.mChildren = new JavaHashtable<string | null, DMElement | null>();
        }
        const sCORM_2004_NAV_DMElement = SCORM_2004_NAV_DMElement.new$OOO(dMElementDescriptor2, this, sCORM_2004_NAV_DM);
        this.mChildren.put(dMElementDescriptor2!.mBinding, sCORM_2004_NAV_DMElement);
      }
    } else {
      if (this.mDescription!.mDelimiters !== null) {
        this.mDelimiters = new JavaVector<DMDelimiter>();
        for (let i = 0; i < this.mDescription!.mDelimiters.size(); ++i) {
          const dMDelimiterDescriptor = this.mDescription!.mDelimiters.elementAt(i) as DMDelimiterDescriptor | null;
          const dMDelimiter = DMDelimiter.new$O(dMDelimiterDescriptor);
          this.mDelimiters.add(dMDelimiter);
        }
      }
      if (this.mDescription!.mInitial !== null) {
        this.mValue = this.mDescription!.mInitial;
        this.mInitialized = true;
      } else {
        this.mInitialized = false;
        this.mValue = ""; // new String("")
      }
    }
  }
  static new$OOO(dMElementDescriptor: DMElementDescriptor | null, dMElement: DMElement | null, sCORM_2004_NAV_DM: SCORM_2004_NAV_DM | null): SCORM_2004_NAV_DMElement {
    const o = new SCORM_2004_NAV_DMElement();
    o.init$OOO(dMElementDescriptor, dMElement, sCORM_2004_NAV_DM);
    return o;
  }

  // @port java:org.adl.datamodels.nav.SCORM_2004_NAV_DMElement#equals(Lorg/adl/datamodels/RequestToken;Z)I
  equals$OZ(requestToken: RequestToken | null, bl: boolean): number {
    let n = 9500;
    if (this.mValue !== null && requestToken !== null) {
      let bl2 = true;
      n = this.validate(requestToken);
      if (n === 406) {
        bl2 = false;
      }
      if (bl2) {
        let n2 = 0;
        if (this.mDelimiters !== null) {
          const vector = new JavaVector<boolean>();
          for (let n4 = 0; n4 < this.mDelimiters.size(); n4++) {
            vector.add(false); // new Boolean(false)
          }
          for (let bl4 = true; n2 < requestToken.getDelimiterCount() && bl4 && bl2; n2++) {
            const requestDelimiter = deref(requestToken.getDelimiterAt(n2));
            bl4 = false;
            for (let n3 = 0; n3 < this.mDelimiters.size(); n3++) {
              const dMDelimiter = this.mDelimiters.elementAt(n3);
              if (deref(deref(dMDelimiter.mDescription).mName) === requestDelimiter.getName()) {
                const bl3 = vector.elementAt(n3);
                if (bl3) {
                  break;
                }
                bl4 = true;
                vector.set(n3, true); // new Boolean(true)
                if (dMDelimiter.mValue === null) {
                  if (dMDelimiter.mDescription!.mDefault === null) {
                    bl2 = false;
                    break;
                  }
                  if (dMDelimiter.mDescription!.mValidator === null) {
                    bl2 = bl2 && dMDelimiter.mDescription!.mDefault === requestDelimiter.getValue();
                    break;
                  }
                  bl2 = bl2 && dMDelimiter.mDescription!.mValidator.compare$SSO(dMDelimiter.mDescription!.mDefault, requestDelimiter.getValue(), null);
                  break;
                }
                if (dMDelimiter.mDescription!.mValidator === null) {
                  bl2 = bl2 && dMDelimiter.mValue === requestDelimiter.getValue();
                  break;
                }
                bl2 = bl2 && dMDelimiter.mDescription!.mValidator.compare$SSO(dMDelimiter.mValue, requestDelimiter.getValue(), null);
                break;
              }
            }
          }
          if (bl2) {
            for (let i = 0; i < this.mDelimiters.size() && bl2; i++) {
              const unseen = !vector.elementAt(i);
              if (unseen) {
                const dMDelimiter = this.mDelimiters.elementAt(i);
                if (dMDelimiter.mValue !== null) {
                  bl2 = false;
                }
              }
            }
          }
        }
        if (bl2) {
          let string = requestToken.getValue();
          for (; n2 < requestToken.getDelimiterCount(); n2++) {
            const requestDelimiter = deref(requestToken.getDelimiterAt(n2));
            string = string + requestDelimiter.showDotNotation();
          }
          bl2 = deref(this.mDescription).mValidator === null ? deref(string) === this.mValue : this.mDescription!.mValidator!.compare$SSO(string, this.mValue, null);
        }
      }
      n = bl2 ? 9501 : 9502;
    }
    return n;
  }

  // @port java:org.adl.datamodels.nav.SCORM_2004_NAV_DMElement#getValue(Lorg/adl/datamodels/RequestToken;ZZLorg/adl/datamodels/DMProcessingInfo;)I
  getValue(requestToken: RequestToken | null, bl: boolean, bl2: boolean, dMProcessingInfo: DMProcessingInfo | null): number {
    let n = 0;
    let bl3 = false;
    let string: string | null = null;
    deref(dMProcessingInfo).mValue = "";
    if (requestToken !== null) {
      if (deref(deref(this.mDescription).mBinding) === "request") {
        n = 9000;
      } else if (this.mDescription!.mBinding === "choice" || this.mDescription!.mBinding === "jump") {
        if (requestToken.getDelimiterCount() === 1) {
          const object = deref(requestToken.getDelimiterAt(0));
          if (deref(object.getName()) === "target") {
            string = object.getValue();
            const uRIValidator = URIValidator.new$();
            n = uRIValidator.validate(string);
          } else {
            n = 1008;
          }
        } else {
          n = 1008;
        }
      } else {
        n = 401;
      }
    } else {
      n = this.doGeneralGet(bl, bl2, dMProcessingInfo);
      bl3 = 0 === n;
    }
    if (!(bl3 || (n !== 0 && n !== 9002))) {
      // Dead in the original: the block is entered only from the {target=...} path of the "choice" and "jump" elements, with URIValidator's 0 or 9002 ("request" with a token is 9000, doGeneralGet's 0 sets bl3 and its other codes are 401, 403 and 405). So the "request" arm is never taken, and string is the target: a RequestDelimiter value, made by substring, and validate(null) would be 9001.
      /* node:coverage ignore next */
      if (deref(this.mDescription!.mBinding) === "request") { dMProcessingInfo!.mValue = ""; if (deref(this.mValue) === "choice" || this.mValue === "jump") { if (this.mDelimiters !== null) { const object = this.mDelimiters.elementAt(0); dMProcessingInfo!.mValue = dMProcessingInfo!.mValue + object.getDotNotation(bl2); } else { n = 9001; } } dMProcessingInfo!.mValue = dMProcessingInfo!.mValue + javaValueOf(this.mValue); } else if (this.mDescription!.mBinding === "choice" && string === null) { n = 1008; }
      else if (this.mValue !== null) {
        dMProcessingInfo!.mValue = "unknown";
        if (deref(this.mDM$$SCORM_2004_NAV_DMElement).mNavRequests !== null) {
          // Dead in the original: the binding here is "choice" or "jump" (see above), so the continue and previous lookups are never made.
          /* node:coverage ignore next */
          if (this.mDescription!.mBinding === "continue") { dMProcessingInfo!.mValue = this.mDM$$SCORM_2004_NAV_DMElement!.mNavRequests!.mContinue || this.mDM$$SCORM_2004_NAV_DMElement!.mNavRequests!.mContinueExit ? "true" : "false"; } else if (this.mDescription!.mBinding === "previous") { dMProcessingInfo!.mValue = this.mDM$$SCORM_2004_NAV_DMElement!.mNavRequests!.mPrevious ? "true" : "false"; }
          else if (this.mDescription!.mBinding === "jump") {
            if (this.mDM$$SCORM_2004_NAV_DMElement !== null && this.mDM$$SCORM_2004_NAV_DMElement.mNavRequests!.mJump !== null) {
              const bl5 = this.mDM$$SCORM_2004_NAV_DMElement.mNavRequests!.mJump.containsKey(string);
              dMProcessingInfo!.mValue = bl5 ? "true" : "false";
            }
          } else if (this.mDM$$SCORM_2004_NAV_DMElement !== null && this.mDM$$SCORM_2004_NAV_DMElement.mNavRequests!.mChoice !== null) {
            const bl6 = (this.mDM$$SCORM_2004_NAV_DMElement.mNavRequests!.mChoice.get(string) as ADLTOC | null) !== null;
            dMProcessingInfo!.mValue = bl6 ? "true" : "false";
          }
        }
      } else {
        n = 401;
      }
    }
    return n;
  }

  // @port java:org.adl.datamodels.nav.SCORM_2004_NAV_DMElement#processRequest(Lorg/adl/datamodels/DMRequest;Lorg/adl/datamodels/DMProcessingInfo;)I
  processRequest(dMRequest: DMRequest | null, dMProcessingInfo: DMProcessingInfo | null): number {
    let n = 0;
    if (deref(dMRequest).hasMoreTokens()) {
      const requestToken = deref(dMRequest!.getNextToken());
      if (requestToken.getType() === 1) {
        if (deref(requestToken.getValue()) === "_children") {
          if (deref(this.mDescription).mChildren !== null) {
            if (this.mDescription!.mShowChildren) {
              deref(dMProcessingInfo).mElement = Children.new$O(this.mChildrenBindings);
              const dMElementDescriptor = DMElementDescriptor.new$SSO("_children", null, null);
              dMProcessingInfo!.mElement!.setDescription(dMElementDescriptor);
            } else {
              n = 1000;
            }
          } else {
            n = 1000;
          }
        } else if (requestToken.getValue() === "_count") {
          if (this.mRecords !== null) {
            deref(dMProcessingInfo).mElement = Count.new$I(this.mRecords.size());
            const dMElementDescriptor = DMElementDescriptor.new$SSO("_count", null, null);
            dMProcessingInfo!.mElement!.setDescription(dMElementDescriptor);
          } else {
            n = 1001;
          }
        } else if (requestToken.getValue() === "_version") {
          n = 401;
        } else if (requestToken.getValue() === "_access") {
          const requestToken2 = deref(dMRequest!.getNextToken());
          if (requestToken2.getType() === 3 && dMRequest!.isAdminRequest()) {
            const stringArray = javaSplit(deref(requestToken2.getValue()), "<>");
            if (stringArray.length === 2) {
              const vector = deref(this.mDescription).mDependentOn;
              this.mDescription = DMElementDescriptor.new$SSIO(this.mDescription!.mBinding, null, this.mDescription!.mSPM, this.mDescription!.mValidator);
              this.mDescription.mDependentOn = vector;
              this.mDescription.mIsReadable = javaBooleanValueOf(at(stringArray, 0));
              this.mDescription.mIsWriteable = javaBooleanValueOf(at(stringArray, 1));
              deref(dMProcessingInfo).mValue = "_access";
            } else {
              n = 351;
            }
          } else {
            n = 401;
          }
        } else if (this.mRecords !== null) {
          n = 401;
        } else if (this.mChildrenBindings !== null) {
          const n2 = this.mChildrenBindings.indexOf(requestToken.getValue());
          if (n2 !== -1) {
            const dMElement = deref(this.mChildren).get(requestToken.getValue());
            const dMElementDescriptor = deref(dMElement).getDescription();
            if (dMRequest!.isGetValueRequest()) {
              deref(dMProcessingInfo).mElement = dMElement;
            } else {
              let bl = true;
              if (deref(dMElementDescriptor).mDependentOn !== null) {
                for (let i = 0; i < dMElementDescriptor!.mDependentOn!.size(); ++i) {
                  const string = dMElementDescriptor!.mDependentOn!.elementAt(i) as string | null;
                  const dMElement2 = this.mChildren!.get(string);
                  if (dMElement2 !== null) {
                    if (dMElement2.isInitialized()) continue;
                    n = 408;
                    bl = false;
                    break;
                  }
                  n = 9001;
                  bl = false;
                  break;
                }
              }
              if (bl) {
                deref(dMProcessingInfo).mElement = dMElement;
              }
            }
          } else {
            n = 401;
          }
        } else {
          n = 401;
        }
      } else if (requestToken.getType() === 2) {
        const n3 = parseJavaInt(requestToken.getValue()); // Integer.parseInt
        if (dMRequest!.isGetValueRequest()) {
          if (n3 < deref(this.mRecords).size()) {
            deref(dMProcessingInfo).mElement = this.mRecords!.elementAt(n3);
          } else {
            n = 1004;
          }
        } else if (n3 >= deref(this.mRecords).size()) {
          let bl = true;
          if (n3 >= this.mRecords!.size() && deref(deref(this.mDescription).mBinding) === "data" && !dMRequest!.isAdminRequest()) {
            bl = false;
            n = 351;
          } else if (!(n3 !== this.mRecords!.size() || (this.mDescription!.mMaximum && this.mRecords!.size() === this.mDescription!.mSPM))) {
            let dMElementDescriptor: DMElementDescriptor | null;
            const requestToken3 = dMRequest!.getCurToken();
            let bl2 = false;
            let bl3 = true;
            if (requestToken3 !== null) {
              dMElementDescriptor = null;
              for (let i = 0; i < deref(this.mDescription!.mChildren).size(); ++i) {
                dMElementDescriptor = this.mDescription!.mChildren!.elementAt(i) as DMElementDescriptor | null;
                if (!(deref(deref(dMElementDescriptor).mBinding) === requestToken3.getValue())) continue;
                bl2 = true;
                bl3 = dMElementDescriptor!.mIsWriteable;
                break;
              }
              if (!bl2) {
                n = 401;
                bl = false;
              } else if (dMElementDescriptor!.mDependentOn !== null) {
                n = 408;
                bl = false;
              }
            // Dead in the original: this is a SetValue request (isGetValueRequest() is false), and every such DMRequest ends with the value token parseValue adds, so the token after the index is never missing.
            /* node:coverage ignore next */
            } else { n = 401; bl = false; }
            if (bl) {
              if (bl3 || dMRequest!.isAdminRequest()) {
                dMElementDescriptor = this.mDescription!.clone() as DMElementDescriptor;
                dMElementDescriptor.mSPM = -1;
                const sCORM_2004_NAV_DMElement = SCORM_2004_NAV_DMElement.new$OOO(dMElementDescriptor, this, this.mDM$$SCORM_2004_NAV_DMElement);
                this.mRecords!.add(sCORM_2004_NAV_DMElement);
                if (this.mRecords!.size() > this.mDescription!.mSPM) {
                  n = 9002;
                }
                deref(dMProcessingInfo).mElement = sCORM_2004_NAV_DMElement;
              } else {
                n = 404;
              }
            }
          } else {
            n = this.mRecords!.size() === this.mDescription!.mSPM && this.mDescription!.mMaximum ? 1007 : 1003;
          }
        } else {
          deref(dMProcessingInfo).mElement = this.mRecords!.elementAt(n3);
        }
      } else {
        n = 9001;
      }
    } else {
      n = 9001;
    }
    return n;
  }

  // @port java:org.adl.datamodels.nav.SCORM_2004_NAV_DMElement#setValue(Lorg/adl/datamodels/RequestToken;Z)I
  setValue(requestToken: RequestToken | null, bl: boolean): number {
    let string: string | null = null;
    let n = 0;
    if (!bl) {
      n = deref(this.mDescription).mIsWriteable ? this.validate(requestToken) : 404;
    }
    if (n === 0 || n === 9002) {
      if (deref(deref(this.mDescription).mBinding) === "store" && deref(deref(requestToken).getValue()) === "") {
        this.mInitialized = false;
        this.mValue = requestToken!.getValue();
      } else {
        string = this.mValue;
        this.mValue = ""; // new String("")
        let n2 = 0;
        if (this.mDelimiters !== null) {
          let bl2 = true;
          const vector = new JavaVector<boolean>();
          for (let i = 0; i < this.mDelimiters.size(); ++i) {
            const dMDelimiter = this.mDelimiters.elementAt(i);
            dMDelimiter.mValue = null;
            vector.add(false); // new Boolean(false)
          }
          while (n2 < deref(requestToken).getDelimiterCount() && bl2) {
            const requestDelimiter = deref(requestToken!.getDelimiterAt(n2));
            bl2 = false;
            for (let i = 0; i < this.mDelimiters.size(); ++i) {
              const dMDelimiter = this.mDelimiters.elementAt(i);
              if (!(deref(deref(dMDelimiter.mDescription).mName) === requestDelimiter.getName())) continue;
              const bl3 = vector.elementAt(i);
              // Dead in the original: every entry of this Vector is false. It starts all false, and the only write, add(i, new Boolean(false)) below, inserts another false instead of marking the delimiter seen, so a repeated delimiter name is taken again rather than ending the loop.
              /* node:coverage ignore next */
              if (bl3) break;
              bl2 = true;
              vector.addAt(i, false); // add(int, new Boolean(false)): inserts, it does not replace
              if (dMDelimiter.mDescription!.mDefault !== null) {
                if (!(dMDelimiter.mDescription!.mDefault === requestDelimiter.getValue())) {
                  dMDelimiter.mValue = requestDelimiter.getValue();
                  break;
                }
                dMDelimiter.mValue = null;
                break;
              }
              dMDelimiter.mValue = requestDelimiter.getValue();
              break;
            }
            ++n2;
          }
        }
        while (n2 < deref(requestToken).getDelimiterCount()) {
          const requestDelimiter = deref(requestToken!.getDelimiterAt(n2));
          this.mValue = this.mValue + requestDelimiter.showDotNotation();
          ++n2;
        }
        this.mValue = this.mValue + requestToken!.getValue();
        this.mInitialized = true;
        if (this.mDescription!.mBinding === "request") {
          const dMDelimiter = deref(this.mDelimiters).elementAt(0);
          if (this.mValue === "choice") {
            deref(this.mDM$$SCORM_2004_NAV_DMElement).mCurRequest = dMDelimiter.mValue;
          } else if (this.mValue === "jump") {
            deref(this.mDM$$SCORM_2004_NAV_DMElement).mCurRequest = this.mValue;
            this.mDM$$SCORM_2004_NAV_DMElement!.mJumpLocation = dMDelimiter.mValue;
          } else {
            deref(this.mDM$$SCORM_2004_NAV_DMElement).mCurRequest = this.mValue;
          }
        }
      }
    }
    return n;
  }

  // @port java:org.adl.datamodels.nav.SCORM_2004_NAV_DMElement#validate(Lorg/adl/datamodels/RequestToken;)I
  validate(requestToken: RequestToken | null): number {
    let n2 = 0;
    let string: string | null = null;
    let n = 0;
    if (deref(this.mDescription).mDelimiters !== null) {
      for (let bl = true; n < deref(requestToken).getDelimiterCount() && bl; n++) {
        const requestDelimiter = deref(requestToken!.getDelimiterAt(n));
        bl = false;
        for (let i = 0; i < this.mDescription!.mDelimiters!.size(); i++) {
          const dMDelimiterDescriptor = this.mDescription!.mDelimiters!.elementAt(i) as DMDelimiterDescriptor | null;
          if (deref(deref(dMDelimiterDescriptor).mName) === requestDelimiter.getName()) {
            bl = true;
            if (dMDelimiterDescriptor!.mValidator !== null) {
              n2 = dMDelimiterDescriptor!.mValidator.validate(requestDelimiter.getValue());
            }
            break;
          }
        }
        if (n2 !== 0) {
          break;
        }
      }
    }
    if (n2 === 0) {
      string = ""; // new String("")
      for (; n < deref(requestToken).getDelimiterCount(); n++) {
        const requestDelimiter = deref(requestToken!.getDelimiterAt(n));
        string = string + requestDelimiter.showDotNotation();
      }
      string = string + requestToken!.getValue();
      if (this.mDescription!.mValidator !== null) {
        n2 = this.mDescription!.mValidator.validate(string);
      }
    }
    return n2;
  }
}

registerClass(SCORM_2004_NAV_DMElement);
