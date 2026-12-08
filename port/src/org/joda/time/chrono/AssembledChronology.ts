// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.chrono.AssembledChronology
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/chrono/AssembledChronology.java, with its
// nested class AssembledChronology$Fields. setFields and Fields.copyFieldsFrom follow Vineflower's text
// (port/decompiled/vineflower/...): CFR holds every field in one local `Object f` with casts, which is not
// valid Java (an Object assigned to a DurationField field); Vineflower types the locals, one DurationField
// `f` and one DateTimeField (here `fx`). The two texts read and test the same values in the same order.
//
// Only the members the Joda slice reaches are translated (docs/design/joda-slice.md): not
// getDateTimeMillis(int x 4) or (long, int x 4), nor readObject. Abstract in Java, so the constructor has no
// new$ factory: subclasses call init$OO from their own. No static initializer: eager. assemble is abstract
// and declared here because setFields calls it through this.
//
// The order of setFields matters and is kept: the duration fields are assigned first, and a missing
// date-time field falls back to BaseChronology's getter (super.x(), a non-virtual call), which builds the
// unsupported field over this.millis() and so on, the virtual getters below, by then returning the fields
// already assigned. iBaseFlags records which groups of fields are the base chronology's own, compared by
// reference as Java's == does.
import { registerClass } from "../../../../java/classes.ts";
import type { Chronology } from "../Chronology.ts";
import type { DateTimeField } from "../DateTimeField.ts";
import type { DurationField } from "../DurationField.ts";
import { BaseChronology } from "../cycle.ts";
import type { DateTimeZone } from "../cycle.ts";

export abstract class AssembledChronology extends BaseChronology {
  static override readonly $javaName: string = "org.joda.time.chrono.AssembledChronology";

  // @port java:org.joda.time.chrono.AssembledChronology#iBase:Lorg/joda/time/Chronology;
  private iBase: Chronology | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology#iParam:Ljava/lang/Object;
  private iParam: unknown = null;
  // @port java:org.joda.time.chrono.AssembledChronology#iMillis:Lorg/joda/time/DurationField;
  private iMillis: DurationField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology#iSeconds:Lorg/joda/time/DurationField;
  private iSeconds: DurationField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology#iMinutes:Lorg/joda/time/DurationField;
  private iMinutes: DurationField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology#iHours:Lorg/joda/time/DurationField;
  private iHours: DurationField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology#iHalfdays:Lorg/joda/time/DurationField;
  private iHalfdays: DurationField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology#iDays:Lorg/joda/time/DurationField;
  private iDays: DurationField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology#iWeeks:Lorg/joda/time/DurationField;
  private iWeeks: DurationField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology#iWeekyears:Lorg/joda/time/DurationField;
  private iWeekyears: DurationField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology#iMonths:Lorg/joda/time/DurationField;
  private iMonths: DurationField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology#iYears:Lorg/joda/time/DurationField;
  private iYears: DurationField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology#iCenturies:Lorg/joda/time/DurationField;
  private iCenturies: DurationField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology#iEras:Lorg/joda/time/DurationField;
  private iEras: DurationField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology#iMillisOfSecond:Lorg/joda/time/DateTimeField;
  private iMillisOfSecond: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology#iMillisOfDay:Lorg/joda/time/DateTimeField;
  private iMillisOfDay: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology#iSecondOfMinute:Lorg/joda/time/DateTimeField;
  private iSecondOfMinute: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology#iSecondOfDay:Lorg/joda/time/DateTimeField;
  private iSecondOfDay: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology#iMinuteOfHour:Lorg/joda/time/DateTimeField;
  private iMinuteOfHour: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology#iMinuteOfDay:Lorg/joda/time/DateTimeField;
  private iMinuteOfDay: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology#iHourOfDay:Lorg/joda/time/DateTimeField;
  private iHourOfDay: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology#iClockhourOfDay:Lorg/joda/time/DateTimeField;
  private iClockhourOfDay: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology#iHourOfHalfday:Lorg/joda/time/DateTimeField;
  private iHourOfHalfday: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology#iClockhourOfHalfday:Lorg/joda/time/DateTimeField;
  private iClockhourOfHalfday: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology#iHalfdayOfDay:Lorg/joda/time/DateTimeField;
  private iHalfdayOfDay: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology#iDayOfWeek:Lorg/joda/time/DateTimeField;
  private iDayOfWeek: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology#iDayOfMonth:Lorg/joda/time/DateTimeField;
  private iDayOfMonth: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology#iDayOfYear:Lorg/joda/time/DateTimeField;
  private iDayOfYear: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology#iWeekOfWeekyear:Lorg/joda/time/DateTimeField;
  private iWeekOfWeekyear: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology#iWeekyear:Lorg/joda/time/DateTimeField;
  private iWeekyear: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology#iWeekyearOfCentury:Lorg/joda/time/DateTimeField;
  private iWeekyearOfCentury: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology#iMonthOfYear:Lorg/joda/time/DateTimeField;
  private iMonthOfYear: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology#iYear:Lorg/joda/time/DateTimeField;
  private iYear: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology#iYearOfEra:Lorg/joda/time/DateTimeField;
  private iYearOfEra: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology#iYearOfCentury:Lorg/joda/time/DateTimeField;
  private iYearOfCentury: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology#iCenturyOfEra:Lorg/joda/time/DateTimeField;
  private iCenturyOfEra: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology#iEra:Lorg/joda/time/DateTimeField;
  private iEra: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology#iBaseFlags:I
  private iBaseFlags = 0;

