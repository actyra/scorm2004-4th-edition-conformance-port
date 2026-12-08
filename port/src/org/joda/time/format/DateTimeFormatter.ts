// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.format.DateTimeFormatter
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/format/DateTimeFormatter.java
// (Vineflower's text is the same).
//
// Only the members the Joda slice reaches are translated (docs/design/joda-slice.md): the two
// constructors, getPrinter, getParser, withChronology, print(ReadableInstant), printTo(StringBuffer,
// ReadableInstant) and the private printTo(StringBuffer, long, Chronology), parseMillis, parseDateTime, and
// the private checkPrinter, checkParser and selectChronology. Not isPrinter, isParser, withLocale,
// withOffsetParsed, withZone, withPivotYear, the getters of the settings, the Writer, long and
// ReadablePartial printing overloads, parseInto or parseMutableDateTime.
//
// Settings: the public constructor sets iLocale, iZone and iPivotYear to null and iOffsetParsed to false,
// and the private one is reached only from withChronology, which copies them. So in every formatter the
// slice can make they keep those values, and the branches on iZone and iOffsetParsed are exempted from
// coverage as dead in the original. Every formatter the original makes has both a printer and a parser
// (ISODateTimeFormat's and DateTimeZone's offset formatter: every element appended is a parser, and those
// printed, dateTime(), are printers), so the checkPrinter and checkParser throws are exempted too.
import { registerClass } from "../../../../java/classes.ts";
import type { JavaLocale } from "../../../../java/Locale.ts";
import { throwJava, toJavaLong } from "../../../../java/runtime.ts";
import { JavaStringBuffer } from "../../../../java/StringBuffer.ts";
import type { Chronology } from "../Chronology.ts";
import type { ReadableInstant } from "../ReadableInstant.ts";
import { DateTime, DateTimeParserBucket, DateTimeUtils, DateTimeZone } from "../cycle.ts";
import type { DateTimeParser } from "./DateTimeParser.ts";
import type { DateTimePrinter } from "./DateTimePrinter.ts";
import { FormatUtils } from "./FormatUtils.ts";

export class DateTimeFormatter {
  static readonly $javaName: string = "org.joda.time.format.DateTimeFormatter";

  // @port java:org.joda.time.format.DateTimeFormatter#iPrinter:Lorg/joda/time/format/DateTimePrinter;
  private iPrinter: DateTimePrinter | null = null;
  // @port java:org.joda.time.format.DateTimeFormatter#iParser:Lorg/joda/time/format/DateTimeParser;
  private iParser: DateTimeParser | null = null;
  // @port java:org.joda.time.format.DateTimeFormatter#iLocale:Ljava/util/Locale;
  private iLocale: JavaLocale | null = null;
  // @port java:org.joda.time.format.DateTimeFormatter#iOffsetParsed:Z
  private iOffsetParsed = false;
  // @port java:org.joda.time.format.DateTimeFormatter#iChrono:Lorg/joda/time/Chronology;
  private iChrono: Chronology | null = null;
  // @port java:org.joda.time.format.DateTimeFormatter#iZone:Lorg/joda/time/DateTimeZone;
  private iZone: DateTimeZone | null = null;
  // @port java:org.joda.time.format.DateTimeFormatter#iPivotYear:Ljava/lang/Integer;
  private iPivotYear: number | null = null;

  // @port java:org.joda.time.format.DateTimeFormatter#<init>(Lorg/joda/time/format/DateTimePrinter;Lorg/joda/time/format/DateTimeParser;)V
  protected init$OO(printer: DateTimePrinter | null, parser: DateTimeParser | null): void {
    // super(): java.lang.Object
    this.iPrinter = printer;
    this.iParser = parser;
    this.iLocale = null;
    this.iOffsetParsed = false;
    this.iChrono = null;
    this.iZone = null;
    this.iPivotYear = null;
  }
  static new$OO(printer: DateTimePrinter | null, parser: DateTimeParser | null): DateTimeFormatter {
    const o = new DateTimeFormatter();
    o.init$OO(printer, parser);
    return o;
  }

  // @port java:org.joda.time.format.DateTimeFormatter#<init>(Lorg/joda/time/format/DateTimePrinter;Lorg/joda/time/format/DateTimeParser;Ljava/util/Locale;ZLorg/joda/time/Chronology;Lorg/joda/time/DateTimeZone;Ljava/lang/Integer;)V
  protected init$OOOZOOO(printer: DateTimePrinter | null, parser: DateTimeParser | null, locale: JavaLocale | null, offsetParsed: boolean, chrono: Chronology | null, zone: DateTimeZone | null, pivotYear: number | null): void {
    // super(): java.lang.Object
    this.iPrinter = printer;
    this.iParser = parser;
    this.iLocale = locale;
    this.iOffsetParsed = offsetParsed;
    this.iChrono = chrono;
    this.iZone = zone;
    this.iPivotYear = pivotYear;
  }
  private static new$OOOZOOO(printer: DateTimePrinter | null, parser: DateTimeParser | null, locale: JavaLocale | null, offsetParsed: boolean, chrono: Chronology | null, zone: DateTimeZone | null, pivotYear: number | null): DateTimeFormatter {
    const o = new DateTimeFormatter();
    o.init$OOOZOOO(printer, parser, locale, offsetParsed, chrono, zone, pivotYear);
    return o;
  }

  // @port java:org.joda.time.format.DateTimeFormatter#getPrinter()Lorg/joda/time/format/DateTimePrinter;
  getPrinter(): DateTimePrinter | null {
    return this.iPrinter;
  }

