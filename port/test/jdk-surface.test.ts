/**
 * The JDK-surface gate (scripts/jdk-surface.ts):
 *  - ledger/jdk-surface.json is what the original classes' constant pools give;
 *  - every member reference of a translated unit is listed in ledger/jdk-shims.json, with how it is
 *    ported and the evidence for it (a translated class may not quietly approximate a JDK call);
 *  - ledger/jdk-shims.json lists nothing ADL's code does not use;
 *  - the same holds for the translated members of the Joda slice: every class with a member tag, split
 *    classes included, is held to the JDK references of the members it has translated (read from the jar,
 *    method by method; for a whole class these are ledger/joda-slice.json's jdkRefs);
 *  - and for the translated members of the Xerces slice (ledger/xerces-slice.json, xercesImpl.jar), read the
 *    same way: a Xerces class is translated member by member across step 2 and step 7 (docs/design/cp-xml.md
 *    section 6), so each is held only to the JDK references of the members it has.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildSurface, loadShims, serializeSurface, SURFACE_PATH } from "../scripts/jdk-surface.ts";
import { loadLedger, measure, XERCES_LIBRARY } from "../ledger/check.ts";
import { SLICE_PATH, loadJodaClasses, type Slice } from "../scripts/joda-slice.ts";
import { XERCES_SLICE_PATH, loadXercesClasses, type XercesSlice } from "../scripts/xerces-slice.ts";
import { memberRefKey } from "../scripts/lib/classfile.ts";
import { decode, OP } from "../scripts/lib/bytecode.ts";
import { JavaException, javaSuperclassName } from "../src/java/runtime.ts";

const surface = buildSurface();
const shims = loadShims();
const slice = JSON.parse(readFileSync(SLICE_PATH, "utf8")) as Slice;
const xslice = JSON.parse(readFileSync(XERCES_SLICE_PATH, "utf8")) as XercesSlice;

/** Whether ADL's classes, the Joda slice or the Xerces slice reference a JDK member: a shim entry must be one of these. */
function usedByPortedCode(k: string): boolean {
  return k in surface.refs || k in slice.jdkRefs || k in xslice.jdkRefs;
}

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
    if (!usedByPortedCode(k)) problems.push(`${k}: not referenced by any ADL class or by the Joda or Xerces slice`);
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
  // Joda's units only: Xerces's (since #95 the first is tagged) have their own gate below.
  const library = new Set(ledger.units.filter((u) => u.library === "joda-time-1.1" && u.kind === "java-class").map((u) => u.id));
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

