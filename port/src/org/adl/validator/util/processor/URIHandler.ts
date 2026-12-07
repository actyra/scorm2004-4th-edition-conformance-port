// @port java:org.adl.validator.util.processor.URIHandler
// Translated from port/decompiled/cfr/adlvalidator/org/adl/validator/util/processor/URIHandler.java (Vineflower
// agrees apart from local names and layout). The content package validator's URI helpers: percent-encoding
// and decoding through a charset round trip, ".." folded out of a path, and checks of a href's scheme,
// special characters and extension.
//
// Kept as the original has them, and recorded in the golden (oracle/golden/uri-handler.json):
// - decode replaces each "%" and the two chars after it by the char their hex value names: a "%" in the last
//   two places throws StringIndexOutOfBoundsException (only NumberFormatException is caught, and gives null);
//   Integer.parseInt(s, 16) takes a sign, so "%-1" is U+FFFF; a char decoded to "%" is not decoded again.
// - Each decoded escape is one char from two hex digits, so "%c3%a9" is two chars, not UTF-8's one.
// - encode writes a char above 127 as "%" and its unpadded lower-case hex ("%e9", "%100"), each half of a
//   surrogate pair alone; an encoding Java does not know gives back the string unchanged, but decode gives
//   null. Both round-trip through getBytes and new String. encode's output is ASCII, so its round trip
//   changes nothing. decode's escapes give no surrogates (U+0000 to U+00FF, or U+FFF1 to U+FFFF with a sign),
//   but the input's other chars pass through, so a raw lone surrogate comes back as U+FFFD, while a pair is kept.
// - escapeDirectories returns the slash-converted path, not its argument, when ".." goes past the root,
//   and wasRootExceeded counts the ".." names that did ("x/y/../../.." counts 1); "." and empty names are
//   kept, and split drops trailing empty names, so "a/" comes back as "a" and "/" as "". mBeyondRoot is reset
//   before a null path fails.
// - isValidExtension of "/" (split gives no names) throws ArrayIndexOutOfBoundsException.
// - escapeSpecialCharacters escapes "%" first, so the "%" of the escapes after it is not escaped again.
// - The private int constants are never read: javac inlined them where the source used them.
import { JavaLinkedList } from "../../../../../java/collections.ts";
import { JavaFile } from "../../../../../java/io.ts";
import { at, caught, deref, javaCharAt, javaIntegerToString, javaReplaceChar, javaSubstring, javaTrim, parseJavaIntRadix } from "../../../../../java/runtime.ts";
import { javaToLowerCase } from "../../../../../java/casing.ts";
import { javaGetBytes, javaNewString } from "../../../../../java/charset.ts";
import { javaReplaceAll, javaSplit } from "../../../../../java/regex.ts";
import { registerClass } from "../../../../../java/classes.ts";

export class URIHandler {
  static readonly $javaName: string = "org.adl.validator.util.processor.URIHandler";

  // @port java:org.adl.validator.util.processor.URIHandler#ENCODING:Ljava/lang/String;
  static readonly ENCODING: string = "UTF-16";
  // @port java:org.adl.validator.util.processor.URIHandler#TWO:I
  private static readonly TWO: number = 2;
  // @port java:org.adl.validator.util.processor.URIHandler#THREE:I
  private static readonly THREE: number = 3;
  // @port java:org.adl.validator.util.processor.URIHandler#FOUR:I
  private static readonly FOUR: number = 4;
  // @port java:org.adl.validator.util.processor.URIHandler#FIVE:I
  private static readonly FIVE: number = 5;
  // @port java:org.adl.validator.util.processor.URIHandler#SIX:I
  private static readonly SIX: number = 6;
  // @port java:org.adl.validator.util.processor.URIHandler#SIXTEEN:I
  private static readonly SIXTEEN: number = 16;
  // @port java:org.adl.validator.util.processor.URIHandler#BASIC_LATIN:I
  private static readonly BASIC_LATIN: number = 127;

  // @port java:org.adl.validator.util.processor.URIHandler#mBeyondRoot:I
  private mBeyondRoot: number = 0;

