// @port java:org.adl.util.debug.DebugIndicator
// Translated from port/decompiled/cfr/debug/org/adl/util/debug/DebugIndicator.java.
// ON is a public static, not final: classes copy it into their own _Debug in their static initializers
// (ADLTOC). No class in the eight ADL jars assigns it (searched the decompiled sources for
// "DebugIndicator.ON =": none), so within the suite it is false whenever it is read. An embedder can set
// it, so the classes that copy it are initialized on first use, as in Java ($lazyInit, src/java/classes.ts),
// and read the value it holds then.
import { registerClass } from "../../../../java/classes.ts";

export class DebugIndicator {
  static readonly $javaName: string = "org.adl.util.debug.DebugIndicator";

  // @port java:org.adl.util.debug.DebugIndicator#ON:Z
  static ON: boolean = false;

  // @port java:org.adl.util.debug.DebugIndicator#<clinit>()V
  static $clinit(): void {
    DebugIndicator.ON = false;
  }

  // @port java:org.adl.util.debug.DebugIndicator#<init>()V
  private init$(): void {
    // super(): java.lang.Object
  }
  static new$(): DebugIndicator {
    const o = new DebugIndicator();
    o.init$();
    return o;
  }
}

registerClass(DebugIndicator);
