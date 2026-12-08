// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.chrono.BaseChronology
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/chrono/BaseChronology.java (Vineflower's
// text is the same for every member translated here). implements java.io.Serializable: a marker interface
// with no members.
//
// Only the members the Joda slice reaches are translated (docs/design/joda-slice.md): the constructor,
// getDateTimeMillis(int x 7) and the 35 field getters. Not getDateTimeMillis(int x 4) or (long, int x 4),
// validate, the partial and period get/set/add methods, or add(long, long, int). The abstract getZone,
// withUTC and withZone stay Chronology's declarations; Java's abstract toString() is not declared, since
// no reached code calls it through a BaseChronology.
//
// Abstract in Java, so the constructor has no new$ factory: its subclasses (DateTimeZone$1,
// AssembledChronology) call init$() from their own. No static initializer: eager.
//
// Each getter returns the unsupported field of its type (UnsupportedDurationField.getInstance,
// UnsupportedDateTimeField.getInstance), the date-time fields over the duration field from the virtual
// getter (this.millis() and so on), which AssembledChronology overrides.
import { registerClass } from "../../../../java/classes.ts";
import { Chronology } from "../Chronology.ts";
import type { DateTimeField } from "../DateTimeField.ts";
import type { DurationField } from "../DurationField.ts";
import { DurationFieldType } from "../DurationFieldType.ts";
import { UnsupportedDateTimeField } from "../field/UnsupportedDateTimeField.ts";
import { UnsupportedDurationField } from "../field/UnsupportedDurationField.ts";
import { DateTimeFieldType } from "../cycle.ts";

export abstract class BaseChronology extends Chronology {
  static override readonly $javaName: string = "org.joda.time.chrono.BaseChronology";

  // @port java:org.joda.time.chrono.BaseChronology#<init>()V
  protected override init$(): void {
    super.init$();
  }

  // @port java:org.joda.time.chrono.BaseChronology#getDateTimeMillis(IIIIIII)J
  override getDateTimeMillis$IIIIIII(year: number, monthOfYear: number, dayOfMonth: number, hourOfDay: number, minuteOfHour: number, secondOfMinute: number, millisOfSecond: number): bigint {
    let instant = this.year()!.set$JI(0n, year);
    instant = this.monthOfYear()!.set$JI(instant, monthOfYear);
    instant = this.dayOfMonth()!.set$JI(instant, dayOfMonth);
    instant = this.hourOfDay()!.set$JI(instant, hourOfDay);
    instant = this.minuteOfHour()!.set$JI(instant, minuteOfHour);
    instant = this.secondOfMinute()!.set$JI(instant, secondOfMinute);
    return this.millisOfSecond()!.set$JI(instant, millisOfSecond);
  }

  // @port java:org.joda.time.chrono.BaseChronology#millis()Lorg/joda/time/DurationField;
  override millis(): DurationField | null {
    return UnsupportedDurationField.getInstance(DurationFieldType.millis());
  }

  // @port java:org.joda.time.chrono.BaseChronology#millisOfSecond()Lorg/joda/time/DateTimeField;
  override millisOfSecond(): DateTimeField | null {
    return UnsupportedDateTimeField.getInstance$OO(DateTimeFieldType.millisOfSecond(), this.millis());
  }

  // @port java:org.joda.time.chrono.BaseChronology#millisOfDay()Lorg/joda/time/DateTimeField;
  override millisOfDay(): DateTimeField | null {
    return UnsupportedDateTimeField.getInstance$OO(DateTimeFieldType.millisOfDay(), this.millis());
  }

  // @port java:org.joda.time.chrono.BaseChronology#seconds()Lorg/joda/time/DurationField;
  override seconds(): DurationField | null {
    return UnsupportedDurationField.getInstance(DurationFieldType.seconds());
  }

  // @port java:org.joda.time.chrono.BaseChronology#secondOfMinute()Lorg/joda/time/DateTimeField;
  override secondOfMinute(): DateTimeField | null {
    return UnsupportedDateTimeField.getInstance$OO(DateTimeFieldType.secondOfMinute(), this.seconds());
  }

  // @port java:org.joda.time.chrono.BaseChronology#secondOfDay()Lorg/joda/time/DateTimeField;
  override secondOfDay(): DateTimeField | null {
    return UnsupportedDateTimeField.getInstance$OO(DateTimeFieldType.secondOfDay(), this.seconds());
  }

  // @port java:org.joda.time.chrono.BaseChronology#minutes()Lorg/joda/time/DurationField;
  override minutes(): DurationField | null {
    return UnsupportedDurationField.getInstance(DurationFieldType.minutes());
  }

  // @port java:org.joda.time.chrono.BaseChronology#minuteOfHour()Lorg/joda/time/DateTimeField;
  override minuteOfHour(): DateTimeField | null {
    return UnsupportedDateTimeField.getInstance$OO(DateTimeFieldType.minuteOfHour(), this.minutes());
  }

  // @port java:org.joda.time.chrono.BaseChronology#minuteOfDay()Lorg/joda/time/DateTimeField;
  override minuteOfDay(): DateTimeField | null {
    return UnsupportedDateTimeField.getInstance$OO(DateTimeFieldType.minuteOfDay(), this.minutes());
  }

  // @port java:org.joda.time.chrono.BaseChronology#hours()Lorg/joda/time/DurationField;
  override hours(): DurationField | null {
    return UnsupportedDurationField.getInstance(DurationFieldType.hours());
  }

  // @port java:org.joda.time.chrono.BaseChronology#hourOfDay()Lorg/joda/time/DateTimeField;
  override hourOfDay(): DateTimeField | null {
    return UnsupportedDateTimeField.getInstance$OO(DateTimeFieldType.hourOfDay(), this.hours());
  }

  // @port java:org.joda.time.chrono.BaseChronology#clockhourOfDay()Lorg/joda/time/DateTimeField;
  override clockhourOfDay(): DateTimeField | null {
    return UnsupportedDateTimeField.getInstance$OO(DateTimeFieldType.clockhourOfDay(), this.hours());
  }

  // @port java:org.joda.time.chrono.BaseChronology#halfdays()Lorg/joda/time/DurationField;
  override halfdays(): DurationField | null {
    return UnsupportedDurationField.getInstance(DurationFieldType.halfdays());
  }

  // @port java:org.joda.time.chrono.BaseChronology#hourOfHalfday()Lorg/joda/time/DateTimeField;
  override hourOfHalfday(): DateTimeField | null {
    return UnsupportedDateTimeField.getInstance$OO(DateTimeFieldType.hourOfHalfday(), this.hours());
  }

  // @port java:org.joda.time.chrono.BaseChronology#clockhourOfHalfday()Lorg/joda/time/DateTimeField;
  override clockhourOfHalfday(): DateTimeField | null {
    return UnsupportedDateTimeField.getInstance$OO(DateTimeFieldType.clockhourOfHalfday(), this.hours());
  }

  // @port java:org.joda.time.chrono.BaseChronology#halfdayOfDay()Lorg/joda/time/DateTimeField;
  override halfdayOfDay(): DateTimeField | null {
    return UnsupportedDateTimeField.getInstance$OO(DateTimeFieldType.halfdayOfDay(), this.halfdays());
  }

  // @port java:org.joda.time.chrono.BaseChronology#days()Lorg/joda/time/DurationField;
  override days(): DurationField | null {
    return UnsupportedDurationField.getInstance(DurationFieldType.days());
  }

  // @port java:org.joda.time.chrono.BaseChronology#dayOfWeek()Lorg/joda/time/DateTimeField;
  override dayOfWeek(): DateTimeField | null {
    return UnsupportedDateTimeField.getInstance$OO(DateTimeFieldType.dayOfWeek(), this.days());
  }

  // @port java:org.joda.time.chrono.BaseChronology#dayOfMonth()Lorg/joda/time/DateTimeField;
  override dayOfMonth(): DateTimeField | null {
    return UnsupportedDateTimeField.getInstance$OO(DateTimeFieldType.dayOfMonth(), this.days());
  }

  // @port java:org.joda.time.chrono.BaseChronology#dayOfYear()Lorg/joda/time/DateTimeField;
  override dayOfYear(): DateTimeField | null {
    return UnsupportedDateTimeField.getInstance$OO(DateTimeFieldType.dayOfYear(), this.days());
  }

  // @port java:org.joda.time.chrono.BaseChronology#weeks()Lorg/joda/time/DurationField;
  override weeks(): DurationField | null {
    return UnsupportedDurationField.getInstance(DurationFieldType.weeks());
  }

  // @port java:org.joda.time.chrono.BaseChronology#weekOfWeekyear()Lorg/joda/time/DateTimeField;
  override weekOfWeekyear(): DateTimeField | null {
    return UnsupportedDateTimeField.getInstance$OO(DateTimeFieldType.weekOfWeekyear(), this.weeks());
  }

  // @port java:org.joda.time.chrono.BaseChronology#weekyears()Lorg/joda/time/DurationField;
  override weekyears(): DurationField | null {
    return UnsupportedDurationField.getInstance(DurationFieldType.weekyears());
  }

  // @port java:org.joda.time.chrono.BaseChronology#weekyear()Lorg/joda/time/DateTimeField;
  override weekyear(): DateTimeField | null {
    return UnsupportedDateTimeField.getInstance$OO(DateTimeFieldType.weekyear(), this.weekyears());
  }

  // @port java:org.joda.time.chrono.BaseChronology#weekyearOfCentury()Lorg/joda/time/DateTimeField;
  override weekyearOfCentury(): DateTimeField | null {
    return UnsupportedDateTimeField.getInstance$OO(DateTimeFieldType.weekyearOfCentury(), this.weekyears());
  }

  // @port java:org.joda.time.chrono.BaseChronology#months()Lorg/joda/time/DurationField;
  override months(): DurationField | null {
    return UnsupportedDurationField.getInstance(DurationFieldType.months());
  }

  // @port java:org.joda.time.chrono.BaseChronology#monthOfYear()Lorg/joda/time/DateTimeField;
  override monthOfYear(): DateTimeField | null {
    return UnsupportedDateTimeField.getInstance$OO(DateTimeFieldType.monthOfYear(), this.months());
  }

  // @port java:org.joda.time.chrono.BaseChronology#years()Lorg/joda/time/DurationField;
  override years(): DurationField | null {
    return UnsupportedDurationField.getInstance(DurationFieldType.years());
  }

  // @port java:org.joda.time.chrono.BaseChronology#year()Lorg/joda/time/DateTimeField;
  override year(): DateTimeField | null {
    return UnsupportedDateTimeField.getInstance$OO(DateTimeFieldType.year(), this.years());
  }

  // @port java:org.joda.time.chrono.BaseChronology#yearOfEra()Lorg/joda/time/DateTimeField;
  override yearOfEra(): DateTimeField | null {
    return UnsupportedDateTimeField.getInstance$OO(DateTimeFieldType.yearOfEra(), this.years());
  }

  // @port java:org.joda.time.chrono.BaseChronology#yearOfCentury()Lorg/joda/time/DateTimeField;
  override yearOfCentury(): DateTimeField | null {
    return UnsupportedDateTimeField.getInstance$OO(DateTimeFieldType.yearOfCentury(), this.years());
  }

  // @port java:org.joda.time.chrono.BaseChronology#centuries()Lorg/joda/time/DurationField;
  override centuries(): DurationField | null {
    return UnsupportedDurationField.getInstance(DurationFieldType.centuries());
  }

  // @port java:org.joda.time.chrono.BaseChronology#centuryOfEra()Lorg/joda/time/DateTimeField;
  override centuryOfEra(): DateTimeField | null {
    return UnsupportedDateTimeField.getInstance$OO(DateTimeFieldType.centuryOfEra(), this.centuries());
  }

  // @port java:org.joda.time.chrono.BaseChronology#eras()Lorg/joda/time/DurationField;
  override eras(): DurationField | null {
    return UnsupportedDurationField.getInstance(DurationFieldType.eras());
  }

  // @port java:org.joda.time.chrono.BaseChronology#era()Lorg/joda/time/DateTimeField;
  override era(): DateTimeField | null {
    return UnsupportedDateTimeField.getInstance$OO(DateTimeFieldType.era(), this.eras());
  }
}

registerClass(BaseChronology);
