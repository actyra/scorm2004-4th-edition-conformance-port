// @port java:org.adl.testsuite.rte.sco.SCOSession
// Translated from port/decompiled/cfr/SCOTest/org/adl/testsuite/rte/sco/SCOSession.java. Compared with
// Vineflower (2026-12-06), method by method: the same statements. CFR writes the loops in
// supportsDataTransfer as `if (!bl || status) continue; bl = false;`, Vineflower as
// `if (bl && !status) bl = false;`; the translation follows Vineflower's form (the same tests in the same
// order: once bl is false the element is not read). The constructor's field initializers and body follow
// javap -c -p of SCOTest.jar (initializers in declaration order, then the twelve Vectors of the body).
// What the SCO run-time test records about one SCO session: which API calls the SCO made, whether each
// succeeded, and which data model elements and calls it used.
//
// Kept as the original has them:
// - The name calledStateManagment (sic).
// - mScoRTE1 is never set: isSCORTE1() is always false.
// - setDataModel sorts an element into mScoRTE2 by the SCORM 1.2 names (cmi.core.*, cmi.suspend_data,
//   cmi.launch_data); every SCORM 2004 name sets mScoRTE3. A null name throws NullPointerException at the
//   first equalsIgnoreCase. setDataTransferCall(null) and setStateMgmtCall(null) store null once.
// - supportsDataTransfer and supportsStateManagement only look at a status Vector when the matching
//   call Vector is non-empty, and isDataModelCompliant counts no status at all as compliant.
// - clearSession resets every field to its starting value, but empties the Vectors instead of replacing them,
//   so a Vector a caller got from getDataModelItems, getDataTransferCalls or getStateMgmtCalls is emptied too.
// The casts `(Boolean) vector.elementAt(n)` cannot fail: the six status Vectors are private and filled
// only by the set*Status methods, with `new Boolean(bl)` (translation-conventions.md section 4 "Casts",
// site C22). A Boolean is the boolean itself (ledger/jdk-shims.json, java/lang/Boolean.<init>:(Z)V).
import { JavaVector } from "../../../../../java/runtime.ts";
import { javaEqualsIgnoreCase } from "../../../../../java/casing.ts";
import { registerClass } from "../../../../../java/classes.ts";

export class SCOSession {
  static readonly $javaName: string = "org.adl.testsuite.rte.sco.SCOSession";

