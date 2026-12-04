/**
 * Call scenarios for the data-model request layer (org.adl.datamodels.*): RequestDelimiter, RequestToken,
 * DMRequest, DMElementDescriptor and DMTimeUtility, for oracle/call-oracle.js.
 *
 *   node --experimental-strip-types oracle/scenarios/datamodel.ts > oracle/scenarios/datamodel.json
 *   npm run oracle -- call oracle/scenarios/datamodel.json oracle/golden/datamodel.json
 *
 * Constructors are called on inputs that may throw; the calls listed after one run on its result, or
 * record {"noRef": true} when it threw (call-oracle.js header). The replay runs under Java profile "8", as
 * the oracle does, so "+1" parses as an index here; profile 6 rejects it (profile site S4).
 */
import type { Scenario, Step } from "./messages.ts";

const S = "Ljava/lang/String;";
const RD = "org.adl.datamodels.RequestDelimiter";
const RT = "org.adl.datamodels.RequestToken";
const DR = "org.adl.datamodels.DMRequest";
const ED = "org.adl.datamodels.DMElementDescriptor";
const TU = "org.adl.datamodels.DMTimeUtility";
const RT_DESC = "()Lorg/adl/datamodels/RequestToken;";

const call = (ref: string, method: string, desc: string, args: unknown[] = [], as?: string): Step =>
  as === undefined ? { call: ref, method, desc, args } : { call: ref, method, desc, args, as };

/** RequestDelimiter's getters on a ref. */
function delimiterReads(ref: string): Step[] {
  return [call(ref, "getName", `()${S}`), call(ref, "getValue", `()${S}`), call(ref, "showDotNotation", `()${S}`)];
}

/** Everything a RequestToken answers, including the delimiter it holds at 0 (read back through its getters). */
function tokenReads(ref: string): Step[] {
  return [
    call(ref, "getType", "()I"),
    call(ref, "getValue", `()${S}`),
    call(ref, "getDelimiterCount", "()I"),
    ...["lang", "a", "c", "zz", null].flatMap((name): Step[] => [
      call(ref, "getDelimiterIndex", `(${S})I`, [name]),
      call(ref, "getDelimiterValue", `(${S})${S}`, [name]),
    ]),
    ...[-1, 0, 1, 2].map((n) => call(ref, "getDelimiterValueAt", `(I)${S}`, [n])),
    call(ref, "getDelimiterAt", "(I)Lorg/adl/datamodels/RequestDelimiter;", [0], `${ref}d0`),
    ...delimiterReads(`${ref}d0`),
    ...[1, 2, 5].map((n) => call(ref, "getDelimiterAt", "(I)Lorg/adl/datamodels/RequestDelimiter;", [n])),
  ];
}

/** Text for RequestToken: element names, indices (signs, overflow, non-ASCII digits), delimiter runs well and badly formed. */
const TOKEN_INPUTS: (string | null)[] = [
  null, "", " ", "a", "0", "7", "-1", "+1", "007", "-0", "2147483647", "2147483648", "١", "５",
  "{a=b}", "{a=b}x", "{lang=en}{a=b}rest", "{lang=en", "{=b}x", "{a}x", "{a=}x", "{a=b}5", "x{a=b}", "{{a=b}}",
  "{a=b}}", "}{a=b}", "{a=b{c=d}}x", "{lang=en}", "{a=b}{=c}x", "{a=b}{c}x", "{a=b=c}x", "{lang=en}{lang=fr}x",
];

/** Element names for DMRequest: empty and dot-only, leading/trailing/doubled dots, index forms, delimiters inside. */
const ELEMENTS: (string | null)[] = [
  null, "", ".", "..", "cmi", "cmi.", ".cmi", "cmi..location", "cmi.location", "cmi.interactions.0.id",
  "cmi.interactions.-1.id", "cmi.interactions.+1.id", "cmi.interactions.007.id", "cmi.x.2147483648.y", "5.x", "-1",
  "cmi.{a=b}", "cmi.{a=b}x", "cmi.{=b}x", "cmi.{a}x", "adl.nav.request_valid.choice.{target=intro}",
  "cmi.interactions.0.correct_responses.0.pattern", "cmi.ｘ", " .x", "cmi.١",
];

/** SetValue values: none, empty, plain, with delimiters (one, two, malformed, unterminated). */
const VALUES: (string | null)[] = [
  null, "", "x", "{lang=en}hello", "{lang=en}{x=y}v", "{lang=en", "{=x}v", "{lang}v", "{case_matters=true}{order_matters=false}a[,]b", "{a=b}",
];

