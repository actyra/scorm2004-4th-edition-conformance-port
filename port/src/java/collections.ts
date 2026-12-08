/**
 * java.util.LinkedList and java.util.HashSet, as far as ADL's translated classes use them, and
 * java.util.HashMap, as far as Joda-Time's do (ledger/jdk-shims.json lists the members). All three are
 * checked against the JVM by the jdk oracle ("linkedList", "hashSet" and "hashMap" cases). TreeMap,
 * WeakHashMap and WeakReference, as far as Joda-Time's GJLocaleSymbols uses them, are checked by its replay.
 */
import { javaEquals, throwJava } from "./runtime.ts";
import { registerClass } from "./classes.ts";

/** java.util.LinkedList: add, removeFirst, size. */
export class JavaLinkedList<T> {
  static readonly $javaName: string = "java.util.LinkedList";
  static new$(): JavaLinkedList<unknown> {
    return new JavaLinkedList<unknown>();
  }

  private items: T[] = [];

  /** add(E): appends; always true. */
  add(v: T): boolean {
    this.items.push(v);
    return true;
  }
  /** removeFirst(): NoSuchElementException (no message) when empty. */
  removeFirst(): T {
    if (this.items.length === 0) throwJava("NoSuchElementException");
    return this.items.shift() as T;
  }
  size(): number {
    return this.items.length;
  }
}

/**
 * java.util.HashSet of Strings (the only element type ADL puts in one): add and AbstractSet.equals.
 * Strings are compared by content, as String.equals / hashCode do; iteration order is never observed by
 * ADL, so it is not modelled.
 */
export class JavaHashSet {
  static readonly $javaName: string = "java.util.HashSet";
  static new$(): JavaHashSet {
    return new JavaHashSet();
  }

  private items = new Set<string | null>();

  /** add(E): true when the set did not already hold an equal element. */
  add(v: string | null): boolean {
    if (this.items.has(v)) return false;
    this.items.add(v);
    return true;
  }
  size(): number {
    return this.items.size;
  }
  /** AbstractSet.equals: the same object, or another Set of the same size containing all of this one's elements. */
  equals(o: unknown): boolean {
    if (o === this) return true;
    if (!(o instanceof JavaHashSet)) return false;
    if (o.size() !== this.size()) return false;
    for (const x of o.items) if (!this.items.has(x)) return false;
    return true;
  }
}

/**
 * java.util.HashMap, as far as the translated Joda-Time classes use it: the (int) constructor, get and put.
 * Keys are strings (compared by content, as String.equals does), null, or translated objects whose class
 * does not override equals (compared by identity, as Object.equals does): Joda's caches are keyed by
 * DurationFieldType and DateTimeFieldType, which do not. A key with an equals method of its own is refused,
 * since its hashCode/equals contract is not modeled. Iteration order is never observed, so it is not
 * modeled; toString() is Java's only for an empty map and refused otherwise. Evidence: jdk-oracle case
 * "hashMap".
 */
export class JavaHashMap<K, V> {
  static readonly $javaName: string = "java.util.HashMap";
  /** HashMap(int initialCapacity): IllegalArgumentException("Illegal initial capacity: n") when negative. */
  static new$I(initialCapacity: number): JavaHashMap<unknown, unknown> {
    if (initialCapacity < 0) throwJava("IllegalArgumentException", "Illegal initial capacity: " + initialCapacity);
    return new JavaHashMap<unknown, unknown>();
  }

  private items = new Map<K, V>();

  private static checkKey(k: unknown): void {
    if (k !== null && typeof k === "object" && typeof (k as { equals?: unknown }).equals === "function") {
      throw new Error("JavaHashMap: a key whose class overrides equals is not modeled");
    }
  }
  /** get(Object): the value, or null when the key is absent. */
  get(k: K): V | null {
    JavaHashMap.checkKey(k);
    return this.items.has(k) ? (this.items.get(k) as V) : null;
  }
  /** put(K, V): the previous value, or null when the key was absent. */
  put(k: K, v: V): V | null {
    JavaHashMap.checkKey(k);
    const prev = this.items.has(k) ? (this.items.get(k) as V) : null;
    this.items.set(k, v);
    return prev;
  }
  size(): number {
    return this.items.size;
  }
  /** AbstractMap.toString() of an empty map, "{}"; a non-empty map is refused (its order is the hash order). */
  toString(): string {
    if (this.items.size > 0) throw new Error("JavaHashMap.toString of a non-empty map is not modeled");
    return "{}";
  }
}

