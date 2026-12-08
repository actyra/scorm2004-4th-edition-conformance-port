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
import { URI_EDGES, URI_NON_ASCII, URI_PAIRS } from "../uri-cases.ts";
import { INTERACTION_SCENARIOS } from "./interaction.ts";

/**
 * URIValidator.validate inputs: the URI edge corpus (oracle/uri-cases.ts), blanks, the non-ASCII edges in
 * a path, a NUL (profile site S8b), and lengths around the SPMs the data model uses (250 and 4000) and
 * the scenario's own 10.
 */
export const URI_VALIDATE_INPUTS: (string | null)[] = [
  null, " ", "\t", ...URI_EDGES, ...URI_NON_ASCII.map((x) => `http://h/a${x}b`), "http://h/a\u0000b",
  "http://a/b", "http://a/bc", "x".repeat(250), "x".repeat(251), "x".repeat(4000),
];

/** URIValidator.compare pairs: the URI equals corpus, then blanks, nulls and unparsable text on each side. */
export const URI_COMPARE_PAIRS: [string | null, string | null][] = [
  ...URI_PAIRS, [null, "a"], ["a", null], [null, null], ["", "a"], ["a", ""], [" ", " "], ["a", " "], ["%", "%"], ["a", "%"], ["%", "a"],
  ["http://h/a\u0000b", "http://h/a\u0000b"], ["http://a/%41", "http://a/x41"],
  // NumberFormatException out of new URI (an IPv4 byte too long inside an IPv6 literal): not caught here.
  ["http://[::99999999999.1.1.1]/", "a"], ["a", "http://[::99999999999.1.1.1]/"],
];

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

/** Reals for Double.parseDouble and the range tests: signs, zero, overflow to Infinity, NaN, suffixes, hex. */
export const REAL_INPUTS: (string | null)[] = [
  null, "", "0", "-0", "0.0", "1", "1.0", "1.5", "-1", "-0.5", "99.9999999", "100", "100.0000001", "-100", "1e2", "1E400", "-1e400",
  "NaN", "Infinity", "-Infinity", "1d", "1f", "0x1p0", " 1 ", "1,5", "abc", ".5", "5.", "0.0000005", "0.9999999", "1.0000005",
];

/**
 * Pairs for the 6-decimal comparisons: equal, equal after floor, unequal after floor but equal after
 * round (the second test), unequal both ways, NaN and infinities, unparseable, nulls.
 */
export const REAL_PAIRS: [string | null, string | null][] = [
  ["1", "1.0"], ["1", "1.0000001"], ["1.0000001", "1.0000009"], ["0.9999999", "1.0"], ["0.9999995", "1.0000004"], ["0.9999994", "1.0"],
  ["1", "2"], ["-0", "0"], ["-0.0000001", "0"], ["NaN", "NaN"], ["Infinity", "Infinity"], ["Infinity", "1E400"], ["1e300", "1e300"],
  ["abc", "abc"], ["abc", "abd"], ["1", "abc"], ["abc", "1"], [null, "1"], ["1", null], [null, null], ["", ""],
  ["0.0000004999999999999999", "0"], ["4503599627.370497", "4503599627.370498"],
  // Beyond Long.MAX_VALUE / 1e6 the scaled values clamp in (long) Math.round, so different reals compare equal.
  ["1e13", "2e13"], ["9.3e12", "1e300"], ["-1e13", "-2e13"], ["1e13", "-1e13"],
];

/** Result vocabulary probes, numbers (accepted as reals), case. */
export const RESULT_INPUTS: (string | null)[] = [
  null, "", "passed", "Passed", "failed", "neutral", "unanticipated", "incorrect", "correct", "1", "-1.5", "1e3", "NaN", "Infinity", "0x10", "abc", " passed",
];

/**
 * InteractionTrunc.trunc inputs. LIT is the five characters \[,\] that trunc's guard looks for literally;
 * SEP is "[,]", what the same text matches as a regex in split(). Lists are joined with SEP and carry LIT
 * at the end of their last element (or the start of the first, where the last must stay empty), so they
 * pass the guard without changing the element count or what the first element starts with.
 */
