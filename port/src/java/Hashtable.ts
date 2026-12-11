/**
 * java.util.Hashtable with the JDK's bucket layout, so that elements() and keys() enumerate in exactly
 * the order the original did. The algorithm is the same in Java 6 and Java 8: initial capacity 11, load
 * factor 0.75, bucket index (hash & 0x7FFFFFFF) % capacity, a new entry goes to the head of its bucket,
 * growth to 2n+1 once count >= threshold (checked before adding), rehash walks the old buckets from the
 * last to the first, and the enumerator walks the buckets from the last to the first.
 *
 * Keys are strings (String.hashCode) or numbers standing for java.lang.Integer (hashCode = value), or
 * objects with a hashCode() and equals() of their own. Null keys and values throw NullPointerException.
 */
import { javaEquals, throwJava } from "./runtime.ts";

/** String.hashCode(): s[0]*31^(n-1) + ... + s[n-1] in 32-bit int arithmetic. */
export function stringHashCode(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  return h;
}

export function javaHashCode(k: unknown): number {
  if (typeof k === "string") return stringHashCode(k);
  if (typeof k === "number") {
    if (!Number.isInteger(k) || k < -2147483648 || k > 2147483647) throw new Error("Hashtable key is not an int: " + k);
    return k | 0;
  }
  if (k !== null && typeof k === "object" && typeof (k as { hashCode?: unknown }).hashCode === "function") {
    return (k as { hashCode(): number }).hashCode() | 0;
  }
  throw new Error("Hashtable key has no Java hashCode: " + String(k));
}

interface Entry<K, V> {
  hash: number;
  key: K;
  value: V;
  next: Entry<K, V> | null;
}

/** java.util.Enumeration */
export interface Enumeration<T> {
  hasMoreElements(): boolean;
  nextElement(): T;
}

export class JavaHashtable<K, V> {
  static readonly $javaName: string = "java.util.Hashtable";
  // The methods a replay call step may name (test/lib/call-replay.ts): a scenario reads XMLEntityManager's
  // entities with get.
  static readonly $jdkMethods: Readonly<Record<string, string>> = { "get(Ljava/lang/Object;)Ljava/lang/Object;": "get", "size()I": "size" };

  private table: (Entry<K, V> | null)[];
  private count = 0;
  private threshold: number;
  private readonly loadFactor: number;

  constructor(initialCapacity = 11, loadFactor = 0.75) {
    if (initialCapacity < 0) throwJava("IllegalArgumentException", "Illegal Capacity: " + initialCapacity);
    if (initialCapacity === 0) initialCapacity = 1;
    this.loadFactor = loadFactor;
    this.table = new Array<Entry<K, V> | null>(initialCapacity).fill(null);
    this.threshold = Math.floor(Math.min(initialCapacity * loadFactor, 2147483639 + 1));
  }

  private index(hash: number, length = this.table.length): number {
    return (hash & 0x7fffffff) % length;
  }

  private find(key: K): Entry<K, V> | null {
    if (key === null || key === undefined) throwJava("NullPointerException");
    const hash = javaHashCode(key);
    for (let e = this.table[this.index(hash)]; e !== null; e = e.next) {
      if (e.hash === hash && javaEquals(e.key, key)) return e;
    }
    return null;
  }

  private rehash(): void {
    const oldMap = this.table;
    const newCapacity = (oldMap.length << 1) + 1;
    const newMap = new Array<Entry<K, V> | null>(newCapacity).fill(null);
    this.threshold = Math.floor(Math.min(newCapacity * this.loadFactor, 2147483639 + 1));
    this.table = newMap;
    for (let i = oldMap.length; i-- > 0; ) {
      for (let old = oldMap[i]; old !== null; ) {
        const e = old;
        old = old.next;
        const index = this.index(e.hash, newCapacity);
        e.next = newMap[index];
        newMap[index] = e;
      }
    }
  }

  size(): number {
    return this.count;
  }

  isEmpty(): boolean {
    return this.count === 0;
  }

  get(key: K): V | null {
    const e = this.find(key);
    return e === null ? null : e.value;
  }

  containsKey(key: K): boolean {
    return this.find(key) !== null;
  }

  /** Returns the previous value, or null. */
  put(key: K, value: V): V | null {
    if (value === null || value === undefined) throwJava("NullPointerException");
    const existing = this.find(key);
    if (existing !== null) {
      const old = existing.value;
      existing.value = value;
      return old;
    }
    const hash = javaHashCode(key);
    if (this.count >= this.threshold) this.rehash();
    const index = this.index(hash);
    this.table[index] = { hash, key, value, next: this.table[index] };
    this.count++;
    return null;
  }

  remove(key: K): V | null {
    if (key === null || key === undefined) throwJava("NullPointerException");
    const hash = javaHashCode(key);
    const index = this.index(hash);
    for (let e = this.table[index], prev: Entry<K, V> | null = null; e !== null; prev = e, e = e.next) {
      if (e.hash === hash && javaEquals(e.key, key)) {
        if (prev !== null) prev.next = e.next;
        else this.table[index] = e.next;
        this.count--;
        return e.value;
      }
    }
    return null;
  }

  clear(): void {
    this.table.fill(null);
    this.count = 0;
  }

  private enumerate<T>(pick: (e: Entry<K, V>) => T): Enumeration<T> {
    const table = this.table;
    let index = table.length;
    let entry: Entry<K, V> | null = null;
    return {
      hasMoreElements(): boolean {
        while (entry === null && index > 0) entry = table[--index];
        return entry !== null;
      },
      nextElement(): T {
        while (entry === null && index > 0) entry = table[--index];
        if (entry === null) throwJava("NoSuchElementException", "Hashtable Enumerator");
        const e = entry;
        entry = e.next;
        return pick(e);
      },
    };
  }

  elements(): Enumeration<V> {
    return this.enumerate((e) => e.value);
  }

  keys(): Enumeration<K> {
    return this.enumerate((e) => e.key);
  }
}
