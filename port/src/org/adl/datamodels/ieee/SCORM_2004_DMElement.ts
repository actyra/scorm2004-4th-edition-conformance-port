// @port java:org.adl.datamodels.ieee.SCORM_2004_DMElement
// Translated from port/decompiled/cfr/cmidatamodel/org/adl/datamodels/ieee/SCORM_2004_DMElement.java, read
// beside Vineflower (the same control flow in every method). equals() and setValue() are written as
// Vineflower has them, where CFR reuses one local for unrelated values (n3 as the delimiter index and as
// the "not seen" flag; serializable as a delimiter and as a new element).
// The element of the cmi.* data model (SCORM_2004_DM); implements java.io.Serializable: a marker interface
// with no members.
//
// Casts (translation-conventions.md section 4, site C8): elements of a descriptor's mChildren are
// DMElementDescriptor, of its mDelimiters DMDelimiterDescriptor, of its mDependentOn String.
//
// Kept as the original has them:
// - setValue() marks a delimiter as seen with add(i, false), which inserts rather than replaces, as in
//   SCORM_2004_NAV_DMElement: a delimiter name given twice is taken twice.
// - mTruncSPM is never set: DMElement declares it false and no class in the Test Suite's jars assigns it
//   (grep over decompiled/cfr: the declaration and the two reads here). So setValue() never truncates,
//   neither a delimiter value (which would have kept mValueSPM - 1 characters) nor the value
//   (InteractionTrunc.trunc, or the first mValueSPM characters). Both are exempted below.
// - Setting a "type" element to a new value rebuilds its interaction's correct_responses and
//   learner_response for that type. handleCorrectResponses changes the clone's mChildren, which
//   DMElementDescriptor.clone() (Object.clone(), shallow) shares with the descriptor it was cloned from:
//   element 0 of that shared Vector is replaced, so the change reaches the data model's own
//   correct_responses descriptor and every interaction made from it afterwards.
// - A collection that may exceed its SPM (mMaximum false) logs "Collection SPM exceeded" (a warning, type 1)
//   for each record past it, and a value its validator finds over the SPM (9002) logs "<type> SPM exceeded"
//   and is accepted (0).
import { DMElement } from "../DMElement.ts";
import { DMDelimiter } from "../DMDelimiter.ts";
import { DMDelimiterDescriptor } from "../DMDelimiterDescriptor.ts";
import { DMElementDescriptor } from "../DMElementDescriptor.ts";
import type { DMProcessingInfo } from "../DMProcessingInfo.ts";
import type { DMRequest } from "../DMRequest.ts";
import type { DataModel } from "../DataModel.ts";
import type { RequestToken } from "../RequestToken.ts";
import { Children } from "../Children.ts";
import { Count } from "../Count.ts";
import { InteractionTrunc } from "../datatypes/InteractionTrunc.ts";
import { InteractionValidator } from "../datatypes/InteractionValidator.ts";
import { LangStringValidator } from "../datatypes/LangStringValidator.ts";
import { SPMRangeValidator } from "../datatypes/SPMRangeValidator.ts";
import { VocabularyValidator } from "../datatypes/VocabularyValidator.ts";
import { DetailedLogMessageCollection } from "../../logging/DetailedLogMessageCollection.ts";
import { LogMessage } from "../../util/LogMessage.ts";
import { JavaHashtable } from "../../../../java/Hashtable.ts";
import { JavaVector, deref, javaSubstring, javaValueOf, parseJavaInt } from "../../../../java/runtime.ts";
import { registerClass } from "../../../../java/classes.ts";

export class SCORM_2004_DMElement extends DMElement {
  static override readonly $javaName: string = "org.adl.datamodels.ieee.SCORM_2004_DMElement";

  // @port java:org.adl.datamodels.ieee.SCORM_2004_DMElement#mDM:Lorg/adl/datamodels/DataModel;
  private mDM$$SCORM_2004_DMElement: DataModel | null = null;

