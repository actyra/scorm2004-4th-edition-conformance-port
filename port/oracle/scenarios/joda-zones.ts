/**
 * Call scenarios for the Joda cycle's core batch (phase1/joda-core, docs/design/joda-slice.md section 15):
 * DateTimeZone and its zone data, the chronologies and the offset formatter. For oracle/call-oracle.js:
 *
 *   node --experimental-strip-types oracle/scenarios/joda-zones.ts > oracle/scenarios/joda-zones.json
 *   npm run oracle -- call oracle/scenarios/joda-zones.json oracle/golden/joda-zones.json
 *
 * Every step calls or reads a member the slice reaches (ledger/joda-slice.json).
 *
 * - smoke: DateTimeZone's static initializer under the pinned zone (America/New_York): UTC by forID and
 *   by the field, the default zone, its offsets on either side of a DST change, and the same zone object
 *   again from forID.
 * - forID: null (the default), "UTC", an unknown id, an id in another case (ZoneInfoProvider's map is a
 *   case-insensitive TreeMap whose value for a zone is its own id, so getZone recurses once), the same zone
 *   again (the SoftReference path), aliases asked for before and after their target loaded, and offset
 *   strings (parseOffset through the offset formatter; fixedOffsetZone's cache; zero offsets give UTC).
 * - forOffsetMillis: zero, both signs, sub-second, and the int extremes (printOffset negates the offset).
 * - zone-<id>: one zone of each kind the data holds (tests/tzdata.test.ts lists the counts): fixed (F),
 *   precalculated without a tail (P), cached precalculated without a tail (C), and cached with a tail zone
 *   whose recurrences use each OfYear mode (w, s, u), a day of week of zero, and advance on a day of month
 *   from the middle of the month. Each zone is read at instants from Long.MIN_VALUE to Long.MAX_VALUE: before
 *   its first transition, around DST changes, past its last precalculated transition (where the tail zone's
 *   recurrences compute the answer through ISOChronology), and far in the future.
 * - zone-equals: equals across zones of different ids and kinds (cached, precalculated, fixed), then against
 *   a second ZoneInfoProvider's zones: the same files read again give distinct objects with the same id,
 *   the only way equals gets past the id test into the transition arrays and the tail zones' recurrences
 *   (the default provider keeps one object per id, behind soft references that are never cleared).
 * - utc-provider: UTCProvider, built directly. DateTimeZone falls back to it only when the zone data fails
 *   to load, which the jar's data never does (test/tzdata.test.ts).
 * - default-<zone>: DateTimeZone's initializer under other default zones (scenario.zone): a JDK id Joda
 *   lacks whose display name is a GMT offset (forTimeZone parses it while cDefault is still null, through
 *   DateTimeZone$1), one whose display name is not (the initializer falls back to UTC), a custom id, ids
 *   getConvertedId maps, and ids Joda knows directly. user.timezone is the zone's id, as when something read
 *   the default zone before Joda's first use. default-EET is EET's run of this route.
 * - host-<zone>: the same zones and EET with user.timezone empty (scenario.userTimezone ""), as Java 8
 *   starts, so the default always comes through forTimeZone (src/java/TimeZone.ts). host-UTC runs
 *   forTimeZone's "UTC" arm. host-GMT and host-EET differ from default-GMT and default-EET: the two ids a
 *   Windows host can map to where the order changes Joda's default (oracle/probes/order-probe.js).
 */
import type { Scenario, Step } from "./messages.ts";

const DTZ = "org.joda.time.DateTimeZone";
const DTZ_D = "Lorg/joda/time/DateTimeZone;";
const S = "Ljava/lang/String;";
const O = "Ljava/lang/Object;";

type Long = number | { long: string };
const MIN: Long = { long: "-9223372036854775808" };
const MAX: Long = { long: "9223372036854775807" };

