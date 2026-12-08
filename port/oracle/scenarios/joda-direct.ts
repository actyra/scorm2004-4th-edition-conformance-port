/**
 * Call scenarios for the Joda cycle's core batch (phase1/joda-core): reached members that neither
 * joda-format (ADL's own use, through DateTimeValidator) nor joda-chrono (the chronologies and their
 * fields) calls, driven directly. For oracle/call-oracle.js:
 *
 *   node --experimental-strip-types oracle/scenarios/joda-direct.ts > oracle/scenarios/joda-direct.json
 *   npm run oracle -- call oracle/scenarios/joda-direct.json oracle/golden/joda-direct.json
 *
 * - printers: the slice reaches every DateTimePrinter's printTo through the interface, but the ISO
 *   printers it builds print the second's fraction with appendMillisOfSecond, so Fraction, UnpaddedNumber
 *   and most of TimeZoneOffset never print there. Each is built with its reached constructor, wrapped in a
 *   DateTimeFormatter by the reached (DateTimePrinter, DateTimeParser) constructor, and printed with
 *   print(ReadableInstant), so the golden records the text. The chronologies vary the fields and the zone:
 *   ISO in New York, ISO in a fixed zone of +01:30:15.123 (an offset with seconds and milliseconds), ISO in
 *   UTC, DateTimeZone$1 zoned to New York, whose UTC fields are unsupported (the printers' fallbacks), and
 *   DateTimeZone$1 itself, whose zone is null.
 * - composite: a builder of two printer-only formatters, whose Composite has no parsers.
 * - bucket: DateTimeParserBucket's getters and setZone, and computeMillis over saved fields whose range
 *   and duration fields are supported or not in each order (SavedField.compareReverse's arms).
 * - zones and utilities: FixedDateTimeZone's null id check, CachedDateTimeZone.forZone of a cached zone,
 *   DateTimeUtils.getInstantChronology(null), DateTimeFormatter.withChronology.
 */
import "../../src/org/joda/time/cycle.ts";
import { classForName } from "../../src/java/classes.ts";
import { replay } from "../../test/lib/call-replay.ts";
import type { Scenario, Step } from "./messages.ts";

const S = "Ljava/lang/String;";
const DTZ = "org.joda.time.DateTimeZone";
const DTZ_D = "Lorg/joda/time/DateTimeZone;";
const CHRONO_D = "Lorg/joda/time/Chronology;";
const ISO = "org.joda.time.chrono.ISOChronology";
const ISO_D = "Lorg/joda/time/chrono/ISOChronology;";
const DTFT = "org.joda.time.DateTimeFieldType";
const DTFT_D = "Lorg/joda/time/DateTimeFieldType;";
const DT = "org.joda.time.DateTime";
const FMT = "org.joda.time.format.DateTimeFormatter";
const FMT_D = "Lorg/joda/time/format/DateTimeFormatter;";
const PRINTER_D = "Lorg/joda/time/format/DateTimePrinter;";
const PARSER_D = "Lorg/joda/time/format/DateTimeParser;";
const BUILDER = "org.joda.time.format.DateTimeFormatterBuilder";
const BUILDER_D = "Lorg/joda/time/format/DateTimeFormatterBuilder;";
const BUCKET = "org.joda.time.format.DateTimeParserBucket";
const FIXED = "org.joda.time.tz.FixedDateTimeZone";

const call = (r: string, method: string, desc: string, args: unknown[], as?: string): Step =>
  as === undefined ? { call: r, method, desc, args } : { call: r, method, desc, args, as };
const ref = (r: string) => ({ ref: r });

// The fixed zone's offset: 1 h 30 min 15.123 s.
const ODD_OFFSET = 5415123;

