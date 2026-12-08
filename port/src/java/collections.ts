/**
 * java.util.LinkedList and java.util.HashSet, as far as ADL's translated classes use them (ledger/jdk-shims.json
 * lists the members). Both are checked against the JVM by the jdk oracle ("linkedList" and "hashSet" cases).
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

registerClass(JavaLinkedList);
registerClass(JavaHashSet);
