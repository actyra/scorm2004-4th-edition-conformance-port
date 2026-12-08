// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.DateTimeField
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/DateTimeField.java (Vineflower's text is
// the same). Every method of the Java class is abstract; the slice reaches only the constructor
// (docs/design/joda-slice.md).
//
// An abstract method is declared here when reached code calls it through a DateTimeField reference
// (translation-conventions.md section 4, "Abstract methods of a partly reached class"), with the name
// ledger/ts-names.json gives the family. The fifteen below are those calls, read from the bytecode of
// every reached member of the slice (invokevirtual with owner org/joda/time/DateTimeField). Such a call
// reaches the method in every instantiated subclass, so each concrete translated subclass implements it,
// itself or through a translated superclass. getName, isLenient, getAsText and the partial-based overloads
// are not declared: no reached code calls them through a DateTimeField.
//
// java.util.Locale is not modeled: the one reached method that takes one, set(long, String, Locale), passes
// it to convertText, which does not read it. It is typed unknown.
import { registerClass } from "../../../java/classes.ts";
import type { DateTimeFieldType } from "./DateTimeFieldType.ts";
import type { DurationField } from "./DurationField.ts";

export abstract class DateTimeField {
  static readonly $javaName: string = "org.joda.time.DateTimeField";

  // @port java:org.joda.time.DateTimeField#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
  }

  abstract getType(): DateTimeFieldType | null;
  abstract isSupported(): boolean;
  abstract get(instant: bigint): number;
  abstract add$JI(instant: bigint, value: number): bigint;
  abstract set$JI(instant: bigint, value: number): bigint;
  abstract set$JSO(instant: bigint, text: string | null, locale: unknown): bigint;
  abstract getDurationField(): DurationField | null;
  abstract getRangeDurationField(): DurationField | null;
  abstract isLeap(instant: bigint): boolean;
  abstract getLeapDurationField(): DurationField | null;
  abstract getMinimumValue$(): number;
  abstract getMaximumValue$(): number;
  abstract getMaximumValue$J(instant: bigint): number;
  abstract roundFloor(instant: bigint): bigint;
  abstract remainder(instant: bigint): bigint;
}

registerClass(DateTimeField);
