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

const intRange = "org.adl.datamodels.datatypes.IntRangeValidator";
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
];

if (process.argv[1]?.endsWith("validators.ts")) process.stdout.write(JSON.stringify(scenarios) + "\n");
