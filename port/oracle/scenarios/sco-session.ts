/**
 * Call scenarios for the SCO run-time test's session record and its report:
 * org.adl.testsuite.rte.sco.SCOSession and org.adl.testsuite.rte.sco.SCOComplianceReporter, for
 * oracle/call-oracle.js.
 *
 *   node --experimental-strip-types oracle/scenarios/sco-session.ts > oracle/scenarios/sco-session.json
 *   npm run oracle -- call oracle/scenarios/sco-session.json oracle/golden/sco-session.json
 *
 * SCOSession is driven through every public method, and after each change the whole state is read: every
 * query method, the three Vectors it hands out, and every private field (get steps). The fields matter:
 * mLmsInitializeStatus and mLmsFinishStatus are only seen ANDed together through the methods, and the six
 * status Vectors not at all, so a plant that swaps or drops one of their writes is only caught by reading
 * the field (the lesson of mSetBySCO in oracle/scenarios/dm-interface.ts).
 * - Each mutator once on a fresh session, including setDataModel with all 14 SCORM 1.2 names (each `||`
 *   operand), case variants that equalsIgnoreCase accepts (dotted capital I, long s), SCORM 2004 names,
 *   names differing only in case (contains is case-sensitive, so both are stored), and null.
 * - Every status sequence for every call kind, with and without calls, with and without data model use:
 *   the loops of supportsDataTransfer, supportsStateManagement and isDataModelCompliant.
 * - clearSession: the Vectors handed out before it are the same objects after it, emptied (same steps).
 * - Three seeded walks of random mutators, the full state read after each.
 * SCOComplianceReporter is driven with sessions in each state reportCompliance distinguishes, through
 * reportCompliance(String) and reportCompliance(boolean), with AuditorIndicator.OFF true and false; then
 * both log queues (SummaryLogMessageCollection, DetailedLogMessageCollection) are drained message by
 * message, one read past the end (NoSuchElementException) so that an extra message would show. hasMessages
 * is never called: on an empty queue it wait()s forever in the original.
 */
import type { Scenario, Step } from "./messages.ts";

const SS = "org.adl.testsuite.rte.sco.SCOSession";
const CR = "org.adl.testsuite.rte.sco.SCOComplianceReporter";
const SUM = "org.adl.logging.SummaryLogMessageCollection";
const DET = "org.adl.logging.DetailedLogMessageCollection";
const AUD = "org.adl.testsuite.util.AuditorIndicator";
const S = "Ljava/lang/String;";
const VEC = "Ljava/util/Vector;";
const L = (c: string): string => `L${c.replace(/\./g, "/")};`;

const ref = (r: string): { ref: string } => ({ ref: r });
const call = (r: string, method: string, desc: string, args: unknown[] = [], as?: string): Step =>
  as === undefined ? { call: r, method, desc, args } : { call: r, method, desc, args, as };
const get = (r: string, field: string): Step => ({ get: r, field });
const mk = (cls: string, desc: string, args: unknown[], as: string): Step => ({ new: cls, desc, args, as });

let seq = 0;
const fresh = (p: string): string => `${p}${seq++}`;

const QUERIES_Z = [
  "isLMSFinished", "isLMSInitialized", "getExecutionState", "getDataTransfer", "getStateManagement", "supportsMinAPI",
  "supportsFindAPI", "supportsExecutionState", "supportsDataTransfer", "supportsStateManagement", "isDMElementsUsed",
  "isDataModelCompliant", "isSCORTE1", "isSCORTE2", "isSCORTE3", "calledOtherAPIs", "calledDataTransfer", "calledStateManagment",
];
const VECTOR_GETTERS = ["getDataModelItems", "getDataTransferCalls", "getStateMgmtCalls"];
const FIELDS = [
  "mScoRTE1", "mScoRTE2", "mScoRTE3", "mLmsInitializeCalled", "mLmsFinishedCalled", "mLmsGetValueCalled", "mLmsSetValueCalled",
  "mLmsCommitCalled", "mLmsGetLastErrorCalled", "mLmsGetErrorStringCalled", "mLmsGetDiagnosticCalled", "mExecutionStateCalled",
  "mDataTransferCalled", "mStateManagementCalled", "mFindAPI", "mLmsInitializeStatus", "mLmsFinishStatus", "mLmsGetValueStatus",
  "mLmsSetValueStatus", "mLmsCommitStatus", "mLmsGetLastErrorStatus", "mLmsGetErrorStringStatus", "mLmsGetDiagnosticStatus",
  "mErrors", "mDmElementsSupported", "mDataTransferCallsSupported", "mStateManagementCallsSupported",
];

