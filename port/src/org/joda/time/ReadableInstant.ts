// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.ReadableInstant
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/ReadableInstant.java (Vineflower's text
// is the same). A Java interface (extends Comparable): no run-time form. It declares the methods reached
// code calls through a ReadableInstant reference, read from the bytecode of every reached member
// (invokeinterface with owner org/joda/time/ReadableInstant): getMillis and getChronology. Within the
// slice its one implementation is base.AbstractInstant's family (AbstractDateTime, BaseDateTime, DateTime).
import type { Chronology } from "./Chronology.ts";

export interface ReadableInstant {
  getMillis(): bigint;
  getChronology(): Chronology | null;
}
