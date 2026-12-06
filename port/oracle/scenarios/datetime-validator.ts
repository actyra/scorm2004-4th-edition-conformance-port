/**
 * Call scenarios for org.adl.datamodels.datatypes.DateTimeValidator, for oracle/call-oracle.js.
 *
 *   node --experimental-strip-types oracle/scenarios/datetime-validator.ts > oracle/scenarios/datetime-validator.json
 *   npm run oracle -- call oracle/scenarios/datetime-validator.json oracle/golden/datetime-validator.json
 *
 * validate: both constructors (with and without sub-seconds) over inputs aimed at each step of the scan:
 * the year and its bounds, each separator, each field at and past its bounds, the days of each month
 * length (GregorianCalendar.getActualMaximum), the sub-second count, the zone designator and the offset,
 * and Integer.parseInt's own edges (a sign, non-ASCII digits).
 *
 * compare: pairs under five default zones (user.timezone, read by Joda's DateTimeZone at its first use;
 * every scenario starts with fresh classes), because compare parses into the default zone and rebuilds each
 * value from its local fields: equal instants written differently, sub-seconds dropped, the ISO forms
 * the parser takes besides the calendar date, nulls and unparsable text, and local times in a DST gap (the
 * rebuild throws) or overlap (the rebuild picks one offset) in each zone that has them in 2005.
 */
import type { Scenario, Step } from "./messages.ts";

const CLS = "org.adl.datamodels.datatypes.DateTimeValidator";
const S = "Ljava/lang/String;";
const V = "Ljava/util/Vector;";
const VALIDATE = `(${S})I`;
const COMPARE = `(${S}${S}${V})Z`;

const T = "2005-10-08T12:34:56";

export const VALIDATE_INPUTS: (string | null)[] = [
  // The year: length, bounds, Integer.parseInt's edges.
  null, "", "2", "200", "2005", "1969", "1970", "2038", "2039", "0000", "9999", "abcd", "200x", "+200", "-200", " 200", "20 5",
  "٢٠٠٥", "２００５", "2005x", "2005T", "2005T12",
  // The month.
  "2005-", "2005-1", "2005-00", "2005-01", "2005-09", "2005-10", "2005-12", "2005-13", "2005-ab", "2005-+1", "2005--1", "2005-1x",
  "2005-１０", "2005-10x", "2005-10T12", "2005-10-",
  // The day: each month length, leap years, bounds.
  "2005-10-0", "2005-10-00", "2005-10-01", "2005-10-08", "2005-10-31", "2005-10-32", "2005-04-30", "2005-04-31",
  "2005-02-28", "2005-02-29", "2004-02-29", "2004-02-30", "2000-02-29", "1970-01-01", "1970-12-31", "2038-01-19",
  "2038-12-31", "2005-01-31", "2005-06-31", "2005-10-+8", "2005-10-ab", "2005-10-08x", "2005-10-08t12", "2005-10-08 12",
  // The hour.
  "2005-10-08T", "2005-10-08T1", "2005-10-08T00", "2005-10-08T12", "2005-10-08T23", "2005-10-08T24", "2005-10-08T-1",
  "2005-10-08T+1", "2005-10-08Tab", "2005-10-08T12x", "2005-10-08T12Z", "2005-10-08TT12",
  // The minute.
  "2005-10-08T12:", "2005-10-08T12:3", "2005-10-08T12:00", "2005-10-08T12:34", "2005-10-08T12:59", "2005-10-08T12:60",
  "2005-10-08T12:-1", "2005-10-08T12:34x", "2005-10-08T12:34Z", "2005-10-08T12:34+05:00",
  // The second.
  "2005-10-08T12:34:", "2005-10-08T12:34:5", `${T}`, "2005-10-08T12:34:00", "2005-10-08T12:34:59", "2005-10-08T12:34:60",
  "2005-10-08T12:34:-1", "2005-10-08T12:34:ab",
  // Sub-seconds: one or two digits only.
  `${T}.`, `${T}.7`, `${T}.78`, `${T}.789`, `${T}.7Z`, `${T}.78z`, `${T}.789Z`, `${T}.x`, `${T}.-1`, `${T}.+1`, `${T}.7x`,
  `${T}.7+05:00`, `${T}.78-05:30`, `${T}.Z`, `${T},5`, `${T}x`,
  // The zone designator and the offset.
  `${T}Z`, `${T}z`, `${T}Zx`, `${T}ZZ`, `${T}+`, `${T}-`, `${T}+0`, `${T}+05`, `${T}-05`, `${T}+5`, `${T}+00`, `${T}+23`,
  `${T}+24`, `${T}+-1`, `${T}+0a`, `${T}+05x`, `${T}+05:`, `${T}+05:3`, `${T}+05:30`, `${T}-05:00`, `${T}+05:59`,
  `${T}+05:60`, `${T}+05:-1`, `${T}+05:30x`, `${T}+05:30:00`, `${T}+0530`, `${T}.7+`, `${T}.78+05`, `${T}.78+05:3x`,
  "2005-10-08T12Z", "2005-10-08T12+05:00", "2005-10-08T12:34-05",
];

