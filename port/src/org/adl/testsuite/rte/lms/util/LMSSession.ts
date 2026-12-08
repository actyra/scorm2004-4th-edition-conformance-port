// @port java:org.adl.testsuite.rte.lms.util.LMSSession
// Translated from port/decompiled/vineflower/LMSTest/org/adl/testsuite/rte/lms/util/LMSSession.java (CFR's
// text is the same apart from local names), with its inner class LMSSession$LMSSessionMemento (it keeps its
// LMSSession in this$0) and the empty synthetic class LMSSession$1. javap -c -p of the three classes in
// LMSTest.jar read beside it on 2026-12-07: getTestCase reads mIndex, stores mIndex + 1 and then indexes
// with the value it read; the private constructor is reached from the inner class through the synthetic
// LMSSession(LMSSession$1), which only calls LMSSession(); setSessionStateFromMemento's checkcast follows
// its instanceof test.
//
// The test session of the LMS test applet: the packages chosen to run, the LMS and learner details the user
// gave, and the overall status, as a shared instance. The fields are protected in the original, so the
// package may read them; they are public here. Serializable in the original, as is the memento; no
// serialization is translated yet.
//
// Kept as the original has them, and recorded in the golden (oracle/golden/lms-session.json):
// - getNumOfChosenPackages, getCurrentPackage and wasLastTest dereference the package array without a null
//   test, and getCurrentPackage indexes it at mIndex - 1 without a range test.
// - setOverallStatus can only clear the status (it ANDs with the current one), and getOverallStatus also
//   ANDs in both enrollment flags.
// - A memento's getState makes a new shared instance and copies its saved fields in, through the setters:
//   setOverallStatus ANDs the saved status with the new instance's true. The instance a caller still holds
//   is unchanged. A memento's own defaults (index -1, both enrollment flags false) differ from the
//   session's (0, true), but setState overwrites every one before a memento leaves getMementoOfSessionState.
// - The memento keeps the package array itself, not a copy.
// - commit does nothing.
import { registerClass } from "../../../../../../java/classes.ts";
import { at, deref } from "../../../../../../java/runtime.ts";

export class LMSSession {
  static readonly $javaName: string = "org.adl.testsuite.rte.lms.util.LMSSession";

  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#instance:Lorg/adl/testsuite/rte/lms/util/LMSSession;
  static instance: LMSSession | null = null;
  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#mCurrentPackagesToRun:[Ljava/lang/String;
  mCurrentPackagesToRun: (string | null)[] | null = null;
  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#mIndex:I
  mIndex: number = 0;
  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#mLMSName:Ljava/lang/String;
  mLMSName: string | null = null;
  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#mLMSVersion:Ljava/lang/String;
  mLMSVersion: string | null = null;
  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#mLMSVendor:Ljava/lang/String;
  mLMSVendor: string | null = null;
  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#mL1Name:Ljava/lang/String;
  mL1Name: string | null = null;
  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#mL1ID:Ljava/lang/String;
  mL1ID: string | null = null;
  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#mL2Name:Ljava/lang/String;
  mL2Name: string | null = null;
  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#mL2ID:Ljava/lang/String;
  mL2ID: string | null = null;
  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#mL1EnrollSuccess:Z
  mL1EnrollSuccess: boolean = false;
  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#mL2EnrollSuccess:Z
  mL2EnrollSuccess: boolean = false;
  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#mOverallStatus:Z
  mOverallStatus: boolean = false;
  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#mDetailedFileURI:Ljava/lang/String;
  mDetailedFileURI: string | null = null;
  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#mDetailedFileLastModified:J
  mDetailedFileLastModified: bigint = 0n;
  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#mObjName:Ljava/lang/String;
  mObjName: string | null = null;

