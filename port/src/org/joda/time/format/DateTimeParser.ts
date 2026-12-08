// @port java:org.joda.time.format.DateTimeParser
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/format/DateTimeParser.java (Vineflower's
// text is the same). A Java interface: no run-time form. It declares the methods reached code calls through
// a DateTimeParser reference (invokeinterface in DateTimeFormatter and DateTimeFormatterBuilder's
// MatchingParser and Composite): estimateParsedLength and parseInto. ledger/joda-slice.json lists no member
// of the interface itself (a call through it is accounted for by each implementation), so the signatures
// carry no member tags.
//
// Within the slice every implementation is a nested class of DateTimeFormatterBuilder: Composite,
// TimeZoneOffset, Fraction, CharacterLiteral, NumberFormatter (PaddedNumber, UnpaddedNumber), StringLiteral
// and MatchingParser.
import type { DateTimeParserBucket } from "./DateTimeParserBucket.ts";

export interface DateTimeParser {
  estimateParsedLength(): number;
  parseInto(bucket: DateTimeParserBucket | null, text: string | null, position: number): number;
}
