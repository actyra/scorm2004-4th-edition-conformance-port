// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.chrono.ISOChronology
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/chrono/ISOChronology.java. Vineflower's
// text is the same, except that it writes the static initializer as field initializers in declaration
// order (INSTANCE_UTC first); the bytecode's <clinit> runs CFR's order (cCache at 0-7, cFastCache at 10-15,
// INSTANCE_UTC at 18-28, the put at 31-40), which $clinit follows. `synchronized (cCache)` in getInstance
// has no effect on one thread.
//
// Only the members the Joda slice reaches are translated (docs/design/joda-slice.md): not writeReplace or
// the nested Stub. FAST_CACHE_SIZE is a compile-time constant javac folded into its uses (the 64 below).
//
// Lazy ($lazyInit): the static initializer constructs GregorianChronology.getInstanceUTC() and reads
// DateTimeZone.UTC, both in the Joda class cycle (translation-conventions.md section 3). Every static is
// private, so there are no getters; $clinit first restores every static to its JVM default.
//
// The fast cache is indexed by System.identityHashCode(zone) & 0x3F, which is 1 for every zone under the
// oracle's -XX:hashCode=2 (runtime.ts javaIdentityHashCode), so every zone shares slot 1, a run the JVM can
// have. cCache is a HashMap keyed by DateTimeZone, whose equals and hashCode are the zone's own.
//
// Casts that cannot fail (translation-conventions.md section 4, "Casts"): (ISOChronology) cCache.get(zone),
// since cCache is private and only ISOChronology values are put; (DividedDateTimeField)
// fields.centuryOfEra in assemble, read right after it is assigned a new DividedDateTimeField.
import { initClass, registerClass } from "../../../../java/classes.ts";
import { JavaHashMap } from "../../../../java/collections.ts";
import { aset, at, javaIdentityHashCode } from "../../../../java/runtime.ts";
import type { Chronology } from "../Chronology.ts";
import { AssembledChronology, DateTimeFieldType, DateTimeZone, DividedDateTimeField, GregorianChronology, ISOYearOfEraDateTimeField, RemainderDateTimeField, ZonedChronology } from "../cycle.ts";
import type { AssembledChronology$Fields } from "../cycle.ts";

export class ISOChronology extends AssembledChronology {
  static override readonly $javaName: string = "org.joda.time.chrono.ISOChronology";
  static readonly $lazyInit = true;

  // @port java:org.joda.time.chrono.ISOChronology#INSTANCE_UTC:Lorg/joda/time/chrono/ISOChronology;
  private static INSTANCE_UTC: ISOChronology | null = null;
  // @port java:org.joda.time.chrono.ISOChronology#cFastCache:[Lorg/joda/time/chrono/ISOChronology;
  private static cFastCache: (ISOChronology | null)[] | null = null;
  // @port java:org.joda.time.chrono.ISOChronology#cCache:Ljava/util/Map;
  private static cCache: JavaHashMap<DateTimeZone | null, ISOChronology> | null = null;

  // @port java:org.joda.time.chrono.ISOChronology#getInstanceUTC()Lorg/joda/time/chrono/ISOChronology;
  static getInstanceUTC(): ISOChronology | null {
    initClass(ISOChronology);
    return ISOChronology.INSTANCE_UTC;
  }

  // @port java:org.joda.time.chrono.ISOChronology#getInstance()Lorg/joda/time/chrono/ISOChronology;
  static getInstance$(): ISOChronology {
    initClass(ISOChronology);
    return ISOChronology.getInstance$DateTimeZone(DateTimeZone.getDefault());
  }

  // @port java:org.joda.time.chrono.ISOChronology#getInstance(Lorg/joda/time/DateTimeZone;)Lorg/joda/time/chrono/ISOChronology;
  static getInstance$DateTimeZone(zone: DateTimeZone | null): ISOChronology {
    initClass(ISOChronology);
    if (zone === null) {
      zone = DateTimeZone.getDefault();
    }
    const index = javaIdentityHashCode(zone) & 0x3f;
    let chrono = at(ISOChronology.cFastCache, index);
    if (chrono !== null && chrono.getZone() === zone) {
      return chrono;
    }
    const map = ISOChronology.cCache!;
    // synchronized (map): one thread.
    chrono = map.get(zone);
    if (chrono === null) {
      chrono = ISOChronology.new$O(ZonedChronology.getInstance$ChronologyDateTimeZone(ISOChronology.INSTANCE_UTC, zone));
      ISOChronology.cCache!.put(zone, chrono);
    }
    aset(ISOChronology.cFastCache, index, chrono);
    return chrono;
  }

  // @port java:org.joda.time.chrono.ISOChronology#<init>(Lorg/joda/time/Chronology;)V
  protected init$O(base: Chronology | null): void {
    super.init$OO(base, null);
  }
  private static new$O(base: Chronology | null): ISOChronology {
    initClass(ISOChronology);
    const o = new ISOChronology();
    o.init$O(base);
    return o;
  }

  // @port java:org.joda.time.chrono.ISOChronology#withUTC()Lorg/joda/time/Chronology;
  override withUTC(): Chronology | null {
    return ISOChronology.INSTANCE_UTC;
  }

  // @port java:org.joda.time.chrono.ISOChronology#withZone(Lorg/joda/time/DateTimeZone;)Lorg/joda/time/Chronology;
  override withZone(zone: DateTimeZone | null): Chronology | null {
    if (zone === null) {
      zone = DateTimeZone.getDefault();
    }
    if (zone === this.getZone()) {
      return this;
    }
    return ISOChronology.getInstance$DateTimeZone(zone);
  }

  // @port java:org.joda.time.chrono.ISOChronology#toString()Ljava/lang/String;
  override toString(): string {
    let str = "ISOChronology";
    const zone = this.getZone();
    if (zone !== null) {
      str = str + "[" + zone.getID() + "]";
    }
    return str;
  }

  // @port java:org.joda.time.chrono.ISOChronology#assemble(Lorg/joda/time/chrono/AssembledChronology$Fields;)V
  protected override assemble(fields: AssembledChronology$Fields): void {
    if (this.getBase()!.getZone() === DateTimeZone.UTC) {
      fields.centuryOfEra = DividedDateTimeField.new$OOI(ISOYearOfEraDateTimeField.INSTANCE, DateTimeFieldType.centuryOfEra(), 100);
      fields.yearOfCentury = RemainderDateTimeField.new$OO(fields.centuryOfEra as DividedDateTimeField, DateTimeFieldType.yearOfCentury());
      fields.weekyearOfCentury = RemainderDateTimeField.new$OO(fields.centuryOfEra as DividedDateTimeField, DateTimeFieldType.weekyearOfCentury());
      fields.centuries = fields.centuryOfEra.getDurationField();
    }
  }

  // @port java:org.joda.time.chrono.ISOChronology#<clinit>()V
  static $clinit(): void {
    // Every static starts at its JVM default, as in a fresh class loader.
    ISOChronology.INSTANCE_UTC = null;
    ISOChronology.cFastCache = null;
    ISOChronology.cCache = null;
    ISOChronology.cCache = JavaHashMap.new$() as JavaHashMap<DateTimeZone | null, ISOChronology>;
    ISOChronology.cFastCache = new Array<ISOChronology | null>(64).fill(null);
    ISOChronology.INSTANCE_UTC = ISOChronology.new$O(GregorianChronology.getInstanceUTC());
    ISOChronology.cCache.put(DateTimeZone.UTC, ISOChronology.INSTANCE_UTC);
  }
}

registerClass(ISOChronology);
