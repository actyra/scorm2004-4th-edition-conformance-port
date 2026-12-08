/**
 * Call scenarios for the duration-field classes of the Joda cycle's first batch (phase1/joda-durations,
 * docs/design/joda-slice.md section 11): BaseDurationField (through its subclasses), PreciseDurationField,
 * MillisDurationField, DecoratedDurationField (through ScaledDurationField), ScaledDurationField, and
 * FieldUtils' four overflow checks. For oracle/call-oracle.js:
 *
 *   node --experimental-strip-types oracle/scenarios/joda-durations.ts > oracle/scenarios/joda-durations.json
 *   npm run oracle -- call oracle/scenarios/joda-durations.json oracle/golden/joda-durations.json
 *
 * Every step calls or reads a member the slice reaches (ledger/joda-slice.json), or a translated member of
 * an earlier batch. Longs past 2^53 are given as {"long": "<decimal>"}.
 *
 * - FieldUtils: safeAdd(int, int) and safeAdd(long, long) at and past each end of the range, with mixed
 *   signs and zeros; safeMultiply with a zero on either side, at and past the long range, and the two
 *   Long.MIN_VALUE products with -1 (MIN * -1 wraps back to MIN and passes Joda's own check, so it returns
 *   MIN; -1 * MIN is caught); safeToInt at and past both ends.
 * - PreciseDurationField: the constructor with a null type (IllegalArgumentException from
 *   BaseDurationField), positive, negative and zero units; every reached method, inherited ones included
 *   (getType, getName, isSupported, toString, compareTo); add(long, int), whose value * unit is unchecked and
 *   wraps, and add(long, long), whose product is checked, each overflowing in the following safeAdd too;
 *   equals against itself, an equal object, other units and types, MillisDurationField, a String and null;
 *   hashCode for positive, negative and wide units (the identity hash of the type is 1, run-oracle.ts).
 * - MillisDurationField: INSTANCE read twice (one object), every reached method, compareTo both ways, add
 *   past both ends of the long range. Its equals and hashCode are java.lang.Object's, not Joda members, and
 *   are recorded where Joda calls them: ScaledDurationField wrapping INSTANCE, PreciseDurationField.equals.
 * - ScaledDurationField: the constructor's checks in their order (type, then field null, then field
 *   unsupported, then scalar 0 and 1); wrapping a PreciseDurationField, MillisDurationField and another
 *   ScaledDurationField, with negative scalars; add, getUnitMillis (unchecked, wraps), isPrecise
 *   (DecoratedDurationField), getWrappedField, equals (the wrapped field's own equals: Precise by value,
 *   Millis by identity) and hashCode (the wrapped field's own hashCode, or the identity hash).
 */
import type { Scenario, Step } from "./messages.ts";

const DFT = "org.joda.time.DurationFieldType";
const DFT_D = "Lorg/joda/time/DurationFieldType;";
const DF_D = "Lorg/joda/time/DurationField;";
const PDF = "org.joda.time.field.PreciseDurationField";
const MDF = "org.joda.time.field.MillisDurationField";
const SDF = "org.joda.time.field.ScaledDurationField";
const UDF = "org.joda.time.field.UnsupportedDurationField";
const UDF_D = "Lorg/joda/time/field/UnsupportedDurationField;";
const FU = "org.joda.time.field.FieldUtils";
const S = "Ljava/lang/String;";
const O = "Ljava/lang/Object;";

const LMAX = { long: "9223372036854775807" };
const LMIN = { long: "-9223372036854775808" };
const L = (t: string) => ({ long: t });

const on = (r: string, method: string, desc: string, args: unknown[] = []): Step => ({ call: r, method, desc, args });
const type = (t: string, as: string): Step => ({ static: DFT, method: t, desc: `()${DFT_D}`, args: [], as });
const precise = (t: string | null, unit: unknown, as: string): Step => ({ new: PDF, desc: `(${DFT_D}J)V`, args: [t === null ? null : { ref: t }, unit], as });
const scaled = (field: string | null, t: string | null, scalar: number, as: string): Step => ({
  new: SDF,
  desc: `(${DF_D}${DFT_D}I)V`,
  args: [field === null ? null : { ref: field }, t === null ? null : { ref: t }, scalar],
  as,
});
const millisInstance = (as: string): Step => ({ get: MDF, field: "INSTANCE", as });

