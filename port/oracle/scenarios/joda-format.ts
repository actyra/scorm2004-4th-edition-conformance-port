/**
 * Call scenarios for the Joda cycle's core batch (phase1/joda-core), from the side ADL uses it: the
 * pattern of DateTimeValidator.compare (decompiled cmidatamodel org/adl/datamodels/datatypes/
 * DateTimeValidator.java), which is the only ADL code that calls Joda-Time:
 *
 *   DateTimeFormatter f = ISODateTimeFormat.dateTimeParser();
 *   DateTime d = f.parseDateTime(s);
 *   d = new DateTime(d.getYear(), d.getMonthOfYear(), d.getDayOfMonth(), d.getHourOfDay(),
 *                    d.getMinuteOfHour(), d.getSecondOfMinute(), 0);
 *   ... d.equals(d2)
 *
 * For oracle/call-oracle.js:
 *
 *   node --experimental-strip-types oracle/scenarios/joda-format.ts > oracle/scenarios/joda-format.json
 *   npm run oracle -- call oracle/scenarios/joda-format.json oracle/golden/joda-format.json
 *
 * Every input is parsed, and each result read the way compare reads it (the six getters), plus what the
 * slice reaches on a DateTime besides: getMillis, getChronology, toString (ISODateTimeFormat.dateTime's
 * printer), hashCode, equals and compareTo. Each result is rebuilt with the seven-int constructor from the
 * values the getters return, as compare does: the scenario cannot pass a returned int on, so the rebuild
 * takes the values the input names, and only inputs without an offset are rebuilt (their fields in the
 * default zone are the ones written). The (long, Chronology) constructor is driven with the parse result's
 * chronology.
 *
 * The corpus covers the forms the parser accepts (calendar, week and ordinal dates, a time alone,
 * fractions of the hour, minute and second, Z and numeric offsets), SCORM timestamps from the RTE book's
 * time(second,10,0) examples, field-range violations (the IllegalFieldValueException message is compared),
 * malformed text, null, and local times in New York's 2005 spring gap and fall overlap. It runs under five
 * default zones: the pinned America/New_York, UTC, Australia/Sydney (southern DST), Asia/Kolkata (a
 * half-hour offset with no DST) and the custom id GMT+05:30 (a fixed zone).
 */
import type { Scenario, Step } from "./messages.ts";

const ISO = "org.joda.time.format.ISODateTimeFormat";
const DTF = "Lorg/joda/time/format/DateTimeFormatter;";
const DT = "org.joda.time.DateTime";
const DT_D = "Lorg/joda/time/DateTime;";
const CHRONO_D = "Lorg/joda/time/Chronology;";
const S = "Ljava/lang/String;";
const O = "Ljava/lang/Object;";

const call = (r: string, method: string, desc: string, args: unknown[] = [], as?: string): Step => (as === undefined ? { call: r, method, desc, args } : { call: r, method, desc, args, as });

/** The reads compare makes, and the rest the slice reaches on a DateTime. */
function reads(d: string): Step[] {
  return [
    call(d, "getMillis", "()J"),
    call(d, "getChronology", `()${CHRONO_D}`),
    call(d, "getYear", "()I"),
    call(d, "getMonthOfYear", "()I"),
    call(d, "getDayOfMonth", "()I"),
    call(d, "getHourOfDay", "()I"),
    call(d, "getMinuteOfHour", "()I"),
    call(d, "getSecondOfMinute", "()I"),
    call(d, "toString", `()${S}`),
    call(d, "hashCode", "()I"),
  ];
}

const CALENDAR = /^(-?\d{4,})-(\d\d)-(\d\d)(?:T(\d\d)(?::(\d\d)(?::(\d\d))?)?)?/;

/** The seven ints compare passes, when the input names them without an offset: its fields as written. */
function fieldsOf(s: string | null): number[] | null {
  if (s === null || /(Z|[+-]\d\d(:?\d\d)?)$/.test(s.slice(10))) return null;
  const m = CALENDAR.exec(s);
  if (m === null) return null;
  return [Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4] ?? 0), Number(m[5] ?? 0), Number(m[6] ?? 0), 0];
}

