/**
 * The Joda slice gate (scripts/joda-slice.ts, docs/design/joda-slice.md):
 *  - ledger/joda-slice.json is what the RTA over the original jar gives;
 *  - every org.joda class the original loaded while running (oracle/joda-loaded.json, recorded by
 *    scripts/joda-loaded.ts on Java 8 in five default zones) is in the slice, so the analysis did not miss
 *    code that runs;
 *  - the instruction decoder the analysis rests on (scripts/lib/bytecode.ts) reads every method of every
 *    original jar to its exact end, and each constant-pool operand names the kind of constant its opcode
 *    takes;
 *  - the per-class data the ledger and the JDK gate use (hash, JDK references, Joda dependencies) agrees
 *    with the jar and with the slice totals, and the translation order puts every class after what it needs.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { buildSlice, serializeSlice, translationOrder, SLICE_PATH, JODA_JAR } from "../scripts/joda-slice.ts";
import { createHash } from "node:crypto";
import { LOADED_PATH, ZONES, type Loaded } from "../scripts/joda-loaded.ts";
import { decode, OP } from "../scripts/lib/bytecode.ts";
import { parseClass } from "../scripts/lib/classfile.ts";
import { readZipSync } from "../scripts/lib/zip.ts";
import { ADL_JARS, SUITE } from "../ledger/generate.ts";

// Built on first use, so a defect in the class-file reader or decoder fails the subtests that need the
// slice (and the decoder subtest names the cause) instead of failing the file as it loads.
let built: ReturnType<typeof buildSlice> | undefined;
const getSlice = () => (built ??= buildSlice());

test("ledger/joda-slice.json is current", () => {
  assert.ok(readFileSync(SLICE_PATH, "utf8") === serializeSlice(getSlice()), "stale: run npm run joda-slice");
});

test("the slice starts from DateTimeValidator's Joda calls", () => {
  const slice = getSlice();
  // The only ADL class that names org.joda is DateTimeValidator (cmidatamodel.jar). Of its 12 non-ADL
  // references, 10 are Joda: dateTimeParser, parseDateTime, the 7-int DateTime constructor, six field
  // getters and equals (the other two are Calendar.getActualMaximum and the GregorianCalendar constructor).
  assert.equal(slice.entries.length, 10);
  assert.ok(slice.entries.every((k) => k.startsWith("org/joda/")));
  assert.ok(slice.entries.includes("org/joda/time/format/ISODateTimeFormat.dateTimeParser:()Lorg/joda/time/format/DateTimeFormatter;"));
  assert.ok(slice.entries.includes("org/joda/time/DateTime.equals:(Ljava/lang/Object;)Z"));
  assert.ok(slice.classes["org.joda.time.DateTime"].members.includes("<init>(IIIIIII)V"));
});

test("every Joda class the original loads at run time is in the slice", () => {
  const loaded = JSON.parse(readFileSync(LOADED_PATH, "utf8")) as Loaded;
  assert.deepEqual(loaded.runs.map((r) => r.zone), ZONES);
  for (const r of loaded.runs) assert.match(r.probe, /^compares=1225 /);
  assert.ok(loaded.classes.length > 80, `only ${loaded.classes.length} classes recorded`);
  const slice = getSlice();
  const missing = loaded.classes.filter((c) => !(c in slice.classes));
  assert.deepEqual(missing, [], `loaded by the original but not in the slice:\n${missing.join("\n")}`);
});

test("the decoder reads every method of the original jars exactly, with operands of the right kind", () => {
  const fieldOrMethod = new Set<number>([OP.getstatic, OP.putstatic, OP.getfield, OP.putfield, OP.invokevirtual, OP.invokespecial, OP.invokestatic, OP.invokeinterface]);
  const classOps = new Set<number>([OP.new, OP.anewarray, OP.checkcast, OP.instanceof, OP.multianewarray]);
  let methods = 0;
  let insns = 0;
  const problems: string[] = [];
  for (const jar of [...ADL_JARS.map((j) => `${j}.jar`), JODA_JAR]) {
    for (const e of readZipSync(readFileSync(join(SUITE, "lib", jar)), (n) => n.endsWith(".class"))) {
      const c = parseClass(e.data);
      for (const m of c.methods) {
        if (m.code === null) continue;
        methods++;
        let list;
        try {
          list = decode(m.code);
        } catch (err) {
          problems.push(`${jar} ${c.name}.${m.name}${m.descriptor}: ${(err as Error).message}`);
          continue;
        }
        insns += list.length;
        for (const i of list) {
          if (i.cp === undefined) continue;
          const ok = fieldOrMethod.has(i.op) ? c.pool.memberRef(i.cp) !== undefined : classOps.has(i.op) ? c.pool.className(i.cp) !== undefined : true;
          if (!ok) problems.push(`${jar} ${c.name}.${m.name}${m.descriptor} pc ${i.pc}: op 0x${i.op.toString(16)} operand #${i.cp} is the wrong kind`);
        }
      }
    }
  }
  assert.deepEqual(problems.slice(0, 20), []);
  // Independent count: javap -c -p (JDK 25) over the same nine jars gives 4,587 methods with code and
  // 115,788 instructions (lines "<pc>: <mnemonic>"; switch-table lines excluded), 48,282 of them in Joda.
  assert.equal(methods, 4587);
  assert.equal(insns, 115788);
  assert.equal(getSlice().totals.jarInstructions, 48282);
});

test("each slice class carries the jar's hash, its share of the JDK references, and its Joda dependencies", () => {
  const slice = getSlice();
  const bytes = new Map(readZipSync(readFileSync(join(SUITE, "lib", JODA_JAR)), (n) => n.endsWith(".class")).map((e) => [e.name, e.data]));
  for (const [name, c] of Object.entries(slice.classes)) {
    const data = bytes.get(name.replace(/\./g, "/") + ".class");
    assert.ok(data, `${name}: not in the jar`);
    assert.equal(c.sha256, createHash("sha256").update(data).digest("hex"), `${name}: hash`);
    for (const d of c.jodaDeps) assert.ok(d in slice.classes && d !== name, `${name}: dependency ${d} outside the slice`);
    if (c.super !== null && c.super in slice.classes) assert.ok(c.jodaDeps.includes(c.super), `${name}: superclass not a dependency`);
  }
  // Per class, the references are the slice-wide ones split by the class whose reached method holds them.
  const union = new Set(Object.values(slice.classes).flatMap((c) => c.jdkRefs));
  assert.deepEqual([...union].sort(), Object.keys(slice.jdkRefs).sort());
  assert.deepEqual(slice.entryUnits, ["java:org.adl.datamodels.datatypes.DateTimeValidator"]);
  // Measured: DateTimeZone reads the user.timezone property, DateTime uses no JDK member of its own.
  assert.ok(slice.classes["org.joda.time.DateTimeZone"].jdkRefs.includes("java/lang/System.getProperty:(Ljava/lang/String;)Ljava/lang/String;"));
  assert.deepEqual(slice.classes["org.joda.time.DateTime"].jdkRefs, []);
});

test("the translation order lists each class after everything it needs, or in the same cycle after its supertypes", () => {
  const slice = getSlice();
  const order = translationOrder(slice);
  const at = new Map<string, [number, number]>();
  order.forEach((comp, i) => comp.forEach((c, j) => at.set(c, [i, j])));
  assert.equal(at.size, Object.keys(slice.classes).length, "every class exactly once");
  for (const [name, c] of Object.entries(slice.classes)) {
    const [ci, cj] = at.get(name)!;
    for (const d of c.jodaDeps) assert.ok(at.get(d)![0] <= ci, `${name} before its dependency ${d}`);
    for (const up of [c.super, ...c.interfaces]) {
      if (up === null || !(up in slice.classes)) continue;
      const [ui, uj] = at.get(up)!;
      assert.ok(ui < ci || (ui === ci && uj < cj), `${name} before its supertype ${up}`);
    }
  }
  // A cycle really is one: each class of a multi-class component reaches every other one.
  const reach = (from: string, comp: Set<string>) => {
    const seen = new Set([from]);
    const todo = [from];
    while (todo.length) for (const d of slice.classes[todo.pop()!].jodaDeps) if (comp.has(d) && !seen.has(d)) (seen.add(d), todo.push(d));
    return seen.size;
  };
  for (const comp of order.filter((c) => c.length > 1)) {
    const set = new Set(comp);
    for (const c of comp) assert.equal(reach(c, set), comp.length, `${c} does not reach its whole component`);
  }
});
