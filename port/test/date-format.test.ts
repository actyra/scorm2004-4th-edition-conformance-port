/**
 * SimpleDateFormat and the zone offsets behind it, beyond the jdk-oracle "format" cases (test/jdk-shim.test.ts):
 * - src/java/ZoneOffsets.ts is what scripts/gen-zone-offsets.ts renders now from oracle/jdk-zone-rules.json;
 * - the record's segments are well formed (increasing starts, the range's start first, each offset a change);
 * - what the port does not carry is refused loudly, never formatted some other way;
 * - the formatter keeps the zone it was made in, as Java's keeps its calendar's.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { OUT, render } from "../scripts/gen-zone-offsets.ts";
import { ZONE_OFFSETS, ZONE_RANGE_END, ZONE_RANGE_START } from "../src/java/ZoneOffsets.ts";
import { JavaSimpleDateFormat } from "../src/java/SimpleDateFormat.ts";
import { JavaTimeZone } from "../src/java/TimeZone.ts";
import { JavaDate } from "../src/java/Date.ts";
import { setSystemProperty } from "../src/java/system.ts";

/** Runs f with the default zone derived from user.timezone = zone, as a fresh JVM started in it would. */
function inZone<T>(zone: string, f: () => T): T {
  setSystemProperty("user.timezone", zone);
  JavaTimeZone.setDefault(null);
  try {
    return f();
  } finally {
    setSystemProperty("user.timezone", "America/New_York");
    JavaTimeZone.setDefault(null);
  }
}

const ADL = "yyyy-MM-dd_kk.mm.ssS";

test("src/java/ZoneOffsets.ts is what scripts/gen-zone-offsets.ts renders from the record", () => {
  assert.equal(readFileSync(OUT, "utf8"), render());
});

test("each zone's segments start at the range's start, increase, and each changes the offset", () => {
  // Every zone Java 8 knows: the ids another oracle recorded (oracle/jdk-zones.json).
  const ids = (JSON.parse(readFileSync(new URL("../oracle/jdk-zones.json", import.meta.url), "utf8")) as { zones: [string, string][] }).zones.map((z) => z[0]);
  assert.deepEqual([...ZONE_OFFSETS.keys()].sort(), ids.sort());
  for (const [id, segs] of ZONE_OFFSETS) {
    assert.equal(segs[0][0], ZONE_RANGE_START, id);
    for (let i = 1; i < segs.length; i++) {
      assert.ok(segs[i][0] > segs[i - 1][0], `${id} #${i}: starts increase`);
      assert.ok(segs[i][0] < ZONE_RANGE_END, `${id} #${i}: inside the range`);
      assert.notEqual(segs[i][1], segs[i - 1][1], `${id} #${i}: changes the offset`);
    }
  }
});

test("SimpleDateFormat refuses pattern letters, quotes and month names it does not carry", () => {
  // "'-' kk" and "''": only the quote is refused there; "'at'" would be refused for its letter a anyway.
  for (const p of ["yyyy-MM-dd HH:mm", "EEE", "a", "z", "MMM", "MMMM", "'at' kk", "'-' kk", "''", "G"]) {
    assert.throws(() => inZone("America/New_York", () => JavaSimpleDateFormat.new$S(p)), /is not supported by the port/, p);
  }
});

test("TimeZone.getOffset refuses zones Java 8 does not know and instants outside 1970 to 2100", () => {
  assert.throws(() => inZone("Not/AZone", () => JavaSimpleDateFormat.new$S(ADL).format(JavaDate.new$J(0n))), /not supported by the port for Not\/AZone/);
  assert.throws(() => inZone("America/New_York", () => JavaSimpleDateFormat.new$S(ADL).format(JavaDate.new$J(-1n))), /from 1970 to 2100 only/);
  assert.throws(() => inZone("America/New_York", () => JavaSimpleDateFormat.new$S(ADL).format(JavaDate.new$J(BigInt(ZONE_RANGE_END)))), /from 1970 to 2100 only/);
  assert.equal(inZone("America/New_York", () => JavaSimpleDateFormat.new$S(ADL).format(JavaDate.new$J(BigInt(ZONE_RANGE_END - 1)))), "2099-12-31_18.59.59999"); // Java 8: jdk-golden case 42851
});

test("a formatter keeps the zone it was made in when the default changes later", () => {
  const f = inZone("Asia/Kolkata", () => JavaSimpleDateFormat.new$S(ADL));
  assert.equal(inZone("America/New_York", () => f.format(JavaDate.new$J(0n))), "1970-01-01_05.30.000");
});
