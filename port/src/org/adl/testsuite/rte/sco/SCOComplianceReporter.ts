// @port java:org.adl.testsuite.rte.sco.SCOComplianceReporter
// Translated from port/decompiled/cfr/SCOTest/org/adl/testsuite/rte/sco/SCOComplianceReporter.java. Compared
// with Vineflower (2026-12-06), method by method: the same statements and calls in the same order. CFR
// writes `boolean bl5 = bl2 = isDMElementsUsed()`, Vineflower two assignments; the translation follows
// Vineflower. The constructor's field initializer (the logger) runs before the body (javap -c -p).
// Writes the SCO run-time test's compliance results, from a SCOSession, to the summary and detailed logs.
//
// Kept as the original has them:
// - reportCompliance(boolean) with true writes mDetailedLogFileURL as a type-17 summary message; it is null
//   unless reportCompliance(String) set it, and LogMessage keeps the null.
// - When the minimum API and the other API calls pass (bl4 && bl3), a data model in use is always compliant:
//   the GetValue and SetValue statuses isDataModelCompliant reads are ones supportsDataTransfer has already
//   passed. So the compliance statement is written when bl is true, nothing when it is false, and the
//   "else if (bl2 && !bl5)" arm, which would report a failed data model, never runs (marked dead below).
// - A null call name stored by SCOSession.setDataTransferCall(null) or setStateMgmtCall(null) is written as
//   "null" after the padding in the summary log and as a null text in the detailed log. (A data model
//   element is never null: setDataModel(null) throws before storing it.)
// - reportCompliance logs its own entering record, then supportsMinAPI's entering and finest records;
//   supportsAPI, getStateManagementState, isAnyErrors and didAnyScoFail log nothing.
// The casts `(String) vector.elementAt(n)` cannot fail: the three Vectors SCOSession hands out are filled
// only by its own setDataModel, setDataTransferCall and setStateMgmtCall, with Strings or null, and no
// other class of the suite writes to them (translation-conventions.md section 4 "Casts", site C22).
import type { SCOSession } from "./SCOSession.ts";
import { DetailedLogMessageCollection } from "../../../logging/DetailedLogMessageCollection.ts";
import { SummaryLogMessageCollection } from "../../../logging/SummaryLogMessageCollection.ts";
import { AuditorIndicator } from "../../util/AuditorIndicator.ts";
import { ComplianceLabel } from "../../util/ComplianceLabel.ts";
import { VersionHandler } from "../../util/VersionHandler.ts";
import { LogMessage } from "../../../util/LogMessage.ts";
import { Messages } from "../../../util/Messages.ts";
import { Logger, sourceOf } from "../../../../../java/logging.ts";
import { deref } from "../../../../../java/runtime.ts";
import { registerClass } from "../../../../../java/classes.ts";

const at = sourceOf("org.adl.testsuite.rte.sco.SCOComplianceReporter");

export class SCOComplianceReporter {
  static readonly $javaName: string = "org.adl.testsuite.rte.sco.SCOComplianceReporter";

  // @port java:org.adl.testsuite.rte.sco.SCOComplianceReporter#mLogger:Ljava/util/logging/Logger;
  private mLogger: Logger | null = null;
  // @port java:org.adl.testsuite.rte.sco.SCOComplianceReporter#mDetailedLogFileURL:Ljava/lang/String;
  private mDetailedLogFileURL: string | null = null;
  // @port java:org.adl.testsuite.rte.sco.SCOComplianceReporter#mSCOSession:Lorg/adl/testsuite/rte/sco/SCOSession;
  private mSCOSession: SCOSession | null = null;

  // @port java:org.adl.testsuite.rte.sco.SCOComplianceReporter#<init>(Lorg/adl/testsuite/rte/sco/SCOSession;)V
  private init$O(sCOSession: SCOSession | null): void {
    // super(): java.lang.Object
    this.mLogger = Logger.getLogger("org.adl.util.debug.testsuite");
    this.mSCOSession = sCOSession;
  }
  static new$O(sCOSession: SCOSession | null): SCOComplianceReporter {
    const o = new SCOComplianceReporter();
    o.init$O(sCOSession);
    return o;
  }

  // @port java:org.adl.testsuite.rte.sco.SCOComplianceReporter#supportsMinAPI()Z
  supportsMinAPI(): boolean {
    this.mLogger!.entering("SCOComplianceReporter", "supportsMinAPI()");
    let bl = false;
    bl = deref(this.mSCOSession).supportsMinAPI();
    this.mLogger!.finest("Minimum API Support: " + String(bl), at("supportsMinAPI"));
    return bl;
  }

