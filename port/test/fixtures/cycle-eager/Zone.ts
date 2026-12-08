// Negative fixture: as test/fixtures/cycle/Zone.ts, without $lazyInit.
import { registerClass } from "../../../src/java/classes.ts";
import { Fixed } from "./index.ts";

export class Zone {
  static readonly $javaName: string = "fixture.cycleEager.Zone";
  static UTC: Zone | null = null;
  iID = "";

  static $clinit(): void {
    Zone.UTC = Fixed.new$("UTC");
  }
}
registerClass(Zone);
