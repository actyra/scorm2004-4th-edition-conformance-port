// Negative fixture: imports Zone directly (no barrel); see Zone.ts.
import { registerClass, initClass } from "../../../src/java/classes.ts";
import { Zone } from "./Zone.ts";

export class Fixed extends Zone {
  static override readonly $javaName: string = "fixture.cycleDirect.Fixed";

  static new$(id: string): Fixed {
    initClass(Fixed);
    const o = new Fixed();
    o.iID = id;
    return o;
  }
}
registerClass(Fixed);
