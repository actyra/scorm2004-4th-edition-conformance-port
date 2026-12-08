// @port java:org.adl.datamodels.ieee.SCORM_2004_DM
// Translated from port/decompiled/cfr/cmidatamodel/org/adl/datamodels/ieee/SCORM_2004_DM.java. Every method
// was compared with Vineflower (2026-12-06): the same statements in the same order. confirmUniqueness follows
// Vineflower's text: CFR reuses one Object local for a RequestToken and then a String, where Vineflower (and
// the bytecode's local slots) keep them apart. Vineflower writes terminate's exit test negated
// (!equals("suspend") && !equals("logout") -> entry ""), here the positive test with the branches swapped;
// the same branch runs, and a null value throws at the same first equals.
// implements java.io.Serializable: a marker interface with no members.
// The cmi.* data model: mElements maps each top-level binding ("_version", "comments_from_learner", ...,
// "total_time") to its element (Version for _version, SCORM_2004_DMElement for every other).
// SUSPEND_DATA_SPM, COMMENTS_FROM_LMS_SPM, LOCATION_SPM and OBJECTIVES_SPM are compile-time constants,
// inlined by javac where used.
//
// Kept as the original has them:
// - terminate() re-creates cmi.session_time only for an exit of "suspend" or "logout"; it reads cmi.exit's
//   mValue without a null check.
// - confirmUniqueness() builds "<binding>.<record path>._count" from the request's tokens and compares the
//   new value with each earlier record's (all but the last), pausing MessageCollection meanwhile.
import { DataModel } from "../DataModel.ts";
import type { DMElement } from "../DMElement.ts";
import { DMElementDescriptor } from "../DMElementDescriptor.ts";
import { DMDelimiterDescriptor } from "../DMDelimiterDescriptor.ts";
import { DMProcessingInfo } from "../DMProcessingInfo.ts";
import { DMRequest } from "../DMRequest.ts";
import { DMTimeUtility } from "../DMTimeUtility.ts";
import type { RequestToken } from "../RequestToken.ts";
import { DateTimeValidator } from "../datatypes/DateTimeValidator.ts";
import { DurationValidator } from "../datatypes/DurationValidator.ts";
import { LangStringValidator } from "../datatypes/LangStringValidator.ts";
import { RealRangeValidator } from "../datatypes/RealRangeValidator.ts";
import { ResultValidator } from "../datatypes/ResultValidator.ts";
import { SPMRangeValidator } from "../datatypes/SPMRangeValidator.ts";
import { URIValidator } from "../datatypes/URIValidator.ts";
import { VocabularyValidator } from "../datatypes/VocabularyValidator.ts";
import { SCORM_2004_DMElement } from "./SCORM_2004_DMElement.ts";
import { Version } from "./Version.ts";
import { MessageCollection } from "../../util/MessageCollection.ts";
import { JavaHashtable } from "../../../../java/Hashtable.ts";
import { JavaVector, caught, deref, parseJavaDouble, parseJavaInt } from "../../../../java/runtime.ts";
import { registerClass } from "../../../../java/classes.ts";

export class SCORM_2004_DM extends DataModel {
  static override readonly $javaName: string = "org.adl.datamodels.ieee.SCORM_2004_DM";

  // @port java:org.adl.datamodels.ieee.SCORM_2004_DM#SUSPEND_DATA_SPM:I
  static readonly SUSPEND_DATA_SPM: number = 64000;
  // @port java:org.adl.datamodels.ieee.SCORM_2004_DM#COMMENTS_FROM_LMS_SPM:I
  static readonly COMMENTS_FROM_LMS_SPM: number = 100;
  // @port java:org.adl.datamodels.ieee.SCORM_2004_DM#LOCATION_SPM:I
  static readonly LOCATION_SPM: number = 1000;
  // @port java:org.adl.datamodels.ieee.SCORM_2004_DM#OBJECTIVES_SPM:I
  static readonly OBJECTIVES_SPM: number = 100;
  // @port java:org.adl.datamodels.ieee.SCORM_2004_DM#mBinding:Ljava/lang/String;
  private mBinding$$SCORM_2004_DM: string | null = null;
  // @port java:org.adl.datamodels.ieee.SCORM_2004_DM#mElements:Ljava/util/Hashtable;
  private mElements$$SCORM_2004_DM: JavaHashtable<string | null, DMElement> | null = null;