const setup: Step[] = [
  { static: DTZ, method: "forID", desc: `(${S})${DTZ_D}`, args: ["UTC"], as: "utc" },
  { static: DTZ, method: "forID", desc: `(${S})${DTZ_D}`, args: ["America/New_York"], as: "ny" },
  { new: FIXED, desc: `(${S}${S}II)V`, args: ["Odd", null, ODD_OFFSET, ODD_OFFSET], as: "odd" },
  { static: ISO, method: "getInstance", desc: `(${DTZ_D})${ISO_D}`, args: [{ ref: "ny" }], as: "isoNy" },
  { static: ISO, method: "getInstance", desc: `(${DTZ_D})${ISO_D}`, args: [{ ref: "odd" }], as: "isoOdd" },
  { static: ISO, method: "getInstanceUTC", desc: `()${ISO_D}`, args: [], as: "isoUtc" },
  { new: "org.joda.time.DateTimeZone$1", desc: "()V", args: [], as: "dtz1" },
  { static: "org.joda.time.chrono.ZonedChronology", method: "getInstance", desc: `(${CHRONO_D}${DTZ_D})Lorg/joda/time/chrono/ZonedChronology;`, args: [{ ref: "dtz1" }, { ref: "ny" }], as: "zdtz1" },
];
// DateTimeZone$1 itself has no zone, so DateTimeFormatter.printTo fails on it before any printer runs;
// zoned to New York it has one, and its UTC fields are still unsupported.
const CHRONOS = ["isoNy", "isoOdd", "isoUtc", "zdtz1", "dtz1"];

// Instants, as DateTimes in each chronology: a whole second, half a second, a millisecond, 12:34:56.789,
// the epoch, and a day in year -1.
const INSTANT_MILLIS = [1128774896000, 1128774896500, 1128774896001, 1128774896789, 0, -62184499200000];

function instants(): Step[] {
  const steps: Step[] = [];
  CHRONOS.forEach((c) => INSTANT_MILLIS.forEach((t, i) => steps.push({ new: DT, desc: `(J${CHRONO_D})V`, args: [t, ref(c)], as: `t_${c}_${i}` })));
  return steps;
}

/** print(ReadableInstant) of every instant, by `fmt` and by `fmt` with each chronology. */
function printAll(fmt: string): Step[] {
  const steps: Step[] = [];
  CHRONOS.forEach((c) => {
    const f = `${fmt}_${c}`;
    steps.push(call(fmt, "withChronology", `(${CHRONO_D})${FMT_D}`, [ref(c)], f));
    CHRONOS.forEach((tc) => INSTANT_MILLIS.forEach((_t, i) => steps.push(call(f, "print", "(Lorg/joda/time/ReadableInstant;)Ljava/lang/String;", [ref(`t_${tc}_${i}`)]))));
  });
  return steps;
}

/** A formatter printing with `printer` only. */
const wrap = (printer: string, as: string): Step => ({ new: FMT, desc: `(${PRINTER_D}${PARSER_D})V`, args: [ref(printer), null], as });

const scenarios: Scenario[] = [];

// Fraction: each maximum digit count getFractionData knows (1 to 18) and one past it, with minimum digit
// counts below, at and above the printed length, over the fields of a second, a minute and an hour.
{
  const steps: Step[] = [...setup, ...instants()];
  const types = ["SECOND_OF_DAY_TYPE", "MINUTE_OF_DAY_TYPE", "HOUR_OF_DAY_TYPE"];
  for (const t of types) steps.push({ get: DTFT, field: t, as: t });
  const shapes: [number, number][] = [];
  for (let max = 1; max <= 19; max++) shapes.push([0, max], [max, max]);
  // The constructor caps the maximum at 18 and leaves a smaller one alone; 0 and -1 reach the switch's default.
  shapes.push([1, 9], [3, 9], [9, 3], [5, 2], [0, 0], [0, -1]);
  let n = 0;
  for (const t of types) {
    for (const [min, max] of shapes) {
      const p = `frac${n}`;
      steps.push({ new: `${BUILDER}$Fraction`, desc: `(${DTFT_D}II)V`, args: [ref(t), min, max], as: p }, wrap(p, `fmt${n}`));
      steps.push(call(`fmt${n}`, "print", "(Lorg/joda/time/ReadableInstant;)Ljava/lang/String;", [ref("t_isoNy_3")]));
      n++;
    }
  }
  // Every instant and chronology through one fraction of the second, and one of the hour.
  steps.push({ new: `${BUILDER}$Fraction`, desc: `(${DTFT_D}II)V`, args: [ref("SECOND_OF_DAY_TYPE"), 1, 9], as: "fs" }, wrap("fs", "fmtS"), ...printAll("fmtS"));
  steps.push({ new: `${BUILDER}$Fraction`, desc: `(${DTFT_D}II)V`, args: [ref("HOUR_OF_DAY_TYPE"), 3, 18], as: "fh" }, wrap("fh", "fmtH"), ...printAll("fmtH"));
  scenarios.push({ name: "printers-fraction", steps });
}

