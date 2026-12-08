// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.chrono.GJLocaleSymbols
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/chrono/GJLocaleSymbols.java (Vineflower's
// text is the same). Package-private in Java. `synchronized (cCache)` in forLocale has no effect on one
// thread.
//
// Only the members the Joda slice reaches are translated (docs/design/joda-slice.md): the parsing side
// (forLocale, the four text-to-value methods, the constructor and its helpers). Not the value-to-text
// methods (eraValueToText, monthOfYearValueToText and ValueToShortText, dayOfWeekValueToText and
// ValueToShortText, halfdayValueToText) nor the six text-length getters: DateTimeValidator only parses.
// FAST_CACHE_SIZE is a compile-time constant javac folded into its uses (the 64 below).
//
// JDK types (translation-conventions.md section 4; ledger/jdk-shims.json): Locale and DateFormatSymbols
// are src/java/Locale.ts, which carries en_US and fr_FR; TreeMap, WeakHashMap and WeakReference are
// src/java/collections.ts; String.CASE_INSENSITIVE_ORDER is casing.javaCaseInsensitiveCompare. The Integer
// objects the maps hold are numbers: Integer's identity is never compared here, only intValue() is read.
// String.intern() is dropped: a JavaScript string has no identity to share, and nothing here compares
// strings by identity.
//
// GJLocaleSymbols is in the slice's class cycle and its module is listed in the barrel (cycle.ts), but its
// initializer reads no other class (it makes an empty array and an empty map), so, as DateTimeFieldType, it
// is initialized when its module loads: running it early cannot meet an unevaluated module, and nothing
// outside the class can see when it ran (translation-conventions.md section 4, the eager exceptions).
import { registerClass } from "../../../../java/classes.ts";
import { JavaTreeMap, JavaWeakHashMap, JavaWeakReference } from "../../../../java/collections.ts";
import { JavaDateFormatSymbols, JavaLocale } from "../../../../java/Locale.ts";
import { javaCaseInsensitiveCompare, javaEqualsIgnoreCase } from "../../../../java/casing.ts";
import { at, aset, javaIdentityHashCode } from "../../../../java/runtime.ts";
import { DateTimeFieldType, IllegalFieldValueException } from "../cycle.ts";

/** String.CASE_INSENSITIVE_ORDER. */
const CASE_INSENSITIVE_ORDER = { compare: javaCaseInsensitiveCompare };

export class GJLocaleSymbols {
  static readonly $javaName: string = "org.joda.time.chrono.GJLocaleSymbols";

  // @port java:org.joda.time.chrono.GJLocaleSymbols#cFastCache:[Lorg/joda/time/chrono/GJLocaleSymbols;
  private static cFastCache: (GJLocaleSymbols | null)[] | null = null;
  // @port java:org.joda.time.chrono.GJLocaleSymbols#cCache:Ljava/util/WeakHashMap;
  private static cCache: JavaWeakHashMap<JavaLocale | null, GJLocaleSymbols> | null = null;

  // @port java:org.joda.time.chrono.GJLocaleSymbols#iLocale:Ljava/lang/ref/WeakReference;
  private iLocale: JavaWeakReference<JavaLocale> | null = null;
  // @port java:org.joda.time.chrono.GJLocaleSymbols#iEras:[Ljava/lang/String;
  private iEras: string[] | null = null;
  // @port java:org.joda.time.chrono.GJLocaleSymbols#iDaysOfWeek:[Ljava/lang/String;
  private iDaysOfWeek: (string | null)[] | null = null;
  // @port java:org.joda.time.chrono.GJLocaleSymbols#iShortDaysOfWeek:[Ljava/lang/String;
  private iShortDaysOfWeek: (string | null)[] | null = null;
  // @port java:org.joda.time.chrono.GJLocaleSymbols#iMonths:[Ljava/lang/String;
  private iMonths: (string | null)[] | null = null;
  // @port java:org.joda.time.chrono.GJLocaleSymbols#iShortMonths:[Ljava/lang/String;
  private iShortMonths: (string | null)[] | null = null;
  // @port java:org.joda.time.chrono.GJLocaleSymbols#iHalfday:[Ljava/lang/String;
  private iHalfday: string[] | null = null;
  // @port java:org.joda.time.chrono.GJLocaleSymbols#iParseEras:Ljava/util/TreeMap;
  private iParseEras: JavaTreeMap<string | null, number> | null = null;
  // @port java:org.joda.time.chrono.GJLocaleSymbols#iParseDaysOfWeek:Ljava/util/TreeMap;
  private iParseDaysOfWeek: JavaTreeMap<string | null, number> | null = null;
  // @port java:org.joda.time.chrono.GJLocaleSymbols#iParseMonths:Ljava/util/TreeMap;
  private iParseMonths: JavaTreeMap<string | null, number> | null = null;
  // @port java:org.joda.time.chrono.GJLocaleSymbols#iMaxEraLength:I
  private iMaxEraLength = 0;
  // @port java:org.joda.time.chrono.GJLocaleSymbols#iMaxDayOfWeekLength:I
  private iMaxDayOfWeekLength = 0;
  // @port java:org.joda.time.chrono.GJLocaleSymbols#iMaxShortDayOfWeekLength:I
  private iMaxShortDayOfWeekLength = 0;
  // @port java:org.joda.time.chrono.GJLocaleSymbols#iMaxMonthLength:I
  private iMaxMonthLength = 0;
  // @port java:org.joda.time.chrono.GJLocaleSymbols#iMaxShortMonthLength:I
  private iMaxShortMonthLength = 0;
  // @port java:org.joda.time.chrono.GJLocaleSymbols#iMaxHalfdayLength:I
  private iMaxHalfdayLength = 0;

  // @port java:org.joda.time.chrono.GJLocaleSymbols#<clinit>()V
  static $clinit(): void {
    GJLocaleSymbols.cFastCache = new Array<GJLocaleSymbols | null>(64).fill(null);
    GJLocaleSymbols.cCache = JavaWeakHashMap.new$() as JavaWeakHashMap<JavaLocale | null, GJLocaleSymbols>;
  }

  // @port java:org.joda.time.chrono.GJLocaleSymbols#forLocale(Ljava/util/Locale;)Lorg/joda/time/chrono/GJLocaleSymbols;
  static forLocale(locale: JavaLocale | null): GJLocaleSymbols {
    const index = javaIdentityHashCode(locale) & 0x3f;
    let symbols = at(GJLocaleSymbols.cFastCache, index);
    if (symbols !== null && symbols.iLocale!.get() === locale) {
      return symbols;
    }
    symbols = GJLocaleSymbols.cCache!.get(locale);
    if (symbols === null) {
      symbols = GJLocaleSymbols.new$O(locale);
      GJLocaleSymbols.cCache!.put(locale, symbols);
    }
    aset(GJLocaleSymbols.cFastCache, index, symbols);
    return symbols;
  }

  // @port java:org.joda.time.chrono.GJLocaleSymbols#realignMonths([Ljava/lang/String;)[Ljava/lang/String;
  private static realignMonths(months: (string | null)[]): (string | null)[] {
    const a = new Array<string | null>(13).fill(null);
    let i = 1;
    while (i < 13) {
      aset(a, i, at(months, i - 1));
      ++i;
    }
    return a;
  }

  // @port java:org.joda.time.chrono.GJLocaleSymbols#realignDaysOfWeek([Ljava/lang/String;)[Ljava/lang/String;
  private static realignDaysOfWeek(daysOfWeek: (string | null)[]): (string | null)[] {
    const a = new Array<string | null>(8).fill(null);
    let i = 1;
    while (i < 8) {
      aset(a, i, at(daysOfWeek, i < 7 ? i + 1 : 1));
      ++i;
    }
    return a;
  }

  // @port java:org.joda.time.chrono.GJLocaleSymbols#addSymbols(Ljava/util/TreeMap;[Ljava/lang/String;[Ljava/lang/Integer;)V
  private static addSymbols(map: JavaTreeMap<string | null, number>, symbols: (string | null)[], integers: number[]): void {
    let i = symbols.length;
    while (--i >= 0) {
      const symbol = at(symbols, i);
      if (symbol === null) continue;
      map.put(symbol, at(integers, i));
    }
  }

  // @port java:org.joda.time.chrono.GJLocaleSymbols#addNumerals(Ljava/util/TreeMap;II[Ljava/lang/Integer;)V
  private static addNumerals(map: JavaTreeMap<string | null, number>, start: number, end: number, integers: number[]): void {
    let i = start;
    while (i <= end) {
      map.put(String(i), at(integers, i));
      ++i;
    }
  }

  // @port java:org.joda.time.chrono.GJLocaleSymbols#maxLength([Ljava/lang/String;)I
  private static maxLength(a: (string | null)[]): number {
    let max = 0;
    let i = a.length;
    while (--i >= 0) {
      let len: number;
      const s = at(a, i);
      if (s === null || (len = s.length) <= max) continue;
      max = len;
    }
    return max;
  }

  // @port java:org.joda.time.chrono.GJLocaleSymbols#<init>(Ljava/util/Locale;)V
  private init$O(locale: JavaLocale | null): void {
    if (locale === null) {
      locale = JavaLocale.getDefault();
    }
    this.iLocale = new JavaWeakReference<JavaLocale>(locale);
    const dfs = JavaDateFormatSymbols.new$O(locale);
    this.iEras = dfs.getEras();
    this.iDaysOfWeek = GJLocaleSymbols.realignDaysOfWeek(dfs.getWeekdays());
    this.iShortDaysOfWeek = GJLocaleSymbols.realignDaysOfWeek(dfs.getShortWeekdays());
    this.iMonths = GJLocaleSymbols.realignMonths(dfs.getMonths());
    this.iShortMonths = GJLocaleSymbols.realignMonths(dfs.getShortMonths());
    this.iHalfday = dfs.getAmPmStrings();
    const integers = new Array<number>(13).fill(0);
    let i = 0;
    while (i < 13) {
      aset(integers, i, i);
      ++i;
    }
    this.iParseEras = new JavaTreeMap<string | null, number>(CASE_INSENSITIVE_ORDER);
    GJLocaleSymbols.addSymbols(this.iParseEras, this.iEras, integers);
    if ("en" === locale.getLanguage()) {
      this.iParseEras.put("BCE", at(integers, 0));
      this.iParseEras.put("CE", at(integers, 1));
    }
    this.iParseDaysOfWeek = new JavaTreeMap<string | null, number>(CASE_INSENSITIVE_ORDER);
    GJLocaleSymbols.addSymbols(this.iParseDaysOfWeek, this.iDaysOfWeek, integers);
    GJLocaleSymbols.addSymbols(this.iParseDaysOfWeek, this.iShortDaysOfWeek, integers);
    GJLocaleSymbols.addNumerals(this.iParseDaysOfWeek, 1, 7, integers);
    this.iParseMonths = new JavaTreeMap<string | null, number>(CASE_INSENSITIVE_ORDER);
    GJLocaleSymbols.addSymbols(this.iParseMonths, this.iMonths, integers);
    GJLocaleSymbols.addSymbols(this.iParseMonths, this.iShortMonths, integers);
    GJLocaleSymbols.addNumerals(this.iParseMonths, 1, 12, integers);
    this.iMaxEraLength = GJLocaleSymbols.maxLength(this.iEras);
    this.iMaxDayOfWeekLength = GJLocaleSymbols.maxLength(this.iDaysOfWeek);
    this.iMaxShortDayOfWeekLength = GJLocaleSymbols.maxLength(this.iShortDaysOfWeek);
    this.iMaxMonthLength = GJLocaleSymbols.maxLength(this.iMonths);
    this.iMaxShortMonthLength = GJLocaleSymbols.maxLength(this.iShortMonths);
    this.iMaxHalfdayLength = GJLocaleSymbols.maxLength(this.iHalfday);
  }
  private static new$O(locale: JavaLocale | null): GJLocaleSymbols {
    const o = new GJLocaleSymbols();
    o.init$O(locale);
    return o;
  }

  // @port java:org.joda.time.chrono.GJLocaleSymbols#eraTextToValue(Ljava/lang/String;)I
  eraTextToValue(text: string | null): number {
    const era = this.iParseEras!.get(text);
    if (era !== null) {
      return era;
    }
    throw IllegalFieldValueException.new$DateTimeFieldTypeS(DateTimeFieldType.era(), text);
  }

  // @port java:org.joda.time.chrono.GJLocaleSymbols#monthOfYearTextToValue(Ljava/lang/String;)I
  monthOfYearTextToValue(text: string | null): number {
    const month = this.iParseMonths!.get(text);
    if (month !== null) {
      return month;
    }
    throw IllegalFieldValueException.new$DateTimeFieldTypeS(DateTimeFieldType.monthOfYear(), text);
  }

  // @port java:org.joda.time.chrono.GJLocaleSymbols#dayOfWeekTextToValue(Ljava/lang/String;)I
  dayOfWeekTextToValue(text: string | null): number {
    const day = this.iParseDaysOfWeek!.get(text);
    if (day !== null) {
      return day;
    }
    throw IllegalFieldValueException.new$DateTimeFieldTypeS(DateTimeFieldType.dayOfWeek(), text);
  }

  // @port java:org.joda.time.chrono.GJLocaleSymbols#halfdayTextToValue(Ljava/lang/String;)I
  halfdayTextToValue(text: string | null): number {
    const halfday = this.iHalfday!;
    let i = halfday.length;
    while (--i >= 0) {
      if (!javaEqualsIgnoreCase(at(halfday, i), text)) continue;
      return i;
    }
    throw IllegalFieldValueException.new$DateTimeFieldTypeS(DateTimeFieldType.halfdayOfDay(), text);
  }
}

registerClass(GJLocaleSymbols);
