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
 */
import { CARRIED } from "../resources/index.ts";
import { carriedBytes } from "../resources/carried.ts";
import { JavaByteInputStream } from "./io.ts";

export class JavaClassLoader {
  /** The application class loader: the one that loaded every translated class. */
  static readonly APP: JavaClassLoader = new JavaClassLoader();

  private constructor() {}

  /** A stream over the carried resource at this path in the jar, or null when none is carried. */
  getResourceAsStream(name: string): JavaByteInputStream | null {
    const r = CARRIED.get(name);
    return r === undefined ? null : new JavaByteInputStream(carriedBytes(r));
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