// UnpaddedNumber: years (signed), hours and the millisecond, in every chronology.
{
  const steps: Step[] = [...setup, ...instants()];
  const cases: [string, number, boolean][] = [["YEAR_TYPE", 9, true], ["HOUR_OF_DAY_TYPE", 2, false], ["MILLIS_OF_SECOND_TYPE", 3, false], ["ERA_TYPE", 1, false]];
  cases.forEach(([t, digits, signed], i) => {
    steps.push({ get: DTFT, field: t, as: t });
    steps.push({ new: `${BUILDER}$UnpaddedNumber`, desc: `(${DTFT_D}IZ)V`, args: [ref(t), digits, signed], as: `u${i}` }, wrap(`u${i}`, `fu${i}`), ...printAll(`fu${i}`));
  });
  scenarios.push({ name: "printers-unpadded", steps });
}

// TimeZoneOffset: with and without zero-offset text and separators, every field range, in every zone
// (DateTimeZone$1's is null, which prints nothing).
{
  const steps: Step[] = [...setup, ...instants()];
  let n = 0;
  for (const zeroText of ["Z", null]) {
    for (const seps of [true, false]) {
      for (const [minF, maxF] of [[1, 1], [2, 2], [2, 4], [3, 3], [4, 4], [1, 4]]) {
        steps.push({ new: `${BUILDER}$TimeZoneOffset`, desc: `(${S}ZII)V`, args: [zeroText, seps, minF, maxF], as: `z${n}` }, wrap(`z${n}`, `fz${n}`), ...printAll(`fz${n}`));
        n++;
      }
    }
  }
  scenarios.push({ name: "printers-offset", steps });
}

// A Composite of printers only: the builder's elements are two printer-only formatters.
{
  const steps: Step[] = [...setup, ...instants(), { get: DTFT, field: "YEAR_TYPE", as: "YEAR_TYPE" }];
  steps.push({ new: `${BUILDER}$UnpaddedNumber`, desc: `(${DTFT_D}IZ)V`, args: [ref("YEAR_TYPE"), 9, true], as: "u" }, wrap("u", "fu"));
  steps.push({ new: `${BUILDER}$TimeZoneOffset`, desc: `(${S}ZII)V`, args: ["Z", true, 2, 4], as: "z" }, wrap("z", "fz"));
  steps.push({ new: BUILDER, desc: "()V", args: [], as: "b" });
  steps.push(call("b", "append", `(${FMT_D})${BUILDER_D}`, [ref("fu")]), call("b", "append", `(${FMT_D})${BUILDER_D}`, [ref("fz")]));
  steps.push(call("b", "toFormatter", `()${FMT_D}`, [], "both"), ...printAll("both"));
  steps.push(call("both", "getParser", `()${PARSER_D}`, []));
  steps.push(call("both", "parseMillis", `(${S})J`, ["2005Z"]));
  // getFormatter's shapes: one printer-only element (a printer with no parser), and one element whose
  // printer and parser differ (the formatter of UnpaddedNumber and a Fraction parser), each alone in a builder.
  steps.push({ new: BUILDER, desc: "()V", args: [], as: "b1" }, call("b1", "append", `(${FMT_D})${BUILDER_D}`, [ref("fu")]));
  steps.push(call("b1", "toFormatter", `()${FMT_D}`, [], "one"), ...printAll("one"), call("one", "parseMillis", `(${S})J`, ["2005"]));
  steps.push({ get: DTFT, field: "SECOND_OF_DAY_TYPE", as: "SECOND_OF_DAY_TYPE" });
  steps.push({ new: `${BUILDER}$Fraction`, desc: `(${DTFT_D}II)V`, args: [ref("SECOND_OF_DAY_TYPE"), 1, 9], as: "fr" });
  steps.push({ new: FMT, desc: `(${PRINTER_D}${PARSER_D})V`, args: [ref("u"), ref("fr")], as: "mixed" });
  steps.push({ new: BUILDER, desc: "()V", args: [], as: "b2" }, call("b2", "append", `(${FMT_D})${BUILDER_D}`, [ref("mixed")]));
  steps.push(call("b2", "toFormatter", `()${FMT_D}`, [], "two"), ...printAll("two"), call("two", "parseMillis", `(${S})J`, ["5"]));
  // append(DateTimePrinter, DateTimeParser[]) with a printer and no parsers: checkPrinter, then the refusal.
  steps.push({ new: BUILDER, desc: "()V", args: [], as: "b3" });
  steps.push(call("b3", "append", `(${PRINTER_D}[${PARSER_D})${BUILDER_D}`, [ref("u"), null]), call("b3", "append", `(${PRINTER_D}[${PARSER_D})${BUILDER_D}`, [null, null]));
  // A StringLiteral: the slice's only one ("-W") is in the week-date formatters, which it parses with only.
  steps.push({ new: `${BUILDER}$StringLiteral`, desc: `(${S})V`, args: ["-W"], as: "lit" }, wrap("lit", "flit"), ...printAll("flit"));
  scenarios.push({ name: "composite-printers-only", steps });
}