  // @port java:org.adl.testsuite.rte.sco.SCOSession#mScoRTE1:Z
  private mScoRTE1: boolean = false;
  // @port java:org.adl.testsuite.rte.sco.SCOSession#mScoRTE2:Z
  private mScoRTE2: boolean = false;
  // @port java:org.adl.testsuite.rte.sco.SCOSession#mScoRTE3:Z
  private mScoRTE3: boolean = false;
  // @port java:org.adl.testsuite.rte.sco.SCOSession#mLmsInitializeCalled:Z
  private mLmsInitializeCalled: boolean = false;
  // @port java:org.adl.testsuite.rte.sco.SCOSession#mLmsFinishedCalled:Z
  private mLmsFinishedCalled: boolean = false;
  // @port java:org.adl.testsuite.rte.sco.SCOSession#mLmsGetValueCalled:Ljava/util/Vector;
  private mLmsGetValueCalled: JavaVector<boolean> | null = null;
  // @port java:org.adl.testsuite.rte.sco.SCOSession#mLmsSetValueCalled:Ljava/util/Vector;
  private mLmsSetValueCalled: JavaVector<boolean> | null = null;
  // @port java:org.adl.testsuite.rte.sco.SCOSession#mLmsCommitCalled:Ljava/util/Vector;
  private mLmsCommitCalled: JavaVector<boolean> | null = null;
  // @port java:org.adl.testsuite.rte.sco.SCOSession#mLmsGetLastErrorCalled:Ljava/util/Vector;
  private mLmsGetLastErrorCalled: JavaVector<boolean> | null = null;
  // @port java:org.adl.testsuite.rte.sco.SCOSession#mLmsGetErrorStringCalled:Ljava/util/Vector;
  private mLmsGetErrorStringCalled: JavaVector<boolean> | null = null;
  // @port java:org.adl.testsuite.rte.sco.SCOSession#mLmsGetDiagnosticCalled:Ljava/util/Vector;
  private mLmsGetDiagnosticCalled: JavaVector<boolean> | null = null;
  // @port java:org.adl.testsuite.rte.sco.SCOSession#mExecutionStateCalled:Z
  private mExecutionStateCalled: boolean = false;
  // @port java:org.adl.testsuite.rte.sco.SCOSession#mDataTransferCalled:Z
  private mDataTransferCalled: boolean = false;
  // @port java:org.adl.testsuite.rte.sco.SCOSession#mStateManagementCalled:Z
  private mStateManagementCalled: boolean = false;
  // @port java:org.adl.testsuite.rte.sco.SCOSession#mFindAPI:Z
  private mFindAPI: boolean = false;
  // @port java:org.adl.testsuite.rte.sco.SCOSession#mLmsInitializeStatus:Z
  private mLmsInitializeStatus: boolean = false;
  // @port java:org.adl.testsuite.rte.sco.SCOSession#mLmsFinishStatus:Z
  private mLmsFinishStatus: boolean = false;
  // @port java:org.adl.testsuite.rte.sco.SCOSession#mLmsGetValueStatus:Ljava/util/Vector;
  private mLmsGetValueStatus: JavaVector<boolean> | null = null;
  // @port java:org.adl.testsuite.rte.sco.SCOSession#mLmsSetValueStatus:Ljava/util/Vector;
  private mLmsSetValueStatus: JavaVector<boolean> | null = null;
  // @port java:org.adl.testsuite.rte.sco.SCOSession#mLmsCommitStatus:Ljava/util/Vector;
  private mLmsCommitStatus: JavaVector<boolean> | null = null;
  // @port java:org.adl.testsuite.rte.sco.SCOSession#mLmsGetLastErrorStatus:Ljava/util/Vector;
  private mLmsGetLastErrorStatus: JavaVector<boolean> | null = null;
  // @port java:org.adl.testsuite.rte.sco.SCOSession#mLmsGetErrorStringStatus:Ljava/util/Vector;
  private mLmsGetErrorStringStatus: JavaVector<boolean> | null = null;
  // @port java:org.adl.testsuite.rte.sco.SCOSession#mLmsGetDiagnosticStatus:Ljava/util/Vector;
  private mLmsGetDiagnosticStatus: JavaVector<boolean> | null = null;
  // @port java:org.adl.testsuite.rte.sco.SCOSession#mErrors:I
  private mErrors: number = 0;
  // @port java:org.adl.testsuite.rte.sco.SCOSession#mDmElementsSupported:Ljava/util/Vector;
  private mDmElementsSupported: JavaVector<string | null> | null = null;
  // @port java:org.adl.testsuite.rte.sco.SCOSession#mDataTransferCallsSupported:Ljava/util/Vector;
  private mDataTransferCallsSupported: JavaVector<string | null> | null = null;
  // @port java:org.adl.testsuite.rte.sco.SCOSession#mStateManagementCallsSupported:Ljava/util/Vector;
  private mStateManagementCallsSupported: JavaVector<string | null> | null = null;

  // @port java:org.adl.testsuite.rte.sco.SCOSession#<init>()V
  private init$(): void {
    // super(): java.lang.Object
    this.mScoRTE1 = false;
    this.mScoRTE2 = false;
    this.mScoRTE3 = false;
    this.mLmsInitializeCalled = false;
    this.mLmsFinishedCalled = false;
    this.mExecutionStateCalled = false;
    this.mDataTransferCalled = false;
    this.mStateManagementCalled = false;
    this.mFindAPI = false;
    this.mLmsInitializeStatus = true;
    this.mLmsFinishStatus = true;
    this.mErrors = 0;
    this.mDmElementsSupported = new JavaVector<string | null>();
    this.mDataTransferCallsSupported = new JavaVector<string | null>();
    this.mStateManagementCallsSupported = new JavaVector<string | null>();
    this.mLmsGetValueCalled = new JavaVector<boolean>();
    this.mLmsGetValueStatus = new JavaVector<boolean>();
    this.mLmsSetValueCalled = new JavaVector<boolean>();
    this.mLmsSetValueStatus = new JavaVector<boolean>();
    this.mLmsCommitCalled = new JavaVector<boolean>();
    this.mLmsCommitStatus = new JavaVector<boolean>();
    this.mLmsGetLastErrorCalled = new JavaVector<boolean>();
    this.mLmsGetLastErrorStatus = new JavaVector<boolean>();
    this.mLmsGetErrorStringCalled = new JavaVector<boolean>();
    this.mLmsGetErrorStringStatus = new JavaVector<boolean>();
    this.mLmsGetDiagnosticCalled = new JavaVector<boolean>();
    this.mLmsGetDiagnosticStatus = new JavaVector<boolean>();
  }
  static new$(): SCOSession {
    const o = new SCOSession();
    o.init$();
    return o;
  }

