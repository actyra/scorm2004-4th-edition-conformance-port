/**
 * java.security, as LMSInfo reaches it: AccessController.doPrivileged(PrivilegedAction).
 *
 * doPrivileged runs the action and returns what its run() returns, marking the caller's frame privileged
 * for permission checks made inside it. The port makes no permission checks (there is no SecurityManager:
 * the oracle's JVM has none, and the applet's checks would only refuse what the port does not do), so the
 * marking has no effect and the call is the action's run(). A null action is a NullPointerException, as it
 * is in the JDK (doPrivileged is native and dereferences it).
 *
 * Xerces's SecuritySupport12 (#128) also runs a PrivilegedExceptionAction, whose checked exception comes back
 * wrapped in a PrivilegedActionException.
 */
import { asJava, deref, JavaException } from "./runtime.ts";
import { System } from "./system.ts";

/** java.security.PrivilegedAction: run(). */
export interface JavaPrivilegedAction<T> {
  run(): T;
}

/**
 * sun.security.action.GetPropertyAction(String): a PrivilegedAction whose run() is System.getProperty(name),
 * or the default value (none here, so null) when the property is unset. ADLSimpleFormatter reads
 * "line.separator" with it.
 */
export class JavaGetPropertyAction implements JavaPrivilegedAction<string | null> {
  static readonly $javaName: string = "sun.security.action.GetPropertyAction";
  private readonly theProp: string;
  private constructor(theProp: string) {
    this.theProp = theProp;
  }
  static new$S(theProp: string): JavaGetPropertyAction {
    return new JavaGetPropertyAction(theProp);
  }
  run(): string | null {
    return System.getProperty(this.theProp);
  }
}

/** AccessController.doPrivileged(PrivilegedAction): action.run(). */
export function javaDoPrivileged<T>(action: JavaPrivilegedAction<T> | null): T {
  return deref(action).run();
}

/** java.security.PrivilegedExceptionAction: run(), which may throw a checked exception. */
export interface JavaPrivilegedExceptionAction<T> {
  run(): T;
}

/**
 * java.security.PrivilegedActionException (#128): what doPrivileged(PrivilegedExceptionAction) throws for a
 * checked exception the action's run() throws, holding it. Java 8 makes it with super((Throwable) null), so
 * it has no message; getException() gives the exception it holds. SecuritySupport12.getFileInputStream casts
 * that back and throws it, so nothing reads the wrapper itself.
 */
export class JavaPrivilegedActionException extends JavaException {
  static readonly $javaName: string = "java.security.PrivilegedActionException";
  private readonly exception: JavaException;
  private constructor(exception: JavaException) {
    super("PrivilegedActionException", null);
    this.exception = exception;
  }
  /** @internal doPrivileged's wrap. */
  static wrap(exception: JavaException): JavaPrivilegedActionException {
    return new JavaPrivilegedActionException(exception);
  }
  getException(): JavaException {
    return this.exception;
  }
}

/**
 * AccessController.doPrivileged(PrivilegedExceptionAction): action.run(), and a checked exception it throws
 * (an Exception that is not a RuntimeException) wrapped in a PrivilegedActionException; an unchecked one, an
 * Error, or anything that is not a Java exception passes unchanged, as the JVM's native doPrivileged lets it.
 * A null action is a NullPointerException.
 */
export function javaDoPrivilegedException<T>(action: JavaPrivilegedExceptionAction<T> | null): T {
  const a = deref(action);
  try {
    return a.run();
  } catch (e) {
    const j = asJava(e);
    if (j !== null && j.isA("Exception") && !j.isA("RuntimeException")) throw JavaPrivilegedActionException.wrap(j);
    throw e;
  }
}
