/**
 * Class initialization at first use, as an embedder sees it: without reinitializeClasses(), which every
 * replay scenario calls first. The modules below register when this file loads; a class marked $lazyInit
 * must still be uninitialized afterwards, so a public static set after loading and before the first use is
 * what its static initializer reads. The expected values are the original's, recorded in
 * oracle/golden/subject.json ("VersionHandler, auditor: first use by getJarVersion", "... set after first
 * use") and oracle/golden/navdm.json ("ADLTOC reads DebugIndicator.ON at first use").
 *
 * The tests run in order and share the module state, as one embedding program would. The first runs
 * before anything resets the registry; the per-method tests reset it to stand for a fresh class loader.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { AuditorIndicator } from "../src/org/adl/testsuite/util/AuditorIndicator.ts";
import { VersionHandler } from "../src/org/adl/testsuite/util/VersionHandler.ts";
import { DebugIndicator } from "../src/org/adl/util/debug/DebugIndicator.ts";
import { ADLTOC } from "../src/org/adl/sequencer/ADLTOC.ts";
import { setSystemOut, setSystemProperty } from "../src/java/system.ts";
import { reinitializeClasses } from "../src/java/classes.ts";
import { JavaTimeZone } from "../src/java/TimeZone.ts";
import { DateTimeZone, ISOChronology } from "../src/org/joda/time/cycle.ts";

test("VersionHandler reads AuditorIndicator.ON at its first use, not when its module loads", () => {
  AuditorIndicator.ON = true;
  assert.equal(VersionHandler.getJarVersion(), "Auditor Test");
  AuditorIndicator.ON = false;
  assert.equal(VersionHandler.getJarVersion(), "Auditor Test");
});

// Joda's DateTimeZone takes its default zone from user.timezone in its static initializer, which runs once.
// The values are the original's: oracle/golden/joda-zone.json, "default zone: Europe/London" (getID gives
// "Europe/London") and "default zone: Asia/Tokyo" ("Asia/Tokyo"). An embedder sets the property after the
// modules load, so loading the Joda cycle must not run the initializer, and a second value set after the
// first use must not change the default.
test("DateTimeZone reads user.timezone at its first use, not when its module loads", () => {
  setSystemProperty("user.timezone", "Europe/London");
  assert.equal(DateTimeZone.getDefault()!.getID(), "Europe/London");
  setSystemProperty("user.timezone", "Asia/Tokyo");
  assert.equal(DateTimeZone.getDefault()!.getID(), "Europe/London");
});

// Each static member of DateTimeZone that initializes the class, and one first use through another class
// (ISOChronology.getInstance() asks DateTimeZone for the default zone), after a fresh class loader.
const ZONE_FIRST_USES: [string, () => unknown][] = [
  ["the UTC field", () => DateTimeZone.UTC],
  ["getDefault", () => DateTimeZone.getDefault()],
  ["forID", () => DateTimeZone.forID("UTC")],
  ["forOffsetMillis", () => DateTimeZone.forOffsetMillis(0)],
  ["forTimeZone", () => DateTimeZone.forTimeZone(JavaTimeZone.getDefault())],
  ["ISOChronology.getInstance", () => ISOChronology.getInstance$()],
];
for (const [name, use] of ZONE_FIRST_USES) {
  test(`DateTimeZone first used by ${name} reads user.timezone then`, () => {
    reinitializeClasses();
    setSystemProperty("user.timezone", "Europe/London");
    use();
    setSystemProperty("user.timezone", "Asia/Tokyo");
    assert.equal(DateTimeZone.getDefault()!.getID(), "Europe/London");
  });
}

// Each static method and new$ as the first use, called directly as other translated code would call it
// (the replay cannot show this: it initializes a class as soon as a step names it, as the oracle's
// Class.forName(name, true, loader) does). reinitializeClasses() stands for a fresh class loader. If the
// method did not initialize the class, the later getJarVersion would, with ON already false. The sequence
// is the one recorded in oracle/golden/subject.json as "VersionHandler, auditor: first use by <method>"
// and "... by new".
const FIRST_USES: [string, () => unknown][] = [
  ["getSCORMVersion", () => VersionHandler.getSCORMVersion()],
  ["getTestsuiteVersion", () => VersionHandler.getTestsuiteVersion()],
  ["getTestsuiteDirectory", () => VersionHandler.getTestsuiteDirectory()],
  ["getJarVersion", () => VersionHandler.getJarVersion()],
  ["getCertStmt", () => VersionHandler.getCertStmt()],
  ["getCertStmtUtil", () => VersionHandler.getCertStmtUtil()],
  ["new", () => VersionHandler.new$()],
];
for (const [name, use] of FIRST_USES) {
  test(`VersionHandler first used by ${name} reads AuditorIndicator.ON then`, () => {
    reinitializeClasses();
    AuditorIndicator.ON = true;
    use();
    AuditorIndicator.ON = false;
    assert.equal(VersionHandler.getJarVersion(), "Auditor Test");
  });
}

test("ADLTOC reads DebugIndicator.ON at its first use, not when its module loads", () => {
  DebugIndicator.ON = true;
  const toc = ADLTOC.new$();
  DebugIndicator.ON = false;
  let out = "";
  setSystemOut((text) => (out += text));
  toc.dumpState();
  setSystemOut(() => {});
  assert.match(out, /^ {2}:: ADLTOC {7}--> BEGIN - dumpState/);
});
