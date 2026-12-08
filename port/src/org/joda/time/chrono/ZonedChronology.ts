// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.chrono.ZonedChronology
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/chrono/ZonedChronology.java, with its
// nested classes ZonedChronology$ZonedDateTimeField and ZonedChronology$ZonedDurationField. Vineflower's
// text is the same except in ZonedDateTimeField.set(long, int), where CFR is wrong and this translation
// follows Vineflower and the bytecode (see the method).
//
// Only the members the Joda slice reaches are translated (docs/design/joda-slice.md): not
// getDateTimeMillis(int x 4) or (long, int x 4); of ZonedDateTimeField not isLenient, getAsText,
// getAsShortText, add(long, long), addWrapField, getDifference(AsLong), getLeapAmount, roundCeiling,
// getMinimumValue(long) or the text-length getters; of ZonedDurationField not getValue(AsLong),
// getMillis or getDifference(AsLong).
//
// No static initializer, and no supertype is lazy: all three classes are eager. init$OO has the name of
// AssembledChronology's (Chronology, Object) constructor (translation-conventions.md section 3); a
// DateTimeZone parameter is accepted where that one takes an Object.
//
// Casts that cannot fail (translation-conventions.md section 4, "Casts"): getZone's (DateTimeZone)
// getParam(), since iParam is set only by AssembledChronology's constructor and ZonedChronology passes its
// DateTimeZone; convertField's (DurationField) / (DateTimeField) converted.get(field), since the map lives
// in one assemble call and each overload puts only its own zoned kind under a key of its own kind (no
// DurationField equals a DateTimeField: none of the field classes' equals accepts the other kind).
import { registerClass } from "../../../../java/classes.ts";
import { JavaHashMap } from "../../../../java/collections.ts";
import { throwJava, toJavaLong } from "../../../../java/runtime.ts";
import type { Chronology } from "../Chronology.ts";
import type { DateTimeField } from "../DateTimeField.ts";
import type { DurationField } from "../DurationField.ts";
import { BaseDurationField } from "../field/BaseDurationField.ts";
import { AssembledChronology, BaseDateTimeField, DateTimeZone, IllegalFieldValueException } from "../cycle.ts";
import type { AssembledChronology$Fields } from "../cycle.ts";

export class ZonedChronology extends AssembledChronology {
  static override readonly $javaName: string = "org.joda.time.chrono.ZonedChronology";

  // @port java:org.joda.time.chrono.ZonedChronology#getInstance(Lorg/joda/time/Chronology;Lorg/joda/time/DateTimeZone;)Lorg/joda/time/chrono/ZonedChronology;
  static getInstance$ChronologyDateTimeZone(base: Chronology | null, zone: DateTimeZone | null): ZonedChronology {
    if (base === null) {
      throwJava("IllegalArgumentException", "Must supply a chronology");
    }
    // Dead in the original: withUTC returns non-null in every chronology class of the slice (ISOChronology and GregorianChronology their UTC instances, ZonedChronology its base, DateTimeZone$1 itself; oracle/golden/joda-chrono.json records each).
    /* node:coverage ignore next */
    if ((base = base.withUTC()) === null) { throwJava("IllegalArgumentException", "UTC chronology must not be null"); }
    if (zone === null) {
      throwJava("IllegalArgumentException", "DateTimeZone must not be null");
    }
    return ZonedChronology.new$OO(base, zone);
  }

  // @port java:org.joda.time.chrono.ZonedChronology#useTimeArithmetic(Lorg/joda/time/DurationField;)Z
  static useTimeArithmetic(field: DurationField | null): boolean {
    return field !== null && field.getUnitMillis() < 43200000n;
  }

  // @port java:org.joda.time.chrono.ZonedChronology#<init>(Lorg/joda/time/Chronology;Lorg/joda/time/DateTimeZone;)V
  protected override init$OO(base: Chronology | null, zone: DateTimeZone | null): void {
    super.init$OO(base, zone);
  }
  private static new$OO(base: Chronology | null, zone: DateTimeZone | null): ZonedChronology {
    const o = new ZonedChronology();
    o.init$OO(base, zone);
    return o;
  }

  // @port java:org.joda.time.chrono.ZonedChronology#getZone()Lorg/joda/time/DateTimeZone;
  override getZone(): DateTimeZone | null {
    return this.getParam() as DateTimeZone | null;
  }