  // @port java:org.joda.time.chrono.AssembledChronology#<init>(Lorg/joda/time/Chronology;Ljava/lang/Object;)V
  protected init$OO(base: Chronology | null, param: unknown): void {
    super.init$();
    this.iBase = base;
    this.iParam = param;
    this.setFields();
  }

  // @port java:org.joda.time.chrono.AssembledChronology#getZone()Lorg/joda/time/DateTimeZone;
  override getZone(): DateTimeZone | null {
    const base = this.iBase;
    // if (base != null) return base.getZone(); return null: the test inverted, so the dead branch stands alone.
    // Dead in the original: of the slice's AssembledChronology classes only ISOChronology inherits this method (BaseGJChronology, ZonedChronology and DateTimeZone$1's BaseChronology have their own), and every ISOChronology is built over GregorianChronology.getInstanceUTC() or ZonedChronology.getInstance(...).
    /* node:coverage ignore next */
    if (base === null) return null;
    return base.getZone();
  }

  // @port java:org.joda.time.chrono.AssembledChronology#getDateTimeMillis(IIIIIII)J
  override getDateTimeMillis$IIIIIII(year: number, monthOfYear: number, dayOfMonth: number, hourOfDay: number, minuteOfHour: number, secondOfMinute: number, millisOfSecond: number): bigint {
    const base = this.iBase;
    // The test inverted, so the dead branch stands alone.
    // Dead in the original: only ISOChronology inherits this method (as getZone above); its base is never null, and its assemble replaces only centuryOfEra, yearOfCentury, weekyearOfCentury and centuries, so the time (1) and date (4) groups are always the base's own fields.
    /* node:coverage ignore next */
    if (!(base !== null && (this.iBaseFlags & 5) === 5)) return super.getDateTimeMillis$IIIIIII(year, monthOfYear, dayOfMonth, hourOfDay, minuteOfHour, secondOfMinute, millisOfSecond);
    return base.getDateTimeMillis$IIIIIII(year, monthOfYear, dayOfMonth, hourOfDay, minuteOfHour, secondOfMinute, millisOfSecond);
  }

  // @port java:org.joda.time.chrono.AssembledChronology#millis()Lorg/joda/time/DurationField;
  override millis(): DurationField | null {
    return this.iMillis;
  }

