/**
 * Call scenarios for Joda-Time's DateTimeZone (the first closure of the Joda slice: initializing
 * DateTimeZone loads it and the org.joda.time.tz classes, 13 in all, measured with -verbose:class), for
 * oracle/call-oracle.js.
 *
 *   node --experimental-strip-types oracle/scenarios/joda-zone.ts > oracle/scenarios/joda-zone.json
 *   npm run oracle -- call oracle/scenarios/joda-zone.json oracle/golden/joda-zone.json
 *
 * Every step calls a member the slice reaches (ledger/joda-slice.json), so the translated slice can replay
 * all of them: getDefault, forID, forOffsetMillis, getID, toString, hashCode and getOffsetFromLocal (which
 * dispatches to the zone class's getOffset). Joda objects are recorded as {"obj", "str": "<joda>"}; their
 * state is read with getID and getOffsetFromLocal.
 *
 * - Default zone: one scenario per zone, each in a fresh class loader, so DateTimeZone's initializer runs
 *   with that user.timezone. Asia/Kolkata is a JDK id that Joda 1.1's 2005 data does not have.
 * - forID: ids in the data, links, fixed offsets in the forms parseOffset reads, and ids it refuses.
 * - getOffsetFromLocal: local wall times as millis, around the 2005 transitions of America/New_York (a
 *   gap at 02:30 on April 3, an overlap at 01:30 on October 30), Europe/London, Australia/Lord_Howe (a
 *   30-minute shift) and America/Sao_Paulo (southern hemisphere), before 1970, and far past the data's
 *   precalculated transitions, where the zone's recurrence rules compute them.
 */
import type { Scenario, Step } from "./messages.ts";

const DTZ = "org.joda.time.DateTimeZone";
const ZD = "Lorg/joda/time/DateTimeZone;";
const S = "Ljava/lang/String;";

let seq = 0;
const fresh = (p: string): string => `${p}${seq++}`;

const forID = (id: string | null, as: string): Step => ({ static: DTZ, method: "forID", desc: `(${S})${ZD}`, args: [id], as });
const getID = (z: string): Step => ({ call: z, method: "getID", desc: `()${S}`, args: [] });
const toStr = (z: string): Step => ({ call: z, method: "toString", desc: `()${S}`, args: [] });
const hash = (z: string): Step => ({ call: z, method: "hashCode", desc: "()I", args: [] });
const fromLocal = (z: string, millis: number): Step => ({ call: z, method: "getOffsetFromLocal", desc: "(J)I", args: [millis] });

/** Local wall time as the millis Joda's local fields give: the same fields read as UTC. */
const local = (y: number, mo: number, d: number, h = 0, mi = 0): number => Date.UTC(y, mo - 1, d, h, mi);

const scenarios: Scenario[] = [];

// --- Default zone, one fresh loader per zone.
const DEFAULT_ZONES = [undefined, "UTC", "America/New_York", "Europe/London", "Asia/Tokyo", "Asia/Kolkata", "Asia/Calcutta", "Australia/Lord_Howe", "America/Sao_Paulo", "GMT", "Etc/GMT+5", "EST", "PST8PDT"];
for (const zone of DEFAULT_ZONES) {
  const z = fresh("d");
  const steps: Step[] = [{ static: DTZ, method: "getDefault", desc: `()${ZD}`, args: [], as: z }, getID(z), toStr(z), hash(z), fromLocal(z, local(2005, 7, 4, 12))];
  scenarios.push(zone === undefined ? { name: "default zone: pinned (none set)", steps } : { name: `default zone: ${zone}`, zone, steps });
}

// --- forID.
{
  const steps: Step[] = [];
  const ids: (string | null)[] = [
    null, "UTC", "America/New_York", "US/Eastern", "Europe/London", "Asia/Calcutta", "Asia/Kolkata", "Australia/Lord_Howe",
    "America/Sao_Paulo", "GMT", "Etc/GMT+5", "EST", "EST5EDT", "Mars/Olympus_Mons", "", "utc", "america/new_york",
    "+05:30", "-08:00", "+00:00", "-00:00", "+5", "+05", "-0800", "+14:00", "-12:00", "+23:59", "+24:00", "+05:30:15", "+05:30:15.250", "05:30", "+", "+x",
  ];
  for (const id of ids) {
    const z = fresh("z");
    steps.push(forID(id, z), getID(z), hash(z));
  }
  scenarios.push({ name: "DateTimeZone.forID", steps });
}

// --- forOffsetMillis.
{
  const steps: Step[] = [];
  for (const ms of [0, 1, -1, 19800000, -28800000, 3600000, 86399999, -86399999, 86400000, 45296789]) {
    const z = fresh("o");
    steps.push({ static: DTZ, method: "forOffsetMillis", desc: `(I)${ZD}`, args: [ms], as: z }, getID(z), fromLocal(z, local(2005, 1, 1)));
  }
  scenarios.push({ name: "DateTimeZone.forOffsetMillis", steps });
}

// --- getOffsetFromLocal.
const TIMES: Record<string, number[]> = {
  "America/New_York": [
    local(2005, 4, 3, 1, 59), local(2005, 4, 3, 2, 0), local(2005, 4, 3, 2, 30), local(2005, 4, 3, 3, 0),
    local(2005, 10, 30, 0, 59), local(2005, 10, 30, 1, 0), local(2005, 10, 30, 1, 30), local(2005, 10, 30, 2, 0),
    local(1970, 1, 1), local(1969, 12, 31, 23, 59), local(1900, 6, 1), local(1883, 11, 18, 12), local(2038, 1, 19, 3, 14),
    local(2100, 7, 1), local(2100, 3, 14, 2, 30), local(2400, 11, 7, 1, 30), local(1, 1, 1),
  ],
  "Europe/London": [local(2005, 3, 27, 0, 59), local(2005, 3, 27, 1, 30), local(2005, 10, 30, 1, 30), local(1970, 6, 1), local(2100, 7, 1)],
  "Australia/Lord_Howe": [local(2005, 3, 27, 1, 45), local(2005, 3, 27, 2, 15), local(2005, 10, 30, 2, 15), local(2100, 1, 1)],
  "America/Sao_Paulo": [local(2005, 2, 19, 23, 30), local(2005, 10, 16, 0, 30), local(2005, 7, 1), local(2100, 1, 1)],
  UTC: [local(2005, 7, 4), local(-1000, 1, 1)],
};
for (const [id, times] of Object.entries(TIMES)) {
  const z = fresh("t");
  scenarios.push({ name: `getOffsetFromLocal: ${id}`, steps: [forID(id, z), ...times.map((t) => fromLocal(z, t))] });
}

process.stdout.write(JSON.stringify(scenarios, null, 1) + "\n");
