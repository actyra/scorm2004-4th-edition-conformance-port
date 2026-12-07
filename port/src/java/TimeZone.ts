/**
 * java.util.TimeZone, as the Test Suite reaches it: Joda's DateTimeZone initializer falls back to
 * forTimeZone(TimeZone.getDefault()), which reads getID() and, for an id Joda cannot resolve,
 * getDisplayName() (docs/design/joda-slice.md section 15); and every java.util.Calendar constructor reads the
 * default zone (src/java/calendar.ts).
 *
 * The default zone, as Java 8 keeps it (javap -c -p of the 1.8.0_491 rt.jar's TimeZone, quoted in
 * docs/design/joda-slice.md section 15):
 * - The JVM starts with user.timezone "" (an empty string, not unset; oracle/probes/TzProbe.java prints it)
 *   and no default zone. Nothing derives the zone at startup.
 * - The first getDefaultRef() (from getDefault(), or a Calendar constructor) runs setDefaultZone(): it takes
 *   user.timezone, or, when that is null or empty, the host's zone as the JVM's native lookup maps it (on
 *   Windows, through the runtime's lib/tzmappings); it keeps that zone as the default and writes its id back
 *   to user.timezone. Later reads return the kept zone, whatever the property says.
 * - getDefault() returns a clone of the kept zone; setDefault(zone) replaces it without touching the
 *   property, and setDefault(null) makes the next read derive it again.
 * So whether Joda's initializer finds user.timezone set depends on whether anything read the default zone
 * before Joda's first use. For 2 of 135 Windows host ids (tzmappings' 132, and 3 custom), EET and GMT, the order changes
 * Joda's default (oracle/probes/order-probe.js; joda-zones scenarios default-<zone> and host-<zone>).
 *
 * The host's zone is a host input (setHostZone), standing for the native lookup: a JDK zone id, or a
 * normalized custom id "GMT+hh:mm" / "GMT-hh:mm" for a host zone the JDK cannot map. A host that supplies
 * none, with user.timezone empty, is refused: Java's lookup always yields a zone, so the port cannot guess.
 *
 * Display names. getDisplayName() is getDisplayName(false, LONG, Locale.getDefault()), and the default
 * Locale is en_US (oracle/run-oracle.ts). Joda asks only for zones it cannot resolve, so the port carries
 * the names of exactly those JDK zones (src/java/TimeZoneNames.ts, generated from the runtime by
 * scripts/jdk-zone-names.ts). A custom zone's name is its normalized id, as the JDK gives it
 * (ZoneInfoFile.toCustomID). Any other name is refused: Joda never asks for it, so reaching it means the
 * host supplied an id that is neither a JDK id nor a normalized custom id.
 */
import { JDK_ZONE_NAMES } from "./TimeZoneNames.ts";
import { ZONE_OFFSETS, ZONE_RANGE_END, ZONE_RANGE_START } from "./ZoneOffsets.ts";
import { System, setSystemProperty } from "./system.ts";

/**
 * A normalized custom zone id, as TimeZone.getTimeZone gives it: two-digit hours and minutes, and not a
 * zero offset, which the JDK gives as its "GMT" zone instead.
 */
const CUSTOM_ID = /^GMT[+-](?!00:00$)\d\d:\d\d$/;

/** The host's zone as the JVM's native lookup gives it (TimeZone.getSystemTimeZoneID), or null: not supplied. */
let hostZone: string | null = null;

/** Supplies the host's zone (a JDK zone id or a normalized custom id), or withdraws it with null. */
export function setHostZone(id: string | null): void {
  hostZone = id;
}

export class JavaTimeZone {
  static readonly $javaName: string = "java.util.TimeZone";
  /** TimeZone.defaultTimeZone: the kept default zone, null until the first read derives it. */
  private static defaultTimeZone: JavaTimeZone | null = null;
  private readonly id: string;

  private constructor(id: string) {
    this.id = id;
  }

  /** TimeZone.getDefault(): a clone of the default zone, derived first if none is kept. */
  static getDefault(): JavaTimeZone {
    return new JavaTimeZone(JavaTimeZone.getDefaultRef().id);
  }

  /** TimeZone.getDefaultRef(): the kept default zone itself, derived first if none is kept. */
  static getDefaultRef(): JavaTimeZone {
    return JavaTimeZone.defaultTimeZone ?? JavaTimeZone.setDefaultZone();
  }

  /**
   * TimeZone.setDefaultZone(): user.timezone, or the host's zone when that is null or empty; kept as the
   * default, and its id written back to user.timezone.
   */
  private static setDefaultZone(): JavaTimeZone {
    let zoneID = System.getProperty("user.timezone");
    if (zoneID === null || zoneID === "") {
      if (hostZone === null) throw new Error("TimeZone.getDefault: user.timezone is empty and the host has not supplied its zone");
      zoneID = hostZone;
    }
    const tz = new JavaTimeZone(zoneID);
    setSystemProperty("user.timezone", zoneID);
    JavaTimeZone.defaultTimeZone = tz;
    return tz;
  }

  /** TimeZone.setDefault(zone): replaces the kept default; null makes the next read derive it again. */
  static setDefault(zone: JavaTimeZone | null): void {
    JavaTimeZone.defaultTimeZone = zone;
  }

  getID(): string {
    return this.id;
  }

  /**
   * getOffset(long): the zone's offset from UTC at that instant, in milliseconds, daylight saving included.
   * A custom zone's is fixed by its id. Any other zone's comes from src/java/ZoneOffsets.ts, generated from
   * Java 8's own TimeZone for the zones the port formats dates in, from 1970 to 2100; another zone, or an
   * instant outside that range, is refused.
   */
  getOffset(date: bigint): number {
    if (CUSTOM_ID.test(this.id)) {
      const sign = this.id[3] === "-" ? -1 : 1;
      return sign * (Number(this.id.substring(4, 6)) * 60 + Number(this.id.substring(7, 9))) * 60000;
    }
    const segs = ZONE_OFFSETS.get(this.id);
    if (segs === undefined) throw new Error(`TimeZone.getOffset is not supported by the port for ${this.id}: its offsets are not carried (src/java/ZoneOffsets.ts)`);
    if (date < BigInt(ZONE_RANGE_START) || date >= BigInt(ZONE_RANGE_END)) {
      throw new Error(`TimeZone.getOffset is not supported by the port for ${date}: offsets are carried from 1970 to 2100 only`);
    }
    const t = Number(date);
    let lo = 0;
    let hi = segs.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (segs[mid][0] <= t) lo = mid;
      else hi = mid - 1;
    }
    return segs[lo][1];
  }

  /** getDisplayName(): the en_US long standard name of the zones Joda cannot resolve, or a custom zone's id. */
  getDisplayName(): string {
    const name = JDK_ZONE_NAMES.get(this.id);
    if (name !== undefined) return name;
    if (CUSTOM_ID.test(this.id)) return this.id;
    throw new Error(`TimeZone.getDisplayName is not supported by the port for ${this.id}: Joda resolves it, or it is not a JDK zone id`);
  }
}
