/**
 * Call scenarios for InteractionValidator and the classes it brings in: DMDelimiter /
 * DMDelimiterDescriptor (the Vector of delimiters compare() reads) and LogMessage / ADLMessageCollection /
 * DetailedLogMessageCollection (where validate() logs). Spread into oracle/scenarios/validators.ts.
 *
 * Every interaction type 1-8, the "other" type 9 and two out-of-range types (0, 10, the switch default),
 * each under the constructors SCORM_2004_DMElement uses: (int, String) on both element names, and
 * (int, boolean, String) with false and true. After every validate() the log is read back: its size, then
 * two getMessage() calls (a third would only repeat the NoSuchElementException an empty queue throws).
 * hasMessages() is never called on an empty queue here: in Java it blocks in wait() (see src/java/monitor.ts).
 */
import type { Scenario, Step } from "./messages.ts";

const S = "Ljava/lang/String;";
const V = "Ljava/util/Vector;";
const VALIDATE = `(${S})I`;
const COMPARE = `(${S}${S}${V})Z`;
const TRUNC = `(${S})${S}`;

const IV = "org.adl.datamodels.datatypes.InteractionValidator";
const LOG = "org.adl.logging.DetailedLogMessageCollection";
const LOGMSG = "org.adl.util.LogMessage";
const DESCRIPTOR = "org.adl.datamodels.DMDelimiterDescriptor";
const DELIMITER = "org.adl.datamodels.DMDelimiter";
const DESC_SSO = `(${S}${S}Lorg/adl/datamodels/DMTypeValidator;)V`;
const DESC_SSIO = `(${S}${S}ILorg/adl/datamodels/DMTypeValidator;)V`;
const DELIM_O = "(Lorg/adl/datamodels/DMDelimiterDescriptor;)V";

const LR = "cmi.interactions.n.learner_response";
const PAT = "cmi.interactions.n.correct_responses.n.pattern";

/** n items made by f, joined by the "[,]" delimiter. */
function list(n: number, f: (i: number) => string): string {
  return Array.from({ length: n }, (_, i) => f(i)).join("[,]");
}
const X251 = "x".repeat(251);

/**
 * Inputs every type sees: null, blanks, a two-character string (case 7's `lastIndexOf("[,]") == length() - 3`
 * is -1 == -1 there, so it is rejected), the delimiter alone or trailing, duplicates, empty items, bad URIs,
 * an item past 250.
 */
const COMMON: (string | null)[] = [
  null, "", " ", "a", "ab", "a[,]b", "a[,]b[,]", "a[,]b[,] ", "[,]", "[,][,]", "a[,]a", "a[,] [,]b", "a[,][,]b", "%", "a b", X251,
];

/** Type-specific validate inputs, added to COMMON. */
const VALIDATE_INPUTS: Record<number, (string | null)[]> = {
  // The trailing [,] after trim(), with more than 36 items before trim(): rejected before the item count is logged.
  1: [list(36, (i) => `c${i}`), list(37, (i) => `c${i}`), `${list(36, (i) => `c${i}`)}[,] `, `y[,]${X251}`, "urn:a[,]URN:a"],
  2: [
    "{lang=en}abc", "{lang=en-US}a[,]{lang=fr}b", "{lang=zz-}x", "{lang=en", "{lang=}x", `{lang=${"x".repeat(300)}}a`,
    `{lang=en}${X251}`, list(10, (i) => `w${i}`), list(11, (i) => `w${i}`), "a[,]{lang=e n}b", "{lang=i-klingon}x",
    "{lang=x-y}a", "{lang=en}",
    // A valid tag longer than 250: LangStringValidator.validate gives 9002 (message .43).
    `{lang=en-US-${"x".repeat(245)}}a`,
  ],
  3: ["x".repeat(4000), "x".repeat(4001), "{lang=en}x", "a[,]b[.]c"],
  4: ["urn:a", "a:b c", "http://h/"],
  5: [
    "a[.]b", "a[.]b[,]c[.]d", "[.]b", "a[.]", "[.]", "a[.]b[.]c", "a[.[.]b", "a[.]b[,]", "\t", list(36, (i) => `a${i}[.]b`),
    list(37, (i) => `a${i}[.]b`), `${list(36, (i) => `a${i}[.]b`)}[,] `, `${X251}[.]b`, `a[.]${X251}`, `${X251}[.]${"y".repeat(251)}`, "a b[.]c", "a[.]b c",
    "a[.]b[,][,]c[.]d", "%[.]b", "a[.]%", "a[.]b[,]c", " a[.]b ",
  ],
  6: [
    "a[.]b", "[.]b", "a[.]", "[.]", "a[.]1[:]2", "a[.]2[:]1", "a[.]1[:]1", "a[.]x[:]2", "a[.]1[:]x", "a[.][:]", "a[.]1[:]",
    "a[.][:]1", "a[.]1[:]2[:]3", "a[.]b[.]c", "a[.]b[,]", list(125, (i) => `a[.]${i}`), list(126, (i) => `a[.]${i}`), `${list(125, (i) => `a[.]${i}`)}[,] `,
    `${X251}[.]b`, `a[.]${X251}`, "a b[.]c", "a b[.]c[,]d[.]e", "%[.]1[:]2", "a[.]b[,]c[.]2[:]1[,]d[.]e", "a[.] 1 [:] 2 ",
    "a[.]1e400[:]1", "a[.]NaN[:]1", "a[.]Infinity[:]1", "a[.]0x10[:]1", "a[.]1d[:]2", "a[.]b[,]c",
  ],
  7: ["a[,]b[,]c", list(36, (i) => `s${i}`), list(37, (i) => `s${i}`), `a[,]${X251}`, "a[,]b c"],
  8: [
    "1", "-1.5", "1e3", "x", "1[:]2", "2[:]1", "1[:]1", "[:]", "1[:]", "[:]2", "x[:]1", "1[:]x", "1[:]2[:]3", " [:] ",
    "NaN[:]1", "1[:]NaN", "0x10[:]1", "1d[:]2", "-1[:]-2",
  ],
  9: [],
  0: [],
  10: [],
};

