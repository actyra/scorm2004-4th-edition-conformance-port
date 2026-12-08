// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.tz.CachedDateTimeZone
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/tz/CachedDateTimeZone.java (Vineflower's
// text is the same), with its nested class CachedDateTimeZone$Info.
//
// Only the members the Joda slice reaches are translated (docs/design/joda-slice.md): not readObject,
// getUncachedZone, getNameKey, getStandardOffset, previousTransition, or Info's getNameKey and
// getStandardOffset. Lazy through DateTimeZone ($lazyInit is inherited); $clinit restores cInfoCacheMask to
// its JVM default first.
//
// Cache size: the property org.joda.time.tz.CachedDateTimeZone.size is never set in the original (the Test
// Suite's applet tags pass no java_arguments), so the size is 512 and the mask 511; the rounding branch and
// the SecurityException catch (the Test Suite runs with full permissions, design section 9) are dead.
import { initClass, registerClass } from "../../../../java/classes.ts";
import { aset, at, caught, javaLongToInt } from "../../../../java/runtime.ts";
import { JavaInteger } from "../../../../java/system.ts";
import { DateTimeZone } from "../cycle.ts";

export class CachedDateTimeZone extends DateTimeZone {
  static override readonly $javaName: string = "org.joda.time.tz.CachedDateTimeZone";

  // @port java:org.joda.time.tz.CachedDateTimeZone#cInfoCacheMask:I
  private static cInfoCacheMask = 0;
  // @port java:org.joda.time.tz.CachedDateTimeZone#iZone:Lorg/joda/time/DateTimeZone;
  private iZone: DateTimeZone | null = null;
  // @port java:org.joda.time.tz.CachedDateTimeZone#iInfoCache:[Lorg/joda/time/tz/CachedDateTimeZone$Info;
  private iInfoCache: (CachedDateTimeZone$Info | null)[] | null = null;

  // @port java:org.joda.time.tz.CachedDateTimeZone#forZone(Lorg/joda/time/DateTimeZone;)Lorg/joda/time/tz/CachedDateTimeZone;
  static forZone(zone: DateTimeZone | null): CachedDateTimeZone {
    initClass(CachedDateTimeZone);
    if (zone instanceof CachedDateTimeZone) {
      return zone;
    }
    return CachedDateTimeZone.new$O(zone);
  }

  // @port java:org.joda.time.tz.CachedDateTimeZone#<init>(Lorg/joda/time/DateTimeZone;)V
  protected init$O(zone: DateTimeZone | null): void {
    super.init$S(zone!.getID());
    this.iZone = zone;
    this.iInfoCache = new Array<CachedDateTimeZone$Info | null>(CachedDateTimeZone.cInfoCacheMask + 1).fill(null);
  }
  private static new$O(zone: DateTimeZone | null): CachedDateTimeZone {
    initClass(CachedDateTimeZone);
    const o = new CachedDateTimeZone();
    o.init$O(zone);
    return o;
  }

  // @port java:org.joda.time.tz.CachedDateTimeZone#getOffset(J)I
  override getOffset$J(instant: bigint): number {
    return this.getInfo(instant).getOffset(instant);
  }

  // @port java:org.joda.time.tz.CachedDateTimeZone#isFixed()Z
  override isFixed(): boolean {
    return this.iZone!.isFixed();
  }

  // @port java:org.joda.time.tz.CachedDateTimeZone#nextTransition(J)J
  override nextTransition(instant: bigint): bigint {
    return this.iZone!.nextTransition(instant);
  }

  // @port java:org.joda.time.tz.CachedDateTimeZone#hashCode()I
  override hashCode(): number {
    return this.iZone!.hashCode();
  }

  // @port java:org.joda.time.tz.CachedDateTimeZone#equals(Ljava/lang/Object;)Z
  override equals(obj: unknown): boolean {
    if (this === obj) {
      return true;
    }
    if (obj instanceof CachedDateTimeZone) {
      return this.iZone!.equals(obj.iZone);
    }
    return false;
  }

  // @port java:org.joda.time.tz.CachedDateTimeZone#getInfo(J)Lorg/joda/time/tz/CachedDateTimeZone$Info;
  private getInfo(millis: bigint): CachedDateTimeZone$Info {
    const cache = this.iInfoCache!;
    const period = javaLongToInt(millis >> 32n);
    const index = period & CachedDateTimeZone.cInfoCacheMask;
    let info = at(cache, index);
    if (info === null || javaLongToInt(info.iPeriodStart >> 32n) !== period) {
      info = this.createInfo(millis);
      aset(cache, index, info);
    }
    return info;
  }

  // @port java:org.joda.time.tz.CachedDateTimeZone#createInfo(J)Lorg/joda/time/tz/CachedDateTimeZone$Info;
  private createInfo(millis: bigint): CachedDateTimeZone$Info {
    let next: bigint;
    // millis & 0xFFFFFFFF00000000L: a bigint's & is two's complement, so a negative instant keeps its sign.
    let periodStart = millis & -0x100000000n;
    const info = CachedDateTimeZone$Info.new$OJ(this.iZone, periodStart);
    const end = periodStart | 0xFFFFFFFFn;
    let chain = info;
    while ((next = this.iZone!.nextTransition(periodStart)) !== periodStart && next <= end) {
      periodStart = next;
      chain = chain.iNextInfo = CachedDateTimeZone$Info.new$OJ(this.iZone, periodStart);
    }
    return info;
  }

  // @port java:org.joda.time.tz.CachedDateTimeZone#<clinit>()V
  static override $clinit(): void {
    // Every static starts at its JVM default, as in a fresh class loader.
    CachedDateTimeZone.cInfoCacheMask = 0;
    let cacheSize: number;
    let i: number | null;
    try {
      i = JavaInteger.getInteger("org.joda.time.tz.CachedDateTimeZone.size");
      // Dead in the original: the Test Suite runs with full permissions (design section 9), so reading a property is allowed.
      /* node:coverage ignore next */
    } catch ($e) { caught($e, "SecurityException"); i = null; }
    if (i === null) {
      cacheSize = 512;
      // Dead in the original: the Test Suite's applet tags pass no java_arguments, so the size property is never set (src/java/system.ts, JavaInteger).
      /* node:coverage ignore next */
    } else { cacheSize = i; --cacheSize; let shift = 0; while (cacheSize > 0) { ++shift; cacheSize >>= 1; } cacheSize = 1 << shift; }
    CachedDateTimeZone.cInfoCacheMask = (cacheSize - 1) | 0;
  }
}

// @port java:org.joda.time.tz.CachedDateTimeZone$Info
// One period of 2^32 ms of a zone, with a chain of the transitions inside it; each link computes its
// offset on first use.
export class CachedDateTimeZone$Info {
  static readonly $javaName: string = "org.joda.time.tz.CachedDateTimeZone$Info";

  // @port java:org.joda.time.tz.CachedDateTimeZone$Info#iPeriodStart:J
  iPeriodStart = 0n;
  // @port java:org.joda.time.tz.CachedDateTimeZone$Info#iZoneRef:Lorg/joda/time/DateTimeZone;
  iZoneRef: DateTimeZone | null = null;
  // @port java:org.joda.time.tz.CachedDateTimeZone$Info#iNextInfo:Lorg/joda/time/tz/CachedDateTimeZone$Info;
  iNextInfo: CachedDateTimeZone$Info | null = null;
  // @port java:org.joda.time.tz.CachedDateTimeZone$Info#iOffset:I
  private iOffset = 0;
  // @port java:org.joda.time.tz.CachedDateTimeZone$Info#iStandardOffset:I
  private iStandardOffset = 0;

  // @port java:org.joda.time.tz.CachedDateTimeZone$Info#<init>(Lorg/joda/time/DateTimeZone;J)V
  protected init$OJ(zone: DateTimeZone | null, periodStart: bigint): void {
    // super(): java.lang.Object; then the field initializers.
    this.iOffset = -2147483648;
    this.iStandardOffset = -2147483648;
    this.iPeriodStart = periodStart;
    this.iZoneRef = zone;
  }
  static new$OJ(zone: DateTimeZone | null, periodStart: bigint): CachedDateTimeZone$Info {
    const o = new CachedDateTimeZone$Info();
    o.init$OJ(zone, periodStart);
    return o;
  }

  // @port java:org.joda.time.tz.CachedDateTimeZone$Info#getOffset(J)I
  getOffset(millis: bigint): number {
    if (this.iNextInfo === null || millis < this.iNextInfo.iPeriodStart) {
      if (this.iOffset === -2147483648) {
        this.iOffset = this.iZoneRef!.getOffset$J(this.iPeriodStart);
      }
      return this.iOffset;
    }
    return this.iNextInfo.getOffset(millis);
  }
}

registerClass(CachedDateTimeZone);
registerClass(CachedDateTimeZone$Info);
