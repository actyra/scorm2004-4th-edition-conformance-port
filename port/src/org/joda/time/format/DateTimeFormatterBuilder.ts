// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.format.DateTimeFormatterBuilder
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/format/DateTimeFormatterBuilder.java, with
// its nested classes Composite, TimeZoneOffset, Fraction, CharacterLiteral, NumberFormatter (and its
// subclasses PaddedNumber and UnpaddedNumber), StringLiteral and MatchingParser. Vineflower's text is the
// same except in two methods, which follow Vineflower: Fraction.printTo(StringBuffer, Writer, long,
// Chronology), which CFR could not structure ("Unable to fully structure code", `** GOTO lbl20`), and the
// part of TimeZoneOffset.parseInto after the zero-offset text, which CFR writes as five nested labeled
// blocks (block24 to block28) and Vineflower as three labeled ifs (label121, label106, label93, kept here);
// the two read the same branch for branch. The MatchingParser constructor keeps Joda 1.1's slip that both
// decompilers show: the larger estimate is assigned to `len`, not `est` (Vineflower prints the empty
// statement that is left), so iParsedLengthEstimate is always 0.
//
// Only the members the Joda slice reaches are translated (docs/design/joda-slice.md): of the builder,
// toFormatter, toParser, append(DateTimeFormatter), append(DateTimeParser), append(DateTimePrinter,
// DateTimeParser[]), appendOptional, both append0, appendLiteral, appendDecimal, appendSignedDecimal,
// appendFraction and its second, minute and hour forms, the numeric field appenders ISODateTimeFormat uses,
// appendTimeZoneOffset, getFormatter, isPrinter, isParser, checkParser, checkPrinter, appendUnknownString and
// printUnknownString. Of the nested classes, the members listed in ledger/joda-slice.json: no Writer or
// ReadablePartial printTo (except Fraction's shared printTo(StringBuffer, Writer, long, Chronology)), and not
// TimeZoneName, TextField or TwoDigitYear.
//
// Interfaces at run time: `x instanceof DateTimePrinter` and `x instanceof DateTimeParser` have no TypeScript
// form (src/org/joda/time/format/DateTimePrinter.ts, DateTimeParser.ts). In the slice every class that
// implements DateTimePrinter also implements DateTimeParser, and the one class that implements only
// DateTimeParser is MatchingParser (ledger/joda-slice.json). So for a value Java's static types make a
// DateTimePrinter or a DateTimeParser (a printer slot or a parser slot of iElementPairs), instanceof is
// `!== null`; for getFormatter's result, which is never null, `instanceof DateTimeParser` is always true and
// `instanceof DateTimePrinter` is `!(f instanceof MatchingParser)`.
//
// Casts: `(DateTimePrinter) f` and `(DateTimeParser) f` in toFormatter and toParser follow isPrinter and
// isParser; `(Composite)` follows instanceof Composite; `(DateTimePrinter) printerList.get(i)` and
// `(DateTimeParser) parserList.get(i)` in Composite's constructor read lists that decompose fills with
// printer-slot and parser-slot values only.
//
// java.io.Writer: the slice reaches printTo(StringBuffer, Writer, long, Chronology) and printUnknownString
// only with a null Writer (src/java/io.ts, JavaWriter).
//
// Branches dead in the original Test Suite are exempted from coverage, each with its reason. In the
// original, builders are made only by ISODateTimeFormat (src/org/joda/time/format/ISODateTimeFormat.ts) and
// DateTimeZone.offsetFormatter, so the builder's arguments are the literals written there: append(printer,
// parsers) always gets a null printer and an array of two or three parsers whose only null is the last;
// appendDecimal gets minimum digits of 1, 2 or 3 with an equal maximum, appendSignedDecimal (appendYear,
// appendWeekyear) 4 and 9, appendFraction 1 and 9, appendLiteral(String) "-W", and appendTimeZoneOffset
// (null or "Z", true, 2, 4). Every formatter and parser built that way can parse, and a Composite reaches
// printTo or parseInto only as the printer or parser it was checked to be (isPrinter, isParser) or flattened
// into another Composite by decompose.
import { registerClass } from "../../../../java/classes.ts";
import { javaCharToLowerCase, javaCharToUpperCase, javaRegionMatches } from "../../../../java/casing.ts";
import { JavaArrayList } from "../../../../java/collections.ts";
import type { JavaWriter } from "../../../../java/io.ts";
import type { JavaLocale } from "../../../../java/Locale.ts";
import { aset, at, caught, javaCharAt, javaLongDiv, javaLongToInt, javaSubstring, parseJavaInt, throwJava, toJavaLong } from "../../../../java/runtime.ts";
import type { JavaStringBuffer } from "../../../../java/StringBuffer.ts";
import type { Chronology } from "../Chronology.ts";
import type { DateTimeField } from "../DateTimeField.ts";
import { DateTimeFieldType, DateTimeFormatter, MillisDurationField, PreciseDateTimeField } from "../cycle.ts";
import type { DateTimeParserBucket, DateTimeZone } from "../cycle.ts";
import type { DateTimeParser } from "./DateTimeParser.ts";
import type { DateTimePrinter } from "./DateTimePrinter.ts";
import { FormatUtils } from "./FormatUtils.ts";

export class DateTimeFormatterBuilder {
  static readonly $javaName: string = "org.joda.time.format.DateTimeFormatterBuilder";

  // @port java:org.joda.time.format.DateTimeFormatterBuilder#iElementPairs:Ljava/util/ArrayList;
  private iElementPairs: JavaArrayList<unknown> | null = null;
  // @port java:org.joda.time.format.DateTimeFormatterBuilder#iFormatter:Ljava/lang/Object;
  private iFormatter: unknown = null;