  // @port java:org.adl.testsuite.rte.sco.SCOSession#lmsInitializedCalled()V
  lmsInitializedCalled(): void {
    this.mLmsInitializeCalled = true;
  }

  // @port java:org.adl.testsuite.rte.sco.SCOSession#lmsFinishCalled()V
  lmsFinishCalled(): void {
    this.mLmsFinishedCalled = true;
  }

  // @port java:org.adl.testsuite.rte.sco.SCOSession#lmsGetValueCalled()V
  lmsGetValueCalled(): void {
    this.mLmsGetValueCalled!.addElement(true); // new Boolean(true)
  }

  // @port java:org.adl.testsuite.rte.sco.SCOSession#lmsSetValueCalled()V
  lmsSetValueCalled(): void {
    this.mLmsSetValueCalled!.addElement(true); // new Boolean(true)
  }

  // @port java:org.adl.testsuite.rte.sco.SCOSession#lmsCommitCalled()V
  lmsCommitCalled(): void {
    this.mLmsCommitCalled!.addElement(true); // new Boolean(true)
  }

  // @port java:org.adl.testsuite.rte.sco.SCOSession#lmsGetLastErrorCalled()V
  lmsGetLastErrorCalled(): void {
    this.mLmsGetLastErrorCalled!.addElement(true); // new Boolean(true)
  }

  // @port java:org.adl.testsuite.rte.sco.SCOSession#lmsGetErrorStringCalled()V
  lmsGetErrorStringCalled(): void {
    this.mLmsGetErrorStringCalled!.addElement(true); // new Boolean(true)
  }

  // @port java:org.adl.testsuite.rte.sco.SCOSession#lmsGetDiagnosticCalled()V
  lmsGetDiagnosticCalled(): void {
    this.mLmsGetDiagnosticCalled!.addElement(true); // new Boolean(true)
  }

  // @port java:org.adl.testsuite.rte.sco.SCOSession#setInitializeStatus()V
  setInitializeStatus(): void {
    this.mLmsInitializeStatus = false;
  }

  // @port java:org.adl.testsuite.rte.sco.SCOSession#setFinishStatus()V
  setFinishStatus(): void {
    this.mLmsFinishStatus = false;
  }

  // @port java:org.adl.testsuite.rte.sco.SCOSession#setGetValueStatus(Z)V
  setGetValueStatus(bl: boolean): void {
    this.mLmsGetValueStatus!.addElement(bl); // new Boolean(bl)
  }

  // @port java:org.adl.testsuite.rte.sco.SCOSession#setSetValueStatus(Z)V
  setSetValueStatus(bl: boolean): void {
    this.mLmsSetValueStatus!.addElement(bl); // new Boolean(bl)
  }

  // @port java:org.adl.testsuite.rte.sco.SCOSession#setCommitStatus(Z)V
  setCommitStatus(bl: boolean): void {
    this.mLmsCommitStatus!.addElement(bl); // new Boolean(bl)
  }

  // @port java:org.adl.testsuite.rte.sco.SCOSession#setGetLastErrorStatus(Z)V
  setGetLastErrorStatus(bl: boolean): void {
    this.mLmsGetLastErrorStatus!.addElement(bl); // new Boolean(bl)
  }

  // @port java:org.adl.testsuite.rte.sco.SCOSession#setGetErrorStringStatus(Z)V
  setGetErrorStringStatus(bl: boolean): void {
    this.mLmsGetErrorStringStatus!.addElement(bl); // new Boolean(bl)
  }

