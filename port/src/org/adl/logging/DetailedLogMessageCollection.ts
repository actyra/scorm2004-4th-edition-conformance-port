// @port java:org.adl.logging.DetailedLogMessageCollection
// Translated from port/decompiled/cfr/util/org/adl/logging/DetailedLogMessageCollection.java (identical in
// the testsuiteutil jar).
import { ADLMessageCollection } from "./ADLMessageCollection.ts";
import { registerClass } from "../../../java/classes.ts";

export class DetailedLogMessageCollection extends ADLMessageCollection {
  static override readonly $javaName: string = "org.adl.logging.DetailedLogMessageCollection";

  // @port java:org.adl.logging.DetailedLogMessageCollection#INSTANCE:Lorg/adl/logging/DetailedLogMessageCollection;
  private static INSTANCE: DetailedLogMessageCollection;

  // @port java:org.adl.logging.DetailedLogMessageCollection#<clinit>()V
  static $clinit(): void {
    DetailedLogMessageCollection.INSTANCE = DetailedLogMessageCollection.new$();
  }

  // @port java:org.adl.logging.DetailedLogMessageCollection#<init>()V
  protected override init$(): void {
    super.init$();
  }
  static override new$(): DetailedLogMessageCollection {
    const o = new DetailedLogMessageCollection();
    o.init$();
    return o;
  }

  // @port java:org.adl.logging.DetailedLogMessageCollection#getInstance()Lorg/adl/logging/DetailedLogMessageCollection;
  static getInstance(): DetailedLogMessageCollection {
    return DetailedLogMessageCollection.INSTANCE;
  }
}

registerClass(DetailedLogMessageCollection);
