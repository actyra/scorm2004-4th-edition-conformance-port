// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.field.DecoratedDurationField
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/field/DecoratedDurationField.java
// (Vineflower's text is the same).
//
// Only the members the Joda slice reaches are translated (docs/design/joda-slice.md): not
// getValueAsLong, getMillis, add, getDifferenceAsLong and getUnitMillis, which its one translated
// subclass, ScaledDurationField, overrides (add, getUnitMillis) or which are not reached at all. The class
// is concrete in Java, but no reached code instantiates it (ledger/joda-slice.json: "instantiated": false),
// so it is abstract here: the abstract methods it leaves open are the ones ScaledDurationField implements.
import { registerClass } from "../../../../java/classes.ts";
import { throwJava } from "../../../../java/runtime.ts";
import type { DurationField } from "../DurationField.ts";
import type { DurationFieldType } from "../DurationFieldType.ts";
import { BaseDurationField } from "./BaseDurationField.ts";

export abstract class DecoratedDurationField extends BaseDurationField {
  static override readonly $javaName: string = "org.joda.time.field.DecoratedDurationField";

  // @port java:org.joda.time.field.DecoratedDurationField#iField:Lorg/joda/time/DurationField;
  private iField$$DecoratedDurationField: DurationField | null = null;

  // @port java:org.joda.time.field.DecoratedDurationField#<init>(Lorg/joda/time/DurationField;Lorg/joda/time/DurationFieldType;)V
  protected init$OO(field: DurationField | null, type: DurationFieldType | null): void {
    super.init$O(type);
    if (field === null) {
      throwJava("IllegalArgumentException", "The field must not be null");
    }
    if (!field.isSupported()) {
      throwJava("IllegalArgumentException", "The field must be supported");
    }
    this.iField$$DecoratedDurationField = field;
  }

  // @port java:org.joda.time.field.DecoratedDurationField#getWrappedField()Lorg/joda/time/DurationField;
  getWrappedField(): DurationField | null {
    return this.iField$$DecoratedDurationField;
  }

  // @port java:org.joda.time.field.DecoratedDurationField#isPrecise()Z
  override isPrecise(): boolean {
    return this.iField$$DecoratedDurationField!.isPrecise();
  }
}

registerClass(DecoratedDurationField);
