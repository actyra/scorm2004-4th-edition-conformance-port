/**
 * Call scenarios for the navigation data model and the data-model core it rests on (phase1/dmcore):
 * SCORM_2004_NAV_DM, SCORM_2004_NAV_DMElement, DMElement, DataModel, DMProcessingInfo, Count, Children,
 * ieee.Version, sequencer.ADLValidRequests, sequencer.ADLTOC and util.debug.DebugIndicator, for
 * oracle/call-oracle.js.
 *
 *   node --experimental-strip-types oracle/scenarios/navdm.ts > oracle/scenarios/navdm.json
 *   npm run oracle -- call oracle/scenarios/navdm.json oracle/golden/navdm.json
 *
 * Requests are built as the run-time code builds them: a DMRequest on the dot-notation name, whose first
 * token (the data model's binding, "adl") is read off with getNextToken() before the request is handed to
 * the data model (SCORM_2004_NAV_DM.terminate() does the same). One request in the first scenario skips
 * that step, so findElement meets "adl" itself.
 *
 * Elements are also built directly from descriptors made here, to reach what the adl.* descriptors never
 * set up: records under a binding other than "data", an element with a maximum, children with a
 * dependency that is not a sibling, a "choice" element with children (so its value is never set).
 *
 * ADLTOC.dumpState is driven both by setting ADLTOC._Debug and by setting DebugIndicator.ON before
 * ADLTOC's first use (the scenario "ADLTOC reads DebugIndicator.ON at first use"): ADLTOC copies ON when it
 * initializes, which Java and the port both do at first use (src/java/classes.ts). Children with randomize on (what the data models
 * use) record their value with canon "commaParts", and are given no "" child (its comma would depend on
 * the draw).
 */
import type { Scenario, Step } from "./messages.ts";

const S = "Ljava/lang/String;";
const V = "Ljava/util/Vector;";
const DR = "org.adl.datamodels.DMRequest";
const RT = "org.adl.datamodels.RequestToken";
const PI = "org.adl.datamodels.DMProcessingInfo";
const ED = "org.adl.datamodels.DMElementDescriptor";
const NAV = "org.adl.datamodels.nav.SCORM_2004_NAV_DM";
const EL = "org.adl.datamodels.nav.SCORM_2004_NAV_DMElement";
const URIV = "org.adl.datamodels.datatypes.URIValidator";
const DD = "org.adl.datamodels.DMDelimiterDescriptor";
const VR = "org.adl.sequencer.ADLValidRequests";
const TOC = "org.adl.sequencer.ADLTOC";
const DI = "org.adl.util.debug.DebugIndicator";
const CNT = "org.adl.datamodels.Count";
const CH = "org.adl.datamodels.Children";
const VER = "org.adl.datamodels.ieee.Version";

const L = (c: string): string => `L${c.replace(/\./g, "/")};`;
const L_DR = L(DR);
const L_RT = L(RT);
const L_PI = L(PI);
const L_ED = L(ED);
const L_EL = L("org.adl.datamodels.DMElement");
const L_DM = L("org.adl.datamodels.DataModel");
const L_TV = L("org.adl.datamodels.DMTypeValidator");
const L_NAV = L(NAV);

const D = {
  next: `()${L_RT}`,
  dmGet: `(${L_DR}${L_PI})I`,
  dmSet: `(${L_DR})I`,
  dmSetZ: `(${L_DR}Z)I`,
  dmValidate: `(${L_DR})I`,
  dmEqualsZ: `(${L_DR}Z)I`,
  dmEquals: `(${L_DR})I`,
  elGet: `(${L_RT}ZZ${L_PI})I`,
  elSet: `(${L_RT}Z)I`,
  elEqualsZ: `(${L_RT}Z)I`,
  elEquals: `(${L_RT})I`,
  elValidate: `(${L_RT})I`,
  elProcess: `(${L_DR}${L_PI})I`,
  str: `()${S}`,
};

const ref = (r: string): { ref: string } => ({ ref: r });
const call = (r: string, method: string, desc: string, args: unknown[] = [], as?: string): Step =>
  as === undefined ? { call: r, method, desc, args } : { call: r, method, desc, args, as };
const get = (r: string, field: string, as?: string, canon?: "commaParts"): Step => {
  const s: Step = { get: r, field };
  if (as !== undefined) s.as = as;
  if (canon !== undefined) s.canon = canon;
  return s;
};
const set = (r: string, field: string, value: unknown): Step => ({ set: r, field, value });
const mk = (cls: string, desc: string, args: unknown[], as: string): Step => ({ new: cls, desc, args, as });

let seq = 0;
const fresh = (p: string): string => `${p}${seq++}`;

/** Element names whose _children value is a shuffle (Children with randomize on). */
const shuffled = (elem: string | null): boolean => elem !== null && /\._children$/.test(elem);

