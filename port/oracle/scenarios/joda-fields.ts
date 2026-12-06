/**
 * Call scenarios for the date-time fields of the Joda cycle's second batch (phase1/joda-fields,
 * docs/design/joda-slice.md section 11): DateTimeFieldType and StandardDateTimeFieldType (without getField),
 * IllegalFieldValueException, FieldUtils.verifyValueBounds, DateTimeField and BaseDateTimeField (through their
 * subclasses), PreciseDurationDateTimeField, PreciseDateTimeField, DecoratedDateTimeField, OffsetDateTimeField,
 * DividedDateTimeField, RemainderDateTimeField, ZeroIsMaxDateTimeField and UnsupportedDateTimeField. For
 * oracle/call-oracle.js:
 *
 *   node --experimental-strip-types oracle/scenarios/joda-fields.ts > oracle/scenarios/joda-fields.json
 *   npm run oracle -- call oracle/scenarios/joda-fields.json oracle/golden/joda-fields.json
 *
 * Every step calls or reads a member the slice reaches (ledger/joda-slice.json), or a translated member of
 * an earlier batch. Two test doubles stand in for inputs no translated class can make yet (call-oracle.js
 * header, double): an imprecise DurationField, and a supported DateTimeField without a duration field.
 *
 * - DateTimeFieldType: the 23 accessors, each twice (one object) and against its static field; each type's
 *   getName, toString, getDurationType and getRangeDurationType (the DurationFieldType objects, by identity),
 *   and its ordinal; a StandardDateTimeFieldType built with a null name and null duration types.
 * - IllegalFieldValueException: both createMessage overloads for every null combination, negative and extreme
 *   values, quotes in the text; both reached constructors and the fields they set; a null type
 *   (NullPointerException in the message, before the body runs).
 * - FieldUtils.verifyValueBounds, both reached overloads: inside, at and past each bound, an empty range, and a
 *   null field or type in and out of range (the type is read only when the value is out of range).
 * - PreciseDurationDateTimeField and PreciseDateTimeField: every constructor check in order (null type, null
 *   unit, imprecise unit, unit below 1 ms, null range, imprecise range, effective range below 2, a wrapped
 *   int range); get, set, set(text), add, roundFloor, remainder and the inherited BaseDateTimeField methods,
 *   at 0, around unit boundaries, on negative instants and at both ends of the long range; a 7 ms unit.
 * - UnsupportedDateTimeField: the cache (null before the first call, one object per type, replaced when the
 *   duration field differs), the constructor's checks, every reached method.
 * - OffsetDateTimeField: the three constructors, their checks in order, clamped and overflowing bounds; get,
 *   set, add (checked after adding), and the delegating methods.
 * - DividedDateTimeField and RemainderDateTimeField: the constructors and their checks, a wrapped field with
 *   negative values (and one whose range is all negative), the scaled duration and range fields, the field without a duration field; get, set,
 *   add, roundFloor, remainder (Joda 1.1's) across the whole range.
 * - ZeroIsMaxDateTimeField: the constructor's check (message misspelled as Joda has it), get mapping 0 to the
 *   maximum, set mapping the maximum to 0, the bounds, the delegating methods.
 */
import type { Scenario, Step } from "./messages.ts";

const DFT = "org.joda.time.DurationFieldType";
const DFT_D = "Lorg/joda/time/DurationFieldType;";
const DTFT = "org.joda.time.DateTimeFieldType";
const DTFT_D = "Lorg/joda/time/DateTimeFieldType;";
const SDTFT = "org.joda.time.DateTimeFieldType$StandardDateTimeFieldType";
const DF_D = "Lorg/joda/time/DurationField;";
const DTF_D = "Lorg/joda/time/DateTimeField;";
const IFVE = "org.joda.time.IllegalFieldValueException";
const N_D = "Ljava/lang/Number;";
const PDF = "org.joda.time.field.PreciseDurationField";
const MDF = "org.joda.time.field.MillisDurationField";
const UDF = "org.joda.time.field.UnsupportedDurationField";
const PDTF = "org.joda.time.field.PreciseDateTimeField";
const UDTF = "org.joda.time.field.UnsupportedDateTimeField";
const UDTF_D = "Lorg/joda/time/field/UnsupportedDateTimeField;";
const ODTF = "org.joda.time.field.OffsetDateTimeField";
const DDTF = "org.joda.time.field.DividedDateTimeField";
const DDTF_D = "Lorg/joda/time/field/DividedDateTimeField;";
const RDTF = "org.joda.time.field.RemainderDateTimeField";
const ZDTF = "org.joda.time.field.ZeroIsMaxDateTimeField";
const FU = "org.joda.time.field.FieldUtils";
const S = "Ljava/lang/String;";
const LOC = "Ljava/util/Locale;";

