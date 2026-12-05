/**
 * oracle/golden/joda-zone.json: the original Joda-Time 1.1's DateTimeZone, recorded ahead of its
 * translation (oracle/scenarios/joda-zone.ts). Until the zone classes are translated nothing replays it;
 * this file checks that the golden is the one the scenario file gives, that every step calls a member the
 * slice reaches (so the translation can replay all of it), and pins the facts the translation must
 * reproduce, as found in the recording.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { Scenario } from "../oracle/scenarios/messages.ts";
import type { StepRecord } from "./lib/call-replay.ts";
import type { Slice } from "../scripts/joda-slice.ts";

const load = <T>(rel: string): T => JSON.parse(readFileSync(new URL(rel, import.meta.url), "utf8")) as T;
const scenarios = load<Scenario[]>("../oracle/scenarios/joda-zone.json");
const golden = load<{ scenarios: { name: string; results: StepRecord[] }[] }>("../oracle/golden/joda-zone.json");
const slice = load<Slice>("../ledger/joda-slice.json");

test("golden matches the scenario file", () => {
  assert.deepEqual(
    golden.scenarios.map((s) => [s.name, s.results.length]),
    scenarios.map((s) => [s.name, s.steps.length]),
  );
});

test("every step calls a DateTimeZone member the slice reaches", () => {
  const members = new Set(slice.classes["org.joda.time.DateTimeZone"].members);
  for (const sc of scenarios) {
    for (const s of sc.steps) {
      assert.ok(s.static === undefined || s.static === "org.joda.time.DateTimeZone", `${sc.name}: ${s.static}`);
      assert.ok(members.has(`${s.method}${s.desc}`), `${sc.name}: ${s.method}${s.desc} is not reached`);
    }
  }
});

const byName = (name: string) => golden.scenarios.find((s) => s.name === name)!.results;

test("recorded: the default zone each user.timezone gives", () => {
  const want: Record<string, [string, string]> = {
    "default zone: pinned (none set)": ["org.joda.time.tz.CachedDateTimeZone", "America/New_York"],
    "default zone: UTC": ["org.joda.time.tz.FixedDateTimeZone", "UTC"],
    // A JDK id Joda 1.1's 2005 data does not have. DateTimeZone's initializer: forID throws; forTimeZone
    // finds no converted id and no zone for the id, then reads the JDK zone's display name ("India Standard
    // Time" in the pinned en_US locale), which is not a GMT+/GMT- offset, and throws; the default is UTC.
    "default zone: Asia/Kolkata": ["org.joda.time.tz.FixedDateTimeZone", "UTC"],
    "default zone: Asia/Calcutta": ["org.joda.time.tz.CachedDateTimeZone", "Asia/Calcutta"],
    "default zone: Asia/Tokyo": ["org.joda.time.tz.DateTimeZoneBuilder$PrecalculatedZone", "Asia/Tokyo"],
    "default zone: GMT": ["org.joda.time.tz.FixedDateTimeZone", "Etc/GMT"],
    "default zone: EST": ["org.joda.time.tz.CachedDateTimeZone", "America/Indianapolis"],
  };
  for (const [name, [cls, id]] of Object.entries(want)) {
    const r = byName(name);
    assert.deepEqual(r[0].ret, { obj: cls, str: "<joda>" }, name);
    assert.equal(r[1].ret, id, name);
  }
});

test("recorded: forID looks ids up without regard to case, and parses offsets strictly", () => {
  const sc = scenarios.find((s) => s.name === "DateTimeZone.forID")!;
  const r = byName("DateTimeZone.forID");
  const idFor = (arg: string | null): unknown => {
    const i = sc.steps.findIndex((s) => s.method === "forID" && s.args![0] === arg);
    return r[i].thr ?? r[i + 1].ret;
  };
  // ZoneInfoProvider keeps its map in a TreeMap ordered by String.CASE_INSENSITIVE_ORDER.
  assert.equal(idFor("america/new_york"), "America/New_York");
  assert.equal(idFor("utc"), "UTC");
  assert.equal(idFor("+05:30:15.250"), "+05:30:15.250");
  assert.equal(idFor("-00:00"), "UTC");
  assert.equal(idFor("+5"), 'java.lang.IllegalArgumentException: Invalid format: "+5" is malformed at "5"');
  assert.equal(idFor("+24:00"), 'java.lang.IllegalArgumentException: Invalid format: "+24:00" is malformed at "24:00"');
  assert.equal(idFor("Asia/Kolkata"), "java.lang.IllegalArgumentException: The datetime zone id is not recognised: Asia/Kolkata");
});

test("recorded: New York's 2005 transitions as getOffsetFromLocal sees them", () => {
  const sc = scenarios.find((s) => s.name === "getOffsetFromLocal: America/New_York")!;
  const r = byName("getOffsetFromLocal: America/New_York");
  const at = (millis: number): unknown => r[sc.steps.findIndex((s) => s.args?.[0] === millis)].ret;
  const H = 3600000;
  assert.equal(at(Date.UTC(2005, 3, 3, 1, 59)), -5 * H);
  assert.equal(at(Date.UTC(2005, 3, 3, 2, 30)), -4 * H); // in the gap: the later offset
  assert.equal(at(Date.UTC(2005, 9, 30, 1, 30)), -4 * H); // in the overlap: the earlier offset
  assert.equal(at(Date.UTC(2005, 9, 30, 2, 0)), -5 * H);
});
