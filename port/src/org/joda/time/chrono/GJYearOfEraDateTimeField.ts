// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.chrono.GJYearOfEraDateTimeField
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/chrono/GJYearOfEraDateTimeField.java
// (Vineflower's text is the same). Package-private and final in Java.
//
// Only the members the Joda slice reaches are translated (docs/design/joda-slice.md): not add(long, long),
// the two addWrapField overloads, getDifference, getDifferenceAsLong, roundCeiling and readResolve.
//
// The constructor (DateTimeField, BaseGJChronology) is init$OO by ledger/ts-names.json, the name
// DecoratedDateTimeField's (DateTimeField, DateTimeFieldType) constructor has too; the second parameter is
// declared as the union of both types and narrowed where it is used (translation-conventions.md section 3).
//
// `1 - year` is int arithmetic (`| 0`).
import { registerClass } from "../../../../java/classes.ts";
import type { DateTimeField } from "../DateTimeField.ts";
import { DateTimeFieldType, DecoratedDateTimeField, FieldUtils } from "../cycle.ts";
import type { BaseGJChronology } from "../cycle.ts";

export class GJYearOfEraDateTimeField extends DecoratedDateTimeField {
  static override readonly $javaName: string = "org.joda.time.chrono.GJYearOfEraDateTimeField";

  // @port java:org.joda.time.chrono.GJYearOfEraDateTimeField#iChronology:Lorg/joda/time/chrono/BaseGJChronology;
  private iChronology$$GJYearOfEraDateTimeField: BaseGJChronology | null = null;

  // @port java:org.joda.time.chrono.GJYearOfEraDateTimeField#<init>(Lorg/joda/time/DateTimeField;Lorg/joda/time/chrono/BaseGJChronology;)V
  protected override init$OO(yearField: DateTimeField | null, chronology: BaseGJChronology | DateTimeFieldType | null): void {
    super.init$OO(yearField, DateTimeFieldType.yearOfEra());
    this.iChronology$$GJYearOfEraDateTimeField = chronology as BaseGJChronology | null;
  }
  static new$OO(yearField: DateTimeField | null, chronology: BaseGJChronology | null): GJYearOfEraDateTimeField {
    const o = new GJYearOfEraDateTimeField();
    o.init$OO(yearField, chronology);
    return o;
  }

  // @port java:org.joda.time.chrono.GJYearOfEraDateTimeField#get(J)I
  override get(instant: bigint): number {
    let year = this.getWrappedField()!.get(instant);
    if (year <= 0) {
      year = (1 - year) | 0;
    }
    return year;
  }

  // @port java:org.joda.time.chrono.GJYearOfEraDateTimeField#add(JI)J
  override add$JI(instant: bigint, years: number): bigint {
    return this.getWrappedField()!.add$JI(instant, years);
  }

  // @port java:org.joda.time.chrono.GJYearOfEraDateTimeField#set(JI)J
  override set$JI(instant: bigint, year: number): bigint {
    FieldUtils.verifyValueBounds$DateTimeFieldIII(this, year, 1, this.getMaximumValue$());
    if (this.iChronology$$GJYearOfEraDateTimeField!.getYear(instant) <= 0) {
      year = (1 - year) | 0;
    }
    return super.set$JI(instant, year);
  }

  // @port java:org.joda.time.chrono.GJYearOfEraDateTimeField#getMinimumValue()I
  override getMinimumValue$(): number {
    return 1;
  }

  // @port java:org.joda.time.chrono.GJYearOfEraDateTimeField#getMaximumValue()I
  override getMaximumValue$(): number {
    return this.getWrappedField()!.getMaximumValue$();
  }

  // @port java:org.joda.time.chrono.GJYearOfEraDateTimeField#roundFloor(J)J
  override roundFloor(instant: bigint): bigint {
    return this.getWrappedField()!.roundFloor(instant);
  }

  // @port java:org.joda.time.chrono.GJYearOfEraDateTimeField#remainder(J)J
  override remainder(instant: bigint): bigint {
    return this.getWrappedField()!.remainder(instant);
  }
}

registerClass(GJYearOfEraDateTimeField);
