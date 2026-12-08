/**
 * Call scenarios for the Joda cycle's core batch (phase1/joda-core): the chronologies and their fields,
 * member by member. joda-format drives them the way ADL does (DateTimeValidator); this file reaches the
 * rest of what the slice holds of them, which the parser leaves alone (add, set out of range, roundFloor,
 * remainder, the leap and range getters, the chronologies' own calendar arithmetic). For
 * oracle/call-oracle.js:
 *
 *   node --experimental-strip-types oracle/scenarios/joda-chrono.ts > oracle/scenarios/joda-chrono.json
 *   npm run oracle -- call oracle/scenarios/joda-chrono.json oracle/golden/joda-chrono.json
 *
 * The steps are generated, not written, from three inputs, so the file is reproducible and nothing in it
 * is chosen call by call:
 *
 * - The receivers. Per chronology (CHRONOS), the chronology itself; for four of them (ISO in UTC, ISO in
 *   America/New_York, which wraps every field in ZonedChronology's, Gregorian in UTC with four minimum days
 *   in the first week, and DateTimeZone$1) also the 35 field objects its accessors return. The other three
 *   (Gregorian in America/New_York, and ZonedChronology built directly over ISO in UTC and over
 *   DateTimeZone$1) add only their own methods: their fields are classes the first four already give. Their classes are found by replaying the
 *   accessor steps on the translation (test/lib/call-replay.ts); the golden records the jar's classes for
 *   the same steps, so a translation that built another class fails the replay at that step.
 * - The methods. A method is called on an object of class R when Java's dispatch from R (the first class
 *   up from R in the jar that declares it with code, scripts/joda-slice.ts loadJodaClasses) lands on a
 *   member the slice reaches (ledger/joda-slice.json). Static methods, and those with parameter types the
 *   tables below do not cover, are left out.
 * - The arguments, by descriptor and method name, from the fixed tables below: instants from Long.MIN_VALUE
 *   to Long.MAX_VALUE, values inside, at and beyond every field's range, and texts in en_US and with a
 *   null Locale.
 *
 * Besides: DateTimeFieldType.getField for the 23 standard types (with each chronology and with null), the
 * chronologies' factories (with ZonedChronology.getInstance's guards), and field identity: for nine base
 * chronologies, whether each pair of date-time field getters returns the same object, which decides
 * whether ZonedChronology.assemble finds a converted field again in its map. DateTimeZone$1 (the anonymous
 * chronology DateTimeZone.parseOffset builds) is built directly; BaseChronology answers its fields with the
 * unsupported fields.
 */
import "../../src/org/joda/time/cycle.ts";
import { loadJodaClasses } from "../../scripts/joda-slice.ts";
import { replay } from "../../test/lib/call-replay.ts";
import type { Scenario, Step } from "./messages.ts";
import sliceJson from "../../ledger/joda-slice.json" with { type: "json" };

const slice = sliceJson as unknown as { classes: Record<string, { super: string | null; members: string[] }> };
const jar = loadJodaClasses();

const S = "Ljava/lang/String;";
const O = "Ljava/lang/Object;";
const LOC = "Ljava/util/Locale;";
const DTZ = "org.joda.time.DateTimeZone";
const DTZ_D = "Lorg/joda/time/DateTimeZone;";
const CHRONO_D = "Lorg/joda/time/Chronology;";
const ISO = "org.joda.time.chrono.ISOChronology";
const ISO_D = "Lorg/joda/time/chrono/ISOChronology;";
const GREG = "org.joda.time.chrono.GregorianChronology";
const GREG_D = "Lorg/joda/time/chrono/GregorianChronology;";
const DTFT = "org.joda.time.DateTimeFieldType";

type Long = number | { long: string };
const MIN: Long = { long: "-9223372036854775808" };
const MAX: Long = { long: "9223372036854775807" };

