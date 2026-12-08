/**
 * The JDK-surface gate (scripts/jdk-surface.ts):
 *  - ledger/jdk-surface.json is what the original classes' constant pools give;
 *  - every member reference of a translated unit is listed in ledger/jdk-shims.json, with how it is
 *    ported and the evidence for it (a translated class may not quietly approximate a JDK call);
 *  - ledger/jdk-shims.json lists nothing ADL's code does not use;
 *  - the same holds for the translated members of the Joda slice: every class with a member tag, split
 *    classes included, is held to the JDK references of the members it has translated (read from the jar,
 *    method by method; for a whole class these are ledger/joda-slice.json's jdkRefs).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildSurface, loadShims, serializeSurface, SURFACE_PATH } from "../scripts/jdk-surface.ts";
import { loadLedger, measure } from "../ledger/check.ts";
import { SLICE_PATH, loadJodaClasses, type Slice } from "../scripts/joda-slice.ts";
import { memberRefKey } from "../scripts/lib/classfile.ts";
import { decode, OP } from "../scripts/lib/bytecode.ts";

const surface = buildSurface();
const shims = loadShims();
const slice = JSON.parse(readFileSync(SLICE_PATH, "utf8")) as Slice;

test("ledger/jdk-surface.json is current", () => {
  assert.ok(readFileSync(SURFACE_PATH, "utf8") === serializeSurface(surface), "stale: run npm run jdk-surface");
});

test("every JDK/library member a translated unit uses is covered in ledger/jdk-shims.json", () => {
  const started = [...measure(loadLedger()).unitsStarted.keys()].filter((id) => id.startsWith("java:")).sort();
  assert.ok(started.length > 0);
  const problems: string[] = [];
  for (const id of started) {
    for (const k of surface.units[id] ?? []) if (!(k in shims)) problems.push(`${id}: ${k}`);
  }
  assert.equal(problems.length, 0, `not in ledger/jdk-shims.json:\n${problems.join("\n")}`);
});

test("ledger/jdk-shims.json entries are used by ADL code and say what the evidence is", () => {
  const problems: string[] = [];
  for (const [k, v] of Object.entries(shims)) {
    if (!(k in surface.refs) && !(k in slice.jdkRefs)) problems.push(`${k}: not referenced by any ADL class or by the Joda slice`);
    if (!/Evidence: \S/.test(v)) problems.push(`${k}: no "Evidence: ..."`);
  }
  assert.equal(problems.length, 0, problems.join("\n"));
});

const joda = loadJodaClasses();
const REF_OPS = new Set<number>([OP.getstatic, OP.putstatic, OP.getfield, OP.putfield, OP.invokevirtual, OP.invokespecial, OP.invokestatic, OP.invokeinterface]);

/** The JDK members one reached member of a Joda class refers to: none for a field, its code's for a method. */
function memberJdkRefs(cls: string, key: string): string[] {
  const m = joda.get(cls)!.methods.find((x) => x.name + x.descriptor === key);
  if (m === undefined || !m.code) return [];
  const pool = joda.get(cls)!.pool;
  const out = new Set<string>();
  for (const insn of decode(m.code)) {
    if (insn.cp === undefined || !REF_OPS.has(insn.op)) continue;
    const ref = pool.memberRef(insn.cp)!;
    if (!ref.owner.startsWith("org/joda/")) out.add(memberRefKey(ref));
  }
  return [...out];
}

/**
 * The JDK members the given Joda units use that ledger/jdk-shims.json does not cover. members gives, per
 * unit, the reached members translated so far; a unit it does not list is taken whole (all reached members).
 */
function jodaShimGaps(ids: string[], members = new Map<string, string[]>()): string[] {
  const problems: string[] = [];
  for (const id of ids) {
    const cls = id.slice("java:".length);
    const keys = members.get(id) ?? slice.classes[cls].members;
    const refs = new Set(keys.flatMap((k) => memberJdkRefs(cls, k)));
    for (const k of [...refs].sort()) if (!(k in shims)) problems.push(`${id}: ${k}`);
  }
  return problems;
}

