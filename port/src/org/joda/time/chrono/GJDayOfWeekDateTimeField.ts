// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.chrono.GJDayOfWeekDateTimeField
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/chrono/GJDayOfWeekDateTimeField.java
// (Vineflower's text is the same). Package-private and final in Java.
//
// Only the members the Joda slice reaches are translated (docs/design/joda-slice.md): not getAsText,
// getAsShortText, the text-length getters and readResolve. set(long, int) is PreciseDurationDateTimeField's.
//
// The constructor (BaseGJChronology, DurationField) is init$OO by ledger/ts-names.json, the name
// PreciseDurationDateTimeField's (DateTimeFieldType, DurationField) constructor has too; the first parameter
// is declared as the union of both types and narrowed where it is used (translation-conventions.md
// section 3).
import { registerClass } from "../../../../java/classes.ts";
import type { JavaLocale } from "../../../../java/Locale.ts";
import type { DurationField } from "../DurationField.ts";
import { DateTimeFieldType, GJLocaleSymbols, PreciseDurationDateTimeField } from "../cycle.ts";
import type { BaseGJChronology } from "../cycle.ts";

export class GJDayOfWeekDateTimeField extends PreciseDurationDateTimeField {
  static override readonly $javaName: string = "org.joda.time.chrono.GJDayOfWeekDateTimeField";

  // @port java:org.joda.time.chrono.GJDayOfWeekDateTimeField#iChronology:Lorg/joda/time/chrono/BaseGJChronology;
  private iChronology$$GJDayOfWeekDateTimeField: BaseGJChronology | null = null;

  // @port java:org.joda.time.chrono.GJDayOfWeekDateTimeField#<init>(Lorg/joda/time/chrono/BaseGJChronology;Lorg/joda/time/DurationField;)V
  protected override init$OO(chronology: BaseGJChronology | DateTimeFieldType | null, days: DurationField | null): void {
    super.init$OO(DateTimeFieldType.dayOfWeek(), days);
    this.iChronology$$GJDayOfWeekDateTimeField = chronology as BaseGJChronology | null;
  }
  static new$OO(chronology: BaseGJChronology | null, days: DurationField | null): GJDayOfWeekDateTimeField {
    const o = new GJDayOfWeekDateTimeField();
    o.init$OO(chronology, days);
    return o;
  }

  // @port java:org.joda.time.chrono.GJDayOfWeekDateTimeField#get(J)I
  override get(instant: bigint): number {
    return this.iChronology$$GJDayOfWeekDateTimeField!.getDayOfWeek(instant);
  }

  // @port java:org.joda.time.chrono.GJDayOfWeekDateTimeField#convertText(Ljava/lang/String;Ljava/util/Locale;)I
  protected override convertText(text: string | null, locale: JavaLocale | null): number {
    return GJLocaleSymbols.forLocale(locale).dayOfWeekTextToValue(text);
  }

  // @port java:org.joda.time.chrono.GJDayOfWeekDateTimeField#getRangeDurationField()Lorg/joda/time/DurationField;
  override getRangeDurationField(): DurationField | null {
    return this.iChronology$$GJDayOfWeekDateTimeField!.weeks();
  }

  // @port java:org.joda.time.chrono.GJDayOfWeekDateTimeField#getMinimumValue()I
  override getMinimumValue$(): number {
    return 1;
  }

  // @port java:org.joda.time.chrono.GJDayOfWeekDateTimeField#getMaximumValue()I
  override getMaximumValue$(): number {
    return 7;
  }
}

registerClass(GJDayOfWeekDateTimeField);
