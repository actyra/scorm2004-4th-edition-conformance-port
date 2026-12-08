// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.DurationFieldType
// @port java:org.joda.time.DurationFieldType$StandardDurationFieldType
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/DurationFieldType.java (Vineflower's text
// is the same). implements java.io.Serializable: a marker interface with no members.
//
// Only the members the Joda slice reaches are translated (docs/design/joda-slice.md): not
// getField(Chronology) and isSupported(Chronology), nor StandardDurationFieldType's getField and
// readResolve; the byte constants ERAS..MILLIS are compile-time constants javac folded into their users.
//
// The two classes form a cycle (the static initializer constructs the nested class, which extends the
// outer one). Both live in this module, so it is not a cycle of modules (translation-conventions.md
// section 4): the module declares both classes before registerClass runs the initializer, which reads
// nothing another class can change, so the class is initialized eagerly.
import { registerClass } from "../../../java/classes.ts";

export abstract class DurationFieldType {
  static readonly $javaName: string = "org.joda.time.DurationFieldType";

  // @port java:org.joda.time.DurationFieldType#ERAS_TYPE:Lorg/joda/time/DurationFieldType;
  static ERAS_TYPE: DurationFieldType | null = null;
  // @port java:org.joda.time.DurationFieldType#CENTURIES_TYPE:Lorg/joda/time/DurationFieldType;
  static CENTURIES_TYPE: DurationFieldType | null = null;
  // @port java:org.joda.time.DurationFieldType#WEEKYEARS_TYPE:Lorg/joda/time/DurationFieldType;
  static WEEKYEARS_TYPE: DurationFieldType | null = null;
  // @port java:org.joda.time.DurationFieldType#YEARS_TYPE:Lorg/joda/time/DurationFieldType;
  static YEARS_TYPE: DurationFieldType | null = null;
  // @port java:org.joda.time.DurationFieldType#MONTHS_TYPE:Lorg/joda/time/DurationFieldType;
  static MONTHS_TYPE: DurationFieldType | null = null;
  // @port java:org.joda.time.DurationFieldType#WEEKS_TYPE:Lorg/joda/time/DurationFieldType;
  static WEEKS_TYPE: DurationFieldType | null = null;
  // @port java:org.joda.time.DurationFieldType#DAYS_TYPE:Lorg/joda/time/DurationFieldType;
  static DAYS_TYPE: DurationFieldType | null = null;
  // @port java:org.joda.time.DurationFieldType#HALFDAYS_TYPE:Lorg/joda/time/DurationFieldType;
  static HALFDAYS_TYPE: DurationFieldType | null = null;
  // @port java:org.joda.time.DurationFieldType#HOURS_TYPE:Lorg/joda/time/DurationFieldType;
  static HOURS_TYPE: DurationFieldType | null = null;
  // @port java:org.joda.time.DurationFieldType#MINUTES_TYPE:Lorg/joda/time/DurationFieldType;
  static MINUTES_TYPE: DurationFieldType | null = null;
  // @port java:org.joda.time.DurationFieldType#SECONDS_TYPE:Lorg/joda/time/DurationFieldType;
  static SECONDS_TYPE: DurationFieldType | null = null;
  // @port java:org.joda.time.DurationFieldType#MILLIS_TYPE:Lorg/joda/time/DurationFieldType;
  static MILLIS_TYPE: DurationFieldType | null = null;

  // @port java:org.joda.time.DurationFieldType#iName:Ljava/lang/String;
  private iName: string | null = null;

  // @port java:org.joda.time.DurationFieldType#<clinit>()V
  static $clinit(): void {
    DurationFieldType.ERAS_TYPE = DurationFieldType$StandardDurationFieldType.new$SB("eras", 1);
    DurationFieldType.CENTURIES_TYPE = DurationFieldType$StandardDurationFieldType.new$SB("centuries", 2);
    DurationFieldType.WEEKYEARS_TYPE = DurationFieldType$StandardDurationFieldType.new$SB("weekyears", 3);
    DurationFieldType.YEARS_TYPE = DurationFieldType$StandardDurationFieldType.new$SB("years", 4);
    DurationFieldType.MONTHS_TYPE = DurationFieldType$StandardDurationFieldType.new$SB("months", 5);
    DurationFieldType.WEEKS_TYPE = DurationFieldType$StandardDurationFieldType.new$SB("weeks", 6);
    DurationFieldType.DAYS_TYPE = DurationFieldType$StandardDurationFieldType.new$SB("days", 7);
    DurationFieldType.HALFDAYS_TYPE = DurationFieldType$StandardDurationFieldType.new$SB("halfdays", 8);
    DurationFieldType.HOURS_TYPE = DurationFieldType$StandardDurationFieldType.new$SB("hours", 9);
    DurationFieldType.MINUTES_TYPE = DurationFieldType$StandardDurationFieldType.new$SB("minutes", 10);
    DurationFieldType.SECONDS_TYPE = DurationFieldType$StandardDurationFieldType.new$SB("seconds", 11);
    DurationFieldType.MILLIS_TYPE = DurationFieldType$StandardDurationFieldType.new$SB("millis", 12);
  }

  // @port java:org.joda.time.DurationFieldType#<init>(Ljava/lang/String;)V
  protected init$S(name: string | null): void {
    // super(): java.lang.Object
    this.iName = name;
  }

  // @port java:org.joda.time.DurationFieldType#millis()Lorg/joda/time/DurationFieldType;
  static millis(): DurationFieldType | null {
    return DurationFieldType.MILLIS_TYPE;
  }

  // @port java:org.joda.time.DurationFieldType#seconds()Lorg/joda/time/DurationFieldType;
  static seconds(): DurationFieldType | null {
    return DurationFieldType.SECONDS_TYPE;
  }

  // @port java:org.joda.time.DurationFieldType#minutes()Lorg/joda/time/DurationFieldType;
  static minutes(): DurationFieldType | null {
    return DurationFieldType.MINUTES_TYPE;
  }

  // @port java:org.joda.time.DurationFieldType#hours()Lorg/joda/time/DurationFieldType;
  static hours(): DurationFieldType | null {
    return DurationFieldType.HOURS_TYPE;
  }

  // @port java:org.joda.time.DurationFieldType#halfdays()Lorg/joda/time/DurationFieldType;
  static halfdays(): DurationFieldType | null {
    return DurationFieldType.HALFDAYS_TYPE;
  }

  // @port java:org.joda.time.DurationFieldType#days()Lorg/joda/time/DurationFieldType;
  static days(): DurationFieldType | null {
    return DurationFieldType.DAYS_TYPE;
  }

  // @port java:org.joda.time.DurationFieldType#weeks()Lorg/joda/time/DurationFieldType;
  static weeks(): DurationFieldType | null {
    return DurationFieldType.WEEKS_TYPE;
  }

  // @port java:org.joda.time.DurationFieldType#weekyears()Lorg/joda/time/DurationFieldType;
  static weekyears(): DurationFieldType | null {
    return DurationFieldType.WEEKYEARS_TYPE;
  }

  // @port java:org.joda.time.DurationFieldType#months()Lorg/joda/time/DurationFieldType;
  static months(): DurationFieldType | null {
    return DurationFieldType.MONTHS_TYPE;
  }

  // @port java:org.joda.time.DurationFieldType#years()Lorg/joda/time/DurationFieldType;
  static years(): DurationFieldType | null {
    return DurationFieldType.YEARS_TYPE;
  }

  // @port java:org.joda.time.DurationFieldType#centuries()Lorg/joda/time/DurationFieldType;
  static centuries(): DurationFieldType | null {
    return DurationFieldType.CENTURIES_TYPE;
  }

  // @port java:org.joda.time.DurationFieldType#eras()Lorg/joda/time/DurationFieldType;
  static eras(): DurationFieldType | null {
    return DurationFieldType.ERAS_TYPE;
  }

  // @port java:org.joda.time.DurationFieldType#getName()Ljava/lang/String;
  getName(): string | null {
    return this.iName;
  }

  // @port java:org.joda.time.DurationFieldType#toString()Ljava/lang/String;
  // getName() is null only for a type built with a null name, and Joda 1.1 builds none: its only subclass
  // is constructed with the twelve literal names in $clinit. The cast records that; the result is unchanged.
  toString(): string {
    return this.getName() as string;
  }
}

/** DurationFieldType.StandardDurationFieldType: private static, final in effect (no subclass). */
export class DurationFieldType$StandardDurationFieldType extends DurationFieldType {
  static override readonly $javaName: string = "org.joda.time.DurationFieldType$StandardDurationFieldType";

  // @port java:org.joda.time.DurationFieldType$StandardDurationFieldType#iOrdinal:B
  private iOrdinal: number = 0;

  // @port java:org.joda.time.DurationFieldType$StandardDurationFieldType#<init>(Ljava/lang/String;B)V
  protected init$SB(name: string | null, ordinal: number): void {
    super.init$S(name);
    this.iOrdinal = ordinal;
  }
  static new$SB(name: string | null, ordinal: number): DurationFieldType$StandardDurationFieldType {
    const o = new DurationFieldType$StandardDurationFieldType();
    o.init$SB(name, ordinal);
    return o;
  }
}

registerClass(DurationFieldType);
registerClass(DurationFieldType$StandardDurationFieldType);