const forID = (id: string | null, as: string): Step => ({ static: DTZ, method: "forID", desc: `(${S})${DTZ_D}`, args: [id], as });
const forOffsetMillis = (ms: number, as: string): Step => ({ static: DTZ, method: "forOffsetMillis", desc: `(I)${DTZ_D}`, args: [ms], as });
const getDefault = (as: string): Step => ({ static: DTZ, method: "getDefault", desc: `()${DTZ_D}`, args: [], as });
const call = (z: string, method: string, desc: string, args: unknown[] = []): Step => ({ call: z, method, desc, args });
const getID = (z: string) => call(z, "getID", `()${S}`);
const offset = (z: string, t: Long) => call(z, "getOffset", "(J)I", [t]);
const next = (z: string, t: Long) => call(z, "nextTransition", "(J)J", [t]);
const fromLocal = (z: string, t: Long) => call(z, "getOffsetFromLocal", "(J)I", [t]);
const same = (a: string, b: string): Step => ({ same: [a, b] });

/** The identity of a zone: id, toString, hashCode, isFixed, equals with itself, with null and with UTC. */
function identity(z: string): Step[] {
  return [
    getID(z),
    call(z, "toString", `()${S}`),
    call(z, "hashCode", "()I"),
    call(z, "isFixed", "()Z"),
    call(z, "equals", `(${O})Z`, [{ ref: z }]),
    call(z, "equals", `(${O})Z`, [null]),
    call(z, "equals", `(${O})Z`, [{ ref: "utc" }]),
  ];
}

// Instants (ms since 1970 UTC). Around 2005's DST changes in America/New_York and Europe/London (inside the
// precalculated transitions of zones whose data ends later), and in 2010, 2100, 2500 and year 3000, past every
// zone's last precalculated transition, where a tail zone answers.
const INSTANTS: Long[] = [
  MIN,
  { long: "-9223372036854775807" },
  -62135596800000, // 0001-01-01
  -2208988800000, // 1900-01-01
  -1,
  0,
  1104537600000, // 2005-01-01
  1111885199999, // 2005-03-27 00:59:59.999Z, before London's spring change
  1111885200000,
  1112511599999, // 2005-04-03 06:59:59.999Z, before New York's spring change
  1112511600000,
  1130648399999, // 2005-10-30 04:59:59.999Z, before New York's fall change
  1130648400000,
  1262304000000, // 2010-01-01
  1277942400000, // 2010-07-01
  4102444800000, // 2100-01-01
  4118083200000, // 2100-07-01
  16725225600000, // 2500-01-01
  32503680000000, // 3000-01-01
  { long: "9223372036854775806" },
  MAX,
];

// Local instants for getOffsetFromLocal: inside New York's 2005 spring gap and fall overlap, and plain times.
const LOCALS: Long[] = [0, 1112495400000, 1112497200000, 1130630400000, 1130634000000, 4102444800000];

function zoneScenario(id: string): Scenario {
  const steps: Step[] = [forID("UTC", "utc"), forID(id, "z"), ...identity("z")];
  for (const t of INSTANTS) steps.push(offset("z", t), next("z", t));
  for (const t of LOCALS) steps.push(fromLocal("z", t));
  steps.push(forID(id, "again"), same("z", "again"));
  return { name: `zone-${id}`, steps };
}

const ZONES = [
  "Etc/GMT+1", // F
  "Africa/Abidjan", // P, two transitions
  "Africa/Accra", // C, no tail
  "Asia/Tehran", // C, no tail, transitions to 2037
  "America/New_York", // C, tail: w, last Sunday / first Sunday on or after the 1st with advance
  "Europe/London", // tail: u
  "Africa/Cairo", // tail: s, last Friday / last Thursday at 23:00
  "America/Havana", // tail: s with advance
  "Australia/Sydney", // tail: s, southern hemisphere
  "Asia/Baghdad", // tail: s, day of week zero
  "Asia/Damascus", // tail: w, day of week zero
  "America/Asuncion", // tail: w, advance from the 15th and the 8th
  "Africa/Windhoek", // tail: w, advance from the 1st
];