const LMAX = { long: "9223372036854775807" };
const LMIN = { long: "-9223372036854775808" };
const L = (t: string) => ({ long: t });
const IMAX = 2147483647;
const IMIN = -2147483648;

const ref = (r: string | null) => (r === null ? null : { ref: r });
const on = (r: string, method: string, desc: string, args: unknown[] = []): Step => ({ call: r, method, desc, args });
const dft = (t: string, as: string): Step => ({ static: DFT, method: t, desc: `()${DFT_D}`, args: [], as });
const dtft = (t: string, as: string): Step => ({ static: DTFT, method: t, desc: `()${DTFT_D}`, args: [], as });
const precise = (t: string | null, unit: unknown, as: string): Step => ({ new: PDF, desc: `(${DFT_D}J)V`, args: [ref(t), unit], as });
const pdtf = (t: string | null, unit: string | null, range: string | null, as: string): Step => ({ new: PDTF, desc: `(${DTFT_D}${DF_D}${DF_D})V`, args: [ref(t), ref(unit), ref(range)], as });
const offset2 = (f: string | null, off: number, as: string): Step => ({ new: ODTF, desc: `(${DTF_D}I)V`, args: [ref(f), off], as });
const offset3 = (f: string | null, t: string | null, off: number, as: string): Step => ({ new: ODTF, desc: `(${DTF_D}${DTFT_D}I)V`, args: [ref(f), ref(t), off], as });
const offset5 = (f: string | null, t: string | null, off: number, min: number, max: number, as: string): Step => ({
  new: ODTF,
  desc: `(${DTF_D}${DTFT_D}III)V`,
  args: [ref(f), ref(t), off, min, max],
  as,
});
const divided = (f: string | null, t: string | null, d: number, as: string): Step => ({ new: DDTF, desc: `(${DTF_D}${DTFT_D}I)V`, args: [ref(f), ref(t), d], as });
const remainder3 = (f: string | null, t: string | null, d: number, as: string): Step => ({ new: RDTF, desc: `(${DTF_D}${DTFT_D}I)V`, args: [ref(f), ref(t), d], as });
const remainder1 = (dv: string | null, as: string): Step => ({ new: RDTF, desc: `(${DDTF_D})V`, args: [ref(dv)], as });
const remainder2 = (dv: string | null, t: string | null, as: string): Step => ({ new: RDTF, desc: `(${DDTF_D}${DTFT_D})V`, args: [ref(dv), ref(t)], as });
const zeroIsMax = (f: string | null, t: string | null, as: string): Step => ({ new: ZDTF, desc: `(${DTF_D}${DTFT_D})V`, args: [ref(f), ref(t)], as });

const get = (r: string, instant: unknown): Step => on(r, "get", "(J)I", [instant]);
const set = (r: string, instant: unknown, value: number): Step => on(r, "set", "(JI)J", [instant, value]);
const setText = (r: string, instant: unknown, text: string | null): Step => on(r, "set", `(J${S}${LOC})J`, [instant, text, null]);
const add = (r: string, instant: unknown, value: number): Step => on(r, "add", "(JI)J", [instant, value]);
const roundFloor = (r: string, instant: unknown): Step => on(r, "roundFloor", "(J)J", [instant]);
const rem = (r: string, instant: unknown): Step => on(r, "remainder", "(J)J", [instant]);
const sameAs = (r: string, method: string, desc: string, expected: string, as: string): Step[] => [{ ...on(r, method, desc), as }, { same: [as, expected] }];

/** The reached methods every concrete DateTimeField here answers without an instant. */
const reads = (r: string): Step[] => [
  on(r, "isSupported", "()Z"),
  on(r, "getMinimumValue", "()I"),
  on(r, "getMaximumValue", "()I"),
  on(r, "getLeapDurationField", `()${DF_D}`),
  on(r, "toString", `()${S}`),
];
/** Instants around 0 and the ends of the long range, for get / roundFloor / remainder. */
const INSTANTS: unknown[] = [0, 1, 999, 1000, 1001, 59999, 60000, 61500, -1, -999, -1000, -1001, -59999, -60000, -60001, 1104537600000, -1104537600000, LMAX, LMIN, L("-9223372036854775807"), L("9223372036854775806")];

const scenarios: Scenario[] = [];

