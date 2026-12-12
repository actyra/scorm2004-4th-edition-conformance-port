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
 */
import { classForName, initClass } from "./classes.ts";

export interface JavaClassObject {
  newInstance(): unknown;
}

export interface JavaThreadGroup {
  uncaughtException(thread: JavaThreadObject, e: unknown): void;
}

export interface JavaThreadObject {
  getThreadGroup(): JavaThreadGroup;
}

export const JavaClass = {
  /** Class.forName(String): a translated class whose module is loaded, initialized; any other name refused. */
  forName(name: string | null): JavaClassObject {
    const c = name === null ? undefined : classForName(name);
    if (c === undefined) {
      throw new Error(`Class.forName(${name}) is not supported by the port: only a translated class whose module is loaded is found`);
    }
    initClass(c);
    return {
      newInstance(): unknown {
        const make = (c as unknown as { new$?: () => unknown }).new$;
        if (typeof make !== "function") {
          throw new Error(`Class.newInstance on ${name} is not supported by the port: the class has no no-argument factory`);
        }
        return make.call(c);
      },
    };
  },
};

export const JavaThread = {
  /** Thread.currentThread(): refused. */
  currentThread(): JavaThreadObject {
    throw new Error("Thread.currentThread is not supported by the port: only a provider that fails to load reaches it");
  },
};