  // @port java:org.joda.time.format.DateTimeFormatter#getParser()Lorg/joda/time/format/DateTimeParser;
  getParser(): DateTimeParser | null {
    return this.iParser;
  }

  // @port java:org.joda.time.format.DateTimeFormatter#withChronology(Lorg/joda/time/Chronology;)Lorg/joda/time/format/DateTimeFormatter;
  withChronology(chrono: Chronology | null): DateTimeFormatter {
    if (this.iChrono === chrono) {
      return this;
    }
    return DateTimeFormatter.new$OOOZOOO(this.iPrinter, this.iParser, this.iLocale, this.iOffsetParsed, chrono, this.iZone, this.iPivotYear);
  }

  // @port java:org.joda.time.format.DateTimeFormatter#printTo(Ljava/lang/StringBuffer;Lorg/joda/time/ReadableInstant;)V
  printTo$StringBufferReadableInstant(buf: JavaStringBuffer | null, instant: ReadableInstant | null): void {
    this.checkPrinter();
    const millis = DateTimeUtils.getInstantMillis(instant);
    const chrono = DateTimeUtils.getInstantChronology(instant);
    this.printTo$StringBufferJChronology(buf, millis, chrono);
  }

  // @port java:org.joda.time.format.DateTimeFormatter#print(Lorg/joda/time/ReadableInstant;)Ljava/lang/String;
  print$ReadableInstant(instant: ReadableInstant | null): string {
    this.checkPrinter();
    const buf = JavaStringBuffer.new$I(this.iPrinter!.estimatePrintedLength());
    this.printTo$StringBufferReadableInstant(buf, instant);
    return buf.toString();
  }

  // @port java:org.joda.time.format.DateTimeFormatter#printTo(Ljava/lang/StringBuffer;JLorg/joda/time/Chronology;)V
  private printTo$StringBufferJChronology(buf: JavaStringBuffer | null, instant: bigint, chrono: Chronology | null): void {
    chrono = this.selectChronology(chrono);
    const zone = chrono!.getZone();
    const offset = zone!.getOffset$J(instant);
    this.iPrinter!.printTo$StringBufferJChronologyIDateTimeZoneLocale(buf, toJavaLong(instant + BigInt(offset)), chrono!.withUTC(), offset, zone, this.iLocale);
  }

  // @port java:org.joda.time.format.DateTimeFormatter#checkPrinter()V
  private checkPrinter(): void {
    // Dead in the original: every formatter the original prints with (ISODateTimeFormat.dateTime()) has a printer (see the header).
    /* node:coverage ignore next */
    if (this.iPrinter === null) { throwJava("UnsupportedOperationException", "Printing not supported"); }
  }

  // @port java:org.joda.time.format.DateTimeFormatter#parseMillis(Ljava/lang/String;)J
  parseMillis(text: string | null): bigint {
    this.checkParser();
    const chrono = this.selectChronology(this.iChrono);
    const bucket = DateTimeParserBucket.new$JOOO(0n, chrono, this.iLocale, this.iPivotYear);
    let newPos = this.iParser!.parseInto(bucket, text, 0);
    if (newPos >= 0) {
      if (newPos >= text!.length) {
        return bucket.computeMillis$Z(true);
      }
    } else {
      newPos = ~newPos;
    }
    throwJava("IllegalArgumentException", FormatUtils.createErrorMessage(text, newPos));
  }

  // @port java:org.joda.time.format.DateTimeFormatter#parseDateTime(Ljava/lang/String;)Lorg/joda/time/DateTime;
  parseDateTime(text: string | null): DateTime {
    this.checkParser();
    let chrono = this.selectChronology(null);
    const bucket = DateTimeParserBucket.new$JOOO(0n, chrono, this.iLocale, this.iPivotYear);
    let newPos = this.iParser!.parseInto(bucket, text, 0);
    if (newPos >= 0) {
      if (newPos >= text!.length) {
        const millis = bucket.computeMillis$Z(true);
        // Dead in the original: iOffsetParsed is false in every formatter (see the header).
        /* node:coverage ignore next */
        if (this.iOffsetParsed && bucket.getZone() === null) { const parsedOffset = bucket.getOffset(); const parsedZone = DateTimeZone.forOffsetMillis(parsedOffset); chrono = chrono!.withZone(parsedZone); }
        return DateTime.new$JChronology(millis, chrono);
      }
    } else {
      newPos = ~newPos;
    }
    throwJava("IllegalArgumentException", FormatUtils.createErrorMessage(text, newPos));
  }

  // @port java:org.joda.time.format.DateTimeFormatter#checkParser()V
  private checkParser(): void {
    // Dead in the original: every formatter the original parses with (ISODateTimeFormat.dateTimeParser() and DateTimeZone's offset formatter) has a parser (see the header).
    /* node:coverage ignore next */
    if (this.iParser === null) { throwJava("UnsupportedOperationException", "Parsing not supported"); }
  }

  // @port java:org.joda.time.format.DateTimeFormatter#selectChronology(Lorg/joda/time/Chronology;)Lorg/joda/time/Chronology;
  private selectChronology(chrono: Chronology | null): Chronology | null {
    chrono = DateTimeUtils.getChronology(chrono);
    if (this.iChrono !== null) {
      chrono = this.iChrono;
    }
    // Dead in the original: iZone is null in every formatter (see the header).
    /* node:coverage ignore next */
    if (this.iZone !== null) { chrono = chrono!.withZone(this.iZone); }
    return chrono;
  }
}

registerClass(DateTimeFormatter);
