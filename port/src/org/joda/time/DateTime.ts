// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.DateTime
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/DateTime.java (Vineflower's text is the
// same). implements ReadableDateTime and java.io.Serializable (no run-time form, no members).
//
// Only the members the Joda slice reaches are translated (docs/design/joda-slice.md): the two constructors
// that DateTimeValidator and DateTimeFormatter.parseDateTime call. Its field getters are inherited
// (AbstractDateTime).
import { registerClass } from "../../../java/classes.ts";
import type { Chronology } from "./Chronology.ts";
import type { ReadableDateTime } from "./ReadableDateTime.ts";
import { BaseDateTime } from "./cycle.ts";

export class DateTime extends BaseDateTime implements ReadableDateTime {
  static override readonly $javaName: string = "org.joda.time.DateTime";

  // @port java:org.joda.time.DateTime#<init>(JLorg/joda/time/Chronology;)V
  protected override init$JChronology(instant: bigint, chronology: Chronology | null): void {
    super.init$JChronology(instant, chronology);
  }
  static new$JChronology(instant: bigint, chronology: Chronology | null): DateTime {
    const o = new DateTime();
    o.init$JChronology(instant, chronology);
    return o;
  }

  // @port java:org.joda.time.DateTime#<init>(IIIIIII)V
  protected override init$IIIIIII(year: number, monthOfYear: number, dayOfMonth: number, hourOfDay: number, minuteOfHour: number, secondOfMinute: number, millisOfSecond: number): void {
    super.init$IIIIIII(year, monthOfYear, dayOfMonth, hourOfDay, minuteOfHour, secondOfMinute, millisOfSecond);
  }
  static new$IIIIIII(year: number, monthOfYear: number, dayOfMonth: number, hourOfDay: number, minuteOfHour: number, secondOfMinute: number, millisOfSecond: number): DateTime {
    const o = new DateTime();
    o.init$IIIIIII(year, monthOfYear, dayOfMonth, hourOfDay, minuteOfHour, secondOfMinute, millisOfSecond);
    return o;
  }
}

registerClass(DateTime);
