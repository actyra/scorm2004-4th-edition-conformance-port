// @port java:org.adl.validator.util.processor.ParameterHandler
// Translated from port/decompiled/cfr/adlvalidator/org/adl/validator/util/processor/ParameterHandler.java
// (Vineflower agrees apart from local names and layout). Checks the parameters of a launch URL
// ("?name=value&..." or "#fragment") against the URI characters RFC 2396 allows, and strips them.
//
// Kept as the original has them:
// - mPattern is "[[0-9a-zA-Z]|[-_.!*'()]|[%[[0-9a-fA-F](2)]]]*": one character class, the union of three
//   nested classes and two literal '|', so it also allows '|', '(', ')' and '2', and an escape is any '%'
//   followed by anything the class allows, not "%" and two hex digits.
// - checkParameters() on text with one "&"-separated token replaces the fragment's verdict with the
//   token's own (a bad fragment after a good name=value passes); text of nothing but '&' passes.
// - checkQuestionMarkSyntax() with one token splits the whole text, '&' included, not the token.
// - performEqualSplit() reads only the first two parts of "a=b=c"; String.split drops trailing empty
//   strings, so "a=" fails as one part.
// - removeParameters() splits on '?' (or '#'): text that is only separators splits into no parts, and
//   reading part 0 is ArrayIndexOutOfBoundsException: 0. Its null test is string.equals(null), never true:
//   a null string is a NullPointerException.
import { StringTokenizer, at, deref, javaEquals, javaSubstring, javaTrim } from "../../../../../java/runtime.ts";
import { javaMatches, javaSplit } from "../../../../../java/regex.ts";
import { registerClass } from "../../../../../java/classes.ts";

export class ParameterHandler {
  static readonly $javaName: string = "org.adl.validator.util.processor.ParameterHandler";

  // @port java:org.adl.validator.util.processor.ParameterHandler#mUnreservedValues:Ljava/lang/String;
  private static mUnreservedValues: string | null = null;
  // @port java:org.adl.validator.util.processor.ParameterHandler#mMark:Ljava/lang/String;
  private static mMark: string | null = null;
  // @port java:org.adl.validator.util.processor.ParameterHandler#mEscaped:Ljava/lang/String;
  private static mEscaped: string | null = null;
  // @port java:org.adl.validator.util.processor.ParameterHandler#mPattern:Ljava/lang/String;
  private static mPattern: string | null = null;

  // @port java:org.adl.validator.util.processor.ParameterHandler#<clinit>()V
  static $clinit(): void {
    ParameterHandler.mUnreservedValues = "[0-9a-zA-Z]";
    ParameterHandler.mMark = "[-_.!*'()]";
    ParameterHandler.mEscaped = "[%[[0-9a-fA-F](2)]]";
    ParameterHandler.mPattern = "[" + ParameterHandler.mUnreservedValues + "|" + ParameterHandler.mMark + "|" + ParameterHandler.mEscaped + "]*";
  }

  // @port java:org.adl.validator.util.processor.ParameterHandler#<init>()V
  private init$(): void {
    // super(): java.lang.Object
  }
  static new$(): ParameterHandler {
    const o = new ParameterHandler();
    o.init$();
    return o;
  }

