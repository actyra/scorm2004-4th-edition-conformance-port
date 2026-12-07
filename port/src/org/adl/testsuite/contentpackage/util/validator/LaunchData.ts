// @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData
// Translated from port/decompiled/cfr/ContentPackageTest/org/adl/testsuite/contentpackage/util/validator/LaunchData.java
// (Vineflower agrees apart from local names and layout). What the content package validator gathers about one
// launchable item: identifiers, the three xml:base values, launch parameters, the sequencing values it reports,
// the navigation controls hidden, and the launch line built from them.
//
// Kept as the original has them:
// - getXMLBase() tests its StringBuffer with equals(""), Object.equals on a StringBuffer, never true, so a
//   "/" is added after an empty manifest xml:base when the next part is not empty; a null part is appended
//   as "null", and a null manifest xml:base is a NullPointerException (new StringBuffer(null)).
// - getLaunchLine() strips every leading '?' and '&' from the parameters; parameters starting with '#' are
//   dropped when the location already has a '#'; the location and xml:base pass through
//   decodeHandler.decode(..., "UTF-16"), the parameters do not.
// - mLogger is made and never used.
import { decodeHandler } from "../../../../util/decode/decodeHandler.ts";
import { JavaArrayList } from "../../../../../../java/collections.ts";
import { Logger } from "../../../../../../java/logging.ts";
import { JavaStringBuffer } from "../../../../../../java/StringBuffer.ts";
import { deref, javaConcat, javaEquals, javaSubstring } from "../../../../../../java/runtime.ts";
import { registerClass } from "../../../../../../java/classes.ts";

