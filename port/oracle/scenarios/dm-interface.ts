/**
 * Call scenarios for the run-time API's way into the data models: org.adl.datamodels.DMFactory,
 * org.adl.datamodels.SCODataManager and org.adl.datamodels.DMInterface, for oracle/call-oracle.js.
 *
 *   node --experimental-strip-types oracle/scenarios/dm-interface.ts > oracle/scenarios/dm-interface.json
 *   npm run oracle -- call oracle/scenarios/dm-interface.json oracle/golden/dm-interface.json
 *
 * DMInterface is driven as the API adapter drives it: element names and values as strings, against a
 * SCODataManager holding the cmi and adl.nav models (addDM(1), addDM(2)). Each name in NAMES goes through
 * all four process* methods; values come from VALUES. The names include the malformed and edge cases a
 * SCO can send (empty parts, bad indexes, delimiters in odd places, unknown bindings), so that the
 * handlers' 9000 and every exception that escapes them are recorded. SCODataManager is also called
 * directly: with no models, with one, with both, and with a repeated or unknown addDM.
 * Every get also reads the element's set-by-SCO mark (DMProcessingInfo.mSetBySCO), and each direct
 * setValue on the manager is followed by a get that reads it: that mark is where the setValue flag
 * DMInterface and SCODataManager pass along shows, and without these reads four plants that drop or
 * invert the flag went uncaught (oracle/plants/dm-interface.json).
 */
import type { Scenario, Step } from "./messages.ts";

const S = "Ljava/lang/String;";
const DR = "org.adl.datamodels.DMRequest";
const PI = "org.adl.datamodels.DMProcessingInfo";
const DF = "org.adl.datamodels.DMFactory";
const SDM = "org.adl.datamodels.SCODataManager";
const DI = "org.adl.datamodels.DMInterface";

const L = (c: string): string => `L${c.replace(/\./g, "/")};`;
const L_DR = L(DR);
const L_PI = L(PI);
const L_SDM = L(SDM);
const L_DM = L("org.adl.datamodels.DataModel");

const D = {
  createDM: `(I)${L_DM}`,
  getGV4: `(${S}Z${L_SDM}${L_PI})I`,
  getGV5: `(${S}ZZ${L_SDM}${L_PI})I`,
  setSV4: `(${S}${S}Z${L_SDM})I`,
  setSV5: `(${S}${S}Z${L_SDM}Z)I`,
  eq: `(${S}${S}${L_SDM})I`,
  val: `(${S}${S}${L_SDM})I`,
  mGet: `(${L_DR}${L_PI})I`,
  mSet: `(${L_DR})I`,
  mSetZ: `(${L_DR}Z)I`,
  mEq: `(${L_DR})I`,
  mVal: `(${L_DR})I`,
  mDM: `(${S})${L_DM}`,
  bind: `()${S}`,
};

const ref = (r: string): { ref: string } => ({ ref: r });
const call = (r: string, method: string, desc: string, args: unknown[] = [], as?: string): Step =>
  as === undefined ? { call: r, method, desc, args } : { call: r, method, desc, args, as };
const stat = (cls: string, method: string, desc: string, args: unknown[] = [], as?: string): Step =>
  as === undefined ? { static: cls, method, desc, args } : { static: cls, method, desc, args, as };
const get = (r: string, field: string, canon?: "commaParts"): Step => {
  const s: Step = { get: r, field };
  if (canon !== undefined) s.canon = canon;
  return s;
};
const mk = (cls: string, desc: string, args: unknown[], as: string): Step => ({ new: cls, desc, args, as });

let seq = 0;
const fresh = (p: string): string => `${p}${seq++}`;

/** _children values come from Children with randomize on, an unseeded shuffle: compared as sorted parts. */
const shuffled = (elem: string | null): "commaParts" | undefined => (elem !== null && /_children$/.test(elem) ? "commaParts" : undefined);

/** A manager with the given addDM calls. */
function manager(types: number[]): [string, Step[]] {
  const m = fresh("m");
  return [m, [mk(SDM, "()V", [], m), ...types.map((t) => call(m, "addDM", "(I)V", [t]))]];
}