  // @port java:org.adl.datamodels.ieee.SCORM_2004_DM#<init>()V
  protected override init$(): void {
    super.init$();
    this.mBinding$$SCORM_2004_DM = "cmi";
    this.mElements$$SCORM_2004_DM = null;
    let vector: JavaVector<unknown> | null = null;
    let vector2: JavaVector<unknown> | null = null;
    let sCORM_2004_DMElement: SCORM_2004_DMElement | null = null;
    let dMElementDescriptor: DMElementDescriptor | null = null;
    let dMDelimiterDescriptor: DMDelimiterDescriptor | null = null;
    this.mElements$$SCORM_2004_DM = new JavaHashtable<string | null, DMElement>();
    const version = Version.new$S("1.0");
    dMElementDescriptor = DMElementDescriptor.new$SSO("_version", null, null);
    version.setDescription(dMElementDescriptor);
    this.mElements$$SCORM_2004_DM.put(version.getDMElementBindingString(), version);
    vector = new JavaVector<unknown>();
    dMElementDescriptor = DMElementDescriptor.new$SSIO("comment", null, 4000, SPMRangeValidator.new$I(4000));
    dMDelimiterDescriptor = DMDelimiterDescriptor.new$SSIO("lang", "en", 250, LangStringValidator.new$());
    dMElementDescriptor.mDelimiters = new JavaVector<unknown>();
    dMElementDescriptor.mDelimiters.add(dMDelimiterDescriptor);
    vector.add(dMElementDescriptor);
    dMElementDescriptor = DMElementDescriptor.new$SSIO("location", null, 250, SPMRangeValidator.new$I(250));
    vector.add(dMElementDescriptor);
    dMElementDescriptor = DMElementDescriptor.new$SSO("timestamp", null, DateTimeValidator.new$Z(true));
    vector.add(dMElementDescriptor);
    dMElementDescriptor = DMElementDescriptor.new$SOI("comments_from_learner", vector, 250);
    sCORM_2004_DMElement = SCORM_2004_DMElement.new$OOO(dMElementDescriptor, null, this);
    this.mElements$$SCORM_2004_DM.put(dMElementDescriptor.mBinding, sCORM_2004_DMElement);
    vector = new JavaVector<unknown>();
    dMElementDescriptor = DMElementDescriptor.new$SSIO("comment", null, 4000, SPMRangeValidator.new$I(4000));
    dMDelimiterDescriptor = DMDelimiterDescriptor.new$SSIO("lang", "en", 250, LangStringValidator.new$());
    dMElementDescriptor.mDelimiters = new JavaVector<unknown>();
    dMElementDescriptor.mDelimiters.add(dMDelimiterDescriptor);
    dMElementDescriptor.mIsWriteable = false;
    vector.add(dMElementDescriptor);
    dMElementDescriptor = DMElementDescriptor.new$SSIO("location", null, 250, SPMRangeValidator.new$I(250));
    dMElementDescriptor.mIsWriteable = false;
    vector.add(dMElementDescriptor);
    dMElementDescriptor = DMElementDescriptor.new$SSO("timestamp", null, DateTimeValidator.new$Z(true));
    dMElementDescriptor.mIsWriteable = false;
    vector.add(dMElementDescriptor);
    dMElementDescriptor = DMElementDescriptor.new$SOI("comments_from_lms", vector, 100);
    sCORM_2004_DMElement = SCORM_2004_DMElement.new$OOO(dMElementDescriptor, null, this);
    this.mElements$$SCORM_2004_DM.put(dMElementDescriptor.mBinding, sCORM_2004_DMElement);
    const stringArray: (string | null)[] = ["unknown", "completed", "not attempted", "incomplete"];
    dMElementDescriptor = DMElementDescriptor.new$SSO("completion_status", "unknown", VocabularyValidator.new$AS(stringArray));
    sCORM_2004_DMElement = SCORM_2004_DMElement.new$OOO(dMElementDescriptor, null, this);
    this.mElements$$SCORM_2004_DM.put(dMElementDescriptor.mBinding, sCORM_2004_DMElement);
    dMElementDescriptor = DMElementDescriptor.new$SSO("completion_threshold", null, RealRangeValidator.new$OO(0.0, 1.0));
    dMElementDescriptor.mIsWriteable = false;
    sCORM_2004_DMElement = SCORM_2004_DMElement.new$OOO(dMElementDescriptor, null, this);
    this.mElements$$SCORM_2004_DM.put(dMElementDescriptor.mBinding, sCORM_2004_DMElement);
    const stringArray2: (string | null)[] = ["credit", "no-credit"];
    dMElementDescriptor = DMElementDescriptor.new$SSO("credit", "credit", VocabularyValidator.new$AS(stringArray2));
    dMElementDescriptor.mIsWriteable = false;
    sCORM_2004_DMElement = SCORM_2004_DMElement.new$OOO(dMElementDescriptor, null, this);
    this.mElements$$SCORM_2004_DM.put(dMElementDescriptor.mBinding, sCORM_2004_DMElement);
    const stringArray3: (string | null)[] = ["ab-initio", "resume", ""];
    dMElementDescriptor = DMElementDescriptor.new$SSO("entry", "ab-initio", VocabularyValidator.new$AS(stringArray3));
    dMElementDescriptor.mIsWriteable = false;
    sCORM_2004_DMElement = SCORM_2004_DMElement.new$OOO(dMElementDescriptor, null, this);
    this.mElements$$SCORM_2004_DM.put(dMElementDescriptor.mBinding, sCORM_2004_DMElement);
    const stringArray4: (string | null)[] = ["time-out", "suspend", "logout", "normal", ""];
    dMElementDescriptor = DMElementDescriptor.new$SSO("exit", "", VocabularyValidator.new$AS(stringArray4));
    dMElementDescriptor.mIsReadable = false;
    sCORM_2004_DMElement = SCORM_2004_DMElement.new$OOO(dMElementDescriptor, null, this);
    this.mElements$$SCORM_2004_DM.put(dMElementDescriptor.mBinding, sCORM_2004_DMElement);
    vector = new JavaVector<unknown>();
    dMElementDescriptor = DMElementDescriptor.new$SSIO("id", null, 4000, URIValidator.new$IS(4000, "long_identifier_type"));
    vector.add(dMElementDescriptor);
    const stringArray5: (string | null)[] = ["true-false", "choice", "fill-in", "long-fill-in", "matching", "performance", "sequencing", "likert", "numeric", "other"];
    dMElementDescriptor = DMElementDescriptor.new$SSO("type", null, VocabularyValidator.new$AS(stringArray5));
    dMElementDescriptor.mDependentOn = new JavaVector<unknown>();
    dMElementDescriptor.mDependentOn.add("id"); // new String("id")
    vector.add(dMElementDescriptor);
    vector2 = new JavaVector<unknown>();
    dMElementDescriptor = DMElementDescriptor.new$SSIO("id", null, 4000, URIValidator.new$IS(4000, "long_identifier_type"));
    dMElementDescriptor.mIsUnique = true;
    vector2.add(dMElementDescriptor);
    dMElementDescriptor = DMElementDescriptor.new$SOI("objectives", vector2, 10);
    dMElementDescriptor.mShowChildren = false;
    dMElementDescriptor.mDependentOn = new JavaVector<unknown>();
    dMElementDescriptor.mDependentOn.add("id"); // new String("id")
    vector.add(dMElementDescriptor);
    dMElementDescriptor = DMElementDescriptor.new$SSO("timestamp", null, DateTimeValidator.new$Z(true));
    dMElementDescriptor.mDependentOn = new JavaVector<unknown>();
    dMElementDescriptor.mDependentOn.add("id"); // new String("id")
    vector.add(dMElementDescriptor);
    vector2 = new JavaVector<unknown>();
    dMElementDescriptor = DMElementDescriptor.new$SSO("pattern", null, null);
    vector2.add(dMElementDescriptor);
    dMElementDescriptor = DMElementDescriptor.new$SOI("correct_responses", vector2, 250);
    dMElementDescriptor.mShowChildren = false;
    dMElementDescriptor.mDependentOn = new JavaVector<unknown>();
    dMElementDescriptor.mDependentOn.add("type"); // new String("type")
    vector.add(dMElementDescriptor);
    dMElementDescriptor = DMElementDescriptor.new$SSO("weighting", null, RealRangeValidator.new$OO(null, null));
    dMElementDescriptor.mDependentOn = new JavaVector<unknown>();
    dMElementDescriptor.mDependentOn.add("id"); // new String("id")
    vector.add(dMElementDescriptor);
    dMElementDescriptor = DMElementDescriptor.new$SSO("learner_response", null, null);
    dMElementDescriptor.mDependentOn = new JavaVector<unknown>();
    dMElementDescriptor.mDependentOn.add("type"); // new String("type")
    vector.add(dMElementDescriptor);
    const stringArray6: (string | null)[] = ["correct", "incorrect", "unanticipated", "neutral"];
    dMElementDescriptor = DMElementDescriptor.new$SSO("result", null, ResultValidator.new$AS(stringArray6));
    dMElementDescriptor.mDependentOn = new JavaVector<unknown>();
    dMElementDescriptor.mDependentOn.add("id"); // new String("id")
    vector.add(dMElementDescriptor);
    dMElementDescriptor = DMElementDescriptor.new$SSO("latency", null, DurationValidator.new$());
    dMElementDescriptor.mDependentOn = new JavaVector<unknown>();
    dMElementDescriptor.mDependentOn.add("id"); // new String("id")
    vector.add(dMElementDescriptor);
    dMElementDescriptor = DMElementDescriptor.new$SSIO("description", null, 250, SPMRangeValidator.new$I(250));
    dMDelimiterDescriptor = DMDelimiterDescriptor.new$SSIO("lang", "en", 250, LangStringValidator.new$());
    dMElementDescriptor.mDelimiters = new JavaVector<unknown>();
    dMElementDescriptor.mDelimiters.add(dMDelimiterDescriptor);
    dMElementDescriptor.mDependentOn = new JavaVector<unknown>();
    dMElementDescriptor.mDependentOn.add("id"); // new String("id")
    vector.add(dMElementDescriptor);
    dMElementDescriptor = DMElementDescriptor.new$SOI("interactions", vector, 250);
    sCORM_2004_DMElement = SCORM_2004_DMElement.new$OOO(dMElementDescriptor, null, this);
    this.mElements$$SCORM_2004_DM.put(dMElementDescriptor.mBinding, sCORM_2004_DMElement);
    dMElementDescriptor = DMElementDescriptor.new$SSIO("launch_data", null, 4000, SPMRangeValidator.new$I(4000));
    dMElementDescriptor.mIsWriteable = false;
    sCORM_2004_DMElement = SCORM_2004_DMElement.new$OOO(dMElementDescriptor, null, this);
    this.mElements$$SCORM_2004_DM.put(dMElementDescriptor.mBinding, sCORM_2004_DMElement);
    dMElementDescriptor = DMElementDescriptor.new$SSIO("learner_id", null, 4000, URIValidator.new$IS(4000, "long_identifier_type"));
    dMElementDescriptor.mIsWriteable = false;
    sCORM_2004_DMElement = SCORM_2004_DMElement.new$OOO(dMElementDescriptor, null, this);
    this.mElements$$SCORM_2004_DM.put(dMElementDescriptor.mBinding, sCORM_2004_DMElement);
    dMElementDescriptor = DMElementDescriptor.new$SSIO("learner_name", null, 250, SPMRangeValidator.new$I(250));
    dMDelimiterDescriptor = DMDelimiterDescriptor.new$SSIO("lang", "en", 250, LangStringValidator.new$());
    dMElementDescriptor.mDelimiters = new JavaVector<unknown>();
    dMElementDescriptor.mDelimiters.add(dMDelimiterDescriptor);
    dMElementDescriptor.mIsWriteable = false;
    sCORM_2004_DMElement = SCORM_2004_DMElement.new$OOO(dMElementDescriptor, null, this);
    this.mElements$$SCORM_2004_DM.put(dMElementDescriptor.mBinding, sCORM_2004_DMElement);
    vector = new JavaVector<unknown>();
    dMElementDescriptor = DMElementDescriptor.new$SSO("audio_level", "1", RealRangeValidator.new$OO(0.0, null));
    vector.add(dMElementDescriptor);
    dMElementDescriptor = DMElementDescriptor.new$SSIO("language", "", 250, LangStringValidator.new$Z(true));
    vector.add(dMElementDescriptor);
    dMElementDescriptor = DMElementDescriptor.new$SSO("delivery_speed", "1", RealRangeValidator.new$OO(0.0, null));
    vector.add(dMElementDescriptor);
    const stringArray7: (string | null)[] = ["-1", "0", "1"];
    dMElementDescriptor = DMElementDescriptor.new$SSO("audio_captioning", "0", VocabularyValidator.new$AS(stringArray7));
    vector.add(dMElementDescriptor);
    dMElementDescriptor = DMElementDescriptor.new$SO("learner_preference", vector);
    sCORM_2004_DMElement = SCORM_2004_DMElement.new$OOO(dMElementDescriptor, null, this);
    this.mElements$$SCORM_2004_DM.put(dMElementDescriptor.mBinding, sCORM_2004_DMElement);
    dMElementDescriptor = DMElementDescriptor.new$SSIO("location", null, 1000, SPMRangeValidator.new$I(1000));
    sCORM_2004_DMElement = SCORM_2004_DMElement.new$OOO(dMElementDescriptor, null, this);
    this.mElements$$SCORM_2004_DM.put(dMElementDescriptor.mBinding, sCORM_2004_DMElement);
    dMElementDescriptor = DMElementDescriptor.new$SSO("max_time_allowed", null, DurationValidator.new$());
    dMElementDescriptor.mIsWriteable = false;
    sCORM_2004_DMElement = SCORM_2004_DMElement.new$OOO(dMElementDescriptor, null, this);
    this.mElements$$SCORM_2004_DM.put(dMElementDescriptor.mBinding, sCORM_2004_DMElement);
    const stringArray8: (string | null)[] = ["browse", "normal", "review"];
    dMElementDescriptor = DMElementDescriptor.new$SSO("mode", "normal", VocabularyValidator.new$AS(stringArray8));
    dMElementDescriptor.mIsWriteable = false;
    sCORM_2004_DMElement = SCORM_2004_DMElement.new$OOO(dMElementDescriptor, null, this);
    this.mElements$$SCORM_2004_DM.put(dMElementDescriptor.mBinding, sCORM_2004_DMElement);
    vector = new JavaVector<unknown>();
    dMElementDescriptor = DMElementDescriptor.new$SSIO("id", null, 4000, URIValidator.new$IS(4000, "long_identifier_type"));
    dMElementDescriptor.mWriteOnce = true;
    dMElementDescriptor.mIsUnique = true;
    vector.add(dMElementDescriptor);
    vector2 = new JavaVector<unknown>();
    dMElementDescriptor = DMElementDescriptor.new$SSO("scaled", null, RealRangeValidator.new$OO(-1.0, 1.0));
    vector2.add(dMElementDescriptor);
    dMElementDescriptor = DMElementDescriptor.new$SSO("raw", null, RealRangeValidator.new$OO(null, null));
    vector2.add(dMElementDescriptor);
    dMElementDescriptor = DMElementDescriptor.new$SSO("min", null, RealRangeValidator.new$OO(null, null));
    vector2.add(dMElementDescriptor);
    dMElementDescriptor = DMElementDescriptor.new$SSO("max", null, RealRangeValidator.new$OO(null, null));
    vector2.add(dMElementDescriptor);
    dMElementDescriptor = DMElementDescriptor.new$SO("score", vector2);
    dMElementDescriptor.mDependentOn = new JavaVector<unknown>();
    dMElementDescriptor.mDependentOn.add("id"); // new String("id")
    vector.add(dMElementDescriptor);
    const stringArray9: (string | null)[] = ["passed", "failed", "unknown"];
    dMElementDescriptor = DMElementDescriptor.new$SSO("success_status", "unknown", VocabularyValidator.new$AS(stringArray9));
    dMElementDescriptor.mDependentOn = new JavaVector<unknown>();
    dMElementDescriptor.mDependentOn.add("id"); // new String("id")
    vector.add(dMElementDescriptor);
    const stringArray10: (string | null)[] = ["completed", "incomplete", "not attempted", "unknown"];
    dMElementDescriptor = DMElementDescriptor.new$SSO("completion_status", "unknown", VocabularyValidator.new$AS(stringArray10));
    dMElementDescriptor.mDependentOn = new JavaVector<unknown>();
    dMElementDescriptor.mDependentOn.add("id"); // new String("id")
    vector.add(dMElementDescriptor);
    dMElementDescriptor = DMElementDescriptor.new$SSO("progress_measure", null, RealRangeValidator.new$OO(0.0, 1.0));
    dMElementDescriptor.mDependentOn = new JavaVector<unknown>();
    dMElementDescriptor.mDependentOn.add("id"); // new String("id")
    vector.add(dMElementDescriptor);
    dMElementDescriptor = DMElementDescriptor.new$SSIO("description", null, 250, SPMRangeValidator.new$I(250));
    dMDelimiterDescriptor = DMDelimiterDescriptor.new$SSIO("lang", "en", 250, LangStringValidator.new$());
    dMElementDescriptor.mDelimiters = new JavaVector<unknown>();
    dMElementDescriptor.mDelimiters.add(dMDelimiterDescriptor);
    dMElementDescriptor.mDependentOn = new JavaVector<unknown>();
    dMElementDescriptor.mDependentOn.add("id"); // new String("id")
    vector.add(dMElementDescriptor);
    dMElementDescriptor = DMElementDescriptor.new$SOI("objectives", vector, 100);
    sCORM_2004_DMElement = SCORM_2004_DMElement.new$OOO(dMElementDescriptor, null, this);
    this.mElements$$SCORM_2004_DM.put(dMElementDescriptor.mBinding, sCORM_2004_DMElement);
    dMElementDescriptor = DMElementDescriptor.new$SSO("progress_measure", null, RealRangeValidator.new$OO(0.0, 1.0));
    sCORM_2004_DMElement = SCORM_2004_DMElement.new$OOO(dMElementDescriptor, null, this);
    this.mElements$$SCORM_2004_DM.put(dMElementDescriptor.mBinding, sCORM_2004_DMElement);
    dMElementDescriptor = DMElementDescriptor.new$SSO("scaled_passing_score", null, RealRangeValidator.new$OO(-1.0, 1.0));
    dMElementDescriptor.mIsWriteable = false;
    sCORM_2004_DMElement = SCORM_2004_DMElement.new$OOO(dMElementDescriptor, null, this);
    this.mElements$$SCORM_2004_DM.put(dMElementDescriptor.mBinding, sCORM_2004_DMElement);
    vector = new JavaVector<unknown>();
    dMElementDescriptor = DMElementDescriptor.new$SSO("scaled", null, RealRangeValidator.new$OO(-1.0, 1.0));
    vector.add(dMElementDescriptor);
    dMElementDescriptor = DMElementDescriptor.new$SSO("raw", null, RealRangeValidator.new$OO(null, null));
    vector.add(dMElementDescriptor);
    dMElementDescriptor = DMElementDescriptor.new$SSO("min", null, RealRangeValidator.new$OO(null, null));
    vector.add(dMElementDescriptor);
    dMElementDescriptor = DMElementDescriptor.new$SSO("max", null, RealRangeValidator.new$OO(null, null));
    vector.add(dMElementDescriptor);
    dMElementDescriptor = DMElementDescriptor.new$SO("score", vector);
    sCORM_2004_DMElement = SCORM_2004_DMElement.new$OOO(dMElementDescriptor, null, this);
    this.mElements$$SCORM_2004_DM.put(dMElementDescriptor.mBinding, sCORM_2004_DMElement);
    dMElementDescriptor = DMElementDescriptor.new$SSO("session_time", null, DurationValidator.new$());
    dMElementDescriptor.mIsReadable = false;
    sCORM_2004_DMElement = SCORM_2004_DMElement.new$OOO(dMElementDescriptor, null, this);
    this.mElements$$SCORM_2004_DM.put(dMElementDescriptor.mBinding, sCORM_2004_DMElement);
    dMElementDescriptor = DMElementDescriptor.new$SSO("success_status", "unknown", VocabularyValidator.new$AS(stringArray9));
    sCORM_2004_DMElement = SCORM_2004_DMElement.new$OOO(dMElementDescriptor, null, this);
    this.mElements$$SCORM_2004_DM.put(dMElementDescriptor.mBinding, sCORM_2004_DMElement);
    dMElementDescriptor = DMElementDescriptor.new$SSIO("suspend_data", null, 64000, SPMRangeValidator.new$I(64000));
    sCORM_2004_DMElement = SCORM_2004_DMElement.new$OOO(dMElementDescriptor, null, this);
    this.mElements$$SCORM_2004_DM.put(dMElementDescriptor.mBinding, sCORM_2004_DMElement);
    const stringArray11: (string | null)[] = ["exit,message", "continue,message", "exit,no message", "continue,no message"];
    dMElementDescriptor = DMElementDescriptor.new$SSO("time_limit_action", "continue,no message", VocabularyValidator.new$AS(stringArray11));
    dMElementDescriptor.mIsWriteable = false;
    sCORM_2004_DMElement = SCORM_2004_DMElement.new$OOO(dMElementDescriptor, null, this);
    this.mElements$$SCORM_2004_DM.put(dMElementDescriptor.mBinding, sCORM_2004_DMElement);
    dMElementDescriptor = DMElementDescriptor.new$SSO("total_time", "PT0H0M0S", DurationValidator.new$());
    dMElementDescriptor.mIsWriteable = false;
    sCORM_2004_DMElement = SCORM_2004_DMElement.new$OOO(dMElementDescriptor, null, this);
    this.mElements$$SCORM_2004_DM.put(dMElementDescriptor.mBinding, sCORM_2004_DMElement);
  }
  static new$(): SCORM_2004_DM {
    const o = new SCORM_2004_DM();
    o.init$();
    return o;
  }

