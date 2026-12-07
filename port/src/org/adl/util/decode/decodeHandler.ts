// @port java:org.adl.util.decode.decodeHandler
// Translated from port/decompiled/vineflower/util/org/adl/util/decode/decodeHandler.java (CFR's text is the
// same apart from local names; javap -c -p of util.jar's class read beside it for every method on
// 2026-12-07: the two NullPointerException handlers cover only the field stores, and decodeName's
// UnsupportedEncodingException handler covers getBytes, new String(byte[], String) and the store).
//
// Kept as the original has them, and recorded in the golden (oracle/golden/decode-handler.json):
// - mLogger is never assigned. An unknown encoding (the no-argument constructor's "", or any name Java does
//   not know) reaches the UnsupportedEncodingException handler, whose first statement, mLogger.severe,
//   throws NullPointerException out of decodeName; printStackTrace is never reached.
// - decodeName replaces each "%" and the two chars after it by the char their hex value names, without
//   checking them: a "%" in the last two places throws StringIndexOutOfBoundsException, a pair that is not
//   hex throws NumberFormatException ("%-1" and "%+f" are accepted, as Integer.parseInt(s, 16) takes a
//   sign), and a char decoded to "%" is not decoded again.
// - The decoded name goes through getBytes(encoding) and back, so a lone surrogate (from "%d8" and the
//   like) comes back as U+FFFD under UTF-16.
// - decodeObjectiveID of a string without "~" throws StringIndexOutOfBoundsException (substring(0, -1)),
//   and a case letter whose case mapping is longer than one char ("ß" upper-cased is "SS") lengthens it.
import { registerClass } from "../../../../java/classes.ts";
import { Logger, sourceOf } from "../../../../java/logging.ts";
import { caught, deref, javaCharAt, javaSubstring, javaTrim, parseJavaIntRadix } from "../../../../java/runtime.ts";
import { javaIsLowerCase, javaIsUpperCase, javaToLowerCase, javaToUpperCase } from "../../../../java/casing.ts";
import { javaGetBytes, javaNewString } from "../../../../java/charset.ts";
import { javaReplaceAll } from "../../../../java/regex.ts";

const at = sourceOf("org.adl.util.decode.decodeHandler");

export class decodeHandler {
  static readonly $javaName: string = "org.adl.util.decode.decodeHandler";

  // @port java:org.adl.util.decode.decodeHandler#mLogger:Ljava/util/logging/Logger;
  private mLogger: Logger | null = null;
  // @port java:org.adl.util.decode.decodeHandler#mEncodedFileName:Ljava/lang/String;
  private mEncodedFileName: string | null = null;
  // @port java:org.adl.util.decode.decodeHandler#mDecodedFileName:Ljava/lang/String;
  private mDecodedFileName: string | null = null;
  // @port java:org.adl.util.decode.decodeHandler#mEncoding:Ljava/lang/String;
  private mEncoding: string | null = null;

  // @port java:org.adl.util.decode.decodeHandler#<init>(Ljava/lang/String;Ljava/lang/String;)V
  protected init$SS(var1: string | null, var2: string | null): void {
    // super(): java.lang.Object
    this.setFileName(var1);
    this.setEncoding(var2);
  }
  static new$SS(var1: string | null, var2: string | null): decodeHandler {
    const o = new decodeHandler();
    o.init$SS(var1, var2);
    return o;
  }

