// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.DurationField
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/DurationField.java (Vineflower's text is
// the same). implements java.lang.Comparable: compareTo(Object) keeps its bare name.
//
// The slice reaches only the constructor (docs/design/joda-slice.md): the concrete subtract methods are
// not reached. An abstract method is declared here when reached code calls it through a DurationField
// reference, with the name ledger/ts-names.json gives the family (add's two overloads are add$JI and
// add$JJ). Such a call reaches the method in every instantiated subclass, so each concrete translated
// subclass has it among its reached members and implements it. getName is not declared: no reached code
// calls it through a DurationField (MillisDurationField, which is instantiated, does not reach it), so
// BaseDurationField and UnsupportedDurationField declare their own.
import { registerClass } from "../../../java/classes.ts";
import type { DurationFieldType } from "./DurationFieldType.ts";

export abstract class DurationField {
  static readonly $javaName: string = "org.joda.time.DurationField";

  // @port java:org.joda.time.DurationField#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
  }

  abstract getType(): DurationFieldType | null;
  abstract isSupported(): boolean;
  abstract isPrecise(): boolean;
  abstract getUnitMillis(): bigint;
  abstract add$JI(instant: bigint, value: number): bigint;
  abstract add$JJ(instant: bigint, value: bigint): bigint;
  abstract compareTo(durationField: unknown): number;
}

registerClass(DurationField);
