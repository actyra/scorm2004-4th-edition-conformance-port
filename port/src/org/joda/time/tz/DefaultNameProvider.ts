// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.tz.DefaultNameProvider
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/tz/DefaultNameProvider.java (Vineflower's
// text is the same).
//
// Only the members the Joda slice reaches are translated (docs/design/joda-slice.md): the constructor,
// its cache field and createCache. getShortName, getName and getNameSet are not reached (DateTimeZone
// builds a DefaultNameProvider as its default, but nothing the Test Suite runs asks it for a name).
import { registerClass } from "../../../../java/classes.ts";
import { JavaHashMap } from "../../../../java/collections.ts";
import type { NameProvider } from "./NameProvider.ts";

export class DefaultNameProvider implements NameProvider {
  static readonly $javaName: string = "org.joda.time.tz.DefaultNameProvider";

  // @port java:org.joda.time.tz.DefaultNameProvider#iByLocaleCache:Ljava/util/HashMap;
  private iByLocaleCache: JavaHashMap<unknown, unknown> | null = null;

  // @port java:org.joda.time.tz.DefaultNameProvider#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
    this.iByLocaleCache = this.createCache();
  }
  static new$(): DefaultNameProvider {
    const o = new DefaultNameProvider();
    o.init$();
    return o;
  }

  // @port java:org.joda.time.tz.DefaultNameProvider#createCache()Ljava/util/HashMap;
  private createCache(): JavaHashMap<unknown, unknown> {
    return JavaHashMap.new$I(7);
  }
}

registerClass(DefaultNameProvider);
