// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.base.AbstractInstant
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/base/AbstractInstant.java (Vineflower's
// text is the same). implements ReadableInstant (an interface: src/org/joda/time/ReadableInstant.ts).
//
// Only the members the Joda slice reaches are translated (docs/design/joda-slice.md): the constructor,
// equals, hashCode, compareTo and toString(). getMillis and getChronology are declared abstract: the
// slice's subclass BaseDateTime implements them.
//
// `o instanceof ReadableInstant` is `o instanceof AbstractInstant` here: the slice's ReadableInstant
// implementations are this class's subclasses only (ledger/joda-slice.json: no other class implements
// org.joda.time.ReadableInstant), and a TypeScript interface has no run-time form to test.
import { registerClass } from "../../../../java/classes.ts";
import { javaCheckCast, javaEquals, javaLongToInt, javaLongUshr, javaObjectHashCode } from "../../../../java/runtime.ts";
import type { Chronology } from "../Chronology.ts";
import type { ReadableInstant } from "../ReadableInstant.ts";
import { ISODateTimeFormat } from "../cycle.ts";

export abstract class AbstractInstant implements ReadableInstant {
  static readonly $javaName: string = "org.joda.time.base.AbstractInstant";

  // @port java:org.joda.time.base.AbstractInstant#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
  }

  abstract getMillis(): bigint;
  abstract getChronology(): Chronology | null;

  // @port java:org.joda.time.base.AbstractInstant#equals(Ljava/lang/Object;)Z
  equals(readableInstant: unknown): boolean {
    if (this === readableInstant) {
      return true;
    }
    if (readableInstant instanceof AbstractInstant) {
      const otherInstant: ReadableInstant = readableInstant;
      if (this.getMillis() === otherInstant.getMillis()) {
        const chrono = this.getChronology();
        if (chrono === otherInstant.getChronology()) {
          return true;
        }
        // Dead in the original: no chronology class of the slice overrides equals (ledger/joda-slice.json), so Object.equals is identity, and the test above has found the two chronologies distinct.
        /* node:coverage ignore next */
        if (chrono !== null && javaEquals(chrono, otherInstant.getChronology())) return true;
      }
    }
    return false;
  }

  // @port java:org.joda.time.base.AbstractInstant#hashCode()I
  hashCode(): number {
    return (javaLongToInt(this.getMillis() ^ javaLongUshr(this.getMillis(), 32)) + javaObjectHashCode(this.getChronology())) | 0;
  }

  // @port java:org.joda.time.base.AbstractInstant#compareTo(Ljava/lang/Object;)I
  compareTo(instant: unknown): number {
    if (this === instant) {
      return 0;
    }
    // (ReadableInstant) instant: a checking cast (translation-conventions.md section 4, "Casts", C11), since
    // compareTo(Object) is public and the oracle records a String passed to it. Null passes the cast and
    // fails at getMillis below.
    const otherInstant = javaCheckCast(instant, (v): v is AbstractInstant => v instanceof AbstractInstant, "org.joda.time.ReadableInstant");
    const otherMillis = otherInstant!.getMillis();
    const thisMillis = this.getMillis();
    if (thisMillis === otherMillis) {
      return 0;
    }
    if (thisMillis < otherMillis) {
      return -1;
    }
    return 1;
  }

  // @port java:org.joda.time.base.AbstractInstant#toString()Ljava/lang/String;
  toString(): string | null {
    return ISODateTimeFormat.dateTime()!.print$ReadableInstant(this);
  }
}

registerClass(AbstractInstant);
