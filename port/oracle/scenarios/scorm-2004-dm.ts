/**
 * Call scenarios for the cmi.* data model, org.adl.datamodels.ieee.SCORM_2004_DM, and the message
 * collection it pauses, org.adl.util.MessageCollection, for oracle/call-oracle.js.
 *
 *   node --experimental-strip-types oracle/scenarios/scorm-2004-dm.ts > oracle/scenarios/scorm-2004-dm.json
 *   npm run oracle -- call oracle/scenarios/scorm-2004-dm.json oracle/golden/scorm-2004-dm.json
 *
 * Requests are built as the run-time code builds them (as in oracle/scenarios/navdm.ts): a DMRequest on the
 * dot-notation name whose first token, the binding "cmi", is read off with getNextToken() before the
 * request reaches the data model. Read-only elements are given values with admin requests, as the LMS
 * side does before a SCO starts. terminate() is run on models in each state its branches test: exit
 * suspend, logout and the rest; progress against the completion threshold; score against the passing
 * score; and with and without a session time.
 *
 * MessageCollection.hasMessages() is called only when a message is queued: on an empty queue it waits for
 * another thread, which no scenario has (test/message-collection.test.ts covers that path on the port).
 */
import type { Scenario, Step } from "./messages.ts";

const S = "Ljava/lang/String;";
const DR = "org.adl.datamodels.DMRequest";
const RT = "org.adl.datamodels.RequestToken";
const PI = "org.adl.datamodels.DMProcessingInfo";
const DM = "org.adl.datamodels.ieee.SCORM_2004_DM";
const MC = "org.adl.util.MessageCollection";
const LM = "org.adl.util.LogMessage";

const L = (c: string): string => `L${c.replace(/\./g, "/")};`;
const L_DR = L(DR);
const L_RT = L(RT);
const L_PI = L(PI);
const L_MC = L(MC);
const L_LM = L(LM);

const D = {
  next: `()${L_RT}`,
  dmGet: `(${L_DR}${L_PI})I`,
  dmSet: `(${L_DR})I`,
  dmSetZ: `(${L_DR}Z)I`,
  dmValidate: `(${L_DR})I`,
  dmEqualsZ: `(${L_DR}Z)I`,
  dmEquals: `(${L_DR})I`,
  str: `()${S}`,
};

const ref = (r: string): { ref: string } => ({ ref: r });
const call = (r: string, method: string, desc: string, args: unknown[] = [], as?: string): Step =>
  as === undefined ? { call: r, method, desc, args } : { call: r, method, desc, args, as };
const stat = (cls: string, method: string, desc: string, args: unknown[] = [], as?: string): Step =>
  as === undefined ? { static: cls, method, desc, args } : { static: cls, method, desc, args, as };
const get = (r: string, field: string, as?: string, canon?: "commaParts"): Step => {
  const s: Step = { get: r, field };
  if (as !== undefined) s.as = as;
  if (canon !== undefined) s.canon = canon;
  return s;
};
const mk = (cls: string, desc: string, args: unknown[], as: string): Step => ({ new: cls, desc, args, as });

let seq = 0;
const fresh = (p: string): string => `${p}${seq++}`;

/** Element names whose _children value is a shuffle (Children with randomize on): compared as sorted parts. */
const shuffled = (elem: string | null): "commaParts" | undefined => (elem !== null && /._children$/.test(elem) ? "commaParts" : undefined);

/** GetValue on the data model, then its value. */
function getValue(dm: string, elem: string | null, admin = false, defs = false, consume = true): Step[] {
  const r = fresh("g");
  const info = fresh("gi");
  const out: Step[] = [mk(DR, `(${S}ZZ)V`, [elem, admin, defs], r)];
  if (consume) out.push(call(r, "getNextToken", D.next));
  out.push(mk(PI, "()V", [], info), call(dm, "getValue", D.dmGet, [ref(r), ref(info)]), get(info, "mValue", undefined, shuffled(elem)));
  return out;
}