/** GetValue on the data model, then its value. */
function getValue(dm: string, elem: string | null, admin = false, defs = false, consume = true): Step[] {
  const r = fresh("g");
  const info = fresh("gi");
  const out: Step[] = [mk(DR, `(${S}ZZ)V`, [elem, admin, defs], r)];
  if (consume) out.push(call(r, "getNextToken", D.next));
  out.push(mk(PI, "()V", [], info), call(dm, "getValue", D.dmGet, [ref(r), ref(info)]));
  out.push(get(info, "mValue", undefined, shuffled(elem) ? "commaParts" : undefined));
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

function equals(dm: string, elem: string | null, value: string | null, oneArg = false): Step[] {
  const [r, steps] = valueRequest(elem, value, false);
  steps.push(oneArg ? call(dm, "equals", D.dmEquals, [ref(r)]) : call(dm, "equals", D.dmEqualsZ, [ref(r), true]));
  return steps;
}

/** What the data model says about its current navigation request. */
function navReads(dm: string): Step[] {
  return [
    call(dm, "getNavRequest", D.str),
    call(dm, "getJumpLocation", D.str),
    ...getValue(dm, "adl.nav.request"),
    ...getValue(dm, "adl.nav.request", false, true),
    ...getValue(dm, "adl.nav.request", true, true),
  ];
}

/** A value token (RequestToken(s, true)): delimiters read off the front, the rest is the value. */
function token(s: string | null): [string, Step] {
  const t = fresh("t");
  return [t, mk(RT, `(${S}Z)V`, [s, true], t)];
}

/** Element methods every DMElement subclass answers the same way, on a ref. */
function elementBasics(e: string): Step[] {
  return [
    call(e, "getDMElementBindingString", D.str),
    call(e, "isInitialized", "()Z"),
    call(e, "getDescription", `()${L_ED}`),
  ];
}

/** getValue(token, admin, defs, info) on an element, then the info's value. */
function elGetValue(e: string, tok: string | null, admin = false, defs = false, canon?: "commaParts"): Step[] {
  const info = fresh("ei");
  return [
    mk(PI, "()V", [], info),
    call(e, "getValue", D.elGet, [tok === null ? null : ref(tok), admin, defs, ref(info)]),
    get(info, "mValue", undefined, canon),
  ];
}

/** processRequest on an element with a request whose first `skip` tokens are consumed; then the element found. */
function elProcess(e: string, req: Step, r: string, skip: number, found?: string): Step[] {
  const info = fresh("pi");
  const out: Step[] = [req];
  for (let i = 0; i < skip; i++) out.push(call(r, "getNextToken", D.next));
  out.push(mk(PI, "()V", [], info), call(e, "processRequest", D.elProcess, [ref(r), ref(info)]), get(info, "mElement", found), get(info, "mValue"));
  return out;
}

const GET_ELEMS: (string | null)[] = [
  "adl.nav.request", "adl.nav.request_valid.continue", "adl.nav.request_valid.previous", "adl.nav.request_valid.choice",
  "adl.nav.request_valid.jump", "adl.nav.request_valid", "adl.nav", "adl.data", "adl.nav._children",
  "adl.nav.request_valid._children", "adl.data._children", "adl.data._count", "adl.nav._count", "adl.nav._version",
  "adl.nav.request._children", "adl.nav.request._count", "adl.nav.request._version", "adl.nav.request_valid.choice._children",
  "adl.nav.nope", "adl.nope", "adl.data.0.id", "adl.data.0", "adl.data.0.store", "adl.data.-1.id", "adl.data.x.id",
  "adl.nav.0", "adl.nav.request.0", "adl.nav.request_valid.choice.{target=intro}", "adl.nav.request_valid.jump.{target=intro}",
  "adl.nav.request_valid.choice.{target=}", "adl.nav.request_valid.choice.{target= }", "adl.nav.request_valid.choice.{target=a b}",
  "adl.nav.request_valid.choice.{target=%zz}", "adl.nav.request_valid.choice.{nottarget=intro}",
  "adl.nav.request_valid.choice.{target=a}{target=b}", "adl.nav.request_valid.continue.{target=intro}",
  "adl.nav.request_valid.previous.{target=intro}", "adl.nav.request.{target=intro}", "adl.nav.request_valid.choice.{target=intro}.x",
  "adl.nav.request_valid.{target=intro}", "adl.nav.request_valid.choice.{target=urn:x:y}", "adl.nav.{target=x}", "adl.data.{a=b}", "adl", "adl.", "", null, "nav.request",
  "adl.data._count.x", "adl.nav._children.x", "adl.nav._access", "adl.nav.request._access", "adl.data._version",
];

/** Values for adl.nav.request: the vocabulary, with and without a target, and what the vocabulary and URIs refuse. */
const SET_VALUES: (string | null)[] = [
  "continue", "previous", "exit", "exitAll", "abandon", "abandonAll", "suspendAll", "_none_", "jump", "{target=intro}jump",
  "choice", "{target=intro}choice", "{target=sco-2}choice", "{target=}choice", "{target=a b}choice", "{nottarget=x}choice",
  "{target=a}{target=b}choice", "{target=intro}{x=y}choice", "{target=intro}continue", "bogus", "Continue", "", " continue",
  "{target=intro}", "{target=intro}bogus", null,
];

function readsOnAFreshModel(): Scenario {
  const steps: Step[] = [
    mk(NAV, "()V", [], "dm"),
    call("dm", "getDMBindingString", D.str),
    call("dm", "initialize", "()I"),
    call("dm", "showAllElements", "()V"),
    call("dm", "getNavRequest", D.str),
    call("dm", "getJumpLocation", D.str),
    call("dm", "getDMElement", `(${S})${L_EL}`, ["nav"], "navEl"),
    call("dm", "getDMElement", `(${S})${L_EL}`, ["data"], "dataEl"),
    call("dm", "getDMElement", `(${S})${L_EL}`, ["adl"]),
    call("dm", "getDMElement", `(${S})${L_EL}`, [""]),
    call("dm", "getDMElement", `(${S})${L_EL}`, [null]),
    ...elementBasics("navEl"),
    ...elementBasics("dataEl"),
    call("navEl", "getDotNotation", `(${L_DM})${S}`, [ref("dm")]),
    call("navEl", "getDotNotation", `(${L_DM})${S}`, [null]),
  ];
  for (const e of GET_ELEMS) steps.push(...getValue("dm", e));
  for (const e of ["adl.nav.request", "adl.nav.request_valid.choice.{target=intro}", "adl.nav.request_valid.continue", "adl.data._count"]) {
    steps.push(...getValue("dm", e, true, false), ...getValue("dm", e, false, true), ...getValue("dm", e, true, true));
  }
  // Not consumed: findElement meets the binding "adl" itself.
  steps.push(...getValue("dm", "adl.nav.request", false, false, false));
  for (const e of ["adl.nav.request", "adl.nav.request_valid.choice", "adl.data", "adl.nav", "adl.nav._children", "adl.nav.{target=x}", "adl.data.{a=b}"]) {
    steps.push(...validate("dm", e, "continue"), ...equals("dm", e, "_none_"), ...equals("dm", e, "_none_", true));
  }
  // The public methods take any DMRequest: a GetValue request (no value token) handed to setValue, validate
  // and equals, and a SetValue request handed to getValue.
  for (const e of ["adl.nav.request", "adl.nav.request_valid.choice.{target=intro}", "adl.nav.request_valid.choice.{target=intro}.x", "adl.nav.request_valid", "adl.nope", "adl.nav.{target=x}"]) {
    for (const [method, desc, extra] of [["setValue", D.dmSet, []], ["setValue", D.dmSetZ, [true]], ["validate", D.dmValidate, []], ["equals", D.dmEqualsZ, [false]], ["equals", D.dmEquals, []]] as [string, string, unknown[]][]) {
      const r = fresh("x");
      steps.push(mk(DR, `(${S}ZZ)V`, [e, true, false], r), call(r, "getNextToken", D.next), call("dm", method, desc, [ref(r), ...extra]));
    }
    const [r, rs] = valueRequest(e, "continue", true);
    const info = fresh("xi");
    steps.push(...rs, mk(PI, "()V", [], info), call("dm", "getValue", D.dmGet, [ref(r), ref(info)]), get(info, "mValue"));
  }
  return { name: "nav model: reads on a fresh model", steps };
}

function navRequests(): Scenario {
  const steps: Step[] = [mk(NAV, "()V", [], "dm")];
  for (const v of SET_VALUES) {
    steps.push(...setValue("dm", "adl.nav.request", v), ...navReads("dm"));
    steps.push(...validate("dm", "adl.nav.request", v), ...equals("dm", "adl.nav.request", v), ...equals("dm", "adl.nav.request", v, true));
  }
  // Comparisons against a stored target.
  steps.push(...setValue("dm", "adl.nav.request", "{target=intro}choice"));
  for (const v of ["{target=intro}choice", "{target=other}choice", "choice", "{target=intro}jump", "{nottarget=intro}choice", "{target=intro}{target=intro}choice", "{target=a b}choice", "{target=intro}{x=y}choice", null]) {
    steps.push(...equals("dm", "adl.nav.request", v), ...validate("dm", "adl.nav.request", v));
  }
  // By the SCO and by the LMS; admin requests skip the checks.
  steps.push(...setValue("dm", "adl.nav.request", "exit", false, true), ...navReads("dm"));
  steps.push(...setValue("dm", "adl.nav.request", "bogus", true, false), ...navReads("dm"));
  steps.push(...setValue("dm", "adl.nav.request", "{target=a b}choice", true), ...navReads("dm"));
  // Who set it: the stored element's mSetBySCO after setValue(DMRequest, boolean) with each flag, with
  // setValue(DMRequest) (false), and after a refused set (left as it was). The element is reached through
  // the "nav" group's processRequest.
  steps.push(call("dm", "getDMElement", `(${S})${L_EL}`, ["nav"], "navG"));
  const bySCO = (): Step[] => {
    const r = fresh("bs");
    const found = fresh("reqEl");
    return [...elProcess("navG", mk(DR, `(${S})V`, ["nav.request"], r), r, 1, found), get(found, "mSetBySCO")];
  };
  for (const [v, admin, flag] of [["continue", false, true], ["previous", false, false], ["exit", true, true], ["bogus", false, false], ["exitAll", false, undefined]] as [string, boolean, boolean | undefined][]) {
    steps.push(...setValue("dm", "adl.nav.request", v, admin, flag), ...bySCO());
  }
  // The request_valid elements are read-only to a SCO, writable by the LMS.
  for (const [e, v] of [["continue", "true"], ["previous", "false"], ["choice", "false"], ["jump", "true"], ["choice", "bogus"]]) {
    const elem = `adl.nav.request_valid.${e}`;
    steps.push(...setValue("dm", elem, v), ...setValue("dm", elem, v, true), ...getValue("dm", elem), ...getValue("dm", `${elem}.{target=intro}`));
    steps.push(...equals("dm", elem, v), ...validate("dm", elem, v));
  }
  // Requests that do not name one element.
  for (const e of ["adl.nav.request_valid", "adl.nav", "adl.nav._children", "adl.data._count", "adl.nav._version", "adl.nav.request.{target=x}", "adl.nav.nope", "adl.data", "adl", "nav.request", "adl.nav.{target=x}", "adl.data.{a=b}"]) {
    steps.push(...setValue("dm", e, "x"), ...setValue("dm", e, "x", true));
  }
  steps.push(call("dm", "terminate", "()I"), ...navReads("dm"));
  return { name: "nav model: adl.nav.request set, read, validated and compared", steps };
}

function access(): Scenario {
  const steps: Step[] = [mk(NAV, "()V", [], "dm"), ...setValue("dm", "adl.nav.request", "{target=intro}choice", true)];
  const after = (): Step[] => [
    ...getValue("dm", "adl.nav.request"),
    ...getValue("dm", "adl.nav.request", true, true),
    ...setValue("dm", "adl.nav.request", "continue"),
    ...getValue("dm", "adl.nav.request", true, false),
    ...setValue("dm", "adl.nav.request", "{target=x}choice", true),
    ...getValue("dm", "adl.nav.request", true, true),
    ...validate("dm", "adl.nav.request", "{target=a b}choice"),
    ...equals("dm", "adl.nav.request", "{target=x}choice"),
    call("dm", "getNavRequest", D.str),
  ];
  for (const v of ["true<>false", "false<>false", "false<>true", "true<>true", "<>true", "TRUE<>yes", "true", "a<>b<>c", "<>", "true<>", null]) {
    steps.push(...setValue("dm", "adl.nav.request._access", v), ...setValue("dm", "adl.nav.request._access", v, true), ...after());
  }
  steps.push(...setValue("dm", "adl.nav.request_valid.choice._access", "false<>true", true), ...setValue("dm", "adl.nav.request_valid.choice", "true"));
  steps.push(...getValue("dm", "adl.nav.request_valid.choice"), ...getValue("dm", "adl.nav.request_valid.choice", true));
  steps.push(...setValue("dm", "adl.data._access", "true<>true", true), ...setValue("dm", "adl.nav._access", "true<>true", true));
  return { name: "nav model: _access changes what a SCO may read and write", steps };
}

function validRequests(): Scenario {
  const steps: Step[] = [
    mk(NAV, "()V", [], "dm"),
    mk(VR, "()V", [], "vr"),
    ...["mStart", "mResume", "mContinue", "mContinueExit", "mPrevious", "mSuspend", "mChoice", "mJump", "mTOC"].map((f) => get("vr", f)),
    mk(TOC, "()V", [], "toc1"),
    mk(TOC, "()V", [], "toc2"),
    { hashtable: [["intro", ref("toc1")], ["sco-2", ref("toc2")], ["", ref("toc1")]], as: "choices" },
    { hashtable: [["intro", "x"], ["urn:x:y", "y"]], as: "jumps" },
    set("vr", "mChoice", ref("choices")),
    set("vr", "mJump", ref("jumps")),
    set("vr", "mContinue", true),
    set("vr", "mPrevious", true),
    call("dm", "setValidRequests", `(${L("org.adl.sequencer.ADLValidRequests")})V`, [ref("vr")]),
  ];
  const reads = (): Step[] => {
    const out: Step[] = [];
    for (const t of ["intro", "sco-2", "nope", "urn:x:y", "INTRO", "a b", ""]) {
      out.push(...getValue("dm", `adl.nav.request_valid.choice.{target=${t}}`), ...getValue("dm", `adl.nav.request_valid.jump.{target=${t}}`));
    }
    out.push(...getValue("dm", "adl.nav.request_valid.continue"), ...getValue("dm", "adl.nav.request_valid.previous"));
    out.push(...getValue("dm", "adl.nav.request_valid.choice"), ...getValue("dm", "adl.nav.request_valid.jump"));
    out.push(...getValue("dm", "adl.nav.request_valid.choice.{target=intro}", true, true));
    return out;
  };
  steps.push(...reads());
  // The LMS's own value for the element does not change what a target lookup answers.
  steps.push(...setValue("dm", "adl.nav.request_valid.choice", "false", true), ...reads());
  steps.push(mk(VR, "()V", [], "vr2"), call("dm", "setValidRequests", `(${L("org.adl.sequencer.ADLValidRequests")})V`, [ref("vr2")]), ...reads());
  steps.push(call("dm", "setValidRequests", `(${L("org.adl.sequencer.ADLValidRequests")})V`, [null]), ...reads());
  steps.push(call("dm", "setValidRequests", `(${L("org.adl.sequencer.ADLValidRequests")})V`, [ref("vr")]), call("dm", "terminate", "()I"), ...reads());
  return { name: "nav model: request_valid answered from the sequencer's ADLValidRequests", steps };
}

function dataRecords(): Scenario {
  const steps: Step[] = [mk(NAV, "()V", [], "dm")];
  const reads = (i: number): Step[] => [
    ...getValue("dm", "adl.data._count"),
    ...getValue("dm", `adl.data.${i}.id`),
    ...getValue("dm", `adl.data.${i}.store`),
    ...getValue("dm", `adl.data.${i}._children`),
    ...getValue("dm", `adl.data.${i}._count`),
    ...getValue("dm", `adl.data.${i}`),
  ];
  steps.push(...setValue("dm", "adl.data.0.id", "obj1"), ...reads(0));
  steps.push(...setValue("dm", "adl.data.0.id", "obj1", true), ...reads(0));
  steps.push(...setValue("dm", "adl.data.0.store", "x"), ...reads(0));
  steps.push(...setValue("dm", "adl.data.0.store", "x", false, true), ...reads(0));
  steps.push(...setValue("dm", "adl.data.0.store", ""), ...reads(0));
  steps.push(...setValue("dm", "adl.data.0.id", "obj2"), ...setValue("dm", "adl.data.0.id", "obj2", true), ...reads(0));
  steps.push(...setValue("dm", "adl.data.1.store", "x", true), ...setValue("dm", "adl.data.1.nope", "x", true), ...setValue("dm", "adl.data.5.id", "x", true));
  steps.push(...setValue("dm", "adl.data.1", "id", true), ...setValue("dm", "adl.data.1", "store", true), ...setValue("dm", "adl.data.1", "nope", true), ...reads(1));
  steps.push(...setValue("dm", "adl.data.1.id", "obj-b", true), ...setValue("dm", "adl.data.1.store", "y"), ...reads(1));
  steps.push(...setValue("dm", "adl.data.0.store", "s".repeat(64000)), ...getValue("dm", "adl.data.0.store"));
  steps.push(...setValue("dm", "adl.data.0.store", "t".repeat(64001)), ...validate("dm", "adl.data.0.store", "u".repeat(64001)));
  steps.push(...validate("dm", "adl.data.0.id", "v".repeat(4001)), ...validate("dm", "adl.data.0.id", "a b"), ...validate("dm", "adl.data.0.id", "obj"));
  for (const v of ["obj1", "obj2", "obj-b", "", null]) steps.push(...equals("dm", "adl.data.0.id", v), ...equals("dm", "adl.data.1.id", v, true));
  // Records up to the SPM (250) and one past it.
  for (let i = 2; i <= 251; i++) steps.push(...setValue("dm", `adl.data.${i}.id`, `o${i}`, true));
  steps.push(...reads(250), ...reads(251), ...setValue("dm", "adl.data.253.id", "x", true), ...setValue("dm", "adl.data.252.id", "x", true), ...reads(252));
  steps.push(call("dm", "terminate", "()I"), ...reads(0));
  return { name: "nav model: adl.data records", steps };
}

/**
 * When ADLTOC copies DebugIndicator.ON: at its first use, whichever use that is (new, or reading its
 * static field), and only then. ON is set back to false at the end of each part, which does not change a
 * copy already made.
 */
function tocFirstUse(): Scenario {
  const steps: Step[] = [
    set(DI, "ON", true),
    mk(TOC, "()V", [], "t1"),
    get(TOC, "_Debug"),
    call("t1", "dumpState", "()V"),
    set(DI, "ON", false),
    mk(TOC, "()V", [], "t2"),
    get(TOC, "_Debug"),
    call("t2", "dumpState", "()V"),
  ];
  return { name: "ADLTOC reads DebugIndicator.ON at first use", steps };
}

function tocFirstUseByField(): Scenario {
  const steps: Step[] = [set(DI, "ON", true), get(TOC, "_Debug"), set(DI, "ON", false), mk(TOC, "()V", [], "t"), call("t", "dumpState", "()V"), get(DI, "ON")];
  return { name: "ADLTOC first used by reading its field", steps };
}

function tocSetAfterFirstUse(): Scenario {
  const steps: Step[] = [mk(TOC, "()V", [], "t"), set(DI, "ON", true), get(TOC, "_Debug"), call("t", "dumpState", "()V"), mk(TOC, "()V", [], "u"), call("u", "dumpState", "()V")];
  return { name: "DebugIndicator.ON set after ADLTOC's first use", steps };
}

function tocAndDebug(): Scenario {
  const fields = ["mTitle", "mDepth", "mCount", "mLeaf", "mParent", "mInChoice", "mIsEnabled", "mIsVisible", "mIsCurrent", "mIsSelectable", "mID"];
  const steps: Step[] = [
    get(DI, "ON"),
    mk(DI, "()V", [], "di"),
    mk(TOC, "()V", [], "toc"),
    get(TOC, "_Debug"),
    ...fields.map((f) => get("toc", f)),
    call("toc", "dumpState", "()V"),
    set(TOC, "_Debug", true),
    call("toc", "dumpState", "()V"),
    set("toc", "mTitle", null),
    set("toc", "mDepth", 3),
    set("toc", "mCount", 2147483647),
    set("toc", "mLeaf", true),
    set("toc", "mParent", 0),
    set("toc", "mInChoice", true),
    set("toc", "mIsEnabled", false),
    set("toc", "mIsVisible", false),
    set("toc", "mIsCurrent", true),
    set("toc", "mIsSelectable", false),
    set("toc", "mID", "sco-1"),
    ...fields.map((f) => get("toc", f)),
    call("toc", "dumpState", "()V"),
    set("toc", "mTitle", "Ünïcödé \u0000 title"),
    call("toc", "dumpState", "()V"),
    set(TOC, "_Debug", false),
    call("toc", "dumpState", "()V"),
    get(TOC, "_Debug"),
    mk(PI, "()V", [], "pi"),
    ...["mValue", "mElement", "mRecords", "mInitialized", "mSetBySCO"].map((f) => get("pi", f)),
  ];
  return { name: "ADLTOC, its debug dump, DebugIndicator and DMProcessingInfo", steps };
}

function countElement(): Scenario {
  const steps: Step[] = [];
  for (const n of [0, 3, -1, 2147483647]) {
    const c = fresh("cnt");
    steps.push(mk(CNT, "(I)V", [n], c), ...elementBasics(c), ...elGetValue(c, null));
    steps.push(call(c, "setValue", D.elSet, [null, false]), call(c, "validate", D.elValidate, [null]));
    steps.push(call(c, "equals", D.elEqualsZ, [null, true]), call(c, "equals", D.elEquals, [null]));
    for (const v of ["3", "+3", "03", "٣", "３", "-1", "0", "-0", "2147483647", "2147483648", "x", "", " 3", null, "{a=b}3", "{a=b}"]) {
      const [t, tstep] = token(v);
      steps.push(tstep, call(c, "equals", D.elEqualsZ, [ref(t), false]), call(c, "equals", D.elEquals, [ref(t)]));
    }
    const r1 = fresh("cr");
    steps.push(...elProcess(c, mk(DR, `(${S})V`, ["a.b"], r1), r1, 1));
    const r2 = fresh("cr");
    steps.push(...elProcess(c, mk(DR, `(${S})V`, ["a.b"], r2), r2, 2));
    steps.push(call(c, "processRequest", D.elProcess, [null, null]));
    steps.push(mk(ED, `(${S}${S}${L_TV})V`, ["_count", null, null], `${c}d`), call(c, "setDescription", `(${L_ED})V`, [ref(`${c}d`)]), ...elementBasics(c));
    steps.push(call(c, "getDotNotation", `(${L_DM})${S}`, [null]));
  }
  return { name: "Count", steps };
}

function versionElement(): Scenario {
  const steps: Step[] = [];
  for (const v of ["1.0", null, ""]) {
    const e = fresh("ver");
    steps.push(mk(VER, `(${S})V`, [v], e), ...elementBasics(e), ...elGetValue(e, null));
    steps.push(call(e, "setValue", D.elSet, [null, true]), call(e, "validate", D.elValidate, [null]), call(e, "equals", D.elEqualsZ, [null, true]));
    for (const t0 of ["1.0", "1.00", "", " 1.0", null, "{a=b}1.0"]) {
      const [t, tstep] = token(t0);
      steps.push(tstep, call(e, "equals", D.elEqualsZ, [ref(t), true]), call(e, "equals", D.elEquals, [ref(t)]));
    }
    const r1 = fresh("vr");
    steps.push(...elProcess(e, mk(DR, `(${S})V`, ["a.b"], r1), r1, 1));
    const r2 = fresh("vr");
    steps.push(...elProcess(e, mk(DR, `(${S})V`, ["a"], r2), r2, 1));
  }
  return { name: "ieee.Version", steps };
}

function childrenElement(): Scenario {
  const steps: Step[] = [];
  const equalsInputs = ["a,b,c", "c,b,a", "a,a", "a,b,a", " a , b ,c", "a,b", "a,b,c,d", "a,a,b", "a,b,b", "a,,b,c", ",a,b,c,", "", "A,B,C", "{x=y}a,b,c", null];
  const lists: [string, (string | null)[], boolean | undefined][] = [
    ["abc", ["a", "b", "c"], false],
    ["abc", ["a", "b", "c"], true],
    ["abc", ["a", "b", "c"], undefined],
    ["empty-first", ["", "b"], false],
    ["empty-last", ["a", ""], false],
    ["one", ["only"], false],
    ["one", ["only"], true],
    ["two", ["x", "y"], true],
    ["four", ["w", "x", "y", "z"], undefined],
    ["ten", ["c0", "c1", "c2", "c3", "c4", "c5", "c6", "c7", "c8", "c9"], true],
    ["with-null", ["a", null], false],
    ["dup", ["a", "a"], false],
    ["empty", [], false],
    ["empty", [], undefined],
  ];
  for (const [label, items, randomize] of lists) {
    const v = fresh(`v_${label}_`);
    const e = fresh("ch");
    steps.push({ vector: items, as: v });
    steps.push(randomize === undefined ? mk(CH, `(${V})V`, [ref(v)], e) : mk(CH, `(${V}Z)V`, [ref(v), randomize], e));
    steps.push(...elementBasics(e));
    const canon = randomize === false ? undefined : "commaParts";
    for (let k = 0; k < 3; k++) steps.push(...elGetValue(e, null, false, false, canon));
    steps.push(call(e, "setValue", D.elSet, [null, false]), call(e, "validate", D.elValidate, [null]), call(e, "equals", D.elEqualsZ, [null, true]));
    for (const s of equalsInputs) {
      const [t, tstep] = token(s);
      steps.push(tstep, call(e, "equals", D.elEqualsZ, [ref(t), true]), call(e, "equals", D.elEquals, [ref(t)]));
    }
    const r1 = fresh("chr");
    steps.push(...elProcess(e, mk(DR, `(${S})V`, ["a.b"], r1), r1, 1));
    const r2 = fresh("chr");
    steps.push(...elProcess(e, mk(DR, `(${S})V`, ["a"], r2), r2, 1));
  }
  steps.push(mk(CH, `(${V})V`, [null], "chNull"), mk(CH, `(${V}Z)V`, [null, false], "chNull2"));
  return { name: "Children", steps };
}

function elementsBuiltDirectly(): Scenario {
  const steps: Step[] = [
    mk(NAV, "()V", [], "dm"),
    call("dm", "getDMElement", `(${S})${L_EL}`, ["nav"], "navEl"),
    mk(URIV, "()V", [], "uv"),
    // Records under "recs" (not "data"): a read-only child, SPM 2, no maximum.
    mk(ED, `(${S}${S}${L_TV})V`, ["id", null, ref("uv")], "cid"),
    set("cid", "mIsWriteable", false),
    { vector: [ref("cid")], as: "vcid" },
    mk(ED, `(${S}${V}I)V`, ["recs", ref("vcid"), 2], "drec"),
    mk(EL, `(${L_ED}${L_EL}${L_NAV})V`, [ref("drec"), null, ref("dm")], "erec"),
    ...elementBasics("erec"),
    // A records element has an SPM (mSPM 2): doGeneralGet answers 401 before anything else.
    ...elGetValue("erec", null),
    ...elGetValue("erec", null, true, true),
  ];
  const proc = (e: string, elem: string, value: string | null, admin: boolean, skip = 1, found?: string): Step[] => {
    const r = fresh("pr");
    return elProcess(e, mk(DR, `(${S}${S}Z)V`, [elem, value, admin], r), r, skip, found);
  };
  const procGet = (e: string, elem: string, skip = 1, found?: string): Step[] => {
    const r = fresh("pg");
    return elProcess(e, mk(DR, `(${S})V`, [elem], r), r, skip, found);
  };
  steps.push(...proc("erec", "recs.0.id", "v", false));
  steps.push(...proc("erec", "recs.0.id", "v", true, 1, "rec0"));
  steps.push(...elementBasics("rec0"), call("rec0", "getDotNotation", `(${L_DM})${S}`, [ref("dm")]));
  steps.push(call("rec0", "getDescription", `()${L_ED}`, [], "rd0"), set("rd0", "mOldSPM", 2), call("rec0", "getDotNotation", `(${L_DM})${S}`, [ref("dm")]));
  steps.push(...procGet("rec0", "rec0.id", 1, "rec0id"), call("rec0id", "getDotNotation", `(${L_DM})${S}`, [ref("dm")]));
  steps.push(...proc("erec", "recs.1.id", "v", true), ...proc("erec", "recs.2.id", "v", true), ...proc("erec", "recs.9.id", "v", true));
  steps.push(...proc("erec", "recs.0.nope", "v", true), ...proc("erec", "recs.3.nope", "v", true), ...proc("erec", "recs.3", null, true));
  steps.push(...proc("erec", "recs.3", "id", true), ...proc("erec", "recs", "v", false), ...proc("erec", "recs", "v", false, 2));
  steps.push(...procGet("erec", "recs.0"), ...procGet("erec", "recs.2"), ...procGet("erec", "recs.4"), ...procGet("erec", "recs._count"));
  steps.push(...procGet("erec", "recs._children"), ...procGet("erec", "recs.x"), ...procGet("erec", "recs._version"));
  // A maximum of one record.
  steps.push(mk(ED, `(${S}${V}I)V`, ["recs", ref("vcid"), 1], "dmax"), set("dmax", "mMaximum", true));
  steps.push(mk(EL, `(${L_ED}${L_EL}${L_NAV})V`, [ref("dmax"), null, ref("dm")], "emax"));
  steps.push(...proc("emax", "recs.0.id", "v", true), ...proc("emax", "recs.1.id", "v", true), ...proc("emax", "recs.5.id", "v", true));
  // Records under "data": only the LMS creates them.
  steps.push(mk(ED, `(${S}${V}I)V`, ["data", ref("vcid"), 3], "ddat"), mk(EL, `(${L_ED}${L_EL}${L_NAV})V`, [ref("ddat"), null, ref("dm")], "edat"));
  steps.push(...proc("edat", "data.0.id", "v", false), ...proc("edat", "data.1.id", "v", false), ...proc("edat", "data.0.id", "v", true));
  // A group: _children hidden, dependencies on a sibling and on a binding that is not one.
  steps.push(
    mk(ED, `(${S}${S}${L_TV})V`, ["a", null, ref("uv")], "ca"),
    mk(ED, `(${S}${S}${L_TV})V`, ["b", null, ref("uv")], "cb"),
    mk(ED, `(${S}${S}${L_TV})V`, ["c", "init", ref("uv")], "cc"),
    { vector: ["a"], as: "depA" },
    { vector: ["zz"], as: "depZ" },
    set("cb", "mDependentOn", ref("depA")),
    set("cc", "mDependentOn", ref("depZ")),
    { vector: [ref("ca"), ref("cb"), ref("cc")], as: "vgrp" },
    mk(ED, `(${S}${V})V`, ["grp", ref("vgrp")], "dgrp"),
    mk(EL, `(${L_ED}${L_EL}${L_NAV})V`, [ref("dgrp"), ref("navEl"), ref("dm")], "egrp"),
    call("egrp", "getDotNotation", `(${L_DM})${S}`, [ref("dm")]),
  );
  steps.push(...procGet("egrp", "grp._children"), ...procGet("egrp", "grp._count"), ...procGet("egrp", "grp._version"), ...procGet("egrp", "grp.0"));
  steps.push(...proc("egrp", "grp.b", "x", false), ...proc("egrp", "grp.c", "x", false), ...proc("egrp", "grp.a", "x", false, 1, "ea"));
  steps.push(...procGet("egrp", "grp.b", 1, "eb"), call("eb", "getDotNotation", `(${L_DM})${S}`, [ref("dm")]));
  const [tx, txs] = token("urn:x");
  steps.push(txs, call("ea", "setValue", D.elSet, [ref(tx), false]), ...elementBasics("ea"), ...proc("egrp", "grp.b", "x", false));
  steps.push(...procGet("egrp", "grp.nope"), ...proc("egrp", "grp.nope", "x", false), ...proc("egrp", "grp", "x", false));
  steps.push(set("dgrp", "mShowChildren", false), ...procGet("egrp", "grp._children"));
  steps.push(...elGetValue("egrp", null), ...elGetValue("egrp", null, true));
  // A "choice" element with children: its value is never set.
  steps.push(mk(ED, `(${S}${V})V`, ["choice", ref("vgrp")], "dch"), mk(EL, `(${L_ED}${L_EL}${L_NAV})V`, [ref("dch"), null, ref("dm")], "ech"));
  for (const t0 of ["{target=intro}x", "{target=a b}x", "{x=intro}x", "{target=a}{target=b}x", "x"]) {
    const [t, ts] = token(t0);
    steps.push(ts, ...elGetValue("ech", t));
  }
  steps.push(...elGetValue("ech", null), call("ech", "equals", D.elEqualsZ, [null, true]));
  // A leaf: its value, validation and comparison.
  steps.push(mk(ED, `(${S}${S}${L_TV})V`, ["leaf", "init", ref("uv")], "dleaf"), mk(EL, `(${L_ED}${L_EL}${L_NAV})V`, [ref("dleaf"), ref("navEl"), ref("dm")], "eleaf"));
  steps.push(...elementBasics("eleaf"), ...elGetValue("eleaf", null), call("eleaf", "getDotNotation", `(${L_DM})${S}`, [ref("dm")]));
  steps.push(...procGet("eleaf", "leaf._children"), ...procGet("eleaf", "leaf._count"), ...procGet("eleaf", "leaf._version"), ...procGet("eleaf", "leaf.x"));
  for (const t0 of ["init", "INIT", " ", "", "a b", "{target=x}init", null]) {
    const [t, ts] = token(t0);
    steps.push(ts, call("eleaf", "equals", D.elEqualsZ, [ref(t), true]), call("eleaf", "validate", D.elValidate, [ref(t)]), ...elGetValue("eleaf", t));
  }
  steps.push(call("eleaf", "equals", D.elEqualsZ, [null, true]));
  const info = fresh("dg");
  steps.push(mk(PI, "()V", [], info));
  for (const [admin, defs] of [[false, false], [true, false], [false, true]]) {
    steps.push(call("eleaf", "doGeneralGet", `(ZZ${L_PI})I`, [admin, defs, ref(info)]), get(info, "mValue"));
  }
  steps.push(set("dleaf", "mIsReadable", false), call("eleaf", "doGeneralGet", `(ZZ${L_PI})I`, [false, false, ref(info)]), call("eleaf", "doGeneralGet", `(ZZ${L_PI})I`, [true, false, ref(info)]), get(info, "mValue"));
  steps.push(call("eleaf", "doGeneralGet", `(ZZ${L_PI})I`, [false, false, null]), call("eleaf", "doGeneralGet", `(ZZ${L_PI})I`, [true, false, null]));
  steps.push(mk(ED, `(${S}${S}I${L_TV})V`, ["store", null, 10, null], "dspm"), mk(EL, `(${L_ED}${L_EL}${L_NAV})V`, [ref("dspm"), null, ref("dm")], "espm"));
  steps.push(call("espm", "doGeneralGet", `(ZZ${L_PI})I`, [true, false, ref(info)]), ...elGetValue("espm", null));
  steps.push(mk(ED, `(${S}${S}${L_TV})V`, ["nov", null, null], "dnov"), mk(EL, `(${L_ED}${L_EL}${L_NAV})V`, [ref("dnov"), null, ref("dm")], "enov"));
  steps.push(call("enov", "doGeneralGet", `(ZZ${L_PI})I`, [false, false, ref(info)]), ...elGetValue("enov", null));
  // An element with no mDM: what reaches the data model fails there.
  steps.push(mk(EL, `(${L_ED}${L_EL}${L_NAV})V`, [ref("dch"), null, null], "enodm"));
  const [ti, tis] = token("{target=intro}x");
  steps.push(tis, ...elGetValue("enodm", ti));
  // new SCORM_2004_NAV_DMElement(): no descriptor.
  steps.push(mk(EL, "()V", [], "e0"), call("e0", "isInitialized", "()Z"), call("e0", "getDescription", `()${L_ED}`), call("e0", "getDMElementBindingString", D.str));
  steps.push(...elGetValue("e0", null), call("e0", "equals", D.elEqualsZ, [null, true]), call("e0", "validate", D.elValidate, [null]));
  steps.push(call("e0", "getDotNotation", `(${L_DM})${S}`, [ref("dm")]), call("e0", "getDotNotation", `(${L_DM})${S}`, [null]));
  steps.push(set("e0", "mParent", ref("navEl")), call("e0", "getDotNotation", `(${L_DM})${S}`, [ref("dm")]));
  steps.push(mk(ED, `(${S}${S}${L_TV})V`, [null, null, null], "dnull"), call("e0", "setDescription", `(${L_ED})V`, [ref("dnull")]), call("e0", "getDotNotation", `(${L_DM})${S}`, [ref("dm")]));
  steps.push(mk(EL, "()V", [], "e1"), set("e1", "mParent", ref("e0")), mk(ED, `(${S}${S}${L_TV})V`, ["kid", null, null], "dkid"), call("e1", "setDescription", `(${L_ED})V`, [ref("dkid")]), call("e1", "getDotNotation", `(${L_DM})${S}`, [ref("dm")]));
  steps.push(call("e0", "setDescription", `(${L_ED})V`, [ref("dkid")]), call("e0", "getDMElementBindingString", D.str), call("e0", "setBySCO", "(Z)V", [true]), get("e0", "mSetBySCO"));
  // putChild makes the table on first use. Its effect is read back through a lookup, not the table itself
  // (Hashtable.toString prints the elements' identity hashes): the group's "a" becomes e1 ("kid").
  steps.push(call("e0", "putChild", `(${S}${L_EL})V`, ["k", ref("e1")]), call("e0", "putChild", `(${S}${L_EL})V`, ["k2", ref("e1")]));
  steps.push(call("e0", "putChild", `(${S}${L_EL})V`, [null, ref("e1")]), call("e0", "putChild", `(${S}${L_EL})V`, ["k3", null]));
  steps.push(...procGet("egrp", "grp.a", 1, "gaBefore"), call("gaBefore", "getDMElementBindingString", D.str));
  steps.push(call("egrp", "putChild", `(${S}${L_EL})V`, ["a", ref("e1")]), ...procGet("egrp", "grp.a", 1, "gaAfter"), call("gaAfter", "getDMElementBindingString", D.str));
  steps.push(call("egrp", "putChild", `(${S}${L_EL})V`, ["zz", ref("e1")]), ...procGet("egrp", "grp.zz"), ...proc("egrp", "grp.c", "x", false));
  return { name: "nav elements built from descriptors made here", steps };
}

function navElementDirect(): Scenario {
  // The adl.nav.request element itself, reached through processRequest on adl.nav.
  const steps: Step[] = [
    mk(NAV, "()V", [], "dm"),
    call("dm", "getDMElement", `(${S})${L_EL}`, ["nav"], "navEl"),
    mk(DR, `(${S})V`, ["nav.request"], "rq"),
    call("rq", "getNextToken", D.next),
    mk(PI, "()V", [], "rqi"),
    call("navEl", "processRequest", D.elProcess, [ref("rq"), ref("rqi")]),
    get("rqi", "mElement", "req"),
    ...elementBasics("req"),
    call("req", "getDotNotation", `(${L_DM})${S}`, [ref("dm")]),
  ];
  for (const t0 of ["{target=a}{target=b}choice", "{target=a}{nope=b}choice", "{nope=b}{target=a}choice", "{target=a}{target=b}{target=c}jump", "{target=a b}choice", "{target=x}continue", "continue", "{target=}choice", ""]) {
    const [t, ts] = token(t0);
    steps.push(ts, call("req", "validate", D.elValidate, [ref(t)]), call("req", "setValue", D.elSet, [ref(t), false]), call("req", "setValue", D.elSet, [ref(t), true]));
    steps.push(...elGetValue("req", null, false, true), ...elGetValue("req", null, false, false), call("dm", "getNavRequest", D.str), call("dm", "getJumpLocation", D.str));
    for (const u0 of ["{target=a}choice", "{target=b}choice", "{target=c}jump", "choice", "{target=a}{target=b}choice"]) {
      const [u, us] = token(u0);
      steps.push(us, call("req", "equals", D.elEqualsZ, [ref(u), true]));
    }
  }
  steps.push(call("req", "setValue", D.elSet, [null, false]), call("req", "validate", D.elValidate, [null]), ...elGetValue("req", null), call("req", "setBySCO", "(Z)V", [true]), get("req", "mSetBySCO"));
  return { name: "nav element adl.nav.request called directly", steps };
}

function delimitersWithDefaults(): Scenario {
  // A leaf with three delimiters the adl.* descriptors never combine: a default and no validator ("lang"),
  // neither ("x"), a default and a URIValidator ("y"); the element itself has no validator.
  const steps: Step[] = [
    mk(NAV, "()V", [], "dm"),
    mk(URIV, "()V", [], "uv"),
    mk(DD, `(${S}${S}${L_TV})V`, ["lang", "en", null], "dLang"),
    mk(DD, `(${S}${S}${L_TV})V`, ["x", null, null], "dX"),
    mk(DD, `(${S}${S}${L_TV})V`, ["y", "d", ref("uv")], "dY"),
    { vector: [ref("dLang"), ref("dX"), ref("dY")], as: "vdel" },
    mk(ED, `(${S}${S}${L_TV})V`, ["txt", "init", null], "dtxt"),
    set("dtxt", "mDelimiters", ref("vdel")),
    mk(EL, `(${L_ED}${L_EL}${L_NAV})V`, [ref("dtxt"), null, ref("dm")], "etxt"),
    ...elementBasics("etxt"),
    ...elGetValue("etxt", null, false, false),
    ...elGetValue("etxt", null, false, true),
  ];
  const sets = ["hello", "{lang=en}hello", "{lang=fr}hello", "{x=1}hello", "{y=d}hello", "{y=e}hello", "{lang=fr}{x=1}{y=e}hello", "{lang=en}{lang=fr}hi", "{zz=1}{lang=fr}hi", "{lang=fr}{zz=1}{x=2}hi", "{y=a b}hello"];
  const probes = ["hello", "hi", "{lang=en}hello", "{lang=fr}hello", "{x=1}hello", "{x=2}hello", "{y=d}hello", "{y=e}hello", "{lang=fr}{x=1}{y=e}hello", "{zz=1}{q=2}hello", "{lang=fr}{zz=1}hello", "{lang=fr}hi", "{zz=1}{lang=fr}hi", "{x=2}hi"];
  for (const v of sets) {
    const [t, ts] = token(v);
    steps.push(ts, call("etxt", "validate", D.elValidate, [ref(t)]), call("etxt", "setValue", D.elSet, [ref(t), false]), call("etxt", "setValue", D.elSet, [ref(t), true]));
    steps.push(...elGetValue("etxt", null, false, false), ...elGetValue("etxt", null, false, true));
    for (const p of probes) {
      const [u, us] = token(p);
      steps.push(us, call("etxt", "equals", D.elEqualsZ, [ref(u), true]));
    }
  }
  return { name: "nav element with delimiter defaults, with and without a validator", steps };
}

export function buildScenarios(): Scenario[] {
  seq = 0;
  return [
    readsOnAFreshModel(),
    navRequests(),
    access(),
    validRequests(),
    dataRecords(),
    tocAndDebug(),
    tocFirstUse(),
    tocFirstUseByField(),
    tocSetAfterFirstUse(),
    countElement(),
    versionElement(),
    childrenElement(),
    elementsBuiltDirectly(),
    navElementDirect(),
    delimitersWithDefaults(),
  ];
}

if (process.argv[1]?.replace(/\\/g, "/").endsWith("oracle/scenarios/navdm.ts")) {
  process.stdout.write(JSON.stringify(buildScenarios()) + "\n");
}