/** Everything a DMRequest answers, walking its tokens with getNextToken() and reading each one. */
function requestReads(ref: string): Step[] {
  const steps: Step[] = [
    call(ref, "numTokens", "()I"),
    call(ref, "isAdminRequest", "()Z"),
    call(ref, "isGetValueRequest", "()Z"),
    call(ref, "supplyDefaultDelimiters", "()Z"),
    call(ref, "showDotNotation", `()${S}`),
    call(ref, "hasMoreTokens", "()Z"),
    call(ref, "getCurTokenCount", "()I"),
    call(ref, "getCurToken", RT_DESC, [], `${ref}c`),
    call(`${ref}c`, "getType", "()I"),
  ];
  for (let i = 0; i < 7; i++) {
    steps.push(call(ref, "getNextToken", RT_DESC, [], `${ref}n${i}`));
    steps.push(call(`${ref}n${i}`, "getType", "()I"), call(`${ref}n${i}`, "getValue", `()${S}`), call(`${ref}n${i}`, "getDelimiterCount", "()I"));
    steps.push(call(`${ref}n${i}`, "getDelimiterValueAt", `(I)${S}`, [0]));
    steps.push(call(ref, "hasMoreTokens", "()Z"), call(ref, "getCurTokenCount", "()I"));
  }
  steps.push(
    call(ref, "getCurToken", RT_DESC),
    ...[-1, 0, 1, 99].map((n) => call(ref, "getToken", "(I)Lorg/adl/datamodels/RequestToken;", [n])),
    call(ref, "getToken", "(I)Lorg/adl/datamodels/RequestToken;", [0], `${ref}t0`),
    call(`${ref}t0`, "getValue", `()${S}`),
    call(ref, "reset", "()V"),
    call(ref, "getCurTokenCount", "()I"),
    call(ref, "hasMoreTokens", "()Z"),
    call(ref, "getCurToken", RT_DESC, [], `${ref}r`),
    call(`${ref}r`, "getType", "()I"),
  );
  return steps;
}

function delimiterScenario(): Scenario {
  const steps: Step[] = [];
  const pairs: [string | null, string | null][] = [
    ["a", "b"], ["", ""], ["", "x"], [null, "x"], ["x", null], [null, null], ["lang", "en-US"], ["a=b", "c}"], [" ", " "],
  ];
  pairs.forEach(([n, v], k) => {
    steps.push({ new: RD, desc: `(${S}${S})V`, args: [n, v], as: `d${k}` });
    steps.push(...delimiterReads(`d${k}`));
  });
  return { name: RD, steps };
}

function tokenScenario(): Scenario {
  const steps: Step[] = [];
  let k = 0;
  for (const bl of [false, true]) {
    for (const s of TOKEN_INPUTS) {
      const ref = `t${k++}`;
      steps.push({ new: RT, desc: `(${S}Z)V`, args: [s, bl], as: ref }, ...tokenReads(ref));
    }
  }
  for (const n of [-1, 0, 1, 2, 3, 4, 5]) {
    for (const s of [null, "", "a", "0", "-1", "+1", "2147483648", "{a=b}x", "{lang=en}{a=b}", "{=b}", "{a=b}{=c}", "{a}", "x{a=b}"]) {
      const ref = `t${k++}`;
      steps.push({ new: RT, desc: `(${S}I)V`, args: [s, n], as: ref }, ...tokenReads(ref));
    }
  }
  for (const f of ["TOKEN_UNKNOWN", "TOKEN_DATA_MODEL", "TOKEN_ELEMENT", "TOKEN_INDEX", "TOKEN_VALUE", "TOKEN_ARGUMENT"]) steps.push({ get: RT, field: f });
  return { name: RT, steps };
}

function requestScenario(): Scenario {
  const steps: Step[] = [{ get: DR, field: "NO_MORE_TOKENS" }];
  let k = 0;
  const add = (desc: string, args: unknown[]): void => {
    const ref = `r${k++}`;
    steps.push({ new: DR, desc, args, as: ref }, ...requestReads(ref));
  };
  for (const e of ELEMENTS) add(`(${S})V`, [e]);
  for (const e of ELEMENTS) for (const [a, d] of [[true, false], [false, true]]) add(`(${S}ZZ)V`, [e, a, d]);
  for (const e of [null, "cmi.location", "cmi.interactions.0.learner_response", "..", "cmi.{=b}x"]) for (const v of VALUES) add(`(${S}${S})V`, [e, v]);
  for (const e of [null, "cmi.comments_from_learner.0.comment", ""]) for (const v of VALUES) add(`(${S}${S}Z)V`, [e, v, true]);
  return { name: DR, steps };
}

