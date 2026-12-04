/**
 * Class registry: what a JVM's class loader provides that ES modules do not.
 *
 * Every translated class registers itself at the bottom of its module with `registerClass(C)`. That runs
 * its static initializer ($clinit) once, as loading the module is this port's "class initialization",
 * and records the class under its Java binary name ($javaName). `reinitializeClasses()` runs every
 * $clinit again in registration order (dependencies register before dependents, because a module's
 * imports are evaluated first), which gives a test the fresh statics a new class loader gives the oracle.
 */
export interface TranslatedClass {
  readonly $javaName: string;
  $clinit?: () => void;
}

const registry = new Map<string, TranslatedClass>();

export function registerClass(c: TranslatedClass): void {
  if (registry.has(c.$javaName)) throw new Error(`class ${c.$javaName} registered twice`);
  registry.set(c.$javaName, c);
  c.$clinit?.();
}

/** Re-runs every registered static initializer, in registration order. */
export function reinitializeClasses(): void {
  for (const c of registry.values()) c.$clinit?.();
}

/** The translated class for a Java binary name, or undefined. */
export function classForName(javaName: string): TranslatedClass | undefined {
  return registry.get(javaName);
}

/** The Java binary name of a translated object's class (its constructor's $javaName). */
export function javaClassOf(o: object): string | undefined {
  return (o.constructor as Partial<TranslatedClass> | undefined)?.$javaName;
}
