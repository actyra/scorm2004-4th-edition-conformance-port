// @port java:org.adl.sequencer.ADLValidRequests
// Translated from port/decompiled/cfr/cmidatamodel/org/adl/sequencer/ADLValidRequests.java.
// implements java.io.Serializable: a marker interface with no members.
// A record of public fields: the navigation requests the sequencer currently allows. mChoice maps an
// activity ID to its ADLTOC entry and mJump holds the IDs a jump may target (SCORM_2004_NAV_DMElement reads
// both with get/containsKey only, so their value types are not fixed here); mTOC is never read by
// cmidatamodel code.
import type { JavaHashtable } from "../../../java/Hashtable.ts";
import type { JavaVector } from "../../../java/runtime.ts";
import { registerClass } from "../../../java/classes.ts";

export class ADLValidRequests {
  static readonly $javaName: string = "org.adl.sequencer.ADLValidRequests";

  // @port java:org.adl.sequencer.ADLValidRequests#mStart:Z
  mStart: boolean = false;
  // @port java:org.adl.sequencer.ADLValidRequests#mResume:Z
  mResume: boolean = false;
  // @port java:org.adl.sequencer.ADLValidRequests#mContinue:Z
  mContinue: boolean = false;
  // @port java:org.adl.sequencer.ADLValidRequests#mContinueExit:Z
  mContinueExit: boolean = false;
  // @port java:org.adl.sequencer.ADLValidRequests#mPrevious:Z
  mPrevious: boolean = false;
  // @port java:org.adl.sequencer.ADLValidRequests#mSuspend:Z
  mSuspend: boolean = false;
  // @port java:org.adl.sequencer.ADLValidRequests#mChoice:Ljava/util/Hashtable;
  mChoice: JavaHashtable<string | null, unknown> | null = null;
  // @port java:org.adl.sequencer.ADLValidRequests#mJump:Ljava/util/Hashtable;
  mJump: JavaHashtable<string | null, unknown> | null = null;
  // @port java:org.adl.sequencer.ADLValidRequests#mTOC:Ljava/util/Vector;
  mTOC: JavaVector<unknown> | null = null;

  // @port java:org.adl.sequencer.ADLValidRequests#<init>()V
  private init$(): void {
    // super(): java.lang.Object
    this.mStart = false;
    this.mResume = false;
    this.mContinue = false;
    this.mContinueExit = false;
    this.mPrevious = false;
    this.mSuspend = false;
    this.mChoice = null;
    this.mJump = null;
    this.mTOC = null;
  }
  static new$(): ADLValidRequests {
    const o = new ADLValidRequests();
    o.init$();
    return o;
  }
}

registerClass(ADLValidRequests);
