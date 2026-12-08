// @port java:org.adl.testsuite.util.ComplianceLabel
// Translated from port/decompiled/cfr/testsuiteutil/org/adl/testsuite/util/ComplianceLabel.java (the same
// class is in util.jar, byte-identical decompiled text; Vineflower agrees apart from layout). The
// conformance labels the summary logs print, from the Messages bundle by label number, and the
// certification statement.
//
// Kept as the original has them: the label constants run 0..19, but getComplianceLabel has no case for 13
// (ADLCP1) or 14 (ADLCP0), so those, like any number outside 0..19, give "" (the new String("") the method
// starts from). The bundle keys are numbered one above the constants ("ComplianceLabel.1" for 0) up to 13,
// and then continue from 14 for constant 15, so constant n maps to key n + 1 below 13 and to key n - 1
// from 15 on.
import { Messages } from "../../util/Messages.ts";
import { VersionHandler } from "./VersionHandler.ts";
import { registerClass } from "../../../../java/classes.ts";

export class ComplianceLabel {
  static readonly $javaName: string = "org.adl.testsuite.util.ComplianceLabel";

  // @port java:org.adl.testsuite.util.ComplianceLabel#NONCOMPLIANT:I
  static readonly NONCOMPLIANT: number = 0;
  // @port java:org.adl.testsuite.util.ComplianceLabel#LMSRTE1:I
  static readonly LMSRTE1: number = 1;
  // @port java:org.adl.testsuite.util.ComplianceLabel#LMSRTE0:I
  static readonly LMSRTE0: number = 2;
  // @port java:org.adl.testsuite.util.ComplianceLabel#LMSCAM1:I
  static readonly LMSCAM1: number = 3;
  // @port java:org.adl.testsuite.util.ComplianceLabel#LMSCAM0:I
  static readonly LMSCAM0: number = 4;
  // @port java:org.adl.testsuite.util.ComplianceLabel#LMSSN1:I
  static readonly LMSSN1: number = 5;
  // @port java:org.adl.testsuite.util.ComplianceLabel#LMSSN0:I
  static readonly LMSSN0: number = 6;
  // @port java:org.adl.testsuite.util.ComplianceLabel#SCORTE1:I
  static readonly SCORTE1: number = 7;
  // @port java:org.adl.testsuite.util.ComplianceLabel#SCORTE0:I
  static readonly SCORTE0: number = 8;
  // @port java:org.adl.testsuite.util.ComplianceLabel#MDXML1:I
  static readonly MDXML1: number = 9;
  // @port java:org.adl.testsuite.util.ComplianceLabel#MDXML0:I
  static readonly MDXML0: number = 10;
  // @port java:org.adl.testsuite.util.ComplianceLabel#MANIFEST1:I
  static readonly MANIFEST1: number = 11;
  // @port java:org.adl.testsuite.util.ComplianceLabel#MANIFEST0:I
  static readonly MANIFEST0: number = 12;
  // @port java:org.adl.testsuite.util.ComplianceLabel#ADLCP1:I
  static readonly ADLCP1: number = 13;
  // @port java:org.adl.testsuite.util.ComplianceLabel#ADLCP0:I
  static readonly ADLCP0: number = 14;
  // @port java:org.adl.testsuite.util.ComplianceLabel#CPCAM1:I
  static readonly CPCAM1: number = 15;
  // @port java:org.adl.testsuite.util.ComplianceLabel#CPCAM0:I
  static readonly CPCAM0: number = 16;
  // @port java:org.adl.testsuite.util.ComplianceLabel#CPRTE1:I
  static readonly CPRTE1: number = 17;
  // @port java:org.adl.testsuite.util.ComplianceLabel#CPRTE0:I
  static readonly CPRTE0: number = 18;
  // @port java:org.adl.testsuite.util.ComplianceLabel#SCORM2004:I
  static readonly SCORM2004: number = 19;

  // @port java:org.adl.testsuite.util.ComplianceLabel#<init>()V
  private init$(): void {
    // super(): java.lang.Object
  }
  static new$(): ComplianceLabel {
    const o = new ComplianceLabel();
    o.init$();
    return o;
  }

  // @port java:org.adl.testsuite.util.ComplianceLabel#getComplianceText(ILjava/lang/String;)Ljava/lang/String;
  static getComplianceText(n: number, string: string | null): string {
    const string2 = "The " + String(string) + " is " + ComplianceLabel.getComplianceLabel(n);
    return string2;
  }

  // @port java:org.adl.testsuite.util.ComplianceLabel#getComplianceLabel(I)Ljava/lang/String;
  static getComplianceLabel(n: number): string {
    let string = "";
    switch (n) {
      case 0: {
        string = Messages.getString$S("ComplianceLabel.1");
        break;
      }
      case 1: {
        string = Messages.getString$S("ComplianceLabel.2");
        break;
      }
      case 2: {
        string = Messages.getString$S("ComplianceLabel.3");
        break;
      }
      case 3: {
        string = Messages.getString$S("ComplianceLabel.4");
        break;
      }
      case 4: {
        string = Messages.getString$S("ComplianceLabel.5");
        break;
      }
      case 5: {
        string = Messages.getString$S("ComplianceLabel.6");
        break;
      }
      case 6: {
        string = Messages.getString$S("ComplianceLabel.7");
        break;
      }
      case 7: {
        string = Messages.getString$S("ComplianceLabel.8");
        break;
      }
      case 8: {
        string = Messages.getString$S("ComplianceLabel.9");
        break;
      }
      case 9: {
        string = Messages.getString$S("ComplianceLabel.10");
        break;
      }
      case 10: {
        string = Messages.getString$S("ComplianceLabel.11");
        break;
      }
      case 11: {
        string = Messages.getString$S("ComplianceLabel.12");
        break;
      }
      case 12: {
        string = Messages.getString$S("ComplianceLabel.13");
        break;
      }
      case 15: {
        string = Messages.getString$S("ComplianceLabel.14");
        break;
      }
      case 16: {
        string = Messages.getString$S("ComplianceLabel.15");
        break;
      }
      case 17: {
        string = Messages.getString$S("ComplianceLabel.16");
        break;
      }
      case 18: {
        string = Messages.getString$S("ComplianceLabel.17");
        break;
      }
      case 19: {
        string = Messages.getString$S("ComplianceLabel.18");
        break;
      }
    }
    return string;
  }

  // @port java:org.adl.testsuite.util.ComplianceLabel#getCertificationStatement()Ljava/lang/String;
  static getCertificationStatement(): string | null {
    return VersionHandler.getCertStmt();
  }
}

registerClass(ComplianceLabel);
