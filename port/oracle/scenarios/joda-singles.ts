/**
 * Call scenarios for the first Joda-Time classes translated (phase1/joda-singles): DurationFieldType and
 * its StandardDurationFieldType, DurationField (through its subclass), UnsupportedDurationField,
 * FormatUtils and DefaultNameProvider. For oracle/call-oracle.js:
 *
 *   node --experimental-strip-types oracle/scenarios/joda-singles.ts > oracle/scenarios/joda-singles.json
 *   npm run oracle -- call oracle/scenarios/joda-singles.json oracle/golden/joda-singles.json
 *
 * Every step calls or reads a member the slice reaches (ledger/joda-slice.json). Joda objects are recorded
 * as {"obj", "str": "<joda>"}; their state is read with getName, toString and field reads. A StringBuffer a
 * method appends to is made with a stringBuffer step and read back with a text step.
 *
 * - DurationFieldType: each of the twelve static factories, the name and toString of what it returns, the
 *   static fields, and the nested class's iOrdinal and the inherited iName.
 * - UnsupportedDurationField: getInstance with an empty cache, then from the cache (same steps show the
 *   identity: the cached object, not an equal one); the cache static read at the start of a later
 *   scenario (null again: each scenario has a fresh class loader); equals against
 *   itself, the cached instance, a second instance with the same type (made through the private
 *   constructor), another type, an object of another class and null; every reached method; and a null
 *   type, whose name is a NullPointerException and whose unsupported() message reads "null".
 * - FormatUtils: appendPaddedInteger and appendUnpaddedInteger across every branch (negative,
 *   Integer.MIN_VALUE, one, two, three, four and more digits, including the powers of ten where the
 *   digit count comes from Math.log), with sizes below, at and above the digit count, into a buffer that
 *   already holds text, and into null; parseTwoDigits at and past the end; createErrorMessage at the
 *   truncation boundary (32 characters past the error plus 3), before, at and past the end of the text,
 *   and with an error position whose +32 overflows int.
 * - DefaultNameProvider: the constructor and createCache.
 */
import type { Scenario, Step } from "./messages.ts";

const DFT = "org.joda.time.DurationFieldType";
const DFT_D = "Lorg/joda/time/DurationFieldType;";
const UDF = "org.joda.time.field.UnsupportedDurationField";
const UDF_D = "Lorg/joda/time/field/UnsupportedDurationField;";
const FU = "org.joda.time.format.FormatUtils";
const DNP = "org.joda.time.tz.DefaultNameProvider";
const S = "Ljava/lang/String;";
const SB = "Ljava/lang/StringBuffer;";
const O = "Ljava/lang/Object;";

const TYPES = ["millis", "seconds", "minutes", "hours", "halfdays", "days", "weeks", "weekyears", "months", "years", "centuries", "eras"];
const FIELDS = ["MILLIS_TYPE", "SECONDS_TYPE", "MINUTES_TYPE", "HOURS_TYPE", "HALFDAYS_TYPE", "DAYS_TYPE", "WEEKS_TYPE", "WEEKYEARS_TYPE", "MONTHS_TYPE", "YEARS_TYPE", "CENTURIES_TYPE", "ERAS_TYPE"];

const scenarios: Scenario[] = [];

// ---- DurationFieldType -------------------------------------------------------------------------------
{
  const steps: Step[] = [];
  for (const t of TYPES) {
    steps.push({ static: DFT, method: t, desc: `()${DFT_D}`, args: [], as: t });
    steps.push({ call: t, method: "getName", desc: `()${S}`, args: [] });
    steps.push({ call: t, method: "toString", desc: `()${S}`, args: [] });
    steps.push({ get: t, field: "iOrdinal" });
    steps.push({ get: t, field: "iName" });
  }
  for (const f of FIELDS) steps.push({ get: DFT, field: f, as: `f_${f}` }, { call: `f_${f}`, method: "getName", desc: `()${S}`, args: [] });
  scenarios.push({ name: "DurationFieldType: the twelve standard types", steps });
}

