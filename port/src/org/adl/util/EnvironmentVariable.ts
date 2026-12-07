// @port java:org.adl.util.EnvironmentVariable
// Translated from port/decompiled/cfr/SCOTest/org/adl/util/EnvironmentVariable.java (the same class is in
// util.jar and debug.jar: javap -c -p of the three copies is identical; Vineflower's text is the same).
// CTSEnvironmentVariable.getValue without the cache: every call runs the command (src/java/process.ts).
//
// Kept as the original has them, and recorded in the golden (oracle/golden/cts-env.json):
// - A variable that is not set prints "%NAME%", which is returned as "". So is any value starting with "%".
// - getValue(null) asks for the variable "null" ("cmd.exe /c echo %null%").
// - A command that prints nothing makes readLine return null, and startsWith throws NullPointerException,
//   which neither handler catches.
// - After an IOException the method returns the "" it started with (new String()).
import { registerClass } from "../../../java/classes.ts";
import { JavaBufferedReader, JavaInputStreamReader, JavaRuntime, type JavaProcess } from "../../../java/process.ts";
import { deref, isJava } from "../../../java/runtime.ts";
import { javaEqualsIgnoreCase } from "../../../java/casing.ts";
import { System } from "../../../java/system.ts";

export class EnvironmentVariable {
  static readonly $javaName: string = "org.adl.util.EnvironmentVariable";

  // @port java:org.adl.util.EnvironmentVariable#<init>()V
  private init$(): void {
    // super(): java.lang.Object
  }
  static new$(): EnvironmentVariable {
    const o = new EnvironmentVariable();
    o.init$();
    return o;
  }

  // @port java:org.adl.util.EnvironmentVariable#getValue(Ljava/lang/String;)Ljava/lang/String;
  static getValue(string: string | null): string | null {
    let string2: string | null = "";
    try {
      const string3 = System.getProperty("os.name");
      const process: JavaProcess = javaEqualsIgnoreCase(string3, "Windows 95") || javaEqualsIgnoreCase(string3, "Windows 98") || javaEqualsIgnoreCase(string3, "Windows Me") ? JavaRuntime.getRuntime().exec("command.com /c echo %" + string + "%") : JavaRuntime.getRuntime().exec("cmd.exe /c echo %" + string + "%");
      process.waitFor();
      const bufferedReader = new JavaBufferedReader(new JavaInputStreamReader(process.getInputStream()));
      string2 = bufferedReader.readLine();
      if (deref(string2).startsWith("%")) {
        string2 = "";
      }
      bufferedReader.close();
      process.destroy();
    } catch ($e) {
      if (isJava($e, "IOException")) {
        System.out.println("Could not read environment variable key " + string);
      }
      // Dead in the original: waitFor is the only call that can throw InterruptedException, and nothing interrupts the thread that reads the variable (the port's waitFor never throws it).
      /* node:coverage ignore next */
      else if (isJava($e, "InterruptedException")) { System.out.println("The process has been interrupted"); }
      else {
        throw $e;
      }
    }
    return string2;
  }
}

registerClass(EnvironmentVariable);