  // @port java:org.adl.validator.util.processor.URIHandler#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
    this.mBeyondRoot = 0;
  }
  static new$(): URIHandler {
    const o = new URIHandler();
    o.init$();
    return o;
  }

  // @port java:org.adl.validator.util.processor.URIHandler#encode(Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;
  static encode(string: string | null, string2: string | null): string | null {
    const string3 = deref(string);
    const string4 = deref(string2);
    let string5 = "";
    const n = string3.length;
    let c = 0;
    for (let i = 0; i < n; ++i) {
      const c2 = javaCharAt(string3, i);
      c = c2.charCodeAt(0);
      string5 = c > 127 ? string5 + "%" + javaIntegerToString(c, 16) : string5 + c2;
    }
    try {
      const byArray = javaGetBytes(string5, string4);
      const string6 = javaNewString(byArray, string4);
      string5 = string6;
      return string5;
    } catch ($e) {
      caught($e, "UnsupportedEncodingException");
      return string;
    }
  }

  // @port java:org.adl.validator.util.processor.URIHandler#decode(Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;
  static decode(string: string | null, string2: string | null): string | null {
    let n = -1;
    let string3 = "";
    let string4 = "";
    let string5 = "";
    let string6 = "";
    let string7 = "";
    let string8 = deref(string);
    const string9 = deref(string2);
    n = deref(string).indexOf("%");
    let n2 = string8.length;
    if (n > -1) {
      for (let i = 0; i < n2; ++i) {
        if (javaCharAt(string8, i) !== "%") continue;
        string4 = javaSubstring(string8, 0, i);
        string5 = javaSubstring(string8, i + 3, string8.length);
        string3 = javaSubstring(string8, i + 1, i + 3);
        string3 = javaToLowerCase(string3);
        try {
          const n3 = parseJavaIntRadix(string3, 16);
          const c = n3 & 0xffff;
          string6 = String.fromCharCode(c);
        } catch ($e) {
          caught($e, "NumberFormatException");
          return null;
        }
        string8 = string4 + string6 + string5;
        n2 -= 2;
      }
    }
    try {
      const byArray = javaGetBytes(string8, string9);
      string8 = javaNewString(byArray, string9);
      string7 = string8;
      return string7;
    } catch ($e) {
      caught($e, "UnsupportedEncodingException");
      return null;
    }
  }

  // @port java:org.adl.validator.util.processor.URIHandler#escapeDirectories(Ljava/lang/String;)Ljava/lang/String;
  escapeDirectories(string: string | null): string {
    let n: number;
    this.mBeyondRoot = 0;
    const linkedList = JavaLinkedList.new$() as JavaLinkedList<string>;
    string = javaReplaceChar(deref(string), JavaFile.separatorChar, "/");
    const stringArray = javaSplit(string, "/");
    for (n = 0; n < stringArray.length; ++n) {
      linkedList.add(at(stringArray, n));
    }
    for (n = 0; n < linkedList.size(); ++n) {
      if (!(deref(linkedList.get(n)) === "..")) continue;
      linkedList.remove(n);
      if (n > 0) {
        linkedList.remove(n - 1);
        n -= 2;
        continue;
      }
      ++this.mBeyondRoot;
      --n;
    }
    if (this.mBeyondRoot > 0) {
      return string;
    }
    const iterator = linkedList.iterator();
    let string2 = "";
    let string3 = "";
    let n2 = 0;
    while (iterator.hasNext()) {
      string3 = deref(iterator.next());
      if (n2 > 0) {
        string2 = string2 + "/";
      }
      string2 = string2 + string3;
      ++n2;
    }
    return string2;
  }

  // @port java:org.adl.validator.util.processor.URIHandler#wasRootExceeded()I
  wasRootExceeded(): number {
    return this.mBeyondRoot;
  }

  // @port java:org.adl.validator.util.processor.URIHandler#isURL(Ljava/lang/String;)Z
  static isURL(string: string | null): boolean {
    if (string !== null) {
      return (string.length > 4 && javaSubstring(string, 0, 5) === "http:") || (string.length > 5 && javaSubstring(string, 0, 6) === "https:") || (string.length > 3 && javaSubstring(string, 0, 4) === "ftp:") || (string.length > 4 && javaSubstring(string, 0, 5) === "ftps:");
    }
    return false;
  }

  // @port java:org.adl.validator.util.processor.URIHandler#containsSpecialCharacters(Ljava/lang/String;)Z
  static containsSpecialCharacters(string: string | null): boolean {
    return deref(string).indexOf("{") !== -1 || deref(string).indexOf("}") !== -1 || deref(string).indexOf("^") !== -1 || deref(string).indexOf("%") !== -1 || deref(string).indexOf("&") !== -1 || deref(string).indexOf("`") !== -1 || deref(string).indexOf("#") !== -1;
  }

  // @port java:org.adl.validator.util.processor.URIHandler#escapeSpecialCharacters(Ljava/lang/String;)Ljava/lang/String;
  static escapeSpecialCharacters(string: string | null): string {
    string = javaReplaceAll(string, "%", "%25");
    string = javaReplaceAll(string, "[{]", "%7B");
    string = javaReplaceAll(string, "[}]", "%7D");
    string = javaReplaceAll(string, "\\^", "%5E");
    string = javaReplaceAll(string, "&", "%26");
    string = javaReplaceAll(string, "`", "%60");
    string = javaReplaceAll(string, "#", "%23");
    return string;
  }

  // @port java:org.adl.validator.util.processor.URIHandler#processWhitespace(Ljava/lang/String;)Ljava/lang/String;
  static processWhitespace(string: string | null): string | null {
    if (string === null) {
      return string;
    }
    let string2 = javaReplaceAll(string, "%20", " ");
    string2 = javaTrim(string2);
    while (string2.indexOf("  ") !== -1) {
      string2 = javaReplaceAll(string2, "  ", " ");
    }
    return string2;
  }

  // @port java:org.adl.validator.util.processor.URIHandler#isValidExtension(Ljava/lang/String;)Z
  static isValidExtension(string: string | null): boolean {
    string = javaReplaceAll(string, "\\\\", "/");
    const string2 = string.indexOf("/") !== -1 ? at(javaSplit(string, "/"), javaSplit(string, "/").length - 1) : string;
    const string3 = string2.indexOf(".") === -1 ? "" : javaSubstring(string2, string2.lastIndexOf(".") + 1, string2.length);
    return !(string3 === "");
  }
}

registerClass(URIHandler);