// Inputs. Groups are kept apart so a mismatch names its group.
const VALID: (string | null)[] = [
  // Calendar dates, every precision.
  "2005", "2005-10", "2005-10-08", "2005-10-08T12", "2005-10-08T12:34", "2005-10-08T12:34:56",
  "2005-10-08T12:34:56.7", "2005-10-08T12:34:56.78", "2005-10-08T12:34:56.789", "2005-10-08T12:34:56.7891234567",
  "2005-10-08T12:34:56,5",
  // Offsets.
  "2005-10-08T12:34:56Z", "2005-10-08T12:34:56+05:00", "2005-10-08T12:34:56-05:30", "2005-10-08T12:34:56+05",
  "2005-10-08T12:34:56+0530", "2005-10-08T12:34:56.78-05:00", "2005-10-08T12:34Z", "2005-10-08T12Z", "2005-10-08Z",
  "2005-10-08T12:34:56+00:00", "2005-10-08T12:34:56-00:00", "2005-10-08T12:34:56+23:59", "2005-10-08T12:34:56-12:00:30",
  // Offsets with seconds and milliseconds (appendTimeZoneOffset("Z", true, 2, 4) parses down to the millisecond).
  "2005-10-08T12:34:56+05:30:15", "2005-10-08T12:34:56+05:30:15.123", "2005-10-08T12:34:56+053015",
  "2005-10-08T12:34:56+053015123", "2005-10-08T12:34:56+05:30:15,5",
  // Fractions of the hour and the minute.
  "2005-10-08T12.5", "2005-10-08T12,25", "2005-10-08T12:30.5", "2005-10-08T12:30,75",
  // Week and ordinal dates.
  "2005-W40", "2005-W40-6", "2005-W01-1", "2004-W53-7", "2009-W53-1", "2005-281", "2004-366", "2005-001",
  "2005-W40-6T12:34:56", "2005-281T08:00Z",
  // A time alone (the date from 1970-01-01).
  "T12", "T12:34", "T12:34:56", "T12:34:56.789", "T12:34:56Z", "T12:34:56-05:00", "T00:00", "T23:59:59.999",
  // SCORM timestamps (RTE book: time(second,10,0), YYYY[-MM[-DD[Thh[:mm[:ss[.s[TZD]]]]]]]).
  "2003-07-25T03:00:00", "1970-01-01", "1970-01-01T00:00:00Z", "2038-01-19T03:14:07", "1969-12-31T23:59:59Z",
  "2005-10-08T12:34:56.7+02:30", "2000-02-29", "2000-02-29T23:59:59.99",
  // Years at the edges of the four-digit field and beyond.
  "0001-01-01", "0000-01-01", "-0001-01-01", "9999-12-31T23:59:59", "10000-01-01", "-292275054-01-01",
  // New York's 2005 spring gap and fall overlap, as local times.
  "2005-04-03T02:30", "2005-04-03T01:59:59", "2005-04-03T03:00", "2005-10-30T01:30", "2005-10-30T00:59:59",
  "2005-10-30T02:00",
  // Sydney's 2005 changes, as local times.
  "2005-03-27T02:30", "2005-10-30T02:30",
];

const INVALID: (string | null)[] = [
  // Field ranges.
  "2005-13", "2005-00", "2005-02-29", "2005-04-31", "2005-10-32", "2005-10-00", "2005-10-08T24", "2005-10-08T24:00",
  "2005-10-08T23:60", "2005-10-08T23:59:60", "2005-W54", "2005-W00", "2005-W40-8", "2005-W40-0", "2005-000",
  "2005-366", "2005-10-08T12:34:56+24:00", "2005-10-08T12:34:56+05:60",
  // Malformed text.
  null, "", " 2005", "2005 ", "abc", "2005-", "2005-1-08", "2005-10-8", "2005-10-08X", "2005-10-08t12",
  "2005-10-08T", "2005-10-08T12:", "2005-10-08T12:34:56.", "2005-10-08T12:34:56-", "2005-10-08T12:34:56+5",
  "2005/10/08", "20051008", "2005-10-08T1234", "T", "-", "+2005", "2005-W4", "2005-28", "２００５",
  // Malformed offsets: seconds out of range or short, a letter among the digits, a trailing separator.
  "2005-10-08T12:34:56+05:30:60", "2005-10-08T12:34:56+05:30:1", "2005-10-08T12:34:56+05:3x", "2005-10-08T12:34:56+05:30:",
  "2005-10-08T12:34:56+05x", "2005-10-08T12:34:56+0530x", "2005-10-08T12:34:56+05:30:15.", "2005-10-08T12:34:56+05:30:15.1x",
  "2005-10-08T12:34:56+05:30x15", "2005-10-08T12:34:56+05:", "2005-10-08T12:34:56+05:x",
];

function corpusScenario(name: string, inputs: (string | null)[], zone?: string): Scenario {
  const steps: Step[] = [{ static: ISO, method: "dateTimeParser", desc: `()${DTF}`, args: [], as: "p" }];
  inputs.forEach((s, i) => {
    const d = `d${i}`;
    steps.push(call("p", "parseDateTime", `(${S})${DT_D}`, [s], d), ...reads(d));
    const f = fieldsOf(s);
    if (f !== null) {
      const r = `r${i}`;
      steps.push({ new: DT, desc: "(IIIIIII)V", args: f, as: r }, ...reads(r));
      steps.push(call(d, "equals", `(${O})Z`, [{ ref: r }]), call(r, "equals", `(${O})Z`, [{ ref: d }]), call(d, "compareTo", `(${O})I`, [{ ref: r }]));
    }
  });
  return zone === undefined ? { name, steps } : { name, steps, zone };
}