/** A DMRequest with a value, its binding token consumed. */
function valueRequest(elem: string | null, value: string | null, admin: boolean): [string, Step[]] {
  const r = fresh("s");
  return [r, [mk(DR, `(${S}${S}Z)V`, [elem, value, admin], r), call(r, "getNextToken", D.next)]];
}

/** SetValue on the data model: setValue(DMRequest), or setValue(DMRequest, boolean) when bySCO is given. */
function setValue(dm: string, elem: string | null, value: string | null, admin = false, bySCO?: boolean): Step[] {
  const [r, steps] = valueRequest(elem, value, admin);
  steps.push(bySCO === undefined ? call(dm, "setValue", D.dmSet, [ref(r)]) : call(dm, "setValue", D.dmSetZ, [ref(r), bySCO]));
  return steps;
}

function validate(dm: string, elem: string | null, value: string | null): Step[] {
  const [r, steps] = valueRequest(elem, value, false);
  steps.push(call(dm, "validate", D.dmValidate, [ref(r)]));
  return steps;
}

function equals(dm: string, elem: string | null, value: string | null, oneArg = false, check = true): Step[] {
  const [r, steps] = valueRequest(elem, value, false);
  steps.push(oneArg ? call(dm, "equals", D.dmEquals, [ref(r)]) : call(dm, "equals", D.dmEqualsZ, [ref(r), check]));
  return steps;
}

/** The pause state SCORM_2004_DM leaves behind: add(Collection) returns false while paused and throws otherwise. */
function acceptProbe(): Step[] {
  const v = fresh("v");
  const mc = fresh("mc");
  return [stat(MC, "getInstance", `()${L_MC}`, [], mc), { vector: [], as: v }, call(mc, "add", "(Ljava/util/Collection;)Z", [ref(v)]), get(mc, "mAccept")];
}

const TOP = [
  "_version", "comments_from_learner", "comments_from_lms", "completion_status", "completion_threshold", "credit", "entry", "exit",
  "interactions", "launch_data", "learner_id", "learner_name", "learner_preference", "location", "max_time_allowed", "mode",
  "objectives", "progress_measure", "scaled_passing_score", "score", "session_time", "success_status", "suspend_data",
  "time_limit_action", "total_time",
];

const GET_ELEMS: (string | null)[] = [
  ...TOP.map((e) => `cmi.${e}`),
  ...TOP.map((e) => `cmi.${e}._children`),
  ...TOP.map((e) => `cmi.${e}._count`),
  ...TOP.map((e) => `cmi.${e}._version`),
  "cmi.comments_from_learner.0.comment", "cmi.comments_from_lms.0.comment", "cmi.interactions.0.id", "cmi.interactions.0.objectives._count",
  "cmi.interactions.0.correct_responses._count", "cmi.objectives.0.id", "cmi.objectives.0.score._children", "cmi.objectives.0.score.scaled",
  "cmi.learner_preference.audio_level", "cmi.learner_preference.language", "cmi.learner_preference.delivery_speed",
  "cmi.learner_preference.audio_captioning", "cmi.learner_preference.nope", "cmi.score.scaled", "cmi.score.raw", "cmi.score.min",
  "cmi.score.max", "cmi.score.nope", "cmi.score.scaled.x", "cmi.nope", "cmi.nope.x", "cmi.0", "cmi.0.x", "cmi", "cmi.", "", null,
  "cmi.location.x", "cmi.interactions.x.id", "cmi.objectives.-1.id", "cmi.learner_name.{lang=en}", "cmi.{lang=en}", "cmi._children",
  "cmi._count", "cmi.objectives._children.x", "cmi.location._access", "adl.nav.request", "cmi.learner_name.{lang=en}.x",
  "cmi.score.scaled.{a=b}", "cmi.score.scaled.{a=b}.x", "cmi.objectives.0.description.{lang=en}",
];