// ---- DateTimeFieldType -------------------------------------------------------------------------------
{
  const steps: Step[] = [];
  for (const t of ["eras", "centuries", "weekyears", "years", "months", "weeks", "days", "halfdays", "hours", "minutes", "seconds", "millis"]) steps.push(dft(t, `d_${t}`));
  // name, static field, unit, range: DateTimeFieldType.java's table.
  const T: [string, string, string, string | null][] = [
    ["era", "ERA_TYPE", "eras", null],
    ["yearOfEra", "YEAR_OF_ERA_TYPE", "years", "eras"],
    ["centuryOfEra", "CENTURY_OF_ERA_TYPE", "centuries", "eras"],
    ["yearOfCentury", "YEAR_OF_CENTURY_TYPE", "years", "centuries"],
    ["year", "YEAR_TYPE", "years", null],
    ["dayOfYear", "DAY_OF_YEAR_TYPE", "days", "years"],
    ["monthOfYear", "MONTH_OF_YEAR_TYPE", "months", "years"],
    ["dayOfMonth", "DAY_OF_MONTH_TYPE", "days", "months"],
    ["weekyearOfCentury", "WEEKYEAR_OF_CENTURY_TYPE", "weekyears", "centuries"],
    ["weekyear", "WEEKYEAR_TYPE", "weekyears", null],
    ["weekOfWeekyear", "WEEK_OF_WEEKYEAR_TYPE", "weeks", "weekyears"],
    ["dayOfWeek", "DAY_OF_WEEK_TYPE", "days", "weeks"],
    ["halfdayOfDay", "HALFDAY_OF_DAY_TYPE", "halfdays", "days"],
    ["hourOfHalfday", "HOUR_OF_HALFDAY_TYPE", "hours", "halfdays"],
    ["clockhourOfHalfday", "CLOCKHOUR_OF_HALFDAY_TYPE", "hours", "halfdays"],
    ["clockhourOfDay", "CLOCKHOUR_OF_DAY_TYPE", "hours", "days"],
    ["hourOfDay", "HOUR_OF_DAY_TYPE", "hours", "days"],
    ["minuteOfDay", "MINUTE_OF_DAY_TYPE", "minutes", "days"],
    ["minuteOfHour", "MINUTE_OF_HOUR_TYPE", "minutes", "hours"],
    ["secondOfDay", "SECOND_OF_DAY_TYPE", "seconds", "days"],
    ["secondOfMinute", "SECOND_OF_MINUTE_TYPE", "seconds", "minutes"],
    ["millisOfDay", "MILLIS_OF_DAY_TYPE", "millis", "days"],
    ["millisOfSecond", "MILLIS_OF_SECOND_TYPE", "millis", "seconds"],
  ];
  for (const [name, field, unit, range] of T) {
    steps.push(dtft(name, `t_${name}`), dtft(name, `t2_${name}`), { same: [`t_${name}`, `t2_${name}`] });
    steps.push({ get: DTFT, field, as: `f_${name}` }, { same: [`f_${name}`, `t_${name}`] });
    steps.push(on(`t_${name}`, "getName", `()${S}`), on(`t_${name}`, "toString", `()${S}`));
    steps.push(...sameAs(`t_${name}`, "getDurationType", `()${DFT_D}`, `d_${unit}`, `u_${name}`));
    if (range === null) steps.push(on(`t_${name}`, "getRangeDurationType", `()${DFT_D}`));
    else steps.push(...sameAs(`t_${name}`, "getRangeDurationType", `()${DFT_D}`, `d_${range}`, `r_${name}`));
    steps.push({ get: `t_${name}`, field: "iOrdinal" }, { get: `t_${name}`, field: "iName" });
  }
  // The constructors with nulls: DateTimeFieldType(String) keeps a null name, and toString returns it.
  steps.push(
    { new: SDTFT, desc: `(${S}B${DFT_D}${DFT_D})V`, args: [null, 99, null, null], as: "odd" },
    on("odd", "getName", `()${S}`),
    on("odd", "toString", `()${S}`),
    on("odd", "getDurationType", `()${DFT_D}`),
    on("odd", "getRangeDurationType", `()${DFT_D}`),
    { get: "odd", field: "iOrdinal" },
    { new: SDTFT, desc: `(${S}B${DFT_D}${DFT_D})V`, args: ["custom", -128, { ref: "d_days" }, { ref: "d_weeks" }], as: "custom" },
    on("custom", "toString", `()${S}`),
    { get: "custom", field: "iOrdinal" },
    ...sameAs("custom", "getDurationType", `()${DFT_D}`, "d_days", "cu"),
  );
  scenarios.push({ name: "DateTimeFieldType: the 23 types, their names, duration types and ordinals", steps });
}