  // @port java:org.joda.time.format.DateTimeFormatterBuilder#<init>()V
  protected init$(): void {
    // super(): java.lang.Object; then the field initializer.
    this.iElementPairs = JavaArrayList.new$<unknown>();
  }
  static new$(): DateTimeFormatterBuilder {
    const o = new DateTimeFormatterBuilder();
    o.init$();
    return o;
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder#toFormatter()Lorg/joda/time/format/DateTimeFormatter;
  toFormatter(): DateTimeFormatter {
    const f = this.getFormatter();
    let printer: DateTimePrinter | null = null;
    if (this.isPrinter(f)) {
      printer = f as DateTimePrinter;
    }
    let parser: DateTimeParser | null = null;
    if (this.isParser(f)) {
      parser = f as DateTimeParser;
    }
    // Dead in the original: every builder the original turns into a formatter can parse (see the header), so parser is not null.
    /* node:coverage ignore next */
    if (printer === null && parser === null) { throwJava("UnsupportedOperationException", "Both printing and parsing not supported"); }
    return DateTimeFormatter.new$OO(printer, parser);
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder#toParser()Lorg/joda/time/format/DateTimeParser;
  toParser(): DateTimeParser {
    const f = this.getFormatter();
    // Dead in the original: every builder the original turns into a parser can parse (see the header).
    /* node:coverage ignore next */
    if (!this.isParser(f)) { throwJava("UnsupportedOperationException", "Parsing is not supported"); }
    return f as DateTimeParser;
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder#append(Lorg/joda/time/format/DateTimeFormatter;)Lorg/joda/time/format/DateTimeFormatterBuilder;
  append$DateTimeFormatter(formatter: DateTimeFormatter | null): DateTimeFormatterBuilder {
    // Dead in the original: ISODateTimeFormat, the only caller, passes the formatters its own methods return, never null.
    /* node:coverage ignore next */
    if (formatter === null) { throwJava("IllegalArgumentException", "No formatter supplied"); }
    return this.append0$OO(formatter!.getPrinter(), formatter!.getParser());
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder#append(Lorg/joda/time/format/DateTimeParser;)Lorg/joda/time/format/DateTimeFormatterBuilder;
  append$DateTimeParser(parser: DateTimeParser | null): DateTimeFormatterBuilder {
    this.checkParser(parser);
    return this.append0$OO(null, parser);
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder#append(Lorg/joda/time/format/DateTimePrinter;[Lorg/joda/time/format/DateTimeParser;)Lorg/joda/time/format/DateTimeFormatterBuilder;
  append$OAO(printer: DateTimePrinter | null, parsers: (DateTimeParser | null)[] | null): DateTimeFormatterBuilder {
    // Dead in the original: ISODateTimeFormat, the only caller, always passes a null printer.
    /* node:coverage ignore next */
    if (printer !== null) { this.checkPrinter(printer); }
    // Dead in the original: ISODateTimeFormat always passes an array.
    /* node:coverage ignore next */
    if (parsers === null) { throwJava("IllegalArgumentException", "No parsers supplied"); }
    const length = parsers!.length;
    // Dead in the original: every array ISODateTimeFormat passes has two or three elements.
    /* node:coverage ignore next */
    if (length === 1) { if (at(parsers, 0) === null) { throwJava("IllegalArgumentException", "No parser supplied"); } return this.append0$OO(printer, at(parsers, 0)); }
    const copyOfParsers = new Array<DateTimeParser | null>(length).fill(null);
    let i = 0;
    while (i < length - 1) {
      aset(copyOfParsers, i, at(parsers, i));
      // Dead in the original: in every array ISODateTimeFormat passes, only the last element is null.
      /* node:coverage ignore next */
      if (at(copyOfParsers, i) === null) { throwJava("IllegalArgumentException", "Incomplete parser array"); }
      ++i;
    }
    aset(copyOfParsers, i, at(parsers, i));
    return this.append0$OO(printer, DateTimeFormatterBuilder$MatchingParser.new$AO(copyOfParsers));
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder#appendOptional(Lorg/joda/time/format/DateTimeParser;)Lorg/joda/time/format/DateTimeFormatterBuilder;
  appendOptional(parser: DateTimeParser | null): DateTimeFormatterBuilder {
    this.checkParser(parser);
    const parsers: (DateTimeParser | null)[] = [parser, null];
    return this.append0$OO(null, DateTimeFormatterBuilder$MatchingParser.new$AO(parsers));
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder#checkParser(Lorg/joda/time/format/DateTimeParser;)V
  private checkParser(parser: DateTimeParser | null): void {
    // Dead in the original: the callers, append(DateTimeParser) and appendOptional, get only toParser() and getParser() results from ISODateTimeFormat, never null.
    /* node:coverage ignore next */
    if (parser === null) { throwJava("IllegalArgumentException", "No parser supplied"); }
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder#checkPrinter(Lorg/joda/time/format/DateTimePrinter;)V
  private checkPrinter(printer: DateTimePrinter | null): void {
    // Dead in the original: the one caller, append(DateTimePrinter, DateTimeParser[]), calls it only for a non-null printer.
    /* node:coverage ignore next */
    if (printer === null) { throwJava("IllegalArgumentException", "No printer supplied"); }
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder#append0(Ljava/lang/Object;)Lorg/joda/time/format/DateTimeFormatterBuilder;
  private append0$O(element: unknown): DateTimeFormatterBuilder {
    this.iFormatter = null;
    this.iElementPairs!.add(element);
    this.iElementPairs!.add(element);
    return this;
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder#append0(Lorg/joda/time/format/DateTimePrinter;Lorg/joda/time/format/DateTimeParser;)Lorg/joda/time/format/DateTimeFormatterBuilder;
  private append0$OO(printer: DateTimePrinter | null, parser: DateTimeParser | null): DateTimeFormatterBuilder {
    this.iFormatter = null;
    this.iElementPairs!.add(printer);
    this.iElementPairs!.add(parser);
    return this;
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder#appendLiteral(C)Lorg/joda/time/format/DateTimeFormatterBuilder;
  appendLiteral$C(c: number): DateTimeFormatterBuilder {
    return this.append0$O(DateTimeFormatterBuilder$CharacterLiteral.new$C(c));
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder#appendLiteral(Ljava/lang/String;)Lorg/joda/time/format/DateTimeFormatterBuilder;
  appendLiteral$S(text: string | null): DateTimeFormatterBuilder {
    // Dead in the original: the only caller, ISODateTimeFormat.weekElement, passes "-W".
    /* node:coverage ignore next */
    if (text === null) { throwJava("IllegalArgumentException", "Literal must not be null"); }
    // switch (text.length()), cases 0 and 1, then the default after the switch.
    // Dead in the original: the only text passed, "-W", has two characters.
    /* node:coverage ignore next */
    if (text!.length === 0) { return this; }
    // Dead in the original: as above.
    /* node:coverage ignore next */
    if (text!.length === 1) { return this.append0$O(DateTimeFormatterBuilder$CharacterLiteral.new$C(javaCharAt(text!, 0).charCodeAt(0))); }
    return this.append0$O(DateTimeFormatterBuilder$StringLiteral.new$S(text));
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder#appendDecimal(Lorg/joda/time/DateTimeFieldType;II)Lorg/joda/time/format/DateTimeFormatterBuilder;
  appendDecimal(fieldType: DateTimeFieldType | null, minDigits: number, maxDigits: number): DateTimeFormatterBuilder {
    // Dead in the original: the callers (the numeric field appenders) pass DateTimeFieldType's own non-null types.
    /* node:coverage ignore next */
    if (fieldType === null) { throwJava("IllegalArgumentException", "Field type must not be null"); }
    // Dead in the original: the callers pass a minimum of 1, 2 or 3 and an equal maximum (see the header).
    /* node:coverage ignore next */
    if (maxDigits < minDigits) { maxDigits = minDigits; }
    // Dead in the original: as above.
    /* node:coverage ignore next */
    if (minDigits < 0 || maxDigits <= 0) { throwJava("IllegalArgumentException"); }
    if (minDigits <= 1) {
      return this.append0$O(DateTimeFormatterBuilder$UnpaddedNumber.new$OIZ(fieldType, maxDigits, false));
    }
    return this.append0$O(DateTimeFormatterBuilder$PaddedNumber.new$OIZI(fieldType, maxDigits, false, minDigits));
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder#appendSignedDecimal(Lorg/joda/time/DateTimeFieldType;II)Lorg/joda/time/format/DateTimeFormatterBuilder;
  appendSignedDecimal(fieldType: DateTimeFieldType | null, minDigits: number, maxDigits: number): DateTimeFormatterBuilder {
    // Dead in the original: the callers, appendYear and appendWeekyear, pass DateTimeFieldType's own non-null types.
    /* node:coverage ignore next */
    if (fieldType === null) { throwJava("IllegalArgumentException", "Field type must not be null"); }
    // Dead in the original: the callers pass 4 and 9 (ISODateTimeFormat.yearElement and weekyearElement).
    /* node:coverage ignore next */
    if (maxDigits < minDigits) { maxDigits = minDigits; }
    // Dead in the original: as above.
    /* node:coverage ignore next */
    if (minDigits < 0 || maxDigits <= 0) { throwJava("IllegalArgumentException"); }
    // Dead in the original: as above, the minimum is 4.
    /* node:coverage ignore next */
    if (minDigits <= 1) { return this.append0$O(DateTimeFormatterBuilder$UnpaddedNumber.new$OIZ(fieldType, maxDigits, true)); }
    return this.append0$O(DateTimeFormatterBuilder$PaddedNumber.new$OIZI(fieldType, maxDigits, true, minDigits));
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder#appendFraction(Lorg/joda/time/DateTimeFieldType;II)Lorg/joda/time/format/DateTimeFormatterBuilder;
  appendFraction(fieldType: DateTimeFieldType | null, minDigits: number, maxDigits: number): DateTimeFormatterBuilder {
    // Dead in the original: the callers (appendFractionOfSecond, OfMinute, OfHour) pass DateTimeFieldType's own non-null types.
    /* node:coverage ignore next */
    if (fieldType === null) { throwJava("IllegalArgumentException", "Field type must not be null"); }
    // Dead in the original: the callers pass on 1 and 9 (ISODateTimeFormat.timeElementParser).
    /* node:coverage ignore next */
    if (maxDigits < minDigits) { maxDigits = minDigits; }
    // Dead in the original: as above.
    /* node:coverage ignore next */
    if (minDigits < 0 || maxDigits <= 0) { throwJava("IllegalArgumentException"); }
    return this.append0$O(DateTimeFormatterBuilder$Fraction.new$OII(fieldType, minDigits, maxDigits));
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder#appendFractionOfSecond(II)Lorg/joda/time/format/DateTimeFormatterBuilder;
  appendFractionOfSecond(minDigits: number, maxDigits: number): DateTimeFormatterBuilder {
    return this.appendFraction(DateTimeFieldType.secondOfDay(), minDigits, maxDigits);
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder#appendFractionOfMinute(II)Lorg/joda/time/format/DateTimeFormatterBuilder;
  appendFractionOfMinute(minDigits: number, maxDigits: number): DateTimeFormatterBuilder {
    return this.appendFraction(DateTimeFieldType.minuteOfDay(), minDigits, maxDigits);
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder#appendFractionOfHour(II)Lorg/joda/time/format/DateTimeFormatterBuilder;
  appendFractionOfHour(minDigits: number, maxDigits: number): DateTimeFormatterBuilder {
    return this.appendFraction(DateTimeFieldType.hourOfDay(), minDigits, maxDigits);
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder#appendMillisOfSecond(I)Lorg/joda/time/format/DateTimeFormatterBuilder;
  appendMillisOfSecond(minDigits: number): DateTimeFormatterBuilder {
    return this.appendDecimal(DateTimeFieldType.millisOfSecond(), minDigits, 3);
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder#appendSecondOfMinute(I)Lorg/joda/time/format/DateTimeFormatterBuilder;
  appendSecondOfMinute(minDigits: number): DateTimeFormatterBuilder {
    return this.appendDecimal(DateTimeFieldType.secondOfMinute(), minDigits, 2);
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder#appendMinuteOfHour(I)Lorg/joda/time/format/DateTimeFormatterBuilder;
  appendMinuteOfHour(minDigits: number): DateTimeFormatterBuilder {
    return this.appendDecimal(DateTimeFieldType.minuteOfHour(), minDigits, 2);
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder#appendHourOfDay(I)Lorg/joda/time/format/DateTimeFormatterBuilder;
  appendHourOfDay(minDigits: number): DateTimeFormatterBuilder {
    return this.appendDecimal(DateTimeFieldType.hourOfDay(), minDigits, 2);
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder#appendDayOfWeek(I)Lorg/joda/time/format/DateTimeFormatterBuilder;
  appendDayOfWeek(minDigits: number): DateTimeFormatterBuilder {
    return this.appendDecimal(DateTimeFieldType.dayOfWeek(), minDigits, 1);
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder#appendDayOfMonth(I)Lorg/joda/time/format/DateTimeFormatterBuilder;
  appendDayOfMonth(minDigits: number): DateTimeFormatterBuilder {
    return this.appendDecimal(DateTimeFieldType.dayOfMonth(), minDigits, 2);
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder#appendDayOfYear(I)Lorg/joda/time/format/DateTimeFormatterBuilder;
  appendDayOfYear(minDigits: number): DateTimeFormatterBuilder {
    return this.appendDecimal(DateTimeFieldType.dayOfYear(), minDigits, 3);
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder#appendWeekOfWeekyear(I)Lorg/joda/time/format/DateTimeFormatterBuilder;
  appendWeekOfWeekyear(minDigits: number): DateTimeFormatterBuilder {
    return this.appendDecimal(DateTimeFieldType.weekOfWeekyear(), minDigits, 2);
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder#appendWeekyear(II)Lorg/joda/time/format/DateTimeFormatterBuilder;
  appendWeekyear(minDigits: number, maxDigits: number): DateTimeFormatterBuilder {
    return this.appendSignedDecimal(DateTimeFieldType.weekyear(), minDigits, maxDigits);
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder#appendMonthOfYear(I)Lorg/joda/time/format/DateTimeFormatterBuilder;
  appendMonthOfYear(minDigits: number): DateTimeFormatterBuilder {
    return this.appendDecimal(DateTimeFieldType.monthOfYear(), minDigits, 2);
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder#appendYear(II)Lorg/joda/time/format/DateTimeFormatterBuilder;
  appendYear(minDigits: number, maxDigits: number): DateTimeFormatterBuilder {
    return this.appendSignedDecimal(DateTimeFieldType.year(), minDigits, maxDigits);
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder#appendTimeZoneOffset(Ljava/lang/String;ZII)Lorg/joda/time/format/DateTimeFormatterBuilder;
  appendTimeZoneOffset(zeroOffsetText: string | null, showSeparators: boolean, minFields: number, maxFields: number): DateTimeFormatterBuilder {
    return this.append0$O(DateTimeFormatterBuilder$TimeZoneOffset.new$SZII(zeroOffsetText, showSeparators, minFields, maxFields));
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder#getFormatter()Ljava/lang/Object;
  private getFormatter(): unknown {
    let f = this.iFormatter;
    if (f === null) {
      if (this.iElementPairs!.size() === 2) {
        const printer = this.iElementPairs!.get(0);
        const parser = this.iElementPairs!.get(1);
        if (printer !== null) {
          if (printer === parser || parser === null) {
            f = printer;
          }
        } else {
          f = parser;
        }
      }
      if (f === null) {
        f = DateTimeFormatterBuilder$Composite.new$O(this.iElementPairs);
      }
      this.iFormatter = f;
    }
    return f;
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder#isPrinter(Ljava/lang/Object;)Z
  private isPrinter(f: unknown): boolean {
    // `f instanceof DateTimePrinter` (see the header): of the slice's classes only MatchingParser is not a printer.
    if (f !== null && !(f instanceof DateTimeFormatterBuilder$MatchingParser)) {
      if (f instanceof DateTimeFormatterBuilder$Composite) {
        return f.isPrinter();
      }
      return true;
    }
    return false;
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder#isParser(Ljava/lang/Object;)Z
  private isParser(f: unknown): boolean {
    // `f instanceof DateTimeParser` (see the header): every class of the slice that can be here is a parser,
    // so the test is `f !== null`, written as its dead negation first.
    // Dead in the original: the only argument is getFormatter()'s result, which is never null.
    /* node:coverage ignore next */
    if (f === null) { return false; }
    if (f instanceof DateTimeFormatterBuilder$Composite) {
      return f.isParser();
    }
    return true;
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder#appendUnknownString(Ljava/lang/StringBuffer;I)V
  static appendUnknownString(buf: JavaStringBuffer | null, len: number): void {
    let i = len;
    while (--i >= 0) {
      buf!.appendChar(0xfffd);
    }
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder#printUnknownString(Ljava/io/Writer;I)V
  // Dead in the original: called only from Fraction.printTo's Writer arms, which are dead (buf is never null there).
  /* node:coverage ignore next */
  static printUnknownString(out: JavaWriter | null, len: number): void { let i = len; while (--i >= 0) { out!.write$I(65533); } }
}

// @port java:org.joda.time.format.DateTimeFormatterBuilder$MatchingParser
// Tries each parser from the same position and keeps the one that parses furthest; a null element ends the
// list and makes the whole optional.
export class DateTimeFormatterBuilder$MatchingParser implements DateTimeParser {
  static readonly $javaName: string = "org.joda.time.format.DateTimeFormatterBuilder$MatchingParser";

  // @port java:org.joda.time.format.DateTimeFormatterBuilder$MatchingParser#iParsers:[Lorg/joda/time/format/DateTimeParser;
  private iParsers$$DateTimeFormatterBuilder$MatchingParser: (DateTimeParser | null)[] | null = null;
  // @port java:org.joda.time.format.DateTimeFormatterBuilder$MatchingParser#iParsedLengthEstimate:I
  private iParsedLengthEstimate$$DateTimeFormatterBuilder$MatchingParser = 0;

  // @port java:org.joda.time.format.DateTimeFormatterBuilder$MatchingParser#<init>([Lorg/joda/time/format/DateTimeParser;)V
  protected init$AO(parsers: (DateTimeParser | null)[] | null): void {
    // super(): java.lang.Object
    this.iParsers$$DateTimeFormatterBuilder$MatchingParser = parsers;
    const est = 0;
    let i = parsers!.length;
    while (--i >= 0) {
      const parser = at(parsers, i);
      if (parser !== null) {
        let len = parser.estimateParsedLength();
        if (len > est) {
          // Joda 1.1 assigns to len, not est (see the header): est stays 0.
          len = est;
        }
      }
    }
    this.iParsedLengthEstimate$$DateTimeFormatterBuilder$MatchingParser = est;
  }
  static new$AO(parsers: (DateTimeParser | null)[] | null): DateTimeFormatterBuilder$MatchingParser {
    const o = new DateTimeFormatterBuilder$MatchingParser();
    o.init$AO(parsers);
    return o;
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder$MatchingParser#estimateParsedLength()I
  estimateParsedLength(): number {
    return this.iParsedLengthEstimate$$DateTimeFormatterBuilder$MatchingParser;
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder$MatchingParser#parseInto(Lorg/joda/time/format/DateTimeParserBucket;Ljava/lang/String;I)I
  parseInto(bucket: DateTimeParserBucket | null, text: string | null, position: number): number {
    const parsers = this.iParsers$$DateTimeFormatterBuilder$MatchingParser!;
    const length = parsers.length;
    const originalState = bucket!.saveState();
    let isOptional = false;
    let bestValidPos = position;
    let bestValidState: unknown = null;
    let bestInvalidPos = position;
    let i = 0;
    while (i < length) {
      const parser = at(parsers, i);
      if (parser === null) {
        if (bestValidPos <= position) {
          return position;
        }
        isOptional = true;
        break;
      }
      let parsePos = parser.parseInto(bucket, text, position);
      if (parsePos >= position) {
        if (parsePos > bestValidPos) {
          if (parsePos >= text!.length || i + 1 >= length || at(parsers, i + 1) === null) {
            return parsePos;
          }
          bestValidPos = parsePos;
          bestValidState = bucket!.saveState();
        }
      } else if (parsePos < 0 && (parsePos = ~parsePos) > bestInvalidPos) {
        bestInvalidPos = parsePos;
      }
      bucket!.restoreState(originalState);
      ++i;
    }
    if (bestValidPos > position || (bestValidPos === position && isOptional)) {
      if (bestValidState !== null) {
        bucket!.restoreState(bestValidState);
      }
      return bestValidPos;
    }
    return ~bestInvalidPos;
  }
}

// @port java:org.joda.time.format.DateTimeFormatterBuilder$Composite
// A sequence of printers and parsers, flattened from the builder's element pairs (a nested Composite gives
// its own elements).
export class DateTimeFormatterBuilder$Composite implements DateTimePrinter, DateTimeParser {
  static readonly $javaName: string = "org.joda.time.format.DateTimeFormatterBuilder$Composite";

  // @port java:org.joda.time.format.DateTimeFormatterBuilder$Composite#iPrinters:[Lorg/joda/time/format/DateTimePrinter;
  private iPrinters: (DateTimePrinter | null)[] | null = null;
  // @port java:org.joda.time.format.DateTimeFormatterBuilder$Composite#iParsers:[Lorg/joda/time/format/DateTimeParser;
  private iParsers$$DateTimeFormatterBuilder$Composite: (DateTimeParser | null)[] | null = null;
  // @port java:org.joda.time.format.DateTimeFormatterBuilder$Composite#iPrintedLengthEstimate:I
  private iPrintedLengthEstimate = 0;
  // @port java:org.joda.time.format.DateTimeFormatterBuilder$Composite#iParsedLengthEstimate:I
  private iParsedLengthEstimate$$DateTimeFormatterBuilder$Composite = 0;

  // @port java:org.joda.time.format.DateTimeFormatterBuilder$Composite#<init>(Ljava/util/List;)V
  protected init$O(elementPairs: JavaArrayList<unknown> | null): void {
    // super(): java.lang.Object
    let i: number;
    let size: number;
    const printerList = JavaArrayList.new$<unknown>();
    const parserList = JavaArrayList.new$<unknown>();
    this.decompose(elementPairs, printerList, parserList);
    if (printerList.size() <= 0) {
      this.iPrinters = null;
      this.iPrintedLengthEstimate = 0;
    } else {
      size = printerList.size();
      this.iPrinters = new Array<DateTimePrinter | null>(size).fill(null);
      let printEst = 0;
      i = 0;
      while (i < size) {
        const printer = printerList.get(i) as DateTimePrinter;
        printEst = (printEst + printer.estimatePrintedLength()) | 0;
        aset(this.iPrinters, i, printer);
        ++i;
      }
      this.iPrintedLengthEstimate = printEst;
    }
    if (parserList.size() <= 0) {
      this.iParsers$$DateTimeFormatterBuilder$Composite = null;
      this.iParsedLengthEstimate$$DateTimeFormatterBuilder$Composite = 0;
    } else {
      size = parserList.size();
      this.iParsers$$DateTimeFormatterBuilder$Composite = new Array<DateTimeParser | null>(size).fill(null);
      let parseEst = 0;
      i = 0;
      while (i < size) {
        const parser = parserList.get(i) as DateTimeParser;
        parseEst = (parseEst + parser.estimateParsedLength()) | 0;
        aset(this.iParsers$$DateTimeFormatterBuilder$Composite, i, parser);
        ++i;
      }
      this.iParsedLengthEstimate$$DateTimeFormatterBuilder$Composite = parseEst;
    }
  }
  static new$O(elementPairs: JavaArrayList<unknown> | null): DateTimeFormatterBuilder$Composite {
    const o = new DateTimeFormatterBuilder$Composite();
    o.init$O(elementPairs);
    return o;
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder$Composite#estimatePrintedLength()I
  estimatePrintedLength(): number {
    return this.iPrintedLengthEstimate;
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder$Composite#printTo(Ljava/lang/StringBuffer;JLorg/joda/time/Chronology;ILorg/joda/time/DateTimeZone;Ljava/util/Locale;)V
  printTo$StringBufferJChronologyIDateTimeZoneLocale(buf: JavaStringBuffer | null, instant: bigint, chrono: Chronology | null, displayOffset: number, displayZone: DateTimeZone | null, locale: JavaLocale | null): void {
    const elements = this.iPrinters;
    // Dead in the original: a Composite prints only as a formatter's printer, which toFormatter sets only after isPrinter (see the header).
    /* node:coverage ignore next */
    if (elements === null) { throwJava("UnsupportedOperationException"); }
    const len = elements!.length;
    let i = 0;
    while (i < len) {
      at(elements, i)!.printTo$StringBufferJChronologyIDateTimeZoneLocale(buf, instant, chrono, displayOffset, displayZone, locale);
      ++i;
    }
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder$Composite#estimateParsedLength()I
  estimateParsedLength(): number {
    return this.iParsedLengthEstimate$$DateTimeFormatterBuilder$Composite;
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder$Composite#parseInto(Lorg/joda/time/format/DateTimeParserBucket;Ljava/lang/String;I)I
  parseInto(bucket: DateTimeParserBucket | null, text: string | null, position: number): number {
    const elements = this.iParsers$$DateTimeFormatterBuilder$Composite;
    // Dead in the original: a Composite parses only as a parser that toFormatter or toParser checked with isParser (see the header).
    /* node:coverage ignore next */
    if (elements === null) { throwJava("UnsupportedOperationException"); }
    const len = elements!.length;
    let i = 0;
    while (i < len && position >= 0) {
      position = at(elements, i)!.parseInto(bucket, text, position);
      ++i;
    }
    return position;
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder$Composite#isPrinter()Z
  isPrinter(): boolean {
    return this.iPrinters !== null;
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder$Composite#isParser()Z
  isParser(): boolean {
    return this.iParsers$$DateTimeFormatterBuilder$Composite !== null;
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder$Composite#decompose(Ljava/util/List;Ljava/util/List;Ljava/util/List;)V
  private decompose(elementPairs: JavaArrayList<unknown> | null, printerList: JavaArrayList<unknown> | null, parserList: JavaArrayList<unknown> | null): void {
    const size = elementPairs!.size();
    let i = 0;
    while (i < size) {
      let element = elementPairs!.get(i);
      // `element instanceof DateTimePrinter` on a printer slot (see the header).
      if (element !== null) {
        if (element instanceof DateTimeFormatterBuilder$Composite) {
          this.addArrayToList(printerList, element.iPrinters);
        } else {
          printerList!.add(element);
        }
      }
      element = elementPairs!.get(i + 1);
      // `element instanceof DateTimeParser` on a parser slot (see the header).
      if (element !== null) {
        if (element instanceof DateTimeFormatterBuilder$Composite) {
          this.addArrayToList(parserList, element.iParsers$$DateTimeFormatterBuilder$Composite);
        } else {
          parserList!.add(element);
        }
      }
      i += 2;
    }
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder$Composite#addArrayToList(Ljava/util/List;[Ljava/lang/Object;)V
  private addArrayToList(list: JavaArrayList<unknown> | null, array: readonly unknown[] | null): void {
    if (array !== null) {
      let i = 0;
      while (i < array.length) {
        list!.add(at(array, i));
        ++i;
      }
    }
  }
}

// @port java:org.joda.time.format.DateTimeFormatterBuilder$TimeZoneOffset
// Prints and parses an offset as +HH:mm:ss.SSS (separators optional), or the zero-offset text.
export class DateTimeFormatterBuilder$TimeZoneOffset implements DateTimePrinter, DateTimeParser {
  static readonly $javaName: string = "org.joda.time.format.DateTimeFormatterBuilder$TimeZoneOffset";

  // @port java:org.joda.time.format.DateTimeFormatterBuilder$TimeZoneOffset#iZeroOffsetText:Ljava/lang/String;
  private iZeroOffsetText: string | null = null;
  // @port java:org.joda.time.format.DateTimeFormatterBuilder$TimeZoneOffset#iShowSeparators:Z
  private iShowSeparators = false;
  // @port java:org.joda.time.format.DateTimeFormatterBuilder$TimeZoneOffset#iMinFields:I
  private iMinFields = 0;
  // @port java:org.joda.time.format.DateTimeFormatterBuilder$TimeZoneOffset#iMaxFields:I
  private iMaxFields = 0;

  // @port java:org.joda.time.format.DateTimeFormatterBuilder$TimeZoneOffset#<init>(Ljava/lang/String;ZII)V
  protected init$SZII(zeroOffsetText: string | null, showSeparators: boolean, minFields: number, maxFields: number): void {
    // super(): java.lang.Object
    this.iZeroOffsetText = zeroOffsetText;
    this.iShowSeparators = showSeparators;
    // Dead in the original: the only caller, appendTimeZoneOffset, gets 2 and 4 (see the header).
    /* node:coverage ignore next */
    if (minFields <= 0 || maxFields < minFields) { throwJava("IllegalArgumentException"); }
    // Dead in the original: as above.
    /* node:coverage ignore next */
    if (minFields > 4) { minFields = 4; maxFields = 4; }
    this.iMinFields = minFields;
    this.iMaxFields = maxFields;
  }
  static new$SZII(zeroOffsetText: string | null, showSeparators: boolean, minFields: number, maxFields: number): DateTimeFormatterBuilder$TimeZoneOffset {
    const o = new DateTimeFormatterBuilder$TimeZoneOffset();
    o.init$SZII(zeroOffsetText, showSeparators, minFields, maxFields);
    return o;
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder$TimeZoneOffset#estimatePrintedLength()I
  estimatePrintedLength(): number {
    let est = (1 + this.iMinFields) << 1;
    if (this.iShowSeparators) {
      est = (est + (this.iMinFields - 1)) | 0;
    }
    // Dead in the original: the zero-offset text is null or "Z" (see the header), shorter than est, which is at least 7.
    /* node:coverage ignore next */
    if (this.iZeroOffsetText !== null && this.iZeroOffsetText.length > est) { est = this.iZeroOffsetText.length; }
    return est;
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder$TimeZoneOffset#printTo(Ljava/lang/StringBuffer;JLorg/joda/time/Chronology;ILorg/joda/time/DateTimeZone;Ljava/util/Locale;)V
  printTo$StringBufferJChronologyIDateTimeZoneLocale(buf: JavaStringBuffer | null, _instant: bigint, _chrono: Chronology | null, displayOffset: number, displayZone: DateTimeZone | null, _locale: JavaLocale | null): void {
    // Dead in the original: the zone comes from DateTimeFormatter.printTo(StringBuffer, long, Chronology), which has called getOffset on it first (a null zone throws there: oracle/golden/joda-direct.json, DateTimeZone$1), and Composite passes it on unchanged.
    /* node:coverage ignore next */
    if (displayZone === null) return;
    if (displayOffset === 0 && this.iZeroOffsetText !== null) {
      buf!.append(this.iZeroOffsetText);
      return;
    }
    if (displayOffset >= 0) {
      buf!.appendChar(43);
    } else {
      buf!.appendChar(45);
      displayOffset = -displayOffset | 0;
    }
    const hours = (displayOffset / 3600000) | 0;
    FormatUtils.appendPaddedInteger$OII(buf, hours, 2);
    // Dead in the original: iMaxFields is 4 (see the header).
    /* node:coverage ignore next */
    if (this.iMaxFields === 1) { return; }
    displayOffset = (displayOffset - Math.imul(hours, 3600000)) | 0;
    // Dead in the original: iMinFields is 2 (see the header).
    /* node:coverage ignore next */
    if (displayOffset === 0 && this.iMinFields <= 1) { return; }
    const minutes = (displayOffset / 60000) | 0;
    if (this.iShowSeparators) {
      buf!.appendChar(58);
    }
    FormatUtils.appendPaddedInteger$OII(buf, minutes, 2);
    // Dead in the original: iMaxFields is 4 (see the header).
    /* node:coverage ignore next */
    if (this.iMaxFields === 2) { return; }
    displayOffset = (displayOffset - Math.imul(minutes, 60000)) | 0;
    if (displayOffset === 0 && this.iMinFields <= 2) {
      return;
    }
    const seconds = (displayOffset / 1000) | 0;
    if (this.iShowSeparators) {
      buf!.appendChar(58);
    }
    FormatUtils.appendPaddedInteger$OII(buf, seconds, 2);
    // Dead in the original: iMaxFields is 4 (see the header).
    /* node:coverage ignore next */
    if (this.iMaxFields === 3) { return; }
    displayOffset = (displayOffset - Math.imul(seconds, 1000)) | 0;
    if (displayOffset === 0 && this.iMinFields <= 3) {
      return;
    }
    if (this.iShowSeparators) {
      buf!.appendChar(46);
    }
    FormatUtils.appendPaddedInteger$OII(buf, displayOffset, 3);
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder$TimeZoneOffset#estimateParsedLength()I
  estimateParsedLength(): number {
    return this.estimatePrintedLength();
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder$TimeZoneOffset#parseInto(Lorg/joda/time/format/DateTimeParserBucket;Ljava/lang/String;I)I
  parseInto(bucket: DateTimeParserBucket | null, text: string | null, position: number): number {
    let limit = (text!.length - position) | 0;
    if (this.iZeroOffsetText !== null) {
      // Dead in the original: the zero-offset text is null or "Z" (see the header), never empty.
      /* node:coverage ignore next */
      if (this.iZeroOffsetText.length === 0) { let c2: number; if (limit <= 0 || ((c2 = javaCharAt(text!, position).charCodeAt(0)) !== 45 && c2 !== 43)) { bucket!.setOffset(0); return position; } }
      else if (javaRegionMatches(text!, true, position, this.iZeroOffsetText, 0, this.iZeroOffsetText.length)) {
        bucket!.setOffset(0);
        return (position + this.iZeroOffsetText.length) | 0;
      }
    }
    // From here Vineflower's structure (see the header).
    if (limit <= 1) {
      return ~position;
    }
    let c = javaCharAt(text!, position).charCodeAt(0);
    let negative: boolean;
    if (c === 45) {
      negative = true;
    } else {
      if (c !== 43) {
        return ~position;
      }
      negative = false;
    }
    limit--;
    if (this.digitCount(text, ++position, 2) < 2) {
      return ~position;
    }
    const hours = FormatUtils.parseTwoDigits(text, position);
    if (hours > 23) {
      return ~position;
    }
    let offset = Math.imul(hours, 3600000);
    limit -= 2;
    position += 2;
    label121: if (limit > 0) {
      c = javaCharAt(text!, position).charCodeAt(0);
      let expectSeparators: boolean;
      if (c === 58) {
        expectSeparators = true;
        limit--;
        position++;
      } else {
        if (c < 48 || c > 57) {
          break label121;
        }
        expectSeparators = false;
      }
      let count = this.digitCount(text, position, 2);
      if (count !== 0 || expectSeparators) {
        if (count < 2) {
          return ~position;
        }
        const minutes = FormatUtils.parseTwoDigits(text, position);
        if (minutes > 59) {
          return ~position;
        }
        offset = (offset + Math.imul(minutes, 60000)) | 0;
        limit -= 2;
        position += 2;
        label106: if (limit > 0) {
          if (expectSeparators) {
            if (javaCharAt(text!, position).charCodeAt(0) !== 58) {
              break label106;
            }
            limit--;
            position++;
          }
          count = this.digitCount(text, position, 2);
          if (count !== 0 || expectSeparators) {
            if (count < 2) {
              return ~position;
            }
            const seconds = FormatUtils.parseTwoDigits(text, position);
            if (seconds > 59) {
              return ~position;
            }
            offset = (offset + Math.imul(seconds, 1000)) | 0;
            limit -= 2;
            position += 2;
            label93: if (limit > 0) {
              if (expectSeparators) {
                if (javaCharAt(text!, position).charCodeAt(0) !== 46 && javaCharAt(text!, position).charCodeAt(0) !== 44) {
                  break label93;
                }
                limit--;
                position++;
              }
              count = this.digitCount(text, position, 3);
              if (count !== 0 || expectSeparators) {
                if (count < 1) {
                  return ~position;
                }
                offset = (offset + Math.imul(javaCharAt(text!, position++).charCodeAt(0) - 48, 100)) | 0;
                if (count > 1) {
                  offset = (offset + Math.imul(javaCharAt(text!, position++).charCodeAt(0) - 48, 10)) | 0;
                  if (count > 2) {
                    offset = (offset + (javaCharAt(text!, position++).charCodeAt(0) - 48)) | 0;
                  }
                }
              }
            }
          }
        }
      }
    }
    bucket!.setOffset(negative ? -offset | 0 : offset);
    return position;
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder$TimeZoneOffset#digitCount(Ljava/lang/String;II)I
  private digitCount(text: string | null, position: number, amount: number): number {
    let limit = Math.min((text!.length - position) | 0, amount);
    amount = 0;
    while (limit > 0) {
      const c = javaCharAt(text!, (position + amount) | 0).charCodeAt(0);
      if (c < 48 || c > 57) {
        break;
      }
      ++amount;
      --limit;
    }
    return amount;
  }
}

// @port java:org.joda.time.format.DateTimeFormatterBuilder$Fraction
// The fraction of a field's unit, as decimal digits (ISODateTimeFormat's fractional seconds, minutes and
// hours).
export class DateTimeFormatterBuilder$Fraction implements DateTimePrinter, DateTimeParser {
  static readonly $javaName: string = "org.joda.time.format.DateTimeFormatterBuilder$Fraction";

  // @port java:org.joda.time.format.DateTimeFormatterBuilder$Fraction#iFieldType:Lorg/joda/time/DateTimeFieldType;
  private iFieldType$$DateTimeFormatterBuilder$Fraction: DateTimeFieldType | null = null;
  // @port java:org.joda.time.format.DateTimeFormatterBuilder$Fraction#iMinDigits:I
  protected iMinDigits = 0;
  // @port java:org.joda.time.format.DateTimeFormatterBuilder$Fraction#iMaxDigits:I
  protected iMaxDigits = 0;

  // @port java:org.joda.time.format.DateTimeFormatterBuilder$Fraction#<init>(Lorg/joda/time/DateTimeFieldType;II)V
  protected init$OII(fieldType: DateTimeFieldType | null, minDigits: number, maxDigits: number): void {
    // super(): java.lang.Object
    this.iFieldType$$DateTimeFormatterBuilder$Fraction = fieldType;
    // In the Test Suite the only caller, appendFraction, gets a maximum of 9 (see the header); joda-direct's
    // scenarios construct one with 19 directly.
    if (maxDigits > 18) {
      maxDigits = 18;
    }
    this.iMinDigits = minDigits;
    this.iMaxDigits = maxDigits;
  }
  static new$OII(fieldType: DateTimeFieldType | null, minDigits: number, maxDigits: number): DateTimeFormatterBuilder$Fraction {
    const o = new DateTimeFormatterBuilder$Fraction();
    o.init$OII(fieldType, minDigits, maxDigits);
    return o;
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder$Fraction#estimatePrintedLength()I
  estimatePrintedLength(): number {
    return this.iMaxDigits;
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder$Fraction#printTo(Ljava/lang/StringBuffer;JLorg/joda/time/Chronology;ILorg/joda/time/DateTimeZone;Ljava/util/Locale;)V
  printTo$StringBufferJChronologyIDateTimeZoneLocale(buf: JavaStringBuffer | null, instant: bigint, chrono: Chronology | null, _displayOffset: number, _displayZone: DateTimeZone | null, _locale: JavaLocale | null): void {
    try {
      this.printTo$OOJO(buf, null, instant, chrono);
      // Dead in the original: with a null Writer, nothing printTo(StringBuffer, Writer, long, Chronology) calls can throw IOException (Writer.write is the only source, and a call on null is a NullPointerException).
      /* node:coverage ignore next */
    } catch ($e) { caught($e, "IOException"); }
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder$Fraction#printTo(Ljava/lang/StringBuffer;Ljava/io/Writer;JLorg/joda/time/Chronology;)V
  protected printTo$OOJO(buf: JavaStringBuffer | null, out: JavaWriter | null, instant: bigint, chrono: Chronology | null): void {
    // Vineflower's text (see the header). Each `buf != null ? ... : ...` is written with its Writer arm first.
    const field = this.iFieldType$$DateTimeFormatterBuilder$Fraction!.getField(chrono);
    let minDigits = this.iMinDigits;
    let fraction: bigint;
    try {
      fraction = field!.remainder(instant);
    } catch ($e) {
      caught($e, "RuntimeException");
      // Dead in the original: buf is never null. The one caller passes its own buf, which comes from DateTimeFormatter.print's new StringBuffer.
      /* node:coverage ignore next */
      if (buf === null) { DateTimeFormatterBuilder.printUnknownString(out, minDigits); }
      else {
        DateTimeFormatterBuilder.appendUnknownString(buf, minDigits);
      }
      return;
    }
    if (fraction === 0n) {
      // Dead in the original: buf is never null (as above).
      /* node:coverage ignore next */
      if (buf === null) { while (--minDigits >= 0) { out!.write$I(48); } }
      else {
        while (--minDigits >= 0) {
          buf.appendChar(48);
        }
      }
    } else {
      const fractionData = this.getFractionData(fraction, field);
      const scaled = at(fractionData, 0);
      const maxDigits = javaLongToInt(at(fractionData, 1));
      let str: string;
      if ((scaled & 2147483647n) === scaled) {
        str = String(javaLongToInt(scaled));
      } else {
        str = scaled.toString();
      }
      let length = str.length;
      let digits: number;
      for (digits = maxDigits; length < digits; digits--) {
        // Dead in the original: buf is never null (as above).
        /* node:coverage ignore next */
        if (buf === null) { out!.write$I(48); }
        else {
          buf.appendChar(48);
        }
        minDigits--;
      }
      if (minDigits < digits) {
        while (minDigits < digits && length > 1 && javaCharAt(str, length - 1) === "0") {
          digits--;
          length--;
        }
        if (length < str.length) {
          // Dead in the original: buf is never null (as above).
          /* node:coverage ignore next */
          if (buf === null) { for (let i = 0; i < length; i++) { out!.write$I(javaCharAt(str, i).charCodeAt(0)); } }
          else {
            for (let i = 0; i < length; i++) {
              buf.appendChar(javaCharAt(str, i).charCodeAt(0));
            }
          }
          return;
        }
      }
      // Dead in the original: buf is never null (as above).
      /* node:coverage ignore next */
      if (buf === null) { out!.write$S(str); }
      else {
        buf.append(str);
      }
    }
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder$Fraction#getFractionData(JLorg/joda/time/DateTimeField;)[J
  private getFractionData(fraction: bigint, field: DateTimeField | null): bigint[] {
    const rangeMillis = field!.getDurationField()!.getUnitMillis();
    let maxDigits = this.iMaxDigits;
    while (true) {
      let scalar: bigint;
      switch (maxDigits) {
        case 1:
          scalar = 10n;
          break;
        case 2:
          scalar = 100n;
          break;
        case 3:
          scalar = 1000n;
          break;
        case 4:
          scalar = 10000n;
          break;
        case 5:
          scalar = 100000n;
          break;
        case 6:
          scalar = 1000000n;
          break;
        case 7:
          scalar = 10000000n;
          break;
        case 8:
          scalar = 100000000n;
          break;
        case 9:
          scalar = 1000000000n;
          break;
        case 10:
          scalar = 10000000000n;
          break;
        case 11:
          scalar = 100000000000n;
          break;
        case 12:
          scalar = 1000000000000n;
          break;
        case 13:
          scalar = 10000000000000n;
          break;
        case 14:
          scalar = 100000000000000n;
          break;
        case 15:
          scalar = 1000000000000000n;
          break;
        case 16:
          scalar = 10000000000000000n;
          break;
        case 17:
          scalar = 100000000000000000n;
          break;
        case 18:
          scalar = 1000000000000000000n;
          break;
        default:
          scalar = 1n;
      }
      if (javaLongDiv(toJavaLong(rangeMillis * scalar), scalar) === rangeMillis) {
        return [javaLongDiv(toJavaLong(fraction * scalar), rangeMillis), BigInt(maxDigits)];
      }
      maxDigits--;
    }
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder$Fraction#estimateParsedLength()I
  estimateParsedLength(): number {
    return this.iMaxDigits;
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder$Fraction#parseInto(Lorg/joda/time/format/DateTimeParserBucket;Ljava/lang/String;I)I
  parseInto(bucket: DateTimeParserBucket | null, text: string | null, position: number): number {
    const field = this.iFieldType$$DateTimeFormatterBuilder$Fraction!.getField(bucket!.getChronology());
    const limit = Math.min(this.iMaxDigits, (text!.length - position) | 0);
    let value = 0n;
    let n = toJavaLong(field!.getDurationField()!.getUnitMillis() * 10n);
    let length = 0;
    while (length < limit) {
      const c = javaCharAt(text!, (position + length) | 0).charCodeAt(0);
      if (c < 48 || c > 57) {
        break;
      }
      ++length;
      const nn = javaLongDiv(n, 10n);
      value = toJavaLong(value + toJavaLong(BigInt(c - 48) * nn));
      n = nn;
    }
    value = javaLongDiv(value, 10n);
    if (length === 0) {
      return ~position;
    }
    // Dead in the original: the fields are secondOfDay, minuteOfDay and hourOfDay (appendFractionOfSecond, OfMinute, OfHour), whose unit is at most 3,600,000 ms, and value is below the unit.
    /* node:coverage ignore next */
    if (value > 2147483647n) { return ~position; }
    const parseField = PreciseDateTimeField.new$OOO(DateTimeFieldType.millisOfSecond(), MillisDurationField.INSTANCE, field!.getDurationField());
    bucket!.saveField$DateTimeFieldI(parseField, javaLongToInt(value));
    return (position + length) | 0;
  }
}

// @port java:org.joda.time.format.DateTimeFormatterBuilder$CharacterLiteral
// One character, printed as is and parsed case-insensitively.
export class DateTimeFormatterBuilder$CharacterLiteral implements DateTimePrinter, DateTimeParser {
  static readonly $javaName: string = "org.joda.time.format.DateTimeFormatterBuilder$CharacterLiteral";

  // @port java:org.joda.time.format.DateTimeFormatterBuilder$CharacterLiteral#iValue:C
  private iValue$$DateTimeFormatterBuilder$CharacterLiteral = 0;

  // @port java:org.joda.time.format.DateTimeFormatterBuilder$CharacterLiteral#<init>(C)V
  protected init$C(value: number): void {
    // super(): java.lang.Object
    this.iValue$$DateTimeFormatterBuilder$CharacterLiteral = value;
  }
  static new$C(value: number): DateTimeFormatterBuilder$CharacterLiteral {
    const o = new DateTimeFormatterBuilder$CharacterLiteral();
    o.init$C(value);
    return o;
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder$CharacterLiteral#estimatePrintedLength()I
  estimatePrintedLength(): number {
    return 1;
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder$CharacterLiteral#printTo(Ljava/lang/StringBuffer;JLorg/joda/time/Chronology;ILorg/joda/time/DateTimeZone;Ljava/util/Locale;)V
  printTo$StringBufferJChronologyIDateTimeZoneLocale(buf: JavaStringBuffer | null, _instant: bigint, _chrono: Chronology | null, _displayOffset: number, _displayZone: DateTimeZone | null, _locale: JavaLocale | null): void {
    buf!.appendChar(this.iValue$$DateTimeFormatterBuilder$CharacterLiteral);
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder$CharacterLiteral#estimateParsedLength()I
  estimateParsedLength(): number {
    return 1;
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder$CharacterLiteral#parseInto(Lorg/joda/time/format/DateTimeParserBucket;Ljava/lang/String;I)I
  parseInto(_bucket: DateTimeParserBucket | null, text: string | null, position: number): number {
    if (position >= text!.length) {
      return ~position;
    }
    let a = javaCharAt(text!, position).charCodeAt(0);
    let b = this.iValue$$DateTimeFormatterBuilder$CharacterLiteral;
    if (a !== b && (a = javaCharToUpperCase(a)) !== (b = javaCharToUpperCase(b)) && (a = javaCharToLowerCase(a)) !== (b = javaCharToLowerCase(b))) {
      return ~position;
    }
    return (position + 1) | 0;
  }
}

// @port java:org.joda.time.format.DateTimeFormatterBuilder$NumberFormatter
// A decimal field value: parsing here, printing in PaddedNumber and UnpaddedNumber. Abstract in Java; the
// abstract printing methods are declared because Composite calls them through DateTimePrinter.
export abstract class DateTimeFormatterBuilder$NumberFormatter implements DateTimePrinter, DateTimeParser {
  static readonly $javaName: string = "org.joda.time.format.DateTimeFormatterBuilder$NumberFormatter";

  // @port java:org.joda.time.format.DateTimeFormatterBuilder$NumberFormatter#iFieldType:Lorg/joda/time/DateTimeFieldType;
  protected iFieldType$$DateTimeFormatterBuilder$NumberFormatter: DateTimeFieldType | null = null;
  // @port java:org.joda.time.format.DateTimeFormatterBuilder$NumberFormatter#iMaxParsedDigits:I
  protected iMaxParsedDigits = 0;
  // @port java:org.joda.time.format.DateTimeFormatterBuilder$NumberFormatter#iSigned:Z
  protected iSigned = false;

  // @port java:org.joda.time.format.DateTimeFormatterBuilder$NumberFormatter#<init>(Lorg/joda/time/DateTimeFieldType;IZ)V
  protected init$OIZ(fieldType: DateTimeFieldType | null, maxParsedDigits: number, signed: boolean): void {
    // super(): java.lang.Object
    this.iFieldType$$DateTimeFormatterBuilder$NumberFormatter = fieldType;
    this.iMaxParsedDigits = maxParsedDigits;
    this.iSigned = signed;
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder$NumberFormatter#estimateParsedLength()I
  estimateParsedLength(): number {
    return this.iMaxParsedDigits;
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder$NumberFormatter#parseInto(Lorg/joda/time/format/DateTimeParserBucket;Ljava/lang/String;I)I
  parseInto(bucket: DateTimeParserBucket | null, text: string | null, position: number): number {
    let value: number;
    let limit = Math.min(this.iMaxParsedDigits, (text!.length - position) | 0);
    let negative = false;
    let length = 0;
    while (length < limit) {
      let c = javaCharAt(text!, (position + length) | 0).charCodeAt(0);
      if (length === 0 && (c === 45 || c === 43) && this.iSigned) {
        negative = c === 45;
        if (length + 1 >= limit || (c = javaCharAt(text!, (position + length + 1) | 0).charCodeAt(0)) < 48 || c > 57) {
          break;
        }
        if (negative) {
          ++length;
        } else {
          ++position;
        }
        limit = Math.min((limit + 1) | 0, (text!.length - position) | 0);
        continue;
      }
      if (c < 48 || c > 57) {
        break;
      }
      ++length;
    }
    if (length === 0) {
      return ~position;
    }
    if (length >= 9) {
      const start = position;
      position = (position + length) | 0;
      value = parseJavaInt(javaSubstring(text!, start, position));
    } else {
      let i = position;
      if (negative) {
        ++i;
      }
      try {
        value = javaCharAt(text!, i++).charCodeAt(0) - 48;
        // Dead in the original: i is in range. Without a sign the first counted character is the digit at position; with '-', the scan saw a digit right after it.
        /* node:coverage ignore next */
      } catch ($e) { caught($e, "StringIndexOutOfBoundsException"); return ~position; }
      position = (position + length) | 0;
      while (i < position) {
        value = (value << 3) + (value << 1) + javaCharAt(text!, i++).charCodeAt(0) - 48;
      }
      if (negative) {
        value = -value | 0;
      }
    }
    bucket!.saveField$DateTimeFieldTypeI(this.iFieldType$$DateTimeFormatterBuilder$NumberFormatter, value);
    return position;
  }

  abstract estimatePrintedLength(): number;
  abstract printTo$StringBufferJChronologyIDateTimeZoneLocale(buf: JavaStringBuffer | null, instant: bigint, chrono: Chronology | null, displayOffset: number, displayZone: DateTimeZone | null, locale: JavaLocale | null): void;
}

// @port java:org.joda.time.format.DateTimeFormatterBuilder$PaddedNumber
// A decimal field value printed with at least iMinPrintedDigits digits.
export class DateTimeFormatterBuilder$PaddedNumber extends DateTimeFormatterBuilder$NumberFormatter {
  static override readonly $javaName: string = "org.joda.time.format.DateTimeFormatterBuilder$PaddedNumber";

  // @port java:org.joda.time.format.DateTimeFormatterBuilder$PaddedNumber#iMinPrintedDigits:I
  protected iMinPrintedDigits = 0;

  // @port java:org.joda.time.format.DateTimeFormatterBuilder$PaddedNumber#<init>(Lorg/joda/time/DateTimeFieldType;IZI)V
  protected init$OIZI(fieldType: DateTimeFieldType | null, maxParsedDigits: number, signed: boolean, minPrintedDigits: number): void {
    super.init$OIZ(fieldType, maxParsedDigits, signed);
    this.iMinPrintedDigits = minPrintedDigits;
  }
  static new$OIZI(fieldType: DateTimeFieldType | null, maxParsedDigits: number, signed: boolean, minPrintedDigits: number): DateTimeFormatterBuilder$PaddedNumber {
    const o = new DateTimeFormatterBuilder$PaddedNumber();
    o.init$OIZI(fieldType, maxParsedDigits, signed, minPrintedDigits);
    return o;
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder$PaddedNumber#estimatePrintedLength()I
  override estimatePrintedLength(): number {
    return this.iMaxParsedDigits;
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder$PaddedNumber#printTo(Ljava/lang/StringBuffer;JLorg/joda/time/Chronology;ILorg/joda/time/DateTimeZone;Ljava/util/Locale;)V
  override printTo$StringBufferJChronologyIDateTimeZoneLocale(buf: JavaStringBuffer | null, instant: bigint, chrono: Chronology | null, _displayOffset: number, _displayZone: DateTimeZone | null, _locale: JavaLocale | null): void {
    try {
      const field = this.iFieldType$$DateTimeFormatterBuilder$NumberFormatter!.getField(chrono);
      FormatUtils.appendPaddedInteger$OII(buf, field!.get(instant), this.iMinPrintedDigits);
    } catch ($e) {
      caught($e, "RuntimeException");
      DateTimeFormatterBuilder.appendUnknownString(buf, this.iMinPrintedDigits);
    }
  }
}

// @port java:org.joda.time.format.DateTimeFormatterBuilder$UnpaddedNumber
// A decimal field value printed with no padding.
export class DateTimeFormatterBuilder$UnpaddedNumber extends DateTimeFormatterBuilder$NumberFormatter {
  static override readonly $javaName: string = "org.joda.time.format.DateTimeFormatterBuilder$UnpaddedNumber";

  // @port java:org.joda.time.format.DateTimeFormatterBuilder$UnpaddedNumber#<init>(Lorg/joda/time/DateTimeFieldType;IZ)V
  protected override init$OIZ(fieldType: DateTimeFieldType | null, maxParsedDigits: number, signed: boolean): void {
    super.init$OIZ(fieldType, maxParsedDigits, signed);
  }
  static new$OIZ(fieldType: DateTimeFieldType | null, maxParsedDigits: number, signed: boolean): DateTimeFormatterBuilder$UnpaddedNumber {
    const o = new DateTimeFormatterBuilder$UnpaddedNumber();
    o.init$OIZ(fieldType, maxParsedDigits, signed);
    return o;
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder$UnpaddedNumber#estimatePrintedLength()I
  override estimatePrintedLength(): number {
    return this.iMaxParsedDigits;
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder$UnpaddedNumber#printTo(Ljava/lang/StringBuffer;JLorg/joda/time/Chronology;ILorg/joda/time/DateTimeZone;Ljava/util/Locale;)V
  override printTo$StringBufferJChronologyIDateTimeZoneLocale(buf: JavaStringBuffer | null, instant: bigint, chrono: Chronology | null, _displayOffset: number, _displayZone: DateTimeZone | null, _locale: JavaLocale | null): void {
    try {
      const field = this.iFieldType$$DateTimeFormatterBuilder$NumberFormatter!.getField(chrono);
      FormatUtils.appendUnpaddedInteger$OI(buf, field!.get(instant));
    } catch ($e) {
      caught($e, "RuntimeException");
      buf!.appendChar(0xfffd);
    }
  }
}

// @port java:org.joda.time.format.DateTimeFormatterBuilder$StringLiteral
// A text, printed as is and parsed case-insensitively (String.regionMatches).
export class DateTimeFormatterBuilder$StringLiteral implements DateTimePrinter, DateTimeParser {
  static readonly $javaName: string = "org.joda.time.format.DateTimeFormatterBuilder$StringLiteral";

  // @port java:org.joda.time.format.DateTimeFormatterBuilder$StringLiteral#iValue:Ljava/lang/String;
  private iValue$$DateTimeFormatterBuilder$StringLiteral: string | null = null;

  // @port java:org.joda.time.format.DateTimeFormatterBuilder$StringLiteral#<init>(Ljava/lang/String;)V
  protected init$S(value: string | null): void {
    // super(): java.lang.Object
    this.iValue$$DateTimeFormatterBuilder$StringLiteral = value;
  }
  static new$S(value: string | null): DateTimeFormatterBuilder$StringLiteral {
    const o = new DateTimeFormatterBuilder$StringLiteral();
    o.init$S(value);
    return o;
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder$StringLiteral#estimatePrintedLength()I
  estimatePrintedLength(): number {
    return this.iValue$$DateTimeFormatterBuilder$StringLiteral!.length;
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder$StringLiteral#printTo(Ljava/lang/StringBuffer;JLorg/joda/time/Chronology;ILorg/joda/time/DateTimeZone;Ljava/util/Locale;)V
  printTo$StringBufferJChronologyIDateTimeZoneLocale(buf: JavaStringBuffer | null, _instant: bigint, _chrono: Chronology | null, _displayOffset: number, _displayZone: DateTimeZone | null, _locale: JavaLocale | null): void {
    buf!.append(this.iValue$$DateTimeFormatterBuilder$StringLiteral);
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder$StringLiteral#estimateParsedLength()I
  estimateParsedLength(): number {
    return this.iValue$$DateTimeFormatterBuilder$StringLiteral!.length;
  }

  // @port java:org.joda.time.format.DateTimeFormatterBuilder$StringLiteral#parseInto(Lorg/joda/time/format/DateTimeParserBucket;Ljava/lang/String;I)I
  parseInto(_bucket: DateTimeParserBucket | null, text: string | null, position: number): number {
    if (javaRegionMatches(text!, true, position, this.iValue$$DateTimeFormatterBuilder$StringLiteral, 0, this.iValue$$DateTimeFormatterBuilder$StringLiteral!.length)) {
      return (position + this.iValue$$DateTimeFormatterBuilder$StringLiteral!.length) | 0;
    }
    return ~position;
  }
}

registerClass(DateTimeFormatterBuilder);
registerClass(DateTimeFormatterBuilder$MatchingParser);
registerClass(DateTimeFormatterBuilder$Composite);
registerClass(DateTimeFormatterBuilder$TimeZoneOffset);
registerClass(DateTimeFormatterBuilder$Fraction);
registerClass(DateTimeFormatterBuilder$CharacterLiteral);
registerClass(DateTimeFormatterBuilder$NumberFormatter);
registerClass(DateTimeFormatterBuilder$PaddedNumber);
registerClass(DateTimeFormatterBuilder$UnpaddedNumber);
registerClass(DateTimeFormatterBuilder$StringLiteral);