function readsOnAFreshModel(): Scenario {
  const steps: Step[] = [
    mk(DM, "()V", [], "dm"),
    call("dm", "getDMBindingString", D.str),
    call("dm", "initialize", "()I"),
    call("dm", "showAllElements", "()V"),
    get(DM, "SUSPEND_DATA_SPM"),
    get(DM, "COMMENTS_FROM_LMS_SPM"),
    get(DM, "LOCATION_SPM"),
    get(DM, "OBJECTIVES_SPM"),
  ];
  for (const e of [...TOP, "nope", "", "cmi", "score.scaled"]) steps.push(call("dm", "getDMElement", `(${S})${L("org.adl.datamodels.DMElement")}`, [e]));
  steps.push(call("dm", "getDMElement", `(${S})${L("org.adl.datamodels.DMElement")}`, [null]));
  for (const e of GET_ELEMS) steps.push(...getValue("dm", e));
  for (const e of ["cmi.exit", "cmi.session_time", "cmi.learner_name", "cmi.comments_from_learner._count", "cmi.entry"]) {
    steps.push(...getValue("dm", e, true, false), ...getValue("dm", e, false, true), ...getValue("dm", e, true, true));
  }
  // Not consumed: findElement meets the binding "cmi" itself.
  steps.push(...getValue("dm", "cmi.location", false, false, false));
  // The public methods take any DMRequest: a GetValue request handed to setValue, validate and equals, and
  // a SetValue request handed to getValue.
  // Delimiter tokens (type 4) right after the element and deeper, last or followed by more.
  for (const e of ["cmi.location", "cmi.score", "cmi.score._children", "cmi.nope", "cmi.objectives.0.id", "cmi", "cmi.learner_name.{lang=en}", "cmi.learner_name.{lang=en}.x", "cmi.score.scaled.{a=b}", "cmi.score.scaled.{a=b}.x", "cmi.learner_preference.{a=b}", "cmi.score.{a=b}.x"]) {
    for (const [method, desc, extra] of [["setValue", D.dmSet, []], ["setValue", D.dmSetZ, [true]], ["validate", D.dmValidate, []], ["equals", D.dmEqualsZ, [false]], ["equals", D.dmEquals, []]] as [string, string, unknown[]][]) {
      const r = fresh("x");
      steps.push(mk(DR, `(${S}ZZ)V`, [e, true, false], r), call(r, "getNextToken", D.next), call("dm", method, desc, [ref(r), ...extra]));
    }
    const [r, rs] = valueRequest(e, "x", true);
    const info = fresh("xi");
    steps.push(...rs, mk(PI, "()V", [], info), call("dm", "getValue", D.dmGet, [ref(r), ref(info)]), get(info, "mValue", undefined, shuffled(e)));
  }
  steps.push(...acceptProbe());
  return { name: "cmi model: reads on a fresh model", steps };
}