/**
 * DMInterface.processGetValue (five-argument form unless four is set), then the value it left and the
 * element's set-by-SCO mark (SCORM_2004_DMElement.getValue copies mSetBySCO into the DMProcessingInfo), the
 * only place the setValue flag that DMInterface and SCODataManager pass along can be seen.
 */
function gv(m: string | null, elem: string | null, admin: boolean, defs: boolean, four = false): Step[] {
  const info = fresh("i");
  const mgr = m === null ? null : ref(m);
  return [
    mk(PI, "()V", [], info),
    four ? stat(DI, "processGetValue", D.getGV4, [elem, defs, mgr, ref(info)]) : stat(DI, "processGetValue", D.getGV5, [elem, admin, defs, mgr, ref(info)]),
    get(info, "mValue", shuffled(elem)),
    get(info, "mSetBySCO"),
  ];
}

/** SCODataManager.getValue on a fresh request, then the element's set-by-SCO mark. */
function markAfter(m: string, elem: string): Step[] {
  const r = fresh("r");
  const info = fresh("i");
  return [mk(DR, `(${S}ZZ)V`, [elem, false, false], r), mk(PI, "()V", [], info), call(m, "getValue", D.mGet, [ref(r), ref(info)]), get(info, "mSetBySCO")];
}
const sv = (m: string | null, elem: string | null, value: string | null, admin: boolean, bySco?: boolean): Step =>
  bySco === undefined
    ? stat(DI, "processSetValue", D.setSV4, [elem, value, admin, m === null ? null : ref(m)])
    : stat(DI, "processSetValue", D.setSV5, [elem, value, admin, m === null ? null : ref(m), bySco]);
const eq = (m: string | null, elem: string | null, value: string | null): Step => stat(DI, "processEquals", D.eq, [elem, value, m === null ? null : ref(m)]);
const va = (m: string | null, elem: string | null, value: string | null): Step => stat(DI, "processValidate", D.val, [elem, value, m === null ? null : ref(m)]);

const NAMES: (string | null)[] = [
  null, "", " ", ".", "..", "cmi", "adl", "adl.nav", "cmi.", ".cmi", "cmi..location", "CMI.location", "foo", "foo.bar",
  "cmi._version", "cmi._version.x", "cmi.location", "cmi.location.x", " cmi.location", "cmi.location ", "cmi.learner_name",
  "cmi.learner_id", "cmi.credit", "cmi.mode", "cmi.launch_data", "cmi.completion_status", "cmi.success_status", "cmi.exit",
  "cmi.entry", "cmi.session_time", "cmi.total_time", "cmi.suspend_data", "cmi.progress_measure", "cmi.scaled_passing_score",
  "cmi.completion_threshold", "cmi.max_time_allowed", "cmi.time_limit_action",
  "cmi.score", "cmi.score.", "cmi.score._children", "cmi.score.scaled", "cmi.score.raw", "cmi.score.min", "cmi.score.max", "cmi.score.bogus",
  "cmi.learner_preference._children", "cmi.learner_preference.audio_level", "cmi.learner_preference.language",
  "cmi.learner_preference.delivery_speed", "cmi.learner_preference.audio_captioning",
  "cmi.comments_from_learner._children", "cmi.comments_from_learner._count", "cmi.comments_from_learner.0.comment",
  "cmi.comments_from_learner.0.location", "cmi.comments_from_learner.0.timestamp", "cmi.comments_from_learner.1.comment",
  "cmi.comments_from_lms._count", "cmi.comments_from_lms.0.comment",
  "cmi.objectives._children", "cmi.objectives._count", "cmi.objectives.0.id", "cmi.objectives.0.score.scaled",
  "cmi.objectives.0.success_status", "cmi.objectives.0.description", "cmi.objectives.1.id", "cmi.objectives.5.id",
  "cmi.interactions._children", "cmi.interactions._count", "cmi.interactions.0.id", "cmi.interactions.0.type",
  "cmi.interactions.0.timestamp", "cmi.interactions.0.weighting", "cmi.interactions.0.learner_response", "cmi.interactions.0.result",
  "cmi.interactions.0.latency", "cmi.interactions.0.description", "cmi.interactions.0.objectives._count",
  "cmi.interactions.0.objectives.0.id", "cmi.interactions.0.correct_responses._count", "cmi.interactions.0.correct_responses.0.pattern",
  "cmi.interactions.x.id", "cmi.interactions.-1.id", "cmi.interactions.01.id", "cmi.interactions.99999999999.id",
  "cmi.interactions.2147483647.id", "cmi.interactions..id", "cmi.interactions.0", "cmi.interactions.0.",
  "cmi.learner_name.{lang=en}", "cmi.location.{lang=en}", "cmi.comments_from_learner.0.comment.{lang=en}", "{lang=en}",
  "cmi.{lang=en}", "cmi.score.{a=b}", "cmi.interactions.{a=b}.id", "cmi.interactions.0.{a=b}",
  "adl.nav.request", "adl.nav.request.x", "adl.nav.request_valid", "adl.nav.request_valid.continue", "adl.nav.request_valid.previous",
  "adl.nav.request_valid.choice", "adl.nav.request_valid.choice.{target=a}", "adl.nav.request_valid.choice.{target=}",
  "adl.nav.request_valid.choice.{target}", "adl.nav.request_valid.jump.{target=a}", "adl.nav.request_valid.choice.x",
  "adl.data._children", "adl.data._count", "adl.data.0.id", "adl.data.0.store", "adl.bogus", "adl.nav.bogus",
];

