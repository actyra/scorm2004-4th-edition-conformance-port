// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.tz.ZoneInfoProvider
// Translated from port/decompiled/vineflower/joda-time-1.1/org/joda/time/tz/ZoneInfoProvider.java for
// loadZoneData, whose try/catch/finally CFR could not structure; CFR's text elsewhere, which is the same as
// Vineflower's.
//
// Only the members the Joda slice reaches are translated (docs/design/joda-slice.md): not the File and the
// (String, ClassLoader) constructors. DateTimeZone builds the one instance, new ZoneInfoProvider
// ("org/joda/time/tz/data"), which reads the jar's ZoneInfoMap and each zone file through the application
// class loader (src/java/ClassLoader.ts) on first use.
//
// Branches dead in the original Test Suite are exempted from coverage, each with its reason. The data is
// the jar's, carried whole (src/resources/index.ts), and test/tzdata.test.ts proves the facts the reasons
// rest on: every pool index is in range, every alias names a zone, and every zone file reads.
import { registerClass } from "../../../../java/classes.ts";
import { javaGetClassLoader, type JavaClassLoader } from "../../../../java/ClassLoader.ts";
import { javaCaseInsensitiveCompare } from "../../../../java/casing.ts";
import { JavaCollections, JavaSoftReference, JavaTreeMap, type JavaSet } from "../../../../java/collections.ts";
import { JavaDataInputStream, type JavaInputStream } from "../../../../java/io.ts";
import { at, caught, throwJava } from "../../../../java/runtime.ts";
import { JavaThread } from "../../../../java/Thread.ts";
import { DateTimeZone, DateTimeZoneBuilder } from "../cycle.ts";
import type { Provider } from "./Provider.ts";

/** String.CASE_INSENSITIVE_ORDER. */
const CASE_INSENSITIVE_ORDER = { compare: javaCaseInsensitiveCompare };

/** A ZoneInfoMap value: an alias's target id, a zone's own id before it loads, or the loaded zone. */
type ZoneInfoEntry = string | JavaSoftReference<DateTimeZone>;

export class ZoneInfoProvider implements Provider {
  static readonly $javaName: string = "org.joda.time.tz.ZoneInfoProvider";

  // @port java:org.joda.time.tz.ZoneInfoProvider#iFileDir:Ljava/io/File;
  private iFileDir: object | null = null;
  // @port java:org.joda.time.tz.ZoneInfoProvider#iResourcePath:Ljava/lang/String;
  private iResourcePath: string | null = null;
  // @port java:org.joda.time.tz.ZoneInfoProvider#iLoader:Ljava/lang/ClassLoader;
  private iLoader: JavaClassLoader | null = null;
  // @port java:org.joda.time.tz.ZoneInfoProvider#iZoneInfoMap:Ljava/util/Map;
  private iZoneInfoMap: JavaTreeMap<string, ZoneInfoEntry> | null = null;

  // @port java:org.joda.time.tz.ZoneInfoProvider#<init>(Ljava/lang/String;)V
  protected init$S(resourcePath: string | null): void {
    this.init$SOZ(resourcePath, null, false);
  }
  static new$S(resourcePath: string | null): ZoneInfoProvider {
    const o = new ZoneInfoProvider();
    o.init$S(resourcePath);
    return o;
  }

  // @port java:org.joda.time.tz.ZoneInfoProvider#<init>(Ljava/lang/String;Ljava/lang/ClassLoader;Z)V
  private init$SOZ(resourcePath: string | null, loader: JavaClassLoader | null, favorSystemLoader: boolean): void {
    // super(): java.lang.Object
    // Dead in the original: the one caller, DateTimeZone.getDefaultProvider, passes the literal "org/joda/time/tz/data".
    /* node:coverage ignore next */
    if (resourcePath === null) throwJava("IllegalArgumentException", "No resource path provided");
    if (!resourcePath.endsWith("/")) {
      resourcePath = resourcePath + "/";
    }
    this.iFileDir = null;
    this.iResourcePath = resourcePath;
    if (loader === null && !favorSystemLoader) {
      loader = javaGetClassLoader(this);
    }
    this.iLoader = loader;
    this.iZoneInfoMap = ZoneInfoProvider.loadZoneInfoMap(this.openResource("ZoneInfoMap"));
  }

  // @port java:org.joda.time.tz.ZoneInfoProvider#getZone(Ljava/lang/String;)Lorg/joda/time/DateTimeZone;
  getZone(id: string | null): DateTimeZone | null {
    // Dead in the original: DateTimeZone asks only for an id it holds (forID and forTimeZone test for null first, setProvider0 asks for "UTC").
    /* node:coverage ignore next */
    if (id === null) return null;
    const obj = this.iZoneInfoMap!.get(id);
    if (obj === null) {
      return null;
    }
    if (id === obj) {
      return this.loadZoneData(id);
    }
    if (obj instanceof JavaSoftReference) {
      const tz = obj.get();
      // if (tz != null) return tz; return loadZoneData(id): the test inverted, so the dead branch stands alone.
      // Dead in the original: the JVM clears a soft reference only when memory runs short, which the reference runs never do (src/java/collections.ts, JavaSoftReference).
      /* node:coverage ignore next */
      if (tz === null) { return this.loadZoneData(id); }
      return tz;
    }
    return this.getZone(obj);
  }