/** [element, values] for SetValue; each value is set, read back, validated and compared. */
const SETS: [string, (string | null)[]][] = [
  ["cmi.location", ["here", "", "x".repeat(1000), "x".repeat(1001), null]],
  ["cmi.suspend_data", ["a,b;c", "", "x".repeat(64000), "x".repeat(64001)]],
  ["cmi.completion_status", ["completed", "incomplete", "not attempted", "unknown", "passed", "Completed", ""]],
  ["cmi.success_status", ["passed", "failed", "unknown", "completed", ""]],
  ["cmi.exit", ["time-out", "suspend", "logout", "normal", "", "bogus"]],
  ["cmi.session_time", ["PT1H", "PT0S", "P1DT2H3M4.5S", "1:00:00", "", "PT"]],
  ["cmi.progress_measure", ["0", "0.5", "1", "1.0000001", "-0.1", "abc", "1e-1", ""]],
  ["cmi.score.scaled", ["0", "-1", "1", "0.75", "1.5", "-1.5", "x"]],
  ["cmi.score.raw", ["0", "100", "-5", "1e3", "x", ""]],
  ["cmi.score.min", ["0", "x"]],
  ["cmi.score.max", ["100", "x"]],
  ["cmi.learner_preference.audio_level", ["0", "1", "2.5", "-1", "x"]],
  ["cmi.learner_preference.language", ["en", "en-US", "", "1x", "i-klingon"]],
  ["cmi.learner_preference.delivery_speed", ["0.5", "-0.5", "x"]],
  ["cmi.learner_preference.audio_captioning", ["-1", "0", "1", "2"]],
  ["cmi.completion_threshold", ["0.5"]],
  ["cmi.credit", ["no-credit"]],
  ["cmi.entry", ["resume"]],
  ["cmi.launch_data", ["data"]],
  ["cmi.learner_id", ["learner-1"]],
  ["cmi.learner_name", ["Pat", "{lang=fr}Pat"]],
  ["cmi.max_time_allowed", ["PT1H"]],
  ["cmi.mode", ["review", "bogus"]],
  ["cmi.scaled_passing_score", ["0.5"]],
  ["cmi.time_limit_action", ["exit,message", "bogus"]],
  ["cmi.total_time", ["PT2H"]],
  ["cmi._version", ["2.0"]],
  ["cmi.score", ["1"]],
  ["cmi.learner_preference", ["1"]],
  ["cmi.interactions._count", ["1"]],
  ["cmi.objectives._children", ["id"]],
  ["cmi.nope", ["x"]],
  ["cmi.score.nope", ["x"]],
  ["cmi.learner_name.{lang=en}", ["x"]],
  ["cmi.score.scaled.{a=b}", ["0.5"]],
  ["cmi.interactions.0.{a=b}.id", ["x"]],
  ["cmi.learner_preference.{a=b}", ["x"]],
  ["cmi.score.{a=b}", ["0.5"]],
];

/**
 * A value past its SPM is accepted, and the element logs "<type> SPM exceeded" to the detailed log
 * (SCORM_2004_DMElement.validate): the log's size after each set, and its messages at the end.
 */
const DLOG = "org.adl.logging.DetailedLogMessageCollection";
const logSize = (): Step => call("dlog", "getSize", "()I");
function drainLog(k: number): Step[] {
  const out: Step[] = [logSize()];
  for (let i = 0; i < k; i++) {
    const m = fresh("lm");
    out.push(call("dlog", "getMessage", `()${L_LM}`, [], m), call(m, "getMessageType", "()I"), call(m, "getMessageText", D.str));
  }
  return out;
}

/**
 * A lang delimiter LangStringValidator accepts but finds past 250 characters, so it returns 9002: after a
 * language and a country it reads nothing more, so "en-US-" followed by anything passes.
 */
const LONG_LANG = "{lang=en-US-" + "a".repeat(260) + "}";