  // @port java:org.adl.testsuite.rte.sco.SCOSession#setGetDiagnosticStatus(Z)V
  setGetDiagnosticStatus(bl: boolean): void {
    this.mLmsGetDiagnosticStatus!.addElement(bl); // new Boolean(bl)
  }

  // @port java:org.adl.testsuite.rte.sco.SCOSession#calledOtherAPIs()Z
  calledOtherAPIs(): boolean {
    let bl = false;
    if (this.calledDataTransfer() || this.calledStateManagment()) {
      bl = true;
    }
    return bl;
  }

  // @port java:org.adl.testsuite.rte.sco.SCOSession#calledDataTransfer()Z
  calledDataTransfer(): boolean {
    let bl = false;
    if (!this.mLmsGetValueCalled!.isEmpty() || !this.mLmsSetValueCalled!.isEmpty() || !this.mLmsCommitCalled!.isEmpty()) {
      bl = true;
    }
    return bl;
  }

  // @port java:org.adl.testsuite.rte.sco.SCOSession#calledStateManagment()Z
  calledStateManagment(): boolean {
    let bl = false;
    if (!this.mLmsGetLastErrorCalled!.isEmpty() || !this.mLmsGetErrorStringCalled!.isEmpty() || !this.mLmsGetDiagnosticCalled!.isEmpty()) {
      bl = true;
    }
    return bl;
  }

  // @port java:org.adl.testsuite.rte.sco.SCOSession#isLMSFinished()Z
  isLMSFinished(): boolean {
    return this.mLmsFinishedCalled;
  }

  // @port java:org.adl.testsuite.rte.sco.SCOSession#isLMSInitialized()Z
  isLMSInitialized(): boolean {
    return this.mLmsInitializeCalled;
  }

  // @port java:org.adl.testsuite.rte.sco.SCOSession#setFindAPI()V
  setFindAPI(): void {
    this.mFindAPI = true;
  }

  // @port java:org.adl.testsuite.rte.sco.SCOSession#setExecutionState()V
  setExecutionState(): void {
    this.mExecutionStateCalled = true;
  }

  // @port java:org.adl.testsuite.rte.sco.SCOSession#setDataTransfer()V
  setDataTransfer(): void {
    this.mDataTransferCalled = true;
  }

  // @port java:org.adl.testsuite.rte.sco.SCOSession#setStateManagement()V
  setStateManagement(): void {
    this.mStateManagementCalled = true;
  }

  // @port java:org.adl.testsuite.rte.sco.SCOSession#getExecutionState()Z
  getExecutionState(): boolean {
    return this.mExecutionStateCalled;
  }

  // @port java:org.adl.testsuite.rte.sco.SCOSession#getDataTransfer()Z
  getDataTransfer(): boolean {
    return this.mDataTransferCalled;
  }

  // @port java:org.adl.testsuite.rte.sco.SCOSession#getStateManagement()Z
  getStateManagement(): boolean {
    return this.mStateManagementCalled;
  }

  // @port java:org.adl.testsuite.rte.sco.SCOSession#supportsMinAPI()Z
  supportsMinAPI(): boolean {
    let bl = false;
    if (this.mFindAPI && this.mLmsInitializeCalled && this.mLmsInitializeStatus && this.mLmsFinishedCalled && this.mLmsFinishStatus) {
      bl = true;
    }
    return bl;
  }

  // @port java:org.adl.testsuite.rte.sco.SCOSession#supportsFindAPI()Z
  supportsFindAPI(): boolean {
    return this.mFindAPI;
  }

  // @port java:org.adl.testsuite.rte.sco.SCOSession#supportsExecutionState()Z
  supportsExecutionState(): boolean {
    return this.mLmsInitializeStatus && this.mLmsFinishStatus;
  }

  // @port java:org.adl.testsuite.rte.sco.SCOSession#supportsDataTransfer()Z
  supportsDataTransfer(): boolean {
    let bl = true;
    let bl2 = true;
    let bl3 = true;
    if (!this.mLmsCommitCalled!.isEmpty()) {
      for (let n = 0; n < this.mLmsCommitStatus!.size(); n++) {
        if (bl && !this.mLmsCommitStatus!.elementAt(n)) { // (Boolean): site C22
          bl = false;
        }
      }
    }
    if (!this.mLmsGetValueCalled!.isEmpty()) {
      for (let n = 0; n < this.mLmsGetValueStatus!.size(); n++) {
        if (bl2 && !this.mLmsGetValueStatus!.elementAt(n)) { // (Boolean): site C22
          bl2 = false;
        }
      }
    }
    if (!this.mLmsSetValueCalled!.isEmpty()) {
      for (let n = 0; n < this.mLmsSetValueStatus!.size(); n++) {
        if (bl3 && !this.mLmsSetValueStatus!.elementAt(n)) { // (Boolean): site C22
          bl3 = false;
        }
      }
    }
    return bl && bl2 && bl3;
  }

