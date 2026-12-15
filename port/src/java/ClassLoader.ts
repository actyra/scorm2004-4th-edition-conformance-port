/**
 * java.lang.ClassLoader, as the Joda slice reaches it: ZoneInfoProvider opens its zone data with
 * getClass().getClassLoader().getResourceAsStream(path) (docs/design/joda-slice.md section 14).
 *
 * Every translated class was loaded, in the original, by the application class loader: joda-time-1.1.jar
 * and ADL's jars are on the Test Suite's class path, so getClassLoader() is never null for them. The port
 * has that one loader, JavaClassLoader.APP. Its getResourceAsStream finds the carried jar resources
 * (src/resources/index.ts) by their exact path in the jar, as a URLClassLoader finds a jar entry, and gives
 * null for any other path. That differs from the original only for a jar entry that is not carried; the
 * slice opens no such path (the zone data is carried whole; ledger/joda-slice.json "resources").
 *
 * Xerces's ObjectFactory (#128) also asks a loader for a class by name (loadClass), and asks a Class for its
 * loader (getClassLoader). A class object here (JavaClassObject) is what Class.forName and loadClass give: a
 * translated class, found by its Java name once its module is loaded (src/java/classes.ts), or the one JDK
 * class the slice looks up by name, java.security.AccessController (SecuritySupport's initializer tests that
 * it exists). A name is ClassNotFoundException only when the port can show that nothing defines it: its
 * first package segment is one that no class in the suite's jars and no package of Java 8's runtime begins
 * with (ABSENT below). Any other name is refused, since Java would find a class the port does not have.
 */
import { CARRIED } from "../resources/index.ts";
import { carriedBytes } from "../resources/carried.ts";
import { classForName, initClass, type TranslatedClass } from "./classes.ts";
import { JavaByteInputStream, type JavaInputStream } from "./io.ts";
import { throwJava } from "./runtime.ts";

/** java.lang.Class, as the port's class objects have it: newInstance, getClassLoader and isAssignableFrom. */
export interface JavaClassObject {
  newInstance(): unknown;
  getClassLoader(): JavaClassLoaderObject | null;
  /** Whether the class given is this class, extends it, or (this being an interface) implements it. */
  isAssignableFrom(cls: JavaClassObject): boolean;
}

/** java.lang.ClassLoader, the two methods ObjectFactory and SecuritySupport12 call on a loader they are given. */
export interface JavaClassLoaderObject {
  loadClass(name: string | null): JavaClassObject;
  getResourceAsStream(name: string): JavaInputStream | null;
}

export class JavaClassLoader implements JavaClassLoaderObject {
  /** The application class loader: the one that loaded every translated class. */
  static readonly APP: JavaClassLoader = new JavaClassLoader();

  private constructor() {}

  /** A stream over the carried resource at this path in the jar, or null when none is carried. */
  getResourceAsStream(name: string): JavaByteInputStream | null {
    const r = CARRIED.get(name);
    return r === undefined ? null : new JavaByteInputStream(carriedBytes(r));
  }

  /**
   * loadClass(String): the class with this name (javaClassByName), not initialized, as loadClass leaves it; a
   * null name is refused (Java's parent delegation would reach the bootstrap loader's native lookup).
   */
  loadClass(name: string | null): JavaClassObject {
    if (name === null) throw new Error("ClassLoader.loadClass(null) is not supported by the port");
    return javaClassByName(name, false);
  }

  /**
   * Refused: the original prints the loader's class name and identity hash (sun.misc.Launcher$AppClassLoader@...),
   * which the port has no counterpart for. The slice prints it only in ZoneInfoProvider's message for a
   * missing resource, which the carried zone data never takes (every id ZoneInfoMap names has its file).
   */
  toString(): never {
    throw new Error("ClassLoader.toString is not supported by the port");
  }
}

/**
 * Class.getResourceAsStream(name) on the translated class with this binary name. Class.resolveName makes the
 * name absolute: a name starting with "/" loses it; any other is put after the class's package as a path
 * (a nested class's package is its outer class's, the part of the binary name before the last "."). Then the
 * class's loader, the application class loader, looks it up. LMSInfo$PrivilegedReadFile opens
 * "LMSTestCases.obj" this way.
 */
export function javaClassGetResourceAsStream(javaName: string, name: string): JavaByteInputStream | null {
  const path = name.startsWith("/") ? name.substring(1) : javaName.substring(0, javaName.lastIndexOf(".") + 1).replace(/\./g, "/") + name;
  return JavaClassLoader.APP.getResourceAsStream(path);
}

/** getClass().getClassLoader() of a translated object: the application class loader. */
export function javaGetClassLoader(_o: object): JavaClassLoader {
  return JavaClassLoader.APP;
}