function setsAndReads(): Scenario {
  const steps: Step[] = [mk(DM, "()V", [], "dm"), stat(DLOG, "getInstance", `()${L(DLOG)}`, [], "dlog"), logSize()];
  for (const [e, values] of SETS) {
    for (const v of values) {
      steps.push(...setValue("dm", e, v), logSize(), ...getValue("dm", e), ...validate("dm", e, v), ...equals("dm", e, v), ...equals("dm", e, v, true), ...equals("dm", e, v, false, false));
    }
    // An admin request may write what the SCO may not.
    steps.push(...setValue("dm", e, values[0], true), ...getValue("dm", e), ...getValue("dm", e, true));
  }
  // setValue(request, bySCO) sets the element's mark each time a value is accepted (a location past its SPM
  // included); a refused value (completion_status "bogus") leaves the mark as it was.
  steps.push(call("dm", "getDMElement", `(${S})${L("org.adl.datamodels.DMElement")}`, ["location"], "elLoc"), get("elLoc", "mSetBySCO"));
  steps.push(...setValue("dm", "cmi.location", "bySCO", false, true), get("elLoc", "mSetBySCO"), ...setValue("dm", "cmi.location", "x".repeat(1001), false, false), get("elLoc", "mSetBySCO"));
  steps.push(...setValue("dm", "cmi.location", "byLMS", false, false), get("elLoc", "mSetBySCO"), ...setValue("dm", "cmi.location", "again", false, true), get("elLoc", "mSetBySCO"), ...setValue("dm", "cmi.location", "plain"), get("elLoc", "mSetBySCO"), ...getValue("dm", "cmi.location"));
  steps.push(call("dm", "getDMElement", `(${S})${L("org.adl.datamodels.DMElement")}`, ["completion_status"], "elCs"), ...setValue("dm", "cmi.completion_status", "completed", false, true), get("elCs", "mSetBySCO"), ...setValue("dm", "cmi.completion_status", "bogus", false, false), get("elCs", "mSetBySCO"));
  for (const [e, v] of [["cmi.comments_from_learner.0.comment", "{lang=de}Hallo"], ["cmi.comments_from_learner.0.location", "p1"], ["cmi.comments_from_learner.0.timestamp", "2005-10-08T12:34:56"], ["cmi.comments_from_learner.1.comment", "two"], ["cmi.comments_from_learner.3.comment", "gap"], ["cmi.comments_from_lms.0.comment", "lms"], ["cmi.comments_from_learner.0.timestamp", "bogus"], ["cmi.comments_from_learner.2.comment", "x".repeat(4001)], ["cmi.comments_from_learner.3.location", "x".repeat(251)], ["cmi.comments_from_learner.3.comment", "y"], ["cmi.comments_from_learner.4.comment", LONG_LANG + "long lang"], ["cmi.comments_from_learner.5.comment", LONG_LANG + "x".repeat(4001)], ["cmi.comments_from_learner.1.comment", LONG_LANG + "again"]] as [string, string][]) {
    steps.push(...setValue("dm", e, v), logSize(), ...getValue("dm", e), ...getValue("dm", "cmi.comments_from_learner._count"));
  }
  steps.push(...getValue("dm", "cmi.comments_from_learner.0.comment", false, true), ...equals("dm", "cmi.comments_from_learner.0.comment", "{lang=de}Hallo"), ...equals("dm", "cmi.comments_from_learner.0.comment", "Hallo"));
  // Default delimiters supplied on GetValue (DMRequest(String, boolean, true)) for values set without them.
  for (const e of ["cmi.comments_from_learner.3.comment", "cmi.comments_from_learner.4.comment", "cmi.learner_name", "cmi.objectives._count"]) {
    steps.push(...getValue("dm", e, false, true), ...getValue("dm", e, true, true));
  }
  steps.push(...drainLog(30));
  steps.push(...acceptProbe());
  return { name: "cmi model: sets, reads, validate and equals", steps };
}