// ---- IllegalFieldValueException ----------------------------------------------------------------------
{
  const CM4 = `(${S}${N_D}${N_D}${N_D})${S}`;
  const CM2 = `(${S}${S})${S}`;
  const steps: Step[] = [dtft("era", "era"), dtft("dayOfMonth", "dom")];
  const nums: [unknown, unknown, unknown][] = [
    [5, 1, 2], [5, null, null], [5, null, 2], [5, 1, null], [null, 1, 2], [null, null, null], [-7, -10, -8], [IMIN, IMIN, IMAX], [IMAX, 0, 0], [0, 0, 0],
  ];
  for (const [v, lo, hi] of nums) steps.push({ static: IFVE, method: "createMessage", desc: CM4, args: ["dayOfMonth", v, lo, hi] });
  steps.push({ static: IFVE, method: "createMessage", desc: CM4, args: [null, 1, 2, 3] }, { static: IFVE, method: "createMessage", desc: CM4, args: ["", 1, null, 3] });
  for (const t of ["abc", null, "", 'say "hi"', "12", " "]) steps.push({ static: IFVE, method: "createMessage", desc: CM2, args: ["era", t] });
  steps.push({ static: IFVE, method: "createMessage", desc: CM2, args: [null, null] });
  // The constructors, and the fields they set.
  const fields = ["iDateTimeFieldType", "iDurationFieldType", "iFieldName", "iNumberValue", "iStringValue", "iLowerBound", "iUpperBound"];
  const ctor4 = (t: string | null, v: unknown, lo: unknown, hi: unknown, as: string): Step => ({ new: IFVE, desc: `(${DTFT_D}${N_D}${N_D}${N_D})V`, args: [ref(t), v, lo, hi], as });
  const ctor2 = (t: string | null, v: string | null, as: string): Step => ({ new: IFVE, desc: `(${DTFT_D}${S})V`, args: [ref(t), v], as });
  steps.push(ctor4("dom", 32, 1, 31, "e1"));
  for (const f of fields) steps.push({ get: "e1", field: f, as: `e1_${f}` });
  steps.push({ same: ["e1_iDateTimeFieldType", "dom"] });
  steps.push(ctor4("era", null, null, null, "e2"));
  for (const f of fields) steps.push({ get: "e2", field: f });
  steps.push(ctor2("era", "BC", "e3"));
  for (const f of fields) steps.push({ get: "e3", field: f, as: `e3_${f}` });
  steps.push({ same: ["e3_iDateTimeFieldType", "era"] });
  steps.push(ctor2("dom", null, "e4"));
  for (const f of fields) steps.push({ get: "e4", field: f });
  steps.push(ctor4(null, 1, 2, 3, "e5"), ctor2(null, "x", "e6"));
  scenarios.push({ name: "IllegalFieldValueException: both messages, both constructors, the fields they set", steps });
}

// ---- FieldUtils.verifyValueBounds --------------------------------------------------------------------
{
  const steps: Step[] = [dtft("secondOfMinute", "som"), dtft("minuteOfHour", "moh"), dft("seconds", "dsec"), dft("minutes", "dmin")];
  steps.push(precise("dsec", 1000, "sec"), precise("dmin", 60000, "min"), pdtf("som", "sec", "min", "f"));
  const cases: [number, number, number][] = [
    [0, 0, 59], [59, 0, 59], [30, 0, 59], [-1, 0, 59], [60, 0, 59], [IMIN, IMIN, IMAX], [IMAX, IMIN, IMAX], [IMIN, IMIN + 1, IMAX], [IMAX, IMIN, IMAX - 1], [5, 6, 4], [5, 5, 5], [0, 1, 0],
  ];
  for (const [v, lo, hi] of cases) {
    steps.push({ static: FU, method: "verifyValueBounds", desc: `(${DTF_D}III)V`, args: [{ ref: "f" }, v, lo, hi] });
    steps.push({ static: FU, method: "verifyValueBounds", desc: `(${DTFT_D}III)V`, args: [{ ref: "moh" }, v, lo, hi] });
  }
  // A null field or type is read only when the value is out of range.
  for (const v of [3, 9]) {
    steps.push({ static: FU, method: "verifyValueBounds", desc: `(${DTF_D}III)V`, args: [null, v, 0, 5] });
    steps.push({ static: FU, method: "verifyValueBounds", desc: `(${DTFT_D}III)V`, args: [null, v, 0, 5] });
  }
  scenarios.push({ name: "FieldUtils.verifyValueBounds: inside, at and past the bounds, null field and type", steps });
}