// ---- UnsupportedDurationField ------------------------------------------------------------------------
const udf = (type: string, as: string): Step => ({ static: UDF, method: "getInstance", desc: `(${DFT_D})${UDF_D}`, args: [{ ref: type }], as });
const on = (r: string, method: string, desc: string, args: unknown[] = []): Step => ({ call: r, method, desc, args });
const reads = (r: string): Step[] => [
  on(r, "getType", `()${DFT_D}`),
  on(r, "getName", `()${S}`),
  on(r, "isSupported", "()Z"),
  on(r, "isPrecise", "()Z"),
  on(r, "getUnitMillis", "()J"),
  on(r, "hashCode", "()I"),
  on(r, "toString", `()${S}`),
  on(r, "add", "(JI)J", [0, 1]),
  on(r, "add", "(JJ)J", [1104537600000, -86400000]),
];
for (const t of ["years", "millis"]) {
  scenarios.push({
    name: `UnsupportedDurationField: ${t}, the cache, equals and every reached method`,
    steps: [
      { static: DFT, method: t, desc: `()${DFT_D}`, args: [], as: "t" },
      { static: DFT, method: t === "years" ? "months" : "seconds", desc: `()${DFT_D}`, args: [], as: "other" },
      udf("t", "a"), // the cache is null: made and filled
      udf("t", "b"), // from the cache: the same object
      udf("other", "m"),
      { new: UDF, desc: `(${DFT_D})V`, args: [{ ref: "t" }], as: "fresh" }, // the private constructor: same type, another object
      { same: ["a", "b"] },
      { same: ["a", "fresh"] },
      { same: ["a", "m"] },
      { get: "a", field: "iType", as: "it" },
      { same: ["it", "t"] },
      on("it", "getName", `()${S}`),
      ...reads("a"),
      on("a", "equals", `(${O})Z`, [{ ref: "a" }]),
      on("a", "equals", `(${O})Z`, [{ ref: "b" }]),
      on("a", "equals", `(${O})Z`, [{ ref: "fresh" }]),
      on("fresh", "equals", `(${O})Z`, [{ ref: "a" }]),
      on("a", "equals", `(${O})Z`, [{ ref: "m" }]),
      on("a", "equals", `(${O})Z`, [{ ref: "t" }]),
      on("a", "equals", `(${O})Z`, [null]),
      on("a", "compareTo", `(${O})I`, [{ ref: "m" }]),
      on("a", "compareTo", `(${O})I`, [null]),
      on("m", "getName", `()${S}`),
      on("m", "hashCode", "()I"),
      on("fresh", "toString", `()${S}`),
    ],
  });
}
scenarios.push({
  name: "UnsupportedDurationField: a null type",
  steps: [
    // Earlier scenarios filled the cache; a fresh class loader starts it at null again.
    { get: UDF, field: "cCache" },
    { static: UDF, method: "getInstance", desc: `(${DFT_D})${UDF_D}`, args: [null], as: "n" },
    { static: UDF, method: "getInstance", desc: `(${DFT_D})${UDF_D}`, args: [null], as: "n2" },
    { same: ["n", "n2"] },
    on("n", "equals", `(${O})Z`, [{ ref: "n2" }]),
    on("n", "getType", `()${DFT_D}`),
    on("n", "getName", `()${S}`),
    on("n", "hashCode", "()I"),
    on("n", "toString", `()${S}`),
    on("n", "add", "(JI)J", [0, 0]),
    on("n", "add", "(JJ)J", [0, 0]),
    on("n", "isSupported", "()Z"),
    on("n", "getUnitMillis", "()J"),
    { static: DFT, method: "years", desc: `()${DFT_D}`, args: [], as: "y" },
    udf("y", "a"),
    on("a", "equals", `(${O})Z`, [{ ref: "n" }]),
  ],
});

// ---- FormatUtils -------------------------------------------------------------------------------------
const VALUES = [0, 5, 9, 10, 42, 99, 100, 999, 1000, 9999, 10000, 99999, 100000, 999999, 1000000, 9999999, 10000000, 123456789, 999999999, 1000000000, 2147483647,
  -1, -9, -10, -42, -100, -10000, -1000000, -2147483647, -2147483648];
