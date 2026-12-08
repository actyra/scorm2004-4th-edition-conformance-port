// @port java:org.adl.datamodels.DMProcessingInfo
// Translated from port/decompiled/cfr/cmidatamodel/org/adl/datamodels/DMProcessingInfo.java.
// A record of public fields that a data model's request processing fills in: the element found, the value
// read, and (unused by cmidatamodel's own code) the records and two flags.
import type { DMElement } from "./DMElement.ts";
import type { JavaVector } from "../../../java/runtime.ts";
import { registerClass } from "../../../java/classes.ts";

export class DMProcessingInfo {
  static readonly $javaName: string = "org.adl.datamodels.DMProcessingInfo";

  // @port java:org.adl.datamodels.DMProcessingInfo#mValue:Ljava/lang/String;
  mValue: string | null = null;
  // @port java:org.adl.datamodels.DMProcessingInfo#mElement:Lorg/adl/datamodels/DMElement;
  mElement: DMElement | null = null;
  // @port java:org.adl.datamodels.DMProcessingInfo#mRecords:Ljava/util/Vector;
  mRecords: JavaVector<unknown> | null = null;
  // @port java:org.adl.datamodels.DMProcessingInfo#mInitialized:Z
  mInitialized: boolean = false;
  // @port java:org.adl.datamodels.DMProcessingInfo#mSetBySCO:Z
  mSetBySCO: boolean = false;

  // @port java:org.adl.datamodels.DMProcessingInfo#<init>()V
  private init$(): void {
    // super(): java.lang.Object
    this.mValue = null;
    this.mElement = null;
    this.mRecords = null;
    this.mInitialized = false;
    this.mSetBySCO = false;
  }
  static new$(): DMProcessingInfo {
    const o = new DMProcessingInfo();
    o.init$();
    return o;
  }
}

registerClass(DMProcessingInfo);