/** equals and compareTo across results: the same instant written in different ways, and different ones. */
function comparisons(zone?: string): Scenario {
  const pairs: [string, string][] = [
    ["2005-10-08T12:00:00Z", "2005-10-08T07:00:00-05:00"],
    ["2005-10-08T12:00:00Z", "2005-10-08T12:00:00.000Z"],
    ["2005-10-08T12:00:00Z", "2005-10-08T12:00:00.001Z"],
    ["2005-10-08T12:00:00.001Z", "2005-10-08T12:00:00Z"],
    ["2005-10-08T12:00:00Z", "2005-10-08T12:00:00"],
    ["2005-W40-6", "2005-10-08"],
    ["2005-281", "2005-10-08"],
    ["T12:00Z", "1970-01-01T12:00Z"],
    ["2005-10-08T12.5", "2005-10-08T12:30"],
  ];
  const steps: Step[] = [{ static: ISO, method: "dateTimeParser", desc: `()${DTF}`, args: [], as: "p" }];
  pairs.forEach(([a, b], i) => {
    steps.push(call("p", "parseDateTime", `(${S})${DT_D}`, [a], `a${i}`), call("p", "parseDateTime", `(${S})${DT_D}`, [b], `b${i}`));
    steps.push(
      call(`a${i}`, "equals", `(${O})Z`, [{ ref: `b${i}` }]),
      call(`a${i}`, "compareTo", `(${O})I`, [{ ref: `b${i}` }]),
      call(`b${i}`, "compareTo", `(${O})I`, [{ ref: `a${i}` }]),
      call(`a${i}`, "hashCode", "()I"),
      call(`b${i}`, "hashCode", "()I"),
    );
  });
  steps.push(
    call("a0", "equals", `(${O})Z`, [{ ref: "a0" }]),
    call("a0", "equals", `(${O})Z`, [null]),
    call("a0", "equals", `(${O})Z`, ["2005-10-08T12:00:00Z"]),
    call("a0", "compareTo", `(${O})I`, [{ ref: "a0" }]),
    call("a0", "compareTo", `(${O})I`, [null]),
    call("a0", "compareTo", `(${O})I`, ["text"]),
    // The (long, Chronology) constructor, with the parse result's chronology and with null (ISO in the
    // default zone).
    call("a0", "getChronology", `()${CHRONO_D}`, [], "c0"),
    { new: DT, desc: `(J${CHRONO_D})V`, args: [{ long: "1128772800000" }, { ref: "c0" }], as: "n0" },
    ...reads("n0"),
    call("n0", "equals", `(${O})Z`, [{ ref: "a0" }]),
    { new: DT, desc: `(J${CHRONO_D})V`, args: [{ long: "1128772800000" }, null], as: "n1" },
    ...reads("n1"),
    call("n1", "equals", `(${O})Z`, [{ ref: "n0" }]),
    { new: DT, desc: `(J${CHRONO_D})V`, args: [{ long: "-9223372036854775808" }, { ref: "c0" }], as: "n2" },
    ...reads("n2"),
    { new: DT, desc: `(J${CHRONO_D})V`, args: [{ long: "9223372036854775807" }, null], as: "n3" },
    ...reads("n3"),
    // The seven-int constructor out of range.
    { new: DT, desc: "(IIIIIII)V", args: [2005, 13, 1, 0, 0, 0, 0], as: "x0" },
    { new: DT, desc: "(IIIIIII)V", args: [2005, 2, 29, 0, 0, 0, 0], as: "x1" },
    { new: DT, desc: "(IIIIIII)V", args: [2005, 10, 8, 24, 0, 0, 0], as: "x2" },
    { new: DT, desc: "(IIIIIII)V", args: [2005, 10, 8, 12, 0, 0, 1000], as: "x3" },
    { new: DT, desc: "(IIIIIII)V", args: [292278994, 1, 1, 0, 0, 0, 0], as: "x4" },
    { new: DT, desc: "(IIIIIII)V", args: [-292275055, 1, 1, 0, 0, 0, 0], as: "x5" },
    { new: DT, desc: "(IIIIIII)V", args: [2005, 4, 3, 2, 30, 0, 0], as: "x6" },
    ...reads("x6"),
  );
  return zone === undefined ? { name: "comparisons", steps } : { name: `comparisons-${zone}`, steps, zone };
}

const ZONES = ["UTC", "Australia/Sydney", "Asia/Kolkata", "GMT+05:30"];

const scenarios: Scenario[] = [
  corpusScenario("valid", VALID),
  corpusScenario("invalid", INVALID),
  comparisons(),
  ...ZONES.flatMap((z): Scenario[] => [corpusScenario(`valid-${z}`, VALID, z), corpusScenario(`invalid-${z}`, INVALID, z), comparisons(z)]),
];

process.stdout.write(JSON.stringify(scenarios, null, 1) + "\n");