  // @port java:org.adl.validator.util.processor.ParameterHandler#checkParameters(Ljava/lang/String;)Z
  static checkParameters(string: string | null): boolean {
    if (string === null) {
      return false;
    }
    let bl = true;
    if (javaTrim(string) === "") {
      return false;
    }
    if (string.startsWith("#")) {
      bl = ParameterHandler.checkPoundSyntax(javaSubstring(string, 1));
    } else if (string.startsWith("?")) {
      bl = ParameterHandler.checkQuestionMarkSyntax(javaSubstring(string, 1));
    } else {
      let n = -1;
      n = string.lastIndexOf("#");
      if (n !== -1) {
        const object = javaSubstring(string, n);
        string = javaSubstring(string, 0, n);
        // Dead in the original: object starts with the '#' found at n, so it is never "".
        /* node:coverage ignore next */
        if (!(object === "")) { bl = ParameterHandler.validateCrossHatch(object) && bl; }
      }
      const object = new StringTokenizer(string, "&");
      if (object.countTokens() === 1) {
        const string2 = object.nextToken();
        bl = ParameterHandler.performEqualSplit(string2);
      } else {
        while (object.hasMoreTokens()) {
          const string3 = object.nextToken();
          if (string3.indexOf("=") !== -1) {
            bl = ParameterHandler.performEqualSplit(string3) && bl;
            continue;
          }
          bl = false;
          break;
        }
      }
    }
    return bl;
  }

  // @port java:org.adl.validator.util.processor.ParameterHandler#checkPoundSyntax(Ljava/lang/String;)Z
  private static checkPoundSyntax(string: string): boolean {
    return javaMatches(deref(ParameterHandler.mPattern), string);
  }

  // @port java:org.adl.validator.util.processor.ParameterHandler#checkQuestionMarkSyntax(Ljava/lang/String;)Z
  private static checkQuestionMarkSyntax(string: string): boolean {
    let bl = true;
    let n = -1;
    n = string.lastIndexOf("#");
    if (n !== -1) {
      const object = javaSubstring(string, n);
      string = javaSubstring(string, 0, n);
      // Dead in the original: object starts with the '#' found at n, so it is never "".
      /* node:coverage ignore next */
      if (!(object === "")) { bl = ParameterHandler.validateCrossHatch(object) && bl; }
    }
    const object = new StringTokenizer(string, "&");
    if (object.countTokens() === 1) {
      bl = string.indexOf("=") === -1 ? false : ParameterHandler.performEqualSplit(string) && bl;
    } else {
      while (object.hasMoreTokens()) {
        const string2 = object.nextToken();
        if (string2.indexOf("=") !== -1) {
          bl = ParameterHandler.performEqualSplit(string2) && bl;
          continue;
        }
        bl = false;
        break;
      }
    }
    return bl;
  }

  // @port java:org.adl.validator.util.processor.ParameterHandler#performEqualSplit(Ljava/lang/String;)Z
  private static performEqualSplit(string: string): boolean {
    let bl = true;
    const stringArray = javaSplit(string, "=");
    if (stringArray.length > 1) {
      if (at(stringArray, 0) === "") {
        bl = false;
      } else {
        bl = javaMatches(deref(ParameterHandler.mPattern), at(stringArray, 0)) && bl;
      }
      bl = at(stringArray, 1) === "" ? false : javaMatches(deref(ParameterHandler.mPattern), at(stringArray, 1)) && bl;
    } else {
      bl = false;
    }
    return bl;
  }

  // @port java:org.adl.validator.util.processor.ParameterHandler#validateCrossHatch(Ljava/lang/String;)Z
  private static validateCrossHatch(string: string): boolean {
    let bl = true;
    // Dead in the original: both callers pass text that starts with '#', so the false arm never runs.
    /* node:coverage ignore next */
    bl = string.startsWith("#") ? ParameterHandler.checkPoundSyntax(javaSubstring(string, 1)) : false;
    return bl;
  }

  // @port java:org.adl.validator.util.processor.ParameterHandler#removeParameters(Ljava/lang/String;)Ljava/lang/String;
  static removeParameters(string: string | null): string | null {
    let string2 = "";
    // Dead in the original: String.equals(null) is always false; a null string fails here instead.
    /* node:coverage ignore next */
    if (javaEquals(deref(string), null)) return null;
    string2 = deref(string).indexOf("?") !== -1 ? at(javaSplit(string, "[?]"), 0) : (deref(string).indexOf("#") !== -1 ? at(javaSplit(string, "#"), 0) : deref(string));
    return string2;
  }
}

registerClass(ParameterHandler);