/** The reached methods every concrete DurationField here answers. */
const reads = (r: string): Step[] => [
  on(r, "getType", `()${DFT_D}`),
  on(r, "isSupported", "()Z"),
  on(r, "isPrecise", "()Z"),
  on(r, "getUnitMillis", "()J"),
  on(r, "toString", `()${S}`),
  on(r, "hashCode", "()I"),
];
/** getName, which BaseDurationField reaches (MillisDurationField does not). */
const name = (r: string): Step => on(r, "getName", `()${S}`);
const addJI = (r: string, instant: unknown, value: number): Step => on(r, "add", "(JI)J", [instant, value]);
const addJJ = (r: string, instant: unknown, value: unknown): Step => on(r, "add", "(JJ)J", [instant, value]);
const cmp = (r: string, other: string | null): Step => on(r, "compareTo", `(${O})I`, [other === null ? null : { ref: other }]);
const eq = (r: string, other: unknown): Step => on(r, "equals", `(${O})Z`, [other]);

const scenarios: Scenario[] = [];

// ---- FieldUtils --------------------------------------------------------------------------------------
{
  const steps: Step[] = [];
  const addII: [number, number][] = [
    [0, 0], [1, 2], [2147483647, 0], [2147483647, 1], [0, 2147483647], [1, 2147483647], [-2147483648, 0],
    [-2147483648, -1], [-1, -2147483648], [-2147483648, 2147483647], [2147483647, -2147483648], [2147483647, 2147483647],
    [-2147483648, -2147483648], [-5, 3],
  ];
  for (const [a, b] of addII) steps.push({ static: FU, method: "safeAdd", desc: "(II)I", args: [a, b] });
  const addJJ: [unknown, unknown][] = [
    [0, 0], [1, -1], [LMAX, 0], [LMAX, 1], [1, LMAX], [LMIN, 0], [LMIN, -1], [-1, LMIN], [LMIN, LMAX], [LMAX, LMIN],
    [LMAX, LMAX], [LMIN, LMIN], [L("4611686018427387904"), L("4611686018427387904")], [L("4611686018427387903"), L("4611686018427387904")],
    [-86400000, 1104537600000],
  ];
  for (const [a, b] of addJJ) steps.push({ static: FU, method: "safeAdd", desc: "(JJ)J", args: [a, b] });
  const mul: [unknown, unknown][] = [
    [0, 5], [5, 0], [0, LMIN], [LMIN, 0], [7, 6], [-7, 6], [LMAX, 1], [1, LMAX], [LMAX, -1], [LMIN, 1], [LMIN, -1], [-1, LMIN],
    [LMAX, 2], [2, LMAX], [L("3037000499"), L("3037000499")], [L("3037000500"), L("3037000500")], [L("-3037000500"), L("3037000500")],
    [L("4611686018427387904"), 2], [L("-4611686018427387904"), 2], [L("4611686018427387904"), -2], [1000, L("9223372036854775")],
    [1000, L("9223372036854776")],
  ];
  for (const [a, b] of mul) steps.push({ static: FU, method: "safeMultiply", desc: "(JJ)J", args: [a, b] });
  for (const v of [0, 1, -1, 2147483647, 2147483648, -2147483648, -2147483649, LMAX, LMIN]) steps.push({ static: FU, method: "safeToInt", desc: "(J)I", args: [v] });
  scenarios.push({ name: "FieldUtils: safeAdd, safeMultiply and safeToInt at the ends of their ranges", steps });
}

