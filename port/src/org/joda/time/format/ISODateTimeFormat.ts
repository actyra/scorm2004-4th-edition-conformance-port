// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.format.ISODateTimeFormat
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/format/ISODateTimeFormat.java
// (Vineflower's text is the same).
//
// Only the members the Joda slice reaches are translated (docs/design/joda-slice.md): dateTimeParser and
// what it builds (dateElementParser, timeElementParser and the element formatters), and dateTime and what it
// builds (date, yearMonthDay, tTime, time, hourMinuteSecondMillis), with the static fields that cache them.
// Not the protected constructor, forFields and its helpers, or the other formatters.
//
// Each formatter is built on first use and cached in a static field. The class has no static initializer,
// so the fields start at null; the untagged $clinit below restores that, as a fresh class loader would, so
// that reinitializeClasses() drops the cached formatters (translation-conventions.md section 3). Lazy
// ($lazyInit), as every class of the Joda cycle with a $clinit is (test/joda-cycle-barrel.test.ts): each
// static method starts with initClass.
import { initClass, registerClass } from "../../../../java/classes.ts";
import { DateTimeFormatterBuilder } from "../cycle.ts";
import type { DateTimeFormatter } from "../cycle.ts";
import type { DateTimeParser } from "./DateTimeParser.ts";

export class ISODateTimeFormat {
  static readonly $javaName: string = "org.joda.time.format.ISODateTimeFormat";
  static readonly $lazyInit = true;

  // @port java:org.joda.time.format.ISODateTimeFormat#ye:Lorg/joda/time/format/DateTimeFormatter;
  private static ye: DateTimeFormatter | null = null;
  // @port java:org.joda.time.format.ISODateTimeFormat#mye:Lorg/joda/time/format/DateTimeFormatter;
  private static mye: DateTimeFormatter | null = null;
  // @port java:org.joda.time.format.ISODateTimeFormat#dme:Lorg/joda/time/format/DateTimeFormatter;
  private static dme: DateTimeFormatter | null = null;
  // @port java:org.joda.time.format.ISODateTimeFormat#we:Lorg/joda/time/format/DateTimeFormatter;
  private static we: DateTimeFormatter | null = null;
  // @port java:org.joda.time.format.ISODateTimeFormat#wwe:Lorg/joda/time/format/DateTimeFormatter;
  private static wwe: DateTimeFormatter | null = null;
  // @port java:org.joda.time.format.ISODateTimeFormat#dwe:Lorg/joda/time/format/DateTimeFormatter;
  private static dwe: DateTimeFormatter | null = null;
  // @port java:org.joda.time.format.ISODateTimeFormat#dye:Lorg/joda/time/format/DateTimeFormatter;
  private static dye: DateTimeFormatter | null = null;
  // @port java:org.joda.time.format.ISODateTimeFormat#hde:Lorg/joda/time/format/DateTimeFormatter;
  private static hde: DateTimeFormatter | null = null;
  // @port java:org.joda.time.format.ISODateTimeFormat#mhe:Lorg/joda/time/format/DateTimeFormatter;
  private static mhe: DateTimeFormatter | null = null;
  // @port java:org.joda.time.format.ISODateTimeFormat#sme:Lorg/joda/time/format/DateTimeFormatter;
  private static sme: DateTimeFormatter | null = null;
  // @port java:org.joda.time.format.ISODateTimeFormat#lse:Lorg/joda/time/format/DateTimeFormatter;
  private static lse: DateTimeFormatter | null = null;
  // @port java:org.joda.time.format.ISODateTimeFormat#ze:Lorg/joda/time/format/DateTimeFormatter;
  private static ze: DateTimeFormatter | null = null;
  // @port java:org.joda.time.format.ISODateTimeFormat#lte:Lorg/joda/time/format/DateTimeFormatter;
  private static lte: DateTimeFormatter | null = null;
  // @port java:org.joda.time.format.ISODateTimeFormat#ymd:Lorg/joda/time/format/DateTimeFormatter;
  private static ymd: DateTimeFormatter | null = null;
  // @port java:org.joda.time.format.ISODateTimeFormat#hmsl:Lorg/joda/time/format/DateTimeFormatter;
  private static hmsl: DateTimeFormatter | null = null;
  // @port java:org.joda.time.format.ISODateTimeFormat#t:Lorg/joda/time/format/DateTimeFormatter;
  private static t: DateTimeFormatter | null = null;
  // @port java:org.joda.time.format.ISODateTimeFormat#tt:Lorg/joda/time/format/DateTimeFormatter;
  private static tt: DateTimeFormatter | null = null;
  // @port java:org.joda.time.format.ISODateTimeFormat#dt:Lorg/joda/time/format/DateTimeFormatter;
  private static dt: DateTimeFormatter | null = null;
  // @port java:org.joda.time.format.ISODateTimeFormat#dpe:Lorg/joda/time/format/DateTimeFormatter;
  private static dpe: DateTimeFormatter | null = null;
  // @port java:org.joda.time.format.ISODateTimeFormat#tpe:Lorg/joda/time/format/DateTimeFormatter;
  private static tpe: DateTimeFormatter | null = null;
  // @port java:org.joda.time.format.ISODateTimeFormat#dtp:Lorg/joda/time/format/DateTimeFormatter;
  private static dtp: DateTimeFormatter | null = null;