  // @port java:org.joda.time.chrono.ZonedChronology#withUTC()Lorg/joda/time/Chronology;
  override withUTC(): Chronology | null {
    return this.getBase();
  }

  // @port java:org.joda.time.chrono.ZonedChronology#withZone(Lorg/joda/time/DateTimeZone;)Lorg/joda/time/Chronology;
  override withZone(zone: DateTimeZone | null): Chronology | null {
    if (zone === null) {
      zone = DateTimeZone.getDefault();
    }
    if (zone === this.getParam()) {
      return this;
    }
    if (zone === DateTimeZone.UTC) {
      return this.getBase();
    }
    return ZonedChronology.new$OO(this.getBase(), zone);
  }

  // @port java:org.joda.time.chrono.ZonedChronology#getDateTimeMillis(IIIIIII)J
  override getDateTimeMillis$IIIIIII(year: number, monthOfYear: number, dayOfMonth: number, hourOfDay: number, minuteOfHour: number, secondOfMinute: number, millisOfSecond: number): bigint {
    return this.localToUTC(this.getBase()!.getDateTimeMillis$IIIIIII(year, monthOfYear, dayOfMonth, hourOfDay, minuteOfHour, secondOfMinute, millisOfSecond));
  }

  // @port java:org.joda.time.chrono.ZonedChronology#localToUTC(J)J
  private localToUTC(instant: bigint): bigint {
    const zone = this.getZone()!;
    const offset = zone.getOffsetFromLocal(instant);
    // `offset != zone.getOffset(instant -= offset)`: the subtraction is the call's argument, so it always runs.
    instant = toJavaLong(instant - BigInt(offset));
    if (offset !== zone.getOffset$J(instant)) {
      throwJava("IllegalArgumentException", "Illegal instant due to time zone offset transition");
    }
    return instant;
  }

  // @port java:org.joda.time.chrono.ZonedChronology#assemble(Lorg/joda/time/chrono/AssembledChronology$Fields;)V
  protected override assemble(fields: AssembledChronology$Fields): void {
    const converted = JavaHashMap.new$() as JavaHashMap<object, object>;
    fields.eras = this.convertField$DurationFieldHashMap$$ZonedChronology(fields.eras, converted);
    fields.centuries = this.convertField$DurationFieldHashMap$$ZonedChronology(fields.centuries, converted);
    fields.years = this.convertField$DurationFieldHashMap$$ZonedChronology(fields.years, converted);
    fields.months = this.convertField$DurationFieldHashMap$$ZonedChronology(fields.months, converted);
    fields.weekyears = this.convertField$DurationFieldHashMap$$ZonedChronology(fields.weekyears, converted);
    fields.weeks = this.convertField$DurationFieldHashMap$$ZonedChronology(fields.weeks, converted);
    fields.days = this.convertField$DurationFieldHashMap$$ZonedChronology(fields.days, converted);
    fields.halfdays = this.convertField$DurationFieldHashMap$$ZonedChronology(fields.halfdays, converted);
    fields.hours = this.convertField$DurationFieldHashMap$$ZonedChronology(fields.hours, converted);
    fields.minutes = this.convertField$DurationFieldHashMap$$ZonedChronology(fields.minutes, converted);
    fields.seconds = this.convertField$DurationFieldHashMap$$ZonedChronology(fields.seconds, converted);
    fields.millis = this.convertField$DurationFieldHashMap$$ZonedChronology(fields.millis, converted);
    fields.year = this.convertField$DateTimeFieldHashMap$$ZonedChronology(fields.year, converted);
    fields.yearOfEra = this.convertField$DateTimeFieldHashMap$$ZonedChronology(fields.yearOfEra, converted);
    fields.yearOfCentury = this.convertField$DateTimeFieldHashMap$$ZonedChronology(fields.yearOfCentury, converted);
    fields.centuryOfEra = this.convertField$DateTimeFieldHashMap$$ZonedChronology(fields.centuryOfEra, converted);
    fields.era = this.convertField$DateTimeFieldHashMap$$ZonedChronology(fields.era, converted);
    fields.dayOfWeek = this.convertField$DateTimeFieldHashMap$$ZonedChronology(fields.dayOfWeek, converted);
    fields.dayOfMonth = this.convertField$DateTimeFieldHashMap$$ZonedChronology(fields.dayOfMonth, converted);
    fields.dayOfYear = this.convertField$DateTimeFieldHashMap$$ZonedChronology(fields.dayOfYear, converted);
    fields.monthOfYear = this.convertField$DateTimeFieldHashMap$$ZonedChronology(fields.monthOfYear, converted);
    fields.weekOfWeekyear = this.convertField$DateTimeFieldHashMap$$ZonedChronology(fields.weekOfWeekyear, converted);
    fields.weekyear = this.convertField$DateTimeFieldHashMap$$ZonedChronology(fields.weekyear, converted);
    fields.weekyearOfCentury = this.convertField$DateTimeFieldHashMap$$ZonedChronology(fields.weekyearOfCentury, converted);
    fields.millisOfSecond = this.convertField$DateTimeFieldHashMap$$ZonedChronology(fields.millisOfSecond, converted);
    fields.millisOfDay = this.convertField$DateTimeFieldHashMap$$ZonedChronology(fields.millisOfDay, converted);
    fields.secondOfMinute = this.convertField$DateTimeFieldHashMap$$ZonedChronology(fields.secondOfMinute, converted);
    fields.secondOfDay = this.convertField$DateTimeFieldHashMap$$ZonedChronology(fields.secondOfDay, converted);
    fields.minuteOfHour = this.convertField$DateTimeFieldHashMap$$ZonedChronology(fields.minuteOfHour, converted);
    fields.minuteOfDay = this.convertField$DateTimeFieldHashMap$$ZonedChronology(fields.minuteOfDay, converted);
    fields.hourOfDay = this.convertField$DateTimeFieldHashMap$$ZonedChronology(fields.hourOfDay, converted);
    fields.hourOfHalfday = this.convertField$DateTimeFieldHashMap$$ZonedChronology(fields.hourOfHalfday, converted);
    fields.clockhourOfDay = this.convertField$DateTimeFieldHashMap$$ZonedChronology(fields.clockhourOfDay, converted);
    fields.clockhourOfHalfday = this.convertField$DateTimeFieldHashMap$$ZonedChronology(fields.clockhourOfHalfday, converted);
    fields.halfdayOfDay = this.convertField$DateTimeFieldHashMap$$ZonedChronology(fields.halfdayOfDay, converted);
  }