export class LaunchData {
  static readonly $javaName: string = "org.adl.testsuite.contentpackage.util.validator.LaunchData";

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#mPrevious:Z
  mPrevious = false;
  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#mContinue:Z
  mContinue = false;
  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#mExit:Z
  mExit = false;
  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#mExitAll:Z
  mExitAll = false;
  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#mAbandon:Z
  mAbandon = false;
  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#mSuspendAll:Z
  mSuspendAll = false;
  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#mLogger:Ljava/util/logging/Logger;
  private mLogger: Logger | null = null;
  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#mOrganizationIdentifier:Ljava/lang/String;
  private mOrganizationIdentifier: string | null = null;
  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#mItemIdentifier:Ljava/lang/String;
  private mItemIdentifier: string | null = null;
  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#mResourceIdentifier:Ljava/lang/String;
  private mResourceIdentifier: string | null = null;
  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#mManifestXMLBase:Ljava/lang/String;
  private mManifestXMLBase: string | null = null;
  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#mResourcesXMLBase:Ljava/lang/String;
  private mResourcesXMLBase: string | null = null;
  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#mResourceXMLBase:Ljava/lang/String;
  private mResourceXMLBase: string | null = null;
  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#mParameters:Ljava/lang/String;
  private mParameters: string | null = null;
  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#mPersistState:Ljava/lang/String;
  private mPersistState: string | null = null;
  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#mLocation:Ljava/lang/String;
  private mLocation: string | null = null;
  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#mSCORMType:Ljava/lang/String;
  private mSCORMType: string | null = null;
  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#mItemTitle:Ljava/lang/String;
  private mItemTitle: string | null = null;
  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#mDataFromLMS:Ljava/lang/String;
  private mDataFromLMS: string | null = null;
  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#mTimeLimitAction:Ljava/lang/String;
  private mTimeLimitAction: string | null = null;
  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#mMinNormalizedMeasure:Ljava/lang/String;
  private mMinNormalizedMeasure: string | null = null;
  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#mAttemptAbsoluteDurationLimit:Ljava/lang/String;
  private mAttemptAbsoluteDurationLimit: string | null = null;
  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#mCompletionThreshold:Ljava/lang/String;
  private mCompletionThreshold: string | null = null;
  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#mObjectivesList:Ljava/lang/String;
  private mObjectivesList: string | null = null;
  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#mDataMapDataList:Ljava/util/List;
  private mDataMapDataList: JavaArrayList<unknown> | null = null;

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#<init>()V
  private init$(): void {
    // super(): java.lang.Object
    this.mPrevious = false;
    this.mContinue = false;
    this.mExit = false;
    this.mExitAll = false;
    this.mAbandon = false;
    this.mSuspendAll = false;
    this.mLogger = Logger.getLogger("org.adl.util.debug.validator");
    this.mOrganizationIdentifier = "";
    this.mItemIdentifier = "";
    this.mResourceIdentifier = "";
    this.mManifestXMLBase = "";
    this.mResourcesXMLBase = "";
    this.mResourceXMLBase = "";
    this.mParameters = "";
    this.mPersistState = "";
    this.mLocation = "";
    this.mSCORMType = "";
    this.mItemTitle = "";
    this.mDataFromLMS = "";
    this.mTimeLimitAction = "";
    this.mMinNormalizedMeasure = "";
    this.mAttemptAbsoluteDurationLimit = "";
    this.mCompletionThreshold = "";
    this.mObjectivesList = "";
    this.mDataMapDataList = JavaArrayList.new$<unknown>();
  }
  static new$(): LaunchData {
    const o = new LaunchData();
    o.init$();
    return o;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#setOrganizationIdentifier(Ljava/lang/String;)V
  setOrganizationIdentifier(string: string | null): void {
    this.mOrganizationIdentifier = string;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#setItemIdentifier(Ljava/lang/String;)V
  setItemIdentifier(string: string | null): void {
    this.mItemIdentifier = string;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#setResourceIdentifier(Ljava/lang/String;)V
  setResourceIdentifier(string: string | null): void {
    this.mResourceIdentifier = string;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#setManifestXMLBase(Ljava/lang/String;)V
  setManifestXMLBase(string: string | null): void {
    this.mManifestXMLBase = string;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#setResourcesXMLBase(Ljava/lang/String;)V
  setResourcesXMLBase(string: string | null): void {
    this.mResourcesXMLBase = string;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#setResourceXMLBase(Ljava/lang/String;)V
  setResourceXMLBase(string: string | null): void {
    this.mResourceXMLBase = string;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#setParameters(Ljava/lang/String;)V
  setParameters(string: string | null): void {
    this.mParameters = string;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#setPersistState(Ljava/lang/String;)V
  setPersistState(string: string | null): void {
    this.mPersistState = string;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#setLocation(Ljava/lang/String;)V
  setLocation(string: string | null): void {
    this.mLocation = string;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#setSCORMType(Ljava/lang/String;)V
  setSCORMType(string: string | null): void {
    this.mSCORMType = string;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#setItemTitle(Ljava/lang/String;)V
  setItemTitle(string: string | null): void {
    this.mItemTitle = string;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#setDataFromLMS(Ljava/lang/String;)V
  setDataFromLMS(string: string | null): void {
    this.mDataFromLMS = string;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#setTimeLimitAction(Ljava/lang/String;)V
  setTimeLimitAction(string: string | null): void {
    this.mTimeLimitAction = string;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#setMinNormalizedMeasure(Ljava/lang/String;)V
  setMinNormalizedMeasure(string: string | null): void {
    this.mMinNormalizedMeasure = string;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#setAttemptAbsoluteDurationLimit(Ljava/lang/String;)V
  setAttemptAbsoluteDurationLimit(string: string | null): void {
    this.mAttemptAbsoluteDurationLimit = string;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#setCompletionThreshold(Ljava/lang/String;)V
  setCompletionThreshold(string: string | null): void {
    this.mCompletionThreshold = string;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#setObjectivesList(Ljava/lang/String;)V
  setObjectivesList(string: string | null): void {
    this.mObjectivesList = string;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#setPrevious(Z)V
  setPrevious(bl: boolean): void {
    this.mPrevious = bl;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#setContinue(Z)V
  setContinue(bl: boolean): void {
    this.mContinue = bl;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#setExit(Z)V
  setExit(bl: boolean): void {
    this.mExit = bl;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#setExitAll(Z)V
  setExitAll(bl: boolean): void {
    this.mExitAll = bl;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#setAbandon(Z)V
  setAbandon(bl: boolean): void {
    this.mAbandon = bl;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#setSuspendAll(Z)V
  setSuspendAll(bl: boolean): void {
    this.mSuspendAll = bl;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#getOrganizationIdentifier()Ljava/lang/String;
  getOrganizationIdentifier(): string | null {
    return this.mOrganizationIdentifier;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#getItemIdentifier()Ljava/lang/String;
  getItemIdentifier(): string | null {
    return this.mItemIdentifier;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#getResourceIdentifier()Ljava/lang/String;
  getResourceIdentifier(): string | null {
    return this.mResourceIdentifier;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#getManifestXMLBase()Ljava/lang/String;
  getManifestXMLBase(): string | null {
    return this.mManifestXMLBase;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#getResourcesXMLBase()Ljava/lang/String;
  getResourcesXMLBase(): string | null {
    return this.mResourcesXMLBase;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#getResourceXMLBase()Ljava/lang/String;
  getResourceXMLBase(): string | null {
    return this.mResourceXMLBase;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#getXMLBase()Ljava/lang/String;
  getXMLBase(): string {
    const stringBuffer = JavaStringBuffer.new$S(this.mManifestXMLBase);
    if (!(javaEquals(stringBuffer, "") || deref(this.mResourcesXMLBase) === "" || stringBuffer.toString().endsWith("/"))) {
      stringBuffer.append("/");
    }
    stringBuffer.append(this.mResourcesXMLBase);
    if (!(javaEquals(stringBuffer, "") || deref(this.mResourceXMLBase) === "" || stringBuffer.toString().endsWith("/"))) {
      stringBuffer.append("/");
    }
    stringBuffer.append(this.mResourceXMLBase);
    return stringBuffer.toString();
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#getParameters()Ljava/lang/String;
  getParameters(): string | null {
    return this.mParameters;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#getPersistState()Ljava/lang/String;
  getPersistState(): string | null {
    return this.mPersistState;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#getLocation()Ljava/lang/String;
  getLocation(): string | null {
    return this.mLocation;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#getSCORMType()Ljava/lang/String;
  getSCORMType(): string | null {
    return this.mSCORMType;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#getItemTitle()Ljava/lang/String;
  getItemTitle(): string | null {
    return this.mItemTitle;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#getDataFromLMS()Ljava/lang/String;
  getDataFromLMS(): string | null {
    return this.mDataFromLMS;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#getTimeLimitAction()Ljava/lang/String;
  getTimeLimitAction(): string | null {
    return this.mTimeLimitAction;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#getMinNormalizedMeasure()Ljava/lang/String;
  getMinNormalizedMeasure(): string | null {
    return this.mMinNormalizedMeasure;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#getAttemptAbsoluteDurationLimit()Ljava/lang/String;
  getAttemptAbsoluteDurationLimit(): string | null {
    return this.mAttemptAbsoluteDurationLimit;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#getCompletionThreshold()Ljava/lang/String;
  getCompletionThreshold(): string | null {
    return this.mCompletionThreshold;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#getObjectivesList()Ljava/lang/String;
  getObjectivesList(): string | null {
    return this.mObjectivesList;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#getPrevious()Z
  getPrevious(): boolean {
    return this.mPrevious;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#getContinue()Z
  getContinue(): boolean {
    return this.mContinue;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#getExit()Z
  getExit(): boolean {
    return this.mExit;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#getExitAll()Z
  getExitAll(): boolean {
    return this.mExitAll;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#getAbandon()Z
  getAbandon(): boolean {
    return this.mAbandon;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#getSuspendAll()Z
  getSuspendAll(): boolean {
    return this.mSuspendAll;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#getLaunchLine()Ljava/lang/String;
  getLaunchLine(): string | null {
    let string: string | null = "";
    let string2: string | null = "";
    let string3 = this.getXMLBase();
    const decodeHandler2 = decodeHandler.new$();
    if (!(string3 === "") && !string3.endsWith("/")) {
      string3 = string3 + "/";
    }
    string = this.mLocation;
    string2 = this.mParameters;
    if (!(deref(string2) === "")) {
      while (deref(string2).startsWith("?") || deref(string2).startsWith("&")) {
        string2 = javaSubstring(deref(string2), 1);
      }
      if (deref(string2).startsWith("#")) {
        if (deref(string).indexOf("#") !== -1) {
          return decodeHandler2.decode(string3 + string, "UTF-16");
        }
        return String(decodeHandler2.decode(string3 + string, "UTF-16")) + string2;
      }
      string = deref(string).indexOf("?") !== -1 ? javaConcat(deref(string), "&") : javaConcat(deref(string), "?");
    }
    return String(decodeHandler2.decode(string3 + string, "UTF-16")) + string2;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#getDataMapDataList()Ljava/util/List;
  getDataMapDataList(): JavaArrayList<unknown> | null {
    return this.mDataMapDataList;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.LaunchData#setDataMapDataList(Ljava/util/List;)V
  setDataMapDataList(list: JavaArrayList<unknown> | null): void {
    this.mDataMapDataList = list;
  }
}

registerClass(LaunchData);
