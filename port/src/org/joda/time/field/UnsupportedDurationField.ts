// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.field.UnsupportedDurationField
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/field/UnsupportedDurationField.java
// (Vineflower's text is the same). implements java.io.Serializable: a marker interface with no members.
// `synchronized` (getInstance) has no effect on one thread.
//
// Only the members the Joda slice reaches are translated (docs/design/joda-slice.md): not getValue,
// getValueAsLong, getMillis, getDifference and getDifferenceAsLong (each throws unsupported()), nor
// readResolve.
//
// cCache is a static with no static initializer: the JVM gives it null when the class loads. $clinit
// below (no <clinit> in the class file, so no tag) does the same, so that reinitializeClasses() gives each
// replay scenario the empty cache a fresh class loader gives the oracle (as LogFlagHandler.mSCORunning).
import { registerClass } from "../../../../java/classes.ts";
import { JavaHashMap } from "../../../../java/collections.ts";
import { javaHashCode } from "../../../../java/Hashtable.ts";
import { JavaException } from "../../../../java/runtime.ts";
import { DurationField } from "../DurationField.ts";
import type { DurationFieldType } from "../DurationFieldType.ts";

export class UnsupportedDurationField extends DurationField {
  static override readonly $javaName: string = "org.joda.time.field.UnsupportedDurationField";

  // @port java:org.joda.time.field.UnsupportedDurationField#cCache:Ljava/util/HashMap;
  private static cCache: JavaHashMap<DurationFieldType | null, UnsupportedDurationField> | null = null;

  // @port java:org.joda.time.field.UnsupportedDurationField#iType:Lorg/joda/time/DurationFieldType;
  private iType$$UnsupportedDurationField: DurationFieldType | null = null;

  static $clinit(): void {
    // No <clinit> in the class file: the static starts at the JVM default, null, when the class loads.
    UnsupportedDurationField.cCache = null;
  }

  // @port java:org.joda.time.field.UnsupportedDurationField#getInstance(Lorg/joda/time/DurationFieldType;)Lorg/joda/time/field/UnsupportedDurationField;
  static getInstance(type: DurationFieldType | null): UnsupportedDurationField {
    let field: UnsupportedDurationField | null;
    if (UnsupportedDurationField.cCache === null) {
      UnsupportedDurationField.cCache = JavaHashMap.new$I(7) as JavaHashMap<DurationFieldType | null, UnsupportedDurationField>;
      field = null;
    } else {
      field = UnsupportedDurationField.cCache.get(type);
    }
    if (field === null) {
      field = UnsupportedDurationField.new$O(type);
      UnsupportedDurationField.cCache.put(type, field);
    }
    return field;
  }

  // @port java:org.joda.time.field.UnsupportedDurationField#<init>(Lorg/joda/time/DurationFieldType;)V
  private init$O(type: DurationFieldType | null): void {
    super.init$();
    this.iType$$UnsupportedDurationField = type;
  }
  private static new$O(type: DurationFieldType | null): UnsupportedDurationField {
    const o = new UnsupportedDurationField();
    o.init$O(type);
    return o;
  }

  // @port java:org.joda.time.field.UnsupportedDurationField#getType()Lorg/joda/time/DurationFieldType;
  override getType(): DurationFieldType | null {
    return this.iType$$UnsupportedDurationField;
  }

  // @port java:org.joda.time.field.UnsupportedDurationField#getName()Ljava/lang/String;
  getName(): string | null {
    return this.iType$$UnsupportedDurationField!.getName();
  }

  // @port java:org.joda.time.field.UnsupportedDurationField#isSupported()Z
  override isSupported(): boolean {
    return false;
  }

  // @port java:org.joda.time.field.UnsupportedDurationField#isPrecise()Z
  override isPrecise(): boolean {
    return true;
  }

  // @port java:org.joda.time.field.UnsupportedDurationField#add(JI)J
  override add$JI(_instant: bigint, _value: number): bigint {
    throw this.unsupported();
  }

  // @port java:org.joda.time.field.UnsupportedDurationField#add(JJ)J
  override add$JJ(_instant: bigint, _value: bigint): bigint {
    throw this.unsupported();
  }

  // @port java:org.joda.time.field.UnsupportedDurationField#getUnitMillis()J
  override getUnitMillis(): bigint {
    return 0n;
  }

  // @port java:org.joda.time.field.UnsupportedDurationField#compareTo(Ljava/lang/Object;)I
  override compareTo(_durationField: unknown): number {
    return 0;
  }

  // @port java:org.joda.time.field.UnsupportedDurationField#equals(Ljava/lang/Object;)Z
  equals(obj: unknown): boolean {
    if (this === obj) {
      return true;
    }
    if (obj instanceof UnsupportedDurationField) {
      const other = obj;
      // The ternary `other.getName() == null ? getName() == null : other.getName().equals(getName())`,
      // written as two statements so that only its dead half is exempted from coverage.
      // Dead in the original: getName() is the type's name, Joda 1.1's only DurationFieldType subclass is constructed with literal names (DurationFieldType.$clinit), and a null type throws in getName() first.
      /* node:coverage ignore next */
      if (other.getName() === null) return this.getName() === null;
      return other.getName() === this.getName();
    }
    return false;
  }

  // @port java:org.joda.time.field.UnsupportedDurationField#hashCode()I
  hashCode(): number {
    // String.hashCode() of the name; never null (see equals).
    return javaHashCode(this.getName() as string);
  }

  // @port java:org.joda.time.field.UnsupportedDurationField#toString()Ljava/lang/String;
  override toString(): string {
    return "UnsupportedDurationField[" + this.getName() + "]";
  }

  // @port java:org.joda.time.field.UnsupportedDurationField#unsupported()Ljava/lang/UnsupportedOperationException;
  private unsupported(): JavaException {
    // StringBuffer.append(Object): String.valueOf(iType), which is iType.toString(), or "null".
    return new JavaException("UnsupportedOperationException", String(this.iType$$UnsupportedDurationField) + " field is unsupported");
  }
}

registerClass(UnsupportedDurationField);