  // @port java:org.joda.time.chrono.AssembledChronology#millisOfSecond()Lorg/joda/time/DateTimeField;
  override millisOfSecond(): DateTimeField | null {
    return this.iMillisOfSecond;
  }

  // @port java:org.joda.time.chrono.AssembledChronology#millisOfDay()Lorg/joda/time/DateTimeField;
  override millisOfDay(): DateTimeField | null {
    return this.iMillisOfDay;
  }

  // @port java:org.joda.time.chrono.AssembledChronology#seconds()Lorg/joda/time/DurationField;
  override seconds(): DurationField | null {
    return this.iSeconds;
  }

  // @port java:org.joda.time.chrono.AssembledChronology#secondOfMinute()Lorg/joda/time/DateTimeField;
  override secondOfMinute(): DateTimeField | null {
    return this.iSecondOfMinute;
  }

  // @port java:org.joda.time.chrono.AssembledChronology#secondOfDay()Lorg/joda/time/DateTimeField;
  override secondOfDay(): DateTimeField | null {
    return this.iSecondOfDay;
  }

  // @port java:org.joda.time.chrono.AssembledChronology#minutes()Lorg/joda/time/DurationField;
  override minutes(): DurationField | null {
    return this.iMinutes;
  }

  // @port java:org.joda.time.chrono.AssembledChronology#minuteOfHour()Lorg/joda/time/DateTimeField;
  override minuteOfHour(): DateTimeField | null {
    return this.iMinuteOfHour;
  }

  // @port java:org.joda.time.chrono.AssembledChronology#minuteOfDay()Lorg/joda/time/DateTimeField;
  override minuteOfDay(): DateTimeField | null {
    return this.iMinuteOfDay;
  }

  // @port java:org.joda.time.chrono.AssembledChronology#hours()Lorg/joda/time/DurationField;
  override hours(): DurationField | null {
    return this.iHours;
  }

  // @port java:org.joda.time.chrono.AssembledChronology#hourOfDay()Lorg/joda/time/DateTimeField;
  override hourOfDay(): DateTimeField | null {
    return this.iHourOfDay;
  }

  // @port java:org.joda.time.chrono.AssembledChronology#clockhourOfDay()Lorg/joda/time/DateTimeField;
  override clockhourOfDay(): DateTimeField | null {
    return this.iClockhourOfDay;
  }

  // @port java:org.joda.time.chrono.AssembledChronology#halfdays()Lorg/joda/time/DurationField;
  override halfdays(): DurationField | null {
    return this.iHalfdays;
  }

  // @port java:org.joda.time.chrono.AssembledChronology#hourOfHalfday()Lorg/joda/time/DateTimeField;
  override hourOfHalfday(): DateTimeField | null {
    return this.iHourOfHalfday;
  }

  // @port java:org.joda.time.chrono.AssembledChronology#clockhourOfHalfday()Lorg/joda/time/DateTimeField;
  override clockhourOfHalfday(): DateTimeField | null {
    return this.iClockhourOfHalfday;
  }

  // @port java:org.joda.time.chrono.AssembledChronology#halfdayOfDay()Lorg/joda/time/DateTimeField;
  override halfdayOfDay(): DateTimeField | null {
    return this.iHalfdayOfDay;
  }

  // @port java:org.joda.time.chrono.AssembledChronology#days()Lorg/joda/time/DurationField;
  override days(): DurationField | null {
    return this.iDays;
  }

  // @port java:org.joda.time.chrono.AssembledChronology#dayOfWeek()Lorg/joda/time/DateTimeField;
  override dayOfWeek(): DateTimeField | null {
    return this.iDayOfWeek;
  }

  // @port java:org.joda.time.chrono.AssembledChronology#dayOfMonth()Lorg/joda/time/DateTimeField;
  override dayOfMonth(): DateTimeField | null {
    return this.iDayOfMonth;
  }