// Instants: the long extremes, a day in year -1 (a negative ISO year), year 1, before and at 1970,
// 2000-02-29, 2004-12-31 (ISO week 53 of a 53-week year), New York's 2005 changes (half an hour before
// the spring one, the spring one, half an hour into the repeated hour of the fall one), a day in year 3000.
const NEAR: Long[] = [-62184499200000, 1104451200000, 1112509800000, 1130650200000];
const INSTANTS: Long[] = [MIN, -62135596800000, -1, 0, 951782400000, 1112511600000, 32503680000000, MAX, ...NEAR];
const SET_INSTANTS: Long[] = [-62135596800000, 0, 951782400000, 1112511600000, 32503680000000, MAX, ...NEAR];
// Values for set: the int extremes, the year range's edges, and every field's bounds and one past them.
const SET_VALUES = [-2147483648, -292275055, -292275054, -1, 0, 1, 2, 7, 12, 13, 24, 29, 31, 53, 60, 366, 2005, 292278993, 292278994, 2147483647];
const ADD_INTS = [-2147483648, -13, -1, 0, 1, 12, 1000, 2147483647];
// add(long, long) hands an int-sized amount to add(long, int); the four just outside int (two of them
// multiples of 12) stay within Joda's year range as months.
const ADD_LONGS: Long[] = [MIN, -2147483652, -2147483649, -1, 0, 1, 25, 2147483648, 2147483652, 1099511627776, MAX];
const TEXTS = ["AD", "BC", "ad", "1", "Jan", "January", "Monday", "Mon", "AM", "PM", "x", ""];
// Generic argument lists for the chronologies' own methods, by parameter type and arity.
const I1 = [-292275055, -292275054, -1, 0, 1, 1582, 1900, 2000, 2004, 2005, 2100, 292278993, 292278994];
const I2 = [-1, 0, 1, 2, 12, 13, 2004, 2005, 292278994];
const I3 = [0, 1, 2, 13, 2004, 2005];
const J2: Long[] = [MIN, 0, 951782400000, 1112511600000, MAX];
const J3: Long[] = [0, 951782400000, MAX];
const DATE_TIMES: number[][] = [
  [2005, 10, 8, 12, 34, 56, 789], [2000, 2, 29, 0, 0, 0, 0], [2005, 2, 29, 0, 0, 0, 0], [2005, 13, 1, 0, 0, 0, 0],
  [2005, 0, 1, 0, 0, 0, 0], [2005, 1, 0, 0, 0, 0, 0], [2005, 1, 32, 0, 0, 0, 0], [2005, 1, 1, 24, 0, 0, 0],
  [2005, 1, 1, 0, 60, 0, 0], [2005, 1, 1, 0, 0, 60, 0], [2005, 1, 1, 0, 0, 0, 1000], [2005, 4, 3, 2, 30, 0, 0],
  [2005, 10, 30, 1, 30, 0, 0], [1, 1, 1, 0, 0, 0, 0], [0, 1, 1, 0, 0, 0, 0], [-292275054, 1, 1, 0, 0, 0, 0],
  [-292275055, 1, 1, 0, 0, 0, 0], [292278993, 12, 31, 23, 59, 59, 999], [292278994, 1, 1, 0, 0, 0, 0],
];

const DATE_FIELDS = [
  "era", "centuryOfEra", "yearOfCentury", "yearOfEra", "year", "monthOfYear", "dayOfMonth", "weekyearOfCentury", "weekyear",
  "weekOfWeekyear", "dayOfWeek", "dayOfYear", "halfdayOfDay", "hourOfHalfday", "clockhourOfHalfday", "clockhourOfDay",
  "hourOfDay", "minuteOfDay", "minuteOfHour", "secondOfDay", "secondOfMinute", "millisOfDay", "millisOfSecond",
];
const DURATION_FIELDS = ["eras", "centuries", "years", "weekyears", "months", "weeks", "days", "halfdays", "hours", "minutes", "seconds", "millis"];
const TYPE_FIELDS = [
  "ERA_TYPE", "YEAR_OF_ERA_TYPE", "CENTURY_OF_ERA_TYPE", "YEAR_OF_CENTURY_TYPE", "YEAR_TYPE", "DAY_OF_YEAR_TYPE",
  "MONTH_OF_YEAR_TYPE", "DAY_OF_MONTH_TYPE", "WEEKYEAR_OF_CENTURY_TYPE", "WEEKYEAR_TYPE", "WEEK_OF_WEEKYEAR_TYPE",
  "DAY_OF_WEEK_TYPE", "HALFDAY_OF_DAY_TYPE", "HOUR_OF_HALFDAY_TYPE", "CLOCKHOUR_OF_HALFDAY_TYPE", "CLOCKHOUR_OF_DAY_TYPE",
  "HOUR_OF_DAY_TYPE", "MINUTE_OF_DAY_TYPE", "MINUTE_OF_HOUR_TYPE", "SECOND_OF_DAY_TYPE", "SECOND_OF_MINUTE_TYPE",
  "MILLIS_OF_DAY_TYPE", "MILLIS_OF_SECOND_TYPE",
];

