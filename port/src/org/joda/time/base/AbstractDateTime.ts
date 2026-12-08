// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.base.AbstractDateTime
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/base/AbstractDateTime.java (Vineflower's
// text is the same). implements ReadableDateTime (an interface with no run-time form).
//
// Only the members the Joda slice reaches are translated (docs/design/joda-slice.md): the constructor and
// the six field getters DateTimeValidator reads (year, month, day, hour, minute, second).
import { registerClass } from "../../../../java/classes.ts";
import type { ReadableDateTime } from "../ReadableDateTime.ts";
import { AbstractInstant } from "../cycle.ts";

export abstract class AbstractDateTime extends AbstractInstant implements ReadableDateTime {
  static override readonly $javaName: string = "org.joda.time.base.AbstractDateTime";

  // @port java:org.joda.time.base.AbstractDateTime#<init>()V
  protected override init$(): void {
    super.init$();
  }

  // @port java:org.joda.time.base.AbstractDateTime#getYear()I
  getYear(): number {
    return this.getChronology()!.year()!.get(this.getMillis());
  }

  // @port java:org.joda.time.base.AbstractDateTime#getMonthOfYear()I
  getMonthOfYear(): number {
    return this.getChronology()!.monthOfYear()!.get(this.getMillis());
  }

  // @port java:org.joda.time.base.AbstractDateTime#getDayOfMonth()I
  getDayOfMonth(): number {
    return this.getChronology()!.dayOfMonth()!.get(this.getMillis());
  }

  // @port java:org.joda.time.base.AbstractDateTime#getHourOfDay()I
  getHourOfDay(): number {
    return this.getChronology()!.hourOfDay()!.get(this.getMillis());
  }

  // @port java:org.joda.time.base.AbstractDateTime#getMinuteOfHour()I
  getMinuteOfHour(): number {
    return this.getChronology()!.minuteOfHour()!.get(this.getMillis());
  }

  // @port java:org.joda.time.base.AbstractDateTime#getSecondOfMinute()I
  getSecondOfMinute(): number {
    return this.getChronology()!.secondOfMinute()!.get(this.getMillis());
  }
}

registerClass(AbstractDateTime);
