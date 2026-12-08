// @port java:org.adl.util.support.SupportVerifier
// Translated from port/decompiled/vineflower/util/org/adl/util/support/SupportVerifier.java, with its inner
// class PrivilegedGetSP (which keeps its SupportVerifier in this$0), read beside javap -c -p of both in
// util.jar (port/.tools/supportverifier.javap.txt); the locals keep Vineflower's names.
//
// What the log applet (LogManagerInterfaceApplet) reports about the machine: whether the Java version and the
// operating system are ones ADL supported, and their names; and, for the LMS test applet's start, whether an
// environment variable is set (an error dialog when it is not, src/java/swing.ts).
//
// Kept as the original has them, and recorded in the golden (oracle/golden/support-verifier.json):
// - The version is cut at "." by parseToArray, which counts the pieces first and then fills them while the
//   rest is not "", so a trailing "." leaves a null last piece ("1." gives ["1", null], then
//   Integer.parseInt(null) throws NumberFormatException "null"), and "" gives [null].
// - A one-piece version is supported when it is above 1. Otherwise the second piece decides: 0 to 3 never,
//   4 from 1.4.2_13, 5 from 1.5.0_10, anything else always; a first piece above 1 always, below 1 never.
// - A third piece with "_" is split at "_" with String.split, which drops a trailing empty piece, so
//   "1.5.0_" reads past the array (ArrayIndexOutOfBoundsException 1). With no third piece ("1.4") the
//   answer is false.
// - Its test that the array of pieces is not "" (Object.equals on a String[]) is always true: marked dead.
// - os.name is compared, ignoring case, with Windows 95, 98 and NT only; a null os.name throws
//   NullPointerException.
// - getCurrentOS replaces "Service Pack" with "SP" in sun.os.patch.level; an unset level throws
//   NullPointerException from toString() on the null PrivilegedGetSP returns.
// - verifyEnvironmentVariable shows its error box when the variable's value is "" (unset, or a value
//   starting with "%": EnvironmentVariable.ts), and goes on.
import { registerClass } from "../../../../java/classes.ts";
import type { JavaPrivilegedAction } from "../../../../java/security.ts";
import { javaDoPrivileged } from "../../../../java/security.ts";
import { System } from "../../../../java/system.ts";
import { at, caught, deref, javaSubstring, javaValueOf, parseJavaInt } from "../../../../java/runtime.ts";
import { javaEqualsIgnoreCase } from "../../../../java/casing.ts";
import { javaReplaceAll, javaSplit } from "../../../../java/regex.ts";
import { EnvironmentVariable } from "../EnvironmentVariable.ts";
import { MessageBox } from "../MessageBox.ts";

export class SupportVerifier {
  static readonly $javaName: string = "org.adl.util.support.SupportVerifier";

  // @port java:org.adl.util.support.SupportVerifier#FIRST_SUPPORTED_JRE5_SUB:I
  private static readonly FIRST_SUPPORTED_JRE5_SUB: number = 10;
  // @port java:org.adl.util.support.SupportVerifier#FIRST_SUPPORTED_JRE5_MINOR:I
  private static readonly FIRST_SUPPORTED_JRE5_MINOR: number = 0;
  // @port java:org.adl.util.support.SupportVerifier#FIRST_SUPPORTED_JRE14_SUB:I
  private static readonly FIRST_SUPPORTED_JRE14_SUB: number = 13;
  // @port java:org.adl.util.support.SupportVerifier#FIRST_SUPPORTED_JRE14_MINOR:I
  private static readonly FIRST_SUPPORTED_JRE14_MINOR: number = 2;
  // @port java:org.adl.util.support.SupportVerifier#mNonSupportedOS:[Ljava/lang/String;
  private static mNonSupportedOS: (string | null)[] | null = null;

  // @port java:org.adl.util.support.SupportVerifier#<clinit>()V
  static $clinit(): void {
    SupportVerifier.mNonSupportedOS = ["Windows 95", "Windows 98", "Windows NT"];
  }

  // @port java:org.adl.util.support.SupportVerifier#<init>()V
  private init$(): void {
    // super(): java.lang.Object
  }
  static new$(): SupportVerifier {
    const o = new SupportVerifier();
    o.init$();
    return o;
  }

  // @port java:org.adl.util.support.SupportVerifier#verifyEnvironmentVariable(Ljava/lang/String;)V
  verifyEnvironmentVariable(var1: string | null): void {
    const var2 = EnvironmentVariable.getValue(var1);
    if (deref(var2) === "") {
      const var3 = "Environment Error";
      const var4 = "The \"" + javaValueOf(var1) + "\" Environment Variable could " + "not be detected.  This Environment\n Variable " + "must be set correctly for successful " + "operation of this software.";
      MessageBox.new$ISS(1, var4, var3);
    }
  }

  // @port java:org.adl.util.support.SupportVerifier#verifyJRESupportBoolean()Z
  verifyJRESupportBoolean$(): boolean {
    return this.verifyJRESupportBoolean$S(null);
  }