  // No @port tag: the class file has no <clinit>. Every static starts at its JVM default, as in a fresh
  // class loader.
  static $clinit(): void {
    ISODateTimeFormat.ye = null;
    ISODateTimeFormat.mye = null;
    ISODateTimeFormat.dme = null;
    ISODateTimeFormat.we = null;
    ISODateTimeFormat.wwe = null;
    ISODateTimeFormat.dwe = null;
    ISODateTimeFormat.dye = null;
    ISODateTimeFormat.hde = null;
    ISODateTimeFormat.mhe = null;
    ISODateTimeFormat.sme = null;
    ISODateTimeFormat.lse = null;
    ISODateTimeFormat.ze = null;
    ISODateTimeFormat.lte = null;
    ISODateTimeFormat.ymd = null;
    ISODateTimeFormat.hmsl = null;
    ISODateTimeFormat.t = null;
    ISODateTimeFormat.tt = null;
    ISODateTimeFormat.dt = null;
    ISODateTimeFormat.dpe = null;
    ISODateTimeFormat.tpe = null;
    ISODateTimeFormat.dtp = null;
  }

  // @port java:org.joda.time.format.ISODateTimeFormat#dateElementParser()Lorg/joda/time/format/DateTimeFormatter;
  static dateElementParser(): DateTimeFormatter {
    initClass(ISODateTimeFormat);
    if (ISODateTimeFormat.dpe === null) {
      ISODateTimeFormat.dpe = DateTimeFormatterBuilder.new$().append$OAO(null, [
        DateTimeFormatterBuilder.new$().append$DateTimeFormatter(ISODateTimeFormat.yearElement()).appendOptional(DateTimeFormatterBuilder.new$().append$DateTimeFormatter(ISODateTimeFormat.monthElement()).appendOptional(ISODateTimeFormat.dayOfMonthElement().getParser()).toParser()).toParser(),
        DateTimeFormatterBuilder.new$().append$DateTimeFormatter(ISODateTimeFormat.weekyearElement()).append$DateTimeFormatter(ISODateTimeFormat.weekElement()).appendOptional(ISODateTimeFormat.dayOfWeekElement().getParser()).toParser(),
        DateTimeFormatterBuilder.new$().append$DateTimeFormatter(ISODateTimeFormat.yearElement()).append$DateTimeFormatter(ISODateTimeFormat.dayOfYearElement()).toParser(),
      ]).toFormatter();
    }
    return ISODateTimeFormat.dpe;
  }