  // @port java:org.adl.testsuite.rte.sco.SCOSession#supportsStateManagement()Z
  supportsStateManagement(): boolean {
    let bl = true;
    let bl2 = true;
    let bl3 = true;
    if (!this.mLmsGetLastErrorCalled!.isEmpty()) {
      for (let n = 0; n < this.mLmsGetLastErrorStatus!.size(); n++) {
        if (!this.mLmsGetLastErrorStatus!.elementAt(n)) { // (Boolean): site C22
          bl = false;
          break;
        }
      }
    }
    if (!this.mLmsGetErrorStringCalled!.isEmpty()) {
      for (let n = 0; n < this.mLmsGetErrorStringStatus!.size(); n++) {
        if (!this.mLmsGetErrorStringStatus!.elementAt(n)) { // (Boolean): site C22
          bl2 = false;
          break;
        }
      }
    }
    if (!this.mLmsGetDiagnosticCalled!.isEmpty()) {
      for (let n = 0; n < this.mLmsGetDiagnosticStatus!.size(); n++) {
        if (!this.mLmsGetDiagnosticStatus!.elementAt(n)) { // (Boolean): site C22
          bl3 = false;
          break;
        }
      }
    }
    return bl && bl2 && bl3;
  }

  // @port java:org.adl.testsuite.rte.sco.SCOSession#setError()V
  setError(): void {
    this.mErrors = (this.mErrors + 1) | 0;
  }

  // @port java:org.adl.testsuite.rte.sco.SCOSession#getErrors()I
  getErrors(): number {
    return this.mErrors;
  }

  // @port java:org.adl.testsuite.rte.sco.SCOSession#isDMElementsUsed()Z
  isDMElementsUsed(): boolean {
    return !this.mDmElementsSupported!.isEmpty();
  }

  // @port java:org.adl.testsuite.rte.sco.SCOSession#isDataModelCompliant()Z
  isDataModelCompliant(): boolean {
    let bl = false;
    let bl2 = false;
    if (!this.mDmElementsSupported!.isEmpty()) {
      if (!this.mLmsGetValueCalled!.isEmpty()) {
        if (this.mLmsGetValueStatus!.size() === 0) {
          bl2 = true;
        }
        for (let n = 0; n < this.mLmsGetValueStatus!.size(); n++) {
          if (!this.mLmsGetValueStatus!.elementAt(n)) { // (Boolean): site C22
            bl2 = false;
            break;
          }
          bl2 = true;
        }
      } else {
        bl2 = true;
      }
      if (!this.mLmsSetValueCalled!.isEmpty()) {
        if (this.mLmsSetValueStatus!.size() === 0) {
          bl = true;
        }
        for (let n = 0; n < this.mLmsSetValueStatus!.size(); n++) {
          if (!this.mLmsSetValueStatus!.elementAt(n)) { // (Boolean): site C22
            bl = false;
            break;
          }
          bl = true;
        }
      } else {
        bl = true;
      }
    }
    return bl2 && bl;
  }

