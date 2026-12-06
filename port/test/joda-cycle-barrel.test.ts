/**
 * The barrel of the Joda class cycle, src/org/joda/time/cycle.ts (scripts/joda-cycle-barrel.ts).
 *
 * - The file is what the generator gives from the slice now: a stale or hand-edited barrel fails here.
 * - Its order is checked edge by edge, independently of the generator's sort: for every class of the
 *   slice held by a barrel module, the module of its superclass, when that is another barrel module, is
 *   listed earlier. Every class of the cycle has its module listed, once.
 * - Every module in src/ and test/ imports a cycle class only through the barrel: a value or side-effect
 *   import of a member module from anywhere else would evaluate the cycle starting at that module, out of
 *   order (test/module-cycle.test.ts shows the failure). Type-only imports are erased, so they may name a
 *   member module.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { BARREL_PATH, cycleClasses, loadSlice, moduleOf, render } from "../scripts/joda-cycle-barrel.ts";

const slice = loadSlice();
const listed = [...readFileSync(BARREL_PATH, "utf8").matchAll(/^export \* from "\.\/(.+)\.ts";$/gm)].map((m) => m[1]);
const TIME = fileURLToPath(new URL("../src/org/joda/time/", import.meta.url));
const SRC = fileURLToPath(new URL("../src/", import.meta.url));

test("the barrel is what the generator gives", () => {
  assert.equal(readFileSync(BARREL_PATH, "utf8"), render(slice));
});

test("each module is listed once, after the modules of its classes' superclasses", () => {
  assert.equal(new Set(listed).size, listed.length, "no module listed twice");
  for (const c of cycleClasses(slice)) assert.ok(listed.includes(moduleOf(c)), `${c} has its module listed`);
  const pos = new Map(listed.map((m, i) => [m, i]));
  let edges = 0;
  for (const [c, k] of Object.entries(slice.classes)) {
    if (!c.startsWith("org.joda.time.") || !pos.has(moduleOf(c)) || k.super === null || !k.super.startsWith("org.joda.time.")) continue;
    const m = moduleOf(c);
    const s = moduleOf(k.super);
    if (s === m || !pos.has(s)) continue;
    edges++;
    assert.ok(pos.get(s)! < pos.get(m)!, `${s} (superclass of ${c}) comes before ${m}`);
  }
  assert.ok(edges > 30, `the superclass edges were checked (${edges})`);
  assert.ok(pos.get("chrono/BaseChronology")! < pos.get("DateTimeZone")!, "DateTimeZone$1 extends BaseChronology");
});

test("every class of the barrel with a static initializer is lazy, but the argued eager ones", async () => {
  // translation-conventions.md section 4: an eager class's initializer reads only its own module and
  // classes outside the cycle. The set is pinned, so a new eager class fails here until it is argued.
  const EAGER = ["org.joda.time.DateTimeFieldType", "org.joda.time.chrono.GJLocaleSymbols", "org.joda.time.field.MillisDurationField"];
  const barrel = (await import("../src/org/joda/time/cycle.ts")) as Record<string, unknown>;
  const eager: string[] = [];
  let lazy = 0;
  for (const v of Object.values(barrel)) {
    if (typeof v !== "function") continue;
    const c = v as { $javaName?: string; $lazyInit?: boolean; $clinit?: unknown };
    if (c.$javaName === undefined || !Object.prototype.hasOwnProperty.call(c, "$clinit")) continue;
    if (c.$lazyInit === true) lazy++;
    else eager.push(c.$javaName);
  }
  assert.deepEqual(eager.sort(), EAGER.slice().sort());
  // Every class of the cycle whose class file has a <clinit> has its $clinit; a class with one the class
  // file lacks (a reset of statics to their JVM defaults, as ISODateTimeFormat's) says so, and has no tag.
  const seen = new Set<string>();
  for (const v of Object.values(barrel)) {
    const c = v as { $javaName?: string };
    if (typeof v === "function" && c.$javaName !== undefined && Object.prototype.hasOwnProperty.call(v, "$clinit")) seen.add(c.$javaName);
  }
  const withClinit = [...cycleClasses(slice)].filter((c) => slice.classes[c].members.includes("<clinit>()V"));
  for (const c of withClinit) assert.ok(seen.has(c), `${c} has its $clinit`);
  const resets = [...seen].filter((c) => !withClinit.includes(c));
  for (const c of resets) {
    const text = readFileSync(join(TIME, `${moduleOf(c)}.ts`), "utf8");
    assert.ok(text.includes("No @port tag: the class file has no <clinit>."), `${c}'s $clinit says it is a reset`);
    assert.ok(!text.includes(`// @port java:${c}#<clinit>()V`), `${c}'s reset $clinit has no tag`);
  }
  assert.equal(lazy, seen.size - EAGER.length, "every other class with a $clinit is lazy");
  assert.ok(withClinit.length >= 11 && resets.length >= 1, `initializers checked (${withClinit.length} from the slice, ${resets.length} resets)`);
});

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? sources(join(dir, e.name)) : e.name.endsWith(".ts") ? [join(dir, e.name)] : []));
}

const TEST = fileURLToPath(new URL("./", import.meta.url));

test("outside the barrel, the cycle's modules are imported only through it, in src/ and in test/", () => {
  const members = new Set(listed);
  const barrel = relative(SRC, BARREL_PATH);
  let checked = 0;
  for (const file of [...sources(SRC), ...sources(TEST)]) {
    if (relative(SRC, file) === barrel) continue;
    const text = readFileSync(file, "utf8");
    // `import ... from "x";` (a type-only one excepted) and the side-effect form `import "x";`.
    const specs = [
      ...[...text.matchAll(/^import (type )?[^;]*? from "([^"]+)";/gm)].filter((m) => m[1] === undefined).map((m) => m[2]),
      ...[...text.matchAll(/^import "([^"]+)";/gm)].map((m) => m[1]),
    ];
    for (const spec of specs) {
      if (!spec.startsWith(".")) continue;
      checked++;
      const target = relative(TIME, join(file, "..", spec)).split(sep).join("/").replace(/\.ts$/, "");
      assert.ok(!members.has(target), `${relative(join(SRC, ".."), file)} imports the cycle module ${target} directly`);
    }
  }
  assert.ok(checked > 500, `relative imports were checked (${checked})`);
});