// DateTimeParserBucket: getters, setZone, and computeMillis over pairs of saved fields. The field types
// are chosen for their range and duration fields: era (no range), centuryOfEra and year (range: eras,
// unsupported), monthOfYear and weekOfWeekyear (range: years and weekyears), hourOfDay (range: days),
// millisOfSecond (range: seconds).
{
  const steps: Step[] = [...setup];
  const types = ["ERA_TYPE", "CENTURY_OF_ERA_TYPE", "YEAR_TYPE", "YEAR_OF_ERA_TYPE", "MONTH_OF_YEAR_TYPE", "WEEK_OF_WEEKYEAR_TYPE", "HOUR_OF_DAY_TYPE", "MILLIS_OF_SECOND_TYPE"];
  const values: Record<string, number> = { ERA_TYPE: 1, CENTURY_OF_ERA_TYPE: 20, YEAR_TYPE: 2005, YEAR_OF_ERA_TYPE: 2005, MONTH_OF_YEAR_TYPE: 10, WEEK_OF_WEEKYEAR_TYPE: 40, HOUR_OF_DAY_TYPE: 12, MILLIS_OF_SECOND_TYPE: 789 };
  for (const t of types) steps.push({ get: DTFT, field: t, as: t });
  const bucket = (as: string, chrono: string): Step => ({ new: BUCKET, desc: `(J${CHRONO_D}Ljava/util/Locale;Ljava/lang/Integer;)V`, args: [0, ref(chrono), null, null], as });
  steps.push(bucket("b0", "isoUtc"));
  steps.push(call("b0", "getZone", `()${DTZ_D}`, []), call("b0", "getOffset", "()I", []), call("b0", "getChronology", `()${CHRONO_D}`, []));
  for (const z of ["ny", "utc", null, "odd"]) {
    steps.push(call("b0", "setZone", `(${DTZ_D})V`, [z === null ? null : ref(z)]), call("b0", "getZone", `()${DTZ_D}`, []), call("b0", "getOffset", "()I", []));
  }
  steps.push(call("b0", "setOffset", "(I)V", [3600000]), call("b0", "getOffset", "()I", []), call("b0", "computeMillis", "(Z)J", [false]));
  let n = 1;
  for (const a of types) {
    for (const b of types) {
      if (a === b) continue;
      const k = `b${n++}`;
      steps.push(bucket(k, "isoUtc"));
      steps.push(call(k, "saveField", `(${DTFT_D}I)V`, [ref(a), values[a]]), call(k, "saveField", `(${DTFT_D}I)V`, [ref(b), values[b]]));
      steps.push(call(k, "computeMillis", "(Z)J", [false]), call(k, "computeMillis", "(Z)J", [true]));
    }
  }
  // The same in DateTimeZone$1, whose fields are all unsupported.
  for (const [a, b] of [["YEAR_TYPE", "MONTH_OF_YEAR_TYPE"], ["ERA_TYPE", "HOUR_OF_DAY_TYPE"]]) {
    const k = `b${n++}`;
    steps.push(bucket(k, "dtz1"));
    steps.push(call(k, "saveField", `(${DTFT_D}I)V`, [ref(a), values[a]]), call(k, "saveField", `(${DTFT_D}I)V`, [ref(b), values[b]]));
    steps.push(call(k, "computeMillis", "(Z)J", [false]));
  }
  scenarios.push({ name: "bucket", steps });
}

