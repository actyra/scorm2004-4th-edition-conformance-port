// @port java:org.adl.logging.SummaryLogMessageCollection
// Translated from port/decompiled/cfr/testsuiteutil/org/adl/logging/SummaryLogMessageCollection.java (the
// same class is in util.jar; Vineflower's text is the same). The summary log's message queue: one
// instance, made by the static initializer. The constructor is public (javap), the implicit one, so
// other code can still make more; getInstance always returns the first.
import { ADLMessageCollection } from "./ADLMessageCollection.ts";
import { registerClass } from "../../../java/classes.ts";

export class SummaryLogMessageCollection extends ADLMessageCollection {
  static override readonly $javaName: string = "org.adl.logging.SummaryLogMessageCollection";

  // @port java:org.adl.logging.SummaryLogMessageCollection#INSTANCE:Lorg/adl/logging/SummaryLogMessageCollection;
  private static INSTANCE: SummaryLogMessageCollection | null = null;

  // @port java:org.adl.logging.SummaryLogMessageCollection#<clinit>()V
  static $clinit(): void {
    SummaryLogMessageCollection.INSTANCE = SummaryLogMessageCollection.new$();
  }

  // @port java:org.adl.logging.SummaryLogMessageCollection#<init>()V
  protected override init$(): void {
    super.init$();
  }
  static override new$(): SummaryLogMessageCollection {
    const o = new SummaryLogMessageCollection();
    o.init$();
    return o;
  }

  // @port java:org.adl.logging.SummaryLogMessageCollection#getInstance()Lorg/adl/logging/SummaryLogMessageCollection;
  static getInstance(): SummaryLogMessageCollection | null {
    return SummaryLogMessageCollection.INSTANCE;
  }
}

registerClass(SummaryLogMessageCollection);