function descriptorScenario(): Scenario {
  const fields = [
    "mBinding", "mChildren", "mIsReadable", "mIsWriteable", "mDelimiters", "mInitial", "mDependentOn", "mIsUnique",
    "mWriteOnce", "mValueSPM", "mSPM", "mOldSPM", "mMaximum", "mShowChildren", "mValidator",
  ];
  const steps: Step[] = [
    { vector: ["child1", "child2"], as: "kids" },
    { new: "org.adl.datamodels.datatypes.SPMRangeValidator", desc: "(I)V", args: [10], as: "val" },
  ];
  const ctors: { desc: string; args: unknown[] }[] = [
    { desc: `(${S}Ljava/util/Vector;I)V`, args: ["objectives", { ref: "kids" }, 100] },
    { desc: `(${S}Ljava/util/Vector;)V`, args: ["interactions", null] },
    { desc: `(${S}Ljava/util/Vector;)V`, args: ["comments", { ref: "kids" }] },
    { desc: `(${S}${S}Lorg/adl/datamodels/DMTypeValidator;)V`, args: ["location", "", { ref: "val" }] },
    { desc: `(${S}${S}ILorg/adl/datamodels/DMTypeValidator;)V`, args: [null, null, 4000, null] },
  ];
  ctors.forEach((c, k) => {
    steps.push({ new: ED, desc: c.desc, args: c.args, as: `e${k}` });
    for (const f of fields) steps.push({ get: `e${k}`, field: f });
    // clone(): a shallow copy with every field; changing the copy leaves the original as it was.
    steps.push(call(`e${k}`, "clone", "()Ljava/lang/Object;", [], `c${k}`));
    for (const f of fields) steps.push({ get: `c${k}`, field: f });
    steps.push({ set: `c${k}`, field: "mBinding", value: "changed" }, { set: `c${k}`, field: "mSPM", value: 7 }, { set: `c${k}`, field: "mIsReadable", value: false });
    for (const f of ["mBinding", "mSPM", "mIsReadable"]) steps.push({ get: `e${k}`, field: f }, { get: `c${k}`, field: f });
  });
  return { name: ED, steps };
}

/** Durations for DMTimeUtility.add: every part alone and together, carries, fractions, malformed text, overflow. */
const TIMES: (string | null)[] = [
  null, "", "P", "PT", "1Y", "xP", "pt1s", "P1Y", "P1M", "P1D", "PT1H", "PT1M", "PT1S", "PT1.5S", "PT1.05S", "PT0.5S",
  "PT.5S", "PT1.123S", "PT1.S", "PT5.5.5S", "P1Y2M3DT4H5M6.78S", "PT59M59.99S", "PT23H59M59.99S", "PT99S", "PT100H",
  "P-1D", "PT-5S", "P2147483647D", "PT2147483647H", "P1", "PT1", "P1YT", "PT1H2", "P1M2D", "P1Y2D", "PT1M2S", "PT1H2S",
  "P1DT", "P0Y0M0DT0H0M0S", "P1Y1Y", "PTS", "PT1H1H", "PT0.99S", "PT00.01S", "P1YT1S", "P1MT1M", "PT1M1M",
];
const TIME_PAIRS: [string | null, string | null][] = [
  ["PT0.99S", "PT0.01S"], ["PT59S", "PT1S"], ["PT59M", "PT1M"], ["PT23H", "PT1H"], ["PT59M59.99S", "PT0.01S"],
  ["PT23H59M59.99S", "PT0.01S"], ["PT2147483647H", "PT1H"], ["P2147483647D", "P1D"], ["PT2147483647S", "PT1S"],
  ["PT1.5S", "PT1.5S"], ["PT0.05S", "PT0.05S"], ["P1D", "PT24H"], ["PT-1S", "PT1S"], [null, null], ["PT99.99S", "PT99.99S"],
];

function timeScenario(): Scenario {
  const steps: Step[] = [{ new: TU, desc: "()V", args: [], as: "u" }];
  const add = (a: string | null, b: string | null): Step => ({ static: TU, method: "add", desc: `(${S}${S})${S}`, args: [a, b] });
  for (const t of TIMES) steps.push(add(t, "PT0S"), add("PT0S", t), add(t, "P1DT1H1M1.01S"));
  for (const [a, b] of TIME_PAIRS) steps.push(add(a, b));
  return { name: TU, steps };
}

export const scenarios: Scenario[] = [delimiterScenario(), tokenScenario(), requestScenario(), descriptorScenario(), timeScenario()];

if (process.argv[1]?.endsWith("datamodel.ts")) process.stdout.write(JSON.stringify(scenarios) + "\n");
