// Fixture: a subclass with no static initializer of its own. As a JavaScript static it inherits Zone's
// $clinit, which the registry must not run for it.
import { registerClass, initClass } from "../../../src/java/classes.ts";
import { Zone } from "./index.ts";

export class Cached extends Zone {
  static override readonly $javaName: string = "fixture.cycle.Cached";

  static new$(id: string): Cached {
    initClass(Cached);
    const o = new Cached();
    o.iID = id;
    return o;
  }
}
registerClass(Cached);
