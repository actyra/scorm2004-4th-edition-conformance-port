/**
 * The port's java.util.TimeZone (src/java/TimeZone.ts) and its generated display-name table.
 *
 * - The table is what scripts/jdk-zone-names.ts derives now from the recorded runtime (oracle/jdk-zones.json)
 *   and the carried ZoneInfoMap: a stale table, or one edited by hand, fails here.
 * - Every name in it is the runtime's, and its ids are exactly the runtime ids Joda cannot resolve: not
 *   "UTC", not in getConvertedId's table, not in ZoneInfoMap (case-insensitively). Two ids of each kind
 *   Joda does resolve are checked to be absent, so the filter is seen to exclude.
 * - The default zone as Java 8 keeps it (src/java/TimeZone.ts): user.timezone starts "", the first read
 *   takes the property or, when it is empty or unset, the host's zone, keeps it and writes its id back; a
 *   Calendar constructor is such a read.
 * - getDisplayName answers for a table id and a custom id, and refuses an id Joda resolves.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CONVERTED_IDS, OUT, jodaIds, render, unresolved } from "../scripts/jdk-zone-names.ts";
import { JDK_ZONE_NAMES } from "../src/java/TimeZoneNames.ts";
import { JavaTimeZone, setHostZone } from "../src/java/TimeZone.ts";
import { System, setSystemProperty } from "../src/java/system.ts";
import { JavaGregorianCalendar } from "../src/java/calendar.ts";

const recorded = JSON.parse(readFileSync(new URL("../oracle/jdk-zones.json", import.meta.url), "utf8")) as { jvm: string; zones: [string, string][] };

test("the generated table is current", () => {
  assert.equal(readFileSync(OUT, "utf8"), render());
});

test("the table holds the runtime's names of exactly the ids Joda cannot resolve", () => {
  const names = new Map(recorded.zones);
  const joda = new Set(jodaIds().map((s) => s.toLowerCase()));
  for (const [id, name] of JDK_ZONE_NAMES) {
    assert.equal(name, names.get(id), id);
    assert.notEqual(id, "UTC");
    assert.ok(!CONVERTED_IDS.includes(id), id);
    assert.ok(!joda.has(id.toLowerCase()), id);
  }
  assert.equal(JDK_ZONE_NAMES.size, unresolved().length);
  for (const id of ["America/New_York", "Etc/GMT+1", "EST", "PST", "UTC"]) assert.ok(!JDK_ZONE_NAMES.has(id), id);
  assert.ok(JDK_ZONE_NAMES.has("Asia/Famagusta"));
});

// Read before any test runs: the property as the port starts, which is how Java 8 starts
// (oracle/probes/TzProbe.java prints "[]" before the first TimeZone.getDefault()).
const startingProperty = System.getProperty("user.timezone");

/** A default zone derived afresh: user.timezone set to `property`, the host's zone `host`, nothing kept. */
function deriveWith(property: string | null, host: string | null): JavaTimeZone {
  setSystemProperty("user.timezone", property);
  setHostZone(host);
  JavaTimeZone.setDefault(null);
  return JavaTimeZone.getDefault();
}

test("user.timezone starts empty, as in Java 8, and nothing derives the default zone before the first read", () => {
  assert.equal(startingProperty, "");
  // No host zone and an empty property: the first read cannot derive a zone.
  assert.throws(() => JavaTimeZone.getDefault(), /user.timezone is empty and the host has not supplied its zone/);
  assert.equal(System.getProperty("user.timezone"), "", "a refused read writes nothing");
});

test("the default zone is derived lazily, as Java 8's TimeZone.setDefaultZone derives it", () => {
  try {
    // The property, when set, wins over the host's zone, and is left as it is.
    assert.equal(deriveWith("Asia/Tokyo", "UTC").getID(), "Asia/Tokyo");
    assert.equal(System.getProperty("user.timezone"), "Asia/Tokyo");
    // Empty or unset: the host's zone, written back to the property.
    assert.equal(deriveWith("", "UTC").getID(), "UTC");
    assert.equal(System.getProperty("user.timezone"), "UTC");
    assert.equal(deriveWith(null, "Europe/London").getID(), "Europe/London");
    assert.equal(System.getProperty("user.timezone"), "Europe/London");
    // Kept: a later property or host zone does not change it, until setDefault(null).
    setSystemProperty("user.timezone", "Asia/Tokyo");
    setHostZone("America/Sao_Paulo");
    assert.equal(JavaTimeZone.getDefault().getID(), "Europe/London");
    // getDefault returns a fresh clone; getDefaultRef the kept zone itself.
    assert.notEqual(JavaTimeZone.getDefault(), JavaTimeZone.getDefault());
    assert.equal(JavaTimeZone.getDefaultRef(), JavaTimeZone.getDefaultRef());
    // setDefault(zone) keeps that zone and does not write the property.
    const london = JavaTimeZone.getDefault();
    JavaTimeZone.setDefault(null);
    setSystemProperty("user.timezone", "");
    JavaTimeZone.setDefault(london);
    assert.equal(JavaTimeZone.getDefault().getID(), "Europe/London");
    assert.equal(System.getProperty("user.timezone"), "");
    // A Calendar constructor reads the default zone: with nothing kept, it derives and writes it.
    deriveWith("", "Asia/Kolkata");
    JavaTimeZone.setDefault(null);
    setSystemProperty("user.timezone", "");
    new JavaGregorianCalendar(2005, 0, 1);
    assert.equal(System.getProperty("user.timezone"), "Asia/Kolkata");
  } finally {
    setHostZone(null);
    JavaTimeZone.setDefault(null);
    setSystemProperty("user.timezone", "");
  }
});

test("getDisplayName answers only what Joda asks", () => {
  try {
    const tz = deriveWith("Asia/Famagusta", null);
    assert.equal(tz.getID(), "Asia/Famagusta");
    assert.equal(tz.getDisplayName(), "GMT+02:00");
    assert.equal(deriveWith("GMT-03:30", null).getDisplayName(), "GMT-03:30");
    assert.throws(() => deriveWith("GMT-00:00", null).getDisplayName(), /not supported by the port for GMT-00:00/);
    assert.equal(deriveWith("GMT+00:01", null).getDisplayName(), "GMT+00:01");
    assert.throws(() => deriveWith("GMT+5:30", null).getDisplayName(), /not supported by the port for GMT\+5:30/);
    assert.throws(() => deriveWith("America/New_York", null).getDisplayName(), /not supported by the port/);
  } finally {
    JavaTimeZone.setDefault(null);
    setSystemProperty("user.timezone", "");
  }
});