/** java.util.Comparator, as far as the translated classes pass one: compare. */
export interface JavaComparator<T> {
  compare(a: T, b: T): number;
}

/**
 * java.util.TreeMap made with a Comparator (TreeMap(Comparator)), as far as Joda-Time's GJLocaleSymbols
 * uses it: get and put. The entries are kept sorted by the comparator and found by binary search, which
 * finds the entry a red-black tree finds for any comparator that is a total order (String.CASE_INSENSITIVE_ORDER,
 * the only one passed, is one). Calls to the comparator follow Java 8's TreeMap where they are observable:
 * get on an empty map compares nothing (a null key gives null), get on a non-empty map compares the key
 * (a null key reaches the comparator, which throws), and put into an empty map compares the key with itself
 * first (TreeMap's type and null check). put on an equal key replaces the value and keeps the first key.
 * Evidence: replay joda-locale (oracle/golden/joda-locale.json), whose lookups go through these maps.
 */
export class JavaTreeMap<K, V> {
  static readonly $javaName: string = "java.util.TreeMap";
  private readonly keys: K[] = [];
  private readonly values: V[] = [];
  private readonly comparator: JavaComparator<K>;
  constructor(comparator: JavaComparator<K>) {
    this.comparator = comparator;
  }

  /** The index of the entry whose key compares equal to k, or -(insertion point) - 1. */
  private find(k: K): number {
    let lo = 0;
    let hi = this.keys.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >>> 1;
      const cmp = this.comparator.compare(k, this.keys[mid]);
      if (cmp < 0) hi = mid - 1;
      else if (cmp > 0) lo = mid + 1;
      else return mid;
    }
    return -(lo + 1);
  }
  /** get(Object): the value of the key that compares equal, or null. */
  get(k: K): V | null {
    if (this.keys.length === 0) return null;
    const i = this.find(k);
    return i >= 0 ? this.values[i] : null;
  }
  /** put(K, V): the previous value of an equal key (whose key is kept), or null after inserting. */
  put(k: K, v: V): V | null {
    if (this.keys.length === 0) this.comparator.compare(k, k);
    const i = this.find(k);
    if (i >= 0) {
      const prev = this.values[i];
      this.values[i] = v;
      return prev;
    }
    const at = -i - 1;
    this.keys.splice(at, 0, k);
    this.values.splice(at, 0, v);
    return null;
  }
}

/**
 * java.util.WeakHashMap, as far as Joda-Time's GJLocaleSymbols uses it: the no-argument constructor, get
 * and put, with Locale keys and a null key. A key is found as WeakHashMap finds it: null matches only null,
 * otherwise the same object or one the given key's equals accepts (equal Locales have equal hash codes, so
 * the hash test WeakHashMap makes first decides nothing more). Keys are held strongly: an entry vanishes in
 * Java only once nothing else refers to its key, and a key the replay can pass again is held by the replay.
 * Evidence: replay joda-locale.
 */
export class JavaWeakHashMap<K, V> {
  static readonly $javaName: string = "java.util.WeakHashMap";
  static new$(): JavaWeakHashMap<unknown, unknown> {
    return new JavaWeakHashMap<unknown, unknown>();
  }
  private readonly entries: [K, V][] = [];

  private find(k: K): number {
    return this.entries.findIndex(([ek]) => (k === null ? ek === null : k === ek || javaEquals(k, ek)));
  }
  /** get(Object): the value, or null when the key is absent. */
  get(k: K): V | null {
    const i = this.find(k);
    return i >= 0 ? this.entries[i][1] : null;
  }
  /** put(K, V): the previous value, or null when the key was absent. */
  put(k: K, v: V): V | null {
    const i = this.find(k);
    if (i >= 0) {
      const prev = this.entries[i][1];
      this.entries[i][1] = v;
      return prev;
    }
    this.entries.push([k, v]);
    return null;
  }
}

/**
 * java.lang.ref.WeakReference: get returns the referent. It is held strongly, for the reason
 * JavaWeakHashMap gives: the referent of the one use (GJLocaleSymbols.iLocale) is a Locale the caller holds
 * or the default Locale, which is never collected. Evidence: replay joda-locale.
 */
export class JavaWeakReference<T> {
  static readonly $javaName: string = "java.lang.ref.WeakReference";
  private readonly referent: T;
  constructor(referent: T) {
    this.referent = referent;
  }
  get(): T {
    return this.referent;
  }
}

registerClass(JavaLinkedList);
registerClass(JavaHashSet);
registerClass(JavaHashMap);
registerClass(JavaTreeMap);
registerClass(JavaWeakHashMap);
registerClass(JavaWeakReference);
