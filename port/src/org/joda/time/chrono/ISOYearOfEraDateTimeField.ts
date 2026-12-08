// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.chrono.ISOYearOfEraDateTimeField
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/chrono/ISOYearOfEraDateTimeField.java
// (Vineflower's text is the same). Package-private in Java.
//
// Only the members the Joda slice reaches are translated (docs/design/joda-slice.md): not add(long, long),
// the two addWrapField overloads, getDifference, getDifferenceAsLong, roundCeiling and readResolve.
//
// Lazy ($lazyInit; DecoratedDateTimeField is eager): the static initializer constructs the field over
// GregorianChronology.getInstanceUTC().year(), a class of the same module cycle that the barrel lists after
// this one (translation-conventions.md section 3). INSTANCE is package-static and read by ISOChronology, so
// it is a getter that initializes the class; this class's own code reads $INSTANCE. $clinit restores it to
// its JVM default first. The constructor is private: its factory is private and starts with initClass.
//
// `-year` is an int negation (`| 0`).
import { initClass, registerClass } from "../../../../java/classes.ts";
import type { DateTimeField } from "../DateTimeField.ts";
import { DateTimeFieldType, DecoratedDateTimeField, FieldUtils, GregorianChronology } from "../cycle.ts";

export class ISOYearOfEraDateTimeField extends DecoratedDateTimeField {
  static override readonly $javaName: string = "org.joda.time.chrono.ISOYearOfEraDateTimeField";
  static readonly $lazyInit = true;

  // @port java:org.joda.time.chrono.ISOYearOfEraDateTimeField#INSTANCE:Lorg/joda/time/DateTimeField;
  private static $INSTANCE: DateTimeField | null = null;

  /** The package static field INSTANCE: reading it initializes the class (getstatic). */
  static get INSTANCE(): DateTimeField | null {
    initClass(ISOYearOfEraDateTimeField);
    return ISOYearOfEraDateTimeField.$INSTANCE;
  }

  // @port java:org.joda.time.chrono.ISOYearOfEraDateTimeField#<init>()V
  // A private constructor: the factory is private; init$ stays protected, as the one it overrides is.
  protected override init$(): void {
    super.init$OO(GregorianChronology.getInstanceUTC()!.year(), DateTimeFieldType.yearOfEra());
  }
  private static new$(): ISOYearOfEraDateTimeField {
    initClass(ISOYearOfEraDateTimeField);
    const o = new ISOYearOfEraDateTimeField();
    o.init$();
    return o;
  }

  // @port java:org.joda.time.chrono.ISOYearOfEraDateTimeField#get(J)I
  override get(instant: bigint): number {
    const year = this.getWrappedField()!.get(instant);
    return year < 0 ? -year | 0 : year;
  }

  // @port java:org.joda.time.chrono.ISOYearOfEraDateTimeField#add(JI)J
  override add$JI(instant: bigint, years: number): bigint {
    return this.getWrappedField()!.add$JI(instant, years);
  }

  // @port java:org.joda.time.chrono.ISOYearOfEraDateTimeField#set(JI)J
  override set$JI(instant: bigint, year: number): bigint {
    FieldUtils.verifyValueBounds$DateTimeFieldIII(this, year, 0, this.getMaximumValue$());
    if (this.getWrappedField()!.get(instant) < 0) {
      year = -year | 0;
    }
    return super.set$JI(instant, year);
  }

  // @port java:org.joda.time.chrono.ISOYearOfEraDateTimeField#getMinimumValue()I
  override getMinimumValue$(): number {
    return 0;
  }

  // @port java:org.joda.time.chrono.ISOYearOfEraDateTimeField#getMaximumValue()I
  override getMaximumValue$(): number {
    return this.getWrappedField()!.getMaximumValue$();
  }

  // @port java:org.joda.time.chrono.ISOYearOfEraDateTimeField#roundFloor(J)J
  override roundFloor(instant: bigint): bigint {
    return this.getWrappedField()!.roundFloor(instant);
  }

  // @port java:org.joda.time.chrono.ISOYearOfEraDateTimeField#remainder(J)J
  override remainder(instant: bigint): bigint {
    return this.getWrappedField()!.remainder(instant);
  }

  // @port java:org.joda.time.chrono.ISOYearOfEraDateTimeField#<clinit>()V
  static $clinit(): void {
    // Every static starts at its JVM default, as in a fresh class loader.
    ISOYearOfEraDateTimeField.$INSTANCE = null;
    ISOYearOfEraDateTimeField.$INSTANCE = ISOYearOfEraDateTimeField.new$();
  }
}

registerClass(ISOYearOfEraDateTimeField);
