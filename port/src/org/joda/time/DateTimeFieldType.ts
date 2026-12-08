// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.DateTimeFieldType
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/DateTimeFieldType.java (Vineflower's text
// is the same). implements java.io.Serializable: a marker interface with no members.
//
// Only the members the Joda slice reaches are translated (docs/design/joda-slice.md): not
// isSupported(Chronology), nor StandardDateTimeFieldType's readResolve; the byte constants ERA..MILLIS_OF_SECOND
// are compile-time constants javac folded into their users (the literals 1..23 below).
//
// The abstract methods are the ones reached code calls through a DateTimeFieldType reference
// (translation-conventions.md section 4): getDurationType, getRangeDurationType and getField(Chronology),
// whose one implementation, StandardDateTimeFieldType.getField, switches over the Chronology's field
// accessors.
//
// The two classes form a cycle (the static initializer constructs the nested class, which extends the
// outer one). Both live in this module, so that is not a cycle of modules (translation-conventions.md
// section 4). getField calls DateTimeUtils, which puts the module in the Joda class cycle: it imports
// DateTimeUtils from the barrel (src/org/joda/time/cycle.ts), and is listed there itself. The static
// initializer reads only DurationFieldType's statics, which this module imports directly (DurationFieldType
// is outside the cycle), so the class stays eager: DurationFieldType registers, and re-initializes between
// scenarios, first.
import { registerClass } from "../../../java/classes.ts";
import { throwJava } from "../../../java/runtime.ts";
import { DurationFieldType } from "./DurationFieldType.ts";
import type { Chronology } from "./Chronology.ts";
import type { DateTimeField } from "./DateTimeField.ts";
import { DateTimeUtils } from "./cycle.ts";

export abstract class DateTimeFieldType {
  static readonly $javaName: string = "org.joda.time.DateTimeFieldType";

  // @port java:org.joda.time.DateTimeFieldType#ERA_TYPE:Lorg/joda/time/DateTimeFieldType;
  private static ERA_TYPE: DateTimeFieldType | null = null;
  // @port java:org.joda.time.DateTimeFieldType#YEAR_OF_ERA_TYPE:Lorg/joda/time/DateTimeFieldType;
  private static YEAR_OF_ERA_TYPE: DateTimeFieldType | null = null;
  // @port java:org.joda.time.DateTimeFieldType#CENTURY_OF_ERA_TYPE:Lorg/joda/time/DateTimeFieldType;
  private static CENTURY_OF_ERA_TYPE: DateTimeFieldType | null = null;
  // @port java:org.joda.time.DateTimeFieldType#YEAR_OF_CENTURY_TYPE:Lorg/joda/time/DateTimeFieldType;
  private static YEAR_OF_CENTURY_TYPE: DateTimeFieldType | null = null;
  // @port java:org.joda.time.DateTimeFieldType#YEAR_TYPE:Lorg/joda/time/DateTimeFieldType;
  private static YEAR_TYPE: DateTimeFieldType | null = null;
  // @port java:org.joda.time.DateTimeFieldType#DAY_OF_YEAR_TYPE:Lorg/joda/time/DateTimeFieldType;
  private static DAY_OF_YEAR_TYPE: DateTimeFieldType | null = null;
  // @port java:org.joda.time.DateTimeFieldType#MONTH_OF_YEAR_TYPE:Lorg/joda/time/DateTimeFieldType;
  private static MONTH_OF_YEAR_TYPE: DateTimeFieldType | null = null;
  // @port java:org.joda.time.DateTimeFieldType#DAY_OF_MONTH_TYPE:Lorg/joda/time/DateTimeFieldType;
  private static DAY_OF_MONTH_TYPE: DateTimeFieldType | null = null;
  // @port java:org.joda.time.DateTimeFieldType#WEEKYEAR_OF_CENTURY_TYPE:Lorg/joda/time/DateTimeFieldType;
  private static WEEKYEAR_OF_CENTURY_TYPE: DateTimeFieldType | null = null;
  // @port java:org.joda.time.DateTimeFieldType#WEEKYEAR_TYPE:Lorg/joda/time/DateTimeFieldType;
  private static WEEKYEAR_TYPE: DateTimeFieldType | null = null;
  // @port java:org.joda.time.DateTimeFieldType#WEEK_OF_WEEKYEAR_TYPE:Lorg/joda/time/DateTimeFieldType;
  private static WEEK_OF_WEEKYEAR_TYPE: DateTimeFieldType | null = null;
  // @port java:org.joda.time.DateTimeFieldType#DAY_OF_WEEK_TYPE:Lorg/joda/time/DateTimeFieldType;
  private static DAY_OF_WEEK_TYPE: DateTimeFieldType | null = null;
  // @port java:org.joda.time.DateTimeFieldType#HALFDAY_OF_DAY_TYPE:Lorg/joda/time/DateTimeFieldType;
  private static HALFDAY_OF_DAY_TYPE: DateTimeFieldType | null = null;
  // @port java:org.joda.time.DateTimeFieldType#HOUR_OF_HALFDAY_TYPE:Lorg/joda/time/DateTimeFieldType;
  private static HOUR_OF_HALFDAY_TYPE: DateTimeFieldType | null = null;
  // @port java:org.joda.time.DateTimeFieldType#CLOCKHOUR_OF_HALFDAY_TYPE:Lorg/joda/time/DateTimeFieldType;
  private static CLOCKHOUR_OF_HALFDAY_TYPE: DateTimeFieldType | null = null;
  // @port java:org.joda.time.DateTimeFieldType#CLOCKHOUR_OF_DAY_TYPE:Lorg/joda/time/DateTimeFieldType;
  private static CLOCKHOUR_OF_DAY_TYPE: DateTimeFieldType | null = null;
  // @port java:org.joda.time.DateTimeFieldType#HOUR_OF_DAY_TYPE:Lorg/joda/time/DateTimeFieldType;
  private static HOUR_OF_DAY_TYPE: DateTimeFieldType | null = null;
  // @port java:org.joda.time.DateTimeFieldType#MINUTE_OF_DAY_TYPE:Lorg/joda/time/DateTimeFieldType;
  private static MINUTE_OF_DAY_TYPE: DateTimeFieldType | null = null;
  // @port java:org.joda.time.DateTimeFieldType#MINUTE_OF_HOUR_TYPE:Lorg/joda/time/DateTimeFieldType;
  private static MINUTE_OF_HOUR_TYPE: DateTimeFieldType | null = null;
  // @port java:org.joda.time.DateTimeFieldType#SECOND_OF_DAY_TYPE:Lorg/joda/time/DateTimeFieldType;
  private static SECOND_OF_DAY_TYPE: DateTimeFieldType | null = null;
  // @port java:org.joda.time.DateTimeFieldType#SECOND_OF_MINUTE_TYPE:Lorg/joda/time/DateTimeFieldType;
  private static SECOND_OF_MINUTE_TYPE: DateTimeFieldType | null = null;
  // @port java:org.joda.time.DateTimeFieldType#MILLIS_OF_DAY_TYPE:Lorg/joda/time/DateTimeFieldType;
  private static MILLIS_OF_DAY_TYPE: DateTimeFieldType | null = null;
  // @port java:org.joda.time.DateTimeFieldType#MILLIS_OF_SECOND_TYPE:Lorg/joda/time/DateTimeFieldType;
  private static MILLIS_OF_SECOND_TYPE: DateTimeFieldType | null = null;

  // @port java:org.joda.time.DateTimeFieldType#iName:Ljava/lang/String;
  private iName: string | null = null;

  // @port java:org.joda.time.DateTimeFieldType#<clinit>()V
  static $clinit(): void {
    DateTimeFieldType.ERA_TYPE = DateTimeFieldType$StandardDateTimeFieldType.new$SBOO("era", 1, DurationFieldType.eras(), null);
    DateTimeFieldType.YEAR_OF_ERA_TYPE = DateTimeFieldType$StandardDateTimeFieldType.new$SBOO("yearOfEra", 2, DurationFieldType.years(), DurationFieldType.eras());
    DateTimeFieldType.CENTURY_OF_ERA_TYPE = DateTimeFieldType$StandardDateTimeFieldType.new$SBOO("centuryOfEra", 3, DurationFieldType.centuries(), DurationFieldType.eras());
    DateTimeFieldType.YEAR_OF_CENTURY_TYPE = DateTimeFieldType$StandardDateTimeFieldType.new$SBOO("yearOfCentury", 4, DurationFieldType.years(), DurationFieldType.centuries());
    DateTimeFieldType.YEAR_TYPE = DateTimeFieldType$StandardDateTimeFieldType.new$SBOO("year", 5, DurationFieldType.years(), null);
    DateTimeFieldType.DAY_OF_YEAR_TYPE = DateTimeFieldType$StandardDateTimeFieldType.new$SBOO("dayOfYear", 6, DurationFieldType.days(), DurationFieldType.years());
    DateTimeFieldType.MONTH_OF_YEAR_TYPE = DateTimeFieldType$StandardDateTimeFieldType.new$SBOO("monthOfYear", 7, DurationFieldType.months(), DurationFieldType.years());
    DateTimeFieldType.DAY_OF_MONTH_TYPE = DateTimeFieldType$StandardDateTimeFieldType.new$SBOO("dayOfMonth", 8, DurationFieldType.days(), DurationFieldType.months());
    DateTimeFieldType.WEEKYEAR_OF_CENTURY_TYPE = DateTimeFieldType$StandardDateTimeFieldType.new$SBOO("weekyearOfCentury", 9, DurationFieldType.weekyears(), DurationFieldType.centuries());
    DateTimeFieldType.WEEKYEAR_TYPE = DateTimeFieldType$StandardDateTimeFieldType.new$SBOO("weekyear", 10, DurationFieldType.weekyears(), null);
    DateTimeFieldType.WEEK_OF_WEEKYEAR_TYPE = DateTimeFieldType$StandardDateTimeFieldType.new$SBOO("weekOfWeekyear", 11, DurationFieldType.weeks(), DurationFieldType.weekyears());
    DateTimeFieldType.DAY_OF_WEEK_TYPE = DateTimeFieldType$StandardDateTimeFieldType.new$SBOO("dayOfWeek", 12, DurationFieldType.days(), DurationFieldType.weeks());
    DateTimeFieldType.HALFDAY_OF_DAY_TYPE = DateTimeFieldType$StandardDateTimeFieldType.new$SBOO("halfdayOfDay", 13, DurationFieldType.halfdays(), DurationFieldType.days());
    DateTimeFieldType.HOUR_OF_HALFDAY_TYPE = DateTimeFieldType$StandardDateTimeFieldType.new$SBOO("hourOfHalfday", 14, DurationFieldType.hours(), DurationFieldType.halfdays());
    DateTimeFieldType.CLOCKHOUR_OF_HALFDAY_TYPE = DateTimeFieldType$StandardDateTimeFieldType.new$SBOO("clockhourOfHalfday", 15, DurationFieldType.hours(), DurationFieldType.halfdays());
    DateTimeFieldType.CLOCKHOUR_OF_DAY_TYPE = DateTimeFieldType$StandardDateTimeFieldType.new$SBOO("clockhourOfDay", 16, DurationFieldType.hours(), DurationFieldType.days());
    DateTimeFieldType.HOUR_OF_DAY_TYPE = DateTimeFieldType$StandardDateTimeFieldType.new$SBOO("hourOfDay", 17, DurationFieldType.hours(), DurationFieldType.days());
    DateTimeFieldType.MINUTE_OF_DAY_TYPE = DateTimeFieldType$StandardDateTimeFieldType.new$SBOO("minuteOfDay", 18, DurationFieldType.minutes(), DurationFieldType.days());
    DateTimeFieldType.MINUTE_OF_HOUR_TYPE = DateTimeFieldType$StandardDateTimeFieldType.new$SBOO("minuteOfHour", 19, DurationFieldType.minutes(), DurationFieldType.hours());
    DateTimeFieldType.SECOND_OF_DAY_TYPE = DateTimeFieldType$StandardDateTimeFieldType.new$SBOO("secondOfDay", 20, DurationFieldType.seconds(), DurationFieldType.days());
    DateTimeFieldType.SECOND_OF_MINUTE_TYPE = DateTimeFieldType$StandardDateTimeFieldType.new$SBOO("secondOfMinute", 21, DurationFieldType.seconds(), DurationFieldType.minutes());
    DateTimeFieldType.MILLIS_OF_DAY_TYPE = DateTimeFieldType$StandardDateTimeFieldType.new$SBOO("millisOfDay", 22, DurationFieldType.millis(), DurationFieldType.days());
    DateTimeFieldType.MILLIS_OF_SECOND_TYPE = DateTimeFieldType$StandardDateTimeFieldType.new$SBOO("millisOfSecond", 23, DurationFieldType.millis(), DurationFieldType.seconds());
  }

  // @port java:org.joda.time.DateTimeFieldType#<init>(Ljava/lang/String;)V
  protected init$S(name: string | null): void {
    // super(): java.lang.Object
    this.iName = name;
  }

  // @port java:org.joda.time.DateTimeFieldType#millisOfSecond()Lorg/joda/time/DateTimeFieldType;
  static millisOfSecond(): DateTimeFieldType | null {
    return DateTimeFieldType.MILLIS_OF_SECOND_TYPE;
  }

  // @port java:org.joda.time.DateTimeFieldType#millisOfDay()Lorg/joda/time/DateTimeFieldType;
  static millisOfDay(): DateTimeFieldType | null {
    return DateTimeFieldType.MILLIS_OF_DAY_TYPE;
  }

  // @port java:org.joda.time.DateTimeFieldType#secondOfMinute()Lorg/joda/time/DateTimeFieldType;
  static secondOfMinute(): DateTimeFieldType | null {
    return DateTimeFieldType.SECOND_OF_MINUTE_TYPE;
  }

  // @port java:org.joda.time.DateTimeFieldType#secondOfDay()Lorg/joda/time/DateTimeFieldType;
  static secondOfDay(): DateTimeFieldType | null {
    return DateTimeFieldType.SECOND_OF_DAY_TYPE;
  }

  // @port java:org.joda.time.DateTimeFieldType#minuteOfHour()Lorg/joda/time/DateTimeFieldType;
  static minuteOfHour(): DateTimeFieldType | null {
    return DateTimeFieldType.MINUTE_OF_HOUR_TYPE;
  }

  // @port java:org.joda.time.DateTimeFieldType#minuteOfDay()Lorg/joda/time/DateTimeFieldType;
  static minuteOfDay(): DateTimeFieldType | null {
    return DateTimeFieldType.MINUTE_OF_DAY_TYPE;
  }

  // @port java:org.joda.time.DateTimeFieldType#hourOfDay()Lorg/joda/time/DateTimeFieldType;
  static hourOfDay(): DateTimeFieldType | null {
    return DateTimeFieldType.HOUR_OF_DAY_TYPE;
  }

  // @port java:org.joda.time.DateTimeFieldType#clockhourOfDay()Lorg/joda/time/DateTimeFieldType;
  static clockhourOfDay(): DateTimeFieldType | null {
    return DateTimeFieldType.CLOCKHOUR_OF_DAY_TYPE;
  }

  // @port java:org.joda.time.DateTimeFieldType#hourOfHalfday()Lorg/joda/time/DateTimeFieldType;
  static hourOfHalfday(): DateTimeFieldType | null {
    return DateTimeFieldType.HOUR_OF_HALFDAY_TYPE;
  }

  // @port java:org.joda.time.DateTimeFieldType#clockhourOfHalfday()Lorg/joda/time/DateTimeFieldType;
  static clockhourOfHalfday(): DateTimeFieldType | null {
    return DateTimeFieldType.CLOCKHOUR_OF_HALFDAY_TYPE;
  }

  // @port java:org.joda.time.DateTimeFieldType#halfdayOfDay()Lorg/joda/time/DateTimeFieldType;
  static halfdayOfDay(): DateTimeFieldType | null {
    return DateTimeFieldType.HALFDAY_OF_DAY_TYPE;
  }

  // @port java:org.joda.time.DateTimeFieldType#dayOfWeek()Lorg/joda/time/DateTimeFieldType;
  static dayOfWeek(): DateTimeFieldType | null {
    return DateTimeFieldType.DAY_OF_WEEK_TYPE;
  }

  // @port java:org.joda.time.DateTimeFieldType#dayOfMonth()Lorg/joda/time/DateTimeFieldType;
  static dayOfMonth(): DateTimeFieldType | null {
    return DateTimeFieldType.DAY_OF_MONTH_TYPE;
  }

  // @port java:org.joda.time.DateTimeFieldType#dayOfYear()Lorg/joda/time/DateTimeFieldType;
  static dayOfYear(): DateTimeFieldType | null {
    return DateTimeFieldType.DAY_OF_YEAR_TYPE;
  }

  // @port java:org.joda.time.DateTimeFieldType#weekOfWeekyear()Lorg/joda/time/DateTimeFieldType;
  static weekOfWeekyear(): DateTimeFieldType | null {
    return DateTimeFieldType.WEEK_OF_WEEKYEAR_TYPE;
  }

  // @port java:org.joda.time.DateTimeFieldType#weekyear()Lorg/joda/time/DateTimeFieldType;
  static weekyear(): DateTimeFieldType | null {
    return DateTimeFieldType.WEEKYEAR_TYPE;
  }

  // @port java:org.joda.time.DateTimeFieldType#weekyearOfCentury()Lorg/joda/time/DateTimeFieldType;
  static weekyearOfCentury(): DateTimeFieldType | null {
    return DateTimeFieldType.WEEKYEAR_OF_CENTURY_TYPE;
  }

  // @port java:org.joda.time.DateTimeFieldType#monthOfYear()Lorg/joda/time/DateTimeFieldType;
  static monthOfYear(): DateTimeFieldType | null {
    return DateTimeFieldType.MONTH_OF_YEAR_TYPE;
  }

  // @port java:org.joda.time.DateTimeFieldType#year()Lorg/joda/time/DateTimeFieldType;
  static year(): DateTimeFieldType | null {
    return DateTimeFieldType.YEAR_TYPE;
  }

  // @port java:org.joda.time.DateTimeFieldType#yearOfEra()Lorg/joda/time/DateTimeFieldType;
  static yearOfEra(): DateTimeFieldType | null {
    return DateTimeFieldType.YEAR_OF_ERA_TYPE;
  }

  // @port java:org.joda.time.DateTimeFieldType#yearOfCentury()Lorg/joda/time/DateTimeFieldType;
  static yearOfCentury(): DateTimeFieldType | null {
    return DateTimeFieldType.YEAR_OF_CENTURY_TYPE;
  }

  // @port java:org.joda.time.DateTimeFieldType#centuryOfEra()Lorg/joda/time/DateTimeFieldType;
  static centuryOfEra(): DateTimeFieldType | null {
    return DateTimeFieldType.CENTURY_OF_ERA_TYPE;
  }

  // @port java:org.joda.time.DateTimeFieldType#era()Lorg/joda/time/DateTimeFieldType;
  static era(): DateTimeFieldType | null {
    return DateTimeFieldType.ERA_TYPE;
  }

  // @port java:org.joda.time.DateTimeFieldType#getName()Ljava/lang/String;
  getName(): string | null {
    return this.iName;
  }

  abstract getDurationType(): DurationFieldType | null;
  abstract getRangeDurationType(): DurationFieldType | null;
  abstract getField(chronology: Chronology | null): DateTimeField | null;

  // @port java:org.joda.time.DateTimeFieldType#toString()Ljava/lang/String;
  // getName() is null only for a type built with a null name, and Joda 1.1 builds none: its only subclass is
  // constructed with the 23 literal names in $clinit. The cast records that; the result is unchanged.
  toString(): string {
    return this.getName() as string;
  }
}

// @port java:org.joda.time.DateTimeFieldType$StandardDateTimeFieldType
/** DateTimeFieldType.StandardDateTimeFieldType: private static, final in effect (no subclass). */
export class DateTimeFieldType$StandardDateTimeFieldType extends DateTimeFieldType {
  static override readonly $javaName: string = "org.joda.time.DateTimeFieldType$StandardDateTimeFieldType";

  // @port java:org.joda.time.DateTimeFieldType$StandardDateTimeFieldType#iOrdinal:B
  private iOrdinal: number = 0;
  // @port java:org.joda.time.DateTimeFieldType$StandardDateTimeFieldType#iUnitType:Lorg/joda/time/DurationFieldType;
  private iUnitType: DurationFieldType | null = null;
  // @port java:org.joda.time.DateTimeFieldType$StandardDateTimeFieldType#iRangeType:Lorg/joda/time/DurationFieldType;
  private iRangeType: DurationFieldType | null = null;

  // @port java:org.joda.time.DateTimeFieldType$StandardDateTimeFieldType#<init>(Ljava/lang/String;BLorg/joda/time/DurationFieldType;Lorg/joda/time/DurationFieldType;)V
  protected init$SBOO(name: string | null, ordinal: number, unitType: DurationFieldType | null, rangeType: DurationFieldType | null): void {
    super.init$S(name);
    this.iOrdinal = ordinal;
    this.iUnitType = unitType;
    this.iRangeType = rangeType;
  }
  static new$SBOO(name: string | null, ordinal: number, unitType: DurationFieldType | null, rangeType: DurationFieldType | null): DateTimeFieldType$StandardDateTimeFieldType {
    const o = new DateTimeFieldType$StandardDateTimeFieldType();
    o.init$SBOO(name, ordinal, unitType, rangeType);
    return o;
  }

  // @port java:org.joda.time.DateTimeFieldType$StandardDateTimeFieldType#getDurationType()Lorg/joda/time/DurationFieldType;
  override getDurationType(): DurationFieldType | null {
    return this.iUnitType;
  }

  // @port java:org.joda.time.DateTimeFieldType$StandardDateTimeFieldType#getRangeDurationType()Lorg/joda/time/DurationFieldType;
  override getRangeDurationType(): DurationFieldType | null {
    return this.iRangeType;
  }

  // @port java:org.joda.time.DateTimeFieldType$StandardDateTimeFieldType#getField(Lorg/joda/time/Chronology;)Lorg/joda/time/DateTimeField;
  override getField(chronology: Chronology | null): DateTimeField | null {
    chronology = DateTimeUtils.getChronology(chronology);
    switch (this.iOrdinal) {
      case 1: {
        return chronology!.era();
      }
      case 2: {
        return chronology!.yearOfEra();
      }
      case 3: {
        return chronology!.centuryOfEra();
      }
      case 4: {
        return chronology!.yearOfCentury();
      }
      case 5: {
        return chronology!.year();
      }
      case 6: {
        return chronology!.dayOfYear();
      }
      case 7: {
        return chronology!.monthOfYear();
      }
      case 8: {
        return chronology!.dayOfMonth();
      }
      case 9: {
        return chronology!.weekyearOfCentury();
      }
      case 10: {
        return chronology!.weekyear();
      }
      case 11: {
        return chronology!.weekOfWeekyear();
      }
      case 12: {
        return chronology!.dayOfWeek();
      }
      case 13: {
        return chronology!.halfdayOfDay();
      }
      case 14: {
        return chronology!.hourOfHalfday();
      }
      case 15: {
        return chronology!.clockhourOfHalfday();
      }
      case 16: {
        return chronology!.clockhourOfDay();
      }
      case 17: {
        return chronology!.hourOfDay();
      }
      case 18: {
        return chronology!.minuteOfDay();
      }
      case 19: {
        return chronology!.minuteOfHour();
      }
      case 20: {
        return chronology!.secondOfDay();
      }
      case 21: {
        return chronology!.secondOfMinute();
      }
      case 22: {
        return chronology!.millisOfDay();
      }
      case 23: {
        return chronology!.millisOfSecond();
      }
      // The throw after the switch, as its default: the same control flow.
      // Dead in the original: every StandardDateTimeFieldType is built in $clinit with one of the ordinals 1 to 23.
      /* node:coverage ignore next */
      default: throwJava("InternalError");
    }
  }
}

registerClass(DateTimeFieldType);
registerClass(DateTimeFieldType$StandardDateTimeFieldType);
