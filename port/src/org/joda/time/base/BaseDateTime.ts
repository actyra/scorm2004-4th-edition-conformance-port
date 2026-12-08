// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.base.BaseDateTime
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/base/BaseDateTime.java (Vineflower's text
// is the same). implements ReadableDateTime and java.io.Serializable (no run-time form, no members).
//
// Only the members the Joda slice reaches are translated (docs/design/joda-slice.md): the constructors
// (long, Chronology) and (int x 7) and (int x 7, Chronology), checkChronology, checkInstant and the two
// getters. Not the constructors that take "now" or an Object to convert, setMillis or setChronology.
import { registerClass } from "../../../../java/classes.ts";
import type { Chronology } from "../Chronology.ts";
import type { ReadableDateTime } from "../ReadableDateTime.ts";
import { AbstractDateTime, DateTimeUtils, ISOChronology } from "../cycle.ts";

export abstract class BaseDateTime extends AbstractDateTime implements ReadableDateTime {
  static override readonly $javaName: string = "org.joda.time.base.BaseDateTime";

  // @port java:org.joda.time.base.BaseDateTime#iMillis:J
  private iMillis$$BaseDateTime = 0n;
  // @port java:org.joda.time.base.BaseDateTime#iChronology:Lorg/joda/time/Chronology;
  private iChronology: Chronology | null = null;

  // @port java:org.joda.time.base.BaseDateTime#<init>(JLorg/joda/time/Chronology;)V
  protected init$JChronology(instant: bigint, chronology: Chronology | null): void {
    super.init$();
    this.iChronology = this.checkChronology(chronology);
    this.iMillis$$BaseDateTime = this.checkInstant(instant, this.iChronology);
  }

  // @port java:org.joda.time.base.BaseDateTime#<init>(IIIIIII)V
  protected init$IIIIIII(year: number, monthOfYear: number, dayOfMonth: number, hourOfDay: number, minuteOfHour: number, secondOfMinute: number, millisOfSecond: number): void {
    this.init$IIIIIIIChronology(year, monthOfYear, dayOfMonth, hourOfDay, minuteOfHour, secondOfMinute, millisOfSecond, ISOChronology.getInstance$());
  }

  // @port java:org.joda.time.base.BaseDateTime#<init>(IIIIIIILorg/joda/time/Chronology;)V
  protected init$IIIIIIIChronology(year: number, monthOfYear: number, dayOfMonth: number, hourOfDay: number, minuteOfHour: number, secondOfMinute: number, millisOfSecond: number, chronology: Chronology | null): void {
    super.init$();
    this.iChronology = this.checkChronology(chronology);
    const instant = this.iChronology!.getDateTimeMillis$IIIIIII(year, monthOfYear, dayOfMonth, hourOfDay, minuteOfHour, secondOfMinute, millisOfSecond);
    this.iMillis$$BaseDateTime = this.checkInstant(instant, this.iChronology);
  }

  // @port java:org.joda.time.base.BaseDateTime#checkChronology(Lorg/joda/time/Chronology;)Lorg/joda/time/Chronology;
  protected checkChronology(chronology: Chronology | null): Chronology | null {
    return DateTimeUtils.getChronology(chronology);
  }

  // @port java:org.joda.time.base.BaseDateTime#checkInstant(JLorg/joda/time/Chronology;)J
  protected checkInstant(instant: bigint, _chronology: Chronology | null): bigint {
    return instant;
  }

  // @port java:org.joda.time.base.BaseDateTime#getMillis()J
  getMillis(): bigint {
    return this.iMillis$$BaseDateTime;
  }

  // @port java:org.joda.time.base.BaseDateTime#getChronology()Lorg/joda/time/Chronology;
  getChronology(): Chronology | null {
    return this.iChronology;
  }
}

registerClass(BaseDateTime);
