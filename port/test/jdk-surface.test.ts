/**
 * The JDK-surface gate (scripts/jdk-surface.ts):
 *  - ledger/jdk-surface.json is what the original classes' constant pools give;
 *  - every member reference of a translated unit is listed in ledger/jdk-shims.json, with how it is
 *    ported and the evidence for it (a translated class may not quietly approximate a JDK call);
 *  - ledger/jdk-shims.json lists nothing ADL's code does not use;
 *  - the same holds for the translated classes of the Joda slice, whose JDK references are those of their
 *    reached methods (ledger/joda-slice.json, per class).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildSurface, loadShims, serializeSurface, SURFACE_PATH } from "../scripts/jdk-surface.ts";
import { loadLedger, measure } from "../ledger/check.ts";
import { SLICE_PATH, type Slice } from "../scripts/joda-slice.ts";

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

/** The JDK members the given Joda units' reached methods use that ledger/jdk-shims.json does not cover. */
function jodaShimGaps(ids: string[]): string[] {
  const problems: string[] = [];
  for (const id of ids) {
    for (const k of slice.classes[id.slice("java:".length)].jdkRefs) if (!(k in shims)) problems.push(`${id}: ${k}`);
  }
  return problems;
}

test("every JDK member a translated class of the Joda slice uses is covered in ledger/jdk-shims.json", () => {
  const ledger = loadLedger();
  const library = new Set(ledger.units.filter((u) => u.library !== undefined).map((u) => u.id));
  const started = [...measure(ledger).unitsStarted.keys()].filter((id) => library.has(id)).sort();
  const problems = jodaShimGaps(started);
  assert.equal(problems.length, 0, `not in ledger/jdk-shims.json:\n${problems.join("\n")}`);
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