const ACC_STATIC = 0x0008;
const ACC_ABSTRACT = 0x0400;

/** The class whose code Java runs for `key` on an object of class `cls`, or null when none declares it. */
function implementor(cls: string, key: string): string | null {
  for (let c: string | null = cls; c !== null; ) {
    const info = jar.get(c);
    if (info === undefined) return null;
    const m = info.methods.find((x) => x.name + x.descriptor === key);
    if (m !== undefined) return (m.access & ACC_STATIC) !== 0 || (m.access & ACC_ABSTRACT) !== 0 ? null : c;
    c = info.superName;
  }
  return null;
}

/** The reached instance methods callable on an object of class `cls`, in a fixed order. */
function callable(cls: string): string[] {
  const keys = new Set<string>();
  for (let c: string | null = cls; c !== null && slice.classes[c] !== undefined; c = slice.classes[c].super) {
    for (const k of slice.classes[c].members) if (k.includes("(") && !k.startsWith("<")) keys.add(k);
  }
  return [...keys].filter((k) => {
    // A method returning a JDK object other than a String (the unsupported fields' private unsupported(),
    // which returns the exception their other methods throw) cannot be recorded by the replay; the calls
    // that throw what it builds run its code.
    const ret = k.slice(k.indexOf(")") + 1);
    if (ret.startsWith("Ljava/") && ret !== S) return false;
    const impl = implementor(cls, k);
    return impl !== null && slice.classes[impl]?.members.includes(k);
  }).sort();
}

const call = (r: string, key: string, args: unknown[]): Step => {
  const p = key.indexOf("(");
  return { call: r, method: key.slice(0, p), desc: key.slice(p), args };
};
const product = (...lists: unknown[][]): unknown[][] => lists.reduce<unknown[][]>((acc, l) => acc.flatMap((a) => l.map((x) => [...a, x])), [[]]);

/** The argument lists for `key` on a receiver, or null when the tables do not cover its parameters. */
function argsFor(key: string, durationRefs: string[]): unknown[][] | null {
  const name = key.slice(0, key.indexOf("("));
  const params = key.slice(key.indexOf("(") + 1, key.indexOf(")"));
  switch (params) {
    case "": return [[]];
    case "J": return INSTANTS.map((t) => [t]);
    case "I": return (name === "getYearInfo" || name.startsWith("get") ? I1 : [-1, 0, 5, 99, 2147483647]).map((v) => [v]);
    case "JI":
      if (name === "set" || name === "getMaximumValueForSet") return product(SET_INSTANTS, SET_VALUES);
      if (name === "add") return product(SET_INSTANTS, ADD_INTS);
      return product(J2, I2);
    case "JJ": return name === "add" ? product(SET_INSTANTS, ADD_LONGS) : product(J2, J2);
    case "II": return product(I2, I2);
    case "JII": return product(J3, I3, I3);
    case "III": return product(I3, I3, I3);
    case "IIIIIII": return DATE_TIMES;
    case `J${S}${LOC}`: return product([0, 951782400000], TEXTS, [{ ref: "en" }, null]);
    case `${S}${LOC}`: return product(TEXTS, [{ ref: "en" }, null]);
    case O: return [[null], ["text"], ...durationRefs.map((r) => [{ ref: r }])];
    case DTZ_D: return [[{ ref: "utc" }], [{ ref: "ny" }], [{ ref: "london" }], [null]];
    default: return null;
  }
}

/** Calls of every covered reached method on the object `ref` of class `cls`. */
function exercise(ref: string, cls: string, durationRefs: string[]): Step[] {
  const steps: Step[] = [];
  for (const key of callable(cls)) {
    const lists = argsFor(key, durationRefs);
    if (lists === null) continue;
    for (const a of lists) steps.push(call(ref, key, a));
  }
  return steps;
}

const setupCommon: Step[] = [
  { static: DTZ, method: "forID", desc: `(${S})${DTZ_D}`, args: ["UTC"], as: "utc" },
  { static: DTZ, method: "forID", desc: `(${S})${DTZ_D}`, args: ["America/New_York"], as: "ny" },
  { static: DTZ, method: "forID", desc: `(${S})${DTZ_D}`, args: ["Europe/London"], as: "london" },
  { new: "java.util.Locale", desc: `(${S}${S})V`, args: ["en", "US"], as: "en" },
];