/** compare pairs by type. */
const COMPARE_PAIRS: Record<number, [string | null, string | null][]> = {
  1: [["a", "a"], ["a[,]b", "b[,]a"], ["a[,]a", "a"], ["a", "A"], ["a", "b"], ["", ""], ["a[,]b", "a"], ["a[,]b", "a[,]c"], [null, "a"], ["a", null]],
  2: [
    ["a", "a"], ["a", "A"], ["abc", "ABC"], ["{lang=en}a", "{lang=en}a"], ["{lang=en}a", "{lang=EN}A"], ["{lang=fr}a", "{lang=en}a"],
    ["{lang=en}a", "a"], ["{lang=en", "{lang=en"], ["a[,]b", "b[,]a"], ["a[,]b", "B[,]A"], ["a[,]a", "a[,]b"], ["a[,]b", "a[,]a"],
    ["a[,]b", "a"], ["{lang=en}a[,]b", "b[,]{lang=en}a"], ["{lang=de}a[,]b", "b[,]{lang=fr}a"], ["{lang=en-US}a", "{lang=en-us}a"],
    ["{lang=en}a[,]{lang", "{lang[,]{lang=en}a"], ["", ""], [null, "a"], ["a", null],
  ],
  3: [["abc", "abc"], ["abc", "ABC"], ["a", "b"], ["", ""], [null, "a"], ["a", null]],
  4: [["a", "a"], ["urn:a", "URN:a"], ["a", "b"], [null, "a"], ["%", "%"]],
  5: [
    [" ", " "], ["", " "], ["", "a[.]b"], ["a[.]b", ""], ["a[.]b", "a[.]b"], ["a[.]b", "a[.]c"], ["a[.]b", "a[.]B"],
    ["a[.]b[,]c[.]d", "a[.]b[,]c[.]d"], ["a[.]b[,]c[.]d", "c[.]d[,]a[.]b"], ["a[.]b[,]c[.]d", "a[.]b"], ["a[.]b[,]a[.]b", "a[.]b[,]c[.]d"],
    ["a", "a"], [null, "a"], ["a", null],
  ],
  6: [
    [" ", " "], ["", "a[.]b"], ["a[.]b", "a[.]b"], ["a[.]b", "a[.]c"], ["a[.]b[,]c[.]d", "c[.]d[,]a[.]b"], ["a[.]b[,]c[.]d", "a[.]b[,]c[.]d"],
    ["a[.]b[,]a[.]b", "a[.]b[,]c[.]d"], ["a[.]b[,]c[.]d", "a[.]b[,]c[.]e"], ["a[.]b[,]c[.]d", "a[.]b"], [null, "a"], ["a", null],
  ],
  7: [["a[,]b", "a[,]b"], ["a[,]b", "b[,]a"], ["a", "a[,]b"], ["urn:a", "URN:a"], ["", ""], [null, "a"]],
  8: [
    ["1", "1.0"], ["1", "2"], ["x", "x"], ["1[:]2", "1.0[:]2.0"], ["1[:]2", "1[:]3"], ["1[:]2", "0[:]2"], ["[:]2", "[:]2"], ["1[:]", "1[:]"],
    ["1[:]", "2[:]"], ["[:]", "[:]"], ["1", "1"], ["[:]2", "1"], ["1", "[:]2"], ["[:]", "1"], ["[:]2", "[:]"],
    // An empty lower bound against a value with no [:], and an upper bound that does not parse: the original's
    // NullPointerException comes from deref(string13), before RealRangeValidator would catch a NumberFormatException.
    ["[:]x", "1"], ["1[:]2", "1"], ["1", "1[:]2"], [null, "1"], ["1", null],
  ],
  9: [["a", "b"], [null, null]],
  0: [["a", "b"]],
  10: [["a", "b"]],
};

