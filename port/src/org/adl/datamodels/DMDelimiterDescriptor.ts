// @port java:org.adl.datamodels.DMDelimiterDescriptor
// Translated from port/decompiled/cfr/cmidatamodel/org/adl/datamodels/DMDelimiterDescriptor.java.
// implements java.io.Serializable: a marker interface with no members.
import type { DMTypeValidator } from "./DMTypeValidator.ts";
import { registerClass } from "../../../java/classes.ts";

export class DMDelimiterDescriptor {
  static readonly $javaName: string = "org.adl.datamodels.DMDelimiterDescriptor";

  // @port java:org.adl.datamodels.DMDelimiterDescriptor#mName:Ljava/lang/String;
  mName: string | null = null;
  // @port java:org.adl.datamodels.DMDelimiterDescriptor#mDefault:Ljava/lang/String;
  mDefault: string | null = null;
  // @port java:org.adl.datamodels.DMDelimiterDescriptor#mValueSPM:I
  mValueSPM: number = 0;
  // @port java:org.adl.datamodels.DMDelimiterDescriptor#mValidator:Lorg/adl/datamodels/DMTypeValidator;
  mValidator: DMTypeValidator | null = null;

  // @port java:org.adl.datamodels.DMDelimiterDescriptor#<init>(Ljava/lang/String;Ljava/lang/String;Lorg/adl/datamodels/DMTypeValidator;)V
  private init$SSO(string: string | null, string2: string | null, dMTypeValidator: DMTypeValidator | null): void {
    // super(): java.lang.Object
    this.mName = null;
    this.mDefault = null;
    this.mValueSPM = -1;
    this.mValidator = null;
    this.mName = string;
    this.mDefault = string2;
    this.mValidator = dMTypeValidator;
  }
  static new$SSO(string: string | null, string2: string | null, dMTypeValidator: DMTypeValidator | null): DMDelimiterDescriptor {
    const o = new DMDelimiterDescriptor();
    o.init$SSO(string, string2, dMTypeValidator);
    return o;
  }

  // @port java:org.adl.datamodels.DMDelimiterDescriptor#<init>(Ljava/lang/String;Ljava/lang/String;ILorg/adl/datamodels/DMTypeValidator;)V
  private init$SSIO(string: string | null, string2: string | null, n: number, dMTypeValidator: DMTypeValidator | null): void {
    // super(): java.lang.Object
    this.mName = null;
    this.mDefault = null;
    this.mValueSPM = -1;
    this.mValidator = null;
    this.mName = string;
    this.mDefault = string2;
    this.mValueSPM = n;
    this.mValidator = dMTypeValidator;
  }
  static new$SSIO(string: string | null, string2: string | null, n: number, dMTypeValidator: DMTypeValidator | null): DMDelimiterDescriptor {
    const o = new DMDelimiterDescriptor();
    o.init$SSIO(string, string2, n, dMTypeValidator);
    return o;
  }
}

registerClass(DMDelimiterDescriptor);