function records(): Scenario {
  const steps: Step[] = [mk(DM, "()V", [], "dm")];
  const set = (e: string, v: string | null, admin = false): void => {
    steps.push(...setValue("dm", e, v, admin), ...getValue("dm", e), ...getValue("dm", e.replace(/\.\d+\.[a-z_]+$/, "._count")));
  };
  // A dependency before the id: the record is not kept.
  set("cmi.objectives.0.score.scaled", "0.5");
  set("cmi.objectives.0.success_status", "passed");
  set("cmi.objectives.1.id", "skip");
  // Ids: unique and write-once.
  set("cmi.objectives.0.id", "obj-a");
  set("cmi.objectives.0.id", "obj-a");
  set("cmi.objectives.0.id", "obj-other");
  set("cmi.objectives.1.id", "obj-a");
  set("cmi.objectives.1.id", "obj-b");
  set("cmi.objectives.2.id", "obj-c");
  set("cmi.objectives.3.id", "obj-b");
  set("cmi.objectives.3.id", "obj-a");
  set("cmi.objectives.3.id", "obj-d");
  set("cmi.objectives.3.id", "obj-d");
  set("cmi.objectives.3.id", "obj-e");
  set("cmi.objectives.1.id", "obj-c");
  set("cmi.objectives.2.id", "obj-c");
  set("cmi.objectives.2.id", "obj-b");
  set("cmi.objectives.4.id", "{lang=en}obj-a");
  set("cmi.objectives.4.id", "obj-x");
  set("cmi.objectives.5.id", "{lang=en}obj-y");
  set("cmi.objectives.6.id", "bad id with spaces");
  set("cmi.objectives.6.id", "");
  set("cmi.objectives.8.id", "gap");
  set("cmi.objectives.0.id", "obj-other", true);
  set("cmi.objectives.0.score.scaled", "0.5");
  set("cmi.objectives.0.score.scaled", "9");
  set("cmi.objectives.0.completion_status", "completed");
  set("cmi.objectives.0.description", "{lang=en}first");
  set("cmi.objectives.0.progress_measure", "0.25");
  for (const i of [0, 1, 2, 3, 4, 5]) steps.push(...getValue("dm", `cmi.objectives.${i}.id`), ...equals("dm", `cmi.objectives.${i}.id`, "obj-a"));
  // Interactions: their objectives' ids are unique too, not write-once.
  set("cmi.interactions.0.type", "choice");
  set("cmi.interactions.0.id", "int-1");
  set("cmi.interactions.0.type", "choice");
  set("cmi.interactions.0.objectives.0.id", "o1");
  set("cmi.interactions.0.objectives.1.id", "o2");
  set("cmi.interactions.0.objectives.2.id", "o1");
  set("cmi.interactions.0.objectives.2.id", "o3");
  set("cmi.interactions.0.objectives.1.id", "o3");
  set("cmi.interactions.0.objectives.1.id", "o2");
  set("cmi.interactions.0.objectives.1.id", "o4");
  set("cmi.interactions.0.objectives.0.id", "o1");
  set("cmi.interactions.1.id", "int-1");
  set("cmi.interactions.1.objectives.0.id", "o1");
  set("cmi.interactions.1.objectives.1.id", "o1");
  set("cmi.interactions.0.learner_response", "a");
  set("cmi.interactions.0.correct_responses.0.pattern", "a[,]b");
  set("cmi.interactions.0.result", "correct");
  set("cmi.interactions.0.result", "0.5");
  set("cmi.interactions.0.latency", "PT5S");
  set("cmi.interactions.0.weighting", "2");
  set("cmi.interactions.0.timestamp", "2005-10-08T12:34:56.1+05:30");
  set("cmi.interactions.0.description", "{lang=en}q1");
  set("cmi.interactions.0.nope", "x");
  set("cmi.interactions.0.objectives.0.nope", "x");
  for (const e of ["cmi.interactions._count", "cmi.interactions.0.objectives._count", "cmi.interactions.1.objectives._count", "cmi.interactions.0.objectives.1.id", "cmi.interactions.0.correct_responses._count", "cmi.objectives._count", "cmi.interactions.0", "cmi.interactions.0.objectives"]) {
    steps.push(...getValue("dm", e));
  }
  steps.push(...validate("dm", "cmi.objectives.0.id", "obj-z"), ...validate("dm", "cmi.objectives.9.id", "obj-z"), ...equals("dm", "cmi.interactions.0.objectives.1.id", "o4"));
  steps.push(...acceptProbe());
  return { name: "cmi model: records, unique and write-once ids", steps };
}

interface TermState {
  name: string;
  sets: [string, string, boolean][];
}