  // @port java:org.joda.time.chrono.AssembledChronology#dayOfYear()Lorg/joda/time/DateTimeField;
  override dayOfYear(): DateTimeField | null {
    return this.iDayOfYear;
  }

  // @port java:org.joda.time.chrono.AssembledChronology#weeks()Lorg/joda/time/DurationField;
  override weeks(): DurationField | null {
    return this.iWeeks;
  }

  // @port java:org.joda.time.chrono.AssembledChronology#weekOfWeekyear()Lorg/joda/time/DateTimeField;
  override weekOfWeekyear(): DateTimeField | null {
    return this.iWeekOfWeekyear;
  }

  // @port java:org.joda.time.chrono.AssembledChronology#weekyears()Lorg/joda/time/DurationField;
  override weekyears(): DurationField | null {
    return this.iWeekyears;
  }

  // @port java:org.joda.time.chrono.AssembledChronology#weekyear()Lorg/joda/time/DateTimeField;
  override weekyear(): DateTimeField | null {
    return this.iWeekyear;
  }

  // @port java:org.joda.time.chrono.AssembledChronology#weekyearOfCentury()Lorg/joda/time/DateTimeField;
  override weekyearOfCentury(): DateTimeField | null {
    return this.iWeekyearOfCentury;
  }

  // @port java:org.joda.time.chrono.AssembledChronology#months()Lorg/joda/time/DurationField;
  override months(): DurationField | null {
    return this.iMonths;
  }

  // @port java:org.joda.time.chrono.AssembledChronology#monthOfYear()Lorg/joda/time/DateTimeField;
  override monthOfYear(): DateTimeField | null {
    return this.iMonthOfYear;
  }

  // @port java:org.joda.time.chrono.AssembledChronology#years()Lorg/joda/time/DurationField;
  override years(): DurationField | null {
    return this.iYears;
  }

  // @port java:org.joda.time.chrono.AssembledChronology#year()Lorg/joda/time/DateTimeField;
  override year(): DateTimeField | null {
    return this.iYear;
  }

  // @port java:org.joda.time.chrono.AssembledChronology#yearOfEra()Lorg/joda/time/DateTimeField;
  override yearOfEra(): DateTimeField | null {
    return this.iYearOfEra;
  }

  // @port java:org.joda.time.chrono.AssembledChronology#yearOfCentury()Lorg/joda/time/DateTimeField;
  override yearOfCentury(): DateTimeField | null {
    return this.iYearOfCentury;
  }

  // @port java:org.joda.time.chrono.AssembledChronology#centuries()Lorg/joda/time/DurationField;
  override centuries(): DurationField | null {
    return this.iCenturies;
  }

  // @port java:org.joda.time.chrono.AssembledChronology#centuryOfEra()Lorg/joda/time/DateTimeField;
  override centuryOfEra(): DateTimeField | null {
    return this.iCenturyOfEra;
  }

  // @port java:org.joda.time.chrono.AssembledChronology#eras()Lorg/joda/time/DurationField;
  override eras(): DurationField | null {
    return this.iEras;
  }

  // @port java:org.joda.time.chrono.AssembledChronology#era()Lorg/joda/time/DateTimeField;
  override era(): DateTimeField | null {
    return this.iEra;
  }
  protected abstract assemble(fields: AssembledChronology$Fields): void;

  // @port java:org.joda.time.chrono.AssembledChronology#getBase()Lorg/joda/time/Chronology;
  protected getBase(): Chronology | null {
    return this.iBase;
  }

  // @port java:org.joda.time.chrono.AssembledChronology#getParam()Ljava/lang/Object;
  protected getParam(): unknown {
    return this.iParam;
  }