  // @port java:org.adl.testsuite.rte.sco.SCOSession#setDataModel(Ljava/lang/String;)V
  setDataModel(string: string | null): void {
    if (
      javaEqualsIgnoreCase(string, "cmi.core._children") ||
      javaEqualsIgnoreCase(string, "cmi.core.student_id") ||
      javaEqualsIgnoreCase(string, "cmi.core.student_name") ||
      javaEqualsIgnoreCase(string, "cmi.core.lesson_location") ||
      javaEqualsIgnoreCase(string, "cmi.core.credit") ||
      javaEqualsIgnoreCase(string, "cmi.core.lesson_status") ||
      javaEqualsIgnoreCase(string, "cmi.core.entry") ||
      javaEqualsIgnoreCase(string, "cmi.core.score._children") ||
      javaEqualsIgnoreCase(string, "cmi.core.score.raw") ||
      javaEqualsIgnoreCase(string, "cmi.core.total_time") ||
      javaEqualsIgnoreCase(string, "cmi.core.exit") ||
      javaEqualsIgnoreCase(string, "cmi.core.session_time") ||
      javaEqualsIgnoreCase(string, "cmi.suspend_data") ||
      javaEqualsIgnoreCase(string, "cmi.launch_data")
    ) {
      this.mScoRTE2 = true;
    } else {
      this.mScoRTE3 = true;
    }
    if (!this.mDmElementsSupported!.contains(string)) {
      this.mDmElementsSupported!.addElement(string);
    }
  }

  // @port java:org.adl.testsuite.rte.sco.SCOSession#isSCORTE1()Z
  isSCORTE1(): boolean {
    return this.mScoRTE1;
  }

  // @port java:org.adl.testsuite.rte.sco.SCOSession#isSCORTE2()Z
  isSCORTE2(): boolean {
    return this.mScoRTE2;
  }

  // @port java:org.adl.testsuite.rte.sco.SCOSession#isSCORTE3()Z
  isSCORTE3(): boolean {
    return this.mScoRTE3;
  }

  // @port java:org.adl.testsuite.rte.sco.SCOSession#getDataModelItems()Ljava/util/Vector;
  getDataModelItems(): JavaVector<string | null> | null {
    return this.mDmElementsSupported;
  }

  // @port java:org.adl.testsuite.rte.sco.SCOSession#getDataTransferCalls()Ljava/util/Vector;
  getDataTransferCalls(): JavaVector<string | null> | null {
    return this.mDataTransferCallsSupported;
  }

  // @port java:org.adl.testsuite.rte.sco.SCOSession#getStateMgmtCalls()Ljava/util/Vector;
  getStateMgmtCalls(): JavaVector<string | null> | null {
    return this.mStateManagementCallsSupported;
  }

  // @port java:org.adl.testsuite.rte.sco.SCOSession#setDataTransferCall(Ljava/lang/String;)V
  setDataTransferCall(string: string | null): void {
    if (!this.mDataTransferCallsSupported!.contains(string)) {
      this.mDataTransferCallsSupported!.addElement(string);
    }
  }

  // @port java:org.adl.testsuite.rte.sco.SCOSession#setStateMgmtCall(Ljava/lang/String;)V
  setStateMgmtCall(string: string | null): void {
    if (!this.mStateManagementCallsSupported!.contains(string)) {
      this.mStateManagementCallsSupported!.addElement(string);
    }
  }

  // @port java:org.adl.testsuite.rte.sco.SCOSession#clearSession()V
  clearSession(): void {
    this.mLmsFinishedCalled = false;
    this.mLmsInitializeCalled = false;
    this.mErrors = 0;
    this.mExecutionStateCalled = false;
    this.mDataTransferCalled = false;
    this.mStateManagementCalled = false;
    this.mFindAPI = false;
    this.mScoRTE1 = false;
    this.mScoRTE2 = false;
    this.mScoRTE3 = false;
    this.mLmsInitializeStatus = true;
    this.mLmsFinishStatus = true;
    this.mDmElementsSupported!.removeAllElements();
    this.mDataTransferCallsSupported!.removeAllElements();
    this.mStateManagementCallsSupported!.removeAllElements();
    this.mLmsGetValueCalled!.removeAllElements();
    this.mLmsGetValueStatus!.removeAllElements();
    this.mLmsSetValueCalled!.removeAllElements();
    this.mLmsSetValueStatus!.removeAllElements();
    this.mLmsCommitCalled!.removeAllElements();
    this.mLmsCommitStatus!.removeAllElements();
    this.mLmsGetLastErrorCalled!.removeAllElements();
    this.mLmsGetLastErrorStatus!.removeAllElements();
    this.mLmsGetErrorStringCalled!.removeAllElements();
    this.mLmsGetErrorStringStatus!.removeAllElements();
    this.mLmsGetDiagnosticCalled!.removeAllElements();
    this.mLmsGetDiagnosticStatus!.removeAllElements();
  }
}

registerClass(SCOSession);