const ZONED = "org.joda.time.chrono.ZonedChronology";
const ZONED_GET: Omit<Step, "args" | "as"> = { static: ZONED, method: "getInstance", desc: `(${CHRONO_D}${DTZ_D})Lorg/joda/time/chrono/ZonedChronology;` };
const ISO_UTC_STEP: Step = { static: ISO, method: "getInstanceUTC", desc: `()${ISO_D}`, args: [], as: "isoUtc" };
const DTZ1_STEP: Step = { new: "org.joda.time.DateTimeZone$1", desc: "()V", args: [], as: "dtz1" };

// The first four are exercised with their fields; the rest are other chronology classes, or other
// instances of one, whose own methods only are called (their fields are the classes already covered).
const CHRONOS: { name: string; make: Step[]; fields: boolean }[] = [
  { name: "iso-utc", make: [{ static: ISO, method: "getInstanceUTC", desc: `()${ISO_D}`, args: [], as: "c" }], fields: true },
  { name: "iso-ny", make: [{ static: ISO, method: "getInstance", desc: `(${DTZ_D})${ISO_D}`, args: [{ ref: "ny" }], as: "c" }], fields: true },
  { name: "gregorian-utc-4", make: [{ static: GREG, method: "getInstance", desc: `(${DTZ_D}I)${GREG_D}`, args: [{ ref: "utc" }, 4], as: "c" }], fields: true },
  { name: "datetimezone-1", make: [{ new: "org.joda.time.DateTimeZone$1", desc: "()V", args: [], as: "c" }], fields: true },
  { name: "gregorian-ny", make: [{ static: GREG, method: "getInstance", desc: `(${DTZ_D})${GREG_D}`, args: [{ ref: "ny" }], as: "c" }], fields: false },
  { name: "zoned-iso-ny", make: [ISO_UTC_STEP, { ...ZONED_GET, args: [{ ref: "isoUtc" }, { ref: "ny" }], as: "c" }], fields: false },
  { name: "zoned-datetimezone-1", make: [DTZ1_STEP, { ...ZONED_GET, args: [{ ref: "dtz1" }, { ref: "ny" }], as: "c" }], fields: false },
];

/** The accessor steps, and the class of each result as the translation gives it. */
function accessors(make: Step[]): { steps: Step[]; classes: Map<string, string> } {
  const steps: Step[] = [...setupCommon, ...make];
  for (const f of DATE_FIELDS) steps.push({ call: "c", method: f, desc: "()Lorg/joda/time/DateTimeField;", args: [], as: `f_${f}` });
  for (const f of DURATION_FIELDS) steps.push({ call: "c", method: f, desc: "()Lorg/joda/time/DurationField;", args: [], as: `d_${f}` });
  const got = replay({ name: "probe", steps });
  const classes = new Map<string, string>();
  steps.forEach((s, i) => {
    const r = got[i].ret as { obj?: string } | null | undefined;
    if (s.as !== undefined && r !== null && typeof r === "object" && typeof r.obj === "string") classes.set(s.as, r.obj);
  });
  return { steps, classes };
}

const scenarios: Scenario[] = [];
for (const { name, make, fields } of CHRONOS) {
  const { steps, classes } = accessors(make);
  const durationRefs = DURATION_FIELDS.map((f) => `d_${f}`);
  // The chronology's own methods, then each field's.
  const own = exercise("c", classes.get("c")!, durationRefs);
  scenarios.push({ name: `${name}-chronology`, steps: [...steps, ...own] });
  if (!fields) continue;
  for (const f of DATE_FIELDS) scenarios.push({ name: `${name}-${f}`, steps: [...steps, ...exercise(`f_${f}`, classes.get(`f_${f}`)!, durationRefs)] });
  scenarios.push({ name: `${name}-durations`, steps: [...steps, ...DURATION_FIELDS.flatMap((f) => exercise(`d_${f}`, classes.get(`d_${f}`)!, durationRefs))] });
}