/** The whole state of a session: every query, the three Vectors it hands out, every field. */
function probe(s: string): Step[] {
  return [
    ...QUERIES_Z.map((m) => call(s, m, "()Z")),
    call(s, "getErrors", "()I"),
    ...VECTOR_GETTERS.map((m) => call(s, m, `()${VEC}`)),
    ...FIELDS.map((f) => get(s, f)),
  ];
}

const NO_ARG = [
  "lmsInitializedCalled", "lmsFinishCalled", "lmsGetValueCalled", "lmsSetValueCalled", "lmsCommitCalled", "lmsGetLastErrorCalled",
  "lmsGetErrorStringCalled", "lmsGetDiagnosticCalled", "setInitializeStatus", "setFinishStatus", "setFindAPI", "setExecutionState",
  "setDataTransfer", "setStateManagement", "setError", "clearSession",
];
const STATUS = ["setGetValueStatus", "setSetValueStatus", "setCommitStatus", "setGetLastErrorStatus", "setGetErrorStringStatus", "setGetDiagnosticStatus"];
const RTE2 = [
  "cmi.core._children", "cmi.core.student_id", "cmi.core.student_name", "cmi.core.lesson_location", "cmi.core.credit",
  "cmi.core.lesson_status", "cmi.core.entry", "cmi.core.score._children", "cmi.core.score.raw", "cmi.core.total_time",
  "cmi.core.exit", "cmi.core.session_time", "cmi.suspend_data", "cmi.launch_data",
];
const DM_NAMES: (string | null)[] = [
  ...RTE2,
  "CMI.CORE.ENTRY", "Cmi.Suspend_Data", "cmi.core.ex\u0130t", "cmi.\u017Fuspend_data", "cmi.core.exit ", "cmi.core.exi",
  "cmi.location", "cmi.completion_status", "cmi.interactions.0.id", "adl.nav.request", "", "cmi.core",
  null,
];
const CALL_NAMES: (string | null)[] = ["GetValue", "SetValue", "Commit", "GetLastError", "getvalue", "", null];

type Mutator = (s: string) => Step;
const MUTATORS: Mutator[] = [
  ...NO_ARG.map((m) => (s: string) => call(s, m, "()V")),
  ...STATUS.flatMap((m) => [true, false].map((b) => (s: string) => call(s, m, "(Z)V", [b]))),
  ...DM_NAMES.map((n) => (s: string) => call(s, "setDataModel", `(${S})V`, [n])),
  ...CALL_NAMES.map((n) => (s: string) => call(s, "setDataTransferCall", `(${S})V`, [n])),
  ...CALL_NAMES.map((n) => (s: string) => call(s, "setStateMgmtCall", `(${S})V`, [n])),
];

function session(): [string, Step] {
  const s = fresh("s");
  return [s, mk(SS, "()V", [], s)];
}

const scenarios: Scenario[] = [];

{
  const [s, st] = session();
  scenarios.push({ name: "session: a fresh session", steps: [st, ...probe(s)] });
}

{
  const steps: Step[] = [];
  for (const m of MUTATORS) {
    const [s, st] = session();
    steps.push(st, m(s), ...probe(s));
  }
  scenarios.push({ name: "session: each mutator once on a fresh session", steps });
}

