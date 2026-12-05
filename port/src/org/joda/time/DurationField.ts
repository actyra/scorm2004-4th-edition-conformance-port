// @port java:org.joda.time.DurationField
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/DurationField.java (Vineflower's text is
// the same). implements java.lang.Comparable: compareTo(Object) keeps its bare name.
//
// The slice reaches only the constructor (docs/design/joda-slice.md): the concrete subtract methods are
// not reached. The abstract methods are declared as the translated subclasses implement them, with the
// names ledger/ts-names.json gives the family (add's two overloads are add$JI and add$JJ); the others are
// declared when a translated class implements or calls them.
import { registerClass } from "../../../java/classes.ts";
import type { DurationFieldType } from "./DurationFieldType.ts";

export abstract class DurationField {
  static readonly $javaName: string = "org.joda.time.DurationField";

  // @port java:org.joda.time.DurationField#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
  }

  abstract getType(): DurationFieldType | null;
  abstract getName(): string | null;
  abstract isSupported(): boolean;
  abstract isPrecise(): boolean;
  abstract getUnitMillis(): bigint;
  abstract add$JI(instant: bigint, value: number): bigint;
  abstract add$JJ(instant: bigint, value: bigint): bigint;
  abstract compareTo(durationField: unknown): number;
}

registerClass(DurationField);