  // @port java:org.joda.time.chrono.AssembledChronology#setFields()V
  private setFields(): void {
    const fields = AssembledChronology$Fields.new$();
    if (this.iBase !== null) {
      fields.copyFieldsFrom(this.iBase);
    }
    this.assemble(fields);
    let f: DurationField | null;
    let fx: DateTimeField | null;
    f = fields.millis;
    this.iMillis = f !== null ? f : super.millis();
    f = fields.seconds;
    this.iSeconds = f !== null ? f : super.seconds();
    f = fields.minutes;
    this.iMinutes = f !== null ? f : super.minutes();
    f = fields.hours;
    this.iHours = f !== null ? f : super.hours();
    f = fields.halfdays;
    this.iHalfdays = f !== null ? f : super.halfdays();
    f = fields.days;
    this.iDays = f !== null ? f : super.days();
    f = fields.weeks;
    this.iWeeks = f !== null ? f : super.weeks();
    f = fields.weekyears;
    this.iWeekyears = f !== null ? f : super.weekyears();
    f = fields.months;
    this.iMonths = f !== null ? f : super.months();
    f = fields.years;
    this.iYears = f !== null ? f : super.years();
    f = fields.centuries;
    this.iCenturies = f !== null ? f : super.centuries();
    f = fields.eras;
    // Dead in the original: fields.eras is never set (copyFieldsFrom copies only a supported eras(), and no chronology of the slice has one, see there; no assemble assigns it; ZonedChronology.assemble converts null to null), so f is always null.
    /* node:coverage ignore next */
    this.iEras = f !== null ? f : super.eras();
    fx = fields.millisOfSecond;
    this.iMillisOfSecond = fx !== null ? fx : super.millisOfSecond();
    fx = fields.millisOfDay;
    this.iMillisOfDay = fx !== null ? fx : super.millisOfDay();
    fx = fields.secondOfMinute;
    this.iSecondOfMinute = fx !== null ? fx : super.secondOfMinute();
    fx = fields.secondOfDay;
    this.iSecondOfDay = fx !== null ? fx : super.secondOfDay();
    fx = fields.minuteOfHour;
    this.iMinuteOfHour = fx !== null ? fx : super.minuteOfHour();
    fx = fields.minuteOfDay;
    this.iMinuteOfDay = fx !== null ? fx : super.minuteOfDay();
    fx = fields.hourOfDay;
    this.iHourOfDay = fx !== null ? fx : super.hourOfDay();
    fx = fields.clockhourOfDay;
    this.iClockhourOfDay = fx !== null ? fx : super.clockhourOfDay();
    fx = fields.hourOfHalfday;
    this.iHourOfHalfday = fx !== null ? fx : super.hourOfHalfday();
    fx = fields.clockhourOfHalfday;
    this.iClockhourOfHalfday = fx !== null ? fx : super.clockhourOfHalfday();
    fx = fields.halfdayOfDay;
    this.iHalfdayOfDay = fx !== null ? fx : super.halfdayOfDay();
    fx = fields.dayOfWeek;
    this.iDayOfWeek = fx !== null ? fx : super.dayOfWeek();
    fx = fields.dayOfMonth;
    this.iDayOfMonth = fx !== null ? fx : super.dayOfMonth();
    fx = fields.dayOfYear;
    this.iDayOfYear = fx !== null ? fx : super.dayOfYear();
    fx = fields.weekOfWeekyear;
    this.iWeekOfWeekyear = fx !== null ? fx : super.weekOfWeekyear();
    fx = fields.weekyear;
    this.iWeekyear = fx !== null ? fx : super.weekyear();
    fx = fields.weekyearOfCentury;
    this.iWeekyearOfCentury = fx !== null ? fx : super.weekyearOfCentury();
    fx = fields.monthOfYear;
    this.iMonthOfYear = fx !== null ? fx : super.monthOfYear();
    fx = fields.year;
    this.iYear = fx !== null ? fx : super.year();
    fx = fields.yearOfEra;
    this.iYearOfEra = fx !== null ? fx : super.yearOfEra();
    fx = fields.yearOfCentury;
    this.iYearOfCentury = fx !== null ? fx : super.yearOfCentury();
    fx = fields.centuryOfEra;
    this.iCenturyOfEra = fx !== null ? fx : super.centuryOfEra();
    fx = fields.era;
    this.iEra = fx !== null ? fx : super.era();
    const flags = this.iBase === null ? 0 : ((this.iHourOfDay === this.iBase.hourOfDay() && this.iMinuteOfHour === this.iBase.minuteOfHour() && this.iSecondOfMinute === this.iBase.secondOfMinute() && this.iMillisOfSecond === this.iBase.millisOfSecond() ? 1 : 0) | (this.iMillisOfDay === this.iBase.millisOfDay() ? 2 : 0) | (this.iYear === this.iBase.year() && this.iMonthOfYear === this.iBase.monthOfYear() && this.iDayOfMonth === this.iBase.dayOfMonth() ? 4 : 0));
    this.iBaseFlags = flags;
  }
}

