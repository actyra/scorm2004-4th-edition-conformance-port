// Negative fixture: as test/fixtures/cycle/Fixed.ts.
import { registerClass } from "../../../src/java/classes.ts";
import { Zone } from "./index.ts";

export class Fixed extends Zone {
  static override readonly $javaName: string = "fixture.cycleEager.Fixed";

  static new$(id: string): Fixed {
    const o = new Fixed();
    o.iID = id;
    return o;
  }
}
registerClass(Fixed);