{
  // The same mutator twice, and a name stored again: contains keeps one copy (nulls included).
  const steps: Step[] = [];
  const [s, st] = session();
  steps.push(st);
  for (const m of MUTATORS) steps.push(m(s), m(s));
  steps.push(...probe(s));
  for (const n of ["cmi.location", "CMI.LOCATION", "cmi.core.exit", "CMI.CORE.EXIT"]) steps.push(call(s, "setDataModel", `(${S})V`, [n]));
  for (const n of ["GetValue", "GETVALUE", null, null]) steps.push(call(s, "setDataTransferCall", `(${S})V`, [n]), call(s, "setStateMgmtCall", `(${S})V`, [n]));
  steps.push(...probe(s));
  scenarios.push({ name: "session: repeated mutators and repeated names", steps });
}

/** The call method and status method of each kind, and which support check reads it. */
const KINDS: [string, string][] = [
  ["lmsGetValueCalled", "setGetValueStatus"],
  ["lmsSetValueCalled", "setSetValueStatus"],
  ["lmsCommitCalled", "setCommitStatus"],
  ["lmsGetLastErrorCalled", "setGetLastErrorStatus"],
  ["lmsGetErrorStringCalled", "setGetErrorStringStatus"],
  ["lmsGetDiagnosticCalled", "setGetDiagnosticStatus"],
];
const SEQS: boolean[][] = [[], [true], [false], [true, false], [false, true], [true, true], [false, false], [true, false, true], [false, true, false]];

{
  const steps: Step[] = [];
  for (const [called, status] of KINDS) {
    for (const seqStatus of SEQS) {
      for (const calls of [0, 2]) {
        for (const dm of [false, true]) {
          const [s, st] = session();
          steps.push(st);
          if (dm) steps.push(call(s, "setDataModel", `(${S})V`, ["cmi.location"]));
          for (let k = 0; k < calls; k++) steps.push(call(s, called, "()V"));
          for (const b of seqStatus) steps.push(call(s, status, "(Z)V", [b]));
          steps.push(...probe(s));
        }
      }
    }
  }
  scenarios.push({ name: "session: status sequences for each call kind", steps });
}

{
  // The minimum API: all 32 combinations of the API found, Initialize called and failed, Terminate called
  // and failed. (The first plant run missed "supportsMinAPI: mLmsInitializeCalled ignored": no scenario had
  // the API found and Terminate called without Initialize.)
  const steps: Step[] = [];
  const PARTS = ["setFindAPI", "lmsInitializedCalled", "setInitializeStatus", "lmsFinishCalled", "setFinishStatus"];
  for (let bits = 0; bits < 32; bits++) {
    const [s, st] = session();
    steps.push(st);
    PARTS.forEach((m, i) => { if (bits & (1 << i)) steps.push(call(s, m, "()V")); });
    steps.push(...probe(s));
  }
  scenarios.push({ name: "session: the minimum API, every combination", steps });
}

{
  // Two kinds at once: a failure in one does not hide behind a pass in the other.
  const steps: Step[] = [];
  for (let a = 0; a < KINDS.length; a++) {
    for (let b = 0; b < KINDS.length; b++) {
      if (a === b) continue;
      for (const [sa, sb] of [[true, false], [false, true], [true, true]]) {
        const [s, st] = session();
        steps.push(st, call(s, "setDataModel", `(${S})V`, ["cmi.score.raw"]));
        steps.push(call(s, KINDS[a][0], "()V"), call(s, KINDS[a][1], "(Z)V", [sa]), call(s, KINDS[b][0], "()V"), call(s, KINDS[b][1], "(Z)V", [sb]));
        steps.push(...probe(s));
      }
    }
  }
  scenarios.push({ name: "session: two call kinds with mixed statuses", steps });
}