  // @port java:org.adl.datamodels.ieee.SCORM_2004_DM#equals(Lorg/adl/datamodels/DMRequest;Z)I
  equals$OZ(dMRequest: DMRequest | null, bl: boolean): number {
    let n = 0;
    const dMProcessingInfo = DMProcessingInfo.new$();
    n = this.findElement$$SCORM_2004_DM(dMRequest, dMProcessingInfo);
    if (n === 0) {
      const requestToken = dMRequest!.getNextToken();
      n = !dMRequest!.hasMoreTokens() ? (deref(requestToken).getType() === 3 ? deref(dMProcessingInfo.mElement).equals$OZ(requestToken, bl) : 9000) : 9000;
    }
    return n;
  }

  // @port java:org.adl.datamodels.ieee.SCORM_2004_DM#getDMBindingString()Ljava/lang/String;
  getDMBindingString(): string | null {
    return this.mBinding$$SCORM_2004_DM;
  }

  // @port java:org.adl.datamodels.ieee.SCORM_2004_DM#getDMElement(Ljava/lang/String;)Lorg/adl/datamodels/DMElement;
  getDMElement(string: string | null): DMElement | null {
    const dMElement = this.mElements$$SCORM_2004_DM!.get(string);
    return dMElement;
  }

  // @port java:org.adl.datamodels.ieee.SCORM_2004_DM#getValue(Lorg/adl/datamodels/DMRequest;Lorg/adl/datamodels/DMProcessingInfo;)I
  getValue(dMRequest: DMRequest | null, dMProcessingInfo: DMProcessingInfo | null): number {
    let n = 0;
    const dMProcessingInfo2 = DMProcessingInfo.new$();
    n = this.findElement$$SCORM_2004_DM(dMRequest, dMProcessingInfo2);
    if (n === 0) {
      const requestToken = dMRequest!.getNextToken();
      n = !dMRequest!.hasMoreTokens() ? deref(dMProcessingInfo2.mElement).getValue(requestToken, dMRequest!.isAdminRequest(), dMRequest!.supplyDefaultDelimiters(), dMProcessingInfo) : 9000;
    }
    return n;
  }