// Field identity: whether two of a chronology's date-time field getters return the same object, for every
// chronology ZonedChronology.getInstance can be given as a base once withUTC is applied (ISO in UTC,
// Gregorian in UTC with each minimum of days in the first week, DateTimeZone$1). ZonedChronology.assemble
// converts each field through a map keyed by the field (identity: no date-time field class of the slice
// overrides equals), so a key is found again only when two slots hold the same object.
{
  const steps: Step[] = [...setupCommon, ISO_UTC_STEP, DTZ1_STEP];
  const bases = ["isoUtc", "dtz1"];
  for (let md = 1; md <= 7; md++) {
    steps.push({ static: GREG, method: "getInstance", desc: `(${DTZ_D}I)${GREG_D}`, args: [{ ref: "utc" }, md], as: `greg${md}` });
    bases.push(`greg${md}`);
  }
  for (const b of bases) {
    for (const f of DATE_FIELDS) steps.push({ call: b, method: f, desc: "()Lorg/joda/time/DateTimeField;", args: [], as: `${b}_${f}` });
    for (let i = 0; i < DATE_FIELDS.length; i++) {
      for (let j = i + 1; j < DATE_FIELDS.length; j++) steps.push({ same: [`${b}_${DATE_FIELDS[i]}`, `${b}_${DATE_FIELDS[j]}`] });
    }
  }
  scenarios.push({ name: "field-identity", steps });
}

// Duration field identity in the zoned chronologies: ZonedChronology.assemble converts each duration field
// through the same map (HashMap.containsKey, then get or put), so a base duration field reached from two
// slots is converted once and both slots hold one zoned object. Every pair of the 12 duration getters and
// the 23 date-time fields' getDurationField, for ISO and Gregorian in America/New_York and for
// ZonedChronology built directly over DateTimeZone$1.
{
  const steps: Step[] = [...setupCommon, DTZ1_STEP];
  steps.push({ static: ISO, method: "getInstance", desc: `(${DTZ_D})${ISO_D}`, args: [{ ref: "ny" }], as: "isoNy" });
  steps.push({ static: GREG, method: "getInstance", desc: `(${DTZ_D})${GREG_D}`, args: [{ ref: "ny" }], as: "gregNy" });
  steps.push({ ...ZONED_GET, args: [{ ref: "dtz1" }, { ref: "ny" }], as: "zdtz1" });
  for (const b of ["isoNy", "gregNy", "zdtz1"]) {
    const refs: string[] = [];
    for (const d of DURATION_FIELDS) {
      steps.push({ call: b, method: d, desc: "()Lorg/joda/time/DurationField;", args: [], as: `${b}_${d}` });
      refs.push(`${b}_${d}`);
    }
    for (const f of DATE_FIELDS) {
      steps.push({ call: b, method: f, desc: "()Lorg/joda/time/DateTimeField;", args: [], as: `${b}_${f}` });
      steps.push({ call: `${b}_${f}`, method: "getDurationField", desc: "()Lorg/joda/time/DurationField;", args: [], as: `${b}_${f}_d` });
      refs.push(`${b}_${f}_d`);
    }
    for (let i = 0; i < refs.length; i++) {
      for (let j = i + 1; j < refs.length; j++) steps.push({ same: [refs[i], refs[j]] });
    }
  }
  scenarios.push({ name: "duration-identity", steps });
}

// DateTimeFieldType.getField for each standard type, with each chronology and with null (ISO in the
// default zone); the field's toString names it.
{
  const steps: Step[] = [...setupCommon];
  CHRONOS.slice(0, 3).forEach(({ make }, i) => steps.push({ ...make[0], as: `c${i}` }));
  for (const t of TYPE_FIELDS) {
    steps.push({ get: DTFT, field: t, as: t });
    for (const c of ["c0", "c1", "c2", null]) {
      const as = `${t}_${c ?? "null"}`;
      steps.push({ call: t, method: "getField", desc: `(${CHRONO_D})Lorg/joda/time/DateTimeField;`, args: [c === null ? null : { ref: c }], as });
      steps.push({ call: as, method: "toString", desc: `()${S}`, args: [] });
    }
  }
  scenarios.push({ name: "field-types", steps });
}

