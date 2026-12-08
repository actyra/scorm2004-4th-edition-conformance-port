// Fixture: a lazily initialized superclass whose static initializer reads user.timezone and constructs its
// own subclass, as Joda's DateTimeZone does (UTC = new FixedDateTimeZone(...); cDefault from the property).
import { registerClass, initClass } from "../../../src/java/classes.ts";
import { System } from "../../../src/java/system.ts";
import { Fixed } from "./index.ts";

export class Zone {
  static readonly $javaName: string = "fixture.cycle.Zone";
  static readonly $lazyInit = true;
  private static $UTC: Zone | null = null;
  private static cDefault: Zone | null = null;
  /** How often the initializer ran: the test checks it runs once per initialization, not once per class. */
  static clinitRuns = 0;
  iID = "";

  /** A public static read from other classes: reading it is a use that initializes the class (getstatic). */
  static get UTC(): Zone {
    initClass(Zone);
    return Zone.$UTC!;
  }

  static $clinit(): void {
    Zone.clinitRuns++;
    Zone.$UTC = Fixed.new$("UTC");
    const id = System.getProperty("user.timezone");
    Zone.cDefault = id === null ? Zone.$UTC : Fixed.new$(id);
  }

  static getDefault(): Zone {
    initClass(Zone);
    return Zone.cDefault!;
  }

  getID(): string {
    return this.iID;
  }
}
registerClass(Zone);