const TERM_STATES: TermState[] = [
  { name: "fresh", sets: [] },
  { name: "session time and suspend", sets: [["cmi.session_time", "PT1H2M3S", false], ["cmi.total_time", "PT2H30M", true], ["cmi.exit", "suspend", false]] },
  { name: "logout", sets: [["cmi.session_time", "PT10S", false], ["cmi.exit", "logout", false], ["cmi.location", "p3", false]] },
  { name: "normal", sets: [["cmi.session_time", "PT10S", false], ["cmi.exit", "normal", false]] },
  { name: "time-out", sets: [["cmi.exit", "time-out", false]] },
  { name: "empty exit", sets: [["cmi.exit", "", false]] },
  { name: "progress equals threshold", sets: [["cmi.completion_threshold", "0.5", true], ["cmi.progress_measure", "0.5", false], ["cmi.completion_status", "incomplete", false]] },
  { name: "progress above threshold", sets: [["cmi.completion_threshold", "0.5", true], ["cmi.progress_measure", "0.75", false]] },
  { name: "progress below threshold", sets: [["cmi.completion_threshold", "0.5", true], ["cmi.progress_measure", "0.25", false], ["cmi.completion_status", "completed", false]] },
  { name: "progress, no threshold", sets: [["cmi.progress_measure", "0.25", false], ["cmi.completion_status", "completed", false]] },
  { name: "threshold, no progress", sets: [["cmi.completion_threshold", "0.5", true]] },
  { name: "threshold as 1e-1", sets: [["cmi.completion_threshold", "1e-1", true], ["cmi.progress_measure", "0.1", false]] },
  { name: "score equals passing", sets: [["cmi.scaled_passing_score", "0.5", true], ["cmi.score.scaled", "0.5", false], ["cmi.success_status", "failed", false]] },
  { name: "score above passing", sets: [["cmi.scaled_passing_score", "-0.5", true], ["cmi.score.scaled", "0", false]] },
  { name: "score below passing", sets: [["cmi.scaled_passing_score", "0.5", true], ["cmi.score.scaled", "-1", false], ["cmi.success_status", "passed", false]] },
  { name: "passing, no score", sets: [["cmi.scaled_passing_score", "0.5", true], ["cmi.success_status", "passed", false]] },
  { name: "score, no passing", sets: [["cmi.score.scaled", "0.9", false], ["cmi.success_status", "failed", false]] },
  { name: "everything, then suspend", sets: [["cmi.completion_threshold", "0.8", true], ["cmi.progress_measure", "0.9", false], ["cmi.scaled_passing_score", "0.7", true], ["cmi.score.scaled", "0.6", false], ["cmi.session_time", "PT59M59S", false], ["cmi.total_time", "PT0.5S", true], ["cmi.exit", "suspend", false]] },
];

const AFTER_TERMINATE = [
  "cmi.entry", "cmi.exit", "cmi.total_time", "cmi.session_time", "cmi.completion_status", "cmi.success_status", "cmi.progress_measure",
  "cmi.score.scaled", "cmi.location",
];

function terminateIn(state: TermState): Scenario {
  const steps: Step[] = [mk(DM, "()V", [], "dm")];
  for (const [e, v, admin] of state.sets) steps.push(...setValue("dm", e, v, admin));
  steps.push(call("dm", "terminate", "()I"));
  for (const e of AFTER_TERMINATE) steps.push(...getValue("dm", e), ...getValue("dm", e, true));
  // A second attempt on the same model: set again, terminate again.
  steps.push(...setValue("dm", "cmi.session_time", "PT1M"), ...setValue("dm", "cmi.exit", "suspend"), call("dm", "terminate", "()I"));
  for (const e of AFTER_TERMINATE) steps.push(...getValue("dm", e, true));
  steps.push(call("dm", "terminate", "()I"), ...getValue("dm", "cmi.total_time", true), ...getValue("dm", "cmi.entry", true));
  return { name: `cmi model: terminate, ${state.name}`, steps };
}

