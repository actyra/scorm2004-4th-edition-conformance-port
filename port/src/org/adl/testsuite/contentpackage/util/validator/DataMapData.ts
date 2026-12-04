// @port java:org.adl.testsuite.contentpackage.util.validator.DataMapData
// Translated from port/decompiled/cfr/ContentPackageTest/org/adl/testsuite/contentpackage/util/validator/DataMapData.java
// (Vineflower's text is the same). One adlcp:map element of a manifest: its target ID and its
// writeSharedData and readSharedData values, as text. The no-argument constructor sets all three to "";
// the three-argument one keeps what it is given, null included.
import { registerClass } from "../../../../../../java/classes.ts";

export class DataMapData {
  static readonly $javaName: string = "org.adl.testsuite.contentpackage.util.validator.DataMapData";

  // @port java:org.adl.testsuite.contentpackage.util.validator.DataMapData#mTargetID:Ljava/lang/String;
  private mTargetID: string | null = null;
  // @port java:org.adl.testsuite.contentpackage.util.validator.DataMapData#mWriteSharedData:Ljava/lang/String;
  private mWriteSharedData: string | null = null;
  // @port java:org.adl.testsuite.contentpackage.util.validator.DataMapData#mReadSharedData:Ljava/lang/String;
  private mReadSharedData: string | null = null;

  // @port java:org.adl.testsuite.contentpackage.util.validator.DataMapData#<init>()V
  private init$(): void {
    // super(): java.lang.Object
    this.mTargetID = "";
    this.mWriteSharedData = "";
    this.mReadSharedData = "";
  }
  static new$(): DataMapData {
    const o = new DataMapData();
    o.init$();
    return o;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.DataMapData#<init>(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)V
  private init$SSS(string: string | null, string2: string | null, string3: string | null): void {
    // super(): java.lang.Object
    this.mTargetID = string;
    this.mWriteSharedData = string2;
    this.mReadSharedData = string3;
  }
  static new$SSS(string: string | null, string2: string | null, string3: string | null): DataMapData {
    const o = new DataMapData();
    o.init$SSS(string, string2, string3);
    return o;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.DataMapData#getTargetID()Ljava/lang/String;
  getTargetID(): string | null {
    return this.mTargetID;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.DataMapData#setTargetID(Ljava/lang/String;)V
  setTargetID(string: string | null): void {
    this.mTargetID = string;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.DataMapData#getWriteSharedData()Ljava/lang/String;
  getWriteSharedData(): string | null {
    return this.mWriteSharedData;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.DataMapData#setWriteSharedData(Ljava/lang/String;)V
  setWriteSharedData(string: string | null): void {
    this.mWriteSharedData = string;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.DataMapData#getReadSharedData()Ljava/lang/String;
  getReadSharedData(): string | null {
    return this.mReadSharedData;
  }

  // @port java:org.adl.testsuite.contentpackage.util.validator.DataMapData#setReadSharedData(Ljava/lang/String;)V
  setReadSharedData(string: string | null): void {
    this.mReadSharedData = string;
  }
}

registerClass(DataMapData);
