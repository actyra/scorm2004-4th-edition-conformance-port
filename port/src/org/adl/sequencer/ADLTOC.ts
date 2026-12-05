// @port java:org.adl.sequencer.ADLTOC
// Translated from port/decompiled/cfr/cmidatamodel/org/adl/sequencer/ADLTOC.java (Vineflower's text is the
// same).
// implements java.io.Serializable: a marker interface with no members.
// _Debug is copied from DebugIndicator.ON when the class initializes. ON is a public static that code
// outside the class may assign, so the class is initialized on first use, as Java does it ($lazyInit,
// src/java/classes.ts); its only such use from outside is new$, which starts with initClass.
import { DebugIndicator } from "../util/debug/DebugIndicator.ts";
import { System } from "../../../java/system.ts";
import { initClass, registerClass } from "../../../java/classes.ts";

export class ADLTOC {
  static readonly $javaName: string = "org.adl.sequencer.ADLTOC";
  static readonly $lazyInit = true;

  // @port java:org.adl.sequencer.ADLTOC#_Debug:Z
  private static _Debug: boolean = false;
  // @port java:org.adl.sequencer.ADLTOC#mTitle:Ljava/lang/String;
  mTitle: string | null = null;
  // @port java:org.adl.sequencer.ADLTOC#mDepth:I
  mDepth: number = 0;
  // @port java:org.adl.sequencer.ADLTOC#mCount:I
  mCount: number = 0;
  // @port java:org.adl.sequencer.ADLTOC#mLeaf:Z
  mLeaf: boolean = false;
  // @port java:org.adl.sequencer.ADLTOC#mParent:I
  mParent: number = 0;
  // @port java:org.adl.sequencer.ADLTOC#mInChoice:Z
  mInChoice: boolean = false;
  // @port java:org.adl.sequencer.ADLTOC#mIsEnabled:Z
  mIsEnabled: boolean = false;
  // @port java:org.adl.sequencer.ADLTOC#mIsVisible:Z
  mIsVisible: boolean = false;
  // @port java:org.adl.sequencer.ADLTOC#mIsCurrent:Z
  mIsCurrent: boolean = false;
  // @port java:org.adl.sequencer.ADLTOC#mIsSelectable:Z
  mIsSelectable: boolean = false;
  // @port java:org.adl.sequencer.ADLTOC#mID:Ljava/lang/String;
  mID: string | null = null;

  // @port java:org.adl.sequencer.ADLTOC#<clinit>()V
  static $clinit(): void {
    ADLTOC._Debug = DebugIndicator.ON;
  }

  // @port java:org.adl.sequencer.ADLTOC#<init>()V
  private init$(): void {
    // super(): java.lang.Object
    this.mTitle = "";
    this.mDepth = -1;
    this.mCount = -1;
    this.mLeaf = false;
    this.mParent = -1;
    this.mInChoice = false;
    this.mIsEnabled = true;
    this.mIsVisible = true;
    this.mIsCurrent = false;
    this.mIsSelectable = true;
    this.mID = null;
  }
  static new$(): ADLTOC {
    initClass(ADLTOC);
    const o = new ADLTOC();
    o.init$();
    return o;
  }

  // @port java:org.adl.sequencer.ADLTOC#dumpState()V
  dumpState(): void {
    if (ADLTOC._Debug) {
      System.out.println("  :: ADLTOC       --> BEGIN - dumpState");
      System.out.println("  ::--> Title:       " + this.mTitle);
      System.out.println("  ::--> Depth:       " + this.mDepth);
      System.out.println("  ::--> Count:       " + this.mCount);
      System.out.println("  ::--> Activity ID: " + this.mID);
      System.out.println("  ::--> Leaf?        " + this.mLeaf);
      System.out.println("  ::--> In Choice?   " + this.mInChoice);
      System.out.println("  ::--> Parent:      " + this.mParent);
      System.out.println("  ::--> Enabled:     " + this.mIsEnabled);
      System.out.println("  ::--> Visible:     " + this.mIsVisible);
      System.out.println("  ::--> Current:     " + this.mIsCurrent);
      System.out.println("  ::--> Selectable:  " + this.mIsSelectable);
      System.out.println("  :: ADLTOC       --> END   - dumpState");
    }
  }
}

registerClass(ADLTOC);