// @port java:org.joda.time.chrono.AssembledChronology$Fields
// The fields a chronology is assembled from: copyFieldsFrom takes the base chronology's supported ones,
// then the subclass's assemble replaces or adds its own. Public static final in Java; package-private
// constructor.
export class AssembledChronology$Fields {
  static readonly $javaName: string = "org.joda.time.chrono.AssembledChronology$Fields";

  // @port java:org.joda.time.chrono.AssembledChronology$Fields#millis:Lorg/joda/time/DurationField;
  millis: DurationField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology$Fields#seconds:Lorg/joda/time/DurationField;
  seconds: DurationField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology$Fields#minutes:Lorg/joda/time/DurationField;
  minutes: DurationField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology$Fields#hours:Lorg/joda/time/DurationField;
  hours: DurationField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology$Fields#halfdays:Lorg/joda/time/DurationField;
  halfdays: DurationField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology$Fields#days:Lorg/joda/time/DurationField;
  days: DurationField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology$Fields#weeks:Lorg/joda/time/DurationField;
  weeks: DurationField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology$Fields#weekyears:Lorg/joda/time/DurationField;
  weekyears: DurationField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology$Fields#months:Lorg/joda/time/DurationField;
  months: DurationField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology$Fields#years:Lorg/joda/time/DurationField;
  years: DurationField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology$Fields#centuries:Lorg/joda/time/DurationField;
  centuries: DurationField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology$Fields#eras:Lorg/joda/time/DurationField;
  eras: DurationField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology$Fields#millisOfSecond:Lorg/joda/time/DateTimeField;
  millisOfSecond: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology$Fields#millisOfDay:Lorg/joda/time/DateTimeField;
  millisOfDay: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology$Fields#secondOfMinute:Lorg/joda/time/DateTimeField;
  secondOfMinute: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology$Fields#secondOfDay:Lorg/joda/time/DateTimeField;
  secondOfDay: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology$Fields#minuteOfHour:Lorg/joda/time/DateTimeField;
  minuteOfHour: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology$Fields#minuteOfDay:Lorg/joda/time/DateTimeField;
  minuteOfDay: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology$Fields#hourOfDay:Lorg/joda/time/DateTimeField;
  hourOfDay: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology$Fields#clockhourOfDay:Lorg/joda/time/DateTimeField;
  clockhourOfDay: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology$Fields#hourOfHalfday:Lorg/joda/time/DateTimeField;
  hourOfHalfday: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology$Fields#clockhourOfHalfday:Lorg/joda/time/DateTimeField;
  clockhourOfHalfday: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology$Fields#halfdayOfDay:Lorg/joda/time/DateTimeField;
  halfdayOfDay: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology$Fields#dayOfWeek:Lorg/joda/time/DateTimeField;
  dayOfWeek: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology$Fields#dayOfMonth:Lorg/joda/time/DateTimeField;
  dayOfMonth: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology$Fields#dayOfYear:Lorg/joda/time/DateTimeField;
  dayOfYear: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology$Fields#weekOfWeekyear:Lorg/joda/time/DateTimeField;
  weekOfWeekyear: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology$Fields#weekyear:Lorg/joda/time/DateTimeField;
  weekyear: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology$Fields#weekyearOfCentury:Lorg/joda/time/DateTimeField;
  weekyearOfCentury: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology$Fields#monthOfYear:Lorg/joda/time/DateTimeField;
  monthOfYear: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology$Fields#year:Lorg/joda/time/DateTimeField;
  year: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology$Fields#yearOfEra:Lorg/joda/time/DateTimeField;
  yearOfEra: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology$Fields#yearOfCentury:Lorg/joda/time/DateTimeField;
  yearOfCentury: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology$Fields#centuryOfEra:Lorg/joda/time/DateTimeField;
  centuryOfEra: DateTimeField | null = null;
  // @port java:org.joda.time.chrono.AssembledChronology$Fields#era:Lorg/joda/time/DateTimeField;
  era: DateTimeField | null = null;

