/**
 * java.util.Properties.load(InputStream) and the ResourceBundle lookups ADL makes over .properties files.
 *
 * load(InputStream) reads ISO-8859-1: one byte is one char (the carried files are bytes, decoded here as
 * latin1). Logical lines join physical lines ending in an odd number of backslashes (leading whitespace
 * of the continuation dropped). Lines whose first non-blank char is '#' or '!' are comments. The key ends
 * at the first unescaped '=', ':' or blank; blanks, then one '=' or ':', then blanks are skipped before
 * the value. Escapes: \t \n \r \f, \uXXXX (malformed -> IllegalArgumentException "Malformed \\uxxxx
 * encoding."), any other \c is c. A later duplicate key replaces the earlier value.
 */
import { registerClass } from "./classes.ts";
import { throwJava } from "./runtime.ts";
import { JavaHashtable } from "./Hashtable.ts";
import type { JavaFileReadStream } from "./io.ts";
import type { Enumeration } from "./Hashtable.ts";
import { JavaHashMap } from "./HashMap.ts";
import type { JavaLocale } from "./Locale.ts";

function isBlank(c: string): boolean {
  return c === " " || c === "\t" || c === "\f";
}

function unescape(s: string): string {
  let out = "";
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c !== "\\") {
      out += c;
      continue;
    }
    const d = s[++i];
    if (d === undefined) break; // a lone trailing backslash is dropped (it was a continuation at EOF)
    if (d === "u") {
      let v = 0;
      for (let k = 0; k < 4; k++) {
        const h = s[++i];
        const n = h === undefined ? -1 : parseInt(h, 16);
        if (Number.isNaN(n) || n < 0 || !/[0-9a-fA-F]/.test(h ?? "")) throwJava("IllegalArgumentException", "Malformed \\uxxxx encoding.");
        v = (v << 4) + n;
      }
      out += String.fromCharCode(v);
    } else if (d === "t") out += "\t";
    else if (d === "r") out += "\r";
    else if (d === "n") out += "\n";
    else if (d === "f") out += "\f";
    else out += d;
  }
  return out;
}

/** Logical lines of a properties text (comments and blank lines removed, continuations joined). */
function logicalLines(text: string): string[] {
  const physical = text.split(/\r\n|\r|\n/);
  const out: string[] = [];
  let i = 0;
  while (i < physical.length) {
    let line = physical[i++];
    let start = 0;
    while (start < line.length && isBlank(line[start])) start++;
    if (start === line.length) continue;
    if (line[start] === "#" || line[start] === "!") continue;
    line = line.slice(start);
    for (;;) {
      let slashes = 0;
      for (let k = line.length - 1; k >= 0 && line[k] === "\\"; k--) slashes++;
      if (slashes % 2 === 0 || i >= physical.length) {
        if (slashes % 2 === 1) line = line.slice(0, -1);
        break;
      }
      let next = physical[i++];
      let s = 0;
      while (s < next.length && isBlank(next[s])) s++;
      next = next.slice(s);
      line = line.slice(0, -1) + next;
    }
    out.push(line);
  }
  return out;
}

/** Properties.load over the text; entries keep first-insertion order (only lookups use them). */
export function parseProperties(text: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const line of logicalLines(text)) {
    let k = 0;
    let precedingBackslash = false;
    let hasSep = false;
    while (k < line.length) {
      const c = line[k];
      if ((c === "=" || c === ":") && !precedingBackslash) {
        hasSep = true;
        break;
      }
      if (isBlank(c) && !precedingBackslash) break;
      precedingBackslash = c === "\\" ? !precedingBackslash : false;
      k++;
    }
    let v = hasSep ? k + 1 : k;
    while (v < line.length) {
      const c = line[v];
      if (!isBlank(c)) {
        if (!hasSep && (c === "=" || c === ":")) hasSep = true;
        else break;
      }
      v++;
    }
    map.set(unescape(line.slice(0, k)), unescape(line.slice(v)));
  }
  return map;
}

/**
 * What Properties.load reads from a stream: bytes until a read gives 0 or less (Java's LineReader ends the
 * input at `inLimit <= 0`, not only at -1), one char per byte (ISO 8859-1).
 */
export function readPropertiesText(input: JavaFileReadStream): string {
  const buf = new Uint8Array(8192);
  let text = "";
  for (let n = input.read$B(buf); n > 0; n = input.read$B(buf)) for (let i = 0; i < n; i++) text += String.fromCharCode(buf[i]);
  return text;
}

