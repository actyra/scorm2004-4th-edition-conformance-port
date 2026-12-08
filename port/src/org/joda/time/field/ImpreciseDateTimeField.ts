// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.field.ImpreciseDateTimeField
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/field/ImpreciseDateTimeField.java
// (Vineflower's text is the same), with its inner class ImpreciseDateTimeField$LinkedDurationField.
//
// Only the members the Joda slice reaches are translated (docs/design/joda-slice.md): the constructor,
// getDurationField and the two fields; not getDifference, getDifferenceAsLong and getDurationUnitMillis, nor
// LinkedDurationField's getValue, getValueAsLong, getMillis, getDifference and getDifferenceAsLong. An
// abstract class: init$OJ and no factory. Java redeclares get, set(long, int), add(long, int), add(long,
// long), getRangeDurationField and roundFloor abstract; DateTimeField already declares all of them but
// add(long, long), which LinkedDurationField.add(long, long) calls through an ImpreciseDateTimeField
// reference, so only add$JJ is declared here. add(long, int) stays BaseDateTimeField's in TypeScript; every
// translated subclass overrides it, as Java requires. getDurationField is final in Java. iUnitMillis is
// package-private (final long), read by LinkedDurationField, so it has no modifier here.
//
// LinkedDurationField is a non-static inner class: this$0 is the enclosing field, assigned after the
// superclass constructor, as the class file does it (javap -c: invokespecial at offset 2, putfield this$0
// at 7).
import { registerClass } from "../../../../java/classes.ts";
import type { DateTimeFieldType } from "../DateTimeFieldType.ts";
import type { DurationField } from "../DurationField.ts";
import type { DurationFieldType } from "../DurationFieldType.ts";
import { BaseDateTimeField } from "../cycle.ts";
import { BaseDurationField } from "./BaseDurationField.ts";

export abstract class ImpreciseDateTimeField extends BaseDateTimeField {
  static override readonly $javaName: string = "org.joda.time.field.ImpreciseDateTimeField";

  // @port java:org.joda.time.field.ImpreciseDateTimeField#iUnitMillis:J
  iUnitMillis$$ImpreciseDateTimeField: bigint = 0n;
  // @port java:org.joda.time.field.ImpreciseDateTimeField#iDurationField:Lorg/joda/time/DurationField;
  private iDurationField$$ImpreciseDateTimeField: DurationField | null = null;

  // @port java:org.joda.time.field.ImpreciseDateTimeField#<init>(Lorg/joda/time/DateTimeFieldType;J)V
  protected init$OJ(type: DateTimeFieldType | null, unitMillis: bigint): void {
    super.init$O(type);
    this.iUnitMillis$$ImpreciseDateTimeField = unitMillis;
    this.iDurationField$$ImpreciseDateTimeField = ImpreciseDateTimeField$LinkedDurationField.new$OO(this, type!.getDurationType());
  }

  abstract add$JJ(instant: bigint, value: bigint): bigint;

  // @port java:org.joda.time.field.ImpreciseDateTimeField#getDurationField()Lorg/joda/time/DurationField;
  override getDurationField(): DurationField | null {
    return this.iDurationField$$ImpreciseDateTimeField;
  }
}

// @port java:org.joda.time.field.ImpreciseDateTimeField$LinkedDurationField
// The imprecise field's duration field: its unit is the field's average unit, and adding goes through the
// field.
export class ImpreciseDateTimeField$LinkedDurationField extends BaseDurationField {
  static override readonly $javaName: string = "org.joda.time.field.ImpreciseDateTimeField$LinkedDurationField";

  // @port java:org.joda.time.field.ImpreciseDateTimeField$LinkedDurationField#this$0:Lorg/joda/time/field/ImpreciseDateTimeField;
  private this$0: ImpreciseDateTimeField | null = null;

  // @port java:org.joda.time.field.ImpreciseDateTimeField$LinkedDurationField#<init>(Lorg/joda/time/field/ImpreciseDateTimeField;Lorg/joda/time/DurationFieldType;)V
  protected init$OO(outer: ImpreciseDateTimeField | null, type: DurationFieldType | null): void {
    super.init$O(type);
    this.this$0 = outer;
  }
  static new$OO(outer: ImpreciseDateTimeField | null, type: DurationFieldType | null): ImpreciseDateTimeField$LinkedDurationField {
    const o = new ImpreciseDateTimeField$LinkedDurationField();
    o.init$OO(outer, type);
    return o;
  }

  // @port java:org.joda.time.field.ImpreciseDateTimeField$LinkedDurationField#isPrecise()Z
  override isPrecise(): boolean {
    return false;
  }

  // @port java:org.joda.time.field.ImpreciseDateTimeField$LinkedDurationField#getUnitMillis()J
  override getUnitMillis(): bigint {
    return this.this$0!.iUnitMillis$$ImpreciseDateTimeField;
  }

  // @port java:org.joda.time.field.ImpreciseDateTimeField$LinkedDurationField#add(JI)J
  override add$JI(instant: bigint, value: number): bigint {
    return this.this$0!.add$JI(instant, value);
  }

  // @port java:org.joda.time.field.ImpreciseDateTimeField$LinkedDurationField#add(JJ)J
  override add$JJ(instant: bigint, value: bigint): bigint {
    return this.this$0!.add$JJ(instant, value);
  }
}

registerClass(ImpreciseDateTimeField);
registerClass(ImpreciseDateTimeField$LinkedDurationField);
