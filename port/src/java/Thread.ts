/**
 * java.lang.Class.forName and Class.newInstance, and java.lang.Thread / ThreadGroup, as the Joda and Xerces
 * slices reach them.
 *
 * - Xerces's DTDDVFactory.getInstance(String) runs Class.forName(name).newInstance() on the one name the
 *   original ever passes, the constant org.apache.xerces.impl.dv.dtd.DTDDVFactoryImpl (its only caller is
 *   getInstance(), called by DTDConfiguration and NonValidatingConfiguration). forName finds a translated
 *   class by its Java name once its module is loaded (src/java/classes.ts), as a class path finds a class,
 *   and initializes it; newInstance calls its no-argument factory new$. A module that reaches
 *   getInstance() imports DTDDVFactoryImpl.ts, as the replay of xerces-dtd-dv does. Any other name, and a
 *   class without new$, is refused: Java would load a JDK class or throw a reflective exception the port
 *   does not model, and the original never gets there.
 *
 * Joda reaches these only on branches that cannot run in the original Test Suite (docs/design/joda-slice.md
 * section 15):
 *
 * - DateTimeZone.getDefaultProvider and getDefaultNameProvider call Class.forName(name).newInstance() only
 *   when the system property org.joda.time.DateTimeZone.Provider / .NameProvider is set. The Test Suite's
 *   applet tags pass no java_arguments (TestSuite/**\/*.htm), so neither is ever set.
 * - They, and ZoneInfoProvider.uncaughtException, hand an exception to the current thread's group
 *   (thread.getThreadGroup().uncaughtException(thread, ex), which prints its stack trace) only when a
 *   provider fails to load. The jar's zone data is carried whole, and every resource ZoneInfoProvider opens
 *   exists (test/tzdata.test.ts), so none fails.
 *
 * The types are those calls' shapes, so that a translation reads as the original; each entry point but the
 * translated-class lookup is refused, since reaching it means one of those facts no longer holds.
 *
 * Xerces's ObjectFactory and SecuritySupport (#128) reach two more: Class.forName for any name and
 * Thread.getContextClassLoader. Thread.currentThread now answers, so that getContextClassLoader can be asked;
 * getThreadGroup is the refusal it used to be.
 */
import { JavaClassLoader, javaClassByName, type JavaClassLoaderObject, type JavaClassObject } from "./ClassLoader.ts";

export type { JavaClassObject } from "./ClassLoader.ts";

export interface JavaThreadGroup {
  uncaughtException(thread: JavaThreadObject, e: unknown): void;
}

export interface JavaThreadObject {
  getThreadGroup(): JavaThreadGroup;
  getContextClassLoader(): JavaClassLoaderObject | null;
}

export const JavaClass = {
  /**
   * Class.forName(String): the class the name gives, initialized (src/java/ClassLoader.ts javaClassByName): a
   * translated class whose module is loaded, java.security.AccessController, or ClassNotFoundException for a
   * name nothing defines; any other name, and null, refused.
   */
  forName(name: string | null): JavaClassObject {
    if (name === null) throw new Error("Class.forName(null) is not supported by the port: only a translated class whose module is loaded is found");
    return javaClassByName(name, true);
  },
};

/**
 * The current thread's context class loader (#128): what the Java plug-in sets it to for an applet's threads,
 * the applet's class loader, which in the port is the application loader, JavaClassLoader.APP. A test may pin
 * another (a loader double, or null) or unpin it, so that a lookup the recording JVM answered with its own
 * loader is refused rather than answered with the plug-in's (test/lib/call-replay.ts).
 */
let contextClassLoader: JavaClassLoaderObject | null | undefined = JavaClassLoader.APP;

/** Pins the context class loader every thread reports (undefined: unpinned, so asking for it is refused). */
export function setContextClassLoader(loader: JavaClassLoaderObject | null | undefined): void {
  contextClassLoader = loader;
}

/** The port's one thread object: Thread.currentThread() for whichever task is running. */
const CURRENT: JavaThreadObject = {
  /** Thread.getThreadGroup(): refused (header: only a provider that fails to load reaches it). */
  getThreadGroup(): never {
    throw new Error("Thread.getThreadGroup is not supported by the port: only a provider that fails to load reaches it");
  },
  /** Thread.getContextClassLoader(): the pinned loader (above). */
  getContextClassLoader(): JavaClassLoaderObject | null {
    if (contextClassLoader === undefined) throw new Error("Thread.getContextClassLoader is not supported by the port while the context loader is unpinned");
    return contextClassLoader;
  },
};

export const JavaThread = {
  /** Thread.currentThread(): the port's thread object (CURRENT). */
  currentThread(): JavaThreadObject {
    return CURRENT;
  },
};