/**
 * java.util.Properties, the part LogConfig uses: new Properties(), load(InputStream) and getProperty(String).
 * load reads the stream to its end, one byte per character (ISO 8859-1, \u escapes decoded by the parse),
 * and does not close it; a null stream is NullPointerException (Java's LineReader reads from it first).
 * getProperty(null) is NullPointerException (Hashtable.get); a key not loaded gives null (no defaults: the
 * no-argument constructor sets none). jdk-oracle case "logging" (op props) checks both.
 */
export class JavaProperties {
  static readonly $javaName: string = "java.util.Properties";
  private readonly map = new Map<string, string>();

  /** new Properties(). */
  static new$(): JavaProperties {
    return new JavaProperties();
  }

  /** load(InputStream). */
  load(input: JavaFileReadStream | null): void {
    if (input === null) throwJava("NullPointerException");
    for (const [k, v] of parseProperties(readPropertiesText(input))) this.map.set(k, v);
  }

  /** getProperty(String). */
  getProperty(key: string | null): string | null {
    if (key === null) throwJava("NullPointerException");
    return this.map.get(key) ?? null;
  }
}

/**
 * PropertyResourceBundle over carried text. As in the JDK (6 and 8): Properties.load puts each entry into
 * a Hashtable in file order, then `lookup = new HashMap(properties)` copies it in the Hashtable's
 * iteration order, and getKeys() walks lookup's key set. getString throws MissingResourceException.
 */
export class PropertyResourceBundle {
  /** Registered, so the call harness records a bundle a field holds by its class, as the oracle does. */
  static readonly $javaName: string = "java.util.PropertyResourceBundle";
  private readonly lookup: JavaHashMap<string, string>;
  private readonly baseName: string;
  constructor(baseName: string, text: string) {
    this.baseName = baseName;
    const properties = new JavaHashtable<string, string>();
    for (const [k, v] of parseProperties(text)) properties.put(k, v);
    const entries: [string, string][] = [];
    for (let e = properties.keys(); e.hasMoreElements(); ) {
      const k = e.nextElement();
      entries.push([k, properties.get(k)!]);
    }
    this.lookup = JavaHashMap.fromMap(entries);
  }
  getString(key: string | null): string {
    if (key === null) throwJava("NullPointerException");
    const v = this.lookup.get(key);
    if (v === null) {
      throwJava("MissingResourceException", "Can't find resource for bundle java.util.PropertyResourceBundle, key " + key);
    }
    return v;
  }
  /** ResourceBundle.getKeys(): the lookup HashMap's key order (no parent bundle). */
  getKeys(): Enumeration<string> {
    const keys = this.lookup.keys();
    let i = 0;
    return {
      hasMoreElements: () => i < keys.length,
      nextElement: () => {
        if (i >= keys.length) throwJava("NoSuchElementException");
        return keys[i++];
      },
    };
  }
  getBaseName(): string {
    return this.baseName;
  }
}

registerClass(PropertyResourceBundle);

const loaded = new Map<string, PropertyResourceBundle>();
let sources: Readonly<Record<string, string>> = {};

/** Forgets loaded bundles, as a fresh class loader would (the replay calls this between scenarios). */
export function resetBundleCache(): void {
  loaded.clear();
}

/** Supplies the .properties text of each bundle by base name (src/resources/bundles.ts does this). */
export function registerBundleSources(map: Readonly<Record<string, string>>): void {
  sources = { ...sources, ...map };
}

/**
 * ResourceBundle.getBundle(baseName) for the default locale. ADL ships only base bundles (no _en,
 * _en_US variants), so the lookup ends at the base bundle; a missing one throws as the JDK does.
 */
export function getBundle(baseName: string): PropertyResourceBundle {
  return baseBundle(baseName, "en_US");
}

/**
 * ResourceBundle.getBundle(baseName, locale). Java 8's getBundleImpl throws NullPointerException for a null
 * locale before it looks anything up. Otherwise the candidates are baseName_language_COUNTRY and
 * baseName_language for the locale, then for the default locale, then the base bundle; ADL ships base
 * bundles only (the ledger's resource units), so every lookup ends at the base bundle, the object
 * getBundle(baseName) gives. A missing base bundle names the requested locale in its message.
 */
export function getBundleForLocale(baseName: string, locale: JavaLocale | null): PropertyResourceBundle {
  if (locale === null) throwJava("NullPointerException");
  return baseBundle(baseName, locale.toString());
}

function baseBundle(baseName: string, localeName: string): PropertyResourceBundle {
  let b = loaded.get(baseName);
  if (b === undefined) {
    const text = sources[baseName];
    if (text === undefined) throwJava("MissingResourceException", "Can't find bundle for base name " + baseName + ", locale " + localeName);
    b = new PropertyResourceBundle(baseName, text);
    loaded.set(baseName, b);
  }
  return b;
}
