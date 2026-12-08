// @port java:org.adl.testsuite.rte.lms.util.LMSMessages
// Translated from port/decompiled/cfr/LMSTest/org/adl/testsuite/rte/lms/util/LMSMessages.java (Vineflower
// agrees apart from local names and layout). The LMS test's messages: a singleton holding, per Locale, the
// three LMS property bundles by their last name ("commands", "Instructions", "userinterface"), with getString
// forms that put up to three values in for "p1", "p2" and "p3".
//
// Kept as the original has them, and recorded in the golden (oracle/golden/lms-messages.json):
// - Every getInstance sets the locale again, and the bundles are loaded on the first getString for a locale.
//   A null locale fails that load with NullPointerException after the empty bundle map is already in
//   place, so every getString after it gives "" until the locale is set again.
// - A missing key gives the key itself back, and the values are then put into the key; an unknown category,
//   an empty or null category or key gives "". The '!' + key + '!' test never matches: no lookup returns
//   that.
// - Values go in through String.replaceAll, so "p1" also matches inside "p10" and in a value put in for an
//   earlier "pN". mkRegxReady escapes '\' and '$' unless the boolean form asks for the values as they are,
//   when a '$' or a trailing '\' throws from replaceAll. A null value gives ""; a value of 1000 chars or
//   more is replaced by a notice.
import "../../../../../../resources/bundles.ts";
import { JavaHashMap } from "../../../../../../java/collections.ts";
import { JavaLocale } from "../../../../../../java/Locale.ts";
import { getBundleForLocale } from "../../../../../../java/properties.ts";
import type { PropertyResourceBundle } from "../../../../../../java/properties.ts";
import { javaReplaceAll } from "../../../../../../java/regex.ts";
import { at, caught, deref, javaSubstring } from "../../../../../../java/runtime.ts";
import { registerClass } from "../../../../../../java/classes.ts";

export class LMSMessages {
  static readonly $javaName: string = "org.adl.testsuite.rte.lms.util.LMSMessages";

  // @port java:org.adl.testsuite.rte.lms.util.LMSMessages#BUNDLES:[Ljava/lang/String;
  private static BUNDLES: (string | null)[];
  // @port java:org.adl.testsuite.rte.lms.util.LMSMessages#instance:Lorg/adl/testsuite/rte/lms/util/LMSMessages;
  private static instance: LMSMessages | null = null;
  // @port java:org.adl.testsuite.rte.lms.util.LMSMessages#mLocales:Ljava/util/Map;
  private mLocales: JavaHashMap<JavaLocale | null, JavaHashMap<string | null, PropertyResourceBundle>> | null = null;
  // @port java:org.adl.testsuite.rte.lms.util.LMSMessages#mCurrentLocale:Ljava/util/Locale;
  private mCurrentLocale: JavaLocale | null = null;
  // @port java:org.adl.testsuite.rte.lms.util.LMSMessages#mCurrentBundleMap:Ljava/util/Map;
  private mCurrentBundleMap: JavaHashMap<string | null, PropertyResourceBundle> | null = null;