  // @port java:org.joda.time.tz.ZoneInfoProvider#getAvailableIDs()Ljava/util/Set;
  getAvailableIDs(): JavaSet<string> {
    return JavaCollections.unmodifiableSet(this.iZoneInfoMap!.keySet());
  }

  // @port java:org.joda.time.tz.ZoneInfoProvider#uncaughtException(Ljava/lang/Exception;)V
  // Dead in the original: called only when reading a zone file fails, and every carried zone file reads (test/tzdata.test.ts; oracle/golden/joda-zones-all.json loads all 406).
  /* node:coverage ignore next */
  protected uncaughtException(ex: unknown): void { const t = JavaThread.currentThread(); t.getThreadGroup().uncaughtException(t, ex); }

  // @port java:org.joda.time.tz.ZoneInfoProvider#openResource(Ljava/lang/String;)Ljava/io/InputStream;
  private openResource(name: string): JavaInputStream {
    let input: JavaInputStream | null;
    // Dead in the original: only the File constructor sets iFileDir, and nothing calls it.
    /* node:coverage ignore next */
    if (this.iFileDir !== null) throw new Error("new FileInputStream(new File(iFileDir, name)) is not supported by the port");
    const path = this.iResourcePath!.concat(name);
    if (this.iLoader !== null) {
      input = this.iLoader.getResourceAsStream(path);
      // Dead in the original: the class's loader is the application class loader, never null (src/java/ClassLoader.ts).
      /* node:coverage ignore next */
    } else { throw new Error("ClassLoader.getSystemResourceAsStream is not supported by the port"); }
    // Dead in the original: ZoneInfoMap and every zone file it names are in the jar (test/tzdata.test.ts).
    /* node:coverage ignore next */
    if (input === null) throwJava("IOException", "Resource not found: \"" + path + "\" ClassLoader: " + this.iLoader.toString());
    return input;
  }

  // @port java:org.joda.time.tz.ZoneInfoProvider#loadZoneData(Ljava/lang/String;)Lorg/joda/time/DateTimeZone;
  private loadZoneData(id: string): DateTimeZone | null {
    let input: JavaInputStream | null = null;
    let var4: DateTimeZone | null;
    try {
      input = this.openResource(id);
      const tz = DateTimeZoneBuilder.readFrom$InputStreamS(input, id);
      this.iZoneInfoMap!.put(id, new JavaSoftReference<DateTimeZone>(tz!));
      return tz;
      // The `return var4` after the finally block sits at the handler's end: the finally block runs before it
      // either way, as in Java.
      // Dead in the original: every zone file in the jar reads without error (test/tzdata.test.ts).
      /* node:coverage ignore next */
    } catch ($e) { const var14 = caught($e, "IOException"); this.uncaughtException(var14); this.iZoneInfoMap!.remove(id); var4 = null; return var4; } finally {
      try {
        if (input !== null) {
          input.close();
        }
        // Dead in the original: closing a stream over the jar's bytes does not throw.
        /* node:coverage ignore next */
      } catch ($e) { caught($e, "IOException"); }
    }
  }

  // @port java:org.joda.time.tz.ZoneInfoProvider#loadZoneInfoMap(Ljava/io/InputStream;)Ljava/util/Map;
  private static loadZoneInfoMap(input: JavaInputStream): JavaTreeMap<string, ZoneInfoEntry> {
    const map = new JavaTreeMap<string, ZoneInfoEntry>(CASE_INSENSITIVE_ORDER);
    const din = JavaDataInputStream.new$O(input);
    try {
      ZoneInfoProvider.readZoneInfoMap(din, map);
    } finally {
      try {
        din.close();
        // Dead in the original: closing a stream over the jar's bytes does not throw.
        /* node:coverage ignore next */
      } catch ($e) { caught($e, "IOException"); }
    }
    map.put("UTC", new JavaSoftReference<DateTimeZone>(DateTimeZone.UTC));
    return map;
  }

  // @port java:org.joda.time.tz.ZoneInfoProvider#readZoneInfoMap(Ljava/io/DataInputStream;Ljava/util/Map;)V
  private static readZoneInfoMap(din: JavaDataInputStream, zimap: JavaTreeMap<string, ZoneInfoEntry>): void {
    let size = din.readUnsignedShort();
    const pool = new Array<string | null>(size).fill(null);
    let i = 0;
    while (i < size) {
      pool[i] = din.readUTF(); // .intern(): a JavaScript string has no identity apart from its text
      ++i;
    }
    size = din.readUnsignedShort();
    let i2 = 0;
    while (i2 < size) {
      try {
        zimap.put(at(pool, din.readUnsignedShort())!, at(pool, din.readUnsignedShort())!);
        // Dead in the original: every index in the jar's ZoneInfoMap is inside its pool (test/tzdata.test.ts).
        /* node:coverage ignore next */
      } catch ($e) { caught($e, "ArrayIndexOutOfBoundsException"); throwJava("IOException", "Corrupt zone info map"); }
      ++i2;
    }
  }
}

registerClass(ZoneInfoProvider);