/** compare pairs that do not depend on DST: equal instants, sub-seconds, the parser's forms, failures. */
const COMPARE_PAIRS: [string | null, string | null][] = [
  [T, T], [T, "2005-10-08T12:34:57"], [`${T}.1`, `${T}.9`], [`${T}.999`, T], [`${T},5`, T],
  [`${T}Z`, `${T}+00:00`], [`${T}+01:00`, "2005-10-08T11:34:56Z"], [`${T}-05:00`, "2005-10-08T17:34:56Z"],
  [`${T}+05:30`, "2005-10-08T07:04:56Z"], ["2005-10-08", "2005-10-08T00:00:00"], ["2005-10", "2005-10-01"], ["2005", "2005-01-01"],
  ["2005-W40-6", "2005-10-08"], ["2005-281", "2005-10-08"], ["2005-10-08T12", "2005-10-08T12:00:00"],
  ["1969-12-31T23:59:59Z", "1970-01-01T00:00:00Z"], ["-0001-01-01", "-0001-01-01"], ["2039-01-01", "2039-01-01"],
  [null, T], [T, null], [null, null], ["", ""], ["x", "x"], [T, "x"], ["x", T], ["2005-13-01", "2005-13-01"],
  ["2005-02-29", "2005-02-29"], ["2005-10-08T24:00:00", "2005-10-09T00:00:00"], [`${T}Zx`, `${T}Zx`],
];

/** Local times that fall in a 2005 DST gap or overlap in some zone, each written both ways. */
const DST_PAIRS: [string | null, string | null][] = [
  // America/New_York: gap 2005-04-03 02:00-03:00, overlap 2005-10-30 01:00-02:00.
  ["2005-04-03T02:30:00", "2005-04-03T02:30:00"], ["2005-04-03T02:30:00", "2005-04-03T03:30:00"],
  ["2005-04-03T07:30:00Z", "2005-04-03T07:30:00Z"], ["2005-10-30T01:30:00", "2005-10-30T01:30:00"],
  ["2005-10-30T05:30:00Z", "2005-10-30T06:30:00Z"], ["2005-10-30T01:30:00-04:00", "2005-10-30T01:30:00-05:00"],
  // Europe/London: gap 2005-03-27 01:00-02:00, overlap 2005-10-30 01:00-02:00.
  ["2005-03-27T01:30:00", "2005-03-27T01:30:00"], ["2005-03-27T00:30:00Z", "2005-03-27T00:30:00Z"],
  ["2005-10-30T00:30:00Z", "2005-10-30T01:30:00Z"],
  // Australia/Lord_Howe: a 30-minute shift; gap 2005-10-30 02:00-02:30, overlap 2005-03-27 01:30-02:00.
  ["2005-10-30T02:15:00", "2005-10-30T02:15:00"], ["2005-03-27T01:45:00", "2005-03-27T01:45:00"],
  ["2005-03-26T14:45:00Z", "2005-03-26T15:15:00Z"],
];

const ZONES = ["America/New_York", "UTC", "Europe/London", "Australia/Lord_Howe", "Asia/Kolkata"];

function validateScenario(zone: string): Scenario {
  const steps: Step[] = [];
  [true, false].forEach((sub, k) => {
    const ref = `v${k}`;
    steps.push({ new: CLS, desc: "(Z)V", args: [sub], as: ref });
    steps.push({ call: ref, method: "getTypeName", desc: `()${S}`, args: [] });
    steps.push({ get: ref, field: "mIncludeSubSecs" });
    steps.push({ get: ref, field: "mType" });
    for (const s of VALIDATE_INPUTS) steps.push({ call: ref, method: "validate", desc: VALIDATE, args: [s] });
  });
  return { name: `validate-${zone}`, zone, steps };
}

function compareScenario(zone: string): Scenario {
  const steps: Step[] = [{ new: CLS, desc: "(Z)V", args: [true], as: "v" }];
  for (const [a, b] of [...COMPARE_PAIRS, ...DST_PAIRS]) {
    steps.push({ call: "v", method: "compare", desc: COMPARE, args: [a, b, null] });
    steps.push({ call: "v", method: "compare", desc: COMPARE, args: [b, a, null] });
  }
  return { name: `compare-${zone}`, zone, steps };
}

export const scenarios: Scenario[] = [validateScenario("America/New_York"), ...ZONES.map(compareScenario)];

if (process.argv[1]?.endsWith("datetime-validator.ts")) process.stdout.write(JSON.stringify(scenarios) + "\n");