// The chronologies' factories: the cached instances, the zone defaults and the minimum-days range.
{
  const steps: Step[] = [...setupCommon];
  const iso = (desc: string, args: unknown[], as: string): Step => ({ static: ISO, method: desc.startsWith("()") ? (as.startsWith("utc") ? "getInstanceUTC" : "getInstance") : "getInstance", desc: `${desc}${ISO_D}`, args, as });
  steps.push(iso("()", [], "utcIso"), iso("()", [], "defIso"), iso(`(${DTZ_D})`, [null], "nullIso"), iso(`(${DTZ_D})`, [{ ref: "ny" }], "nyIso"), iso(`(${DTZ_D})`, [{ ref: "ny" }], "nyIso2"));
  steps.push({ same: ["defIso", "nullIso"] }, { same: ["nyIso", "nyIso2"] }, { same: ["defIso", "nyIso"] });
  steps.push({ call: "utcIso", method: "toString", desc: `()${S}`, args: [] }, { call: "nyIso", method: "toString", desc: `()${S}`, args: [] });
  steps.push({ static: GREG, method: "getInstanceUTC", desc: `()${GREG_D}`, args: [], as: "g0" });
  steps.push({ static: GREG, method: "getInstance", desc: `(${DTZ_D})${GREG_D}`, args: [null], as: "g1" });
  steps.push({ static: GREG, method: "getInstance", desc: `(${DTZ_D})${GREG_D}`, args: [{ ref: "ny" }], as: "g2" });
  for (const md of [-1, 0, 1, 4, 7, 8]) {
    for (const z of [{ ref: "utc" }, { ref: "ny" }, null]) steps.push({ static: GREG, method: "getInstance", desc: `(${DTZ_D}I)${GREG_D}`, args: [z, md], as: `g_${md}_${z === null ? "null" : z.ref}` });
  }
  steps.push({ same: ["g0", "g_4_utc"] }, { same: ["g1", "g_4_ny"] }, { same: ["g2", "g_4_ny"] });
  for (const g of ["g0", "g2", "g_1_utc", "g_7_ny"]) steps.push({ call: g, method: "toString", desc: `()${S}`, args: [] });
  // ZonedChronology.getInstance's argument checks.
  steps.push(ISO_UTC_STEP, DTZ1_STEP);
  for (const [b, z] of [[null, "ny"], ["isoUtc", null], [null, null], ["dtz1", "utc"], ["isoUtc", "utc"]]) {
    steps.push({ ...ZONED_GET, args: [b === null ? null : { ref: b }, z === null ? null : { ref: z }] });
  }
  scenarios.push({ name: "factories", steps });
}

// The zone of what withZone and withUTC return, and whether it is the receiver: a chronology result is
// recorded by its class only, so without these steps the replay cannot see which zone came back.
for (const { name, make } of CHRONOS) {
  const steps: Step[] = [...setupCommon, ...make];
  const results: [string, Step][] = [
    ...(["utc", "ny", "london", null] as (string | null)[]).map((z): [string, Step] => [
      `w_${z ?? "null"}`,
      { call: "c", method: "withZone", desc: `(${DTZ_D})${CHRONO_D}`, args: [z === null ? null : { ref: z }] },
    ]),
    ["w_utcOnly", { call: "c", method: "withUTC", desc: `()${CHRONO_D}`, args: [] }],
  ];
  for (const [as, step] of results) {
    steps.push({ ...step, as }, { same: ["c", as] });
    steps.push({ call: as, method: "getZone", desc: `()${DTZ_D}`, args: [], as: `${as}_zone` });
    steps.push({ call: `${as}_zone`, method: "getID", desc: `()${S}`, args: [] });
  }
  scenarios.push({ name: `${name}-with-zone`, steps });
}

// Field methods of one instant at calendar boundaries: the first millisecond of every month and the last
// one before it, in a leap and a common year after the epoch and a leap year before year 0 (the ternary
// trees of getMonthOfYear and getTotalMillisByYearMonth split at month starts), and the last millisecond
// of a week in UTC and in America/New_York (a week starts on Monday at local midnight).
{
  const monthStart = (y: number, m: number): number => {
    const d = new Date(0);
    d.setUTCFullYear(y, m, 1);
    return d.getTime();
  };
  const BOUNDARY: Long[] = [];
  for (const y of [-4, 2004, 2005]) {
    for (let m = 0; m < 12; m++) BOUNDARY.push(monthStart(y, m) - 1, monthStart(y, m));
  }
  BOUNDARY.push(monthStart(2006, 0) - 1, monthStart(2006, 0), 1128902399999, 1128902400000, 1128916799999, 1128916800000);
  for (const { name, make } of CHRONOS.filter((c) => ["iso-utc", "iso-ny", "gregorian-utc-4"].includes(c.name))) {
    const { steps, classes } = accessors(make);
    for (const f of DATE_FIELDS) {
      for (const key of callable(classes.get(`f_${f}`)!)) {
        if (key.slice(key.indexOf("(") + 1, key.indexOf(")")) !== "J") continue;
        for (const t of BOUNDARY) steps.push(call(`f_${f}`, key, [t]));
      }
    }
    scenarios.push({ name: `${name}-boundaries`, steps });
  }
}

process.stdout.write(JSON.stringify(scenarios, null, 1) + "\n");