test("every translated Xerces exception class has the jar's superclass and package in runtime.ts", () => {
  // The same check for the Xerces slice (#101): a class with any member tag is held to its class file.
  const tagged = xercesTagged();
  const checked: string[] = [];
  for (const [cls, c] of Object.entries(xslice.classes)) {
    if (!tagged.has(`java:${cls}`)) continue;
    let top: string | null = c.super;
    while (top !== null && xslice.classes[top] !== undefined) top = xslice.classes[top].super;
    if (top === null || !/(Exception|Error|Throwable)$/.test(top)) continue;
    const simple = cls.slice(cls.lastIndexOf(".") + 1);
    const superSimple = c.super!.slice(c.super!.lastIndexOf(".") + 1);
    assert.equal(javaSuperclassName(simple), superSimple, `${cls}: superclass`);
    assert.equal(new JavaException(simple).toString(), cls, `${cls}: package`);
    assert.equal(new JavaException(superSimple).toString(), c.super, `${cls}: the superclass's package`);
    checked.push(cls);
  }
  assert.deepEqual(checked.sort(), ["org.apache.xerces.impl.dv.DVFactoryException", "org.apache.xerces.impl.dv.DatatypeException", "org.apache.xerces.impl.dv.InvalidDatatypeValueException", "org.apache.xerces.util.ObjectFactory$ConfigurationError", "org.apache.xerces.util.URI$MalformedURIException", "org.apache.xerces.xni.XNIException", "org.apache.xerces.xni.parser.XMLConfigurationException", "org.apache.xerces.xni.parser.XMLParseException"]);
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

// The Xerces gate (docs/design/cp-xml.md section 6). A class of the slice is translated in parts: step 2 takes
// the members the SAX parse runs, step 7 the rest, so the gate always reads a class member by member.
const xerces = loadXercesClasses();

/**
 * The JDK members one member of an analysed class refers to: none for a field, its code's for a method. A
 * reference is a JDK one when its owner is not an analysed class (an array owner is java.lang.Object's), as
 * scripts/lib/rta.ts decides for the slice.
 */
function xercesMemberJdkRefs(cls: string, key: string): string[] {
  const c = xerces.get(cls)!;
  const m = c.methods.find((x) => x.name + x.descriptor === key);
  if (m === undefined || !m.code) return [];
  const out = new Set<string>();
  for (const insn of decode(m.code)) {
    if (insn.cp === undefined || !REF_OPS.has(insn.op)) continue;
    const ref = c.pool.memberRef(insn.cp)!;
    if (!xerces.has(ref.owner.replace(/^\[.*/, "java/lang/Object").replace(/\//g, "."))) out.add(memberRefKey(ref));
  }
  return [...out];
}

/** The Xerces units with at least one member tag in the given sources (the port's, by default), each with its tagged members. */
function xercesTagged(files?: string[]): Map<string, string[]> {
  const ledger = loadLedger();
  // Classes only: the slice's resources (its message bundles) are library units too, with no members to tag.
  const units = new Set(ledger.units.filter((u) => u.library === XERCES_LIBRARY && u.kind === "java-class").map((u) => u.id));
  const out = new Map<string, string[]>();
  const coverage = files === undefined ? measure(ledger) : measure(ledger, files);
  assert.deepEqual(coverage.errors, []);
  for (const key of coverage.marks.keys()) {
    const h = key.indexOf("#");
    const id = key.slice(0, h);
    if (!units.has(id)) continue;
    if (!out.has(id)) out.set(id, []);
    out.get(id)!.push(key.slice(h + 1));
  }
  return out;
}

/** The JDK members the given Xerces units use that ledger/jdk-shims.json does not cover; whole units where members does not list them. */
function xercesShimGaps(ids: string[], members = new Map<string, string[]>()): string[] {
  const problems: string[] = [];
  for (const id of ids) {
    const cls = id.slice("java:".length);
    const keys = members.get(id) ?? xslice.classes[cls].members;
    const refs = [...new Set(keys.flatMap((k) => xercesMemberJdkRefs(cls, k)))].sort();
    problems.push(...refs.filter((k) => !(k in shims)).map((k) => `${id}: ${k}`));
  }
  return problems;
}

test("every JDK member a translated member of the Xerces slice uses is covered in ledger/jdk-shims.json", () => {
  const tagged = xercesTagged();
  const problems = xercesShimGaps([...tagged.keys()].sort(), tagged);
  assert.equal(problems.length, 0, `not in ledger/jdk-shims.json:\n${problems.join("\n")}`);
});

/**
 * The gate above checks that an entry exists. An entry written for ADL or Joda (String.charAt's javaCharAt,
 * arraycopy's element loop) would pass it while describing another shim than the one the Xerces translation
 * calls, so each entry a translated Xerces member relies on must also name that class (its outer class, for a
 * nested one): the entry was then read and extended for it, in the pull request that translated it.
 */
test("every ledger entry a translated Xerces member relies on names that class", () => {
  const tagged = xercesTagged();
  const problems: string[] = [];
  for (const [id, keys] of [...tagged.entries()].sort()) {
    const cls = id.slice("java:".length);
    const simple = cls.slice(cls.lastIndexOf(".") + 1).replace(/\$.*/, "");
    const refs = [...new Set(keys.flatMap((k) => xercesMemberJdkRefs(cls, k)))].sort();
    for (const r of refs) if (r in shims && !new RegExp(`\\b${simple}\\b`).test(shims[r])) problems.push(`${r}: does not name ${simple} (${id})`);
  }
  assert.deepEqual(problems, []);
});

test("the Xerces gate reads a member's JDK references from the jar as the slice does, for every xercesImpl.jar class", () => {
  // Per member, a whole class gives exactly the slice's per-class list. (Two JDOM classes differ, on a field
  // they inherit from a JDK class; JDOM is not in the ledger, so the gate never reads them.)
  const differ: string[] = [];
  let compared = 0;
  for (const [cls, c] of Object.entries(xslice.classes)) {
    if (c.jar !== "xercesImpl.jar") continue;
    const all = [...new Set(c.members.flatMap((k) => xercesMemberJdkRefs(cls, k)))].sort();
    if (JSON.stringify(all) !== JSON.stringify(c.jdkRefs)) differ.push(cls);
    compared++;
  }
  assert.deepEqual(differ, []);
  assert.equal(compared, 409);
});

test("the Xerces gate names what a class needs, member by member: DoubleDV's Double.valueOf", () => {
  // The gate above passes on the members translated so far; this shows it names a gap in one not yet
  // translated. DoubleDV.dValueOf (step 6, the schema datatypes) calls java.lang.Double.valueOf(String), which no
  // shim covers; its constructor uses only Object's, which one does. The example was XMLMessageFormatter's
  // MessageFormat until #100 shimmed it, then XMLParseException's Throwable.getMessage until #102 did, then
  // ListDatatypeValidator's StringTokenizer until #120 did.
  const id = "java:org.apache.xerces.impl.dv.xs.DoubleDV";
  const valueOf = "java/lang/Double.valueOf:(Ljava/lang/String;)Ljava/lang/Double;";
  const dValueOf = "dValueOf(Ljava/lang/String;)Ljava/lang/Double;";
  const init = "<init>()V";
  assert.ok(!(valueOf in shims));
  assert.ok(xercesShimGaps([id]).includes(`${id}: ${valueOf}`));
  assert.ok(xercesShimGaps([id], new Map([[id, [dValueOf]]])).includes(`${id}: ${valueOf}`));
  assert.deepEqual(xercesShimGaps([id], new Map([[id, [init]]])), []);
});

test("a member tag on a Xerces member brings it under the gate", () => {
  // End to end, as a translated file would: the ledger accepts the tag (the slice's units are in it), and
  // the gate then holds that member, and only it, to its JDK references.
  const id = "java:org.apache.xerces.impl.dv.xs.DoubleDV";
  const dValueOf = "dValueOf(Ljava/lang/String;)Ljava/lang/Double;";
  const dir = mkdtempSync(join(tmpdir(), "xerces-gate-"));
  try {
    const f = join(dir, "x.ts");
    writeFileSync(f, `// @port ${id}#${dValueOf}\n`);
    const tagged = xercesTagged([f]);
    assert.deepEqual([...tagged], [[id, [dValueOf]]]);
    assert.ok(xercesShimGaps([...tagged.keys()], tagged).includes(`${id}: java/lang/Double.valueOf:(Ljava/lang/String;)Ljava/lang/Double;`));
    writeFileSync(f, `// @port ${id}#<init>()V\n`);
    const ctor = xercesTagged([f]);
    assert.deepEqual(xercesShimGaps([...ctor.keys()], ctor), []);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("a shim entry may be one only the Xerces slice references", () => {
  // MessageFormat.format is referenced by Xerces alone (not by ADL's classes or the Joda slice): an entry for it
  // must be accepted, or the first shim part (b) adds would be refused (#100 added it). A member nothing
  // references is not.
  const format = "java/text/MessageFormat.format:(Ljava/lang/String;[Ljava/lang/Object;)Ljava/lang/String;";
  assert.ok(!(format in surface.refs) && !(format in slice.jdkRefs));
  assert.equal(usedByPortedCode(format), true);
  assert.equal(usedByPortedCode("java/lang/Nothing.at:()V"), false);
});
