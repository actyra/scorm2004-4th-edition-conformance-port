/**
 * java.lang.Class.forName and java.lang.Thread / ThreadGroup, as the Joda slice reaches them: only on
 * branches that cannot run in the original Test Suite (docs/design/joda-slice.md section 15).
 *
 * - DateTimeZone.getDefaultProvider and getDefaultNameProvider call Class.forName(name).newInstance() only
 *   when the system property org.joda.time.DateTimeZone.Provider / .NameProvider is set. The Test Suite's
 *   applet tags pass no java_arguments (TestSuite/**\/*.htm), so neither is ever set.
 * - They, and ZoneInfoProvider.uncaughtException, hand an exception to the current thread's group
 *   (thread.getThreadGroup().uncaughtException(thread, ex), which prints its stack trace) only when a
 *   provider fails to load. The jar's zone data is carried whole, and every resource ZoneInfoProvider opens
 *   exists (test/tzdata.test.ts), so none fails.
 *
 * The types are those calls' shapes, so that a translation reads as the original; each entry point is
 * refused, since reaching it means one of those facts no longer holds.
 */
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
  /** Class.forName(String): refused. */
  forName(name: string): JavaClassObject {
    throw new Error(`Class.forName(${name}) is not supported by the port: no provider property is set in the original`);
  },
};

export const JavaThread = {
  /** Thread.currentThread(): refused. */
  currentThread(): JavaThreadObject {
    throw new Error("Thread.currentThread is not supported by the port: only a provider that fails to load reaches it");
  },
};