const LIT = "\\[,\\]";
const SEP = "[,]";
const LONG = "x".repeat(300);
const list = (elems: string[], litFirst = false): string => (litFirst ? LIT + elems.join(SEP) : elems.join(SEP) + LIT);
const range = (n: number, f: (i: number) => string): string[] => Array.from({ length: n }, (_, i) => f(i));
export const TRUNC_INPUTS: (string | null)[] = [
  null, "", "abc", "a[,]b", LIT, " " + LIT + " ", "\\[,\\]" + "a".repeat(260),
  list(range(36, (i) => "e" + i)), // 36 plain elements
  list(range(37, (i) => "e" + i)), // one more than cases 1, 5 and 7 read
  list(range(35, (i) => "e" + i)), // one short
  list(range(36, (i) => (i === 3 || i === 35 ? LONG : "e" + i))), // elements over 250
  list([...range(34, (i) => "e" + i), "", ""], true), // trailing empty strings, dropped by split
  list(range(10, (i) => "{lang=en}t" + i)), // case 2, ten language strings
  list(range(10, (i) => "{lang=" + (i === 0 ? LONG : "fr") + "}" + (i === 1 ? LONG : "t" + i))), // long lang and text
  list(range(9, (i) => "{lang=en}t" + i)), // case 2, one short
  list(range(10, (i) => "{lang=en}t" + i), true), // case 2, first element no longer starts with {lang=
  list(range(10, (i) => (i === 4 ? "{lang=en" : "{lang=en}t" + i))), // no closing brace: string5 stays null
  list(range(10, (i) => (i === 0 ? "{lang=}" : "{lang=de}t" + i))), // empty lang
  list(range(36, (i) => "a" + i + "[.]b" + i)), // case 5, 36 pairs
  list(range(36, (i) => (i === 2 ? LONG + "[.]" + LONG : "a[.]b"))), // case 5, long parts
  list(range(36, (i) => (i === 7 ? "nodot" : "a[.]b"))), // case 5, a pair without [.]
  list(range(125, (i) => "a" + i + "[.]b" + i)), // case 6, 125 pairs
  list(range(124, (i) => "a[.]b")), // case 6, one short
  LIT + "y".repeat(3995), // case 3: exactly 4000
  LIT + "y".repeat(3996), // case 3: 4001
  LIT + "z".repeat(245), // case 4: exactly 250
  LIT + "z".repeat(246), // case 4: 251
];
const TRUNC_TYPES = [-1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

/**
 * LangStringValidator.validate inputs. Groups: null/blank; the UTF-16 high-bit filter (bytes after the BOM:
 * U+00E9 and U+03A3 fail it, U+0100, U+0130, U+212A, U+017F, U+0131 and U+7F7F pass); IANA entries, which
 * are found by substring ("ojban" matches "art-lojban,", "n" matches its tail); 2- and 3-letter codes,
 * the qaa..qtz private range; regions; and case mappings that only Java's tables get right (Kelvin sign
 * lowercases to k, long s and dotless i uppercase to S and I).
 */
export const LANG_INPUTS: (string | null)[] = [
  null, "", "   ", "é", "a\u0080", "Σ", "ĀĀ", "罿", "一",
  "i", "I", "x", "X", "n", "ojban", "art-lojban", "i-default", "I-DEFAULT", "i-", "x-", "x-foo", "x-a-b", "x- ", "zh-min-nan", "zh-min-nan-x",
  "en", "EN", "eng", "fil", "zz", "zzz", "e", "engl", "qaa", "QTZ", "qaZ", "qua", "q1a", "qa", "en-US", "en-us", "en-USA", "en-840",
  "en-U", "en-", "en- ", "en--x", "en-US-foo", "en-ZZ", "en-  US", "eng-GB", "en-1", "x-US",
  "Km", "İ", "İn", "ſv", "en-ſe", "en-ıt", "en-Kr", "en-İt",
  "en-US-" + "x".repeat(250), "zz-US-" + "x".repeat(250), "x-" + "x".repeat(260), "x-" + "x".repeat(248), "x-" + "x".repeat(249),
  // 250 and 251 characters on the path that reaches the 9002 length check (the x- branch never does).
  "en-US-" + "x".repeat(244), "en-US-" + "x".repeat(245),
  // The byte filter is what rejects these: the x- branch would accept any non-blank text after it.
  "x-é", "x-éa", "x-aé", "x-Ā",
];

/** LangStringValidator.compare pairs, by the branch they reach (traced in the comments). */
export const LANG_PAIRS: [string | null, string | null][] = [
  [null, "en"], ["en", null], [null, null], ["", ""], ["  ", ""], ["", "en"], ["en", ""], ["en", " "],
  // Same language subtag (case-insensitively): true at once, whatever follows.
  ["en", "en"], ["en", "EN"], ["zz", "ZZ"], ["en-US", "en-GB"], ["en-US", "en"], ["en", "en-US"],
  // 2- vs 3-letter codes aligned by offset in mISOLanguages, then mISOExLanguages.
  ["en", "eng"], ["eng", "en"], ["en", "fr"], ["en", "zz"], ["fil", "tl"], ["e", "en"], ["en", "engl"], ["eng", "engl"],
  // qaa..qtz: equal only as text.
  ["qaa", "qab"], ["qaa", "qaa-x"], ["qtz", "en"], ["en", "qaa"], ["qua", "qub"],
  // "x" first subtag (and the other one not "x"): the subtags after it are compared.
  ["x-foo", "en-foo"], ["x-ab", "i-ab"], ["x-ab", "i-AB"], ["x-ab-cd", "i-ab-cd"], ["x", "i-ab"], ["x-ab", "i"],
  // Equivalent language subtags, then the region: 2 letters against 2 letters, 3 letters or 3 digits.
  ["en-US", "eng-US"], ["en-US-a", "eng-US-a"], ["en-US-a", "eng-US-b"], ["en-US-a", "eng-US"], ["en-US", "eng-US-a"],
  ["en-AD-a", "eng-020-a"], ["en-AU-a", "eng-036-a"], ["en-AD-a", "eng-AND-a"], ["en-AD-a", "eng-+12-a"], ["en-AD-a", "eng-١٢٣-a"],
  ["en-AND-a", "eng-AD-a"], ["en-ZZ-a", "eng-ZZ-a"], ["en-US-a", "eng-GB-a"], ["en-us-a", "eng-US-a"], ["en-U-a", "eng-US-a"], ["en-US-a", "eng-U-a"], ["en-US-a", "eng-USAX-a"],
  ["en--a", "eng--a"], ["en--a", "eng-US-a"], ["en- ", "eng- "], ["en-", "eng-"],
  // Blank regions long enough that substring(n) at the end is "" on both sides (or on one).
  ["en-   ", "eng-    "], ["en-   ", "eng-     "], ["en- ", "eng-US"], ["en-US", "eng- "],
  // Case mappings: Kelvin sign and long s match k and s; sigma forms match each other. The last pair holds
  // a known lowercasing divergence (oracle/known-divergences.json): the port's ς and Java's σ fold equal.
  ["Km", "km"], ["ſv", "sv"], ["Σa", "σa"], ["ΑΣ", "ας"],
  ["A𐐀Σ", "a𐐨σ"], ["İ", "i"],
  // Greek capital Yot U+037F is Unicode 7.0: to Java 8 it is unassigned and unrelated to small yot U+03F3.
  ["Ϳ", "ϳ"],
];

const intRange = "org.adl.datamodels.datatypes.IntRangeValidator";
const duration = "org.adl.datamodels.datatypes.DurationValidator";
const realRange = "org.adl.datamodels.datatypes.RealRangeValidator";
const result = "org.adl.datamodels.datatypes.ResultValidator";
const spmRange = "org.adl.datamodels.datatypes.SPMRangeValidator";
const vocabulary = "org.adl.datamodels.datatypes.VocabularyValidator";
const langString = "org.adl.datamodels.datatypes.LangStringValidator";
const uriValidator = "org.adl.datamodels.datatypes.URIValidator";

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
  {
    name: realRange,
    steps: [
      ...validatorSteps(
        realRange,
        [
          { desc: "()V", args: [] },
          { desc: "(Ljava/lang/Double;Ljava/lang/Double;)V", args: [null, null] },
          { desc: "(Ljava/lang/Double;Ljava/lang/Double;)V", args: [0, null] },
          { desc: "(Ljava/lang/Double;Ljava/lang/Double;)V", args: [null, 100] },
          { desc: "(Ljava/lang/Double;Ljava/lang/Double;)V", args: [-1, 1] },
          { desc: "(Ljava/lang/Double;Ljava/lang/Double;)V", args: [1, -1] },
          { desc: "(Ljava/lang/Double;Ljava/lang/Double;)V", args: [0, 0] },
        ],
        REAL_INPUTS,
      ),
      ...REAL_PAIRS.map(([a, b]) => ({ call: "v0", method: "compare", desc: COMPARE, args: [a, b, null] })),
      ...["v0", "v2", "v3", "v4"].flatMap((r) => fields(r, ["mMax", "mMin", "mType"])),
    ],
  },
  {
    name: result,
    steps: [
      ...validatorSteps(
        result,
        [
          { desc: "()V", args: [] },
          { desc: "([Ljava/lang/String;)V", args: [["passed", "failed", "unanticipated", "incorrect", "neutral"]] },
          { desc: "([Ljava/lang/String;)V", args: [[]] },
          { desc: "([Ljava/lang/String;)V", args: [[null, "passed"]] },
          { desc: "([Ljava/lang/String;)V", args: [["passed", null]] },
          { desc: "([Ljava/lang/String;)V", args: [null] },
        ],
        RESULT_INPUTS,
      ),
      ...REAL_PAIRS.map(([a, b]) => ({ call: "v1", method: "compare", desc: `(${S}${S})Z`, args: [a, b] })),
      ...REAL_PAIRS.map(([a, b]) => ({ call: "v1", method: "compare", desc: COMPARE, args: [a, b, null] })),
      ...[["passed", "passed"], ["passed", "Passed"], ["passed", null]].map(([a, b]) => ({ call: "v1", method: "compare", desc: `(${S}${S})Z`, args: [a, b] })),
      ...["v0", "v1"].flatMap((r) => fields(r, ["mType"])),
    ],
  },
  {
    name: langString,
    steps: [
      ...[
        { desc: "()V", args: [] as unknown[] },
        { desc: "(Z)V", args: [true] },
        { desc: "(Z)V", args: [false] },
      ].flatMap((c, k): Step[] => [
        { new: langString, desc: c.desc, args: c.args, as: `v${k}` },
        { call: `v${k}`, method: "getTypeName", desc: TYPENAME, args: [] },
        ...LANG_INPUTS.map((s): Step => ({ call: `v${k}`, method: "validate", desc: VALIDATE, args: [s] })),
        ...[null, "", "en", "x".repeat(250), "x".repeat(251), LONG].map((s): Step => ({ call: `v${k}`, method: "trunc", desc: TRUNC, args: [s] })),
        ...LANG_PAIRS.map(([a, b]): Step => ({ call: `v${k}`, method: "compare", desc: COMPARE, args: [a, b, null] })),
      ]),
      ...["v0", "v1"].flatMap((r) => fields(r, ["mType", "mAllowEmpty", "mISOCountries", "mISOLanguages", "mISOExLanguages", "mIANALangauges"])),
    ],
  },
  {
    name: uriValidator,
    steps: [
      ...[
        { desc: "()V", args: [] as unknown[] },
        { desc: "(ILjava/lang/String;)V", args: [250, "short_identifier_type"] },
        { desc: "(ILjava/lang/String;)V", args: [4000, "long_identifier_type"] },
        { desc: "(ILjava/lang/String;)V", args: [10, "ten"] },
        { desc: "(ILjava/lang/String;)V", args: [0, "zero"] },
        { desc: "(ILjava/lang/String;)V", args: [-1, null] },
      ].flatMap((c, k): Step[] => [
        { new: uriValidator, desc: c.desc, args: c.args, as: `v${k}` },
        { call: `v${k}`, method: "getTypeName", desc: TYPENAME, args: [] },
        ...URI_VALIDATE_INPUTS.map((s): Step => ({ call: `v${k}`, method: "validate", desc: VALIDATE, args: [s] })),
        ...[null, "", "http://a/bc", "x".repeat(250), "x".repeat(251), "x".repeat(4001)].map((s): Step => ({ call: `v${k}`, method: "trunc", desc: TRUNC, args: [s] })),
        ...(k === 0 ? URI_COMPARE_PAIRS.map(([a, b]): Step => ({ call: `v${k}`, method: "compare", desc: COMPARE, args: [a, b, null] })) : []),
      ]),
      ...["v0", "v1", "v5"].flatMap((r) => fields(r, ["mSPM", "mType"])),
    ],
  },
  {
    name: "org.adl.datamodels.datatypes.InteractionTrunc",
    steps: [
      { new: "org.adl.datamodels.datatypes.InteractionTrunc", desc: "()V", args: [] },
      ...TRUNC_INPUTS.flatMap((s) =>
        TRUNC_TYPES.map((n) => ({ static: "org.adl.datamodels.datatypes.InteractionTrunc", method: "trunc", desc: `(${S}I)${S}`, args: [s, n] })),
      ),
    ],
  },
  ...INTERACTION_SCENARIOS,
];

if (process.argv[1]?.endsWith("validators.ts")) process.stdout.write(JSON.stringify(scenarios) + "\n");
