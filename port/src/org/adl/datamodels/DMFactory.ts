// @port java:org.adl.datamodels.DMFactory
// Translated from port/decompiled/cfr/cmidatamodel/org/adl/datamodels/DMFactory.java. Compared with
// Vineflower (2026-12-06): the same statements; Vineflower types the local as Object and casts it to
// DataModel at the return, a cast that cannot fail (both arms assign a DataModel).
// DM_UNKNOWN, DM_SCORM_2004 and DM_SCORM_NAV are compile-time constants, inlined by javac where used.
//
// Kept as the original has it: any type other than 1 or 2 (DM_UNKNOWN included) gives null.
import type { DataModel } from "./DataModel.ts";
import { SCORM_2004_DM } from "./ieee/SCORM_2004_DM.ts";
import { SCORM_2004_NAV_DM } from "./nav/SCORM_2004_NAV_DM.ts";
import { registerClass } from "../../../java/classes.ts";

export class DMFactory {
  static readonly $javaName: string = "org.adl.datamodels.DMFactory";

  // @port java:org.adl.datamodels.DMFactory#DM_UNKNOWN:I
  static readonly DM_UNKNOWN: number = -1;
  // @port java:org.adl.datamodels.DMFactory#DM_SCORM_2004:I
  static readonly DM_SCORM_2004: number = 1;
  // @port java:org.adl.datamodels.DMFactory#DM_SCORM_NAV:I
  static readonly DM_SCORM_NAV: number = 2;

  // @port java:org.adl.datamodels.DMFactory#<init>()V
  private init$(): void {
    // super(): java.lang.Object
  }
  static new$(): DMFactory {
    const o = new DMFactory();
    o.init$();
    return o;
  }

  // @port java:org.adl.datamodels.DMFactory#createDM(I)Lorg/adl/datamodels/DataModel;
  static createDM(n: number): DataModel | null {
    let dataModel: DataModel | null = null;
    switch (n) {
      case 1: {
        dataModel = SCORM_2004_DM.new$();
        break;
      }
      case 2: {
        dataModel = SCORM_2004_NAV_DM.new$();
        break;
      }
    }
    return dataModel;
  }
}

registerClass(DMFactory);
