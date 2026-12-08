/**
 * Call scenarios for the Joda cycle's core batch (phase1/joda-core): every zone of Joda 1.1's compiled
 * data, read the same way. joda-zones picks one zone of each kind; this file reads them all, so that each
 * tail zone's recurrences (DateTimeZoneBuilder$DSTZone, $Recurrence, $OfYear) compute past the last
 * precalculated transition with every rule the data holds. For oracle/call-oracle.js:
 *
 *   node --experimental-strip-types oracle/scenarios/joda-zones-all.ts > oracle/scenarios/joda-zones-all.json
 *   npm run oracle -- call oracle/scenarios/joda-zones-all.json oracle/golden/joda-zones-all.json
 *
 * Generated, not written: the zone ids are the carried zone files (src/resources/index.ts, the files under
 * org/joda/time/tz/data other than ZoneInfoMap: 406, test/tzdata.test.ts), and for each the same steps,
 * from fixed tables:
 *
 * - forID(id), then isFixed, and getOffset, getOffsetFromLocal and nextTransition at each instant of
 *   INSTANTS: Long.MIN_VALUE, the epoch and dates up to year 3000, days in the ISO year field's last year
 *   (292277023), where the recurrences' next year is out of range, and the last day before Long.MAX_VALUE.
 * - Walks of nextTransition: from each start in WALK_STARTS, WALK_STEPS calls, each from the instant the
 *   last returned (a ref), so the walk crosses from the precalculated transitions into the tail zone and
 *   alternates its start and end recurrences.
 *
 * One scenario per zone, so a mismatch names the zone.
 */
import { CARRIED } from "../../src/resources/index.ts";
import type { Scenario, Step } from "./messages.ts";

const DTZ = "org.joda.time.DateTimeZone";
const DTZ_D = "Lorg/joda/time/DateTimeZone;";
const S = "Ljava/lang/String;";
const PREFIX = "org/joda/time/tz/data/";

type Long = number | { long: string };
const MIN: Long = { long: "-9223372036854775808" };
const MAX: Long = { long: "9223372036854775807" };
const DAY = 86400000n;
const nearMax = (days: number): Long => ({ long: String(9223372036854775807n - BigInt(days) * DAY) });

// Days of 292277023, the ISO year field's maximum (ISOChronology in UTC, getDateTimeMillis), where a
// recurrence's next year is out of range: 1 January, 1 March, 1 June, 1 September, 1 November, 31 December.
const LAST_YEAR: Long[] = ["9223309818288000000", "9223309823385600000", "9223309831334400000", "9223309839283200000", "9223309844553600000", "9223309849737600000"].map((v) => ({ long: v }));

const INSTANTS: Long[] = [
  MIN, -62135596800000, -2208988800000, -1, 0, 946684800000, 1104537600000, 1136073600000, 1199145600000,
  1262304000000, 2147483647000, 4102444800000, 32503680000000, ...LAST_YEAR, nearMax(1), MAX,
];
// The last start is 365 days before 1 January of the last year.
const WALK_STARTS: Long[] = [0, 1104537600000, 1199145600000, 4102444800000, { long: "9223309786752000000" }];
const WALK_STEPS = 6;

const ids = [...CARRIED.keys()].filter((p) => p.startsWith(PREFIX) && p !== `${PREFIX}ZoneInfoMap`).map((p) => p.slice(PREFIX.length)).sort();

const scenarios: Scenario[] = ids.map((id) => {
  const steps: Step[] = [{ static: DTZ, method: "forID", desc: `(${S})${DTZ_D}`, args: [id], as: "z" }];
  steps.push({ call: "z", method: "isFixed", desc: "()Z", args: [] });
  for (const t of INSTANTS) {
    steps.push({ call: "z", method: "getOffset", desc: "(J)I", args: [t] });
    steps.push({ call: "z", method: "getOffsetFromLocal", desc: "(J)I", args: [t] });
    steps.push({ call: "z", method: "nextTransition", desc: "(J)J", args: [t] });
  }
  WALK_STARTS.forEach((start, w) => {
    let from: unknown = start;
    for (let i = 0; i < WALK_STEPS; i++) {
      const as = `w${w}_${i}`;
      steps.push({ call: "z", method: "nextTransition", desc: "(J)J", args: [from], as });
      steps.push({ call: "z", method: "getOffset", desc: "(J)I", args: [{ ref: as }] });
      from = { ref: as };
    }
  });
  return { name: `zone-${id}`, steps };
});

process.stdout.write(JSON.stringify(scenarios, null, 1) + "\n");
