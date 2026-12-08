// @port java:org.adl.datamodels.DMTypeValidator
// Translated from port/decompiled/cfr/cmidatamodel/org/adl/datamodels/DMTypeValidator.java.
// implements java.io.Serializable: a marker interface with no members.
import type { JavaVector } from "../../../java/runtime.ts";
import { registerClass } from "../../../java/classes.ts";

export abstract class DMTypeValidator {
  static readonly $javaName: string = "org.adl.datamodels.DMTypeValidator";

  // @port java:org.adl.datamodels.DMTypeValidator#mType:Ljava/lang/String;
  protected mType: string | null = null;

  // @port java:org.adl.datamodels.DMTypeValidator#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
    this.mType = null;
  }

  // @port java:org.adl.datamodels.DMTypeValidator#compare(Ljava/lang/String;Ljava/lang/String;Ljava/util/Vector;)Z
  compare$SSO(string: string | null, string2: string | null, vector: JavaVector<unknown> | null): boolean {
    let bl = true;
    bl = string === null || string2 === null ? false : string === string2;
    return bl;
  }

  // @port java:org.adl.datamodels.DMTypeValidator#getTypeName()Ljava/lang/String;
  getTypeName(): string | null {
    return this.mType;
  }

  // @port java:org.adl.datamodels.DMTypeValidator#trunc(Ljava/lang/String;)Ljava/lang/String;
  trunc(string: string | null): string | null {
    return string;
  }

  // @port java:org.adl.datamodels.DMTypeValidator#validate(Ljava/lang/String;)I
  abstract validate(var1: string | null): number;
}

registerClass(DMTypeValidator);