  // @port java:org.adl.datamodels.ieee.SCORM_2004_DM#initialize()I
  initialize(): number {
    return 0;
  }

  // @port java:org.adl.datamodels.ieee.SCORM_2004_DM#setValue(Lorg/adl/datamodels/DMRequest;)I
  setValue$O(dMRequest: DMRequest | null): number {
    return this.setValue$OZ(dMRequest, false);
  }

  // @port java:org.adl.datamodels.ieee.SCORM_2004_DM#setValue(Lorg/adl/datamodels/DMRequest;Z)I
  setValue$OZ(dMRequest: DMRequest | null, bl: boolean): number {
    let n = 0;
    const dMProcessingInfo = DMProcessingInfo.new$();
    n = this.findElement$$SCORM_2004_DM(dMRequest, dMProcessingInfo);
    if (n === 0) {
      const requestToken = dMRequest!.getNextToken();
      if (!dMRequest!.hasMoreTokens()) {
        if (deref(requestToken).getType() === 3) {
          if (deref(dMProcessingInfo.mElement).getDescription() !== null) {
            if (dMProcessingInfo.mElement!.getDescription()!.mIsUnique && !this.confirmUniqueness(dMRequest, requestToken)) {
              n = 1006;
              // (SCORM_2004_DMElement): translation-conventions.md section 4 "Casts", site C20
              if (dMProcessingInfo.mElement!.isInitialized() && deref((dMProcessingInfo.mElement as SCORM_2004_DMElement).getInternalValue()) === requestToken!.getValue()) {
                n = 0;
              }
              if (n !== 0 && dMProcessingInfo.mRecords !== null) {
                dMProcessingInfo.mRecords.removeAt(dMProcessingInfo.mRecords.size() - 1);
              }
            }
            // (SCORM_2004_DMElement): site C20
            if (n === 0 && dMProcessingInfo.mElement!.getDescription()!.mWriteOnce && dMProcessingInfo.mElement!.isInitialized() && !(deref((dMProcessingInfo.mElement as SCORM_2004_DMElement).getInternalValue()) === requestToken!.getValue())) {
              n = 1009;
            }
          }
          if (n === 0) {
            n = dMProcessingInfo.mElement!.setValue(requestToken, dMRequest!.isAdminRequest());
            if (n === 0) {
              dMProcessingInfo.mElement!.setBySCO(bl);
            }
            if (dMProcessingInfo.mRecords !== null && n !== 0 && n !== 9002) {
              dMProcessingInfo.mRecords.removeAt(dMProcessingInfo.mRecords.size() - 1);
            }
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

  // @port java:org.adl.datamodels.ieee.SCORM_2004_DM#showAllElements()V
  showAllElements(): void {}

  // @port java:org.adl.datamodels.ieee.SCORM_2004_DM#terminate()I
  terminate(): number {
    let string: string | null;
    let string2: string | null;
    let dMRequest: DMRequest | null = null;
    let dMProcessingInfo: DMProcessingInfo | null = null;
    let n = 0;
    dMRequest = DMRequest.new$S("cmi.total_time");
    dMRequest.getNextToken();
    dMProcessingInfo = DMProcessingInfo.new$();
    n = this.getValue(dMRequest, dMProcessingInfo);
    const string3 = dMProcessingInfo.mValue;
    dMRequest = DMRequest.new$SZZ("cmi.session_time", true, false);
    dMRequest.getNextToken();
    dMProcessingInfo = DMProcessingInfo.new$();
    n = this.getValue(dMRequest, dMProcessingInfo);
    if (n === 0) {
      string2 = dMProcessingInfo.mValue;
      string = DMTimeUtility.add(string3, string2);
      dMRequest = DMRequest.new$SSZ("cmi.total_time", string, true);
      dMRequest.getNextToken();
      n = this.setValue$O(dMRequest);
    }
    dMRequest = DMRequest.new$S("cmi.progress_measure");
    dMRequest.getNextToken();
    dMProcessingInfo = DMProcessingInfo.new$();
    n = this.getValue(dMRequest, dMProcessingInfo);
    string2 = dMProcessingInfo.mValue;
    dMRequest = DMRequest.new$S("cmi.completion_threshold");
    dMRequest.getNextToken();
    dMProcessingInfo = DMProcessingInfo.new$();
    n = this.getValue(dMRequest, dMProcessingInfo);
    string = dMProcessingInfo.mValue;
    if (string2 !== null && string !== null && !(string2 === "") && !(string === "")) {
      if (parseJavaDouble(string2) >= parseJavaDouble(string)) {
        dMRequest = DMRequest.new$SSZ("cmi.completion_status", "completed", true);
        dMRequest.getNextToken();
        n = this.setValue$O(dMRequest);
      } else if (parseJavaDouble(string2) < parseJavaDouble(string)) {
        dMRequest = DMRequest.new$SSZ("cmi.completion_status", "incomplete", true);
        dMRequest.getNextToken();
        n = this.setValue$O(dMRequest);
      }
    }
    dMRequest = DMRequest.new$S("cmi.score.scaled");
    dMRequest.getNextToken();
    dMProcessingInfo = DMProcessingInfo.new$();
    n = this.getValue(dMRequest, dMProcessingInfo);
    string2 = dMProcessingInfo.mValue;
    dMRequest = DMRequest.new$S("cmi.scaled_passing_score");
    dMRequest.getNextToken();
    dMProcessingInfo = DMProcessingInfo.new$();
    n = this.getValue(dMRequest, dMProcessingInfo);
    string = dMProcessingInfo.mValue;
    if (string !== null && !(string === "")) {
      if (string2 !== null && !(string2 === "")) {
        if (parseJavaDouble(string2) >= parseJavaDouble(string)) {
          dMRequest = DMRequest.new$SSZ("cmi.success_status", "passed", true);
          dMRequest.getNextToken();
          n = this.setValue$O(dMRequest);
        } else {
          dMRequest = DMRequest.new$SSZ("cmi.success_status", "failed", true);
          dMRequest.getNextToken();
          n = this.setValue$O(dMRequest);
        }
      } else {
        dMRequest = DMRequest.new$SSZ("cmi.success_status", "unknown", true);
        dMRequest.getNextToken();
        n = this.setValue$O(dMRequest);
      }
    }
    dMRequest = DMRequest.new$SZZ("cmi.exit", true, false);
    dMRequest.getNextToken();
    dMProcessingInfo = DMProcessingInfo.new$();
    n = this.getValue(dMRequest, dMProcessingInfo);
    if (deref(dMProcessingInfo.mValue) === "suspend" || dMProcessingInfo.mValue === "logout") {
      dMRequest = DMRequest.new$SSZ("cmi.entry", "resume", true);
      dMRequest.getNextToken();
      n = this.setValue$O(dMRequest);
      const dMElementDescriptor = DMElementDescriptor.new$SSO("session_time", null, DurationValidator.new$());
      dMElementDescriptor.mIsReadable = false;
      const sCORM_2004_DMElement = SCORM_2004_DMElement.new$OOO(dMElementDescriptor, null, this);
      this.mElements$$SCORM_2004_DM!.put(dMElementDescriptor.mBinding, sCORM_2004_DMElement);
    } else {
      dMRequest = DMRequest.new$SSZ("cmi.entry", "", true);
      dMRequest.getNextToken();
      n = this.setValue$O(dMRequest);
    }
    dMRequest = DMRequest.new$SSZ("cmi.exit", "", true);
    dMRequest.getNextToken();
    n = this.setValue$O(dMRequest);
    void n;
    return 0;
  }

  // @port java:org.adl.datamodels.ieee.SCORM_2004_DM#validate(Lorg/adl/datamodels/DMRequest;)I
  validate(dMRequest: DMRequest | null): number {
    let n = 0;
    const dMProcessingInfo = DMProcessingInfo.new$();
    n = this.findElement$$SCORM_2004_DM(dMRequest, dMProcessingInfo);
    if (n === 0) {
      const requestToken = dMRequest!.getNextToken();
      n = !dMRequest!.hasMoreTokens() ? (deref(requestToken).getType() === 3 ? deref(dMProcessingInfo.mElement).validate(requestToken) : 9000) : 9000;
    }
    return n;
  }

  // @port java:org.adl.datamodels.ieee.SCORM_2004_DM#confirmUniqueness(Lorg/adl/datamodels/DMRequest;Lorg/adl/datamodels/RequestToken;)Z
  private confirmUniqueness(var1: DMRequest | null, var2: RequestToken | null): boolean {
    let var3 = true;
    deref(MessageCollection.getInstance()).pause(true);
    let var4 = 0;
    deref(var1).reset();
    while (var1!.hasMoreTokens()) {
      let var5 = var1!.getCurToken();
      if (deref(var5).getType() === 2) {
        var4++;
      }
      var5 = var1!.getNextToken();
    }
    var1!.reset();
    let var19 = ""; // new String("")
    let var6 = var1!.getNextToken();
    var19 = var19 + deref(var6).getValue();
    var6 = var1!.getNextToken();
    var19 = var19 + "." + deref(var6).getValue();
    DMProcessingInfo.new$();
    let var8 = 0;
    let var9 = 0;
    while (var1!.hasMoreTokens() && var8 === 0) {
      let var10 = var1!.getCurToken();
      if (deref(var10).getType() !== 2) {
        var19 = var19 + "." + var10!.getValue();
        var10 = var1!.getNextToken();
      } else {
        if (++var9 === var4) {
          break;
        }
        var19 = var19 + "." + var10!.getValue();
        var10 = var1!.getNextToken();
      }
    }
    var6 = var1!.getNextToken();
    var6 = var1!.getNextToken();
    let var29 = 0;
    const var7 = DMProcessingInfo.new$();
    let var11 = var19 + "._count";
    let var12: DMRequest | null = null;
    try {
      var12 = DMRequest.new$S(var11);
      var12.getNextToken();
      var8 = this.getValue(var12, var7);
      if (var8 === 0) {
        var29 = parseJavaInt(var7.mValue);
      }
      // The handler calls printStackTrace, which is not modeled (ledger/jdk-shims.json).
      // Dead in the original: var11 joins token values DMRequest already parsed once (the request reached here through findElement), so it parses again; _count names a records element that exists, whose value is String.valueOf(a size), so parseInt succeeds.
      /* node:coverage ignore next */
    } catch ($e) { caught($e, "Exception"); throw new Error("Exception.printStackTrace is not ported: SCORM_2004_DM.confirmUniqueness"); }
    let var13 = deref(var2).getValue();
    for (let var14 = 0; var14 < var2!.getDelimiterCount(); var14++) {
      const var15 = var2!.getDelimiterAt(var14);
      var13 = var13 + deref(var15).showDotNotation();
    }
    for (let var33 = 0; var33 < var29 - 1; var33++) {
      var11 = var19 + "." + var33 + "." + deref(var6).getValue();
      try {
        var12 = DMRequest.new$SS(var11, var13);
        var12.getNextToken();
        var8 = this.equals$OZ(var12, false);
        if (var8 === 9501) {
          var3 = false;
          break;
        }
        // Dead in the original: the empty handler. var11 parses as above; the value goes through RequestToken(s, true), which catches its own parse errors; equals on an earlier record returns a code.
        /* node:coverage ignore next */
      } catch ($e) { caught($e, "Exception"); }
    }
    MessageCollection.getInstance()!.pause(false);
    return var3;
  }

  // @port java:org.adl.datamodels.ieee.SCORM_2004_DM#findElement(Lorg/adl/datamodels/DMRequest;Lorg/adl/datamodels/DMProcessingInfo;)I
  private findElement$$SCORM_2004_DM(dMRequest: DMRequest | null, dMProcessingInfo: DMProcessingInfo): number {
    let n = 0;
    let requestToken = deref(dMRequest).getNextToken();
    if (requestToken !== null && requestToken.getType() === 1) {
      let dMElement = this.mElements$$SCORM_2004_DM!.get(requestToken.getValue());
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

registerClass(SCORM_2004_DM);
