/**
 * The Joda slice gate (scripts/joda-slice.ts, docs/design/joda-slice.md):
 *  - ledger/joda-slice.json is what the RTA over the original jar gives;
 *  - every org.joda class the original loaded while running (oracle/joda-loaded.json, recorded by
 *    scripts/joda-loaded.ts on Java 8 in five default zones) is in the slice, so the analysis did not miss
 *    code that runs;
 *  - the instruction decoder the analysis rests on (scripts/lib/bytecode.ts) reads every method of every
 *    original jar to its exact end, and each constant-pool operand names the kind of constant its opcode
 *    takes.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { buildSlice, serializeSlice, SLICE_PATH, JODA_JAR } from "../scripts/joda-slice.ts";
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