// Zones and utilities.
{
  const steps: Step[] = [...setup];
  steps.push({ new: FIXED, desc: `(${S}${S}II)V`, args: [null, null, 0, 0] });
  steps.push({ new: FIXED, desc: `(${S}${S}II)V`, args: [null, "Name", 3600000, 0] });
  steps.push({ static: "org.joda.time.tz.CachedDateTimeZone", method: "forZone", desc: `(${DTZ_D})Lorg/joda/time/tz/CachedDateTimeZone;`, args: [ref("ny")], as: "cny" });
  steps.push({ same: ["ny", "cny"] });
  steps.push({ static: "org.joda.time.tz.CachedDateTimeZone", method: "forZone", desc: `(${DTZ_D})Lorg/joda/time/tz/CachedDateTimeZone;`, args: [ref("odd")], as: "codd" });
  steps.push(call("codd", "getOffset", "(J)I", [0]), call("codd", "isFixed", "()Z", []), call("codd", "nextTransition", "(J)J", [0]));
  steps.push({ static: "org.joda.time.DateTimeUtils", method: "getInstantChronology", desc: `(Lorg/joda/time/ReadableInstant;)${CHRONO_D}`, args: [null] });
  steps.push({ static: "org.joda.time.format.ISODateTimeFormat", method: "dateTime", desc: `()${FMT_D}`, args: [], as: "dt" });
  steps.push(call("dt", "withChronology", `(${CHRONO_D})${FMT_D}`, [null], "dtNull"), { same: ["dt", "dtNull"] });
  steps.push(call("dt", "withChronology", `(${CHRONO_D})${FMT_D}`, [ref("isoUtc")], "dtUtc"));
  steps.push(call("dtUtc", "withChronology", `(${CHRONO_D})${FMT_D}`, [ref("isoUtc")], "dtUtc2"), { same: ["dtUtc", "dtUtc2"] });
  steps.push({ new: DT, desc: `(J${CHRONO_D})V`, args: [1128774896789, ref("isoNy")], as: "t" });
  // equals and compareTo of the same instant in distinct chronologies.
  steps.push({ new: DT, desc: `(J${CHRONO_D})V`, args: [1128774896789, ref("isoUtc")], as: "tUtc" });
  steps.push({ new: DT, desc: `(J${CHRONO_D})V`, args: [1128774896789, ref("zdtz1")], as: "tZ" });
  for (const [a, b] of [["t", "tUtc"], ["tUtc", "t"], ["t", "tZ"], ["tZ", "tUtc"]]) {
    steps.push(call(a, "equals", "(Ljava/lang/Object;)Z", [ref(b)]), call(a, "compareTo", "(Ljava/lang/Object;)I", [ref(b)]));
  }
  for (const f of ["dt", "dtUtc"]) steps.push(call(f, "print", "(Lorg/joda/time/ReadableInstant;)Ljava/lang/String;", [ref("t")]));
  steps.push(call("dtUtc", "parseDateTime", `(${S})Lorg/joda/time/DateTime;`, ["2005-10-08T12:34:56.789-04:00"], "p"), call("p", "toString", `()${S}`, []));
  // ISOYearOfEraDateTimeField.INSTANCE, the year of era ISOChronology divides into centuries and years of
  // century. Those wrappers read its minimum only to divide it by 100, where 0 and 1 agree, so its own
  // methods are called directly: the bounds, and each method at years after, at and before year 0.
  steps.push({ get: "org.joda.time.chrono.ISOYearOfEraDateTimeField", field: "INSTANCE", as: "yoe" });
  steps.push(call("yoe", "getMinimumValue", "()I", []), call("yoe", "getMaximumValue", "()I", []));
  const YEARS: unknown[] = [1128774896789, -62167219200000, -62167219200001, -62198755200000, -125035027200001];
  for (const t of YEARS) {
    steps.push(call("yoe", "get", "(J)I", [t]), call("yoe", "roundFloor", "(J)J", [t]), call("yoe", "remainder", "(J)J", [t]));
    for (const v of [-1, 0, 1, 2005, 292278993, 292278994]) steps.push(call("yoe", "set", "(JI)J", [t, v]));
    for (const v of [-2006, -1, 0, 1]) steps.push(call("yoe", "add", "(JI)J", [t, v]));
  }
  scenarios.push({ name: "zones-and-utilities", steps });
}