  // @port java:org.joda.time.chrono.ZonedChronology#convertField(Lorg/joda/time/DurationField;Ljava/util/HashMap;)Lorg/joda/time/DurationField;
  private convertField$DurationFieldHashMap$$ZonedChronology(field: DurationField | null, converted: JavaHashMap<object, object>): DurationField | null {
    if (field === null || !field.isSupported()) {
      return field;
    }
    if (converted.containsKey(field)) {
      return converted.get(field) as DurationField | null;
    }
    const zonedField = ZonedChronology$ZonedDurationField.new$OO(field, this.getZone());
    converted.put(field, zonedField);
    return zonedField;
  }

  // @port java:org.joda.time.chrono.ZonedChronology#convertField(Lorg/joda/time/DateTimeField;Ljava/util/HashMap;)Lorg/joda/time/DateTimeField;
  private convertField$DateTimeFieldHashMap$$ZonedChronology(field: DateTimeField | null, converted: JavaHashMap<object, object>): DateTimeField | null {
    if (field === null || !field.isSupported()) {
      return field;
    }
    // Dead in the original: the map's keys compare by identity (no date-time field class of the slice overrides equals), and no base chronology has one field object in two slots (oracle/golden/joda-chrono.json, field-identity: 0 of 2277 pairs).
    /* node:coverage ignore next */
    if (converted.containsKey(field)) return converted.get(field) as DateTimeField | null;
    const zonedField = ZonedChronology$ZonedDateTimeField.new$OOOOO(field, this.getZone(), this.convertField$DurationFieldHashMap$$ZonedChronology(field.getDurationField(), converted), this.convertField$DurationFieldHashMap$$ZonedChronology(field.getRangeDurationField(), converted), this.convertField$DurationFieldHashMap$$ZonedChronology(field.getLeapDurationField(), converted));
    converted.put(field, zonedField);
    return zonedField;
  }