// ---- PreciseDurationDateTimeField and PreciseDateTimeField -------------------------------------------
{
  const steps: Step[] = [
    dtft("secondOfMinute", "som"),
    dtft("millisOfSecond", "mos"),
    dtft("hourOfDay", "hod"),
    dft("seconds", "dsec"),
    dft("minutes", "dmin"),
    dft("hours", "dhour"),
    dft("days", "dday"),
    dft("millis", "dms"),
    precise("dsec", 1000, "sec"),
    precise("dmin", 60000, "min"),
    precise("dhour", 3600000, "hour"),
    precise("dday", 86400000, "day"),
    precise("dsec", -5, "negUnit"),
    precise("dms", 7, "u7"),
    precise("dsec", 70, "r70"),
    precise("dday", L("9223372036854775807"), "huge"),
    precise("dday", 4294967356, "wide"), // 2^32 + 60 ms
    { get: MDF, field: "INSTANCE", as: "ms" },
    { static: UDF, method: "getInstance", desc: `(${DFT_D})Lorg/joda/time/field/UnsupportedDurationField;`, args: [{ ref: "dsec" }], as: "unsup" },
    { double: "impreciseDurationField", as: "imprecise" },
    // The constructor's checks, in the order they run.
    pdtf(null, "sec", "min", "x1"),
    pdtf("som", null, "min", "x2"),
    pdtf("som", "imprecise", "min", "x3"),
    pdtf("som", "unsup", "min", "x4"),
    pdtf("som", "negUnit", "min", "x5"),
    pdtf("som", "sec", null, "x6"),
    pdtf("som", "sec", "imprecise", "x7"),
    pdtf("som", "sec", "sec", "x8"),
    pdtf("som", "min", "sec", "x9"),
    pdtf("som", "ms", "huge", "x10"), // the range in units is past an int: (int) keeps the low 32 bits, -1
    pdtf("som", "ms", "wide", "x11"), // and here 60, a range the check accepts
    on("x11", "getMaximumValue", "()I"),
    get("x11", 4294967296 + 59),
    pdtf("som", "sec", "min", "f"),
    pdtf("mos", "ms", "sec", "fm"),
    pdtf("hod", "hour", "day", "fh"),
    pdtf("som", "u7", "r70", "f7"),
  ];
  for (const r of ["f", "fm", "fh", "f7"]) {
    steps.push(...reads(r));
    steps.push(on(r, "getName", `()${S}`), on(r, "getUnitMillis", "()J"), on(r, "isLeap", "(J)Z", [0]), on(r, "getMaximumValue", "(J)I", [123]));
    steps.push(...sameAs(r, "getType", `()${DTFT_D}`, r === "f" || r === "f7" ? "som" : r === "fm" ? "mos" : "hod", `${r}_type`));
    steps.push(on(r, "getDurationField", `()${DF_D}`, []), on(r, "getRangeDurationField", `()${DF_D}`, []));
    for (const i of INSTANTS) steps.push(get(r, i), roundFloor(r, i), rem(r, i));
  }
  steps.push(...sameAs("f", "getDurationField", `()${DF_D}`, "sec", "fdur"), ...sameAs("f", "getRangeDurationField", `()${DF_D}`, "min", "frange"));
  for (const [i, v] of [[0, 0], [0, 59], [0, 30], [61500, 5], [-1, 0], [-1, 59], [-60001, 12], [0, 60], [0, -1], [LMAX, 0], [LMIN, 59], [LMAX, 59]] as [unknown, number][]) {
    steps.push(set("f", i, v));
  }
  for (const [i, v] of [[0, 999], [0, 1000], [-1, 0], [L("9223372036854775000"), 999]] as [unknown, number][]) steps.push(set("fm", i, v));
  for (const [i, v] of [[0, 6], [13, 0], [-13, 3], [0, 10]] as [unknown, number][]) steps.push(set("f7", i, v));
  for (const t of ["30", "0", "59", "60", "-1", "+5", "abc", "", null, " 5", "2147483648", "05"]) steps.push(setText("f", 61500, t));
  for (const [i, v] of [[0, 1], [0, -1], [1000, 2147483647], [LMAX, 1], [LMIN, -1], [L("9223372036854775000"), 1]] as [unknown, number][]) steps.push(add("f", i, v));
  scenarios.push({ name: "PreciseDateTimeField: the constructor's checks, every reached method across the long range", steps });
}