const VALUES: (string | null)[] = [
  null, "", "x", "0", "1", "0.5", "-1", "abc", "completed", "passed", "suspend", "logout", "PT1S", "PT1H30M",
  "2009-04-07T10:20:30", "{lang=en}hello", "{lang=}x", "{order_matters=true}a", "true-false", "continue", "previous",
  "{target=a}choice", "exit", "a".repeat(260),
];

const scenarios: Scenario[] = [];

{
  const steps: Step[] = [];
  for (const t of [-2, -1, 0, 1, 2, 3, 2147483647]) {
    const d = fresh("f");
    steps.push(stat(DF, "createDM", D.createDM, [t], d));
    if (t === 1 || t === 2) steps.push(call(d, "getDMBindingString", D.bind));
  }
  const a = fresh("f");
  const b = fresh("f");
  steps.push(stat(DF, "createDM", D.createDM, [1], a), stat(DF, "createDM", D.createDM, [1], b), { same: [a, b] });
  steps.push(mk(DF, "()V", [], fresh("f")), mk(DI, "()V", [], fresh("f")));
  scenarios.push({ name: "factory: createDM for each type", steps });
}

{
  const steps: Step[] = [];
  const [m, ms] = manager([]);
  steps.push(...ms);
  steps.push(call(m, "getDataModel", D.mDM, ["cmi"]), call(m, "getDataModel", D.mDM, [null]));
  // Every request gets 9001, a null one included; the request's tokens are not read.
  const r = fresh("r");
  const info = fresh("i");
  steps.push(mk(DR, `(${S}ZZ)V`, ["cmi.location", false, false], r), mk(PI, "()V", [], info));
  steps.push(call(m, "getValue", D.mGet, [ref(r), ref(info)]), call(m, "getValue", D.mGet, [null, ref(info)]));
  steps.push(call(m, "setValue", D.mSet, [ref(r)]), call(m, "setValue", D.mSetZ, [null, true]));
  steps.push(call(m, "validate", D.mVal, [ref(r)]), call(m, "equals", D.mEq, [ref(r)]), call(m, "equals", D.mEq, [null]));
  steps.push(call(r, "getNextToken", `()${L("org.adl.datamodels.RequestToken")}`));
  steps.push(call(m, "initialize", "()V"), call(m, "terminate", "()V"));
  steps.push(call(m, "addDM", "(I)V", [0]), call(m, "addDM", "(I)V", [-1]), call(m, "getDataModel", D.mDM, ["cmi"]), call(m, "terminate", "()V"));
  steps.push(...gv(m, "cmi.location", false, false), sv(m, "cmi.location", "x", false), eq(m, "cmi.location", "x"), va(m, "cmi.location", "x"));
  scenarios.push({ name: "manager: no data models", steps });
}