  // @port java:org.adl.testsuite.rte.sco.SCOComplianceReporter#supportsAPI()Z
  supportsAPI(): boolean {
    let bl = true;
    let bl2 = true;
    if (deref(this.mSCOSession).calledDataTransfer() && !this.mSCOSession!.supportsDataTransfer()) {
      bl = false;
    }
    if (this.mSCOSession!.calledStateManagment() && !this.mSCOSession!.supportsStateManagement()) {
      bl2 = false;
    }
    return bl && bl2;
  }

  // @port java:org.adl.testsuite.rte.sco.SCOComplianceReporter#supportsFindAPI()Z
  supportsFindAPI(): boolean {
    let bl = false;
    bl = deref(this.mSCOSession).supportsFindAPI();
    this.mLogger!.finest("Find API Support: " + String(bl), at("supportsFindAPI"));
    return bl;
  }

  // @port java:org.adl.testsuite.rte.sco.SCOComplianceReporter#supportsExecutionState()Z
  supportsExecutionState(): boolean {
    let bl = false;
    bl = deref(this.mSCOSession).supportsExecutionState();
    this.mLogger!.finest("Session Methods Support: " + String(bl), at("supportsExecutionState"));
    return bl;
  }

  // @port java:org.adl.testsuite.rte.sco.SCOComplianceReporter#supportsStateManagement()Z
  supportsStateManagement(): boolean {
    let bl = false;
    bl = deref(this.mSCOSession).supportsStateManagement();
    this.mLogger!.finest("Support Methods: " + String(bl), at("supportsStateManagement"));
    return bl;
  }

  // @port java:org.adl.testsuite.rte.sco.SCOComplianceReporter#getStateManagementState()Z
  getStateManagementState(): boolean {
    let bl = false;
    bl = deref(this.mSCOSession).getStateManagement();
    return bl;
  }

  // @port java:org.adl.testsuite.rte.sco.SCOComplianceReporter#isAnyErrors()Z
  isAnyErrors(): boolean {
    let bl = false;
    if (deref(this.mSCOSession).getErrors() > 0) {
      bl = true;
    }
    return bl;
  }

  // @port java:org.adl.testsuite.rte.sco.SCOComplianceReporter#reportCompliance(Ljava/lang/String;)V
  reportCompliance$S(string: string | null): void {
    this.mDetailedLogFileURL = string;
    this.reportCompliance$Z(true);
  }

  // @port java:org.adl.testsuite.rte.sco.SCOComplianceReporter#didAnyScoFail()Z
  didAnyScoFail(): boolean {
    return deref(this.mSCOSession).getErrors() > 0;
  }