  // @port java:org.adl.util.decode.decodeHandler#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
    this.setFileName("");
    this.setEncoding("");
  }
  static new$(): decodeHandler {
    const o = new decodeHandler();
    o.init$();
    return o;
  }

  // @port java:org.adl.util.decode.decodeHandler#setFileName(Ljava/lang/String;)V
  private setFileName(var1: string | null): void {
    try {
      this.mEncodedFileName = var1;
      // Dead in the original: the handler covers only the store to a field of this, which cannot throw NullPointerException.
      /* node:coverage ignore next */
    } catch ($e) { caught($e, "NullPointerException").printStackTrace(); }
  }

  // @port java:org.adl.util.decode.decodeHandler#setEncoding(Ljava/lang/String;)V
  private setEncoding(var1: string | null): void {
    try {
      this.mEncoding = var1;
      // Dead in the original: the handler covers only the store to a field of this, which cannot throw NullPointerException.
      /* node:coverage ignore next */
    } catch ($e) { caught($e, "NullPointerException").printStackTrace(); }
  }

  // @port java:org.adl.util.decode.decodeHandler#getDecodedFileName()Ljava/lang/String;
  getDecodedFileName(): string | null {
    return this.mDecodedFileName;
  }

  // @port java:org.adl.util.decode.decodeHandler#decode(Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;
  decode(var1: string | null, var2: string | null): string | null {
    this.setFileName(var1);
    this.setEncoding(var2);
    this.decodeName();
    return this.getDecodedFileName();
  }

  // @port java:org.adl.util.decode.decodeHandler#decodeName()V
  decodeName(): void {
    let var1 = -1;
    let var2 = "";
    let var5 = "";
    let var6 = "";
    let var7 = "";
    let var8 = deref(this.mEncodedFileName);
    const var9 = deref(this.mEncoding);
    var1 = deref(this.mEncodedFileName).indexOf("%");
    let var10 = var8.length;
    if (var1 > -1) {
      for (let var11 = 0; var11 < var10; var11++) {
        if (javaCharAt(var8, var11) === "%") {
          var5 = javaSubstring(var8, 0, var11);
          var6 = javaSubstring(var8, var11 + 3, var8.length);
          var2 = javaSubstring(var8, var11 + 1, var11 + 3);
          var2 = javaToLowerCase(var2);
          const var3 = parseJavaIntRadix(var2, 16);
          const var4 = var3 & 0xffff;
          var7 = String.fromCharCode(var4);
          var8 = var5 + var7 + var6;
          var10 -= 2;
        }
      }
    }

    try {
      const var20 = javaGetBytes(var8, var9);
      var8 = javaNewString(var20, var9);
      this.mDecodedFileName = var8;
    } catch ($e) {
      const var12 = caught($e, "UnsupportedEncodingException");
      deref(this.mLogger).severe("UnsupportedEncodingException thrown while decoding the file path.", at("decodeName"));
      // Dead in the original: mLogger is never assigned, so the severe call above always throws NullPointerException.
      /* node:coverage ignore next */
      var12.printStackTrace();
    }
  }

  // @port java:org.adl.util.decode.decodeHandler#processWhitespace(Ljava/lang/String;)Ljava/lang/String;
  static processWhitespace(var0: string | null): string | null {
    if (var0 === null) {
      return var0;
    } else {
      let var1 = javaReplaceAll(var0, "%20", " ");
      var1 = javaTrim(var1);

      while (var1.indexOf("  ") !== -1) {
        var1 = javaReplaceAll(var1, "  ", " ");
      }

      return var1;
    }
  }

  // @port java:org.adl.util.decode.decodeHandler#encodeObjectiveID(Ljava/lang/String;)Ljava/lang/String;
  static encodeObjectiveID(var0: string | null): string {
    let var1 = "";

    for (let var2 = 0; var2 < deref(var0).length; var2++) {
      const var3 = javaCharAt(deref(var0), var2).charCodeAt(0);
      if (javaIsUpperCase(var3)) {
        var1 = var1 + "U";
      } else if (javaIsLowerCase(var3)) {
        var1 = var1 + "L";
      } else {
        var1 = var1 + "O";
      }
    }

    return var1 + "~" + var0;
  }

  // @port java:org.adl.util.decode.decodeHandler#decodeObjectiveID(Ljava/lang/String;)Ljava/lang/String;
  static decodeObjectiveID(var0: string | null): string {
    const var1 = javaSubstring(deref(var0), 0, deref(var0).indexOf("~"));
    const var2 = javaSubstring(deref(var0), deref(var0).indexOf("~") + 1, deref(var0).length);
    let var3 = "";
    if (var1.length !== var2.length) {
      return "";
    } else {
      for (let var4 = 0; var4 < var1.length; var4++) {
        const var5 = javaCharAt(var1, var4);
        const var6 = javaSubstring(var2, var4, var4 + 1);
        if (var5 === "U") {
          var3 = var3 + javaToUpperCase(var6);
        } else if (var5 === "L") {
          var3 = var3 + javaToLowerCase(var6);
        } else {
          var3 = var3 + var6;
        }
      }

      return var3;
    }
  }
}

registerClass(decodeHandler);