/**
 * The delimiter Vectors compare() is handed: none, empty, order_matters / case_matters set, both, both
 * present but unset (mValue null), and an unrelated "lang" delimiter.
 */
const VECTORS: (string | null)[] = [null, "vEmpty", "vOrder", "vCase", "vBoth", "vUnset", "vLang"];

function delimiterSetup(): Step[] {
  const steps: Step[] = [];
  for (const [ref, name, dflt] of [["dOrder", "order_matters", "true"], ["dCase", "case_matters", "false"], ["dLang", "lang", "en"]]) {
    steps.push({ new: DESCRIPTOR, desc: DESC_SSO, args: [name, dflt, null], as: ref });
  }
  for (const [ref, d, value] of [
    ["oSet", "dOrder", "false"], ["oUnset", "dOrder", null], ["cSet", "dCase", "true"], ["cUnset", "dCase", null], ["lSet", "dLang", "fr"],
  ] as [string, string, string | null][]) {
    steps.push({ new: DELIMITER, desc: DELIM_O, args: [{ ref: d }], as: ref });
    if (value !== null) steps.push({ set: ref, field: "mValue", value });
  }
  const vectors: [string, string[]][] = [
    ["vEmpty", []], ["vOrder", ["oSet"]], ["vCase", ["cSet"]], ["vBoth", ["oSet", "cSet"]], ["vUnset", ["oUnset", "cUnset"]], ["vLang", ["lSet"]],
  ];
  for (const [ref, items] of vectors) steps.push({ vector: items.map((r) => ({ ref: r })), as: ref });
  return steps;
}

/** The log read back after a validate(): its size, then two messages (or NoSuchElementException). */
function drain(): Step[] {
  return [
    { call: "log", method: "getSize", desc: "()I", args: [] },
    { call: "log", method: "getMessage", desc: "()Lorg/adl/util/LogMessage;", args: [] },
    { call: "log", method: "getMessage", desc: "()Lorg/adl/util/LogMessage;", args: [] },
  ];
}

const CTORS: { desc: string; args: (n: number) => unknown[] }[] = [
  { desc: `(I${S})V`, args: (n) => [n, LR] },
  { desc: `(I${S})V`, args: (n) => [n, PAT] },
  { desc: `(IZ${S})V`, args: (n) => [n, false, PAT] },
  { desc: `(IZ${S})V`, args: (n) => [n, true, LR] },
  { desc: `(I${S})V`, args: (n) => [n, null] },
];

function typeScenario(type: number): Scenario {
  const steps: Step[] = [
    { static: LOG, method: "getInstance", desc: `()L${LOG.replace(/\./g, "/")};`, args: [], as: "log" },
    ...delimiterSetup(),
  ];
  const inputs = [...COMMON, ...VALIDATE_INPUTS[type]];
  CTORS.forEach((c, k) => {
    const ref = `v${k}`;
    steps.push({ new: IV, desc: c.desc, args: c.args(type), as: ref });
    steps.push({ call: ref, method: "getType", desc: "()I", args: [] });
    steps.push({ call: ref, method: "getTypeName", desc: `()${S}`, args: [] });
    for (const field of ["mInteractionType", "mElement", "mAllowEmpty", "mType"]) steps.push({ get: ref, field });
    // A null element name is only there to reach the NullPointerException of case 8's equals; the other
    // types never read it, so one input each is enough.
    for (const s of k === 4 ? ["1", "1[:]2"] : inputs) {
      steps.push({ call: ref, method: "validate", desc: VALIDATE, args: [s] });
      steps.push(...drain());
    }
    for (const s of [null, "a", "a\\[,\\]b", `x\\[,\\]${X251}`]) steps.push({ call: ref, method: "trunc", desc: TRUNC, args: [s] });
    for (const [a, b] of k === 4 ? [["1", "1"]] as [string, string][] : COMPARE_PAIRS[type]) {
      for (const vec of VECTORS) {
        steps.push({ call: ref, method: "compare", desc: COMPARE, args: [a, b, vec === null ? null : { ref: vec }] });
      }
    }
  });
  return { name: `${IV} type ${type}`, steps };
}

