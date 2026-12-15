/**
 * Class registry: what a JVM's class loader provides that ES modules do not.
 *
 * Every translated class registers itself at the bottom of its module with `registerClass(C)` and is
 * recorded under its Java binary name ($javaName). Most classes are initialized right there: registerClass
 * runs the static initializer ($clinit) once, as loading the module is this port's "class initialization".
 * That is the same as Java's first-use initialization whenever $clinit reads nothing another class can
 * change in between.
 *
 * A class whose $clinit reads a static another class or an embedder can assign (VersionHandler reads
 * AuditorIndicator.ON, ADLTOC reads DebugIndicator.ON) declares `static readonly $lazyInit = true` and is
 * initialized the way the JVM does it: by `initClass(C)` at its first use, which the class calls at the top
 * of each static method and of each `new$` factory (the uses that trigger initialization, JLS 12.4.1, that
 * code outside the class can make). As the JVM does for the initializing thread, the class is marked
 * initialized before $clinit runs, so a use from inside its own $clinit does not start it again.
 *
 * `reinitializeClasses()` gives a test the fresh statics a new class loader gives the oracle: it runs every
 * eager $clinit again in registration order (dependencies register before dependents, because a module's
 * imports are evaluated first) and returns every lazy class to "not yet initialized".
 */
export interface TranslatedClass {
  readonly $javaName: string;
  $clinit?: () => void;
  readonly $lazyInit?: boolean;
  /** The interfaces this class itself implements that Class.isAssignableFrom is asked about (src/java/ClassLoader.ts). */
  readonly $interfaces?: readonly string[];
}

const registry = new Map<string, TranslatedClass>();
const initialized = new Set<TranslatedClass>();

/** The class's own static initializer. A JavaScript class inherits its parent's statics; Java's does not. */
function ownClinit(c: TranslatedClass): (() => void) | undefined {
  return Object.prototype.hasOwnProperty.call(c, "$clinit") ? c.$clinit : undefined;
}

/** The translated superclass of a translated class, if it has one (its prototype, when registered). */
function superclassOf(c: TranslatedClass): TranslatedClass | undefined {
  const p = Object.getPrototypeOf(c) as Partial<TranslatedClass> | null;
  return p !== null && typeof p.$javaName === "string" && registry.get(p.$javaName) === p ? (p as TranslatedClass) : undefined;
}

/**
 * Records a class and, unless it is lazy, initializes it. $lazyInit is a static, so a subclass of a lazy
 * class inherits it and is lazy too, as it must be: initializing a class initializes its superclass first
 * (JLS 12.4.2), so an eager subclass would initialize its lazy parent when its module loads.
 */
export function registerClass(c: TranslatedClass): void {
  if (registry.has(c.$javaName)) throw new Error(`class ${c.$javaName} registered twice`);
  registry.set(c.$javaName, c);
  if (c.$lazyInit !== true) initClass(c);
}

/**
 * Initializes a class if it has not been yet (the JVM's first-use step); a no-op afterwards. As the JVM
 * does (JLS 12.4.2), the class is marked first, then its superclass is initialized, then its own static
 * initializer runs.
 */
export function initClass(c: TranslatedClass): void {
  if (initialized.has(c)) return;
  initialized.add(c);
  const parent = superclassOf(c);
  if (parent !== undefined) initClass(parent);
  ownClinit(c)?.();
}

/** Re-runs every eager static initializer, in registration order, and resets every lazy class. */
export function reinitializeClasses(): void {
  for (const c of registry.values()) {
    if (c.$lazyInit === true) {
      initialized.delete(c);
    } else {
      ownClinit(c)?.();
    }
  }
}

/**
 * The test a cast to, or an instanceof of, a translated class makes, by the class's Java name: the object's class or
 * one of its superclasses has it. For a module that must not import the class it names: Xerces's NodeImpl casts to
 * ElementImpl, which extends it, and an import would let ElementImpl's module run before its superclass's.
 */
export function instanceTest<T>(javaName: string): (o: unknown) => o is T {
  return (o: unknown): o is T => {
    if (typeof o !== "object" || o === null) return false;
    for (let c = o.constructor as unknown; typeof c === "function"; c = Object.getPrototypeOf(c) as unknown) {
      if (Object.prototype.hasOwnProperty.call(c, "$javaName") && (c as unknown as TranslatedClass).$javaName === javaName) return true;
    }
    return false;
  };
}

/** The translated class for a Java binary name, or undefined. */
export function classForName(javaName: string): TranslatedClass | undefined {
  return registry.get(javaName);
}

/** The Java binary name of a translated object's class (its constructor's $javaName). */
export function javaClassOf(o: object): string | undefined {
  return (o.constructor as Partial<TranslatedClass> | undefined)?.$javaName;
}
