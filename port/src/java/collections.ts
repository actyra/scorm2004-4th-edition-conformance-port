/**
 * java.util.LinkedList and java.util.HashSet, as far as ADL's translated classes use them, and
 * java.util.HashMap, as far as Joda-Time's do (ledger/jdk-shims.json lists the members). All three are
 * checked against the JVM by the jdk oracle ("linkedList", "hashSet" and "hashMap" cases).
 */
import { throwJava } from "./runtime.ts";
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

registerClass(JavaLinkedList);
registerClass(JavaHashSet);
registerClass(JavaHashMap);
