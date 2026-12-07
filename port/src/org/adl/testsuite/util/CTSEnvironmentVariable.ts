// @port java:org.adl.testsuite.util.CTSEnvironmentVariable
// Translated from port/decompiled/cfr/testsuiteutil/org/adl/testsuite/util/CTSEnvironmentVariable.java (the
// same class is in util.jar: javap -c -p of the two copies is identical; Vineflower's text is the same).
// The variable is read the way the original reads it: Runtime.exec runs `cmd.exe /c echo %NAME%` (or
// `command.com` when os.name names Windows 95, 98 or Me) and the first line printed is the value. What the
// command prints is the host's (src/java/process.ts setHostExec); os.name is the host's (src/java/system.ts).
//
// Kept as the original has them, and recorded in the golden (oracle/golden/cts-env.json):
// - A variable that is not set prints "%NAME%", which is returned as "". So is any value starting with "%".
// - dataAlreadyLookedUp is set only after a read that got through to the end; after an IOException (the
//   program cannot be started) the next call runs the command again and prints the message again.
// - Once a value has been read it is returned for every later call, even if AuditorIndicator.ON changes
//   and the other variable is meant.
// - A command that prints nothing makes readLine return null, and startsWith throws NullPointerException,
//   which neither handler catches.
import { registerClass } from "../../../../java/classes.ts";
import { JavaBufferedReader, JavaInputStreamReader, JavaRuntime, type JavaProcess } from "../../../../java/process.ts";
import { deref, isJava } from "../../../../java/runtime.ts";
import { javaEqualsIgnoreCase } from "../../../../java/casing.ts";
import { System } from "../../../../java/system.ts";
import { AuditorIndicator } from "./AuditorIndicator.ts";

export class CTSEnvironmentVariable {
  static readonly $javaName: string = "org.adl.testsuite.util.CTSEnvironmentVariable";

  // @port java:org.adl.testsuite.util.CTSEnvironmentVariable#ST_ENV:Ljava/lang/String;
  private static readonly ST_ENV: string = "SCORM4ED_TS10ST_HOME";
  // @port java:org.adl.testsuite.util.CTSEnvironmentVariable#AT_ENV:Ljava/lang/String;
  private static readonly AT_ENV: string = "SCORM4ED_CTS10AT_HOME";
  // @port java:org.adl.testsuite.util.CTSEnvironmentVariable#dataAlreadyLookedUp:Z
  private static dataAlreadyLookedUp: boolean = false;
  // @port java:org.adl.testsuite.util.CTSEnvironmentVariable#mEnvironmentVariable:Ljava/lang/String;
  private static mEnvironmentVariable: string | null = null;

  // @port java:org.adl.testsuite.util.CTSEnvironmentVariable#<clinit>()V
  static $clinit(): void {
    CTSEnvironmentVariable.dataAlreadyLookedUp = false;
    // Not in the class file's <clinit> (javap: only dataAlreadyLookedUp = false): the static starts at its
    // JVM default, null, as in a fresh class loader, and reinitializeClasses() restores it here.
    CTSEnvironmentVariable.mEnvironmentVariable = null;
  }

  // @port java:org.adl.testsuite.util.CTSEnvironmentVariable#<init>()V
  private init$(): void {
    // super(): java.lang.Object
  }
  static new$(): CTSEnvironmentVariable {
    const o = new CTSEnvironmentVariable();
    o.init$();
    return o;
  }

  // @port java:org.adl.testsuite.util.CTSEnvironmentVariable#getCTSEnvironmentVarName()Ljava/lang/String;
  static getCTSEnvironmentVarName(): string {
    let string = "";
    string = AuditorIndicator.ON ? "SCORM4ED_CTS10AT_HOME" : "SCORM4ED_TS10ST_HOME";
    return string;
  }

  // @port java:org.adl.testsuite.util.CTSEnvironmentVariable#getCTSEnvironmentVariable()Ljava/lang/String;
  static getCTSEnvironmentVariable(): string | null {
    if (CTSEnvironmentVariable.dataAlreadyLookedUp) {
      return CTSEnvironmentVariable.mEnvironmentVariable;
    }
    CTSEnvironmentVariable.mEnvironmentVariable = AuditorIndicator.ON ? CTSEnvironmentVariable.getValue("SCORM4ED_CTS10AT_HOME") : CTSEnvironmentVariable.getValue("SCORM4ED_TS10ST_HOME");
    return CTSEnvironmentVariable.mEnvironmentVariable;
  }

  // @port java:org.adl.testsuite.util.CTSEnvironmentVariable#getValue(Ljava/lang/String;)Ljava/lang/String;
  private static getValue(string: string | null): string | null {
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
      CTSEnvironmentVariable.dataAlreadyLookedUp = true;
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

registerClass(CTSEnvironmentVariable);
