/**
 * java.security, as LMSInfo reaches it: AccessController.doPrivileged(PrivilegedAction).
 *
 * doPrivileged runs the action and returns what its run() returns, marking the caller's frame privileged
 * for permission checks made inside it. The port makes no permission checks (there is no SecurityManager:
 * the oracle's JVM has none, and the applet's checks would only refuse what the port does not do), so the
 * marking has no effect and the call is the action's run(). A null action is a NullPointerException, as it
 * is in the JDK (doPrivileged is native and dereferences it).
 */
import { deref } from "./runtime.ts";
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
