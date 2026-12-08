// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.tz.FixedDateTimeZone
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/tz/FixedDateTimeZone.java (Vineflower's
// text is the same).
//
// Only the members the Joda slice reaches are translated (docs/design/joda-slice.md): not getNameKey,
// getStandardOffset or previousTransition. Lazy through DateTimeZone ($lazyInit is inherited): new$SSII
// initializes DateTimeZone first, as `new FixedDateTimeZone` does in the JVM.
import { initClass, registerClass } from "../../../../java/classes.ts";
import { DateTimeZone } from "../cycle.ts";

export class FixedDateTimeZone extends DateTimeZone {
  static override readonly $javaName: string = "org.joda.time.tz.FixedDateTimeZone";

  // @port java:org.joda.time.tz.FixedDateTimeZone#iNameKey:Ljava/lang/String;
  private iNameKey: string | null = null;
  // @port java:org.joda.time.tz.FixedDateTimeZone#iWallOffset:I
  private iWallOffset = 0;
  // @port java:org.joda.time.tz.FixedDateTimeZone#iStandardOffset:I
  private iStandardOffset$$FixedDateTimeZone = 0;

  // @port java:org.joda.time.tz.FixedDateTimeZone#<init>(Ljava/lang/String;Ljava/lang/String;II)V
  protected init$SSII(id: string | null, nameKey: string | null, wallOffset: number, standardOffset: number): void {
    super.init$S(id);
    this.iNameKey = nameKey;
    this.iWallOffset = wallOffset;
    this.iStandardOffset$$FixedDateTimeZone = standardOffset;
  }
  static new$SSII(id: string | null, nameKey: string | null, wallOffset: number, standardOffset: number): FixedDateTimeZone {
    initClass(FixedDateTimeZone);
    const o = new FixedDateTimeZone();
    o.init$SSII(id, nameKey, wallOffset, standardOffset);
    return o;
  }

  // @port java:org.joda.time.tz.FixedDateTimeZone#getOffset(J)I
  override getOffset$J(_instant: bigint): number {
    return this.iWallOffset;
  }

  // @port java:org.joda.time.tz.FixedDateTimeZone#getOffsetFromLocal(J)I
  override getOffsetFromLocal(_instantLocal: bigint): number {
    return this.iWallOffset;
  }

  // @port java:org.joda.time.tz.FixedDateTimeZone#isFixed()Z
  override isFixed(): boolean {
    return true;
  }

  // @port java:org.joda.time.tz.FixedDateTimeZone#nextTransition(J)J
  override nextTransition(instant: bigint): bigint {
    return instant;
  }

  // @port java:org.joda.time.tz.FixedDateTimeZone#equals(Ljava/lang/Object;)Z
  override equals(obj: unknown): boolean {
    if (this === obj) {
      return true;
    }
    if (obj instanceof FixedDateTimeZone) {
      const other = obj;
      return this.getID() === other.getID() && this.iStandardOffset$$FixedDateTimeZone === other.iStandardOffset$$FixedDateTimeZone && this.iWallOffset === other.iWallOffset;
    }
    return false;
  }
}

registerClass(FixedDateTimeZone);