  // @port java:org.joda.time.format.ISODateTimeFormat#timeElementParser()Lorg/joda/time/format/DateTimeFormatter;
  static timeElementParser(): DateTimeFormatter {
    initClass(ISODateTimeFormat);
    if (ISODateTimeFormat.tpe === null) {
      const decimalPoint: DateTimeParser = DateTimeFormatterBuilder.new$().append$OAO(null, [
        DateTimeFormatterBuilder.new$().appendLiteral$C(46).toParser(),
        DateTimeFormatterBuilder.new$().appendLiteral$C(44).toParser(),
      ]).toParser();
      ISODateTimeFormat.tpe = DateTimeFormatterBuilder.new$().append$DateTimeFormatter(ISODateTimeFormat.hourElement()).append$OAO(null, [
        DateTimeFormatterBuilder.new$().append$DateTimeFormatter(ISODateTimeFormat.minuteElement()).append$OAO(null, [
          DateTimeFormatterBuilder.new$().append$DateTimeFormatter(ISODateTimeFormat.secondElement()).appendOptional(DateTimeFormatterBuilder.new$().append$DateTimeParser(decimalPoint).appendFractionOfSecond(1, 9).toParser()).toParser(),
          DateTimeFormatterBuilder.new$().append$DateTimeParser(decimalPoint).appendFractionOfMinute(1, 9).toParser(),
          null,
        ]).toParser(),
        DateTimeFormatterBuilder.new$().append$DateTimeParser(decimalPoint).appendFractionOfHour(1, 9).toParser(),
        null,
      ]).toFormatter();
    }
    return ISODateTimeFormat.tpe;
  }

  // @port java:org.joda.time.format.ISODateTimeFormat#dateTimeParser()Lorg/joda/time/format/DateTimeFormatter;
  static dateTimeParser(): DateTimeFormatter {
    initClass(ISODateTimeFormat);
    if (ISODateTimeFormat.dtp === null) {
      const time: DateTimeParser = DateTimeFormatterBuilder.new$().appendLiteral$C(84).append$DateTimeFormatter(ISODateTimeFormat.timeElementParser()).appendOptional(ISODateTimeFormat.offsetElement().getParser()).toParser();
      ISODateTimeFormat.dtp = DateTimeFormatterBuilder.new$().append$OAO(null, [
        time,
        DateTimeFormatterBuilder.new$().append$DateTimeFormatter(ISODateTimeFormat.dateElementParser()).append$OAO(null, [
          time,
          DateTimeFormatterBuilder.new$().appendLiteral$C(84).append$DateTimeFormatter(ISODateTimeFormat.offsetElement()).toParser(),
          null,
        ]).toParser(),
      ]).toFormatter();
    }
    return ISODateTimeFormat.dtp;
  }

  // @port java:org.joda.time.format.ISODateTimeFormat#date()Lorg/joda/time/format/DateTimeFormatter;
  static date(): DateTimeFormatter {
    initClass(ISODateTimeFormat);
    return ISODateTimeFormat.yearMonthDay();
  }

  // @port java:org.joda.time.format.ISODateTimeFormat#time()Lorg/joda/time/format/DateTimeFormatter;
  static time$(): DateTimeFormatter {
    initClass(ISODateTimeFormat);
    if (ISODateTimeFormat.t === null) {
      ISODateTimeFormat.t = DateTimeFormatterBuilder.new$().append$DateTimeFormatter(ISODateTimeFormat.hourMinuteSecondMillis()).append$DateTimeFormatter(ISODateTimeFormat.offsetElement()).toFormatter();
    }
    return ISODateTimeFormat.t;
  }

  // @port java:org.joda.time.format.ISODateTimeFormat#tTime()Lorg/joda/time/format/DateTimeFormatter;
  static tTime(): DateTimeFormatter {
    initClass(ISODateTimeFormat);
    if (ISODateTimeFormat.tt === null) {
      ISODateTimeFormat.tt = DateTimeFormatterBuilder.new$().append$DateTimeFormatter(ISODateTimeFormat.literalTElement()).append$DateTimeFormatter(ISODateTimeFormat.time$()).toFormatter();
    }
    return ISODateTimeFormat.tt;
  }

  // @port java:org.joda.time.format.ISODateTimeFormat#dateTime()Lorg/joda/time/format/DateTimeFormatter;
  static dateTime(): DateTimeFormatter {
    initClass(ISODateTimeFormat);
    if (ISODateTimeFormat.dt === null) {
      ISODateTimeFormat.dt = DateTimeFormatterBuilder.new$().append$DateTimeFormatter(ISODateTimeFormat.date()).append$DateTimeFormatter(ISODateTimeFormat.tTime()).toFormatter();
    }
    return ISODateTimeFormat.dt;
  }