  // @port java:org.adl.datamodels.ieee.SCORM_2004_DMElement#<init>()V
  protected override init$(): void {
    super.init$();
    this.mDM$$SCORM_2004_DMElement = null;
  }
  static new$(): SCORM_2004_DMElement {
    const o = new SCORM_2004_DMElement();
    o.init$();
    return o;
  }

  // @port java:org.adl.datamodels.ieee.SCORM_2004_DMElement#<init>(Lorg/adl/datamodels/DMElementDescriptor;Lorg/adl/datamodels/DMElement;Lorg/adl/datamodels/DataModel;)V
  protected init$OOO(dMElementDescriptor: DMElementDescriptor | null, dMElement: DMElement | null, dataModel: DataModel | null): void {
    super.init$();
    this.mDM$$SCORM_2004_DMElement = null;
    this.mDescription = dMElementDescriptor;
    this.mParent = dMElement;
    this.mDM$$SCORM_2004_DMElement = dataModel;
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
        const sCORM_2004_DMElement = SCORM_2004_DMElement.new$OOO(dMElementDescriptor2, this, this.mDM$$SCORM_2004_DMElement);
        this.mChildren.put(dMElementDescriptor2!.mBinding, sCORM_2004_DMElement);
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
        this.mValue = "";
      }
    }
  }
  static new$OOO(dMElementDescriptor: DMElementDescriptor | null, dMElement: DMElement | null, dataModel: DataModel | null): SCORM_2004_DMElement {
    const o = new SCORM_2004_DMElement();
    o.init$OOO(dMElementDescriptor, dMElement, dataModel);
    return o;
  }

  // @port java:org.adl.datamodels.ieee.SCORM_2004_DMElement#equals(Lorg/adl/datamodels/RequestToken;Z)I
  equals$OZ(requestToken: RequestToken | null, bl: boolean): number {
    let n = 9500;
    if (this.mValue !== null && requestToken !== null) {
      let bl2 = true;
      if (bl) {
        n = this.validate(requestToken);
      }
      if (n === 406) {
        bl2 = false;
      }
      if (bl2) {
        let n2 = 0;
        if (this.mDelimiters !== null) {
          const vector = new JavaVector<boolean>();
          for (let i = 0; i < this.mDelimiters.size(); ++i) {
            vector.add(false); // new Boolean(false)
          }
          for (let found = true; n2 < requestToken.getDelimiterCount() && bl2; n2++) {
            const requestDelimiter = deref(requestToken.getDelimiterAt(n2));
            found = false;
            for (let i = 0; i < this.mDelimiters.size() && bl2; ++i) {
              const dMDelimiter = this.mDelimiters.elementAt(i);
              if (!(deref(deref(dMDelimiter.mDescription).mName) === requestDelimiter.getName())) continue;
              const bl3 = vector.elementAt(i);
              if (bl3) break;
              found = true;
              vector.set(i, true); // new Boolean(true)
              if (dMDelimiter.mValue === null) {
                if (dMDelimiter.mDescription!.mDefault === null) {
                  bl2 = false;
                  break;
                }
                if (dMDelimiter.mDescription!.mValidator === null) {
                  bl2 = bl2 && dMDelimiter.mDescription!.mDefault === requestDelimiter.getValue();
                  break;
                }
                bl2 = bl2 && dMDelimiter.mDescription!.mValidator.compare$SSO(dMDelimiter.mDescription!.mDefault, requestDelimiter.getValue(), this.mDelimiters);
                break;
              }
              if (dMDelimiter.mDescription!.mValidator === null) {
                bl2 = bl2 && dMDelimiter.mValue === requestDelimiter.getValue();
                break;
              }
              bl2 = bl2 && dMDelimiter.mDescription!.mValidator.compare$SSO(dMDelimiter.mValue, requestDelimiter.getValue(), this.mDelimiters);
              if (!bl2) {
                bl2 = dMDelimiter.mDescription!.mValidator.compare$SSO(dMDelimiter.mDescription!.mValidator.trunc(dMDelimiter.mValue), requestDelimiter.getValue(), this.mDelimiters);
              }
              break;
            }
            if (!found) break;
          }
          if (bl2) {
            for (let i = 0; i < this.mDelimiters.size() && bl2; ++i) {
              const notSeen = !vector.elementAt(i);
              if (!notSeen) continue;
              const dMDelimiter = this.mDelimiters.elementAt(i);
              if (dMDelimiter.mValue === null) continue;
              bl2 = deref(dMDelimiter.mDescription).mValidator !== null ? bl2 && dMDelimiter.mDescription!.mValidator!.compare$SSO(dMDelimiter.mDescription!.mDefault, dMDelimiter.mValue, this.mDelimiters) : false;
            }
          }
        }
        if (bl2) {
          let string = "";
          for (; n2 < requestToken.getDelimiterCount(); n2++) {
            const requestDelimiter = deref(requestToken.getDelimiterAt(n2));
            string = string + requestDelimiter.showDotNotation();
          }
          string = string + javaValueOf(requestToken.getValue());
          if (deref(this.mDescription).mValidator === null) {
            bl2 = string === this.mValue;
          } else {
            bl2 = this.mDescription!.mValidator!.compare$SSO(string, this.mValue, this.mDelimiters);
            if (!bl2) {
              bl2 = this.mDescription!.mValidator!.compare$SSO(string, this.mDescription!.mValidator!.trunc(this.mValue), this.mDelimiters);
            }
          }
        }
      }
      n = bl2 ? 9501 : 9502;
    }
    return n;
  }

  // @port java:org.adl.datamodels.ieee.SCORM_2004_DMElement#getValue(Lorg/adl/datamodels/RequestToken;ZZLorg/adl/datamodels/DMProcessingInfo;)I
  getValue(requestToken: RequestToken | null, bl: boolean, bl2: boolean, dMProcessingInfo: DMProcessingInfo | null): number {
    let n = 0;
    deref(dMProcessingInfo).mInitialized = this.mInitialized;
    dMProcessingInfo!.mSetBySCO = this.mSetBySCO;
    n = requestToken !== null ? 9000 : this.doGeneralGet(bl, bl2, dMProcessingInfo);
    return n;
  }

  // @port java:org.adl.datamodels.ieee.SCORM_2004_DMElement#getInternalValue()Ljava/lang/String;
  getInternalValue(): string | null {
    return this.mValue;
  }

  // @port java:org.adl.datamodels.ieee.SCORM_2004_DMElement#processRequest(Lorg/adl/datamodels/DMRequest;Lorg/adl/datamodels/DMProcessingInfo;)I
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
          n = 1002;
        } else if (this.mRecords !== null) {
          n = 401;
        } else if (this.mChildrenBindings !== null) {
          const n2 = this.mChildrenBindings.indexOf(requestToken.getValue());
          if (n2 !== -1) {
            const dMElement = deref(deref(this.mChildren).get(requestToken.getValue()));
            const dMElementDescriptor = dMElement.getDescription();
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
          if (!(n3 !== this.mRecords!.size() || (deref(this.mDescription).mMaximum && this.mRecords!.size() === this.mDescription!.mSPM))) {
            let dMElementDescriptor: DMElementDescriptor | null;
            let bl = true;
            const requestToken2 = dMRequest!.getCurToken();
            let bl2 = false;
            let bl3 = true;
            if (requestToken2 !== null) {
              dMElementDescriptor = null;
              for (let i = 0; i < deref(this.mDescription!.mChildren).size(); ++i) {
                dMElementDescriptor = this.mDescription!.mChildren!.elementAt(i) as DMElementDescriptor | null;
                if (!(deref(deref(dMElementDescriptor).mBinding) === requestToken2.getValue())) continue;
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
                dMElementDescriptor.mOldSPM = dMElementDescriptor.mSPM;
                dMElementDescriptor.mSPM = -1;
                const sCORM_2004_DMElement = SCORM_2004_DMElement.new$OOO(dMElementDescriptor, this, this.mDM$$SCORM_2004_DMElement);
                this.mRecords!.add(sCORM_2004_DMElement);
                deref(dMProcessingInfo).mElement = sCORM_2004_DMElement;
                dMProcessingInfo!.mRecords = this.mRecords;
                if (this.mRecords!.size() > this.mDescription!.mSPM) {
                  const string = this.getDotNotation(this.mDM$$SCORM_2004_DMElement);
                  void string; // computed and not used
                  const string2 = "Collection SPM exceeded";
                  DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(1, string2));
                }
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

  // @port java:org.adl.datamodels.ieee.SCORM_2004_DMElement#setValue(Lorg/adl/datamodels/RequestToken;Z)I
  setValue(requestToken: RequestToken | null, bl: boolean): number {
    let string: string | null = null;
    let n = 0;
    if (deref(this.mDescription).mSPM !== -1) {
      n = 401;
    } else if (!bl) {
      n = this.mDescription!.mIsWriteable ? this.validate(requestToken) : 404;
    }
    if (n === 0) {
      string = this.mValue;
      this.mValue = "";
      let n2 = 0;
      if (this.mDelimiters !== null) {
        let bl2 = true;
        const vector = new JavaVector<boolean>();
        for (let i = 0; i < this.mDelimiters.size(); ++i) {
          const dMDelimiter = this.mDelimiters.elementAt(i);
          dMDelimiter.mValue = null;
          vector.add(false); // new Boolean(false)
        }
        for (; n2 < deref(requestToken).getDelimiterCount() && bl2; n2++) {
          const requestDelimiter = deref(requestToken!.getDelimiterAt(n2));
          bl2 = false;
          for (let i = 0; i < this.mDelimiters.size() && !bl2; ++i) {
            const dMDelimiter = this.mDelimiters.elementAt(i);
            if (!(deref(deref(dMDelimiter.mDescription).mName) === requestDelimiter.getName())) continue;
            const bl3 = vector.elementAt(i);
            // Dead in the original: every entry of this Vector is false. It starts all false, and the only write, add(i, new Boolean(false)) below, inserts another false instead of marking the delimiter seen.
            /* node:coverage ignore next */
            if (bl3) break;
            bl2 = true;
            vector.addAt(i, false); // add(int, new Boolean(false)): inserts, it does not replace
            if (dMDelimiter.mDescription!.mDefault !== null) {
              if (!(dMDelimiter.mDescription!.mDefault === requestDelimiter.getValue())) {
                let string2 = requestDelimiter.getValue();
                // Dead in the original: mTruncSPM is never true (see the header), so a delimiter value is never cut.
                /* node:coverage ignore next */
                if (this.mTruncSPM && dMDelimiter.mDescription!.mValueSPM !== -1) { string2 = javaSubstring(deref(string2), 0, dMDelimiter.mDescription!.mValueSPM - 1); }
                dMDelimiter.mValue = string2;
                break;
              }
              dMDelimiter.mValue = null;
              break;
            }
            dMDelimiter.mValue = requestDelimiter.getValue();
            break;
          }
        }
        if (!bl2) {
          --n2;
        }
      }
      for (; n2 < deref(requestToken).getDelimiterCount(); n2++) {
        const requestDelimiter = deref(requestToken!.getDelimiterAt(n2));
        this.mValue = this.mValue + requestDelimiter.showDotNotation();
      }
      this.mValue = this.mValue + javaValueOf(deref(requestToken).getValue());
      // Dead in the original: mTruncSPM is never true (see the header), so the value is never cut, by InteractionTrunc or to mValueSPM characters.
      /* node:coverage ignore next */
      if (this.mTruncSPM && this.mDescription!.mValueSPM !== -1) { if (this.mDescription!.mValueSPM === -2) { this.mValue = InteractionTrunc.trunc(this.mValue, (this.mDescription!.mValidator as InteractionValidator).getType()); } else if (deref(this.mValue).length > this.mDescription!.mValueSPM) { this.mValue = javaSubstring(this.mValue!, 0, this.mDescription!.mValueSPM); } }
      this.mInitialized = true;
      if (!(!(deref(this.mDescription!.mBinding) === "type") || (this.mInitialized && this.mValue === string))) {
        const dMElementDescriptor = deref(deref(this.mParent).getDescription());
        for (let i = 0; i < deref(dMElementDescriptor.mChildren).size(); ++i) {
          const dMElementDescriptor2 = dMElementDescriptor.mChildren!.elementAt(i) as DMElementDescriptor | null;
          let dMElementDescriptor3: DMElementDescriptor | null = null;
          if (deref(deref(dMElementDescriptor2).mBinding) === "correct_responses") {
            dMElementDescriptor3 = dMElementDescriptor2!.clone() as DMElementDescriptor;
            this.handleCorrectResponses(dMElementDescriptor3);
            const sCORM_2004_DMElement = SCORM_2004_DMElement.new$OOO(dMElementDescriptor3, this.mParent, this.mDM$$SCORM_2004_DMElement);
            this.mParent!.putChild(dMElementDescriptor3.mBinding, sCORM_2004_DMElement);
            continue;
          }
          if (!(dMElementDescriptor2!.mBinding === "learner_response")) continue;
          dMElementDescriptor3 = dMElementDescriptor2!.clone() as DMElementDescriptor;
          this.handleLearnerResponse(dMElementDescriptor3);
          const sCORM_2004_DMElement = SCORM_2004_DMElement.new$OOO(dMElementDescriptor3, this.mParent, this.mDM$$SCORM_2004_DMElement);
          this.mParent!.putChild(dMElementDescriptor3.mBinding, sCORM_2004_DMElement);
        }
      }
    }
    return n;
  }

  // @port java:org.adl.datamodels.ieee.SCORM_2004_DMElement#validate(Lorg/adl/datamodels/RequestToken;)I
  validate(requestToken: RequestToken | null): number {
    let n = 0;
    let string: string | null = null;
    let n2 = 0;
    if (this.mDelimiters !== null) {
      const vector = new JavaVector<boolean>();
      for (let i = 0; i < this.mDelimiters.size(); ++i) {
        vector.add(false); // new Boolean(false)
      }
      let n3 = 1;
      while (n2 < deref(requestToken).getDelimiterCount() && n3 !== 0) {
        const requestDelimiter = deref(requestToken!.getDelimiterAt(n2));
        n3 = 0;
        const string2 = requestDelimiter.getName();
        const bl = deref(string2).length !== deref(requestDelimiter.getName()).length;
        for (let i = 0; i < this.mDelimiters.size() && n3 === 0; ++i) {
          const dMDelimiter = this.mDelimiters.elementAt(i);
          if (!(deref(deref(dMDelimiter.mDescription).mName) === string2)) continue;
          const bl2 = vector.elementAt(i);
          if (bl2) break;
          // Dead in the original: bl compares the length of getName() with the length of getName(), the same field read twice, so it is always false.
          /* node:coverage ignore next */
          if (bl) { n = 406; break; }
          n3 = 1;
          vector.set(i, true); // new Boolean(true)
          if (dMDelimiter.mDescription!.mValidator !== null && (n = dMDelimiter.mDescription!.mValidator.validate(requestDelimiter.getValue())) !== 0) break;
        }
        if (n !== 0) break;
        ++n2;
      }
      if (n3 === 0) {
        --n2;
      }
    }
    if (n === 0) {
      string = "";
      while (n2 < deref(requestToken).getDelimiterCount()) {
        const requestDelimiter = deref(requestToken!.getDelimiterAt(n2));
        string = string + requestDelimiter.showDotNotation();
        ++n2;
      }
      string = string + javaValueOf(requestToken!.getValue());
      if (deref(this.mDescription).mValidator !== null && (n = this.mDescription!.mValidator!.validate(string)) === 9002) {
        const object = javaValueOf(this.mDescription!.mValidator!.getTypeName()) + " SPM exceeded";
        DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(1, object));
        n = 0;
      }
    }
    return n;
  }

  // @port java:org.adl.datamodels.ieee.SCORM_2004_DMElement#handleLearnerResponse(Lorg/adl/datamodels/DMElementDescriptor;)V
  private handleLearnerResponse(dMElementDescriptor: DMElementDescriptor | null): void {
    const string = "cmi.interactions.n.learner_response";
    let dMDelimiterDescriptor: DMDelimiterDescriptor | null = null;
    if (deref(this.mValue) === "true-false") {
      const stringArray = ["true", "false"];
      deref(dMElementDescriptor).mValidator = VocabularyValidator.new$AS(stringArray);
    } else if (this.mValue === "choice") {
      deref(dMElementDescriptor).mValidator = InteractionValidator.new$IS(1, string);
    } else if (this.mValue === "fill-in") {
      deref(dMElementDescriptor).mValueSPM = -2;
      dMElementDescriptor!.mValidator = InteractionValidator.new$IS(2, string);
    } else if (this.mValue === "long-fill-in") {
      dMDelimiterDescriptor = DMDelimiterDescriptor.new$SSIO("lang", "en", 250, LangStringValidator.new$());
      deref(dMElementDescriptor).mDelimiters = new JavaVector<unknown>();
      dMElementDescriptor!.mDelimiters!.add(dMDelimiterDescriptor);
      dMElementDescriptor!.mValueSPM = -2;
      dMElementDescriptor!.mValidator = InteractionValidator.new$IS(3, string);
    } else if (this.mValue === "likert") {
      deref(dMElementDescriptor).mValueSPM = -2;
      dMElementDescriptor!.mValidator = InteractionValidator.new$IS(4, string);
    } else if (this.mValue === "matching") {
      deref(dMElementDescriptor).mValueSPM = -2;
      dMElementDescriptor!.mValidator = InteractionValidator.new$IS(5, string);
    } else if (this.mValue === "performance") {
      deref(dMElementDescriptor).mValueSPM = -2;
      dMElementDescriptor!.mValidator = InteractionValidator.new$IZS(6, false, string);
    } else if (this.mValue === "sequencing") {
      deref(dMElementDescriptor).mValueSPM = -2;
      dMElementDescriptor!.mValidator = InteractionValidator.new$IS(7, string);
    } else if (this.mValue === "numeric") {
      deref(dMElementDescriptor).mValueSPM = -2;
      dMElementDescriptor!.mValidator = InteractionValidator.new$IS(8, string);
    } else if (this.mValue === "other") {
      deref(dMElementDescriptor).mValueSPM = 4000;
      dMElementDescriptor!.mValidator = SPMRangeValidator.new$I(4000);
    }
  }

  // @port java:org.adl.datamodels.ieee.SCORM_2004_DMElement#handleCorrectResponses(Lorg/adl/datamodels/DMElementDescriptor;)V
  private handleCorrectResponses(dMElementDescriptor: DMElementDescriptor | null): void {
    const string = "cmi.interactions.n.correct_responses.n.pattern";
    let dMDelimiterDescriptor: DMDelimiterDescriptor | null = null;
    const dMElementDescriptor2 = deref(deref(dMElementDescriptor).mChildren).elementAt(0) as DMElementDescriptor | null;
    const dMElementDescriptor3 = deref(dMElementDescriptor2).clone() as DMElementDescriptor;
    dMElementDescriptor3.mIsUnique = false;
    dMElementDescriptor3.mDelimiters = null;
    dMElementDescriptor3.mValidator = null;
    if (deref(dMElementDescriptor3.mBinding) === "pattern") {
      if (deref(this.mValue) === "true-false") {
        dMElementDescriptor!.mSPM = 1;
        dMElementDescriptor!.mMaximum = true;
        const stringArray = ["true", "false"];
        dMElementDescriptor3.mValidator = VocabularyValidator.new$AS(stringArray);
      } else if (this.mValue === "choice") {
        dMElementDescriptor!.mSPM = 10;
        dMElementDescriptor!.mMaximum = false;
        dMElementDescriptor3.mIsUnique = true;
        dMElementDescriptor3.mValueSPM = -2;
        dMElementDescriptor3.mValidator = InteractionValidator.new$IS(1, string);
      } else if (this.mValue === "fill-in") {
        const stringArray = ["true", "false"];
        dMDelimiterDescriptor = DMDelimiterDescriptor.new$SSO("case_matters", "false", VocabularyValidator.new$AS(stringArray));
        dMElementDescriptor3.mDelimiters = new JavaVector<unknown>();
        dMElementDescriptor3.mDelimiters.add(dMDelimiterDescriptor);
        dMDelimiterDescriptor = DMDelimiterDescriptor.new$SSO("order_matters", "true", VocabularyValidator.new$AS(stringArray));
        dMElementDescriptor3.mDelimiters.add(dMDelimiterDescriptor);
        dMElementDescriptor3.mValueSPM = -2;
        dMElementDescriptor3.mValidator = InteractionValidator.new$IS(2, string);
        dMElementDescriptor!.mSPM = 5;
        dMElementDescriptor!.mMaximum = false;
      } else if (this.mValue === "long-fill-in") {
        const stringArray = ["true", "false"];
        dMDelimiterDescriptor = DMDelimiterDescriptor.new$SSO("case_matters", "false", VocabularyValidator.new$AS(stringArray));
        dMElementDescriptor3.mDelimiters = new JavaVector<unknown>();
        dMElementDescriptor3.mDelimiters.add(dMDelimiterDescriptor);
        dMDelimiterDescriptor = DMDelimiterDescriptor.new$SSO("lang", "en", LangStringValidator.new$());
        dMElementDescriptor3.mDelimiters.add(dMDelimiterDescriptor);
        dMElementDescriptor3.mValueSPM = -2;
        dMElementDescriptor3.mValidator = InteractionValidator.new$IS(3, string);
        dMElementDescriptor!.mSPM = 5;
        dMElementDescriptor!.mMaximum = false;
      } else if (this.mValue === "likert") {
        dMElementDescriptor!.mSPM = 1;
        dMElementDescriptor!.mMaximum = true;
        dMElementDescriptor3.mValueSPM = -2;
        dMElementDescriptor3.mValidator = InteractionValidator.new$IS(4, string);
      } else if (this.mValue === "matching") {
        dMElementDescriptor!.mSPM = 5;
        dMElementDescriptor!.mMaximum = false;
        dMElementDescriptor3.mValueSPM = -2;
        dMElementDescriptor3.mValidator = InteractionValidator.new$IZS(5, false, string);
      } else if (this.mValue === "performance") {
        const stringArray = ["true", "false"];
        dMDelimiterDescriptor = DMDelimiterDescriptor.new$SSO("order_matters", "true", VocabularyValidator.new$AS(stringArray));
        dMElementDescriptor3.mDelimiters = new JavaVector<unknown>();
        dMElementDescriptor3.mDelimiters.add(dMDelimiterDescriptor);
        dMElementDescriptor3.mValueSPM = -2;
        dMElementDescriptor3.mValidator = InteractionValidator.new$IZS(6, false, string);
        dMElementDescriptor!.mSPM = 5;
        dMElementDescriptor!.mMaximum = false;
      } else if (this.mValue === "sequencing") {
        dMElementDescriptor!.mSPM = 5;
        dMElementDescriptor!.mMaximum = false;
        dMElementDescriptor3.mIsUnique = true;
        dMElementDescriptor3.mValueSPM = -2;
        dMElementDescriptor3.mValidator = InteractionValidator.new$IS(7, string);
      } else if (this.mValue === "numeric") {
        dMElementDescriptor!.mSPM = 1;
        dMElementDescriptor!.mMaximum = true;
        dMElementDescriptor3.mValueSPM = -2;
        dMElementDescriptor3.mValidator = InteractionValidator.new$IS(8, string);
      } else if (this.mValue === "other") {
        dMElementDescriptor!.mSPM = 1;
        dMElementDescriptor!.mMaximum = true;
        dMElementDescriptor3.mValueSPM = 4000;
        dMElementDescriptor3.mValidator = SPMRangeValidator.new$I(4000);
      }
    }
    dMElementDescriptor!.mChildren!.removeElementAt(0);
    dMElementDescriptor!.mChildren!.insertElementAt(dMElementDescriptor3, 0);
  }
}

registerClass(SCORM_2004_DMElement);
