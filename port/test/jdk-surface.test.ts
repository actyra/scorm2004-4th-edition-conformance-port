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
import { JavaException, javaSuperclassName } from "../src/java/runtime.ts";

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
  const library = new Set(ledger.units.filter((u) => u.library !== undefined && u.kind === "java-class").map((u) => u.id));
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

test("every translated Joda exception class has the jar's superclass and package in runtime.ts", () => {
  // A translated library exception subclasses JavaException and is known to runtime.ts by two table
  // entries (translation-conventions.md section 4): its superclass, which caught() follows, and its
  // package, which toString() prints. Both are held here to the class file, via the slice.
  const tagged = jodaTagged();
  const checked: string[] = [];
  for (const [cls, c] of Object.entries(slice.classes)) {
    if (!tagged.has(`java:${cls}`)) continue;
    // A Throwable: its superclass chain leaves the slice at a JDK exception class.
    let top: string | null = c.super;
    while (top !== null && slice.classes[top] !== undefined) top = slice.classes[top].super;
    if (top === null || !/(Exception|Error|Throwable)$/.test(top)) continue;
    const simple = cls.slice(cls.lastIndexOf(".") + 1);
    const superSimple = c.super!.slice(c.super!.lastIndexOf(".") + 1);
    assert.equal(javaSuperclassName(simple), superSimple, `${cls}: superclass`);
    assert.equal(new JavaException(simple).toString(), cls, `${cls}: package`);
    assert.equal(new JavaException(superSimple).toString(), c.super, `${cls}: the superclass's package`);
    checked.push(cls);
  }
  assert.deepEqual(checked, ["org.joda.time.IllegalFieldValueException"]);
});

test("the Joda gate sees every class by its member tags, and no class of the slice is left split", () => {
  // While the cycle was translated in batches, a class could be split across pull requests: member tags
  // only, no unit tag (translation-conventions.md section 2), and the gate above read it by those tags.
  // phase1/joda-core translated the last members, StandardDateTimeFieldType.getField among them: every
  // class with a member tag now has its unit tag and every member the slice reaches for it.
  const tagged = jodaTagged();
  const started = measure(loadLedger()).unitsStarted;
  const split: string[] = [];
  for (const [id, keys] of tagged) {
    const cls = id.slice("java:".length);
    const reached = slice.classes[cls]?.members ?? [];
    const missing = reached.filter((k) => !keys.includes(k));
    if (!started.has(id) || missing.length > 0) split.push(`${cls}: unit tag ${started.has(id)}, ${missing.length} reached members untagged`);
  }
  assert.deepEqual(split, []);
  assert.ok(tagged.size > 60, `the Joda classes were read (${tagged.size})`);
  const last = "org.joda.time.DateTimeFieldType$StandardDateTimeFieldType";
  assert.ok(tagged.get(`java:${last}`)!.some((k) => k.startsWith("getField(")), "the last split member is tagged");
});

test("the Joda gate reads JDK references member by member, so a split class is held to its translated members", () => {
  // Fixed on FieldUtils, whatever is split at the moment: its four overflow checks (the members PR #18
  // translated before verifyValueBounds) refer to ArithmeticException(String) and StringBuffer.append(long),
  // which the whole class's list has too, but not to new Integer(int), which only verifyValueBounds uses.
  const cls = "org.joda.time.field.FieldUtils";
  const four = ["safeAdd(II)I", "safeAdd(JJ)J", "safeMultiply(JJ)J", "safeToInt(J)I"];
  const own = new Set(four.flatMap((k) => memberJdkRefs(cls, k)));
  assert.ok(own.has("java/lang/ArithmeticException.<init>:(Ljava/lang/String;)V"));
  assert.ok(own.has("java/lang/StringBuffer.append:(J)Ljava/lang/StringBuffer;"));
  assert.ok(!own.has("java/lang/Integer.<init>:(I)V"));
  const whole = new Set(slice.classes[cls].jdkRefs);
  assert.ok(whole.has("java/lang/Integer.<init>:(I)V"));
  // Per member, a whole class gives exactly the slice's per-class list.
  const all = new Set(slice.classes[cls].members.flatMap((k) => memberJdkRefs(cls, k)));
  assert.deepEqual([...all].sort(), [...whole].sort());
});

test("the Joda gate names what a class still needs: FormatUtils nothing, Composite a withheld List shim", () => {
  // Every Joda class is translated now, so the gate above passes; this shows it would still name a gap. FormatUtils'
  // last two gaps, Math.log and String.concat, got oracle evidence in phase1/joda-jdk2. DateTimeFormatterBuilder$Composite's
  // collection calls came with the class (phase1/joda-core); withholding one of their entries must make the gate
  // name exactly that member for exactly that class.
  assert.deepEqual(jodaShimGaps(["java:org.joda.time.format.FormatUtils"]), []);
  const key = "java/util/List.size:()I";
  const saved = shims[key];
  assert.ok(saved !== undefined, key + " is in ledger/jdk-shims.json");
  delete shims[key];
  try {
    assert.deepEqual(jodaShimGaps(["java:org.joda.time.format.DateTimeFormatterBuilder$Composite"]), [
      "java:org.joda.time.format.DateTimeFormatterBuilder$Composite: " + key,
    ]);
  } finally {
    shims[key] = saved;
  }
  assert.deepEqual(jodaShimGaps(["java:org.joda.time.format.DateTimeFormatterBuilder$Composite"]), []);
});
