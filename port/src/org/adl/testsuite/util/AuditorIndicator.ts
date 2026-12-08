// @port java:org.adl.testsuite.util.AuditorIndicator
// Translated from port/decompiled/cfr/testsuiteutil/org/adl/testsuite/util/AuditorIndicator.java (the same
// class is in util.jar; Vineflower's text is the same). ON and OFF are public statics, not final, so they
// are set by the static initializer and could be assigned by other code: ON starts false and OFF true.
import { registerClass } from "../../../../java/classes.ts";

export class AuditorIndicator {
  static readonly $javaName: string = "org.adl.testsuite.util.AuditorIndicator";

  // @port java:org.adl.testsuite.util.AuditorIndicator#ON:Z
  static ON: boolean = false;
  // @port java:org.adl.testsuite.util.AuditorIndicator#OFF:Z
  static OFF: boolean = true;

  // @port java:org.adl.testsuite.util.AuditorIndicator#<clinit>()V
  static $clinit(): void {
    AuditorIndicator.ON = false;
    AuditorIndicator.OFF = true;
  }

  // @port java:org.adl.testsuite.util.AuditorIndicator#<init>()V
  private init$(): void {
    // super(): java.lang.Object
  }
  static new$(): AuditorIndicator {
    const o = new AuditorIndicator();
    o.init$();
    return o;
  }
}

registerClass(AuditorIndicator);
