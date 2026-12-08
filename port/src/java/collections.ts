/**
 * java.util.LinkedList and java.util.HashSet, as far as ADL's translated classes use them, and
 * java.util.HashMap, as far as Joda-Time's do (ledger/jdk-shims.json lists the members). All three are
 * checked against the JVM by the jdk oracle ("linkedList", "hashSet" and "hashMap" cases). TreeMap,
 * WeakHashMap and WeakReference, as far as Joda-Time's GJLocaleSymbols uses them, are checked by its replay.
 */
import { javaEquals, javaObjectHashCode, javaStringValueOf, throwJava } from "./runtime.ts";
import { registerClass } from "./classes.ts";

/** java.util.LinkedList: add, removeFirst, get, size, toString, iterator. */
export class JavaLinkedList<T> {
  static readonly $javaName: string = "java.util.LinkedList";
  static new$(): JavaLinkedList<unknown> {
    return new JavaLinkedList<unknown>();
  }

  private items: T[] = [];
  /** AbstractList.modCount: linkLast (add) and unlinkFirst (removeFirst) each count a structural change. */
  private modCount = 0;

  /** add(E): appends (linkLast, which counts the change); always true. */
  add(v: T): boolean {
    this.items.push(v);
    this.modCount++;
    return true;
  }
  /** removeFirst(): NoSuchElementException (no message) when empty. */
  removeFirst(): T {
    if (this.items.length === 0) throwJava("NoSuchElementException");
    this.modCount++;
    return this.items.shift() as T;
  }
  /**
   * get(int): checkElementIndex first, so every index outside 0 .. size() - 1, a negative one included, is
   * IndexOutOfBoundsException "Index: i, Size: n" (ArrayList's negative index fails in its array instead);
   * then the node's item. Not a structural change. CurrentDetailedLog reads its message list by it.
   */
  get(index: number): T {
    const size = this.items.length;
    if (index < 0 || index >= size) throwJava("IndexOutOfBoundsException", `Index: ${index}, Size: ${size}`);
    return this.items[index];
  }
  /**
   * AbstractCollection.toString(): "[" and each element's String.valueOf, ", " between, "]"; the list itself
   * as an element is "(this Collection)". The oracle records ADLMessageCollection's queue by it.
   */
  toString(): string {
    const parts: string[] = [];
    for (const e of this.items) {
      const self = (e as unknown) === this;
      parts.push(self ? "(this Collection)" : javaStringValueOf(e));
    }
    return "[" + parts.join(", ") + "]";
  }
  /**
   * iterator(): AbstractSequentialList.iterator() is listIterator(0), a LinkedList.ListItr. hasNext() is
   * nextIndex < size(); next() checks the list's modCount first (ConcurrentModificationException), then
   * hasNext() (NoSuchElementException, no message). With every structural change refused first, reading by
   * index gives the nodes ListItr walks. Activity.getCommandsKey hands it out.
   */
  iterator(): JavaIterator<T> {
    const list = this;
    const expected = this.modCount;
    let nextIndex = 0;
    return {
      hasNext: () => nextIndex < list.items.length,
      next: () => {
        if (expected !== list.modCount) throwJava("ConcurrentModificationException");
        if (!(nextIndex < list.items.length)) throwJava("NoSuchElementException");
        return list.items[nextIndex++];
      },
    };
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
 * java.util.HashMap, as far as the translated Joda-Time classes use it: the () and (int) constructors, get,
 * put and containsKey. Keys are strings (compared by content, as String.equals does), null, translated
 * objects whose class does not override equals (compared by identity, as Object.equals does: Joda's field-type caches),
 * or translated objects with an equals and hashCode of their own (ISOChronology's cache, keyed by
 * DateTimeZone). For those, a key is found as HashMap.getNode finds it: a stored key whose hashCode() is
 * the given key's, and that is the same object or one the given key's equals accepts; put on such a key
 * keeps the stored key and replaces its value. Both methods are pure in every class that defines them, so
 * the order in which a bucket's keys are compared is not observable and is not modeled. Iteration order is
 * never observed either; toString() is Java's only for an empty map and refused otherwise. Evidence:
 * jdk-oracle case "hashMap"; replay joda-zones (ISOChronology.getInstance gives the cached chronology for a
 * zone equal to the cached one).
 */
export class JavaHashMap<K, V> {
  static readonly $javaName: string = "java.util.HashMap";
  /** HashMap() */
  static new$(): JavaHashMap<unknown, unknown> {
    return new JavaHashMap<unknown, unknown>();
  }
  /** HashMap(int initialCapacity): IllegalArgumentException("Illegal initial capacity: n") when negative. */
  static new$I(initialCapacity: number): JavaHashMap<unknown, unknown> {
    if (initialCapacity < 0) throwJava("IllegalArgumentException", "Illegal initial capacity: " + initialCapacity);
    return new JavaHashMap<unknown, unknown>();
  }

  /** Keys compared by identity or by string content (JavaScript's Map semantics). */
  private items = new Map<K, V>();
  /** Keys with an equals and hashCode of their own, with their hash codes, in insertion order. */
  private readonly valued: { key: K; hash: number; value: V }[] = [];

  private static hasEquals(k: unknown): boolean {
    return k !== null && typeof k === "object" && typeof (k as { equals?: unknown }).equals === "function";
  }
  /** The stored entry HashMap.getNode finds for a key with its own equals, or undefined. */
  private findValued(k: K): { key: K; hash: number; value: V } | undefined {
    const hash = javaObjectHashCode(k as object);
    return this.valued.find((e) => e.hash === hash && (e.key === k || (k as { equals(o: unknown): boolean }).equals(e.key)));
  }
  /** get(Object): the value, or null when the key is absent. */
  get(k: K): V | null {
    if (JavaHashMap.hasEquals(k)) {
      const e = this.findValued(k);
      return e === undefined ? null : e.value;
    }
    return this.items.has(k) ? (this.items.get(k) as V) : null;
  }
  /** put(K, V): the previous value, or null when the key was absent. */
  put(k: K, v: V): V | null {
    if (JavaHashMap.hasEquals(k)) {
      const e = this.findValued(k);
      if (e !== undefined) {
        const prev = e.value;
        e.value = v;
        return prev;
      }
      this.valued.push({ key: k, hash: javaObjectHashCode(k as object), value: v });
      return null;
    }
    const prev = this.items.has(k) ? (this.items.get(k) as V) : null;
    this.items.set(k, v);
    return prev;
  }
  /**
   * containsKey(Object): HashMap.getNode(hash(key), key) != null. The key is found exactly as get finds it,
   * so a key stored with a null value is contained although get returns null. (ZonedChronology.convertField
   * keys its map by the chronology's fields.)
   */
  containsKey(k: K): boolean {
    if (JavaHashMap.hasEquals(k)) {
      return this.findValued(k) !== undefined;
    }
    return this.items.has(k);
  }
  size(): number {
    return this.items.size + this.valued.length;
  }
  /** AbstractMap.toString() of an empty map, "{}"; a non-empty map is refused (its order is the hash order). */
  toString(): string {
    if (this.size() > 0) throw new Error("JavaHashMap.toString of a non-empty map is not modeled");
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
  /** remove(Object): the value of the key that compares equal, removed, or null. Empty: compares nothing. */
  remove(k: K): V | null {
    if (this.keys.length === 0) return null;
    const i = this.find(k);
    if (i < 0) return null;
    const prev = this.values[i];
    this.keys.splice(i, 1);
    this.values.splice(i, 1);
    return prev;
  }
  /** keySet(): a live view; contains is containsKey (found by the comparator), size the entry count. */
  keySet(): JavaSet<K> {
    return {
      size: () => this.keys.length,
      contains: (o: K) => this.keys.length !== 0 && this.find(o) >= 0,
    };
  }
}

/**
 * java.util.Arrays, as far as Joda's zones use it (DateTimeZoneBuilder$PrecalculatedZone):
 * binarySearch(long[], long), Java 8's binarySearch0 step for step (mid = (low + high) >>> 1; a key found
 * gives its index, otherwise -(insertion point) - 1), and equals on long[], int[] and Object[] (both null,
 * or the same length and equal elements; Object[] elements compare as o1 == null ? o2 == null :
 * o1.equals(o2)). Evidence: jdk-oracle cases "arraysBinarySearch" and "arraysEquals". Also sort(Object[], int,
 * int), as far as Joda's DateTimeParserBucket uses it (documented at the method; no recorded case yet).
 */
export const JavaArrays = {
  binarySearch$AJJ(a: readonly bigint[], key: bigint): number {
    let low = 0;
    let high = a.length - 1;
    while (low <= high) {
      const mid = (low + high) >>> 1;
      const midVal = a[mid];
      if (midVal < key) low = mid + 1;
      else if (midVal > key) high = mid - 1;
      else return mid;
    }
    return -(low + 1);
  },
  equals$AJAJ(a: readonly bigint[] | null, a2: readonly bigint[] | null): boolean {
    if (a === a2) return true;
    if (a === null || a2 === null || a.length !== a2.length) return false;
    for (let i = 0; i < a.length; i++) if (a[i] !== a2[i]) return false;
    return true;
  },
  equals$AIAI(a: readonly number[] | null, a2: readonly number[] | null): boolean {
    if (a === a2) return true;
    if (a === null || a2 === null || a.length !== a2.length) return false;
    for (let i = 0; i < a.length; i++) if (a[i] !== a2[i]) return false;
    return true;
  },
  equals$AOAO(a: readonly unknown[] | null, a2: readonly unknown[] | null): boolean {
    if (a === a2) return true;
    if (a === null || a2 === null || a.length !== a2.length) return false;
    for (let i = 0; i < a.length; i++) if (!javaEquals(a[i], a2[i])) return false;
    return true;
  },
  /**
   * sort(Object[] a, int fromIndex, int toIndex) on Comparable elements, as Java 8 does it: rangeCheck
   * (IllegalArgumentException "fromIndex(f) > toIndex(t)", then ArrayIndexOutOfBoundsException "Array index
   * out of range: i" for a negative fromIndex or a toIndex past the end), then ComparableTimSort.sort. Only
   * ranges shorter than ComparableTimSort's MIN_MERGE (32) are modeled, the way it sorts them, compareTo
   * call for call: countRunAndMakeAscending (a strictly descending run is reversed) and binarySort. A longer
   * range is refused with an Error. Joda's DateTimeParserBucket.sort is the one caller (more than 10 saved
   * fields). Java 6 (profile "6") sorts with the legacy merge sort instead: a stable sort as well, so for a
   * consistent compareTo without side effects (SavedField.compareTo) the resulting order is the same and only
   * the sequence of compareTo calls differs.
   */
  sort$AOII(a: (JavaComparable | null)[] | null, fromIndex: number, toIndex: number): void {
    if (a === null) throwJava("NullPointerException");
    if (fromIndex > toIndex) throwJava("IllegalArgumentException", "fromIndex(" + fromIndex + ") > toIndex(" + toIndex + ")");
    if (fromIndex < 0) throwJava("ArrayIndexOutOfBoundsException", "Array index out of range: " + fromIndex);
    if (toIndex > a.length) throwJava("ArrayIndexOutOfBoundsException", "Array index out of range: " + toIndex);
    const lo = fromIndex;
    const hi = toIndex;
    if (hi - lo < 2) return;
    if (hi - lo >= 32) throw new Error("Arrays.sort of 32 or more elements (TimSort's merging) is not modeled");
    // countRunAndMakeAscending
    let runHi = lo + 1;
    if (runHi !== hi) {
      if (a[runHi++]!.compareTo(a[lo]) < 0) {
        while (runHi < hi && a[runHi]!.compareTo(a[runHi - 1]) < 0) runHi++;
        for (let l = lo, h = runHi - 1; l < h; l++, h--) {
          const t = a[l];
          a[l] = a[h];
          a[h] = t;
        }
      } else {
        while (runHi < hi && a[runHi]!.compareTo(a[runHi - 1]) >= 0) runHi++;
      }
    }
    // binarySort(a, lo, hi, lo + initRunLen)
    let start = runHi;
    if (start === lo) start++;
    for (; start < hi; start++) {
      const pivot = a[start];
      let left = lo;
      let right = start;
      while (left < right) {
        const mid = (left + right) >>> 1;
        if (pivot!.compareTo(a[mid]) < 0) right = mid;
        else left = mid + 1;
      }
      for (let k = start; k > left; k--) a[k] = a[k - 1];
      a[left] = pivot;
    }
  },
};

/** java.lang.Comparable, as far as the translated classes implement it: compareTo(Object). */
export interface JavaComparable {
  compareTo(o: unknown): number;
}

/**
 * java.util.ArrayList, as far as Joda's DateTimeFormatterBuilder uses it (its element pairs, and its
 * Composite's printer and parser lists): new ArrayList(), add(Object) (appends; always true), get(int) and
 * size(). get checks as Java 8 (and Java 6) does: an index >= size() is IndexOutOfBoundsException
 * "Index: i, Size: n"; a negative index fails in the backing array, ArrayIndexOutOfBoundsException with the
 * index as its message (HotSpot's text for an array access).
 */
export class JavaArrayList<T> {
  static readonly $javaName: string = "java.util.ArrayList";
  static new$<T>(): JavaArrayList<T> {
    return new JavaArrayList<T>();
  }

  private items: T[] = [];
  /** AbstractList.modCount: add counts as a structural change (ensureCapacityInternal). */
  private modCount = 0;

  /** add(E): appends; always true. */
  add(v: T): boolean {
    this.modCount++;
    this.items.push(v);
    return true;
  }
  /**
   * iterator(): ArrayList.Itr. hasNext() is cursor != size(); next() checks the list's modCount first
   * (ConcurrentModificationException), then the cursor (NoSuchElementException, no message). LaunchInfo
   * walks its list with it (a for-each loop).
   */
  iterator(): JavaIterator<T> {
    const list = this;
    const expected = this.modCount;
    let cursor = 0;
    return {
      hasNext: () => cursor !== list.items.length,
      next: () => {
        if (list.modCount !== expected) throwJava("ConcurrentModificationException");
        if (cursor >= list.items.length) throwJava("NoSuchElementException");
        return list.items[cursor++];
      },
    };
  }
  /**
   * AbstractCollection.toString(): "[" and each element's String.valueOf, ", " between, "]"; the list itself
   * as an element is "(this Collection)". LaunchInfo.getSCOList's list is recorded by it.
   */
  toString(): string {
    return "[" + this.items.map((e) => ((e as unknown) === this ? "(this Collection)" : javaStringValueOf(e))).join(", ") + "]";
  }
  /**
   * contains(Object): indexOf(o) >= 0, and indexOf compares with o == null ? e == null : o.equals(e), the
   * argument's equals, not the element's. Not a structural change. SpecialResult asks it.
   */
  contains(o: unknown): boolean {
    for (const e of this.items) {
      if (o === null ? e === null : javaEquals(o, e)) return true;
    }
    return false;
  }
  get(index: number): T {
    if (index >= this.items.length) throwJava("IndexOutOfBoundsException", "Index: " + index + ", Size: " + this.items.length);
    if (index < 0) throwJava("ArrayIndexOutOfBoundsException", String(index));
    return this.items[index];
  }
  size(): number {
    return this.items.length;
  }
}

/** java.util.Iterator: hasNext() and next(). */
export interface JavaIterator<T> {
  hasNext(): boolean;
  next(): T;
}

/**
 * java.util.Set, as far as Joda's DateTimeZone uses the provider's id set (setProvider0): size() and
 * contains(Object).
 */
export interface JavaSet<T> {
  size(): number;
  contains(o: T): boolean;
}

/**
 * java.util.Collections: unmodifiableSet(s), a view that answers as s does (the slice only reads it), and
 * singleton(e), whose contains(o) is Java's eq(o, e): o == null ? e == null : o.equals(e).
 */
export const JavaCollections = {
  unmodifiableSet<T>(s: JavaSet<T>): JavaSet<T> {
    return { size: () => s.size(), contains: (o: T) => s.contains(o) };
  },
  singleton<T>(e: T): JavaSet<T> {
    return new JavaCollections$SingletonSet(e);
  },
};

/**
 * java.util.Collections$SingletonSet, the set Collections.singleton returns: its class name and toString()
 * (AbstractCollection's "[" + element + "]" for one element that is not the set itself) are what a
 * recording shows of it. Evidence: replay joda-zones, scenario "utc-provider".
 */
export class JavaCollections$SingletonSet<T> implements JavaSet<T> {
  static readonly $javaName: string = "java.util.Collections$SingletonSet";
  private readonly element: T;
  constructor(element: T) {
    this.element = element;
  }
  size(): number {
    return 1;
  }
  contains(o: T): boolean {
    return o === null ? this.element === null : javaEquals(o, this.element);
  }
  toString(): string {
    return `[${String(this.element)}]`;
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

/**
 * java.lang.ref.SoftReference: get returns the referent, held strongly. Joda keeps loaded zones
 * (ZoneInfoProvider) and fixed-offset zones (DateTimeZone.fixedOffsetZone) behind soft references; the JVM
 * clears one only when memory runs short, after which Joda loads the zone again as a new object. A
 * recording made with memory to spare never sees that, so the port never clears one: asking for a zone
 * twice gives the same object, as the oracle's runs do (replay joda-zones, same steps).
 */
export class JavaSoftReference<T> {
  static readonly $javaName: string = "java.lang.ref.SoftReference";
  private readonly referent: T;
  constructor(referent: T) {
    this.referent = referent;
  }
  get(): T {
    return this.referent;
  }
}

registerClass(JavaLinkedList);
registerClass(JavaArrayList);
registerClass(JavaHashSet);
registerClass(JavaHashMap);
registerClass(JavaTreeMap);
registerClass(JavaWeakHashMap);
registerClass(JavaWeakReference);
registerClass(JavaSoftReference);