/** The Joda units with at least one member tag, each with its tagged members. */
function jodaTagged(): Map<string, string[]> {
  const ledger = loadLedger();
  const library = new Set(ledger.units.filter((u) => u.library !== undefined).map((u) => u.id));
  const out = new Map<string, string[]>();
  for (const key of measure(ledger).marks.keys()) {
    const h = key.indexOf("#");
    const id = key.slice(0, h);
    if (!library.has(id)) continue;
    if (!out.has(id)) out.set(id, []);
    out.get(id)!.push(key.slice(h + 1));
  }
  return out;
}

test("every JDK member a translated member of the Joda slice uses is covered in ledger/jdk-shims.json", () => {
  const tagged = jodaTagged();
  const problems = jodaShimGaps([...tagged.keys()].sort(), tagged);
  assert.equal(problems.length, 0, `not in ledger/jdk-shims.json:\n${problems.join("\n")}`);
});

test("the Joda gate covers a class split across pull requests, by the members it has translated", () => {
  // FieldUtils has member tags only (its verifyValueBounds overloads come in a later batch): the gate must
  // still see it, and hold it to its four overflow checks' references, not to the whole class's.
  const tagged = jodaTagged();
  assert.deepEqual(tagged.get("java:org.joda.time.field.FieldUtils")?.sort(), ["safeAdd(II)I", "safeAdd(JJ)J", "safeMultiply(JJ)J", "safeToInt(J)I"]);
  const id = "java:org.joda.time.field.FieldUtils";
  const own = new Set(tagged.get(id)!.flatMap((k) => memberJdkRefs("org.joda.time.field.FieldUtils", k)));
  assert.ok(own.has("java/lang/ArithmeticException.<init>:(Ljava/lang/String;)V"));
  assert.ok(own.has("java/lang/StringBuffer.append:(J)Ljava/lang/StringBuffer;"));
  // verifyValueBounds' own references are not the translated members' business yet.
  const whole = new Set(slice.classes["org.joda.time.field.FieldUtils"].jdkRefs);
  const later = [...whole].filter((k) => !own.has(k));
  assert.ok(later.length > 0, "verifyValueBounds refers to JDK members the overflow checks do not");
  // Per member, a whole class gives exactly the slice's per-class list.
  const all = new Set(slice.classes["org.joda.time.field.FieldUtils"].members.flatMap((k) => memberJdkRefs("org.joda.time.field.FieldUtils", k)));
  assert.deepEqual([...all].sort(), [...whole].sort());
});

test("the Joda gate names what a class still needs: Composite lacks the List shims, FormatUtils nothing", () => {
  // Until a Joda class is translated the gate above runs over nothing, so it is checked here on real
  // classes. FormatUtils' last two gaps, Math.log and String.concat, have oracle evidence now
  // (phase1/joda-jdk2); DateTimeFormatterBuilder$Composite's collection calls land with the class itself,
  // whose replay is their evidence.
  assert.deepEqual(jodaShimGaps(["java:org.joda.time.format.FormatUtils"]), []);
  assert.deepEqual(jodaShimGaps(["java:org.joda.time.format.DateTimeFormatterBuilder$Composite"]).sort(), [
    "java:org.joda.time.format.DateTimeFormatterBuilder$Composite: java/util/ArrayList.<init>:()V",
    "java:org.joda.time.format.DateTimeFormatterBuilder$Composite: java/util/List.add:(Ljava/lang/Object;)Z",
    "java:org.joda.time.format.DateTimeFormatterBuilder$Composite: java/util/List.get:(I)Ljava/lang/Object;",
    "java:org.joda.time.format.DateTimeFormatterBuilder$Composite: java/util/List.size:()I",
  ]);
});