// ---- UnsupportedDateTimeField ------------------------------------------------------------------------
{
  const GI = `(${DTFT_D}${DF_D})${UDTF_D}`;
  const gi = (t: string | null, d: string | null, as: string): Step => ({ static: UDTF, method: "getInstance", desc: GI, args: [ref(t), ref(d)], as });
  const steps: Step[] = [
    { get: UDTF, field: "cCache" },
    dtft("era", "era"),
    dtft("year", "year"),
    dft("seconds", "dsec"),
    dft("minutes", "dmin"),
    precise("dsec", 1000, "sec"),
    precise("dmin", 60000, "min"),
    // The first call makes the cache, then the constructor refuses the null type.
    gi(null, "sec", "bad0"),
    { get: UDTF, field: "cCache", as: "cache" },
    gi("era", "sec", "u1"),
    gi("era", "sec", "u2"),
    { same: ["u1", "u2"] },
    gi("era", "min", "u3"),
    { same: ["u1", "u3"] },
    gi("era", "sec", "u4"),
    { same: ["u1", "u4"] },
    { same: ["u3", "u4"] },
    gi("year", "sec", "y1"),
    { same: ["y1", "u4"] },
    gi(null, "sec", "bad1"),
    gi("year", null, "bad2"),
    gi("era", null, "bad3"),
    ...sameAs("u4", "getType", `()${DTFT_D}`, "era", "u4t"),
    ...sameAs("u4", "getDurationField", `()${DF_D}`, "sec", "u4d"),
    on("u4", "getRangeDurationField", `()${DF_D}`),
    on("u4", "getLeapDurationField", `()${DF_D}`),
    on("u4", "isSupported", "()Z"),
    on("u4", "toString", `()${S}`),
    get("u4", 0),
    set("u4", 0, 1),
    setText("u4", 0, "1"),
    on("u4", "isLeap", "(J)Z", [0]),
    on("u4", "getMinimumValue", "()I"),
    on("u4", "getMaximumValue", "()I"),
    on("u4", "getMaximumValue", "(J)I", [0]),
    roundFloor("u4", 0),
    rem("u4", 0),
    add("u4", 0, 5),
    add("u4", -1000, -2),
    add("u4", LMAX, 1),
    add("y1", 0, 1),
    get("y1", 0),
  ];
  scenarios.push({ name: "UnsupportedDateTimeField: the cache, the constructor's checks, every reached method", steps });
}

// ---- OffsetDateTimeField -----------------------------------------------------------------------------
{
  const steps: Step[] = [
    // UnsupportedDateTimeField's cache, which the scenario before this one filled: null again in a fresh
    // class loader.
    { get: UDTF, field: "cCache" },
    dtft("secondOfMinute", "som"),
    dtft("dayOfMonth", "dom"),
    dtft("era", "era"),
    dft("seconds", "dsec"),
    dft("minutes", "dmin"),
    precise("dsec", 1000, "sec"),
    precise("dmin", 60000, "min"),
    pdtf("som", "sec", "min", "f"),
    { static: UDTF, method: "getInstance", desc: `(${DTFT_D}${DF_D})${UDTF_D}`, args: [{ ref: "era" }, { ref: "sec" }], as: "unsup" },
    // The constructors' checks, in the order they run.
    offset2(null, 1, "x1"),
    offset3(null, "dom", 1, "x2"),
    offset3("f", null, 1, "x3"),
    offset2("unsup", 1, "x4"),
    offset2("f", 0, "x5"),
    offset5("f", "dom", 0, 0, 0, "x6"),
    // Bounds: the wrapped field's, shifted; clamped by the given ones; overflowing int.
    offset2("f", 1, "o1"),
    offset3("f", "dom", -30, "o2"),
    offset5("f", "dom", 5, 10, 20, "o3"),
    offset5("f", "dom", 5, -100, 1000, "o4"),
    offset5("f", "dom", IMAX, IMIN, IMAX, "o5"),
    offset5("f", "dom", IMIN, IMIN, IMAX, "o6"),
    offset5("f", "dom", 5, 30, 10, "o7"),
  ];
  for (const r of ["o1", "o2", "o3", "o4", "o5", "o6", "o7"]) steps.push(on(r, "getMinimumValue", "()I"), on(r, "getMaximumValue", "()I"));
  for (const r of ["o1", "o2", "o3"]) {
    steps.push(...reads(r), on(r, "getName", `()${S}`), on(r, "isLeap", "(J)Z", [0]), on(r, "getMaximumValue", "(J)I", [0]));
    steps.push(on(r, "getDurationField", `()${DF_D}`), on(r, "getRangeDurationField", `()${DF_D}`));
    for (const i of [0, 1000, 59999, -1, -1001, LMAX, LMIN]) steps.push(get(r, i), roundFloor(r, i), rem(r, i));
  }
  steps.push(...sameAs("o1", "getType", `()${DTFT_D}`, "som", "o1t"), ...sameAs("o2", "getType", `()${DTFT_D}`, "dom", "o2t"));
  steps.push(...sameAs("o1", "getWrappedField", `()${DTF_D}`, "f", "o1w"), ...sameAs("o1", "getDurationField", `()${DF_D}`, "sec", "o1d"));
  for (const v of [1, 60, 0, 61, 30]) steps.push(set("o1", 61500, v));
  for (const v of [-30, 29, -31, 30, 0]) steps.push(set("o2", -1, v));
  for (const v of [10, 20, 9, 21, 15]) steps.push(set("o3", 0, v));
  for (const [i, v] of [[0, 1], [0, 59], [0, 60], [5000, -5], [5000, -6], [LMAX, 1]] as [unknown, number][]) steps.push(add("o1", i, v));
  for (const [i, v] of [[10000, 5], [10000, 6], [5000, 4], [5000, 0], [20000, -16]] as [unknown, number][]) steps.push(add("o3", i, v));
  for (const t of ["60", "61", "x"]) steps.push(setText("o1", 0, t));
  scenarios.push({ name: "OffsetDateTimeField: the constructors, clamped and overflowing bounds, every reached method", steps });
}