  // @port java:org.adl.testsuite.rte.lms.util.LMSMessages#<clinit>()V
  static $clinit(): void {
    LMSMessages.BUNDLES = ["org.adl.testsuite.rte.lms.properties.commands", "org.adl.testsuite.rte.lms.properties.Instructions", "org.adl.testsuite.rte.lms.properties.userinterface"];
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSMessages#<init>()V
  private init$(): void {
    // super(): java.lang.Object
    this.mLocales = JavaHashMap.new$() as JavaHashMap<JavaLocale | null, JavaHashMap<string | null, PropertyResourceBundle>>;
  }
  private static new$(): LMSMessages {
    const o = new LMSMessages();
    o.init$();
    return o;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSMessages#getInstance()Lorg/adl/testsuite/rte/lms/util/LMSMessages;
  static getInstance$(): LMSMessages {
    return LMSMessages.getIt(JavaLocale.getDefault());
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSMessages#getInstance(Ljava/util/Locale;)Lorg/adl/testsuite/rte/lms/util/LMSMessages;
  static getInstance$O(locale: JavaLocale | null): LMSMessages {
    return LMSMessages.getIt(locale);
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSMessages#getIt(Ljava/util/Locale;)Lorg/adl/testsuite/rte/lms/util/LMSMessages;
  private static getIt(locale: JavaLocale | null): LMSMessages {
    if (LMSMessages.instance === null) {
      LMSMessages.instance = LMSMessages.new$();
    }
    LMSMessages.instance.setLocale(locale);
    return LMSMessages.instance;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSMessages#setLocale(Ljava/util/Locale;)V
  setLocale(locale: JavaLocale | null): void {
    this.mCurrentLocale = locale;
    this.mCurrentBundleMap = deref(this.mLocales).get(locale); // (HashMap): site C23
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSMessages#getString(Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;
  getString$SS(string: string | null, string2: string | null): string | null {
    if (this.mCurrentBundleMap === null) {
      this.populatePropFiles();
    }
    return this.getFromResourceFile(string, string2);
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSMessages#getString(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;
  getString$SSS(string: string | null, string2: string | null, string3: string | null): string | null {
    const stringArray: (string | null)[] = [string3];
    return this.getString$SSASZ(string, string2, stringArray, false);
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSMessages#getString(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;
  getString$SSSS(string: string | null, string2: string | null, string3: string | null, string4: string | null): string | null {
    const stringArray: (string | null)[] = [string3, string4];
    return this.getString$SSASZ(string, string2, stringArray, false);
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSMessages#getString(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Z)Ljava/lang/String;
  getString$SSSSZ(string: string | null, string2: string | null, string3: string | null, string4: string | null, bl: boolean): string | null {
    const stringArray: (string | null)[] = [string3, string4];
    return this.getString$SSASZ(string, string2, stringArray, bl);
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSMessages#getString(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;
  getString$SSSSS(string: string | null, string2: string | null, string3: string | null, string4: string | null, string5: string | null): string | null {
    const stringArray: (string | null)[] = [string3, string4, string5];
    return this.getString$SSASZ(string, string2, stringArray, false);
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSMessages#getString(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;I)Ljava/lang/String;
  getString$SSSI(string: string | null, string2: string | null, string3: string | null, n: number): string | null {
    const stringArray: (string | null)[] = [string3, "" + n];
    return this.getString$SSASZ(string, string2, stringArray, false);
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSMessages#getString(Ljava/lang/String;Ljava/lang/String;[Ljava/lang/String;Z)Ljava/lang/String;
  getString$SSASZ(string: string | null, string2: string | null, stringArray: (string | null)[] | null, bl: boolean): string | null {
    let string3: string | null;
    if (this.mCurrentBundleMap === null) {
      this.populatePropFiles();
    }
    if ((string3 = this.getFromResourceFile(string, string2)) !== null && !(string3 === "!" + string2 + "!")) {
      let string4: string | null = "";
      for (let i = 0; i < deref(stringArray).length; ++i) {
        string4 = !bl ? LMSMessages.mkRegxReady(at(deref(stringArray), i)) : at(deref(stringArray), i);
        if (string4 === null) {
          return "";
        }
        if (string4.length >= 1000) {
          string4 = "[ Original value removed due to size ]";
        }
        string3 = javaReplaceAll(string3, "p" + (i + 1), string4);
      }
    }
    return string3;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSMessages#getFromResourceFile(Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;
  private getFromResourceFile(string: string | null, string2: string | null): string | null {
    let string3: string | null = "";
    try {
      let resourceBundle: PropertyResourceBundle | null;
      if (string !== null && !(string === "") && string2 !== null && !(string2 === "") && (resourceBundle = deref(this.mCurrentBundleMap).get(string)) !== null) { // (ResourceBundle): site C23
        string3 = resourceBundle.getString(string2);
      }
    } catch ($e) {
      caught($e, "MissingResourceException");
      return string2;
    }
    return string3;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSMessages#populatePropFiles()V
  private populatePropFiles(): void {
    this.mCurrentBundleMap = JavaHashMap.new$() as JavaHashMap<string | null, PropertyResourceBundle>;
    for (let i = 0; i < LMSMessages.BUNDLES.length; ++i) {
      const string = deref(at(LMSMessages.BUNDLES, i));
      const string2 = javaSubstring(string, string.lastIndexOf(".") + 1, string.length);
      const resourceBundle = getBundleForLocale(string, this.mCurrentLocale);
      this.mCurrentBundleMap.put(string2, resourceBundle);
    }
    deref(this.mLocales).put(this.mCurrentLocale, this.mCurrentBundleMap);
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSMessages#mkRegxReady(Ljava/lang/String;)Ljava/lang/String;
  private static mkRegxReady(string: string | null): string | null {
    if (string !== null) {
      if (string.indexOf("\\") !== -1) {
        string = LMSMessages.replace(string, "\\", "\\\\");
      }
      if (string.indexOf("$") !== -1) {
        string = LMSMessages.replace(string, "$", "\\$");
      }
    }
    return string;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSMessages#replace(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;
  private static replace(string: string, string2: string, string3: string): string {
    let n = 0;
    let n2 = -1;
    while ((n2 = string.indexOf(string2, n)) !== -1) {
      string = javaSubstring(string, 0, n2) + string3 + javaSubstring(string, n2 + string2.length, string.length);
      n = n2 + string3.length;
    }
    return string;
  }
}

registerClass(LMSMessages);