const OFFSET_IDS = [
  "+05:30", "-05:30", "+05:30", "+5", "+05", "+0530", "+05:30:15", "+05:30:15.5", "+05:30:15.123", "-00:00",
  "+00:00", "+00:00:00.001", "+24:00", "+23:59:59.999", "-23:59:59.999", "+05:3", "+", "-", "+ab:cd",
  "+05:30Z", "05:30",
];

const ZIP = "org.joda.time.tz.ZoneInfoProvider";
const UTCP = "org.joda.time.tz.UTCProvider";
const getZone = (p: string, id: string | null, as: string): Step => ({ call: p, method: "getZone", desc: `(${S})${DTZ_D}`, args: [id], as });
const eq = (a: string, b: string): Step => call(a, "equals", `(${O})Z`, [{ ref: b }]);

const scenarios: Scenario[] = [
  {
    name: "smoke",
    steps: [
      forID("UTC", "utc"),
      getID("utc"),
      { get: DTZ, field: "UTC", as: "utcField" },
      same("utc", "utcField"),
      getDefault("def"),
      getID("def"),
      offset("def", 1112511599999),
      offset("def", 1112511600000),
      forID("America/New_York", "ny"),
      same("def", "ny"),
    ],
  },
  {
    name: "forID",
    steps: [
      forID("UTC", "utc"),
      forID(null, "nul"),
      getDefault("def"),
      same("nul", "def"),
      forID("Mars/Olympus_Mons", "unknown"),
      forID("", "empty"),
      forID("america/new_york", "lower"),
      getID("lower"),
      forID("America/New_York", "ny"),
      same("lower", "ny"),
      forID("US/Pacific", "alias1"),
      getID("alias1"),
      forID("America/Los_Angeles", "la"),
      same("alias1", "la"),
      forID("Europe/Paris", "paris"),
      forID("Europe/Monaco", "monaco"),
      getID("monaco"),
      forID("US/Eastern", "alias2"),
      same("alias2", "ny"),
      forID("GMT", "gmt"),
      getID("gmt"),
      same("gmt", "utc"),
      forID("Etc/UTC", "etcutc"),
      getID("etcutc"),
      ...OFFSET_IDS.flatMap((id, i): Step[] => [forID(id, `o${i}`), getID(`o${i}`)]),
      same("o0", "o2"),
      same("o9", "utc"),
      same("o10", "utc"),
      ...identity("o0"),
      offset("o0", 0),
      next("o0", 0),
      fromLocal("o0", 0),
    ],
  },
  {
    name: "forOffsetMillis",
    steps: [
      forID("UTC", "utc"),
      ...[0, 19800000, -19800000, 1, -1, 1000, 86399999, -86399999, 86400000, 2147483647, -2147483648].flatMap((ms, i): Step[] => [forOffsetMillis(ms, `m${i}`), getID(`m${i}`)]),
      same("m0", "utc"),
      forID("+05:30", "o"),
      same("m1", "o"),
      forOffsetMillis(19800000, "again"),
      same("m1", "again"),
      ...identity("m1"),
      offset("m9", 0),
      offset("m10", 0),
    ],
  },
  ...ZONES.map(zoneScenario),
  {
    name: "zone-equals",
    steps: [
      forID("UTC", "utc"),
      forID("America/New_York", "ny"),
      forID("Europe/London", "london"),
      forID("Africa/Abidjan", "abidjan"),
      forID("Africa/Addis_Ababa", "addis"),
      forID("Africa/Accra", "accra"),
      forID("Etc/GMT+1", "gmt1"),
      forID("+05:30", "o"),
      // Zones of different ids, one of each pair of kinds.
      eq("ny", "london"),
      eq("ny", "abidjan"),
      eq("abidjan", "ny"),
      eq("abidjan", "addis"),
      eq("accra", "ny"),
      eq("gmt1", "o"),
      eq("gmt1", "ny"),
      eq("ny", "gmt1"),
      // A second provider reads each zone file again: distinct objects with the same id.
      { new: ZIP, desc: `(${S})V`, args: ["org/joda/time/tz/data"], as: "p2" },
      getZone("p2", "America/New_York", "ny2"),
      same("ny", "ny2"),
      eq("ny", "ny2"),
      eq("ny2", "ny"),
      call("ny2", "hashCode", "()I"),
      getZone("p2", "Africa/Abidjan", "abidjan2"),
      same("abidjan", "abidjan2"),
      eq("abidjan", "abidjan2"),
      getZone("p2", "Africa/Accra", "accra2"),
      eq("accra", "accra2"),
      getZone("p2", "Africa/Cairo", "cairo2"),
      forID("Africa/Cairo", "cairo"),
      eq("cairo", "cairo2"),
      getZone("p2", "Etc/GMT+1", "gmt12"),
      same("gmt1", "gmt12"),
      eq("gmt1", "gmt12"),
      getZone("p2", "UTC", "utc2"),
      same("utc", "utc2"),
      getZone("p2", "US/Eastern", "alias2"),
      same("ny2", "alias2"),
      getZone("p2", "Mars/Olympus_Mons", "unknown"),
    ],
  },
  {
    name: "utc-provider",
    steps: [
      forID("UTC", "utc"),
      { new: UTCP, desc: "()V", args: [], as: "up" },
      getZone("up", "UTC", "u1"),
      same("u1", "utc"),
      getZone("up", "utc", "u2"),
      same("u2", "utc"),
      getZone("up", "GMT", "u3"),
      getZone("up", "", "u4"),
      getZone("up", null, "u5"),
      // Recorded by its class and toString(). The replay calls only ADL members, so nothing calls the set's
      // own methods here: within the slice only setProvider0 reads a provider's id set, and it is never
      // given a UTCProvider (src/org/joda/time/DateTimeZone.ts, getDefaultProvider).
      { call: "up", method: "getAvailableIDs", desc: "()Ljava/util/Set;", args: [], as: "ids" },
    ],
  },
  ...["Asia/Famagusta", "America/Punta_Arenas", "Africa/Asmara", "GMT+05:30", "GMT-03:30", "PST", "IST", "EST", "GMT", "UTC", "Etc/GMT+1", "Europe/London"].map(
    (zone): Scenario => ({
      name: `default-${zone}`,
      zone,
      steps: [forID("UTC", "utc"), getDefault("def"), ...identity("def"), offset("def", 0), offset("def", 1277942400000), forID(null, "nul"), same("nul", "def")],
    }),
  ),
  // The same zones with user.timezone empty, as Java 8 starts: forID("") throws, so the default always comes
  // from forTimeZone(TimeZone.getDefault()). host-UTC is the only route to forTimeZone's "UTC" arm, which
  // returns the UTC constant itself (the last step). EET is the other id a Windows host can map to where the
  // two routes differ (oracle/probes/order-probe.js); default-EET records the other route.
  ...["Asia/Famagusta", "America/Punta_Arenas", "Africa/Asmara", "GMT+05:30", "GMT-03:30", "PST", "IST", "EST", "GMT", "UTC", "Etc/GMT+1", "Europe/London", "EET"].map(
    (zone): Scenario => ({
      name: `host-${zone}`,
      zone,
      userTimezone: "",
      steps: [forID("UTC", "utc"), getDefault("def"), ...identity("def"), offset("def", 0), offset("def", 1277942400000), forID(null, "nul"), same("nul", "def"), same("def", "utc")],
    }),
  ),
  {
    name: "default-EET",
    zone: "EET",
    steps: [forID("UTC", "utc"), getDefault("def"), ...identity("def"), offset("def", 0), offset("def", 1277942400000), forID(null, "nul"), same("nul", "def"), same("def", "utc")],
  },
];

process.stdout.write(JSON.stringify(scenarios, null, 1) + "\n");
