/**
 * Catch clauses against the class files. A decompiler can leave out a handler, typically javac's
 * `catch (X e) { throw e; }`; CFR did so in seven methods of RequestToken and DMRequest. This test reads
 * every translated method's exception table (scripts/lib/classfile.ts) and requires the same caught
 * classes in the translation, so a missing, extra or wrong-class handler fails naming the method.
 *
 * It compares classes only. It does not see protected ranges or jumps: a handler around the wrong
 * statements, or a dropped `goto` like the one CFR lost in RequestToken(String, boolean) (found by the
 * replay), passes here. Those are left to the replay and to reading CFR beside Vineflower and javap
 * (translation-conventions.md section 1).
 *
 * What is compared:
 *
 *   class file: one entry per distinct handler offset with a catch type (a clause javac split around a
 *               jump has several table entries with one handler, and counts once);
 *   translation: the class names in `caught($e, "X")` and `isJava($e, "X")` between the method's
 *               `@port` tag and the next tag in the file.
 *
 * The two must be equal as multisets of simple names. "any" entries (finally, synchronized) are not
 * compared here.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { readZipSync } from "../scripts/lib/zip.ts";
import { parseClass } from "../scripts/lib/classfile.ts";
import { SUITE } from "../ledger/generate.ts";
import { PORT_ROOT, loadLedger, measure } from "../ledger/check.ts";

const TAG = /@port\s+(java:[^#\s]+)#(\S+)/;
const CATCH = /\b(?:caught|isJava)\(\s*\$?\w+\s*,\s*"([A-Za-z_$][\w$.]*)"\s*\)/g;

/** Method key ("name(desc)") -> caught simple class names, for each tagged method of a unit's file. */
function translatedCatches(file: string, unit: string): Map<string, string[]> {
  const out = new Map<string, string[]>();
  let key: string | null = null;
  for (const line of readFileSync(join(PORT_ROOT, file), "utf8").split(/\r?\n/)) {
    const m = TAG.exec(line);
    if (m) {
      key = m[1] === unit && m[2].includes("(") ? m[2] : null;
      if (key !== null && !out.has(key)) out.set(key, []);
      continue;
    }
    if (key === null) continue;
    for (const c of line.matchAll(CATCH)) out.get(key)!.push(c[1].slice(c[1].lastIndexOf(".") + 1));
  }
  return out;
}

const sorted = (a: string[]): string[] => [...a].sort();

test("every translated method catches what its class file's exception table catches", () => {
  const ledger = loadLedger();
  const started = measure(ledger).unitsStarted;
  const byId = new Map(ledger.units.map((u) => [u.id, u]));
  const problems: string[] = [];
  let methods = 0;
  let withHandlers = 0;
  const byJar = new Map<string, string[]>();
  for (const id of started.keys()) {
    const u = byId.get(id);
    if (u?.kind !== "java-class") continue;
    const jar = u.locations[0];
    if (!byJar.has(jar)) byJar.set(jar, []);
    byJar.get(jar)!.push(id);
  }
  for (const [jar, ids] of byJar) {
    const want = new Set(ids.map((id) => id.slice("java:".length).replace(/\./g, "/") + ".class"));
    const entries = new Map(readZipSync(readFileSync(join(SUITE, "lib", jar)), (n) => want.has(n)).map((e) => [e.name, e.data]));
    for (const id of ids) {
      const bytes = entries.get(id.slice("java:".length).replace(/\./g, "/") + ".class");
      assert.ok(bytes, `${jar}: no class for ${id}`);
      const ts = translatedCatches(started.get(id)!, id);
      // A library slice translates only its listed members; ADL units list every method.
      const memberKeys = new Set(byId.get(id)!.members.map((mm) => mm.key));
      for (const m of parseClass(bytes).methods) {
        const key = `${m.name}${m.descriptor}`;
        if (!memberKeys.has(key)) continue;
        const byHandler = new Map<number, string>();
        for (const h of m.handlers) if (h.catchType !== null) byHandler.set(h.handlerPc, h.catchType.slice(h.catchType.lastIndexOf("/") + 1));
        const expected = sorted([...byHandler.values()]);
        methods++;
        if (expected.length > 0) withHandlers++;
        const got = ts.get(key);
        if (got === undefined) {
          if (expected.length > 0 && !m.synthetic) problems.push(`${id}#${key}: catches ${expected.join(", ")} in the class file; no tagged translation`);
          continue;
        }
        if (JSON.stringify(sorted(got)) !== JSON.stringify(expected)) {
          problems.push(`${id}#${key}: class file [${expected.join(", ")}], translation [${sorted(got).join(", ")}]`);
        }
      }
    }
  }
  assert.ok(methods > 0 && withHandlers > 0, "no methods read");
  assert.equal(problems.length, 0, `${problems.length} method(s) differ:\n${problems.join("\n")}`);
});