{
  // clearSession empties the Vectors it handed out; it does not replace them.
  const steps: Step[] = [];
  const [s, st] = session();
  steps.push(st);
  VECTOR_GETTERS.forEach((m, i) => steps.push(call(s, m, `()${VEC}`, [], `before${i}`)));
  for (const n of ["cmi.core.exit", "cmi.location"]) steps.push(call(s, "setDataModel", `(${S})V`, [n]));
  steps.push(call(s, "setDataTransferCall", `(${S})V`, ["GetValue"]), call(s, "setStateMgmtCall", `(${S})V`, ["GetLastError"]));
  for (const m of MUTATORS.slice(0, NO_ARG.length - 1)) steps.push(m(s));
  for (const m of STATUS) steps.push(call(s, m, "(Z)V", [false]));
  // The replay cannot call a JDK method on a Vector ref, so its contents are read through the getters
  // (printed by toString), and same steps show the getters still return the Vectors handed out first.
  steps.push(...probe(s));
  VECTOR_GETTERS.forEach((m, i) => steps.push(call(s, m, `()${VEC}`, [], `mid${i}`), { same: [`before${i}`, `mid${i}`] }));
  steps.push(call(s, "clearSession", "()V"));
  VECTOR_GETTERS.forEach((m, i) => steps.push(call(s, m, `()${VEC}`, [], `after${i}`), { same: [`before${i}`, `after${i}`] }));
  steps.push(...probe(s));
  steps.push(call(s, "setDataModel", `(${S})V`, ["cmi.mode"]), call(s, "getDataModelItems", `()${VEC}`, [], "late"), { same: ["before0", "late"] }, ...probe(s));
  scenarios.push({ name: "session: clearSession empties the Vectors it handed out", steps });
}

{
  // setDataModel(null): NullPointerException at the first equalsIgnoreCase, before anything is stored.
  const [s, st] = session();
  const steps: Step[] = [st, call(s, "setDataModel", `(${S})V`, [null]), ...probe(s), call(s, "setDataModel", `(${S})V`, ["cmi.location"]), call(s, "setDataModel", `(${S})V`, [null]), ...probe(s)];
  scenarios.push({ name: "session: setDataModel(null)", steps });
}

/** A deterministic generator (a 32-bit LCG), so the walks are the same on every run. */
function lcg(seed: number): () => number {
  let x = seed >>> 0;
  return () => {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
    return x / 4294967296;
  };
}

for (const seed of [1, 2, 3]) {
  const rnd = lcg(seed);
  const steps: Step[] = [];
  const [s, st] = session();
  steps.push(st);
  for (let k = 0; k < 150; k++) {
    // clearSession (the last NO_ARG mutator) is drawn about once in 40 steps, so state builds up between.
    let m = MUTATORS[Math.floor(rnd() * MUTATORS.length)];
    if (m === MUTATORS[NO_ARG.length - 1] && rnd() > 0.3) m = MUTATORS[0];
    steps.push(m(s), ...probe(s));
  }
  scenarios.push({ name: `session: random walk ${seed}`, steps });
}

// --- SCOComplianceReporter ---

/** Session set-ups reportCompliance distinguishes. */
const MIN: Mutator[] = ["setFindAPI", "lmsInitializedCalled", "lmsFinishCalled"].map((m) => (s: string) => call(s, m, "()V"));
const z = (m: string): Mutator => (s: string) => call(s, m, "()V");
const st = (m: string, b: boolean): Mutator => (s: string) => call(s, m, "(Z)V", [b]);
const dm = (n: string): Mutator => (s: string) => call(s, "setDataModel", `(${S})V`, [n]);
const dt = (n: string | null): Mutator => (s: string) => call(s, "setDataTransferCall", `(${S})V`, [n]);
const sm = (n: string | null): Mutator => (s: string) => call(s, "setStateMgmtCall", `(${S})V`, [n]);