  // @port java:org.joda.time.chrono.ZonedChronology#toString()Ljava/lang/String;
  override toString(): string {
    // "ZonedChronology[" + getBase() + ", " + ...: string concatenation, String.valueOf(getBase()).
    return "ZonedChronology[" + String(this.getBase()) + ", " + this.getZone()!.getID() + "]";
  }
}

// @port java:org.joda.time.chrono.ZonedChronology$ZonedDateTimeField
// A date-time field of the base (UTC) chronology seen in the zone: each instant is moved to local time by
// the zone's offset before the wrapped field reads or changes it, and back afterwards. Static final,
// package-private in Java; its fields are package-private and final.
export class ZonedChronology$ZonedDateTimeField extends BaseDateTimeField {
  static override readonly $javaName: string = "org.joda.time.chrono.ZonedChronology$ZonedDateTimeField";

  // @port java:org.joda.time.chrono.ZonedChronology$ZonedDateTimeField#iField:Lorg/joda/time/DateTimeField;
  iField$$ZonedChronology$ZonedDateTimeField: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.ZonedChronology$ZonedDateTimeField#iZone:Lorg/joda/time/DateTimeZone;
  iZone: DateTimeZone | null = null;
  // @port java:org.joda.time.chrono.ZonedChronology$ZonedDateTimeField#iDurationField:Lorg/joda/time/DurationField;
  iDurationField$$ZonedChronology$ZonedDateTimeField: DurationField | null = null;
  // @port java:org.joda.time.chrono.ZonedChronology$ZonedDateTimeField#iTimeField:Z
  iTimeField = false;
  // @port java:org.joda.time.chrono.ZonedChronology$ZonedDateTimeField#iRangeDurationField:Lorg/joda/time/DurationField;
  iRangeDurationField$$ZonedChronology$ZonedDateTimeField: DurationField | null = null;
  // @port java:org.joda.time.chrono.ZonedChronology$ZonedDateTimeField#iLeapDurationField:Lorg/joda/time/DurationField;
  iLeapDurationField$$ZonedChronology$ZonedDateTimeField: DurationField | null = null;

  // @port java:org.joda.time.chrono.ZonedChronology$ZonedDateTimeField#<init>(Lorg/joda/time/DateTimeField;Lorg/joda/time/DateTimeZone;Lorg/joda/time/DurationField;Lorg/joda/time/DurationField;Lorg/joda/time/DurationField;)V
  protected init$OOOOO(field: DateTimeField | null, zone: DateTimeZone | null, durationField: DurationField | null, rangeDurationField: DurationField | null, leapDurationField: DurationField | null): void {
    super.init$O(field!.getType());
    // Dead in the original: the only construction site, ZonedChronology.convertField, returns before it unless field.isSupported() is true, and every field class's isSupported() returns a constant.
    /* node:coverage ignore next */
    if (!field!.isSupported()) throwJava("IllegalArgumentException");
    this.iField$$ZonedChronology$ZonedDateTimeField = field;
    this.iZone = zone;
    this.iDurationField$$ZonedChronology$ZonedDateTimeField = durationField;
    this.iTimeField = ZonedChronology.useTimeArithmetic(durationField);
    this.iRangeDurationField$$ZonedChronology$ZonedDateTimeField = rangeDurationField;
    this.iLeapDurationField$$ZonedChronology$ZonedDateTimeField = leapDurationField;
  }
  static new$OOOOO(field: DateTimeField | null, zone: DateTimeZone | null, durationField: DurationField | null, rangeDurationField: DurationField | null, leapDurationField: DurationField | null): ZonedChronology$ZonedDateTimeField {
    const o = new ZonedChronology$ZonedDateTimeField();
    o.init$OOOOO(field, zone, durationField, rangeDurationField, leapDurationField);
    return o;
  }

  // @port java:org.joda.time.chrono.ZonedChronology$ZonedDateTimeField#get(J)I
  override get(instant: bigint): number {
    return this.iField$$ZonedChronology$ZonedDateTimeField!.get(toJavaLong(instant + BigInt(this.iZone!.getOffset$J(instant))));
  }

