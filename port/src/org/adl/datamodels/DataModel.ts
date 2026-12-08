// @port java:org.adl.datamodels.DataModel
// Translated from port/decompiled/cfr/cmidatamodel/org/adl/datamodels/DataModel.java (Vineflower's text is
// the same).
// LONG_SPM and SHORT_SPM are compile-time constants: javac inlines their uses, so they are declared here
// and have no other trace.
import type { DMElement } from "./DMElement.ts";
import type { DMProcessingInfo } from "./DMProcessingInfo.ts";
import type { DMRequest } from "./DMRequest.ts";
import { registerClass } from "../../../java/classes.ts";

export abstract class DataModel {
  static readonly $javaName: string = "org.adl.datamodels.DataModel";

  // @port java:org.adl.datamodels.DataModel#LONG_SPM:I
  static readonly LONG_SPM: number = 4000;
  // @port java:org.adl.datamodels.DataModel#SHORT_SPM:I
  static readonly SHORT_SPM: number = 250;

  // @port java:org.adl.datamodels.DataModel#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
  }

  // @port java:org.adl.datamodels.DataModel#getDMBindingString()Ljava/lang/String;
  abstract getDMBindingString(): string | null;

  // @port java:org.adl.datamodels.DataModel#getDMElement(Ljava/lang/String;)Lorg/adl/datamodels/DMElement;
  abstract getDMElement(var1: string | null): DMElement | null;

  // @port java:org.adl.datamodels.DataModel#initialize()I
  abstract initialize(): number;

  // @port java:org.adl.datamodels.DataModel#terminate()I
  abstract terminate(): number;

  // @port java:org.adl.datamodels.DataModel#setValue(Lorg/adl/datamodels/DMRequest;)I
  abstract setValue$O(var1: DMRequest | null): number;

  // @port java:org.adl.datamodels.DataModel#setValue(Lorg/adl/datamodels/DMRequest;Z)I
  abstract setValue$OZ(var1: DMRequest | null, var2: boolean): number;

  // @port java:org.adl.datamodels.DataModel#equals(Lorg/adl/datamodels/DMRequest;Z)I
  abstract equals$OZ(var1: DMRequest | null, var2: boolean): number;

  // @port java:org.adl.datamodels.DataModel#equals(Lorg/adl/datamodels/DMRequest;)I
  equals$DMRequest(dMRequest: DMRequest | null): number {
    return this.equals$OZ(dMRequest, true);
  }

  // @port java:org.adl.datamodels.DataModel#validate(Lorg/adl/datamodels/DMRequest;)I
  abstract validate(var1: DMRequest | null): number;

  // @port java:org.adl.datamodels.DataModel#getValue(Lorg/adl/datamodels/DMRequest;Lorg/adl/datamodels/DMProcessingInfo;)I
  abstract getValue(var1: DMRequest | null, var2: DMProcessingInfo | null): number;

  // @port java:org.adl.datamodels.DataModel#showAllElements()V
  abstract showAllElements(): void;
}

registerClass(DataModel);