// ---- DividedDateTimeField and RemainderDateTimeField -------------------------------------------------
{
  const steps: Step[] = [
    dtft("minuteOfHour", "moh"),
    dtft("centuryOfEra", "coe"),
    dtft("yearOfCentury", "yoc"),
    dtft("era", "era"),
    dft("minutes", "dmin"),
    dft("hours", "dhour"),
    dft("centuries", "dcent"),
    dft("years", "dyear"),
    precise("dmin", 60000, "min"),
    precise("dhour", 6000000, "h100"), // 100 minutes: the wrapped field runs 0..99
    pdtf("moh", "min", "h100", "f"),
    offset2("f", -50, "neg"), // -50..49
    offset2("f", -200, "allNeg"), // -200..-101: the maximum is negative too
    { static: UDTF, method: "getInstance", desc: `(${DTFT_D}${DF_D})${UDTF_D}`, args: [{ ref: "era" }, { ref: "min" }], as: "unsup" },
    { double: "unitlessDateTimeField", as: "unitless" },
    // The constructors' checks, in the order they run.
    divided(null, "coe", 10, "x1"),
    divided("f", null, 10, "x2"),
    divided("unsup", "coe", 10, "x3"),
    divided("f", "coe", 1, "x4"),
    divided("f", "coe", -5, "x5"),
    remainder3(null, "yoc", 10, "x6"),
    remainder3("f", null, 10, "x7"),
    remainder3("unsup", "yoc", 10, "x8"),
    remainder3("f", "yoc", 1, "x9"),
    remainder1(null, "x10"),
    remainder2(null, "yoc", "x11"),
    // Good fields.
    divided("f", "coe", 10, "d"),
    divided("neg", "coe", 10, "dn"),
    divided("f", "coe", 7, "d7"),
    divided("unitless", "coe", 10, "du"),
    divided("allNeg", "coe", 10, "dan"),
    divided("neg", "coe", 7, "dn7"), // -50 / 7 floors to -8, where truncation gives -7
    divided("allNeg", "coe", 7, "dan7"), // and -101 / 7 to -15
    remainder3("allNeg", "yoc", 10, "ran"),
    remainder3("f", "yoc", 10, "r"),
    remainder3("neg", "yoc", 10, "rn"),
    remainder3("unitless", "yoc", 10, "ru"),
    remainder1("d", "rd"),
    remainder2("dn", "yoc", "rdn"),
    remainder1("du", "rdu"),
  ];
  for (const r of ["d", "dn", "d7", "du", "dan", "dn7", "dan7", "r", "rn", "ru", "ran", "rd", "rdn", "rdu"]) {
    steps.push(on(r, "getMinimumValue", "()I"), on(r, "getMaximumValue", "()I"), on(r, "toString", `()${S}`));
  }
  steps.push(on("du", "getDurationField", `()${DF_D}`), on("ru", "getRangeDurationField", `()${DF_D}`), on("rdu", "getRangeDurationField", `()${DF_D}`));
  // Through the fields to methods the double does not list: the adapter's UnsupportedOperationException.
  for (const r of ["du", "ru", "rdu"]) steps.push(get(r, 0), set(r, 0, 1), roundFloor(r, 0), rem(r, 0), on(r, "isLeap", "(J)Z", [0]));
  // The scaled duration and range fields: 10 minutes, wrapped around min, typed by the DateTimeFieldType.
  steps.push({ ...on("d", "getDurationField", `()${DF_D}`), as: "dd" }, on("dd", "getUnitMillis", "()J"), ...sameAs("dd", "getType", `()${DFT_D}`, "dcent", "ddt"));
  steps.push(...sameAs("dd", "getWrappedField", `()${DF_D}`, "min", "ddw"));
  steps.push({ ...on("r", "getRangeDurationField", `()${DF_D}`), as: "rr" }, on("rr", "getUnitMillis", "()J"), ...sameAs("rr", "getType", `()${DFT_D}`, "dyear", "rrt"));
  steps.push(...sameAs("rd", "getRangeDurationField", `()${DF_D}`, "dd", "rdr"), ...sameAs("rd", "getType", `()${DTFT_D}`, "coe", "rdt"));
  steps.push(...sameAs("rdn", "getType", `()${DTFT_D}`, "yoc", "rdnt"), ...sameAs("rd", "getWrappedField", `()${DTF_D}`, "f", "rdw"));
  steps.push(on("d", "getRangeDurationField", `()${DF_D}`), on("r", "getDurationField", `()${DF_D}`));
  // Across the wrapped range: minute m of the 100-minute cycle is instant m * 60000.
  const minutes = [0, 1, 9, 10, 37, 99, 100, 101];
  for (const m of minutes) {
    const i = m * 60000;
    for (const r of ["d", "d7", "r", "rd"]) steps.push(get(r, i), roundFloor(r, i), rem(r, i));
    for (const r of ["dn", "rn", "rdn", "dan", "ran"]) steps.push(get(r, i), get(r, -i - 1));
  }
  for (const i of [-1, -60000, -60001, -600000, -600001, LMAX, LMIN]) for (const r of ["d", "r", "dn", "rn"]) steps.push(get(r, i), roundFloor(r, i), rem(r, i));
  for (const [i, v] of [[0, 0], [0, 9], [37 * 60000, 2], [37 * 60000, 10], [37 * 60000, -1], [-1, 5]] as [unknown, number][]) steps.push(set("d", i, v), set("r", i, v));
  // Minute 37 wraps to -13, which is not a multiple of the divisor: the floor and the truncation differ.
  for (const [i, v] of [[0, -5], [0, 4], [0, -6], [0, 5], [-1, -1], [-600001, 0], [37 * 60000, -2], [37 * 60000, 3]] as [unknown, number][]) steps.push(set("dn", i, v), set("rn", i, v));
  for (const [i, v] of [[0, 1], [0, 9], [0, 10], [37 * 60000, -3], [LMAX, 1]] as [unknown, number][]) steps.push(add("d", i, v), add("r", i, v), add("rd", i, v));
  steps.push(add("d", 0, 214748365), add("dn", 0, 3));
  for (const r of ["d", "r"]) steps.push(...reads(r), on(r, "isLeap", "(J)Z", [0]), on(r, "getMaximumValue", "(J)I", [0]), on(r, "getName", `()${S}`));
  scenarios.push({ name: "DividedDateTimeField and RemainderDateTimeField: the constructors, the scaled fields, every reached method", steps });
}