  // @port java:org.joda.time.chrono.AssembledChronology$Fields#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
  }
  static new$(): AssembledChronology$Fields {
    const o = new AssembledChronology$Fields();
    o.init$();
    return o;
  }

  // @port java:org.joda.time.chrono.AssembledChronology$Fields#copyFieldsFrom(Lorg/joda/time/Chronology;)V
  copyFieldsFrom(chrono: Chronology): void {
    let f: DurationField | null;
    let fx: DateTimeField | null;
    if (AssembledChronology$Fields.isSupported$DurationField((f = chrono.millis()))) {
      this.millis = f;
    }
    if (AssembledChronology$Fields.isSupported$DurationField((f = chrono.seconds()))) {
      this.seconds = f;
    }
    if (AssembledChronology$Fields.isSupported$DurationField((f = chrono.minutes()))) {
      this.minutes = f;
    }
    if (AssembledChronology$Fields.isSupported$DurationField((f = chrono.hours()))) {
      this.hours = f;
    }
    if (AssembledChronology$Fields.isSupported$DurationField((f = chrono.halfdays()))) {
      this.halfdays = f;
    }
    if (AssembledChronology$Fields.isSupported$DurationField((f = chrono.days()))) {
      this.days = f;
    }
    if (AssembledChronology$Fields.isSupported$DurationField((f = chrono.weeks()))) {
      this.weeks = f;
    }
    if (AssembledChronology$Fields.isSupported$DurationField((f = chrono.weekyears()))) {
      this.weekyears = f;
    }
    if (AssembledChronology$Fields.isSupported$DurationField((f = chrono.months()))) {
      this.months = f;
    }
    if (AssembledChronology$Fields.isSupported$DurationField((f = chrono.years()))) {
      this.years = f;
    }
    if (AssembledChronology$Fields.isSupported$DurationField((f = chrono.centuries()))) {
      this.centuries = f;
    }
    // Dead in the original: no chronology of the slice has a supported eras() (oracle/golden/joda-chrono.json, the *-durations scenarios: isSupported() of eras is false in every chronology).
    /* node:coverage ignore next */
    if (AssembledChronology$Fields.isSupported$DurationField((f = chrono.eras()))) { this.eras = f; }
    if (AssembledChronology$Fields.isSupported$DateTimeField((fx = chrono.millisOfSecond()))) {
      this.millisOfSecond = fx;
    }
    if (AssembledChronology$Fields.isSupported$DateTimeField((fx = chrono.millisOfDay()))) {
      this.millisOfDay = fx;
    }
    if (AssembledChronology$Fields.isSupported$DateTimeField((fx = chrono.secondOfMinute()))) {
      this.secondOfMinute = fx;
    }
    if (AssembledChronology$Fields.isSupported$DateTimeField((fx = chrono.secondOfDay()))) {
      this.secondOfDay = fx;
    }
    if (AssembledChronology$Fields.isSupported$DateTimeField((fx = chrono.minuteOfHour()))) {
      this.minuteOfHour = fx;
    }
    if (AssembledChronology$Fields.isSupported$DateTimeField((fx = chrono.minuteOfDay()))) {
      this.minuteOfDay = fx;
    }
    if (AssembledChronology$Fields.isSupported$DateTimeField((fx = chrono.hourOfDay()))) {
      this.hourOfDay = fx;
    }
    if (AssembledChronology$Fields.isSupported$DateTimeField((fx = chrono.clockhourOfDay()))) {
      this.clockhourOfDay = fx;
    }
    if (AssembledChronology$Fields.isSupported$DateTimeField((fx = chrono.hourOfHalfday()))) {
      this.hourOfHalfday = fx;
    }
    if (AssembledChronology$Fields.isSupported$DateTimeField((fx = chrono.clockhourOfHalfday()))) {
      this.clockhourOfHalfday = fx;
    }
    if (AssembledChronology$Fields.isSupported$DateTimeField((fx = chrono.halfdayOfDay()))) {
      this.halfdayOfDay = fx;
    }
    if (AssembledChronology$Fields.isSupported$DateTimeField((fx = chrono.dayOfWeek()))) {
      this.dayOfWeek = fx;
    }
    if (AssembledChronology$Fields.isSupported$DateTimeField((fx = chrono.dayOfMonth()))) {
      this.dayOfMonth = fx;
    }
    if (AssembledChronology$Fields.isSupported$DateTimeField((fx = chrono.dayOfYear()))) {
      this.dayOfYear = fx;
    }
    if (AssembledChronology$Fields.isSupported$DateTimeField((fx = chrono.weekOfWeekyear()))) {
      this.weekOfWeekyear = fx;
    }
    if (AssembledChronology$Fields.isSupported$DateTimeField((fx = chrono.weekyear()))) {
      this.weekyear = fx;
    }
    if (AssembledChronology$Fields.isSupported$DateTimeField((fx = chrono.weekyearOfCentury()))) {
      this.weekyearOfCentury = fx;
    }
    if (AssembledChronology$Fields.isSupported$DateTimeField((fx = chrono.monthOfYear()))) {
      this.monthOfYear = fx;
    }
    if (AssembledChronology$Fields.isSupported$DateTimeField((fx = chrono.year()))) {
      this.year = fx;
    }
    if (AssembledChronology$Fields.isSupported$DateTimeField((fx = chrono.yearOfEra()))) {
      this.yearOfEra = fx;
    }
    if (AssembledChronology$Fields.isSupported$DateTimeField((fx = chrono.yearOfCentury()))) {
      this.yearOfCentury = fx;
    }
    if (AssembledChronology$Fields.isSupported$DateTimeField((fx = chrono.centuryOfEra()))) {
      this.centuryOfEra = fx;
    }
    if (AssembledChronology$Fields.isSupported$DateTimeField((fx = chrono.era()))) {
      this.era = fx;
    }
  }

  // @port java:org.joda.time.chrono.AssembledChronology$Fields#isSupported(Lorg/joda/time/DurationField;)Z
  private static isSupported$DurationField(field: DurationField | null): boolean {
    // Dead in the original: copyFieldsFrom passes a chronology getter's result, never null (AssembledChronology's getters fall back to BaseChronology's, which return the unsupported fields).
    /* node:coverage ignore next */
    return field === null ? false : field.isSupported();
  }

  // @port java:org.joda.time.chrono.AssembledChronology$Fields#isSupported(Lorg/joda/time/DateTimeField;)Z
  private static isSupported$DateTimeField(field: DateTimeField | null): boolean {
    // Dead in the original: copyFieldsFrom passes a chronology getter's result, never null (AssembledChronology's getters fall back to BaseChronology's, which return the unsupported fields).
    /* node:coverage ignore next */
    return field === null ? false : field.isSupported();
  }
}

registerClass(AssembledChronology);
registerClass(AssembledChronology$Fields);