  // @port java:org.joda.time.format.ISODateTimeFormat#yearMonthDay()Lorg/joda/time/format/DateTimeFormatter;
  static yearMonthDay(): DateTimeFormatter {
    initClass(ISODateTimeFormat);
    if (ISODateTimeFormat.ymd === null) {
      ISODateTimeFormat.ymd = DateTimeFormatterBuilder.new$().append$DateTimeFormatter(ISODateTimeFormat.yearElement()).append$DateTimeFormatter(ISODateTimeFormat.monthElement()).append$DateTimeFormatter(ISODateTimeFormat.dayOfMonthElement()).toFormatter();
    }
    return ISODateTimeFormat.ymd;
  }

  // @port java:org.joda.time.format.ISODateTimeFormat#hourMinuteSecondMillis()Lorg/joda/time/format/DateTimeFormatter;
  static hourMinuteSecondMillis(): DateTimeFormatter {
    initClass(ISODateTimeFormat);
    if (ISODateTimeFormat.hmsl === null) {
      ISODateTimeFormat.hmsl = DateTimeFormatterBuilder.new$().append$DateTimeFormatter(ISODateTimeFormat.hourElement()).append$DateTimeFormatter(ISODateTimeFormat.minuteElement()).append$DateTimeFormatter(ISODateTimeFormat.secondElement()).append$DateTimeFormatter(ISODateTimeFormat.millisElement()).toFormatter();
    }
    return ISODateTimeFormat.hmsl;
  }

  // @port java:org.joda.time.format.ISODateTimeFormat#yearElement()Lorg/joda/time/format/DateTimeFormatter;
  private static yearElement(): DateTimeFormatter {
    initClass(ISODateTimeFormat);
    if (ISODateTimeFormat.ye === null) {
      ISODateTimeFormat.ye = DateTimeFormatterBuilder.new$().appendYear(4, 9).toFormatter();
    }
    return ISODateTimeFormat.ye;
  }

  // @port java:org.joda.time.format.ISODateTimeFormat#monthElement()Lorg/joda/time/format/DateTimeFormatter;
  private static monthElement(): DateTimeFormatter {
    initClass(ISODateTimeFormat);
    if (ISODateTimeFormat.mye === null) {
      ISODateTimeFormat.mye = DateTimeFormatterBuilder.new$().appendLiteral$C(45).appendMonthOfYear(2).toFormatter();
    }
    return ISODateTimeFormat.mye;
  }

  // @port java:org.joda.time.format.ISODateTimeFormat#dayOfMonthElement()Lorg/joda/time/format/DateTimeFormatter;
  private static dayOfMonthElement(): DateTimeFormatter {
    initClass(ISODateTimeFormat);
    if (ISODateTimeFormat.dme === null) {
      ISODateTimeFormat.dme = DateTimeFormatterBuilder.new$().appendLiteral$C(45).appendDayOfMonth(2).toFormatter();
    }
    return ISODateTimeFormat.dme;
  }

  // @port java:org.joda.time.format.ISODateTimeFormat#weekyearElement()Lorg/joda/time/format/DateTimeFormatter;
  private static weekyearElement(): DateTimeFormatter {
    initClass(ISODateTimeFormat);
    if (ISODateTimeFormat.we === null) {
      ISODateTimeFormat.we = DateTimeFormatterBuilder.new$().appendWeekyear(4, 9).toFormatter();
    }
    return ISODateTimeFormat.we;
  }

  // @port java:org.joda.time.format.ISODateTimeFormat#weekElement()Lorg/joda/time/format/DateTimeFormatter;
  private static weekElement(): DateTimeFormatter {
    initClass(ISODateTimeFormat);
    if (ISODateTimeFormat.wwe === null) {
      ISODateTimeFormat.wwe = DateTimeFormatterBuilder.new$().appendLiteral$S("-W").appendWeekOfWeekyear(2).toFormatter();
    }
    return ISODateTimeFormat.wwe;
  }

