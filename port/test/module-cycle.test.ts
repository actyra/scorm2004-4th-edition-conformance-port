/**
 * How a dependency cycle of translated classes loads and initializes (translation-conventions.md,
 * "Classes in a dependency cycle"), shown on fixtures shaped like Joda's DateTimeZone and FixedDateTimeZone:
 * the superclass's static initializer reads user.timezone and constructs its own subclass. Joda's slice has
 * one such cycle of 66 classes (docs/design/joda-slice.md section 7).
 *
 * The rules it shows:
 *  - the cycle's classes are lazy ($lazyInit): initialized at first use, superclass first (JLS 12.4.2),
 *    once; a class's own $clinit only, never the one it inherits as a JavaScript static;
 *  - their modules, and code outside the cycle, import the cycle's classes from one barrel module that
 *    lists each class after its supertypes;
 *  - and what breaks without each rule: an eager initializer, direct imports, or entering the cycle
 *    through a member module all fail as the modules load.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { reinitializeClasses, classForName } from "../src/java/classes.ts";
import { setSystemProperty, System } from "../src/java/system.ts";
import { Zone, Fixed, Cached } from "./fixtures/cycle/index.ts";

test("a lazy class in a cycle is initialized at its first use, superclass first, once", () => {
  setSystemProperty("user.timezone", "Europe/Paris");
  reinitializeClasses();
  const before = Zone.clinitRuns;
  const f = Fixed.new$("x"); // the first use names the subclass: Zone is initialized first
  assert.equal(Zone.clinitRuns, before + 1, "Zone's initializer ran once");
  assert.equal(Fixed.zoneInitsSeen, before + 1, "Fixed's own initializer ran after Zone's");
  assert.equal(f.getID(), "x");
  assert.equal(Zone.getDefault().getID(), "Europe/Paris");
  assert.ok(Zone.UTC instanceof Fixed && Zone.UTC instanceof Zone);
  assert.equal(Zone.UTC.getID(), "UTC");
  Fixed.new$("y");
  Zone.getDefault();
  assert.equal(Zone.clinitRuns, before + 1, "later uses do not initialize again");
  assert.equal(classForName("fixture.cycle.Fixed"), Fixed);
});

test("a subclass without an initializer of its own does not run the one it inherits as a JavaScript static", () => {
  reinitializeClasses();
  const before = Zone.clinitRuns;
  assert.equal(Cached.new$("c").getID(), "c"); // first use: Zone is initialized (once), Cached has nothing to run
  assert.equal(Zone.clinitRuns, before + 1);
  Cached.new$("d");
  assert.equal(Zone.clinitRuns, before + 1);
});

test("statics are fixed at initialization; reinitializeClasses gives fresh ones that read the property again", () => {
  setSystemProperty("user.timezone", "Asia/Tokyo");
  reinitializeClasses();
  assert.equal(Zone.UTC.getID(), "UTC"); // first use through the static getter
  assert.equal(Zone.getDefault().getID(), "Asia/Tokyo");
  setSystemProperty("user.timezone", "America/Sao_Paulo");
  assert.equal(Zone.getDefault().getID(), "Asia/Tokyo", "the initializer read the property once");
  reinitializeClasses();
  assert.equal(Zone.getDefault().getID(), "America/Sao_Paulo");
  setSystemProperty("user.timezone", null);
  reinitializeClasses();
  assert.equal(Zone.getDefault(), Zone.UTC, "an unset property reads as null");
});

test("System.getProperty: line.separator, what the host set, and null for anything else", () => {
  assert.equal(System.getProperty("line.separator"), "\r\n");
  setSystemProperty("user.timezone", "UTC");
  assert.equal(System.getProperty("user.timezone"), "UTC");
  setSystemProperty("user.timezone", null);
  assert.equal(System.getProperty("user.timezone"), null);
  assert.equal(System.getProperty("java.version"), null);
});

test("without lazy initialization a cycle fails as it loads: the initializer reaches a class not yet defined", async () => {
  await assert.rejects(import("./fixtures/cycle-eager/index.ts"), (e: unknown) => e instanceof ReferenceError && /Fixed/.test(e.message));
});

test("without the barrel a cycle fails as it loads: extends meets a class not yet defined", async () => {
  await assert.rejects(import("./fixtures/cycle-direct/Zone.ts"), (e: unknown) => e instanceof ReferenceError && /Zone/.test(e.message));
});

/** Loads a module in a new Node process (a module graph of its own); returns its exit status and stderr. */
function loadAlone(rel: string): { status: number | null; stderr: string } {
  const href = pathToFileURL(fileURLToPath(new URL(rel, import.meta.url))).href;
  const r = spawnSync(process.execPath, ["--experimental-strip-types", "--no-warnings", "--input-type=module", "-e", `await import(${JSON.stringify(href)});`], { encoding: "utf8" });
  return { status: r.status, stderr: r.stderr };
}

test("code outside a cycle must enter it through the barrel: through a member module it fails", () => {
  const viaBarrel = loadAlone("./fixtures/cycle/index.ts");
  assert.equal(viaBarrel.status, 0, viaBarrel.stderr);
  const viaMember = loadAlone("./fixtures/cycle/Zone.ts");
  assert.notEqual(viaMember.status, 0);
  assert.match(viaMember.stderr, /ReferenceError: Cannot access 'Zone' before initialization/);
});
