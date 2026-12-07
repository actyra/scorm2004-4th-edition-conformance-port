/**
 * Test doubles a call scenario can hand the original and the translation alike (oracle/call-oracle.js
 * header, the double step; translation-conventions.md section 6, "Test doubles").
 *
 * The oracle makes each double with Nashorn's Java.extend over the Joda class (call-oracle.js DOUBLES),
 * implementing only the methods it lists. Java.extend's adapter throws UnsupportedOperationException from
 * every abstract method the script leaves out, and a script function overrides every overload of its name.
 * The doubles below do the same for every method the translated class declares: a listed name returns the
 * listed value from each of its overloads, and anything else throws UnsupportedOperationException, so
 * whatever the translated code calls on a double behaves as the adapter would.
 */
import { JavaException } from "../../src/java/runtime.ts";
import { DateTimeField } from "../../src/org/joda/time/DateTimeField.ts";
import type { DateTimeFieldType } from "../../src/org/joda/time/DateTimeFieldType.ts";
import { DurationField } from "../../src/org/joda/time/DurationField.ts";
import type { DurationFieldType } from "../../src/org/joda/time/DurationFieldType.ts";
import type { W3CNode } from "../../src/java/dom.ts";
import { PackageChecker } from "../../src/org/adl/validator/packagechecker/PackageChecker.ts";
import type { Result } from "../../src/org/adl/validator/util/Result.ts";

function adapterUnsupported(): never {
  throw new JavaException("UnsupportedOperationException");
}

/** impreciseDurationField: { isPrecise: false }. */
class ImpreciseDurationFieldDouble extends DurationField {
  static override readonly $javaName: string = "org.joda.time.DurationField";
  override isPrecise(): boolean {
    return false;
  }
  override getType(): DurationFieldType | null {
    return adapterUnsupported();
  }
  override isSupported(): boolean {
    return adapterUnsupported();
  }
  override getUnitMillis(): bigint {
    return adapterUnsupported();
  }
  override add$JI(_instant: bigint, _value: number): bigint {
    return adapterUnsupported();
  }
  override add$JJ(_instant: bigint, _value: bigint): bigint {
    return adapterUnsupported();
  }
  override compareTo(_durationField: unknown): number {
    return adapterUnsupported();
  }
}

/** unitlessDateTimeField: { isSupported: true, getDurationField: null, getMinimumValue: 0, getMaximumValue: 99 }. */
class UnitlessDateTimeFieldDouble extends DateTimeField {
  static override readonly $javaName: string = "org.joda.time.DateTimeField";
  override isSupported(): boolean {
    return true;
  }
  override getDurationField(): DurationField | null {
    return null;
  }
  override getMinimumValue$(): number {
    return 0;
  }
  override getMaximumValue$(): number {
    return 99;
  }
  override getMaximumValue$J(_instant: bigint): number {
    return 99;
  }
  override getType(): DateTimeFieldType | null {
    return adapterUnsupported();
  }
  override get(_instant: bigint): number {
    return adapterUnsupported();
  }
  override add$JI(_instant: bigint, _value: number): bigint {
    return adapterUnsupported();
  }
  override set$JI(_instant: bigint, _value: number): bigint {
    return adapterUnsupported();
  }
  override set$JSO(_instant: bigint, _text: string | null, _locale: unknown): bigint {
    return adapterUnsupported();
  }
  override getRangeDurationField(): DurationField | null {
    return adapterUnsupported();
  }
  override isLeap(_instant: bigint): boolean {
    return adapterUnsupported();
  }
  override getLeapDurationField(): DurationField | null {
    return adapterUnsupported();
  }
  override roundFloor(_instant: bigint): bigint {
    return adapterUnsupported();
  }
  override remainder(_instant: bigint): bigint {
    return adapterUnsupported();
  }
}

/** w3cNode: an org.w3c.dom.Node that implements nothing (MetadataData only stores it). */
class W3CNodeDouble implements W3CNode {
  readonly $w3cNode = true as const;
}

/** packageChecker: a PackageChecker whose check() returns null (PackageChecker declares no other method). */
class PackageCheckerDouble extends PackageChecker {
  override check(): Result | null {
    return null;
  }
}

/** Every double makeDouble made, with its name, so a step that returns one records it by name. */
const madeDoubles = new WeakMap<object, string>();

/** The name of the double o is, or undefined when o is not one. */
export function doubleNameOf(o: object): string | undefined {
  return madeDoubles.get(o);
}

/** The double a double step names; an unknown name is a harness error, as in the oracle. */
export function makeDouble(name: string): object {
  if (name === "w3cNode") {
    const n = new W3CNodeDouble();
    madeDoubles.set(n, name);
    return n;
  }
  let d: { init$(): void };
  if (name === "impreciseDurationField") d = new ImpreciseDurationFieldDouble() as unknown as { init$(): void };
  else if (name === "unitlessDateTimeField") d = new UnitlessDateTimeFieldDouble() as unknown as { init$(): void };
  else if (name === "packageChecker") d = new PackageCheckerDouble() as unknown as { init$(): void };
  else throw new Error(`replay: double step: unknown double ${name}`);
  // The superclass's constructor, as the adapter's super() runs it.
  d.init$();
  madeDoubles.set(d, name);
  return d;
}