// The ISO formatters the slice reaches, each walked through its own objects: the formatter's printer and
// parser, a Composite's printers and parsers, a MatchingParser's parsers, by field and array element (the
// walk is found by replaying the translation level by level; the golden records the jar's objects for the
// same steps). Every node gets the estimate methods its class has, which nothing else reads where a result
// shows them. Then each formatter prints every instant and parses a fixed set of texts, among them fields
// one digit longer than their element allows and the empty text, by parseMillis and by parseDateTime.
{
  const ISO_FMT = "org.joda.time.format.ISODateTimeFormat";
  const FACTORIES = ["dateElementParser", "timeElementParser", "dateTimeParser", "date", "tTime", "dateTime", "yearMonthDay", "hourMinuteSecondMillis"];
  const TEXTS = [
    "", "2005", "2005-10", "2005-10-08", "2005-10-081", "2005-W40", "2005-W401", "2005-W40-6", "2005-W40-12", "2005-281", "2005-2811",
    "T12", "12", "12:34", "12:345", "12:34:56", "12:34:567", "12:34:56.789", "12:34:56.7891", "T12:34:56.789",
    "2005-10-08T12", "2005-10-08T12:345", "2005-10-08T12:34:567", "2005-10-08T12:34:56.789", "2005-10-08T12:34:56.789Z",
  ];
  for (const factory of FACTORIES) {
    const steps: Step[] = [...setup, ...instants(), { static: ISO_FMT, method: factory, desc: `()${FMT_D}`, args: [], as: "f" }];
    let frontier = ["f"];
    while (frontier.length > 0) {
      const got = replay({ name: "probe", steps });
      const kind = new Map<string, string>();
      steps.forEach((s, i) => {
        const r = got[i].ret as { obj?: string; array?: number } | null | undefined;
        if (s.as === undefined || r === null || typeof r !== "object") return;
        if (typeof r.obj === "string") kind.set(s.as, r.obj);
        else if (typeof r.array === "number") kind.set(s.as, `[${r.array}`);
      });
      const next: string[] = [];
      for (const r of frontier) {
        const k = kind.get(r);
        if (k === undefined) continue;
        if (k.startsWith("[")) {
          for (let i = 0; i < Number(k.slice(1)); i++) {
            steps.push({ element: r, index: i, as: `${r}_${i}` });
            next.push(`${r}_${i}`);
          }
          continue;
        }
        const fields = k === FMT ? ["iPrinter", "iParser"] : k.endsWith("$Composite") ? ["iPrinters", "iParsers"] : k.endsWith("$MatchingParser") ? ["iParsers"] : [];
        for (const field of fields) {
          steps.push({ get: r, field, as: `${r}_${field}` });
          next.push(`${r}_${field}`);
        }
        if (k === FMT) continue;
        const proto = (classForName(k) as unknown as { prototype: Record<string, unknown> } | undefined)?.prototype;
        if (typeof proto?.estimatePrintedLength === "function") steps.push(call(r, "estimatePrintedLength", "()I", []));
        if (typeof proto?.estimateParsedLength === "function") steps.push(call(r, "estimateParsedLength", "()I", []));
        // A printer prints on its own too, so elements of the parse-only formatters (dateElementParser and
        // dateTimeParser hold printing elements nothing prints with) show their minimum digits.
        if (typeof proto?.printTo$StringBufferJChronologyIDateTimeZoneLocale === "function") {
          for (const t of [1128774896789, -62184499200000]) {
            steps.push({ stringBuffer: "", as: "buf" });
            steps.push(call(r, "printTo", `(Ljava/lang/StringBuffer;J${CHRONO_D}I${DTZ_D}Ljava/util/Locale;)V`, [ref("buf"), t, ref("isoUtc"), 0, ref("utc"), null]));
            steps.push({ text: "buf" });
          }
        }
      }
      frontier = next;
    }
    steps.push(...printAll("f"));
    TEXTS.forEach((text, i) => {
      steps.push(call("f", "parseMillis", `(${S})J`, [text]));
      steps.push(call("f", "parseDateTime", `(${S})Lorg/joda/time/DateTime;`, [text], `d${i}`), call(`d${i}`, "getMillis", "()J", []));
    });
    scenarios.push({ name: `iso-${factory}`, steps });
  }
}

process.stdout.write(JSON.stringify(scenarios, null, 1) + "\n");