// ---- PreciseDurationField ----------------------------------------------------------------------------
{
  const steps: Step[] = [
    type("seconds", "sec"),
    type("minutes", "min"),
    type("millis", "ms"),
    type("days", "day"),
    precise(null, 1000, "bad"), // IllegalArgumentException: The type must not be null
    on("bad", "getUnitMillis", "()J"), // noRef
    precise("sec", 1000, "s1"),
    precise("sec", 1000, "s2"),
    precise("sec", 2000, "s3"),
    precise("min", 1000, "m1"),
    precise("ms", 1, "p1"),
    precise("sec", -1000, "neg"),
    precise("sec", 0, "zero"),
    precise("day", L("4611686018427387904"), "huge"),
    precise("day", L("-9223372036854775807"), "wide"),
    precise("sec", 2147483647, "imax"), // hashCode: Integer.MAX_VALUE + the type's 1 wraps
    millisInstance("mi"),
    // getType's result is recorded as an opaque Joda object: which type it is shows through same.
    on("s1", "getType", `()${DFT_D}`, []),
    { ...on("s1", "getType", `()${DFT_D}`, []), as: "s1t" },
    { same: ["s1t", "sec"] },
    { ...on("m1", "getType", `()${DFT_D}`, []), as: "m1t" },
    { same: ["m1t", "min"] },
    on("imax", "hashCode", "()I"),
  ];
  for (const r of ["s1", "m1", "p1", "neg", "zero", "huge", "wide"]) steps.push(...reads(r), name(r), { get: r, field: "iUnitMillis" }, { get: r, field: "iType" });
  steps.push(
    addJI("s1", 0, 5),
    addJI("s1", 1104537600000, -86400),
    addJI("s1", LMAX, 0),
    addJI("s1", LMAX, 1),
    addJI("s1", LMIN, -1),
    addJI("s1", LMIN, 2147483647),
    addJI("neg", 0, -2147483648),
    addJI("zero", 17, 2147483647),
    addJI("huge", 0, 1), // 2^62
    addJI("huge", 0, 2), // (long) 2 * 2^62 wraps to MIN, unchecked; MIN + 0 is MIN
    addJI("huge", 0, 3), // wraps to -2^62
    addJI("huge", -1, 2), // MIN - 1: both negative, the sum wraps positive: overflow
    addJI("wide", 0, -1),
    addJI("wide", 0, 2),
    addJJ("s1", 0, 5),
    addJJ("s1", 0, L("9223372036854775")),
    addJJ("s1", 0, L("9223372036854776")), // the product overflows
    addJJ("s1", LMAX, 1), // the sum overflows
    addJJ("s1", LMIN, -1),
    addJJ("neg", 0, LMIN),
    addJJ("zero", 3, LMAX),
    addJJ("huge", 0, 2), // safeMultiply refuses what add(JI) wrapped
    addJJ("huge", 0, -2), // -2^63 exactly: no overflow
    cmp("s1", "s2"),
    cmp("s1", "s3"),
    cmp("s3", "s1"),
    cmp("s1", "m1"),
    cmp("p1", "mi"),
    cmp("neg", "zero"),
    cmp("zero", "neg"),
    cmp("wide", "huge"),
    cmp("s1", null), // NullPointerException
    eq("s1", { ref: "s1" }),
    eq("s1", { ref: "s2" }),
    eq("s2", { ref: "s1" }),
    eq("s1", { ref: "s3" }),
    eq("s1", { ref: "m1" }),
    eq("m1", { ref: "s1" }),
    eq("p1", { ref: "mi" }),
    eq("s1", "DurationField[seconds]"),
    eq("s1", null),
  );
  scenarios.push({ name: "PreciseDurationField: construction, every reached method, add at the long range, equals and hashCode", steps });
}

// ---- MillisDurationField -----------------------------------------------------------------------------
{
  const steps: Step[] = [
    millisInstance("mi"),
    millisInstance("again"),
    { same: ["mi", "again"] },
    type("millis", "ms"),
    // hashCode and equals are java.lang.Object's here, not Joda members: Joda code reaches them through
    // ScaledDurationField.hashCode / equals on a wrapped INSTANCE (the ScaledDurationField scenario).
    ...reads("mi").filter((st) => st.method !== "hashCode"),
    { ...on("mi", "getType", `()${DFT_D}`, []), as: "mit" },
    { same: ["mit", "ms"] },
    type("seconds", "sec"),
    precise("sec", 1000, "s1"),
    precise("ms", 1, "p1"),
    precise("sec", -1000, "neg"),
    cmp("mi", "mi"),
    cmp("mi", "s1"),
    cmp("s1", "mi"),
    cmp("mi", "p1"),
    cmp("mi", "neg"),
    cmp("mi", null), // NullPointerException
    addJI("mi", 0, 0),
    addJI("mi", 1104537600000, -86400000),
    addJI("mi", LMAX, 1),
    addJI("mi", LMIN, -1),
    addJI("mi", LMIN, 2147483647),
    addJJ("mi", 5, 7),
    addJJ("mi", LMAX, LMIN),
    addJJ("mi", LMAX, 1),
    addJJ("mi", LMIN, LMIN),
    addJJ("mi", -1, LMIN),
  ];
  scenarios.push({ name: "MillisDurationField: INSTANCE, every reached method, add at the long range", steps });
}