{
  const steps: Step[] = [];
  const [m, ms] = manager([2, 1, 1, 2, 0]);
  steps.push(...ms);
  const c1 = fresh("c");
  const c2 = fresh("c");
  const n1 = fresh("c");
  steps.push(call(m, "getDataModel", D.mDM, ["cmi"], c1), call(m, "getDataModel", D.mDM, ["adl"], n1), call(m, "getDataModel", D.mDM, ["nav"]));
  steps.push(call(m, "addDM", "(I)V", [1]), call(m, "getDataModel", D.mDM, ["cmi"], c2), { same: [c1, c2] });
  steps.push(call(c1, "getDMBindingString", D.bind), call(n1, "getDMBindingString", D.bind));
  steps.push(call(m, "getDataModel", D.mDM, [""]), call(m, "getDataModel", D.mDM, [null]));
  // Requests straight to the manager: it reads the binding token itself.
  for (const elem of ["cmi.location", "adl.nav.request", "foo.bar", "cmi", "cmi.location.{lang=en}", ".x", "cmi.score._children"]) {
    const r = fresh("r");
    const info = fresh("i");
    steps.push(mk(DR, `(${S}ZZ)V`, [elem, false, false], r), mk(PI, "()V", [], info), call(m, "getValue", D.mGet, [ref(r), ref(info)]), get(info, "mValue", shuffled(elem)));
    const s = fresh("r");
    // The one-argument setValue passes false, the two-argument one the caller's flag: read the mark after each.
    steps.push(mk(DR, `(${S}${S}Z)V`, [elem, "x", false], s), call(m, "setValue", D.mSet, [ref(s)]), ...markAfter(m, elem));
    const s2 = fresh("r");
    steps.push(mk(DR, `(${S}${S}Z)V`, [elem, "continue", true], s2), call(m, "setValue", D.mSetZ, [ref(s2), true]), ...markAfter(m, elem));
    const v = fresh("r");
    steps.push(mk(DR, `(${S}${S}Z)V`, [elem, "x", false], v), call(m, "validate", D.mVal, [ref(v)]));
    const e = fresh("r");
    steps.push(mk(DR, `(${S}${S}Z)V`, [elem, "x", false], e), call(m, "equals", D.mEq, [ref(e)]));
    // A request whose tokens are used up: the manager's getNextToken() is null.
    const u = fresh("r");
    const ui = fresh("i");
    steps.push(mk(DR, `(${S}ZZ)V`, [elem, false, false], u));
    for (let k = 0; k < 6; k++) steps.push(call(u, "getNextToken", `()${L("org.adl.datamodels.RequestToken")}`));
    steps.push(mk(PI, "()V", [], ui), call(m, "getValue", D.mGet, [ref(u), ref(ui)]));
    // A request whose binding token was already read: the manager's first token is not a binding (9000),
    // or there is none. DMInterface always hands over fresh requests, so only a direct call gets here.
    const NT = `()${L("org.adl.datamodels.RequestToken")}`;
    const a = fresh("r");
    const ai = fresh("i");
    steps.push(mk(DR, `(${S}ZZ)V`, [elem, false, false], a), call(a, "getNextToken", NT), mk(PI, "()V", [], ai), call(m, "getValue", D.mGet, [ref(a), ref(ai)]), get(ai, "mValue"));
    for (const [method, desc, extra] of [["setValue", D.mSet, []], ["setValue", D.mSetZ, [true]], ["validate", D.mVal, []], ["equals", D.mEq, []]] as const) {
      const b = fresh("r");
      steps.push(mk(DR, `(${S}${S}Z)V`, [elem, "x", false], b), call(b, "getNextToken", NT), call(m, method, desc, [ref(b), ...extra]));
    }
  }
  steps.push(call(m, "initialize", "()V"));
  scenarios.push({ name: "manager: both models, repeated and unknown addDM, direct requests", steps });
}

