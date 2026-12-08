// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.Chronology
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/Chronology.java (Vineflower's text is the
// same). The slice reaches only the constructor (docs/design/joda-slice.md); the static getISO / getGJ /
// ... factories are not reached.
//
// An abstract method is declared here when reached code calls it through a Chronology reference
// (translation-conventions.md section 4, "Abstract methods of a partly reached class"), with the name
// ledger/ts-names.json gives the family. The 38 below are those calls, read from the bytecode of every
// reached member of the slice (invokevirtual with owner org/joda/time/Chronology): the field getters
// (AssembledChronology$Fields.copyFieldsFrom, DateTimeFieldType$StandardDateTimeFieldType.getField and
// the zone recurrences), getZone, withUTC, withZone and getDateTimeMillis(int x 7). The other
// getDateTimeMillis overloads, the partial and period methods and toString are not called through a
// Chronology. Every concrete translated subclass implements each, itself or through a superclass.
//
// No static initializer, and only types are imported, so the module sits outside the Joda cycle
// (src/org/joda/time/cycle.ts); its subclasses import it directly.
import { registerClass } from "../../../java/classes.ts";
import type { DateTimeField } from "./DateTimeField.ts";
import type { DurationField } from "./DurationField.ts";
import type { DateTimeZone } from "./cycle.ts";

export abstract class Chronology {
  static readonly $javaName: string = "org.joda.time.Chronology";

  // @port java:org.joda.time.Chronology#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
  }

  abstract getZone(): DateTimeZone | null;
  abstract withUTC(): Chronology | null;
  abstract withZone(zone: DateTimeZone | null): Chronology | null;
  abstract getDateTimeMillis$IIIIIII(year: number, monthOfYear: number, dayOfMonth: number, hourOfDay: number, minuteOfHour: number, secondOfMinute: number, millisOfSecond: number): bigint;
  abstract millis(): DurationField | null;
  abstract millisOfSecond(): DateTimeField | null;
  abstract millisOfDay(): DateTimeField | null;
  abstract seconds(): DurationField | null;
  abstract secondOfMinute(): DateTimeField | null;
  abstract secondOfDay(): DateTimeField | null;
  abstract minutes(): DurationField | null;
  abstract minuteOfHour(): DateTimeField | null;
  abstract minuteOfDay(): DateTimeField | null;
  abstract hours(): DurationField | null;
  abstract hourOfDay(): DateTimeField | null;
  abstract clockhourOfDay(): DateTimeField | null;
  abstract halfdays(): DurationField | null;
  abstract hourOfHalfday(): DateTimeField | null;
  abstract clockhourOfHalfday(): DateTimeField | null;
  abstract halfdayOfDay(): DateTimeField | null;
  abstract days(): DurationField | null;
  abstract dayOfWeek(): DateTimeField | null;
  abstract dayOfMonth(): DateTimeField | null;
  abstract dayOfYear(): DateTimeField | null;
  abstract weeks(): DurationField | null;
  abstract weekOfWeekyear(): DateTimeField | null;
  abstract weekyears(): DurationField | null;
  abstract weekyear(): DateTimeField | null;
  abstract weekyearOfCentury(): DateTimeField | null;
  abstract months(): DurationField | null;
  abstract monthOfYear(): DateTimeField | null;
  abstract years(): DurationField | null;
  abstract year(): DateTimeField | null;
  abstract yearOfEra(): DateTimeField | null;
  abstract yearOfCentury(): DateTimeField | null;
  abstract centuries(): DurationField | null;
  abstract centuryOfEra(): DateTimeField | null;
  abstract eras(): DurationField | null;
  abstract era(): DateTimeField | null;
}

registerClass(Chronology);