  // @port java:org.adl.util.support.SupportVerifier#verifyJRESupportBoolean(Ljava/lang/String;)Z
  verifyJRESupportBoolean$S(var1: string | null): boolean {
    let var2: string | null = "";
    if (var1 !== null && var1 !== "") {
      var2 = var1;
    } else {
      var2 = System.getProperty("java.version");
    }

    let var3 = false;
    const var4 = this.parseToArray(var2, ".");
    if (var4.length === 1) {
      return parseJavaInt(at(var4, 0)) > 1;
    } else {
      if (parseJavaInt(at(var4, 0)) < 1) {
        var3 = false;
      } else if (parseJavaInt(at(var4, 0)) > 1) {
        var3 = true;
      } else {
        // Dead in the original: !var4.equals("") compares a String[] with a String (Object.equals), always true.
        switch (parseJavaInt(at(var4, 1))) {
          case 0:
          case 1:
          case 2:
          case 3:
            var3 = false;
            break;
          case 4:
            var3 = this.verifyMinorVersion(var4, 2, 13);
            break;
          case 5:
            var3 = this.verifyMinorVersion(var4, 0, 10);
            break;
          default:
            var3 = true;
        }
      }

      return var3;
    }
  }

  // @port java:org.adl.util.support.SupportVerifier#verifyMinorVersion([Ljava/lang/String;II)Z
  private verifyMinorVersion(var1: (string | null)[] | null, var2: number, var3: number): boolean {
    let var4 = false;
    if (deref(var1).length > 2) {
      if (deref(at(var1, 2)).indexOf("_") > -1) {
        const var5 = parseJavaInt(at(javaSplit(at(var1, 2), "_"), 0));
        if (var5 === var2) {
          var4 = parseJavaInt(at(javaSplit(at(var1, 2), "_"), 1)) >= var3;
        } else if (var5 > var2) {
          var4 = true;
        } else {
          var4 = false;
        }
      } else {
        var4 = parseJavaInt(at(var1, 2)) > var2;
      }
    }

    return var4;
  }

  // @port java:org.adl.util.support.SupportVerifier#verifyOSSupportBoolean()Z
  verifyOSSupportBoolean(): boolean {
    const var1 = System.getProperty("os.name");
    let var2 = true;
    const var3 = deref(SupportVerifier.mNonSupportedOS).length;

    for (let var4 = 0; var4 < var3; var4++) {
      if (javaEqualsIgnoreCase(deref(var1), at(SupportVerifier.mNonSupportedOS, var4))) {
        var2 = false;
        break;
      }
    }

    return var2;
  }

  // @port java:org.adl.util.support.SupportVerifier#getCurrentOS()Ljava/lang/String;
  getCurrentOS(): string | null {
    const var1 = System.getProperty("os.name");
    const var2 = SupportVerifier$PrivilegedGetSP.new$OS(this, "sun.os.patch.level");
    const var3 = String(deref(javaDoPrivileged(var2)));
    const var4 = javaReplaceAll(var3, "Service Pack", "SP");
    return javaValueOf(var1) + " - " + var4;
  }

  // @port java:org.adl.util.support.SupportVerifier#getCurrentJRE()Ljava/lang/String;
  getCurrentJRE(): string | null {
    return System.getProperty("java.version");
  }

  // @port java:org.adl.util.support.SupportVerifier#parseToArray(Ljava/lang/String;C)[Ljava/lang/String;
  private parseToArray(var1: string | null, var2: string): (string | null)[] {
    let var3 = 1;

    for (let var4 = deref(var1); var4.indexOf(var2) !== -1; var3++) {
      var4 = javaSubstring(var4, var4.indexOf(var2) + 1, var4.length);
    }

    const var5: (string | null)[] = new Array<string | null>(var3).fill(null);
    let var6 = 0;

    while (deref(var1) !== "") {
      const s = deref(var1);
      if (s.indexOf(var2) !== -1) {
        var5[var6++] = javaSubstring(s, 0, s.indexOf(var2));
        var1 = javaSubstring(s, s.indexOf(var2) + 1, s.length);
      } else {
        var5[var6++] = s;
        var1 = "";
      }
    }

    return var5;
  }
}

// @port java:org.adl.util.support.SupportVerifier$PrivilegedGetSP
/** SupportVerifier.PrivilegedGetSP: reads one System property inside doPrivileged. */
export class SupportVerifier$PrivilegedGetSP implements JavaPrivilegedAction<unknown> {
  static readonly $javaName: string = "org.adl.util.support.SupportVerifier$PrivilegedGetSP";

  // @port java:org.adl.util.support.SupportVerifier$PrivilegedGetSP#mSPKey:Ljava/lang/String;
  mSPKey: string | null = null;
  // @port java:org.adl.util.support.SupportVerifier$PrivilegedGetSP#mSPValue:Ljava/lang/Object;
  mSPValue: unknown = null;
  // @port java:org.adl.util.support.SupportVerifier$PrivilegedGetSP#this$0:Lorg/adl/util/support/SupportVerifier;
  this$0: SupportVerifier | null = null;

  // @port java:org.adl.util.support.SupportVerifier$PrivilegedGetSP#<init>(Lorg/adl/util/support/SupportVerifier;Ljava/lang/String;)V
  private init$OS(this$0: SupportVerifier | null, var2: string | null): void {
    this.this$0 = this$0;
    // super(): java.lang.Object
    this.mSPKey = var2;
  }
  static new$OS(this$0: SupportVerifier | null, var2: string | null): SupportVerifier$PrivilegedGetSP {
    const o = new SupportVerifier$PrivilegedGetSP();
    o.init$OS(this$0, var2);
    return o;
  }

  // @port java:org.adl.util.support.SupportVerifier$PrivilegedGetSP#run()Ljava/lang/Object;
  run(): unknown {
    try {
      this.mSPValue = System.getProperty(this.mSPKey);
    } catch ($e) {
      const var2 = caught($e, "Exception");
      var2.printStackTrace();
    }

    return this.mSPValue;
  }
}

registerClass(SupportVerifier);
registerClass(SupportVerifier$PrivilegedGetSP);
