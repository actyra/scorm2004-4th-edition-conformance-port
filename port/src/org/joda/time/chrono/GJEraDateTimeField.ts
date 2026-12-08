// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.chrono.GJEraDateTimeField
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/chrono/GJEraDateTimeField.java
// (Vineflower's text is the same). Package-private and final in Java.
//
// Only the members the Joda slice reaches are translated (docs/design/joda-slice.md): not isLenient,
// getAsText, roundCeiling, the three roundHalf methods, getMaximumTextLength and readResolve. remainder is
// BaseDateTimeField's (instant - roundFloor(instant), wrapping: roundFloor of a BC instant is
// Long.MIN_VALUE).
//
// The constructor (BaseGJChronology) is init$O by ledger/ts-names.json, the name BaseDateTimeField's
// (DateTimeFieldType) constructor has too; the parameter is declared as the union of both types and
// narrowed where it is used (translation-conventions.md section 3). `-year` is an int negation (`| 0`).
import { registerClass } from "../../../../java/classes.ts";
import type { JavaLocale } from "../../../../java/Locale.ts";
import type { DurationField } from "../DurationField.ts";
import { DurationFieldType } from "../DurationFieldType.ts";
import { UnsupportedDurationField } from "../field/UnsupportedDurationField.ts";
import { BaseDateTimeField, DateTimeFieldType, FieldUtils, GJLocaleSymbols } from "../cycle.ts";
import type { BaseGJChronology } from "../cycle.ts";

export class GJEraDateTimeField extends BaseDateTimeField {
  static override readonly $javaName: string = "org.joda.time.chrono.GJEraDateTimeField";

  // @port java:org.joda.time.chrono.GJEraDateTimeField#iChronology:Lorg/joda/time/chrono/BaseGJChronology;
  private iChronology$$GJEraDateTimeField: BaseGJChronology | null = null;

  // @port java:org.joda.time.chrono.GJEraDateTimeField#<init>(Lorg/joda/time/chrono/BaseGJChronology;)V
  protected override init$O(chronology: BaseGJChronology | DateTimeFieldType | null): void {
    super.init$O(DateTimeFieldType.era());
    this.iChronology$$GJEraDateTimeField = chronology as BaseGJChronology | null;
  }
  static new$O(chronology: BaseGJChronology | null): GJEraDateTimeField {
    const o = new GJEraDateTimeField();
    o.init$O(chronology);
    return o;
  }

  // @port java:org.joda.time.chrono.GJEraDateTimeField#get(J)I
  override get(instant: bigint): number {
    if (this.iChronology$$GJEraDateTimeField!.getYear(instant) <= 0) {
      return 0;
    }
    return 1;
  }

  // @port java:org.joda.time.chrono.GJEraDateTimeField#set(JI)J
  override set$JI(instant: bigint, era: number): bigint {
    FieldUtils.verifyValueBounds$DateTimeFieldIII(this, era, 0, 1);
    const oldEra = this.get(instant);
    if (oldEra !== era) {
      const year = this.iChronology$$GJEraDateTimeField!.getYear(instant);
      return this.iChronology$$GJEraDateTimeField!.setYear(instant, -year | 0);
    }
    return instant;
  }

  // @port java:org.joda.time.chrono.GJEraDateTimeField#set(JLjava/lang/String;Ljava/util/Locale;)J
  override set$JSO(instant: bigint, text: string | null, locale: JavaLocale | null): bigint {
    return this.set$JI(instant, GJLocaleSymbols.forLocale(locale).eraTextToValue(text));
  }

  // @port java:org.joda.time.chrono.GJEraDateTimeField#roundFloor(J)J
  override roundFloor(instant: bigint): bigint {
    if (this.get(instant) === 1) {
      return this.iChronology$$GJEraDateTimeField!.setYear(0n, 1);
    }
    return -9223372036854775808n;
  }

  // @port java:org.joda.time.chrono.GJEraDateTimeField#getDurationField()Lorg/joda/time/DurationField;
  override getDurationField(): DurationField | null {
    return UnsupportedDurationField.getInstance(DurationFieldType.eras());
  }

  // @port java:org.joda.time.chrono.GJEraDateTimeField#getRangeDurationField()Lorg/joda/time/DurationField;
  override getRangeDurationField(): DurationField | null {
    return null;
  }

  // @port java:org.joda.time.chrono.GJEraDateTimeField#getMinimumValue()I
  override getMinimumValue$(): number {
    return 0;
  }

  // @port java:org.joda.time.chrono.GJEraDateTimeField#getMaximumValue()I
  override getMaximumValue$(): number {
    return 1;
  }
}

registerClass(GJEraDateTimeField);
