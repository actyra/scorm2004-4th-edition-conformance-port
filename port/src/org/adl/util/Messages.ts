// @port java:org.adl.util.Messages
// Translated from port/decompiled/cfr/util/org/adl/util/Messages.java (identical bytes in ContentPackageTest,
// LMSTest, SCOTest, adlvalidator and util jars).
import "../../../resources/bundles.ts";
import { getBundle } from "../../../java/properties.ts";
import type { PropertyResourceBundle } from "../../../java/properties.ts";
import { javaReplaceAll } from "../../../java/regex.ts";
import { isJava } from "../../../java/runtime.ts";
import { registerClass } from "../../../java/classes.ts";

export class Messages {
  static readonly $javaName = "org.adl.util.Messages";

  // @port java:org.adl.util.Messages#BUNDLE_NAME:Ljava/lang/String;
  private static readonly BUNDLE_NAME: string = "org.adl.util.messages";
  // @port java:org.adl.util.Messages#RESOURCE_BUNDLE:Ljava/util/ResourceBundle;
  private static RESOURCE_BUNDLE: PropertyResourceBundle;

  // @port java:org.adl.util.Messages#<clinit>()V
  static $clinit(): void {
    Messages.RESOURCE_BUNDLE = getBundle("org.adl.util.messages");
  }

  // @port java:org.adl.util.Messages#<init>()V
  private init$(): void {
    // super(): java.lang.Object
  }
  private static new$(): Messages {
    const o = new Messages();
    o.init$();
    return o;
  }

  // @port java:org.adl.util.Messages#getString(Ljava/lang/String;)Ljava/lang/String;
  static getString$S(string: string | null): string {
    try {
      return Messages.RESOURCE_BUNDLE.getString(string);
    } catch (missingResourceException) {
      if (!isJava(missingResourceException, "MissingResourceException")) throw missingResourceException;
      return "!" + string + "!";
    }
  }

  // @port java:org.adl.util.Messages#getString(Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;
  static getString$SS(string: string | null, string2: string | null): string {
    try {
      let string3 = Messages.RESOURCE_BUNDLE.getString(string);
      string2 = Messages.mkRegxReady(string2);
      if (string2!.length >= 1000) {
        string2 = "Original value removed due to size";
      }
      // Dead in the original: string2.length() above threw NullPointerException if string2 was null.
      /* node:coverage ignore next */
      string3 = javaReplaceAll(string3, "p1", string2 !== null ? string2 : "");
      return string3;
    } catch (missingResourceException) {
      if (!isJava(missingResourceException, "MissingResourceException")) throw missingResourceException;
      return "!" + string + "!";
    }
  }

  // @port java:org.adl.util.Messages#getString(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;
  static getString$SSS(string: string | null, string2: string | null, string3: string | null): string {
    try {
      let string4 = Messages.RESOURCE_BUNDLE.getString(string);
      string2 = Messages.mkRegxReady(string2);
      string3 = Messages.mkRegxReady(string3);
      if (string2!.length >= 1000) {
        string2 = "[ Original value removed due to size ]";
      }
      // Dead in the original: string2.length() above threw NullPointerException if string2 was null.
      /* node:coverage ignore next */
      string4 = javaReplaceAll(string4, "p1", string2 !== null ? string2 : "");
      if (string3!.length >= 1000) {
        string3 = "[ Original value removed due to size ]";
      }
      // Dead in the original: string3.length() above threw NullPointerException if string3 was null.
      /* node:coverage ignore next */
      string4 = javaReplaceAll(string4, "p2", string3 !== null ? string3 : "");
      return string4;
    } catch (missingResourceException) {
      if (!isJava(missingResourceException, "MissingResourceException")) throw missingResourceException;
      return "!" + string + "!";
    }
  }

  // @port java:org.adl.util.Messages#getString(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;
  static getString$SSSS(string: string | null, string2: string | null, string3: string | null, string4: string | null): string {
    try {
      let string5 = Messages.RESOURCE_BUNDLE.getString(string);
      string2 = Messages.mkRegxReady(string2);
      string3 = Messages.mkRegxReady(string3);
      string4 = Messages.mkRegxReady(string4);
      string5 = javaReplaceAll(string5, "p1", string2 !== null ? string2 : "");
      string5 = javaReplaceAll(string5, "p2", string3 !== null ? string3 : "");
      string5 = javaReplaceAll(string5, "p3", string4 !== null ? string4 : "");
      return string5;
    } catch (missingResourceException) {
      if (!isJava(missingResourceException, "MissingResourceException")) throw missingResourceException;
      return "!" + string + "!";
    }
  }

  // @port java:org.adl.util.Messages#getString(Ljava/lang/String;Ljava/lang/String;I)Ljava/lang/String;
  static getString$SSI(string: string | null, string2: string | null, n: number): string {
    try {
      let string3 = Messages.RESOURCE_BUNDLE.getString(string);
      const string4: string | null = String(n);
      string2 = Messages.mkRegxReady(string2);
      string3 = javaReplaceAll(string3, "p1", string2 !== null ? string2 : "");
      // Dead in the original: Integer.toString(n) never returns null.
      /* node:coverage ignore next */
      string3 = javaReplaceAll(string3, "p2", string4 !== null ? string4 : "");
      return string3;
    } catch (missingResourceException) {
      if (!isJava(missingResourceException, "MissingResourceException")) throw missingResourceException;
      return "!" + string + "!";
    }
  }

  // @port java:org.adl.util.Messages#replace(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;
  private static replace(string: string, string2: string, string3: string): string {
    let n = 0;
    let n2 = -1;
    while ((n2 = string.indexOf(string2, n)) !== -1) {
      string = string.substring(0, n2) + string3 + string.substring(n2 + string2.length);
      n = n2 + string3.length;
    }
    return string;
  }

  // @port java:org.adl.util.Messages#mkRegxReady(Ljava/lang/String;)Ljava/lang/String;
  private static mkRegxReady(string: string | null): string | null {
    if (string !== null) {
      if (string.indexOf("\\") !== -1) {
        string = Messages.replace(string, "\\", "\\\\");
      }
      if (string.indexOf("$") !== -1) {
        string = Messages.replace(string, "$", "\\$");
      }
    }
    return string;
  }

  // @port java:org.adl.util.Messages#unNull(Ljava/lang/String;)Ljava/lang/String;
  static unNull(string: string | null): string {
    return string === null ? "" : string;
  }
}

registerClass(Messages);