  // @port java:org.joda.time.chrono.ZonedChronology$ZonedDateTimeField#add(JI)J
  override add$JI(instant: bigint, value: number): bigint {
    const offset = this.iZone!.getOffset$J(instant);
    instant = this.iField$$ZonedChronology$ZonedDateTimeField!.add$JI(toJavaLong(instant + BigInt(offset)), value);
    return toJavaLong(instant - (this.iTimeField ? BigInt(offset) : BigInt(this.iZone!.getOffsetFromLocal(instant))));
  }

  // @port java:org.joda.time.chrono.ZonedChronology$ZonedDateTimeField#set(JI)J
  override set$JI(instant: bigint, value: number): bigint {
    // Both offsets are longs (i2l at offsets 8 and 32). CFR writes the subtraction inside the && as
    // `offset != offsetFromLocal && this.get(instant -= offsetFromLocal) != value`, which would skip it when
    // the offsets are equal; the bytecode subtracts first (lsub, lstore_1 at 38-39) and compares after (lcmp
    // at 44), as Vineflower writes it.
    const offset = BigInt(this.iZone!.getOffset$J(instant));
    instant = this.iField$$ZonedChronology$ZonedDateTimeField!.set$JI(toJavaLong(instant + offset), value);
    const offsetFromLocal = BigInt(this.iZone!.getOffsetFromLocal(instant));
    instant = toJavaLong(instant - offsetFromLocal);
    if (offset !== offsetFromLocal && this.get(instant) !== value) {
      throw IllegalFieldValueException.new$DateTimeFieldTypeNumberNumberNumber(this.iField$$ZonedChronology$ZonedDateTimeField!.getType(), value, null, null);
    }
    return instant;
  }

  // @port java:org.joda.time.chrono.ZonedChronology$ZonedDateTimeField#set(JLjava/lang/String;Ljava/util/Locale;)J
  override set$JSO(instant: bigint, text: string | null, locale: unknown): bigint {
    instant = this.iField$$ZonedChronology$ZonedDateTimeField!.set$JSO(toJavaLong(instant + BigInt(this.iZone!.getOffset$J(instant))), text, locale);
    return toJavaLong(instant - BigInt(this.iZone!.getOffsetFromLocal(instant)));
  }

  // @port java:org.joda.time.chrono.ZonedChronology$ZonedDateTimeField#getDurationField()Lorg/joda/time/DurationField;
  override getDurationField(): DurationField | null {
    return this.iDurationField$$ZonedChronology$ZonedDateTimeField;
  }

  // @port java:org.joda.time.chrono.ZonedChronology$ZonedDateTimeField#getRangeDurationField()Lorg/joda/time/DurationField;
  override getRangeDurationField(): DurationField | null {
    return this.iRangeDurationField$$ZonedChronology$ZonedDateTimeField;
  }

  // @port java:org.joda.time.chrono.ZonedChronology$ZonedDateTimeField#isLeap(J)Z
  override isLeap(instant: bigint): boolean {
    return this.iField$$ZonedChronology$ZonedDateTimeField!.isLeap(toJavaLong(instant + BigInt(this.iZone!.getOffset$J(instant))));
  }

  // @port java:org.joda.time.chrono.ZonedChronology$ZonedDateTimeField#getLeapDurationField()Lorg/joda/time/DurationField;
  override getLeapDurationField(): DurationField | null {
    return this.iLeapDurationField$$ZonedChronology$ZonedDateTimeField;
  }

  // @port java:org.joda.time.chrono.ZonedChronology$ZonedDateTimeField#roundFloor(J)J
  override roundFloor(instant: bigint): bigint {
    const offset = this.iZone!.getOffset$J(instant);
    instant = this.iField$$ZonedChronology$ZonedDateTimeField!.roundFloor(toJavaLong(instant + BigInt(offset)));
    return toJavaLong(instant - (this.iTimeField ? BigInt(offset) : BigInt(this.iZone!.getOffsetFromLocal(instant))));
  }

  // @port java:org.joda.time.chrono.ZonedChronology$ZonedDateTimeField#remainder(J)J
  override remainder(instant: bigint): bigint {
    return this.iField$$ZonedChronology$ZonedDateTimeField!.remainder(toJavaLong(instant + BigInt(this.iZone!.getOffset$J(instant))));
  }

  // @port java:org.joda.time.chrono.ZonedChronology$ZonedDateTimeField#getMinimumValue()I
  override getMinimumValue$(): number {
    return this.iField$$ZonedChronology$ZonedDateTimeField!.getMinimumValue$();
  }