  // @port java:org.adl.testsuite.rte.sco.SCOComplianceReporter#reportCompliance(Z)V
  reportCompliance$Z(bl: boolean): void {
    this.mLogger!.entering("SCOComplianceReporter", "reportCompliance()");
    const string = "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;";
    const string2 = "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;";
    const string3 = "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;";
    let bl3 = true;
    const bl4 = this.supportsMinAPI();
    if (this.mSCOSession!.calledOtherAPIs()) {
      bl3 = this.supportsAPI();
    }
    const bl2 = this.mSCOSession!.isDMElementsUsed();
    let bl5 = bl2;
    if (bl2) {
      bl5 = this.mSCOSession!.isDataModelCompliant();
    }
    if (bl4 && bl3) {
      deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(9, Messages.getString$S("SCOComplianceReporter.36")));
      deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(21, Messages.getString$S("SCOComplianceReporter.14")));
      deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(9, Messages.getString$S("SCOComplianceReporter.36")));
      deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(0, Messages.getString$S("SCOComplianceReporter.17")));
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(0, Messages.getString$S("SCOComplianceReporter.17")));
      deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(0, Messages.getString$S("SCOComplianceReporter.18")));
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(0, Messages.getString$S("SCOComplianceReporter.18")));
      deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(2, string + Messages.getString$S("SCOComplianceReporter.19")));
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(2, Messages.getString$S("SCOComplianceReporter.19")));
      deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(0, string + Messages.getString$S("SCOComplianceReporter.20")));
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(0, Messages.getString$S("SCOComplianceReporter.20")));
      deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(2, string2 + Messages.getString$S("SCOComplianceReporter.21")));
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(2, Messages.getString$S("SCOComplianceReporter.21")));
      deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(2, string2 + Messages.getString$S("SCOComplianceReporter.22")));
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(2, Messages.getString$S("SCOComplianceReporter.22")));
      if (bl3) {
        if (this.mSCOSession!.supportsDataTransfer()) {
          deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(0, string + Messages.getString$S("SCOComplianceReporter.23")));
          DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(0, Messages.getString$S("SCOComplianceReporter.23")));
          const vector = this.mSCOSession!.getDataTransferCalls()!;
          const n = vector.size();
          if (n > 0) {
            for (let n2 = 0; n2 < vector.size(); n2++) {
              deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(2, string2 + String(vector.elementAt(n2)))); // (String): site C22
              DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(2, vector.elementAt(n2))); // (String): site C22
            }
          } else {
            deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(0, string3 + Messages.getString$S("SCOComplianceReporter.24")));
            DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(0, Messages.getString$S("SCOComplianceReporter.24")));
          }
        }
        if (this.mSCOSession!.supportsStateManagement()) {
          deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(0, string + Messages.getString$S("SCOComplianceReporter.25")));
          DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(0, Messages.getString$S("SCOComplianceReporter.25")));
          const vector = this.mSCOSession!.getStateMgmtCalls()!;
          const n = vector.size();
          if (n > 0) {
            for (let n2 = 0; n2 < vector.size(); n2++) {
              deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(2, string2 + String(vector.elementAt(n2)))); // (String): site C22
              DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(2, vector.elementAt(n2))); // (String): site C22
            }
          } else {
            deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(0, string3 + Messages.getString$S("SCOComplianceReporter.24")));
            DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(0, Messages.getString$S("SCOComplianceReporter.24")));
          }
        }
      }
      if (bl2 && bl5) {
        deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(0, Messages.getString$S("SCOComplianceReporter.27")));
        DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(0, Messages.getString$S("SCOComplianceReporter.27")));
        deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(2, string + Messages.getString$S("SCOComplianceReporter.28")));
        DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(2, Messages.getString$S("SCOComplianceReporter.28")));
        const vector = this.mSCOSession!.getDataModelItems()!;
        for (let n = 0; n < vector.size(); n++) {
          deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(2, string2 + String(vector.elementAt(n)))); // (String): site C22
          DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(2, vector.elementAt(n))); // (String): site C22
        }
      }
    }
    if (bl) {
      deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(17, this.mDetailedLogFileURL));
      deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(9, Messages.getString$S("SCOComplianceReporter.36")));
    }
    if (bl4 && bl3) {
      if ((!bl2 || (bl2 && bl5)) && bl) {
        deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(15, Messages.getString$S("ScormCompliance.1")));
        DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(9, Messages.getString$S("ScormCompliance.1")));
        deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(5, ComplianceLabel.getComplianceText(19, "SCO")));
        DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(5, ComplianceLabel.getComplianceText(19, "SCO")));
        deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(5, ComplianceLabel.getComplianceText(7, "SCO")));
        DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(5, ComplianceLabel.getComplianceText(7, "SCO")));
        if (AuditorIndicator.OFF) {
          deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(21, VersionHandler.getCertStmtUtil()));
          DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(9, VersionHandler.getCertStmtUtil()));
        }
      // Dead in the original: bl2 && !bl5 needs a false GetValue or SetValue status while that call's Vector is non-empty (isDataModelCompliant), which also makes SCOSession.supportsDataTransfer false and calledDataTransfer true, so supportsAPI gave bl3 false and this branch of bl4 && bl3 is not reached.
      /* node:coverage ignore next */
      } else if (bl2 && !bl5) { if (bl) { deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(4, ComplianceLabel.getComplianceText(8, "SCO"))); DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(4, ComplianceLabel.getComplianceText(8, "SCO"))); } else { deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(3, Messages.getString$S("SCOComplianceReporter.38"))); DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(3, Messages.getString$S("SCOComplianceReporter.38"))); } }
    } else if (bl) {
      deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(4, ComplianceLabel.getComplianceText(8, "SCO")));
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(4, ComplianceLabel.getComplianceText(8, "SCO")));
    } else {
      deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(3, Messages.getString$S("SCOComplianceReporter.38")));
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(3, Messages.getString$S("SCOComplianceReporter.38")));
    }
    deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(9, ""));
  }
}

registerClass(SCOComplianceReporter);