const CONFIGS: [string, Mutator[]][] = [
  ["an empty session", []],
  ["the minimum API only", MIN],
  ["the minimum API, Initialize failed", [...MIN, z("setInitializeStatus")]],
  ["the minimum API, Terminate failed", [...MIN, z("setFinishStatus")]],
  ["the minimum API without the API found", MIN.slice(1)],
  ["data transfer passing, with names", [...MIN, z("lmsGetValueCalled"), st("setGetValueStatus", true), z("lmsCommitCalled"), st("setCommitStatus", true), dt("GetValue"), dt("Commit"), dt(null)]],
  ["data transfer and state management passing, no names", [...MIN, z("lmsSetValueCalled"), st("setSetValueStatus", true), z("lmsGetDiagnosticCalled"), st("setGetDiagnosticStatus", true)]],
  ["data transfer failing", [...MIN, z("lmsCommitCalled"), st("setCommitStatus", true), st("setCommitStatus", false), dt("Commit")]],
  ["state management failing", [...MIN, z("lmsGetLastErrorCalled"), st("setGetLastErrorStatus", false), sm("GetLastError")]],
  ["state management passing, with names", [...MIN, z("lmsGetLastErrorCalled"), z("lmsGetErrorStringCalled"), st("setGetLastErrorStatus", true), sm("GetLastError"), sm("GetErrorString"), sm(null), sm("GetDiagnostic")]],
  ["a data model used, no get or set", [...MIN, dm("cmi.location"), dm("cmi.core.exit")]],
  ["a data model used, get and set passing", [...MIN, dm("cmi.location"), dm("cmi.suspend_data"), z("lmsGetValueCalled"), st("setGetValueStatus", true), z("lmsSetValueCalled"), st("setSetValueStatus", true), dt("GetValue"), dt("SetValue")]],
  ["a data model used, get failing", [...MIN, dm("cmi.location"), z("lmsGetValueCalled"), st("setGetValueStatus", true), st("setGetValueStatus", false)]],
  ["a data model used, set failing, state management passing", [...MIN, dm("cmi.location"), z("lmsSetValueCalled"), st("setSetValueStatus", false), z("lmsGetErrorStringCalled"), st("setGetErrorStringStatus", true), sm("GetErrorString")]],
  ["a compliant data model without the minimum API", [dm("cmi.location"), z("lmsGetValueCalled"), st("setGetValueStatus", true)]],
  ["errors recorded", [...MIN, z("setError"), z("setError")]],
  // One error, and each of the two method-group flags alone (the first plant run missed isAnyErrors ">" -> "> 1"
  // and getStateManagementState reading getDataTransfer: every earlier set-up had two errors, or both flags).
  ["one error recorded", [...MIN, z("setError")]],
  ["the state management flag alone", [...MIN, z("setStateManagement")]],
  ["the data transfer flag alone", [...MIN, z("setDataTransfer")]],
  ["everything used and passing", [
    ...MIN, z("setExecutionState"), z("setDataTransfer"), z("setStateManagement"),
    ...KINDS.flatMap(([c, s]) => [z(c), st(s, true)]),
    ...RTE2.slice(0, 3).map(dm), dm("cmi.completion_status"), dm("cmi.interactions.0.id"),
    dt("GetValue"), dt("SetValue"), dt("Commit"), sm("GetLastError"), sm("GetErrorString"), sm("GetDiagnostic"),
  ]],
];

/** Every query method of the reporter (the finest ones log a record each). */
function reporterQueries(r: string): Step[] {
  return [
    call(r, "supportsMinAPI", "()Z"), call(r, "supportsAPI", "()Z"), call(r, "supportsFindAPI", "()Z"), call(r, "supportsExecutionState", "()Z"),
    call(r, "supportsStateManagement", "()Z"), call(r, "getStateManagementState", "()Z"), call(r, "isAnyErrors", "()Z"), call(r, "didAnyScoFail", "()Z"),
  ];
}

/** Reads every message of a log queue, and one more (NoSuchElementException on the empty queue). */
function drain(cls: string, max: number): Step[] {
  const q = fresh("q");
  const steps: Step[] = [{ static: cls, method: "getInstance", desc: `()${L(cls)}`, args: [], as: q }, call(q, "getSize", "()I")];
  for (let k = 0; k <= max; k++) {
    const m = fresh("lm");
    steps.push(call(q, "getMessage", `()${L("org.adl.util.LogMessage")}`, [], m), call(m, "getMessageType", "()I"), call(m, "getMessageText", `()${S}`), call(m, "getTestID", `()${S}`));
  }
  steps.push(call(q, "getSize", "()I"));
  return steps;
}

