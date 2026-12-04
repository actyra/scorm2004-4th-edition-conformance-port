/**
 * Call scenarios for the data-model type validators (org.adl.datamodels.datatypes.*), for
 * oracle/call-oracle.js.
 *
 *   node --experimental-strip-types oracle/scenarios/validators.ts > oracle/scenarios/validators.json
 *   npm run oracle -- call oracle/scenarios/validators.json oracle/golden/validators.json
 *
 * Each validator: every constructor, then validate / compare / trunc / getTypeName and the fields, on
 * inputs aimed at the JDK edges its code goes through (number parsing, regex, case, calendars).
 */
import type { Scenario, Step } from "./messages.ts";

const S = "Ljava/lang/String;";
const V = "Ljava/util/Vector;";
const VALIDATE = `(${S})I`;
const COMPARE = `(${S}${S}${V})Z`;
const TRUNC = `(${S})${S}`;
const TYPENAME = `()${S}`;

/** Strings for Integer.parseInt: signs, overflow, whitespace, non-ASCII digits, other radices. */
export const INT_INPUTS: (string | null)[] = [
  null, "", "0", "5", "-1", "+5", "-0", "007", "10", "11", "99", "100", "101", "-100", "-101",
  "2147483647", "2147483648", "-2147483648", "-2147483649", "99999999999", " 5", "5 ", "5\n",
  "1.0", "1e2", "0x10", "١٢", "５", "٥", "-", "+", "--1", "+-1", "abc", "1a",
];

function validatorSteps(cls: string, ctors: { desc: string; args: unknown[] }[], inputs: (string | null)[]): Step[] {
  const steps: Step[] = [];
  ctors.forEach((c, k) => {
    const ref = `v${k}`;
    steps.push({ new: cls, desc: c.desc, args: c.args, as: ref });
    steps.push({ call: ref, method: "getTypeName", desc: TYPENAME, args: [] });
    for (const s of inputs) steps.push({ call: ref, method: "validate", desc: VALIDATE, args: [s] });
    for (const s of inputs) steps.push({ call: ref, method: "trunc", desc: TRUNC, args: [s] });
    for (const a of inputs) for (const b of ["5", "+5", null, "05", "x"]) steps.push({ call: ref, method: "compare", desc: COMPARE, args: [a, b, null] });
  });
  return steps;
}

function fields(ref: string, names: string[]): Step[] {
  return names.map((field) => ({ get: ref, field }));
}

/** Strings by UTF-16 length (String.length() counts code units, so a surrogate pair counts two). */
export const SPM_INPUTS: (string | null)[] = [
  null, "", "a", "ab", "abcd", "abcde", "abcdef", "😀", "a😀", "😀😀b", "é", "x".repeat(4000), "x".repeat(4001),
];

/** Vocabulary probes: exact, case, whitespace, empty, null. */
export const VOCAB_INPUTS: (string | null)[] = [null, "", "a", "A", "b", " a", "a ", "c", "null"];

/**
 * Durations: valid and invalid forms for validate(), and for numSec() every branch: each designator
 * alone and combined, out of order, missing, with signs, overflowing long (the 64-bit wrap and the
 * l >= 0 guard), Double.parseDouble's extras (exponent, suffix, hex, Infinity, NaN), substring() with an
 * end before its start, a lone "T", and the M that means months before T and minutes after it.
 */
export const DURATION_INPUTS: (string | null)[] = [
  null, "", "P", "T", "PT", "P1", "PT1", "P1Y", "P1M", "P1D", "PT1H", "PT1M", "PT1S", "PT1.5S", "PT1.25S", "PT1.255S",
  "PT0.5S", "PT.5S", "PT5.S", "P1Y2M3DT4H5M6.78S", "P1Y2M3DT4H5M6.789S", "P0Y0M0DT0H0M0S", "P1MT1M", "PT1M1H",
  "P1D1Y", "PT1H1S", "P1DT", "PT1H1M1S", "p1y", "P1y", "P-1Y", "P+1Y", "PT-1S", "PT+1S", "PT1e2S", "PT1.5dS",
  "PT0x10p0S", "PTInfinityS", "PTNaNS", "P99999999999Y", "P292471208677Y", "P292471208678Y", "P9223372036854775807Y",
  "P9223372036854775808Y", "PT3074457345618258602H", "P106751991167300D", "PT153722867280912930M",
  "PT1H30M", "PT90M", "PT5400S", "PT5400.00S", "PT5399.999S", "Y", "M", "1Y", "YP", "PYT", "TS", "P1Y1Y",
  "P1M1M", "PT1M1M", "P1YT", " P1Y", "P1Y ", "P１Y", "P١Y", "PT1,5S", "P1.5Y", "PT1.5H", "PT1.5M", "P2W",
  "PxM", "P1.5M", "PxD", "P1.5D", "P1YxM", "P1MxD", "P3509635000000M", "P3509636000000M", "P9223372036854775807M",
  "P106751991167301D", "P9223372036854775807D",
];

