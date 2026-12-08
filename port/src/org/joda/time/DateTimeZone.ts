// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.DateTimeZone
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/DateTimeZone.java (Vineflower's text is
// the same), with its anonymous BaseChronology subclass DateTimeZone$1 (parseOffset's chronology while the
// default zone is not yet set).
//
// Only the members the Joda slice reaches are translated (docs/design/joda-slice.md): not setDefault,
// forOffsetHours(Minutes), getAvailableIDs, getProvider/setProvider, getNameProvider/setNameProvider, the
// name getters, getOffset(ReadableInstant), getMillisKeepLocal, toTimeZone or writeReplace and its Stub.
// An abstract method is declared when reached code calls it through a DateTimeZone reference.
//
// Lazy ($lazyInit): the static initializer reads user.timezone (src/java/system.ts: "" as Java 8 starts,
// until something reads the default zone or the host sets it), and it constructs FixedDateTimeZone, a subclass in the same module cycle (translation-conventions.md
// section 3). UTC is public, so it is a getter that initializes the class; this class's own code reads
// $UTC. $clinit first restores every static to its JVM default, so that reinitializeClasses() gives the
// fresh statics a new class loader gives the oracle.
//
// Default zone (docs/design/joda-slice.md sections 4 and 15): forID(user.timezone); for an id Joda does not
// know, or "" (forID throws), forTimeZone(TimeZone.getDefault()), whose display name may be a GMT offset
// parsed while cDefault is still null (through DateTimeZone$1); otherwise UTC.
//
// Branches dead in the original Test Suite are exempted from coverage, each with its reason: the provider
// and name-provider system properties are never set (the applet tags pass no java_arguments), the Test
// Suite runs with full permissions (design section 9), and the jar's zone data loads (test/tzdata.test.ts).
// The fixed-offset cache's soft references are never cleared (src/java/collections.ts, JavaSoftReference),
// so a cached entry always answers.
import { initClass, registerClass } from "../../../java/classes.ts";
import { caught, javaLongToInt, throwJava, toJavaLong } from "../../../java/runtime.ts";
import { stringHashCode } from "../../../java/Hashtable.ts";
import { JavaHashMap, JavaSoftReference, type JavaSet } from "../../../java/collections.ts";
import { JavaStringBuffer } from "../../../java/StringBuffer.ts";
import { System } from "../../../java/system.ts";
import { JavaTimeZone } from "../../../java/TimeZone.ts";
import { JavaClass, JavaThread } from "../../../java/Thread.ts";
import { FormatUtils } from "./format/FormatUtils.ts";
import { DefaultNameProvider } from "./tz/DefaultNameProvider.ts";
import type { NameProvider } from "./tz/NameProvider.ts";
import type { Provider } from "./tz/Provider.ts";
import type { Chronology } from "./Chronology.ts";
import { BaseChronology, DateTimeFormatterBuilder, FixedDateTimeZone, ISOChronology, UTCProvider, ZoneInfoProvider } from "./cycle.ts";
import type { DateTimeFormatter } from "./cycle.ts";

export abstract class DateTimeZone {
  static readonly $javaName: string = "org.joda.time.DateTimeZone";
  static readonly $lazyInit = true;

  // @port java:org.joda.time.DateTimeZone#UTC:Lorg/joda/time/DateTimeZone;
  private static $UTC: DateTimeZone | null = null;
  // @port java:org.joda.time.DateTimeZone#cProvider:Lorg/joda/time/tz/Provider;
  private static cProvider: Provider | null = null;
  // @port java:org.joda.time.DateTimeZone#cNameProvider:Lorg/joda/time/tz/NameProvider;
  private static cNameProvider: NameProvider | null = null;
  // @port java:org.joda.time.DateTimeZone#cAvailableIDs:Ljava/util/Set;
  private static cAvailableIDs: JavaSet<string> | null = null;
  // @port java:org.joda.time.DateTimeZone#cDefault:Lorg/joda/time/DateTimeZone;
  private static cDefault: DateTimeZone | null = null;
  // @port java:org.joda.time.DateTimeZone#cOffsetFormatter:Lorg/joda/time/format/DateTimeFormatter;
  private static cOffsetFormatter: DateTimeFormatter | null = null;
  // @port java:org.joda.time.DateTimeZone#iFixedOffsetCache:Ljava/util/Map;
  private static iFixedOffsetCache: JavaHashMap<string, JavaSoftReference<DateTimeZone>> | null = null;
  // @port java:org.joda.time.DateTimeZone#cZoneIdConversion:Ljava/util/Map;
  private static cZoneIdConversion: JavaHashMap<string, string> | null = null;
  // @port java:org.joda.time.DateTimeZone#iID:Ljava/lang/String;
  private iID: string | null = null;

  /** The public static field UTC: reading it initializes the class (getstatic). */
  static get UTC(): DateTimeZone {
    initClass(DateTimeZone);
    return DateTimeZone.$UTC!;
  }

  // @port java:org.joda.time.DateTimeZone#getDefault()Lorg/joda/time/DateTimeZone;
  static getDefault(): DateTimeZone | null {
    initClass(DateTimeZone);
    return DateTimeZone.cDefault;
  }

  // @port java:org.joda.time.DateTimeZone#forID(Ljava/lang/String;)Lorg/joda/time/DateTimeZone;
  static forID(id: string | null): DateTimeZone | null {
    initClass(DateTimeZone);
    if (id === null) {
      return DateTimeZone.getDefault();
    }
    if (id === "UTC") {
      return DateTimeZone.$UTC;
    }
    const zone = DateTimeZone.cProvider!.getZone(id);
    if (zone !== null) {
      return zone;
    }
    if (id.startsWith("+") || id.startsWith("-")) {
      const offset = DateTimeZone.parseOffset(id);
      if (offset === 0) {
        return DateTimeZone.$UTC;
      }
      id = DateTimeZone.printOffset(offset);
      return DateTimeZone.fixedOffsetZone(id, offset);
    }
    throwJava("IllegalArgumentException", "The datetime zone id is not recognised: " + id);
  }

  // @port java:org.joda.time.DateTimeZone#forOffsetMillis(I)Lorg/joda/time/DateTimeZone;
  static forOffsetMillis(millisOffset: number): DateTimeZone | null {
    initClass(DateTimeZone);
    const id = DateTimeZone.printOffset(millisOffset);
    return DateTimeZone.fixedOffsetZone(id, millisOffset);
  }

  // @port java:org.joda.time.DateTimeZone#forTimeZone(Ljava/util/TimeZone;)Lorg/joda/time/DateTimeZone;
  static forTimeZone(zone: JavaTimeZone | null): DateTimeZone | null {
    initClass(DateTimeZone);
    // Dead in the original: the only caller, the static initializer, passes TimeZone.getDefault(), never null.
    /* node:coverage ignore next */
    if (zone === null) return DateTimeZone.getDefault();
    const id = zone.getID();
    if (id === "UTC") {
      return DateTimeZone.$UTC;
    }
    let dtz: DateTimeZone | null = null;
    let convId = DateTimeZone.getConvertedId(id);
    if (convId !== null) {
      dtz = DateTimeZone.cProvider!.getZone(convId);
    }
    if (dtz === null) {
      dtz = DateTimeZone.cProvider!.getZone(id);
    }
    if (dtz !== null) {
      return dtz;
    }
    if (convId === null && ((convId = zone.getDisplayName()).startsWith("GMT+") || convId.startsWith("GMT-"))) {
      convId = convId.substring(3);
      const offset = DateTimeZone.parseOffset(convId);
      // Dead in the original: a JDK display name "GMT+hh:mm" / "GMT-hh:mm" of offset zero is never produced (the JDK names a zero offset "GMT"; src/java/TimeZoneNames.ts), and a custom id of offset zero is normalized to "GMT".
      /* node:coverage ignore next */
      if (offset === 0) return DateTimeZone.$UTC;
      convId = DateTimeZone.printOffset(offset);
      return DateTimeZone.fixedOffsetZone(convId, offset);
    }
    throwJava("IllegalArgumentException", "The datetime zone id is not recognised: " + id);
  }

  // @port java:org.joda.time.DateTimeZone#fixedOffsetZone(Ljava/lang/String;I)Lorg/joda/time/DateTimeZone;
  private static fixedOffsetZone(id: string, offset: number): DateTimeZone {
    if (offset === 0) {
      return DateTimeZone.$UTC!;
    }
    if (DateTimeZone.iFixedOffsetCache === null) {
      DateTimeZone.iFixedOffsetCache = JavaHashMap.new$() as JavaHashMap<string, JavaSoftReference<DateTimeZone>>;
    }
    let zone: DateTimeZone | null;
    const ref = DateTimeZone.iFixedOffsetCache.get(id);
    if (ref !== null) {
      zone = ref.get();
      if (zone !== null) {
        return zone;
      }
    }
    zone = FixedDateTimeZone.new$SSII(id, null, offset, offset);
    DateTimeZone.iFixedOffsetCache.put(id, new JavaSoftReference<DateTimeZone>(zone));
    return zone;
  }

  // @port java:org.joda.time.DateTimeZone#setProvider0(Lorg/joda/time/tz/Provider;)V
  private static setProvider0(provider: Provider | null): void {
    if (provider === null) {
      provider = DateTimeZone.getDefaultProvider();
    }
    const ids = provider.getAvailableIDs();
    // Dead in the original: setProvider0 is reached only with null (setProvider is not), so the provider is ZoneInfoProvider over the jar's data or UTCProvider, and both have ids including UTC (test/tzdata.test.ts).
    /* node:coverage ignore next */
    if (ids === null || ids.size() === 0) throwJava("IllegalArgumentException", "The provider doesn't have any available ids");
    // Dead in the original: as above, both providers have UTC.
    /* node:coverage ignore next */
    if (!ids.contains("UTC")) throwJava("IllegalArgumentException", "The provider doesn't support UTC");
    // Dead in the original: as above, both providers give DateTimeZone.UTC for "UTC".
    /* node:coverage ignore next */
    if (!DateTimeZone.$UTC!.equals(provider.getZone("UTC"))) throwJava("IllegalArgumentException", "Invalid UTC zone provided");
    DateTimeZone.cProvider = provider;
    DateTimeZone.cAvailableIDs = ids;
  }

  // @port java:org.joda.time.DateTimeZone#getDefaultProvider()Lorg/joda/time/tz/Provider;
  private static getDefaultProvider(): Provider {
    let provider: Provider | null = null;
    try {
      const providerClass = System.getProperty("org.joda.time.DateTimeZone.Provider");
      // Dead in the original: the Test Suite's applet tags pass no java_arguments, so the property is never set (src/java/Thread.ts).
      /* node:coverage ignore next */
      if (providerClass !== null) { try { provider = JavaClass.forName(providerClass).newInstance() as Provider; } catch ($e) { const ex = caught($e, "Exception"); const thread = JavaThread.currentThread(); thread.getThreadGroup().uncaughtException(thread, ex); } }
      // Dead in the original: the Test Suite runs with full permissions (design section 9), so reading a property is allowed.
      /* node:coverage ignore next */
    } catch ($e) { caught($e, "SecurityException"); }
    if (provider === null) {
      try {
        provider = ZoneInfoProvider.new$S("org/joda/time/tz/data");
        // Dead in the original: the jar's ZoneInfoMap is there and reads without error (test/tzdata.test.ts).
        /* node:coverage ignore next */
      } catch ($e) { const ex = caught($e, "Exception"); const thread = JavaThread.currentThread(); thread.getThreadGroup().uncaughtException(thread, ex); }
    }
    // Dead in the original: as above, ZoneInfoProvider loads, so UTCProvider is never the fallback.
    /* node:coverage ignore next */
    if (provider === null) provider = UTCProvider.new$();
    return provider;
  }

  // @port java:org.joda.time.DateTimeZone#setNameProvider0(Lorg/joda/time/tz/NameProvider;)V
  private static setNameProvider0(nameProvider: NameProvider | null): void {
    if (nameProvider === null) {
      nameProvider = DateTimeZone.getDefaultNameProvider();
    }
    DateTimeZone.cNameProvider = nameProvider;
  }

  // @port java:org.joda.time.DateTimeZone#getDefaultNameProvider()Lorg/joda/time/tz/NameProvider;
  private static getDefaultNameProvider(): NameProvider {
    let nameProvider: NameProvider | null = null;
    try {
      const providerClass = System.getProperty("org.joda.time.DateTimeZone.NameProvider");
      // Dead in the original: the Test Suite's applet tags pass no java_arguments, so the property is never set (src/java/Thread.ts).
      /* node:coverage ignore next */
      if (providerClass !== null) { try { nameProvider = JavaClass.forName(providerClass).newInstance() as NameProvider; } catch ($e) { const ex = caught($e, "Exception"); const thread = JavaThread.currentThread(); thread.getThreadGroup().uncaughtException(thread, ex); } }
      // Dead in the original: the Test Suite runs with full permissions (design section 9), so reading a property is allowed.
      /* node:coverage ignore next */
    } catch ($e) { caught($e, "SecurityException"); }
    if (nameProvider === null) {
      nameProvider = DefaultNameProvider.new$();
    }
    return nameProvider;
  }

  // @port java:org.joda.time.DateTimeZone#getConvertedId(Ljava/lang/String;)Ljava/lang/String;
  private static getConvertedId(id: string): string | null {
    let map = DateTimeZone.cZoneIdConversion;
    if (map === null) {
      map = JavaHashMap.new$() as JavaHashMap<string, string>;
      map.put("GMT", "UTC");
      map.put("MIT", "Pacific/Apia");
      map.put("HST", "Pacific/Honolulu");
      map.put("AST", "America/Anchorage");
      map.put("PST", "America/Los_Angeles");
      map.put("MST", "America/Denver");
      map.put("PNT", "America/Phoenix");
      map.put("CST", "America/Chicago");
      map.put("EST", "America/New_York");
      map.put("IET", "America/Indianapolis");
      map.put("PRT", "America/Puerto_Rico");
      map.put("CNT", "America/St_Johns");
      map.put("AGT", "America/Buenos_Aires");
      map.put("BET", "America/Sao_Paulo");
      map.put("WET", "Europe/London");
      map.put("ECT", "Europe/Paris");
      map.put("ART", "Africa/Cairo");
      map.put("CAT", "Africa/Harare");
      map.put("EET", "Europe/Bucharest");
      map.put("EAT", "Africa/Addis_Ababa");
      map.put("MET", "Asia/Tehran");
      map.put("NET", "Asia/Yerevan");
      map.put("PLT", "Asia/Karachi");
      map.put("IST", "Asia/Calcutta");
      map.put("BST", "Asia/Dhaka");
      map.put("VST", "Asia/Saigon");
      map.put("CTT", "Asia/Shanghai");
      map.put("JST", "Asia/Tokyo");
      map.put("ACT", "Australia/Darwin");
      map.put("AET", "Australia/Sydney");
      map.put("SST", "Pacific/Guadalcanal");
      map.put("NST", "Pacific/Auckland");
      DateTimeZone.cZoneIdConversion = map;
    }
    return map.get(id);
  }

  // @port java:org.joda.time.DateTimeZone#parseOffset(Ljava/lang/String;)I
  private static parseOffset(str: string): number {
    const chrono: Chronology = DateTimeZone.cDefault !== null ? ISOChronology.getInstanceUTC()! : DateTimeZone$1.new$();
    return -javaLongToInt(DateTimeZone.offsetFormatter().withChronology(chrono)!.parseMillis(str)) | 0;
  }

  // @port java:org.joda.time.DateTimeZone#printOffset(I)Ljava/lang/String;
  private static printOffset(offset: number): string {
    const buf = JavaStringBuffer.new$();
    if (offset >= 0) {
      buf.appendChar(43);
    } else {
      buf.appendChar(45);
      offset = -offset | 0;
    }
    const hours = (offset / 3600000) | 0;
    FormatUtils.appendPaddedInteger$OII(buf, hours, 2);
    offset = (offset - Math.imul(hours, 3600000)) | 0;
    const minutes = (offset / 60000) | 0;
    buf.appendChar(58);
    FormatUtils.appendPaddedInteger$OII(buf, minutes, 2);
    offset = (offset - Math.imul(minutes, 60000)) | 0;
    if (offset === 0) {
      return buf.toString();
    }
    const seconds = (offset / 1000) | 0;
    buf.appendChar(58);
    FormatUtils.appendPaddedInteger$OII(buf, seconds, 2);
    offset = (offset - Math.imul(seconds, 1000)) | 0;
    if (offset === 0) {
      return buf.toString();
    }
    buf.appendChar(46);
    FormatUtils.appendPaddedInteger$OII(buf, offset, 3);
    return buf.toString();
  }

  // @port java:org.joda.time.DateTimeZone#offsetFormatter()Lorg/joda/time/format/DateTimeFormatter;
  private static offsetFormatter(): DateTimeFormatter {
    if (DateTimeZone.cOffsetFormatter === null) {
      DateTimeZone.cOffsetFormatter = DateTimeFormatterBuilder.new$().appendTimeZoneOffset(null, true, 2, 4)!.toFormatter();
    }
    return DateTimeZone.cOffsetFormatter!;
  }

  // @port java:org.joda.time.DateTimeZone#<init>(Ljava/lang/String;)V
  protected init$S(id: string | null): void {
    // super(): java.lang.Object
    if (id === null) {
      throwJava("IllegalArgumentException", "Id must not be null");
    }
    this.iID = id;
  }

  // @port java:org.joda.time.DateTimeZone#getID()Ljava/lang/String;
  getID(): string {
    return this.iID!;
  }

  abstract getOffset$J(instant: bigint): number;

  // @port java:org.joda.time.DateTimeZone#getOffsetFromLocal(J)I
  getOffsetFromLocal(instantLocal: bigint): number {
    return this.getOffset$J(toJavaLong(instantLocal - BigInt(this.getOffset$J(instantLocal))));
  }

  abstract isFixed(): boolean;
  abstract nextTransition(instant: bigint): bigint;
  abstract equals(obj: unknown): boolean;

  // @port java:org.joda.time.DateTimeZone#hashCode()I
  hashCode(): number {
    return (57 + stringHashCode(this.getID())) | 0;
  }

  // @port java:org.joda.time.DateTimeZone#toString()Ljava/lang/String;
  toString(): string {
    return this.getID();
  }

  // @port java:org.joda.time.DateTimeZone#<clinit>()V
  static $clinit(): void {
    // Every static starts at its JVM default, as in a fresh class loader.
    DateTimeZone.cProvider = null;
    DateTimeZone.cNameProvider = null;
    DateTimeZone.cAvailableIDs = null;
    DateTimeZone.cDefault = null;
    DateTimeZone.cOffsetFormatter = null;
    DateTimeZone.iFixedOffsetCache = null;
    DateTimeZone.cZoneIdConversion = null;
    DateTimeZone.$UTC = FixedDateTimeZone.new$SSII("UTC", "UTC", 0, 0);
    DateTimeZone.setProvider0(null);
    DateTimeZone.setNameProvider0(null);
    try {
      try {
        DateTimeZone.cDefault = DateTimeZone.forID(System.getProperty("user.timezone"));
      } catch ($e) {
        caught($e, "RuntimeException");
      }
      if (DateTimeZone.cDefault === null) {
        DateTimeZone.cDefault = DateTimeZone.forTimeZone(JavaTimeZone.getDefault());
      }
    } catch ($e) {
      caught($e, "IllegalArgumentException");
    }
    if (DateTimeZone.cDefault === null) {
      DateTimeZone.cDefault = DateTimeZone.$UTC;
    }
  }
}

// @port java:org.joda.time.DateTimeZone$1
// The anonymous chronology parseOffset uses while the default zone is not set: no zone, and itself for
// withUTC and withZone.
export class DateTimeZone$1 extends BaseChronology {
  static override readonly $javaName: string = "org.joda.time.DateTimeZone$1";

  // @port java:org.joda.time.DateTimeZone$1#<init>()V
  protected override init$(): void {
    super.init$();
  }
  static new$(): DateTimeZone$1 {
    initClass(DateTimeZone$1);
    const o = new DateTimeZone$1();
    o.init$();
    return o;
  }

  // @port java:org.joda.time.DateTimeZone$1#getZone()Lorg/joda/time/DateTimeZone;
  override getZone(): DateTimeZone | null {
    return null;
  }

  // @port java:org.joda.time.DateTimeZone$1#withUTC()Lorg/joda/time/Chronology;
  override withUTC(): Chronology {
    return this;
  }

  // @port java:org.joda.time.DateTimeZone$1#withZone(Lorg/joda/time/DateTimeZone;)Lorg/joda/time/Chronology;
  override withZone(_zone: DateTimeZone | null): Chronology {
    return this;
  }

  // @port java:org.joda.time.DateTimeZone$1#toString()Ljava/lang/String;
  override toString(): string {
    return "org.joda.time.DateTimeZone$1";
  }
}

registerClass(DateTimeZone);
registerClass(DateTimeZone$1);