const REPORTS: [string, (r: string) => Step][] = [
  ["reportCompliance(true)", (r) => call(r, "reportCompliance", "(Z)V", [true])],
  ["reportCompliance(false)", (r) => call(r, "reportCompliance", "(Z)V", [false])],
  ["reportCompliance(url)", (r) => call(r, "reportCompliance", `(${S})V`, ["file:///C:/ADL/logs/SCO_detailed.xml"])],
  ["reportCompliance(null url)", (r) => call(r, "reportCompliance", `(${S})V`, [null])],
];

function reporterScenario(name: string, setup: Mutator[], reports: ((r: string) => Step)[], auditorOff: boolean): Scenario {
  const [s, sst] = session();
  const r = fresh("r");
  const steps: Step[] = [];
  if (!auditorOff) steps.push({ set: AUD, field: "OFF", value: false });
  steps.push(sst, ...setup.map((m) => m(s)), mk(CR, `(${L(SS)})V`, [ref(s)], r), ...reporterQueries(r));
  for (const rep of reports) steps.push(rep(r));
  steps.push(...reporterQueries(r), get(r, "mDetailedLogFileURL"));
  // At most 24 summary messages per report besides one per stored name (the most the report can write:
  // 9 headings, 2 + 2 for the two call lists, 2 for the data model, 2 for bl, 4 for the statement, 1 last).
  const names = steps.filter((x) => x.method === "setDataModel" || x.method === "setDataTransferCall" || x.method === "setStateMgmtCall").length;
  const max = reports.length * (24 + names);
  steps.push(...drain(SUM, max), ...drain(DET, max));
  return { name, steps };
}

for (const [label, setup] of CONFIGS) {
  for (const [rlabel, rep] of REPORTS) scenarios.push(reporterScenario(`reporter: ${label}, ${rlabel}`, setup, [rep], true));
}
for (const [label, setup] of [CONFIGS[1], CONFIGS[CONFIGS.length - 1], CONFIGS[0]]) {
  for (const [rlabel, rep] of REPORTS.slice(0, 3)) scenarios.push(reporterScenario(`reporter: ${label}, ${rlabel}, AuditorIndicator.OFF false`, setup, [rep], false));
}
// The URL set by reportCompliance(String) stays for a later reportCompliance(true); a second report writes
// its messages again.
scenarios.push(reporterScenario("reporter: everything used and passing, url then true then false", CONFIGS[CONFIGS.length - 1][1], [REPORTS[2][1], REPORTS[0][1], REPORTS[1][1]], true));

{
  // The session changes between two reports: the second reads the cleared session.
  const [s, sst] = session();
  const r = fresh("r");
  const steps: Step[] = [sst, ...CONFIGS[CONFIGS.length - 1][1].map((m) => m(s)), mk(CR, `(${L(SS)})V`, [ref(s)], r)];
  steps.push(call(r, "reportCompliance", "(Z)V", [true]), call(s, "clearSession", "()V"), call(r, "reportCompliance", "(Z)V", [true]), ...reporterQueries(r));
  steps.push(...drain(SUM, 60), ...drain(DET, 60));
  scenarios.push({ name: "reporter: a report, clearSession, another report", steps });
}

{
  // A null session: every query throws NullPointerException; supportsMinAPI and reportCompliance log their
  // entering records first.
  const r = fresh("r");
  const steps: Step[] = [mk(CR, `(${L(SS)})V`, [null], r), ...reporterQueries(r)];
  for (const [, rep] of REPORTS) steps.push(rep(r));
  steps.push(get(r, "mDetailedLogFileURL"), ...drain(SUM, 2), ...drain(DET, 2));
  scenarios.push({ name: "reporter: a null session", steps });
}

process.stdout.write(JSON.stringify(scenarios) + "\n");