{
  const steps: Step[] = [];
  const [m, ms] = manager([1]);
  steps.push(...ms, call(m, "getDataModel", D.mDM, ["adl"]));
  steps.push(...gv(m, "adl.nav.request", false, false), ...gv(m, "cmi.location", false, false), sv(m, "adl.nav.request", "continue", false));
  scenarios.push({ name: "manager: the cmi model alone", steps });
}

{
  const steps: Step[] = [];
  for (const elem of ["cmi.location", "", null, "foo.bar"]) {
    steps.push(...gv(null, elem, false, false), ...gv(null, elem, true, true), ...gv(null, elem, false, true, true));
    for (const v of ["x", null]) steps.push(sv(null, elem, v, false), sv(null, elem, v, true, true), eq(null, elem, v), va(null, elem, v));
  }
  scenarios.push({ name: "interface: a null manager", steps });
}

for (const [label, slice] of [["part 1", NAMES.slice(0, 40)], ["part 2", NAMES.slice(40, 80)], ["part 3", NAMES.slice(80)]] as const) {
  const steps: Step[] = [];
  const [m, ms] = manager([1, 2]);
  steps.push(...ms);
  for (const elem of slice) {
    steps.push(...gv(m, elem, false, false), ...gv(m, elem, true, false), ...gv(m, elem, false, true), ...gv(m, elem, true, true, true));
    for (const v of VALUES) {
      steps.push(va(m, elem, v), eq(m, elem, v));
    }
    for (const v of VALUES) steps.push(sv(m, elem, v, false));
    steps.push(...gv(m, elem, true, true));
    for (const v of VALUES) steps.push(sv(m, elem, v, true, true));
    steps.push(...gv(m, elem, true, false), ...gv(m, elem, false, false));
    for (const v of VALUES) steps.push(eq(m, elem, v));
  }
  scenarios.push({ name: `interface: every name through every entry point, ${label}`, steps });
}

{
  // A SCO session through the interface: record ids, then terminate with each exit and the state it leaves.
  for (const exit of ["suspend", "logout", "normal", "time-out", ""]) {
    const steps: Step[] = [];
    const [m, ms] = manager([1, 2]);
    steps.push(...ms, call(m, "initialize", "()V"));
    steps.push(sv(m, "cmi.interactions.0.id", "q1", false), sv(m, "cmi.interactions.1.id", "q1", false), sv(m, "cmi.interactions.1.id", "q2", false));
    steps.push(sv(m, "cmi.objectives.0.id", "o1", false), sv(m, "cmi.objectives.1.id", "o1", false), sv(m, "cmi.objectives.0.id", "o2", false));
    steps.push(eq(m, "cmi.objectives.0.id", "o1"), eq(m, "cmi.objectives.0.id", "o2"), eq(m, "cmi.interactions._count", "2"));
    steps.push(sv(m, "cmi.session_time", "PT1M", false), sv(m, "cmi.score.scaled", "0.7", false), sv(m, "cmi.scaled_passing_score", "0.5", true));
    steps.push(sv(m, "cmi.progress_measure", "0.4", false), sv(m, "cmi.completion_threshold", "0.3", true));
    steps.push(sv(m, "adl.nav.request", "continue", false), sv(m, "cmi.exit", exit, false), ...gv(m, "cmi.exit", true, false));
    steps.push(call(m, "terminate", "()V"));
    for (const e of ["cmi.entry", "cmi.exit", "cmi.total_time", "cmi.session_time", "cmi.completion_status", "cmi.success_status", "adl.nav.request", "cmi.interactions._count", "cmi.objectives._count"]) {
      steps.push(...gv(m, e, false, false), ...gv(m, e, true, false));
    }
    steps.push(call(m, "terminate", "()V"), ...gv(m, "cmi.total_time", true, false), ...gv(m, "cmi.entry", true, false));
    scenarios.push({ name: `interface: a session ending with exit "${exit}"`, steps });
  }
}

process.stdout.write(JSON.stringify(scenarios, null, 1) + "\n");