/**
 * The first package segments some class begins with, in the suite's jars (javax, net, netscape and org, with
 * three classes in the default package: JDOMAbout and its two nested classes) or in Java 8's runtime and its
 * extensions (com, java, javafx, javax, jdk, netscape, oracle, org, sun). A name with a "." whose first segment
 * is none of these names no class either could define.
 */
const DEFINED_ROOTS: ReadonlySet<string> = new Set(["com", "java", "javafx", "javax", "jdk", "net", "netscape", "oracle", "org", "sun"]);

/** Whether no class the original could reach has this name (the header): ClassNotFoundException. */
function absent(name: string): boolean {
  const dot = name.indexOf(".");
  return dot > 0 && !DEFINED_ROOTS.has(name.substring(0, dot));
}

/** The class object of java.security.AccessController: a JDK class, so the bootstrap loader's (null). */
const ACCESS_CONTROLLER: JavaClassObject = {
  newInstance(): never {
    throw new Error("Class.newInstance on java.security.AccessController is not supported by the port");
  },
  getClassLoader(): null {
    return null;
  },
  isAssignableFrom(): never {
    throw new Error("Class.isAssignableFrom on java.security.AccessController is not supported by the port");
  },
};

const classObjects = new WeakMap<TranslatedClass, JavaClassObject>();
/** The translated class of a class object made below. */
const translatedOf = new WeakMap<JavaClassObject, TranslatedClass>();

/** Whether the class object is of a translated class for which the test holds, or one of its superclasses has it. */
function someSuperclass(cls: JavaClassObject, is: (c: TranslatedClass) => boolean): boolean {
  for (let c = translatedOf.get(cls) as unknown; typeof c === "function"; c = Object.getPrototypeOf(c) as unknown) {
    if (is(c as unknown as TranslatedClass)) return true;
  }
  return false;
}

/**
 * The class object of org.w3c.dom.Document, an interface, which AbstractDOMParser asks whether the document class it
 * is given implements it. A translated class says so by its own static $interfaces (CoreDocumentImpl).
 */
const W3C_DOCUMENT: JavaClassObject = {
  newInstance(): never {
    throw new Error("Class.newInstance on org.w3c.dom.Document is not supported by the port");
  },
  getClassLoader(): JavaClassLoader {
    return JavaClassLoader.APP;
  },
  isAssignableFrom(cls: JavaClassObject): boolean {
    return cls === W3C_DOCUMENT || someSuperclass(cls, (c) => Object.prototype.hasOwnProperty.call(c, "$interfaces") && c.$interfaces!.includes("org.w3c.dom.Document"));
  },
};

/** The class object of a translated class, one per class (Java's Class is unique per loader and name). */
export function javaClassObjectOf(c: TranslatedClass): JavaClassObject {
  let o = classObjects.get(c);
  if (o === undefined) {
    const made: JavaClassObject = {
      newInstance(): unknown {
        // Class.newInstance initializes the class before it constructs.
        initClass(c);
        // The class's own factory: a JavaScript class inherits its parent's statics, and Java's constructors are not
        // inherited.
        const make = Object.prototype.hasOwnProperty.call(c, "new$") ? (c as unknown as { new$?: () => unknown }).new$ : undefined;
        if (typeof make !== "function") {
          throw new Error(`Class.newInstance on ${c.$javaName} is not supported by the port: the class has no no-argument factory`);
        }
        return make.call(c);
      },
      getClassLoader(): JavaClassLoader {
        return JavaClassLoader.APP;
      },
      isAssignableFrom(cls: JavaClassObject): boolean {
        return someSuperclass(cls, (s) => s === c);
      },
    };
    classObjects.set(c, made);
    translatedOf.set(made, c);
    o = made;
  }
  return o;
}

/**
 * The class a name gives (header): a translated class whose module is loaded, initialized when init is set
 * (Class.forName(String)) and not otherwise (ClassLoader.loadClass); java.security.AccessController; org.w3c.dom.Document; or
 * ClassNotFoundException with the name as its message, for a name nothing defines. Anything else is refused.
 */
export function javaClassByName(name: string, init: boolean): JavaClassObject {
  const c = classForName(name);
  if (c !== undefined) {
    if (init) initClass(c);
    return javaClassObjectOf(c);
  }
  if (name === "java.security.AccessController") return ACCESS_CONTROLLER;
  if (name === "org.w3c.dom.Document") return W3C_DOCUMENT;
  if (absent(name)) throwJava("ClassNotFoundException", name);
  throw new Error(`Class lookup of ${name} is not supported by the port: only a translated class whose module is loaded is found`);
}

/**
 * ClassLoader.getSystemResourceAsStream(String): refused. Xerces's SecuritySupport asks the system loader only
 * for a null loader, which its one caller never passes (#128); the system loader's resources are the JVM's and
 * its class path's, which the port does not carry.
 */
export function javaSystemResourceAsStream(_name: string): never {
  throw new Error("ClassLoader.getSystemResourceAsStream is not supported by the port");
}