const SIZES = [0, 1, 2, 4, 7, 11, 12];
{
  const steps: Step[] = [];
  let k = 0;
  for (const v of VALUES) {
    for (const size of SIZES) {
      const b = `b${k++}`;
      steps.push({ stringBuffer: "x", as: b });
      steps.push({ static: FU, method: "appendPaddedInteger", desc: `(${SB}II)V`, args: [{ ref: b }, v, size] });
      steps.push({ text: b });
    }
  }
  steps.push({ static: FU, method: "appendPaddedInteger", desc: `(${SB}II)V`, args: [null, 5, 2] });
  steps.push({ static: FU, method: "appendPaddedInteger", desc: `(${SB}II)V`, args: [null, -5, 2] });
  scenarios.push({ name: "FormatUtils.appendPaddedInteger(StringBuffer, int, int)", steps });
}
{
  const steps: Step[] = [];
  let k = 0;
  for (const v of VALUES) {
    const b = `b${k++}`;
    steps.push({ stringBuffer: "", as: b });
    steps.push({ static: FU, method: "appendUnpaddedInteger", desc: `(${SB}I)V`, args: [{ ref: b }, v] });
    steps.push({ static: FU, method: "appendUnpaddedInteger", desc: `(${SB}I)V`, args: [{ ref: b }, v] });
    steps.push({ text: b });
  }
  steps.push({ static: FU, method: "appendUnpaddedInteger", desc: `(${SB}I)V`, args: [null, 7] });
  scenarios.push({ name: "FormatUtils.appendUnpaddedInteger(StringBuffer, int)", steps });
}
scenarios.push({
  name: "FormatUtils.parseTwoDigits",
  steps: [["2005-07-04", 0], ["2005-07-04", 2], ["2005-07-04", 5], ["2005-07-04", 8], ["ab", 0], ["1", 0], ["12", 1], ["12", -1], ["", 0], [null, 0]].map(
    ([text, pos]): Step => ({ static: FU, method: "parseTwoDigits", desc: `(${S}I)I`, args: [text, pos] }),
  ),
});
{
  const t35 = "2005-07-04T12:30:45.123+05:30 abcde"; // 35 characters: errorPos 0 keeps it whole (35 <= 0 + 32 + 3)
  const t36 = t35 + "f";
  const long = "2005-07-04T12:30:45.123+05:30 and a good deal of trailing text after it";
  const cases: [string | null, number][] = [
    ["2005-13-01", 0], ["2005-13-01", -5], ["2005-13-01", 5], ["2005-13-01", 9], ["2005-13-01", 10], ["2005-13-01", 11], ["", 0], ["", 1],
    [t35, 0], [t35, 1], [t36, 0], [t36, 1], [t36, 35], [t36, 36], [long, 0], [long, 3], [long, 40], [long, long.length - 1], [long, long.length],
    [long, 2147483647], ["2005", 2147483647], [null, 0],
  ];
  scenarios.push({
    name: "FormatUtils.createErrorMessage",
    steps: [
      ...cases.map(([text, pos]): Step => ({ static: FU, method: "createErrorMessage", desc: `(${S}I)${S}`, args: [text, pos] })),
      // A step that throws leaves its ref unset; the harness steps that read it then record {"noRef": true}.
      { static: FU, method: "createErrorMessage", desc: `(${S}I)${S}`, args: [null, 0], as: "err" },
      { text: "err" },
      { same: ["err", "err"] },
    ],
  });
}

// ---- DefaultNameProvider -----------------------------------------------------------------------------
scenarios.push({
  name: "DefaultNameProvider: constructor and createCache",
  steps: [
    { new: DNP, desc: "()V", args: [], as: "p" },
    { get: "p", field: "iByLocaleCache" },
    on("p", "createCache", "()Ljava/util/HashMap;"),
  ],
});

process.stdout.write(JSON.stringify(scenarios, null, 1) + "\n");