  // @port java:org.joda.time.chrono.ZonedChronology$ZonedDateTimeField#getMaximumValue()I
  override getMaximumValue$(): number {
    return this.iField$$ZonedChronology$ZonedDateTimeField!.getMaximumValue$();
  }

  // @port java:org.joda.time.chrono.ZonedChronology$ZonedDateTimeField#getMaximumValue(J)I
  override getMaximumValue$J(instant: bigint): number {
    return this.iField$$ZonedChronology$ZonedDateTimeField!.getMaximumValue$J(toJavaLong(instant + BigInt(this.iZone!.getOffset$J(instant))));
  }
}

// @port java:org.joda.time.chrono.ZonedChronology$ZonedDurationField
// A duration field of the base (UTC) chronology added in the zone's local time. Static, package-private in
// Java; its fields are package-private and final.
export class ZonedChronology$ZonedDurationField extends BaseDurationField {
  static override readonly $javaName: string = "org.joda.time.chrono.ZonedChronology$ZonedDurationField";

  // @port java:org.joda.time.chrono.ZonedChronology$ZonedDurationField#iField:Lorg/joda/time/DurationField;
  iField$$ZonedChronology$ZonedDurationField: DurationField | null = null;
  // @port java:org.joda.time.chrono.ZonedChronology$ZonedDurationField#iTimeField:Z
  iTimeField = false;
  // @port java:org.joda.time.chrono.ZonedChronology$ZonedDurationField#iZone:Lorg/joda/time/DateTimeZone;
  iZone: DateTimeZone | null = null;

  // @port java:org.joda.time.chrono.ZonedChronology$ZonedDurationField#<init>(Lorg/joda/time/DurationField;Lorg/joda/time/DateTimeZone;)V
  protected init$OO(field: DurationField | null, zone: DateTimeZone | null): void {
    super.init$O(field!.getType());
    // Dead in the original: the only construction site, ZonedChronology.convertField, returns before it unless field.isSupported() is true, and every field class's isSupported() returns a constant.
    /* node:coverage ignore next */
    if (!field!.isSupported()) throwJava("IllegalArgumentException");
    this.iField$$ZonedChronology$ZonedDurationField = field;
    this.iTimeField = ZonedChronology.useTimeArithmetic(field);
    this.iZone = zone;
  }
  static new$OO(field: DurationField | null, zone: DateTimeZone | null): ZonedChronology$ZonedDurationField {
    const o = new ZonedChronology$ZonedDurationField();
    o.init$OO(field, zone);
    return o;
  }

  // @port java:org.joda.time.chrono.ZonedChronology$ZonedDurationField#isPrecise()Z
  override isPrecise(): boolean {
    return this.iTimeField ? this.iField$$ZonedChronology$ZonedDurationField!.isPrecise() : this.iZone!.isFixed();
  }

  // @port java:org.joda.time.chrono.ZonedChronology$ZonedDurationField#getUnitMillis()J
  override getUnitMillis(): bigint {
    return this.iField$$ZonedChronology$ZonedDurationField!.getUnitMillis();
  }

  // @port java:org.joda.time.chrono.ZonedChronology$ZonedDurationField#add(JI)J
  override add$JI(instant: bigint, value: number): bigint {
    const offset = this.iZone!.getOffset$J(instant);
    instant = this.iField$$ZonedChronology$ZonedDurationField!.add$JI(toJavaLong(instant + BigInt(offset)), value);
    return toJavaLong(instant - (this.iTimeField ? BigInt(offset) : BigInt(this.iZone!.getOffsetFromLocal(instant))));
  }

  // @port java:org.joda.time.chrono.ZonedChronology$ZonedDurationField#add(JJ)J
  override add$JJ(instant: bigint, value: bigint): bigint {
    const offset = this.iZone!.getOffset$J(instant);
    instant = this.iField$$ZonedChronology$ZonedDurationField!.add$JJ(toJavaLong(instant + BigInt(offset)), value);
    return toJavaLong(instant - (this.iTimeField ? BigInt(offset) : BigInt(this.iZone!.getOffsetFromLocal(instant))));
  }
}

registerClass(ZonedChronology);
registerClass(ZonedChronology$ZonedDateTimeField);
registerClass(ZonedChronology$ZonedDurationField);