// ---- ZeroIsMaxDateTimeField --------------------------------------------------------------------------
{
  const steps: Step[] = [
    dtft("hourOfHalfday", "hoh"),
    dtft("clockhourOfHalfday", "chh"),
    dtft("era", "era"),
    dft("hours", "dhour"),
    dft("halfdays", "dhalf"),
    precise("dhour", 3600000, "hour"),
    precise("dhalf", 43200000, "half"),
    pdtf("hoh", "hour", "half", "f"), // 0..11
    offset2("f", 1, "f1"), // 1..12: its minimum is not zero
    { static: UDTF, method: "getInstance", desc: `(${DTFT_D}${DF_D})${UDTF_D}`, args: [{ ref: "era" }, { ref: "hour" }], as: "unsup" },
    zeroIsMax(null, "chh", "x1"),
    zeroIsMax("f", null, "x2"),
    zeroIsMax("unsup", "chh", "x3"),
    zeroIsMax("f1", "chh", "x4"),
    zeroIsMax("f", "chh", "z"),
    ...reads("z"),
    on("z", "getName", `()${S}`),
    on("z", "isLeap", "(J)Z", [0]),
    on("z", "getMaximumValue", "(J)I", [0]),
    on("z", "getDurationField", `()${DF_D}`),
    on("z", "getRangeDurationField", `()${DF_D}`),
    ...sameAs("z", "getType", `()${DTFT_D}`, "chh", "zt"),
  ];
  for (const h of [0, 1, 11, 12, 23, -1, -12, -13]) {
    const i = h * 3600000;
    steps.push(get("z", i), roundFloor("z", i), rem("z", i));
  }
  steps.push(get("z", LMAX), get("z", LMIN));
  for (const v of [12, 1, 11, 0, 13, 6]) steps.push(set("z", 5 * 3600000, v));
  for (const [i, v] of [[0, 1], [0, 12], [0, -1], [LMAX, 1]] as [unknown, number][]) steps.push(add("z", i, v));
  for (const t of ["12", "0", "x"]) steps.push(setText("z", 0, t));
  scenarios.push({ name: "ZeroIsMaxDateTimeField: the constructor's check, zero as the maximum, every reached method", steps });
}

process.stdout.write(JSON.stringify(scenarios, null, 1) + "\n");