  // No @port tag: the class has no <clinit> (instance starts at the JVM default). This restores the default,
  // as a fresh class loader would (translation-conventions.md section 3, Static initializers).
  static $clinit(): void {
    LMSSession.instance = null;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#<init>()V
  private init$(): void {
    // super(): java.lang.Object
    this.mIndex = 0;
    this.mLMSName = "";
    this.mLMSVersion = "";
    this.mLMSVendor = "";
    this.mL1Name = "";
    this.mL1ID = "";
    this.mL2Name = "";
    this.mL2ID = "";
    this.mL1EnrollSuccess = true;
    this.mL2EnrollSuccess = true;
    this.mOverallStatus = true;
    this.mDetailedFileURI = "";
    this.mDetailedFileLastModified = -1n;
    this.mObjName = "";
  }
  // Private in the original; the memento reaches it through the synthetic constructor below.
  static new$(): LMSSession {
    const o = new LMSSession();
    o.init$();
    return o;
  }
  // @port-inlined java:org.adl.testsuite.rte.lms.util.LMSSession#<init>(Lorg/adl/testsuite/rte/lms/util/LMSSession$1;)V -> LMSSession$LMSSessionMemento.getState calls LMSSession.new$ (the synthetic constructor only calls LMSSession())

  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#getInstance()Lorg/adl/testsuite/rte/lms/util/LMSSession;
  static getInstance(): LMSSession {
    if (LMSSession.instance === null) {
      LMSSession.instance = LMSSession.new$();
    }

    return LMSSession.instance;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#setPackagesToRun([Ljava/lang/String;)V
  setPackagesToRun(var1: (string | null)[] | null): void {
    this.mCurrentPackagesToRun = var1;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#getTestCase()Ljava/lang/String;
  getTestCase(): string | null {
    return this.mCurrentPackagesToRun !== null && this.mIndex < this.mCurrentPackagesToRun.length ? at(this.mCurrentPackagesToRun, this.mIndex++) : "";
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#getIndex()I
  getIndex(): number {
    return this.mIndex;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#getLMSName()Ljava/lang/String;
  getLMSName(): string | null {
    return this.mLMSName;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#getLMSVersion()Ljava/lang/String;
  getLMSVersion(): string | null {
    return this.mLMSVersion;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#getLMSVendor()Ljava/lang/String;
  getLMSVendor(): string | null {
    return this.mLMSVendor;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#getL1Name()Ljava/lang/String;
  getL1Name(): string | null {
    return this.mL1Name;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#getL2Name()Ljava/lang/String;
  getL2Name(): string | null {
    return this.mL2Name;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#getL1ID()Ljava/lang/String;
  getL1ID(): string | null {
    return this.mL1ID;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#getL2ID()Ljava/lang/String;
  getL2ID(): string | null {
    return this.mL2ID;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#getL1EnrollSuccess()Z
  getL1EnrollSuccess(): boolean {
    return this.mL1EnrollSuccess;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#getL2EnrollSuccess()Z
  getL2EnrollSuccess(): boolean {
    return this.mL2EnrollSuccess;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#getOverallStatus()Z
  getOverallStatus(): boolean {
    return this.mOverallStatus && this.mL1EnrollSuccess && this.mL2EnrollSuccess;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#getNumOfChosenPackages()I
  getNumOfChosenPackages(): number {
    return deref(this.mCurrentPackagesToRun).length;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#getDetailedFileURI()Ljava/lang/String;
  getDetailedFileURI(): string | null {
    return this.mDetailedFileURI;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#getDetailedFileLastModified()J
  getDetailedFileLastModified(): bigint {
    return this.mDetailedFileLastModified;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#getCurrentPackage()Ljava/lang/String;
  getCurrentPackage(): string | null {
    return at(this.mCurrentPackagesToRun, this.mIndex - 1);
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#getObjName()Ljava/lang/String;
  getObjName(): string | null {
    return this.mObjName;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#wasLastTest()Z
  wasLastTest(): boolean {
    return this.mIndex >= deref(this.mCurrentPackagesToRun).length;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#setLMSName(Ljava/lang/String;)V
  setLMSName(var1: string | null): void {
    this.mLMSName = var1;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#setLMSVersion(Ljava/lang/String;)V
  setLMSVersion(var1: string | null): void {
    this.mLMSVersion = var1;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#setLMSVendor(Ljava/lang/String;)V
  setLMSVendor(var1: string | null): void {
    this.mLMSVendor = var1;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#setL1Name(Ljava/lang/String;)V
  setL1Name(var1: string | null): void {
    this.mL1Name = var1;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#setL2Name(Ljava/lang/String;)V
  setL2Name(var1: string | null): void {
    this.mL2Name = var1;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#setL1ID(Ljava/lang/String;)V
  setL1ID(var1: string | null): void {
    this.mL1ID = var1;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#setL2ID(Ljava/lang/String;)V
  setL2ID(var1: string | null): void {
    this.mL2ID = var1;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#setL1EnrollSuccess(Z)V
  setL1EnrollSuccess(var1: boolean): void {
    this.mL1EnrollSuccess = var1;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#setL2EnrollSuccess(Z)V
  setL2EnrollSuccess(var1: boolean): void {
    this.mL2EnrollSuccess = var1;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#setOverallStatus(Z)V
  setOverallStatus(var1: boolean): void {
    this.mOverallStatus = var1 && this.mOverallStatus;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#commit()V
  commit(): void {}

  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#resetState()V
  resetState(): void {
    LMSSession.instance = null;
    LMSSession.instance = LMSSession.new$();
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#setIndex(I)V
  setIndex(var1: number): void {
    this.mIndex = var1;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#setDetailedFileURI(Ljava/lang/String;)V
  setDetailedFileURI(var1: string | null): void {
    this.mDetailedFileURI = var1;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#setDetailedFileLastModified(J)V
  setDetailedFileLastModified(var1: bigint): void {
    this.mDetailedFileLastModified = var1;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#setSessionStateFromMemento(Ljava/lang/Object;)Z
  setSessionStateFromMemento(var1: unknown): boolean {
    let var2 = false;
    if (var1 instanceof LMSSession$LMSSessionMemento) {
      var1.getState(); // (LMSSession.LMSSessionMemento) var1 after its instanceof test: site C26
      var2 = true;
    }

    return var2;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#getMementoOfSessionState()Ljava/lang/Object;
  getMementoOfSessionState(): unknown {
    const var1 = LMSSession$LMSSessionMemento.new$O(this);
    var1.setState();
    return var1;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSSession#setObjName(Ljava/lang/String;)V
  setObjName(var1: string | null): void {
    this.mObjName = var1;
  }
}

// @port java:org.adl.testsuite.rte.lms.util.LMSSession$1
// An empty class javac made only as the parameter type of the synthetic LMSSession(LMSSession$1)
// constructor, so that the private constructor can be reached from the inner class; it has no members and
// nothing makes one.

// @port java:org.adl.testsuite.rte.lms.util.LMSSession$LMSSessionMemento
export class LMSSession$LMSSessionMemento {
  static readonly $javaName: string = "org.adl.testsuite.rte.lms.util.LMSSession$LMSSessionMemento";

  // @port java:org.adl.testsuite.rte.lms.util.LMSSession$LMSSessionMemento#memCurrentPackagesToRun:[Ljava/lang/String;
  private memCurrentPackagesToRun: (string | null)[] | null = null;
  // @port java:org.adl.testsuite.rte.lms.util.LMSSession$LMSSessionMemento#memIndex:I
  private memIndex: number = 0;
  // @port java:org.adl.testsuite.rte.lms.util.LMSSession$LMSSessionMemento#memLMSName:Ljava/lang/String;
  private memLMSName: string | null = null;
  // @port java:org.adl.testsuite.rte.lms.util.LMSSession$LMSSessionMemento#memLMSVersion:Ljava/lang/String;
  private memLMSVersion: string | null = null;
  // @port java:org.adl.testsuite.rte.lms.util.LMSSession$LMSSessionMemento#memLMSVendor:Ljava/lang/String;
  private memLMSVendor: string | null = null;
  // @port java:org.adl.testsuite.rte.lms.util.LMSSession$LMSSessionMemento#memL1Name:Ljava/lang/String;
  private memL1Name: string | null = null;
  // @port java:org.adl.testsuite.rte.lms.util.LMSSession$LMSSessionMemento#memL1ID:Ljava/lang/String;
  private memL1ID: string | null = null;
  // @port java:org.adl.testsuite.rte.lms.util.LMSSession$LMSSessionMemento#memL2Name:Ljava/lang/String;
  private memL2Name: string | null = null;
  // @port java:org.adl.testsuite.rte.lms.util.LMSSession$LMSSessionMemento#memL2ID:Ljava/lang/String;
  private memL2ID: string | null = null;
  // @port java:org.adl.testsuite.rte.lms.util.LMSSession$LMSSessionMemento#memL1EnrollSuccess:Z
  private memL1EnrollSuccess: boolean = false;
  // @port java:org.adl.testsuite.rte.lms.util.LMSSession$LMSSessionMemento#memL2EnrollSuccess:Z
  private memL2EnrollSuccess: boolean = false;
  // @port java:org.adl.testsuite.rte.lms.util.LMSSession$LMSSessionMemento#memOverallStatus:Z
  private memOverallStatus: boolean = false;
  // @port java:org.adl.testsuite.rte.lms.util.LMSSession$LMSSessionMemento#memDetailedFileURI:Ljava/lang/String;
  private memDetailedFileURI: string | null = null;
  // @port java:org.adl.testsuite.rte.lms.util.LMSSession$LMSSessionMemento#memDetailedFileLastModified:J
  private memDetailedFileLastModified: bigint = 0n;
  // @port java:org.adl.testsuite.rte.lms.util.LMSSession$LMSSessionMemento#memObjName:Ljava/lang/String;
  private memObjName: string | null = null;
  // @port java:org.adl.testsuite.rte.lms.util.LMSSession$LMSSessionMemento#this$0:Lorg/adl/testsuite/rte/lms/util/LMSSession;
  private this$0: LMSSession | null = null;

  // @port java:org.adl.testsuite.rte.lms.util.LMSSession$LMSSessionMemento#<init>(Lorg/adl/testsuite/rte/lms/util/LMSSession;)V
  private init$O(this$0: LMSSession): void {
    this.this$0 = this$0;
    // super(): java.lang.Object
    this.memIndex = -1;
    this.memLMSName = "";
    this.memLMSVersion = "";
    this.memLMSVendor = "";
    this.memL1Name = "";
    this.memL1ID = "";
    this.memL2Name = "";
    this.memL2ID = "";
    this.memL1EnrollSuccess = false;
    this.memL2EnrollSuccess = false;
    this.memOverallStatus = true;
    this.memDetailedFileURI = "";
    this.memDetailedFileLastModified = -1n;
    this.memObjName = "";
  }
  static new$O(this$0: LMSSession): LMSSession$LMSSessionMemento {
    const o = new LMSSession$LMSSessionMemento();
    o.init$O(this$0);
    return o;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSSession$LMSSessionMemento#getState()V
  getState(): void {
    LMSSession.instance = LMSSession.new$();
    deref(LMSSession.instance).setPackagesToRun(this.memCurrentPackagesToRun);
    deref(LMSSession.instance).setIndex(this.memIndex);
    deref(LMSSession.instance).setLMSName(this.memLMSName);
    deref(LMSSession.instance).setLMSVersion(this.memLMSVersion);
    deref(LMSSession.instance).setLMSVendor(this.memLMSVendor);
    deref(LMSSession.instance).setL1Name(this.memL1Name);
    deref(LMSSession.instance).setL1ID(this.memL1ID);
    deref(LMSSession.instance).setL2Name(this.memL2Name);
    deref(LMSSession.instance).setL2ID(this.memL2ID);
    deref(LMSSession.instance).setL1EnrollSuccess(this.memL1EnrollSuccess);
    deref(LMSSession.instance).setL2EnrollSuccess(this.memL2EnrollSuccess);
    deref(LMSSession.instance).setOverallStatus(this.memOverallStatus);
    deref(LMSSession.instance).setDetailedFileURI(this.memDetailedFileURI);
    deref(LMSSession.instance).setDetailedFileLastModified(this.memDetailedFileLastModified);
    deref(LMSSession.instance).setObjName(this.memObjName);
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSSession$LMSSessionMemento#setState()V
  setState(): void {
    const outer = deref(this.this$0);
    this.memCurrentPackagesToRun = outer.mCurrentPackagesToRun;
    this.memIndex = outer.mIndex;
    this.memLMSName = outer.mLMSName;
    this.memLMSVersion = outer.mLMSVersion;
    this.memLMSVendor = outer.mLMSVendor;
    this.memL1Name = outer.mL1Name;
    this.memL1ID = outer.mL1ID;
    this.memL2Name = outer.mL2Name;
    this.memL2ID = outer.mL2ID;
    this.memL1EnrollSuccess = outer.mL1EnrollSuccess;
    this.memL2EnrollSuccess = outer.mL2EnrollSuccess;
    this.memOverallStatus = outer.mOverallStatus;
    this.memDetailedFileURI = outer.mDetailedFileURI;
    this.memDetailedFileLastModified = outer.mDetailedFileLastModified;
    this.memObjName = outer.mObjName;
  }
}

registerClass(LMSSession);
registerClass(LMSSession$LMSSessionMemento);