// ---- ScaledDurationField -----------------------------------------------------------------------------
{
  const steps: Step[] = [
    type("seconds", "sec"),
    type("minutes", "min"),
    type("hours", "hr"),
    type("years", "yr"),
    millisInstance("mi"),
    precise("sec", 1000, "s1"),
    precise("sec", 1000, "s2"),
    { static: UDF, method: "getInstance", desc: `(${DFT_D})${UDF_D}`, args: [{ ref: "yr" }], as: "unsup" },
    // The constructor's checks in their order: the type first (BaseDurationField), then the field.
    scaled(null, null, 0, "e1"),
    scaled(null, "min", 0, "e2"),
    scaled("unsup", "min", 0, "e3"),
    scaled("s1", "min", 0, "e4"),
    scaled("s1", "min", 1, "e5"),
    scaled("s1", null, 60, "e6"),
    on("e1", "getUnitMillis", "()J"), // noRef
    scaled("s1", "min", 60, "m60"),
    scaled("s2", "min", 60, "m60b"),
    scaled("s1", "min", 61, "m61"),
    scaled("s1", "hr", 60, "h60"),
    scaled("mi", "sec", 1000, "ms1000"),
    scaled("mi", "sec", 1000, "ms1000b"),
    scaled("mi", "sec", -1000, "msneg"),
    scaled("m60", "hr", 60, "hourly"),
    scaled("s1", "min", -1, "flip"),
    scaled("s1", "min", 2147483647, "big"),
    scaled("s1", "min", -2147483648, "small"),
    type("days", "day"),
    precise("sec", 2000, "s3"),
    scaled("s3", "min", 60, "m60c"), // differs from m60 only in its wrapped field
    precise("day", L("4611686018427387904"), "hugeP"),
    scaled("hugeP", "min", 3, "wrapU"), // getUnitMillis: 3 * 2^62 wraps, unchecked
    on("wrapU", "getUnitMillis", "()J"),
    { ...on("m60", "getType", `()${DFT_D}`, []), as: "m60t" },
    { same: ["m60t", "min"] },
    { ...on("m60", "getWrappedField", `()${DF_D}`, []), as: "m60w" },
    { same: ["m60w", "s1"] },
    { ...on("ms1000", "getWrappedField", `()${DF_D}`, []), as: "msw" },
    { same: ["msw", "mi"] },
  ];
  for (const r of ["m60", "h60", "ms1000", "msneg", "hourly", "flip", "big", "small"]) {
    steps.push(...reads(r), name(r), { get: r, field: "iScalar" }, on(r, "getWrappedField", `()${DF_D}`));
  }
  steps.push(
    addJI("m60", 0, 2),
    addJI("m60", 0, -2147483648),
    addJI("m60", LMAX, 1), // the wrapped field's safeAdd overflows
    addJI("hourly", 1104537600000, 24),
    addJI("small", 0, -2147483648), // 2^62 wrapped by the scalar, then * 1000 checked: overflow
    addJI("ms1000", 0, 2147483647),
    addJJ("m60", 0, 2),
    addJJ("m60", 0, L("153722867280912930")), // value * 60 still fits, then * 1000 in the wrapped field does not
    addJJ("m60", 0, L("153722867280912931")), // value * 60 overflows in this class
    addJJ("big", 0, L("4294967298")),
    addJJ("msneg", LMIN, -1), // -1 * -1000 = 1000 added to MIN
    addJJ("msneg", LMAX, -1), // + 1000: overflow
    cmp("m60", "h60"),
    cmp("h60", "m60"),
    cmp("m60", "m60b"),
    cmp("ms1000", "s1"),
    cmp("flip", "msneg"),
    eq("m60", { ref: "m60" }),
    eq("m60", { ref: "m60b" }), // wrapped fields s1 and s2: different objects, equal by PreciseDurationField.equals
    eq("m60", { ref: "m61" }),
    eq("m60", { ref: "m60c" }), // same type and scalar, unequal wrapped fields
    on("m60c", "hashCode", "()I"),
    eq("m60", { ref: "h60" }), // same scalar and field, different type
    eq("ms1000", { ref: "ms1000b" }), // both wrap MillisDurationField.INSTANCE: identity
    eq("ms1000", { ref: "msneg" }),
    eq("m60", { ref: "s1" }),
    eq("s1", { ref: "m60" }),
    eq("m60", null),
    eq("hourly", { ref: "hourly" }),
  );
  scenarios.push({ name: "ScaledDurationField: the constructor's checks, wrapping each kind of field, every reached method", steps });
}

console.log(JSON.stringify(scenarios));
