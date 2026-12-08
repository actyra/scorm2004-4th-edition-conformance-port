// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.tz.UTCProvider
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/tz/UTCProvider.java (Vineflower's text is
// the same).
//
// DateTimeZone falls back to this provider only when ZoneInfoProvider fails to load, which the jar's data
// never does (test/tzdata.test.ts), so the Test Suite never constructs one; the class is driven directly by
// the joda-zones scenario "utc-provider" (docs/design/joda-slice.md section 15).
import { registerClass } from "../../../../java/classes.ts";
import { javaEqualsIgnoreCase } from "../../../../java/casing.ts";
import { JavaCollections, type JavaSet } from "../../../../java/collections.ts";
import { DateTimeZone } from "../cycle.ts";
import type { Provider } from "./Provider.ts";

export class UTCProvider implements Provider {
  static readonly $javaName: string = "org.joda.time.tz.UTCProvider";

  // @port java:org.joda.time.tz.UTCProvider#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
  }
  static new$(): UTCProvider {
    const o = new UTCProvider();
    o.init$();
    return o;
  }

  // @port java:org.joda.time.tz.UTCProvider#getZone(Ljava/lang/String;)Lorg/joda/time/DateTimeZone;
  getZone(id: string | null): DateTimeZone | null {
    if (javaEqualsIgnoreCase("UTC", id)) {
      return DateTimeZone.UTC;
    }
    return null;
  }

  // @port java:org.joda.time.tz.UTCProvider#getAvailableIDs()Ljava/util/Set;
  getAvailableIDs(): JavaSet<string> {
    return JavaCollections.singleton("UTC");
  }
}

registerClass(UTCProvider);