/** Duration pairs for compare(): equal by value but written differently, unequal, and unparseable. */
export const DURATION_PAIRS: [string | null, string | null][] = [
  ["PT1H", "PT60M"], ["PT1H", "PT3600S"], ["PT1H", "PT3600.004S"], ["PT1H", "PT3600.01S"], ["P1D", "PT24H"],
  ["P1Y", "P365D"], ["P1M", "PT2628029S"], ["PT0S", "P0D"], ["PT0S", "PT-0S"], ["PT0S", "PT0.001S"],
  ["PT1S", "PT1.00S"], ["PTNaNS", "PT0S"], ["PTInfinityS", "PTInfinityS"], ["P1Y", "P-1Y"], ["P-1Y", "P-1Y"],
  ["P292471208678Y", "P292471208678Y"], ["PTxS", "PTxS"], ["PxY", "PT0S"], [null, "PT1S"], ["PT1S", null], [null, null],
  ["", ""], ["P", "T"], ["Y", "PT0S"],
];

const intRange = "org.adl.datamodels.datatypes.IntRangeValidator";
const duration = "org.adl.datamodels.datatypes.DurationValidator";
const spmRange = "org.adl.datamodels.datatypes.SPMRangeValidator";
const vocabulary = "org.adl.datamodels.datatypes.VocabularyValidator";

export const scenarios: Scenario[] = [
  {
    name: intRange,
    steps: [
      ...validatorSteps(
        intRange,
        [
          { desc: "()V", args: [] },
          { desc: "(I)V", args: [100] },
          { desc: "(I)V", args: [-5] },
          { desc: "(II)V", args: [-100, 100] },
          { desc: "(II)V", args: [10, 0] },
          { desc: "(II)V", args: [-2147483648, 2147483647] },
        ],
        INT_INPUTS,
      ),
      ...["v0", "v1", "v3", "v4"].flatMap((r) => fields(r, ["mMax", "mMin", "mType"])),
    ],
  },
  {
    name: spmRange,
    steps: [
      ...validatorSteps(
        spmRange,
        [
          { desc: "()V", args: [] },
          { desc: "(I)V", args: [0] },
          { desc: "(I)V", args: [1] },
          { desc: "(I)V", args: [5] },
          { desc: "(I)V", args: [-1] },
          { desc: "(I)V", args: [-5] },
          { desc: "(I)V", args: [4000] },
        ],
        SPM_INPUTS,
      ),
      ...["v0", "v1", "v3", "v5"].flatMap((r) => fields(r, ["mSPM", "mType"])),
    ],
  },
  {
    name: vocabulary,
    steps: [
      ...validatorSteps(
        vocabulary,
        [
          { desc: "([Ljava/lang/String;)V", args: [["a", "b"]] },
          { desc: "([Ljava/lang/String;)V", args: [[]] },
          { desc: "([Ljava/lang/String;)V", args: [null] },
          { desc: "([Ljava/lang/String;)V", args: [["a", null, "b"]] },
          { desc: "([Ljava/lang/String;)V", args: [[null]] },
          { desc: "([Ljava/lang/String;)V", args: [["", "A", "null"]] },
        ],
        VOCAB_INPUTS,
      ),
      ...["v0", "v2"].flatMap((r) => fields(r, ["mType"])),
    ],
  },
  {
    name: duration,
    steps: [
      ...validatorSteps(duration, [{ desc: "()V", args: [] }], DURATION_INPUTS),
      ...DURATION_INPUTS.map((s) => ({ call: "v0", method: "numSec", desc: `(${S})Ljava/lang/Double;`, args: [s] })),
      ...DURATION_PAIRS.map(([a, b]) => ({ call: "v0", method: "compare", desc: COMPARE, args: [a, b, null] })),
      // A non-null Vector makes compare() false whatever the strings.
      { new: "java.util.Vector", desc: "()V", args: [], as: "vec" },
      ...DURATION_PAIRS.slice(0, 3).map(([a, b]) => ({ call: "v0", method: "compare", desc: COMPARE, args: [a, b, { ref: "vec" }] })),
      { get: "v0", field: "mType" },
    ],
  },
];

if (process.argv[1]?.endsWith("validators.ts")) process.stdout.write(JSON.stringify(scenarios) + "\n");
