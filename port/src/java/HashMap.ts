/**
 * java.util.HashMap's iteration order, for the places ADL lets it show (PropertyResourceBundle.getKeys,
 * which LoggingMessages.printKeys prints). The order is the table walked from index 0 up, each bucket's
 * chain in order. Java 6 and Java 8 differ in both halves:
 *
 *              hash spreading                                      new entry     resize
 *   Java 6     h ^= (h>>>20) ^ (h>>>12); h ^ (h>>>7) ^ (h>>>4)       chain head    chains re-linked head-first (reversed)
 *   Java 8     h ^ (h>>>16)                                        chain tail    chains split in order (lo / hi)
 *
 * Sources: JDK 6 java/util/HashMap.java (hash, addEntry, createEntry, transfer, HashMap(Map)) and JDK 8
 * java/util/HashMap.java (hash, putVal, resize, putMapEntries, tableSizeFor). The Java 8 behavior is
 * checked against the real JDK by the jdk oracle; Java 6 has no runtime here, so its rules are the ones
 * transcribed from the JDK 6 source above. Java 8 turns a bucket of 9+ entries into a tree, which can
 * reorder it; no ADL map gets there, so that case throws instead of guessing.
 */
import { getJavaProfile, javaEquals } from "./runtime.ts";
import { javaHashCode } from "./Hashtable.ts";

interface Node<K, V> {
  hash: number;
  key: K;
  value: V;
  next: Node<K, V> | null;
}

/** HashMap.tableSizeFor (Java 8): the smallest power of two >= cap. */
function tableSizeFor(cap: number): number {
  let n = 1;
  while (n < cap) n <<= 1;
  return n;
}

export class JavaHashMap<K, V> {
  private readonly java8: boolean;
  private table: (Node<K, V> | null)[] | null = null;
  private threshold: number;
  private readonly loadFactor: number;
  private count = 0;

  /** new HashMap() / new HashMap(initialCapacity[, loadFactor]) */
  constructor(initialCapacity: number | null = null, loadFactor = 0.75) {
    const profile = getJavaProfile();
    if (profile === "1.4") throw new Error("JavaHashMap: the 1.4 profile's HashMap is not reproduced");
    this.java8 = profile === "8";
    this.loadFactor = loadFactor;
    if (this.java8) {
      // Java 8 allocates lazily; threshold holds the initial capacity until then (0 means 16).
      this.threshold = initialCapacity === null ? 0 : tableSizeFor(initialCapacity);
    } else {
      let capacity = 1;
      const want = initialCapacity ?? 16;
      while (capacity < want) capacity <<= 1;
      this.table = new Array<Node<K, V> | null>(capacity).fill(null);
      this.threshold = Math.trunc(capacity * loadFactor);
    }
  }

  /** new HashMap(m): m's entries in m's own iteration order. */
  static fromMap<K, V>(entries: readonly (readonly [K, V])[]): JavaHashMap<K, V> {
    const s = entries.length;
    if (getJavaProfile() === "8") {
      const m = new JavaHashMap<K, V>();
      if (s > 0) {
        // putMapEntries: float arithmetic, as in the JDK.
        const ft = Math.fround(Math.fround(s / Math.fround(0.75)) + 1);
        const t = Math.trunc(ft);
        if (t > m.threshold) m.threshold = tableSizeFor(t);
      }
      for (const [k, v] of entries) m.put(k, v);
      return m;
    }
    // Java 6: this(max((int)(size / 0.75f) + 1, 16), 0.75f); putAllForCreate(m) -- head insertion, no resize.
    const m = new JavaHashMap<K, V>(Math.max(Math.trunc(Math.fround(s / Math.fround(0.75))) + 1, 16));
    for (const [k, v] of entries) m.putForCreate(k, v);
    return m;
  }

  /**
   * HashMap.readObject: the map a serialization stream's entries make, put in stream order. The stream's
   * loadFactor and threshold fields and its bucket count come in as written. Java 8 (JDK 8 HashMap.readObject)
   * ignores the bucket count and the threshold: the table is tableSizeFor((int)(mappings / lf + 1.0f)) (in
   * float, at least 16), and each entry goes through putVal, appended at its chain's tail; no resize follows,
   * since mappings < capacity * lf. Java 6 (JDK 6 HashMap.readObject) makes the table the stream's bucket
   * count, keeps the stream's threshold, and puts each entry at its chain's head (putForCreate). Only the
   * load factor 0.75 is modeled (the one the carried stream holds; resize8 assumes it), and a bucket count
   * that is not a power of two is refused (HashMap only ever writes one).
   */
  static fromStream<K, V>(loadFactor: number, threshold: number, buckets: number, entries: readonly (readonly [K, V])[]): JavaHashMap<K, V> {
    if (loadFactor !== 0.75) throw new Error("JavaHashMap.fromStream: only the load factor 0.75 is modeled");
    if (getJavaProfile() === "8") {
      const m = new JavaHashMap<K, V>();
      if (entries.length > 0) {
        const fc = Math.fround(Math.fround(entries.length / Math.fround(loadFactor)) + 1);
        // The first put's resize8 allocates this capacity and sets the threshold to capacity * lf, as readObject does.
        m.threshold = fc < 16 ? 16 : tableSizeFor(Math.trunc(fc));
      }
      for (const [k, v] of entries) m.put(k, v);
      return m;
    }
    if (buckets < 1 || (buckets & (buckets - 1)) !== 0) throw new Error("JavaHashMap.fromStream: a bucket count that is not a power of two is not modeled");
    const m = new JavaHashMap<K, V>(buckets);
    m.threshold = threshold;
    for (const [k, v] of entries) m.putForCreate(k, v);
    return m;
  }

