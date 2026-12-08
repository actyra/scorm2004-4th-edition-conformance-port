// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.tz.Provider
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/tz/Provider.java (Vineflower's text is
// the same). A Java interface: no run-time form. Implemented by ZoneInfoProvider and UTCProvider.
// The slice lists no members of an interface (an interface method has no code), so its two methods have no
// member tags; they are what DateTimeZone calls through a Provider reference.
import type { JavaSet } from "../../../../java/collections.ts";
import type { DateTimeZone } from "../cycle.ts";

export interface Provider {
  getZone(id: string | null): DateTimeZone | null;
  getAvailableIDs(): JavaSet<string> | null;
}