function messageCollection(): Scenario {
  const gi = `()${L_MC}`;
  const steps: Step[] = [
    stat(MC, "getInstance", gi, [], "mc"),
    stat(MC, "getInstance", gi, [], "mc2"),
    { same: ["mc", "mc2"] },
    get("mc", "mAccept"),
    get("mc", "mDetailedLogWriterIsWaiting"),
    get("mc", "mMessageTypeProperties"),
    call("mc", "size", "()I"),
    call("mc", "isEmpty", "()Z"),
    call("mc", "get", `(I)${L_LM}`, [0]),
    call("mc", "get", `(I)${L_LM}`, [-1]),
    mk(LM, `(I${S})V`, [1, "first"], "m1"),
    mk(LM, `(I${S}${S})V`, [2, "second", "test"], "m2"),
    call("mc", "add", `(${L_LM})V`, [ref("m1")]),
    call("mc", "add", `(${L_LM})V`, [ref("m2")]),
    call("mc", "add", `(${L_LM})V`, [null]),
    call("mc", "size", "()I"),
    call("mc", "isEmpty", "()Z"),
    call("mc", "get", `(I)${L_LM}`, [0], "g0"),
    { same: ["g0", "m1"] },
    call("mc", "get", `(I)${L_LM}`, [1], "g1"),
    call("g1", "getMessageText", D.str),
    call("mc", "get", `(I)${L_LM}`, [2]),
    call("mc", "get", `(I)${L_LM}`, [3]),
    { vector: [ref("m1")], as: "v1" },
    { vector: [], as: "v0" },
    call("mc", "add", "(Ljava/util/Collection;)Z", [ref("v1")]),
    call("mc", "add", "(Ljava/util/Collection;)Z", [ref("v0")]),
    call("mc", "add", "(Ljava/util/Collection;)Z", [null]),
    call("mc", "pause", "(Z)V", [true]),
    get("mc", "mAccept"),
    call("mc", "add", "(Ljava/util/Collection;)Z", [ref("v1")]),
    call("mc", "add", "(Ljava/util/Collection;)Z", [null]),
    call("mc", "size", "()I"),
    call("mc", "clear", "()V"),
    get("mc", "mAccept"),
    call("mc", "size", "()I"),
    call("mc", "isEmpty", "()Z"),
    call("mc", "get", `(I)${L_LM}`, [0]),
    call("mc", "pause", "(Z)V", [true]),
    call("mc", "pause", "(Z)V", [false]),
    get("mc", "mAccept"),
    call("mc", "getByType", "()Ljava/util/Collection;"),
    call("mc", "setMessageTypeProperties", "(I)Z", [1]),
    call("mc", "getMessage", `()${L_LM}`),
    call("mc", "addMessage", `(${L_LM})V`, [ref("m1")]),
    call("mc", "addMessage", `(${L_LM})V`, [ref("m2")]),
    call("mc", "hasMessages", "()Z"),
    get("mc", "mDetailedLogWriterIsWaiting"),
    call("mc", "getMessage", `()${L_LM}`, [], "q1"),
    { same: ["q1", "m1"] },
    call("mc", "hasMessages", "()Z"),
    call("mc", "getMessage", `()${L_LM}`, [], "q2"),
    call("q2", "getMessageText", D.str),
    call("mc", "getMessage", `()${L_LM}`),
    call("mc", "addMessage", `(${L_LM})V`, [null]),
    call("mc", "hasMessages", "()Z"),
    call("mc", "getMessage", `()${L_LM}`),
    call("mc", "size", "()I"),
  ];
  return { name: "message collection: the singleton's public methods", steps };
}

export function buildScenarios(): Scenario[] {
  seq = 0;
  return [readsOnAFreshModel(), setsAndReads(), records(), ...TERM_STATES.map(terminateIn), messageCollection()];
}

if (process.argv[1]?.replace(/\\/g, "/").endsWith("oracle/scenarios/scorm-2004-dm.ts")) {
  process.stdout.write(JSON.stringify(buildScenarios()) + "\n");
}