  private spread(key: K): number {
    let h = javaHashCode(key);
    if (this.java8) return h ^ (h >>> 16);
    h ^= (h >>> 20) ^ (h >>> 12);
    return h ^ (h >>> 7) ^ (h >>> 4);
  }

  /** Java 8 resize(): first allocation or doubling, splitting each chain into lo/hi in order. */
  private resize8(): void {
    const old = this.table;
    const oldCap = old === null ? 0 : old.length;
    let newCap: number;
    if (oldCap > 0) newCap = oldCap << 1;
    else if (this.threshold > 0) newCap = this.threshold;
    else newCap = 16;
    this.threshold = Math.trunc(newCap * this.loadFactor);
    const tab = new Array<Node<K, V> | null>(newCap).fill(null);
    this.table = tab;
    if (old === null) return;
    for (let j = 0; j < oldCap; j++) {
      let e = old[j];
      let loHead: Node<K, V> | null = null;
      let loTail: Node<K, V> | null = null;
      let hiHead: Node<K, V> | null = null;
      let hiTail: Node<K, V> | null = null;
      while (e !== null) {
        const next: Node<K, V> | null = e.next;
        if ((e.hash & oldCap) === 0) {
          if (loTail === null) loHead = e;
          else loTail.next = e;
          loTail = e;
        } else {
          if (hiTail === null) hiHead = e;
          else hiTail.next = e;
          hiTail = e;
        }
        e = next;
      }
      if (loTail !== null) {
        loTail.next = null;
        tab[j] = loHead;
      }
      if (hiTail !== null) {
        hiTail.next = null;
        tab[j + oldCap] = hiHead;
      }
    }
  }

  /** Java 6 resize(2 * length) / transfer(): every chain re-linked head-first into the new table. */
  private resize6(newCapacity: number): void {
    const src = this.table!;
    const dst = new Array<Node<K, V> | null>(newCapacity).fill(null);
    for (let j = 0; j < src.length; j++) {
      let e = src[j];
      while (e !== null) {
        const next: Node<K, V> | null = e.next;
        const i = e.hash & (newCapacity - 1);
        e.next = dst[i];
        dst[i] = e;
        e = next;
      }
    }
    this.table = dst;
    this.threshold = Math.trunc(newCapacity * this.loadFactor);
  }

  private findNode(hash: number, key: K): Node<K, V> | null {
    if (this.table === null) return null;
    for (let e = this.table[hash & (this.table.length - 1)]; e !== null; e = e.next) {
      if (e.hash === hash && javaEquals(e.key, key)) return e;
    }
    return null;
  }

  private putForCreate(key: K, value: V): void {
    const hash = this.spread(key);
    const found = this.findNode(hash, key);
    if (found !== null) {
      found.value = value;
      return;
    }
    const tab = this.table!;
    const i = hash & (tab.length - 1);
    tab[i] = { hash, key, value, next: tab[i] };
    this.count++;
  }

  /** Returns the previous value, or null. */
  put(key: K, value: V): V | null {
    const hash = this.spread(key);
    const found = this.findNode(hash, key);
    if (found !== null) {
      const old = found.value;
      found.value = value;
      return old;
    }
    if (this.java8) {
      if (this.table === null) this.resize8();
      const tab = this.table!;
      const i = hash & (tab.length - 1);
      const node: Node<K, V> = { hash, key, value, next: null };
      let p = tab[i];
      if (p === null) tab[i] = node;
      else {
        let binCount = 0;
        while (p.next !== null) {
          p = p.next;
          binCount++;
        }
        p.next = node;
        if (binCount >= 7) {
          // treeifyBin: a small table grows instead; a large one would turn the bucket into a tree.
          if (tab.length < 64) this.resize8();
          else throw new Error("JavaHashMap: a bucket reached the Java 8 treeify threshold; its order is not reproduced");
        }
      }
      if (++this.count > this.threshold) this.resize8();
    } else {
      const tab = this.table!;
      const i = hash & (tab.length - 1);
      tab[i] = { hash, key, value, next: tab[i] };
      if (this.count++ >= this.threshold) this.resize6(2 * tab.length);
    }
    return null;
  }

  /**
   * get(Object): a null key is looked for in bucket 0 (Java 8: hash(null) is 0; Java 6: getForNullKey reads
   * table[0]), where only a null key matches. put never stores a null key here (spread refuses it), so a
   * null key always gives null; LMSInfo.getTestCase(null) asks it.
   */
  get(key: K): V | null {
    if (key === null) return null;
    const e = this.findNode(this.spread(key), key);
    return e === null ? null : e.value;
  }

  containsKey(key: K): boolean {
    return this.findNode(this.spread(key), key) !== null;
  }

  size(): number {
    return this.count;
  }

  /** keySet() in iteration order. */
  keys(): K[] {
    const out: K[] = [];
    if (this.table === null) return out;
    for (const head of this.table) for (let e = head; e !== null; e = e.next) out.push(e.key);
    return out;
  }
}
