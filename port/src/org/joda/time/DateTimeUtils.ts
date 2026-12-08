// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.DateTimeUtils
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/DateTimeUtils.java (Vineflower's text is
// the same), with its nested classes DateTimeUtils$MillisProvider and DateTimeUtils$SystemMillisProvider.
//
// Only the members the Joda slice reaches are translated (docs/design/joda-slice.md): not the protected
// constructor, the setCurrentMillis* methods and checkPermission, the interval, zone, period-type, duration
// and partial helpers, or the fixed and offset providers.
//
// Lazy ($lazyInit): in the Joda class cycle (its methods call ISOChronology), and the static initializer
// builds the system provider; $clinit first restores both statics to their JVM defaults.
//
// The current time. currentTimeMillis asks the provider, and the system provider asks
// System.currentTimeMillis(), which the port refuses (src/java/system.ts): only a null instant takes "now",
// and DateTimeValidator never passes one (docs/design/joda-slice.md section 8). Those branches are
// exempted from coverage with that reason.
import { initClass, registerClass } from "../../../java/classes.ts";
import { System } from "../../../java/system.ts";
import type { Chronology } from "./Chronology.ts";
import type { ReadableInstant } from "./ReadableInstant.ts";
import { ISOChronology } from "./cycle.ts";

export class DateTimeUtils {
  static readonly $javaName: string = "org.joda.time.DateTimeUtils";
  static readonly $lazyInit = true;

  // @port java:org.joda.time.DateTimeUtils#SYSTEM_MILLIS_PROVIDER:Lorg/joda/time/DateTimeUtils$SystemMillisProvider;
  private static SYSTEM_MILLIS_PROVIDER: DateTimeUtils$SystemMillisProvider | null = null;
  // @port java:org.joda.time.DateTimeUtils#cMillisProvider:Lorg/joda/time/DateTimeUtils$MillisProvider;
  private static cMillisProvider: DateTimeUtils$MillisProvider | null = null;

  // @port java:org.joda.time.DateTimeUtils#currentTimeMillis()J
  // Dead in the original: only a null instant takes the current time, and DateTimeValidator passes none (docs/design/joda-slice.md section 8).
  /* node:coverage ignore next */
  static currentTimeMillis(): bigint { initClass(DateTimeUtils); return DateTimeUtils.cMillisProvider!.getMillis(); }

  // @port java:org.joda.time.DateTimeUtils#getInstantMillis(Lorg/joda/time/ReadableInstant;)J
  static getInstantMillis(instant: ReadableInstant | null): bigint {
    initClass(DateTimeUtils);
    // Dead in the original: DateTimeValidator passes no null instant (docs/design/joda-slice.md section 8).
    /* node:coverage ignore next */
    if (instant === null) return DateTimeUtils.currentTimeMillis();
    return instant.getMillis();
  }

  // @port java:org.joda.time.DateTimeUtils#getInstantChronology(Lorg/joda/time/ReadableInstant;)Lorg/joda/time/Chronology;
  static getInstantChronology(instant: ReadableInstant | null): Chronology | null {
    initClass(DateTimeUtils);
    if (instant === null) {
      return ISOChronology.getInstance$();
    }
    const chrono = instant.getChronology();
    // Dead in the original: every ReadableInstant of the slice is a BaseDateTime, whose chronology is set only by its constructors, to checkChronology's result, DateTimeUtils.getChronology, which is never null.
    /* node:coverage ignore next */
    if (chrono === null) return ISOChronology.getInstance$();
    return chrono;
  }

  // @port java:org.joda.time.DateTimeUtils#getChronology(Lorg/joda/time/Chronology;)Lorg/joda/time/Chronology;
  static getChronology(chrono: Chronology | null): Chronology | null {
    initClass(DateTimeUtils);
    if (chrono === null) {
      return ISOChronology.getInstance$();
    }
    return chrono;
  }

  // @port java:org.joda.time.DateTimeUtils#<clinit>()V
  static $clinit(): void {
    // Every static starts at its JVM default, as in a fresh class loader.
    DateTimeUtils.SYSTEM_MILLIS_PROVIDER = null;
    DateTimeUtils.cMillisProvider = null;
    DateTimeUtils.SYSTEM_MILLIS_PROVIDER = DateTimeUtils$SystemMillisProvider.new$();
    DateTimeUtils.cMillisProvider = DateTimeUtils.SYSTEM_MILLIS_PROVIDER;
  }
}

// @port java:org.joda.time.DateTimeUtils$MillisProvider
// The source of "now": abstract, package-private.
export abstract class DateTimeUtils$MillisProvider {
  static readonly $javaName: string = "org.joda.time.DateTimeUtils$MillisProvider";

  // @port java:org.joda.time.DateTimeUtils$MillisProvider#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
  }

  abstract getMillis(): bigint;
}

// @port java:org.joda.time.DateTimeUtils$SystemMillisProvider
// "Now" from the system clock.
export class DateTimeUtils$SystemMillisProvider extends DateTimeUtils$MillisProvider {
  static override readonly $javaName: string = "org.joda.time.DateTimeUtils$SystemMillisProvider";

  // @port java:org.joda.time.DateTimeUtils$SystemMillisProvider#<init>()V
  protected override init$(): void {
    super.init$();
  }
  static new$(): DateTimeUtils$SystemMillisProvider {
    const o = new DateTimeUtils$SystemMillisProvider();
    o.init$();
    return o;
  }

  // @port java:org.joda.time.DateTimeUtils$SystemMillisProvider#getMillis()J
  // Dead in the original: reached only through currentTimeMillis, above.
  /* node:coverage ignore next */
  getMillis(): bigint { return System.currentTimeMillis(); }
}

registerClass(DateTimeUtils);
registerClass(DateTimeUtils$MillisProvider);
registerClass(DateTimeUtils$SystemMillisProvider);