/** LogMessage, the message queue and the delimiter classes on their own. */
function supportScenario(): Scenario {
  const steps: Step[] = [{ new: LOGMSG, desc: "()V", args: [], as: "m0" }];
  [-1, 0, 1, 2, 3, 4, 7].forEach((t, k) => {
    steps.push({ new: LOGMSG, desc: `(I${S})V`, args: [t, `text ${t}`], as: `a${k}` });
    steps.push({ new: LOGMSG, desc: `(I${S}${S})V`, args: [t, `text ${t}`, `id ${t}`], as: `b${k}` });
  });
  steps.push({ new: LOGMSG, desc: `(I${S})V`, args: [1, null], as: "n1" });
  steps.push({ new: LOGMSG, desc: `(I${S}${S})V`, args: [2, null, null], as: "n2" });
  for (const ref of ["m0", "a0", "a1", "a2", "a3", "a4", "a5", "a6", "b0", "b3", "b6", "n1", "n2"]) {
    for (const [method, desc] of [["getMessageType", "()I"], ["getMessageText", `()${S}`], ["getTestID", `()${S}`], ["toString", `()${S}`]]) {
      steps.push({ call: ref, method, desc, args: [] });
    }
  }
  // The queue: FIFO order, a null message, hasMessages() while it holds something, removeFirst() on empty.
  steps.push({ static: LOG, method: "getInstance", desc: `()L${LOG.replace(/\./g, "/")};`, args: [], as: "log" });
  steps.push({ static: LOG, method: "getInstance", desc: `()L${LOG.replace(/\./g, "/")};`, args: [], as: "log2" });
  steps.push({ call: "log", method: "getSize", desc: "()I", args: [] });
  for (const m of ["a1", "b3", null, "n1"]) {
    steps.push({ call: "log", method: "addMessage", desc: "(Lorg/adl/util/LogMessage;)V", args: [m === null ? null : { ref: m }] });
  }
  steps.push({ call: "log2", method: "getSize", desc: "()I", args: [] });
  steps.push({ get: "log", field: "mLogWriterIsWaiting" });
  for (let i = 0; i < 5; i++) {
    steps.push({ call: "log", method: "hasMessages", desc: "()Z", args: [] });
    steps.push({ call: "log", method: "getMessage", desc: "()Lorg/adl/util/LogMessage;", args: [] });
    steps.push({ call: "log", method: "getSize", desc: "()I", args: [] });
  }
  steps.splice(steps.length - 3, 1); // the fifth hasMessages() would find the queue empty and block
  steps.push({ new: "org.adl.logging.ADLMessageCollection", desc: "()V", args: [], as: "q" });
  steps.push({ call: "q", method: "addMessage", desc: "(Lorg/adl/util/LogMessage;)V", args: [{ ref: "a2" }] });
  steps.push({ call: "log", method: "getSize", desc: "()I", args: [] });
  steps.push({ call: "q", method: "getSize", desc: "()I", args: [] });
  steps.push({ call: "q", method: "hasMessages", desc: "()Z", args: [] });
  steps.push({ call: "q", method: "getMessage", desc: "()Lorg/adl/util/LogMessage;", args: [] });
  // Delimiters: both descriptor constructors, the fields, and getDotNotation with and without a value.
  steps.push({ new: DESCRIPTOR, desc: DESC_SSO, args: ["case_matters", "false", null], as: "d1" });
  steps.push({ new: DESCRIPTOR, desc: DESC_SSIO, args: ["lang", "en", 250, null], as: "d2" });
  steps.push({ new: DESCRIPTOR, desc: DESC_SSO, args: [null, null, null], as: "d3" });
  for (const ref of ["d1", "d2", "d3"]) for (const field of ["mName", "mDefault", "mValueSPM", "mValidator"]) steps.push({ get: ref, field });
  steps.push({ new: DELIMITER, desc: "()V", args: [], as: "e0" });
  for (const [ref, d] of [["e1", "d1"], ["e2", "d2"], ["e3", "d3"]]) steps.push({ new: DELIMITER, desc: DELIM_O, args: [{ ref: d }], as: ref });
  steps.push({ new: DELIMITER, desc: DELIM_O, args: [null], as: "e4" });
  const dot = (ref: string): Step[] => [true, false].map((b) => ({ call: ref, method: "getDotNotation", desc: `(Z)${S}`, args: [b] }));
  for (const ref of ["e0", "e1", "e2", "e3", "e4"]) steps.push(...dot(ref), { get: ref, field: "mValue" }, { get: ref, field: "mDescription" });
  for (const [ref, value] of [["e1", "true"], ["e2", ""], ["e3", "x"], ["e0", "y"], ["e4", "z"]]) {
    steps.push({ set: ref, field: "mValue", value });
    steps.push(...dot(ref));
  }
  return { name: "org.adl.logging / org.adl.util.LogMessage / org.adl.datamodels.DMDelimiter", steps };
}

export const INTERACTION_SCENARIOS: Scenario[] = [
  supportScenario(),
  ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 0, 10].map(typeScenario),
];
