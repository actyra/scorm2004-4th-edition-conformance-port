/**
 * java.util.Locale and java.text.DateFormatSymbols, as far as Joda-Time's GJLocaleSymbols uses them
 * (ledger/jdk-shims.json lists the members).
 *
 * Locale: the (String, String) constructor, getLanguage, equals, toString and the default Locale. Java 8's
 * constructor lowercases the language and uppercases the country, A to Z only (LocaleUtils.toLowerString
 * and toUpperString), and maps the old ISO codes he, yi and id to iw, ji and in (convertOldISOCodes); a
 * null argument is a NullPointerException. A Locale made this way has no script, variant or extensions, so
 * toString is the language, then "_" and the country when there is one, and two are equal when their
 * language and country are. Evidence: jdk-oracle case "locale".
 *
 * Locale.ENGLISH is the constant Java 8 makes with createConstant("en", ""): language "en", no country, so
 * its toString is "en"; it is one object, as Java's static field is. Evidence: jdk-oracle case "localeConst".
 *
 * The default Locale is en_US: the oracle pins user.language and user.country (oracle/run-oracle.ts), and
 * the JVM gives the same Locale object on every getDefault() call, so this one is made once.
 *
 * DateFormatSymbols: new DateFormatSymbols(Locale) and the six arrays GJLocaleSymbols reads, for the two
 * locales the port carries, taken whole from Java 8 (jdk-oracle case "dateFormatSymbols"): en_US, the
 * default, which is all DateTimeValidator's parsing ever reaches, and fr_FR, so that the replay can run
 * GJLocaleSymbols' constructor for a Locale whose language is not English. Every other Locale is refused
 * (an Error, not a Java exception): its names are not carried. Each getter returns a new copy of its array,
 * as Java 8's do.
 */
import { registerClass } from "./classes.ts";
import { throwJava } from "./runtime.ts";

/** LocaleUtils.toLowerString / toUpperString: A to Z (a to z) only. */
function asciiCase(s: string, upper: boolean): string {
  let out = "";
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (!upper && c >= 0x41 && c <= 0x5a) out += String.fromCharCode(c + 0x20);
    else if (upper && c >= 0x61 && c <= 0x7a) out += String.fromCharCode(c - 0x20);
    else out += s[i];
  }
  return out;
}

export class JavaLocale {
  static readonly $javaName: string = "java.util.Locale";
  private static readonly DEFAULT = new JavaLocale("en", "US");
  /** Locale.ENGLISH. */
  static readonly ENGLISH: JavaLocale = new JavaLocale("en", "");

  private readonly language: string;
  private readonly country: string;

  private constructor(language: string, country: string) {
    const lower = asciiCase(language, false);
    this.language = lower === "he" ? "iw" : lower === "yi" ? "ji" : lower === "id" ? "in" : lower;
    this.country = asciiCase(country, true);
  }

  /** new Locale(String language, String country). */
  static new$SS(language: string | null, country: string | null): JavaLocale {
    if (language === null || country === null) throwJava("NullPointerException");
    return new JavaLocale(language, country);
  }

  /** The replay's constructor table: a JDK class is only constructed with the descriptors it lists. */
  static readonly $jdkFactories: Readonly<Record<string, string>> = { "(Ljava/lang/String;Ljava/lang/String;)V": "new$SS" };

  /** Locale.getDefault(): the one en_US Locale. */
  static getDefault(): JavaLocale {
    return JavaLocale.DEFAULT;
  }

  getLanguage(): string {
    return this.language;
  }

  getCountry(): string {
    return this.country;
  }

  equals(o: unknown): boolean {
    return o instanceof JavaLocale && o.language === this.language && o.country === this.country;
  }

  toString(): string {
    return this.country.length !== 0 ? this.language + "_" + this.country : this.language;
  }
}

interface Symbols {
  eras: string[];
  weekdays: string[];
  shortWeekdays: string[];
  months: string[];
  shortMonths: string[];
  amPm: string[];
}

/** Java 8's arrays, from oracle/jdk-golden.json ("dateFormatSymbols"), by Locale.toString(). */
const SYMBOLS: Readonly<Record<string, Symbols>> = {
  en_US: {
    eras: ["BC", "AD"],
    weekdays: ["", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
    shortWeekdays: ["", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    months: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December", ""],
    shortMonths: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec", ""],
    amPm: ["AM", "PM"],
  },
  fr_FR: {
    eras: ["BC", "ap. J.-C."],
    weekdays: ["", "dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"],
    shortWeekdays: ["", "dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."],
    months: ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre", ""],
    shortMonths: ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc.", ""],
    amPm: ["AM", "PM"],
  },
};

export class JavaDateFormatSymbols {
  static readonly $javaName: string = "java.text.DateFormatSymbols";
  private readonly s: Symbols;

  private constructor(s: Symbols) {
    this.s = s;
  }

  /** new DateFormatSymbols(Locale), for a Locale the port carries (header). */
  static new$O(locale: JavaLocale): JavaDateFormatSymbols {
    const s = SYMBOLS[locale.toString()];
    if (s === undefined) throw new Error(`DateFormatSymbols for the locale ${locale.toString()} is not supported by the port`);
    return new JavaDateFormatSymbols(s);
  }

  getEras(): string[] {
    return [...this.s.eras];
  }
  getWeekdays(): string[] {
    return [...this.s.weekdays];
  }
  getShortWeekdays(): string[] {
    return [...this.s.shortWeekdays];
  }
  getMonths(): string[] {
    return [...this.s.months];
  }
  getShortMonths(): string[] {
    return [...this.s.shortMonths];
  }
  getAmPmStrings(): string[] {
    return [...this.s.amPm];
  }
}

registerClass(JavaLocale);
registerClass(JavaDateFormatSymbols);