  // @port java:org.joda.time.format.ISODateTimeFormat#dayOfWeekElement()Lorg/joda/time/format/DateTimeFormatter;
  private static dayOfWeekElement(): DateTimeFormatter {
    initClass(ISODateTimeFormat);
    if (ISODateTimeFormat.dwe === null) {
      ISODateTimeFormat.dwe = DateTimeFormatterBuilder.new$().appendLiteral$C(45).appendDayOfWeek(1).toFormatter();
    }
    return ISODateTimeFormat.dwe;
  }

  // @port java:org.joda.time.format.ISODateTimeFormat#dayOfYearElement()Lorg/joda/time/format/DateTimeFormatter;
  private static dayOfYearElement(): DateTimeFormatter {
    initClass(ISODateTimeFormat);
    if (ISODateTimeFormat.dye === null) {
      ISODateTimeFormat.dye = DateTimeFormatterBuilder.new$().appendLiteral$C(45).appendDayOfYear(3).toFormatter();
    }
    return ISODateTimeFormat.dye;
  }

  // @port java:org.joda.time.format.ISODateTimeFormat#literalTElement()Lorg/joda/time/format/DateTimeFormatter;
  private static literalTElement(): DateTimeFormatter {
    initClass(ISODateTimeFormat);
    if (ISODateTimeFormat.lte === null) {
      ISODateTimeFormat.lte = DateTimeFormatterBuilder.new$().appendLiteral$C(84).toFormatter();
    }
    return ISODateTimeFormat.lte;
  }

  // @port java:org.joda.time.format.ISODateTimeFormat#hourElement()Lorg/joda/time/format/DateTimeFormatter;
  private static hourElement(): DateTimeFormatter {
    initClass(ISODateTimeFormat);
    if (ISODateTimeFormat.hde === null) {
      ISODateTimeFormat.hde = DateTimeFormatterBuilder.new$().appendHourOfDay(2).toFormatter();
    }
    return ISODateTimeFormat.hde;
  }

  // @port java:org.joda.time.format.ISODateTimeFormat#minuteElement()Lorg/joda/time/format/DateTimeFormatter;
  private static minuteElement(): DateTimeFormatter {
    initClass(ISODateTimeFormat);
    if (ISODateTimeFormat.mhe === null) {
      ISODateTimeFormat.mhe = DateTimeFormatterBuilder.new$().appendLiteral$C(58).appendMinuteOfHour(2).toFormatter();
    }
    return ISODateTimeFormat.mhe;
  }

  // @port java:org.joda.time.format.ISODateTimeFormat#secondElement()Lorg/joda/time/format/DateTimeFormatter;
  private static secondElement(): DateTimeFormatter {
    initClass(ISODateTimeFormat);
    if (ISODateTimeFormat.sme === null) {
      ISODateTimeFormat.sme = DateTimeFormatterBuilder.new$().appendLiteral$C(58).appendSecondOfMinute(2).toFormatter();
    }
    return ISODateTimeFormat.sme;
  }

  // @port java:org.joda.time.format.ISODateTimeFormat#millisElement()Lorg/joda/time/format/DateTimeFormatter;
  private static millisElement(): DateTimeFormatter {
    initClass(ISODateTimeFormat);
    if (ISODateTimeFormat.lse === null) {
      ISODateTimeFormat.lse = DateTimeFormatterBuilder.new$().appendLiteral$C(46).appendMillisOfSecond(3).toFormatter();
    }
    return ISODateTimeFormat.lse;
  }

  // @port java:org.joda.time.format.ISODateTimeFormat#offsetElement()Lorg/joda/time/format/DateTimeFormatter;
  private static offsetElement(): DateTimeFormatter {
    initClass(ISODateTimeFormat);
    if (ISODateTimeFormat.ze === null) {
      ISODateTimeFormat.ze = DateTimeFormatterBuilder.new$().appendTimeZoneOffset("Z", true, 2, 4).toFormatter();
    }
    return ISODateTimeFormat.ze;
  }
}

registerClass(ISODateTimeFormat);
