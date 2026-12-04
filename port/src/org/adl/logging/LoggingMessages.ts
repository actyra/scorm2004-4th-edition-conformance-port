// @port java:org.adl.logging.LoggingMessages
// Translated from port/decompiled/cfr/testsuiteutil/org/adl/logging/LoggingMessages.java.
import "../../../resources/bundles.ts";
import { getBundle } from "../../../java/properties.ts";
import type { PropertyResourceBundle } from "../../../java/properties.ts";
import type { Enumeration } from "../../../java/Hashtable.ts";
import { javaReplaceAll } from "../../../java/regex.ts";
import { isJava } from "../../../java/runtime.ts";
import { registerClass } from "../../../java/classes.ts";
import { System } from "../../../java/system.ts";

export class LoggingMessages {
  static readonly $javaName = "org.adl.logging.LoggingMessages";

  // @port java:org.adl.logging.LoggingMessages#BUNDLE_NAME:Ljava/lang/String;
  private static readonly BUNDLE_NAME: string = "org.adl.logging.loggingMessages";
  // @port java:org.adl.logging.LoggingMessages#RESOURCE_BUNDLE:Ljava/util/ResourceBundle;
  private static RESOURCE_BUNDLE: PropertyResourceBundle;

  // @port java:org.adl.logging.LoggingMessages#<clinit>()V
  static $clinit(): void {
    LoggingMessages.RESOURCE_BUNDLE = getBundle("org.adl.logging.loggingMessages");
  }

  // @port java:org.adl.logging.LoggingMessages#<init>()V
  private init$(): void {
    // super(): java.lang.Object
  }
  private static new$(): LoggingMessages {
    const o = new LoggingMessages();
    o.init$();
    return o;
  }

  // @port java:org.adl.logging.LoggingMessages#getString(Ljava/lang/String;)Ljava/lang/String;
  static getString$S(string: string | null): string {
    try {
      return LoggingMessages.RESOURCE_BUNDLE.getString(string);
    } catch (missingResourceException) {
      if (!isJava(missingResourceException, "MissingResourceException")) throw missingResourceException;
      return "!" + string + "!";
    }
  }

  // @port java:org.adl.logging.LoggingMessages#getString(Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;
  static getString$SS(string: string | null, string2: string | null): string {
    try {
      let string3 = LoggingMessages.RESOURCE_BUNDLE.getString(string);
      string2 = LoggingMessages.mkRegxReady(string2);
      string3 = javaReplaceAll(string3, "p1", string2);
      return string3;
    } catch (missingResourceException) {
      if (!isJava(missingResourceException, "MissingResourceException")) throw missingResourceException;
      return "!" + string + "!";
    }
  }

  // @port java:org.adl.logging.LoggingMessages#getString(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;
  static getString$SSS(string: string | null, string2: string | null, string3: string | null): string {
    try {
      let string4 = LoggingMessages.RESOURCE_BUNDLE.getString(string);
      string2 = LoggingMessages.mkRegxReady(string2);
      string3 = LoggingMessages.mkRegxReady(string3);
      string4 = javaReplaceAll(string4, "p1", string2);
      string4 = javaReplaceAll(string4, "p2", string3);
      return string4;
    } catch (missingResourceException) {
      if (!isJava(missingResourceException, "MissingResourceException")) throw missingResourceException;
      return "!" + string + "!";
    }
  }

  // @port java:org.adl.logging.LoggingMessages#getString(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;
  static getString$SSSS(string: string | null, string2: string | null, string3: string | null, string4: string | null): string {
    try {
      let string5 = LoggingMessages.RESOURCE_BUNDLE.getString(string);
      string2 = LoggingMessages.mkRegxReady(string2);
      string3 = LoggingMessages.mkRegxReady(string3);
      string4 = LoggingMessages.mkRegxReady(string4);
      string5 = javaReplaceAll(string5, "p1", string2);
      string5 = javaReplaceAll(string5, "p2", string3);
      string5 = javaReplaceAll(string5, "p3", string4);
      return string5;
    } catch (missingResourceException) {
      if (!isJava(missingResourceException, "MissingResourceException")) throw missingResourceException;
      return "!" + string + "!";
    }
  }

  // @port java:org.adl.logging.LoggingMessages#getString(Ljava/lang/String;Ljava/lang/String;I)Ljava/lang/String;
  static getString$SSI(string: string | null, string2: string | null, n: number): string {
    try {
      let string3 = LoggingMessages.RESOURCE_BUNDLE.getString(string);
      const string4 = String(n);
      string2 = LoggingMessages.mkRegxReady(string2);
      string3 = javaReplaceAll(string3, "p1", string2);
      string3 = javaReplaceAll(string3, "p2", string4);
      return string3;
    } catch (missingResourceException) {
      if (!isJava(missingResourceException, "MissingResourceException")) throw missingResourceException;
      return "!" + string + "!";
    }
  }

  // @port java:org.adl.logging.LoggingMessages#printKeys()V
  static printKeys(): void {
    const enumeration = LoggingMessages.RESOURCE_BUNDLE.getKeys();
    while (enumeration.hasMoreElements()) {
      System.out.println(enumeration.nextElement());
    }
  }

  // @port java:org.adl.logging.LoggingMessages#getKeys()Ljava/util/Enumeration;
  static getKeys(): Enumeration<string> {
    return LoggingMessages.RESOURCE_BUNDLE.getKeys();
  }

  // @port java:org.adl.logging.LoggingMessages#replace(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;
  static replace(string: string, string2: string, string3: string): string {
    let n = 0;
    let n2 = -1;
    while ((n2 = string.indexOf(string2, n)) !== -1) {
      string = string.substring(0, n2) + string3 + string.substring(n2 + string2.length);
      n = n2 + string3.length;
    }
    return string;
  }

  // @port java:org.adl.logging.LoggingMessages#mkRegxReady(Ljava/lang/String;)Ljava/lang/String;
  private static mkRegxReady(string: string | null): string {
    if (string!.indexOf("$") !== -1 || string!.indexOf("\\") !== -1) {
      string = LoggingMessages.replace(string!, "\\", "\\\\");
      string = LoggingMessages.replace(string, "$", "\\$");
    }
    return string!;
  }
}

registerClass(LoggingMessages);
