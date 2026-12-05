// Fixture: a subclass with a static initializer of its own, lazy because Zone is ($lazyInit is inherited).
import { registerClass, initClass } from "../../../src/java/classes.ts";
import { Zone } from "./index.ts";

export class Fixed extends Zone {
  static override readonly $javaName: string = "fixture.cycle.Fixed";
  /** How many times Zone had been initialized when Fixed's initializer ran: Zone comes first (JLS 12.4.2). */
  static zoneInitsSeen = -1;

  static override $clinit(): void {
    Fixed.zoneInitsSeen = Zone.clinitRuns;
  }

  /** new Fixed(id): a use that initializes Fixed, and so Zone first. */
  static new$(id: string): Fixed {
    initClass(Fixed);
    const o = new Fixed();
    o.iID = id;
    return o;
  }
}
registerClass(Fixed);
