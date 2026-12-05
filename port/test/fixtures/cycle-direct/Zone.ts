// Negative fixture: lazy, as test/fixtures/cycle/Zone.ts, but the two modules import each other directly
// instead of through a barrel. Loaded through Zone.ts, Fixed.ts runs first and its "extends Zone" meets a
// class not yet defined. test/module-cycle.test.ts expects the import to fail.
import { registerClass, initClass } from "../../../src/java/classes.ts";
import { Fixed } from "./Fixed.ts";

export class Zone {
  static readonly $javaName: string = "fixture.cycleDirect.Zone";
  static readonly $lazyInit = true;
  private static $UTC: Zone | null = null;
  iID = "";

  static get UTC(): Zone {
    initClass(Zone);
    return Zone.$UTC!;
  }

  static $clinit(): void {
    Zone.$UTC = Fixed.new$("UTC");
  }
}
registerClass(Zone);
