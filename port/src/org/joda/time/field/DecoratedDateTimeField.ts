// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.field.DecoratedDateTimeField
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/field/DecoratedDateTimeField.java
// (Vineflower's text is the same). Abstract in Java too.
//
// Only the members the Joda slice reaches are translated (docs/design/joda-slice.md): not isLenient,
// getMinimumValue(), getMaximumValue() and roundFloor, which every instantiated subclass (Offset-,
// Divided-, Remainder- and ZeroIsMaxDateTimeField) overrides, so they stay abstract here. getWrappedField
// is final in Java.
import { registerClass } from "../../../../java/classes.ts";
import { throwJava } from "../../../../java/runtime.ts";
import type { DateTimeField } from "../DateTimeField.ts";
import type { DateTimeFieldType } from "../DateTimeFieldType.ts";
import type { DurationField } from "../DurationField.ts";
import { BaseDateTimeField } from "../cycle.ts";

export abstract class DecoratedDateTimeField extends BaseDateTimeField {
  static override readonly $javaName: string = "org.joda.time.field.DecoratedDateTimeField";

  // @port java:org.joda.time.field.DecoratedDateTimeField#iField:Lorg/joda/time/DateTimeField;
  private iField$$DecoratedDateTimeField: DateTimeField | null = null;

  // @port java:org.joda.time.field.DecoratedDateTimeField#<init>(Lorg/joda/time/DateTimeField;Lorg/joda/time/DateTimeFieldType;)V
  protected init$OO(field: DateTimeField | null, type: DateTimeFieldType | null): void {
    super.init$O(type);
    if (field === null) {
      throwJava("IllegalArgumentException", "The field must not be null");
    }
    if (!field.isSupported()) {
      throwJava("IllegalArgumentException", "The field must be supported");
    }
    this.iField$$DecoratedDateTimeField = field;
  }

  // @port java:org.joda.time.field.DecoratedDateTimeField#getWrappedField()Lorg/joda/time/DateTimeField;
  getWrappedField(): DateTimeField | null {
    return this.iField$$DecoratedDateTimeField;
  }

  // @port java:org.joda.time.field.DecoratedDateTimeField#get(J)I
  override get(instant: bigint): number {
    return this.iField$$DecoratedDateTimeField!.get(instant);
  }

  // @port java:org.joda.time.field.DecoratedDateTimeField#set(JI)J
  override set$JI(instant: bigint, value: number): bigint {
    return this.iField$$DecoratedDateTimeField!.set$JI(instant, value);
  }

  // @port java:org.joda.time.field.DecoratedDateTimeField#getDurationField()Lorg/joda/time/DurationField;
  override getDurationField(): DurationField | null {
    return this.iField$$DecoratedDateTimeField!.getDurationField();
  }

  // @port java:org.joda.time.field.DecoratedDateTimeField#getRangeDurationField()Lorg/joda/time/DurationField;
  override getRangeDurationField(): DurationField | null {
    return this.iField$$DecoratedDateTimeField!.getRangeDurationField();
  }
}

registerClass(DecoratedDateTimeField);
