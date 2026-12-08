// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.format.DateTimePrinter
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/format/DateTimePrinter.java (Vineflower's
// text is the same). A Java interface: no run-time form. It declares the methods reached code calls through
// a DateTimePrinter reference (invokeinterface in DateTimeFormatter and DateTimeFormatterBuilder's
// Composite): estimatePrintedLength and printTo(StringBuffer, long, Chronology, int, DateTimeZone, Locale).
// The Writer and ReadablePartial printTo overloads are not called through it in the slice.
// ledger/joda-slice.json lists no member of the interface itself (a call through it is accounted for by
// each implementation), so the signatures carry no member tags.
//
// Within the slice every implementation is a nested class of DateTimeFormatterBuilder: Composite,
// TimeZoneOffset, Fraction, CharacterLiteral, NumberFormatter (PaddedNumber, UnpaddedNumber) and
// StringLiteral.
import type { JavaLocale } from "../../../../java/Locale.ts";
import type { JavaStringBuffer } from "../../../../java/StringBuffer.ts";
import type { Chronology } from "../Chronology.ts";
import type { DateTimeZone } from "../DateTimeZone.ts";

export interface DateTimePrinter {
  estimatePrintedLength(): number;
  printTo$StringBufferJChronologyIDateTimeZoneLocale(buf: JavaStringBuffer | null, instant: bigint, chrono: Chronology | null, displayOffset: number, displayZone: DateTimeZone | null, locale: JavaLocale | null): void;
}
