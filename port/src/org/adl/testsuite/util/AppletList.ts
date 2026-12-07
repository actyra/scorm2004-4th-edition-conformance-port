// @port java:org.adl.testsuite.util.AppletList
// Translated from port/decompiled/cfr/testsuiteutil/org/adl/testsuite/util/AppletList.java (Vineflower
// agrees), read beside javap -c -p of the class in testsuiteutil.jar on 2026-12-07.
//
// The registry of the page's applets by name, shared by the whole JVM (static): SCORTETester looks up
// "APIImplementation", SummaryLogWriter "logInterface", LMSTestManager and LmsLogger "LMSTestApplet". The
// applets are src/java/applet.ts's modeled java.applet.Applet.
//
// Kept as the original has them (a java.util.Hashtable underneath):
// - A null name is a NullPointerException in every method that takes one, after register and remove have
//   logged it ("registering Applet null"); registering a null applet is a NullPointerException too, after
//   the log line.
// - Registering a name again replaces the applet; removing a name never registered does nothing.
// - getApplets enumerates in the Hashtable's bucket order, not registration order.
import { registerClass } from "../../../../java/classes.ts";
import { JavaHashtable } from "../../../../java/Hashtable.ts";
import type { Enumeration } from "../../../../java/Hashtable.ts";
import { Logger, sourceOf } from "../../../../java/logging.ts";
import { deref, javaCheckCast, javaValueOf } from "../../../../java/runtime.ts";
import { JavaApplet } from "../../../../java/applet.ts";

const isApplet = (v: unknown): v is JavaApplet => v instanceof JavaApplet;
const at = sourceOf("org.adl.testsuite.util.AppletList");

export class AppletList {
  static readonly $javaName: string = "org.adl.testsuite.util.AppletList";

  // @port java:org.adl.testsuite.util.AppletList#mLogger:Ljava/util/logging/Logger;
  private static mLogger: Logger | null = null;
  // @port java:org.adl.testsuite.util.AppletList#mApplets:Ljava/util/Hashtable;
  private static mApplets: JavaHashtable<string | null, JavaApplet | null> | null = null;

  // @port java:org.adl.testsuite.util.AppletList#<clinit>()V
  static $clinit(): void {
    AppletList.mLogger = Logger.getLogger("org.adl.util.debug.testsuite");
    AppletList.mApplets = new JavaHashtable<string | null, JavaApplet | null>();
  }

  // @port java:org.adl.testsuite.util.AppletList#<init>()V
  private init$(): void {
    // super(): java.lang.Object
  }
  static new$(): AppletList {
    const o = new AppletList();
    o.init$();
    return o;
  }

  // @port java:org.adl.testsuite.util.AppletList#register(Ljava/lang/String;Ljava/applet/Applet;)V
  static register(string: string | null, applet: JavaApplet | null): void {
    deref(AppletList.mLogger).finest("registering Applet " + javaValueOf(string), at("register"));
    deref(AppletList.mApplets).put(string, applet);
  }

  // @port java:org.adl.testsuite.util.AppletList#remove(Ljava/lang/String;)V
  static remove(string: string | null): void {
    deref(AppletList.mLogger).finest("removing Applet " + javaValueOf(string), at("remove"));
    deref(AppletList.mApplets).remove(string);
  }

  // @port java:org.adl.testsuite.util.AppletList#getApplet(Ljava/lang/String;)Ljava/applet/Applet;
  static getApplet(string: string | null): JavaApplet | null {
    const applet = javaCheckCast(deref(AppletList.mApplets).get(string), isApplet, "java.applet.Applet");
    return applet;
  }

  // @port java:org.adl.testsuite.util.AppletList#hasApplet(Ljava/lang/String;)Z
  static hasApplet(string: string | null): boolean {
    return deref(AppletList.mApplets).containsKey(string);
  }

  // @port java:org.adl.testsuite.util.AppletList#getApplets()Ljava/util/Enumeration;
  static getApplets(): Enumeration<JavaApplet | null> {
    return deref(AppletList.mApplets).elements();
  }

  // @port java:org.adl.testsuite.util.AppletList#size()I
  static size(): number {
    return deref(AppletList.mApplets).size();
  }
}

registerClass(AppletList);
