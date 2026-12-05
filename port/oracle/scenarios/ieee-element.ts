/**
 * Call scenarios for org.adl.datamodels.ieee.SCORM_2004_DMElement, the element of the cmi.* data model,
 * for oracle/call-oracle.js.
 *
 *   node --experimental-strip-types oracle/scenarios/ieee-element.ts > oracle/scenarios/ieee-element.json
 *   npm run oracle -- call oracle/scenarios/ieee-element.json oracle/golden/ieee-element.json
 *
 * SCORM_2004_DM (which builds these elements from the cmi.* descriptors) waits on the Joda decision, so the
 * elements here are built from descriptors made for the purpose, as oracle/scenarios/navdm.ts does for the
 * nav elements. The DataModel an element is given is only read by getDotNotation, on the "Collection SPM
 * exceeded" path; a SCORM_2004_NAV_DM stands in for it (and one records element is given null, to show
 * that path throwing).
 *
 * What the scenarios read is what an element does: return codes, the values getValue reports, the element
 * processRequest finds, the descriptors and validators a "type" change installs (their fields, type names,
 * and what they accept), and the warnings in DetailedLogMessageCollection. Vector contents are not read
 * directly (the replay calls translated classes only); the shared correct_responses Vector is shown by a
 * second interaction built from the original descriptors after the changes.
 */
import type { Scenario, Step } from "./messages.ts";

const S = "Ljava/lang/String;";
const V = "Ljava/util/Vector;";
const DR = "org.adl.datamodels.DMRequest";
const RT = "org.adl.datamodels.RequestToken";
const PI = "org.adl.datamodels.DMProcessingInfo";
const ED = "org.adl.datamodels.DMElementDescriptor";
const DD = "org.adl.datamodels.DMDelimiterDescriptor";
const NAV = "org.adl.datamodels.nav.SCORM_2004_NAV_DM";
const EL = "org.adl.datamodels.ieee.SCORM_2004_DMElement";
const URIV = "org.adl.datamodels.datatypes.URIValidator";
const SPMV = "org.adl.datamodels.datatypes.SPMRangeValidator";
const LANGV = "org.adl.datamodels.datatypes.LangStringValidator";
const LOG = "org.adl.logging.DetailedLogMessageCollection";

const L = (c: string): string => `L${c.replace(/\./g, "/")};`;
const L_RT = L(RT);
const L_PI = L(PI);
const L_ED = L(ED);
const L_DR = L(DR);
const L_TV = L("org.adl.datamodels.DMTypeValidator");
const ELC = `(${L_ED}${L("org.adl.datamodels.DMElement")}${L("org.adl.datamodels.DataModel")})V`;

const D = {
  next: `()${L_RT}`,
  elGet: `(${L_RT}ZZ${L_PI})I`,
  elSet: `(${L_RT}Z)I`,
  elEqualsZ: `(${L_RT}Z)I`,
  elValidate: `(${L_RT})I`,
  elProcess: `(${L_DR}${L_PI})I`,
  str: `()${S}`,
};

const ref = (r: string): { ref: string } => ({ ref: r });
const call = (r: string, method: string, desc: string, args: unknown[] = [], as?: string): Step =>
  as === undefined ? { call: r, method, desc, args } : { call: r, method, desc, args, as };
const get = (r: string, field: string, as?: string): Step => (as === undefined ? { get: r, field } : { get: r, field, as });
const set = (r: string, field: string, value: unknown): Step => ({ set: r, field, value });
const mk = (cls: string, desc: string, args: unknown[], as: string): Step => ({ new: cls, desc, args, as });

let seq = 0;
const fresh = (p: string): string => `${p}${seq++}`;

/** A leaf descriptor: DMElementDescriptor(binding, initial, validator). */
const leaf = (binding: string, initial: string | null, validator: string | null, as: string): Step =>
  mk(ED, `(${S}${S}${L_TV})V`, [binding, initial, validator === null ? null : ref(validator)], as);
/** An element on a descriptor, with a parent and the stand-in DataModel. */
const element = (desc: string, parent: string | null, dm: string | null, as: string): Step =>
  mk(EL, ELC, [ref(desc), parent === null ? null : ref(parent), dm === null ? null : ref(dm)], as);

/** A value token (RequestToken(s, true)): delimiters read off the front, the rest is the value. */
function token(s: string | null): [string, Step] {
  const t = fresh("t");
  return [t, mk(RT, `(${S}Z)V`, [s, true], t)];
}

/** Element methods every DMElement answers, plus this class's package-private getInternalValue. */
function reads(e: string): Step[] {
  return [
    call(e, "getDMElementBindingString", D.str),
    call(e, "isInitialized", "()Z"),
    call(e, "getInternalValue", D.str),
  ];
}

/** getValue(token, admin, defs, info) on an element, then the info's value, initialized and setBySCO. */
function elGetValue(e: string, tok: string | null, admin = false, defs = false): Step[] {
  const info = fresh("ei");
  return [
    mk(PI, "()V", [], info),
    call(e, "getValue", D.elGet, [tok === null ? null : ref(tok), admin, defs, ref(info)]),
    get(info, "mValue"),
    get(info, "mInitialized"),
    get(info, "mSetBySCO"),
  ];
}

/** processRequest with a request whose first `skip` tokens are consumed; then the element found and the records. */
function elProcess(e: string, req: Step, r: string, skip: number, found?: string): Step[] {
  const info = fresh("pi");
  const out: Step[] = [req];
  for (let i = 0; i < skip; i++) out.push(call(r, "getNextToken", D.next));
  out.push(mk(PI, "()V", [], info), call(e, "processRequest", D.elProcess, [ref(r), ref(info)]), get(info, "mElement", found));
  return out;
}
/** processRequest with a SetValue request (a value, admin or not). */
function proc(e: string, elem: string, value: string | null, admin: boolean, skip = 1, found?: string): Step[] {
  const r = fresh("pr");
  return elProcess(e, mk(DR, `(${S}${S}Z)V`, [elem, value, admin], r), r, skip, found);
}
/** processRequest with a GetValue request. */
function procGet(e: string, elem: string, skip = 1, found?: string): Step[] {
  const r = fresh("pg");
  return elProcess(e, mk(DR, `(${S})V`, [elem], r), r, skip, found);
}

/** The warning log read back: its size, then one message and its text (NoSuchElementException when empty). */
function drain(): Step[] {
  const m = fresh("lm");
  return [
    call("log", "getSize", "()I"),
    call("log", "getMessage", "()Lorg/adl/util/LogMessage;", [], m),
    call(m, "getMessageText", D.str),
    call(m, "getMessageType", "()I"),
  ];
}

const logInstance: Step = { static: LOG, method: "getInstance", desc: `()${L(LOG)}`, args: [], as: "log" };

/** validate, setValue (by the SCO, then with validation skipped), what getValue reports, and the log. */
function setAndRead(e: string, v: string | null): Step[] {
  const [t, ts] = token(v);
  return [
    ts,
    call(e, "validate", D.elValidate, [ref(t)]),
    ...drain(),
    call(e, "setValue", D.elSet, [ref(t), false]),
    ...drain(),
    call(e, "getInternalValue", D.str),
    call(e, "setValue", D.elSet, [ref(t), true]),
    call(e, "getInternalValue", D.str),
    call(e, "isInitialized", "()Z"),
    ...elGetValue(e, null, false, false),
    ...elGetValue(e, null, false, true),
  ];
}

function leaves(): Scenario {
  const steps: Step[] = [
    mk(NAV, "()V", [], "dm"),
    // The no-argument constructor: no descriptor, no value.
    mk(EL, "()V", [], "e0"),
    call("e0", "isInitialized", "()Z"),
    call("e0", "getInternalValue", D.str),
    call("e0", "getDescription", `()${L_ED}`),
    // With an initial value, with an empty one, without.
    leaf("a", "init", null, "da"),
    element("da", null, "dm", "ea"),
    ...reads("ea"),
    ...elGetValue("ea", null),
    ...elGetValue("ea", null, true, true),
    leaf("b", "", null, "db"),
    element("db", null, "dm", "eb"),
    ...reads("eb"),
    ...elGetValue("eb", null),
    leaf("c", null, null, "dc"),
    element("dc", null, "dm", "ec"),
    ...reads("ec"),
    ...elGetValue("ec", null),
    ...elGetValue("ec", null, true, true),
  ];
  // getValue with a token answers 9000 and leaves the value unread; the info still gets initialized/setBySCO.
  const [t, ts] = token("x");
  steps.push(ts, ...elGetValue("ea", t));
  // mSetBySCO is set by the data model (SCORM_2004_DM), never by this class; set directly, getValue reports it.
  steps.push(set("ea", "mSetBySCO", true), ...elGetValue("ea", null), ...elGetValue("ea", t));
  // equals on a null token, and on an element with no value (a parent: mValue is never set).
  steps.push(call("ea", "equals", D.elEqualsZ, [null, true]), call("ea", "equals", D.elEqualsZ, [null, false]));
  steps.push(leaf("k", null, null, "dk"), { vector: [ref("dk")], as: "vk" }, mk(ED, `(${S}${V})V`, ["p", ref("vk")], "dp"));
  steps.push(element("dp", null, "dm", "ep"), ...reads("ep"), ...elGetValue("ep", null), ...elGetValue("ep", null, true, true));
  const [u, us] = token("x");
  steps.push(us, call("ep", "equals", D.elEqualsZ, [ref(u), true]), call("ep", "equals", D.elEqualsZ, [ref(u), false]));
  // setValue on a parent: its mSPM is -1, so it is set like a leaf (it has no delimiters).
  steps.push(call("ep", "setValue", D.elSet, [ref(u), false]), call("ep", "getInternalValue", D.str), call("ep", "validate", D.elValidate, [ref(u)]));
  return { name: "leaf and parent elements: construction and reads", steps };
}

function settingValues(): Scenario {
  const steps: Step[] = [
    mk(NAV, "()V", [], "dm"),
    logInstance,
    mk(SPMV, "(I)V", [5], "spm5"),
    mk(URIV, "()V", [], "uv"),
    // A characterstring of SPM 5: a longer value is logged and accepted, never cut (mTruncSPM is never set).
    leaf("s", null, "spm5", "ds"),
    set("ds", "mValueSPM", 5),
    element("ds", null, "dm", "es"),
  ];
  for (const v of ["abc", "abcdefg", "", "{x=1}ab", "abcde", null]) steps.push(...setAndRead("es", v));
  // equals against a stored over-SPM value: compared whole, then truncated by the validator.
  for (const p of ["abcdefg", "abcde", "abcdef", "abc", "zzzzz"]) {
    const [t, ts] = token(p);
    steps.push(ts, call("es", "equals", D.elEqualsZ, [ref(t), true]), ...drain(), call("es", "equals", D.elEqualsZ, [ref(t), false]));
  }
  // A URI: what the validator refuses is returned and the value stays.
  steps.push(leaf("u", "urn:x", "uv", "du"), element("du", null, "dm", "eu"));
  for (const v of ["urn:y", "a b", "", "{x=1}urn:z"]) steps.push(...setAndRead("eu", v));
  // DMElement.equals(RequestToken) is equals(token, true). A vocabulary compares as plain strings, so with a
  // stored word outside it (set with validation skipped) validating says 9502 where comparing says 9501.
  steps.push(mk("org.adl.datamodels.datatypes.VocabularyValidator", "([Ljava/lang/String;)V", [["yes", "no"]], "voc"));
  steps.push(leaf("w", "yes", "voc", "dw"), element("dw", null, "dm", "ew"));
  for (const v of ["maybe", "yes", "no"]) {
    const [t, ts] = token(v);
    steps.push(ts, call("ew", "setValue", D.elSet, [ref(t), true]), call("ew", "equals", `(${L_RT})I`, [ref(t)]));
    steps.push(call("ew", "equals", D.elEqualsZ, [ref(t), true]), call("ew", "equals", D.elEqualsZ, [ref(t), false]));
  }
  // Read-only: 404 by the SCO, set when validation is skipped.
  steps.push(leaf("r", "ro", "uv", "dr"), set("dr", "mIsWriteable", false), element("dr", null, "dm", "er"));
  steps.push(...setAndRead("er", "urn:w"), ...setAndRead("er", "a b"));
  // A records element (mSPM set): 401 either way.
  steps.push(leaf("id", null, null, "did"), { vector: [ref("did")], as: "vid" }, mk(ED, `(${S}${V}I)V`, ["recs", ref("vid"), 3], "drecs"));
  steps.push(element("drecs", null, "dm", "erecs"), ...setAndRead("erecs", "x"));
  return { name: "setValue and validate on leaves", steps };
}

function delimiters(): Scenario {
  // "lang": a default and LangStringValidator; "x": neither; "y": a default and SPMRangeValidator(3).
  // The element's own validator is SPMRangeValidator(10).
  const steps: Step[] = [
    mk(NAV, "()V", [], "dm"),
    logInstance,
    mk(LANGV, "()V", [], "lv"),
    mk(SPMV, "(I)V", [3], "spm3"),
    mk(SPMV, "(I)V", [10], "spm10"),
    mk(DD, `(${S}${S}${L_TV})V`, ["lang", "en", ref("lv")], "dLang"),
    mk(DD, `(${S}${S}${L_TV})V`, ["x", null, null], "dX"),
    mk(DD, `(${S}${S}I${L_TV})V`, ["y", "d", 3, ref("spm3")], "dY"),
    { vector: [ref("dLang"), ref("dX"), ref("dY")], as: "vdel" },
    leaf("txt", "init", "spm10", "dtxt"),
    set("dtxt", "mDelimiters", ref("vdel")),
    element("dtxt", null, "dm", "etxt"),
    ...reads("etxt"),
    ...elGetValue("etxt", null, false, false),
    ...elGetValue("etxt", null, false, true),
  ];
  const sets = [
    "hello", "{lang=en}hello", "{lang=fr}hello", "{x=1}hello", "{y=d}hello", "{y=e}hello", "{lang=fr}{x=1}{y=e}hello",
    "{lang=en}{lang=fr}hi", "{zz=1}{lang=fr}hi", "{lang=fr}{zz=1}{x=2}hi", "{lang=!!}hi", "{y=abcdef}hi", "{lang=fr}abcdefghijkl",
    "{x=1}{x=2}hi",
  ];
  const probes = [
    "hello", "hi", "{lang=en}hello", "{lang=fr}hello", "{lang=FR}hello", "{x=1}hello", "{x=2}hello", "{y=d}hello", "{y=e}hello",
    "{lang=fr}{x=1}{y=e}hello", "{zz=1}{q=2}hello", "{lang=fr}{zz=1}hello", "{lang=fr}hi", "{zz=1}{lang=fr}hi", "{x=2}hi",
    "{lang=fr}{lang=fr}hi", "{lang=!!}hi", "{lang=fr}abcdefghij", "{y=abc}hi", "{y=ab}hi", "{y=abcdef}hi",
  ];
  for (const v of sets) {
    steps.push(...setAndRead("etxt", v));
    for (const p of probes) {
      const [u, us] = token(p);
      steps.push(us, call("etxt", "equals", D.elEqualsZ, [ref(u), true]), call("etxt", "equals", D.elEqualsZ, [ref(u), false]));
    }
    steps.push(...drain());
  }
  // "w": a default and no validator, on an element with no validator of its own (compared as strings).
  steps.push(mk(DD, `(${S}${S}${L_TV})V`, ["w", "q", null], "dW"), { vector: [ref("dW")], as: "vw" });
  steps.push(leaf("plain", null, null, "dplain"), set("dplain", "mDelimiters", ref("vw")), element("dplain", null, "dm", "eplain"));
  for (const v of ["hi", "{w=q}hi", "{w=r}hi", "{w=r}{w=s}hi"]) {
    steps.push(...setAndRead("eplain", v));
    for (const p of ["hi", "Hi", "{w=q}hi", "{w=r}hi", "{w=Q}hi", "{w=s}hi", "{v=1}hi"]) {
      const [u, us] = token(p);
      steps.push(us, call("eplain", "equals", D.elEqualsZ, [ref(u), true]), call("eplain", "equals", D.elEqualsZ, [ref(u), false]));
    }
  }
  return { name: "delimiters with defaults and validators", steps };
}

function trees(): Scenario {
  const steps: Step[] = [
    mk(NAV, "()V", [], "dm"),
    logInstance,
    mk(URIV, "()V", [], "uv"),
    // obj: id (a URI), score (a parent of raw), status (depends on id), other (depends on a binding with no element).
    leaf("id", null, "uv", "cid"),
    leaf("raw", null, null, "craw"),
    { vector: [ref("craw")], as: "vraw" },
    mk(ED, `(${S}${V})V`, ["score", ref("vraw")], "cscore"),
    leaf("status", "unknown", null, "cstatus"),
    { vector: ["id"], as: "vdepId" },
    set("cstatus", "mDependentOn", ref("vdepId")),
    leaf("other", null, null, "cother"),
    { vector: ["nope"], as: "vdepNope" },
    set("cother", "mDependentOn", ref("vdepNope")),
    { vector: [ref("cid"), ref("cscore"), ref("cstatus"), ref("cother")], as: "vobj" },
    mk(ED, `(${S}${V})V`, ["obj", ref("vobj")], "dobj"),
    set("dobj", "mShowChildren", true),
    element("dobj", null, "dm", "eobj"),
    ...reads("eobj"),
  ];
  steps.push(...procGet("eobj", "obj._children", 1, "objch"), call("objch", "getDMElementBindingString", D.str));
  steps.push(...procGet("eobj", "obj._count"), ...procGet("eobj", "obj._version"), ...procGet("eobj", "obj.nope"));
  steps.push(...procGet("eobj", "obj.id", 1, "fid"), ...reads("fid"));
  steps.push(...procGet("eobj", "obj.score.raw", 1, "fscore"), ...procGet("fscore", "score.raw", 1, "fraw"), ...reads("fraw"));
  steps.push(...procGet("eobj", "obj.0"));
  steps.push(...procGet("eobj", "obj", 1));
  steps.push(...proc("eobj", "obj", "v", false, 1));
  steps.push(...proc("eobj", "obj.status", "passed", false), ...proc("eobj", "obj.other", "v", false), ...proc("eobj", "obj.nope", "v", false));
  steps.push(...procGet("eobj", "obj.status", 1, "fstatus"), ...reads("fstatus"));
  // Set id, after which status is reachable for SetValue.
  const [t, ts] = token("urn:a");
  steps.push(ts, call("fid", "setValue", D.elSet, [ref(t), false]), ...proc("eobj", "obj.status", "passed", false, 1, "fstatus2"), ...reads("fstatus2"));
  // On a leaf: no children, no records, no bindings.
  steps.push(...procGet("fid", "id._children"), ...procGet("fid", "id._count"), ...procGet("fid", "id._version"), ...procGet("fid", "id.x"), ...proc("fid", "id.x", "v", false));
  // _children hidden (mShowChildren starts true in every descriptor constructor).
  steps.push(mk(ED, `(${S}${V})V`, ["hid", ref("vobj")], "dhid"), set("dhid", "mShowChildren", false), element("dhid", null, "dm", "ehid"), ...procGet("ehid", "hid._children"));

  // Records: id writable, ro read-only, dep depending on id. SPM 2, no maximum.
  steps.push(leaf("ro", null, null, "cro"), set("cro", "mIsWriteable", false), leaf("dep", null, null, "cdep"), set("cdep", "mDependentOn", ref("vdepId")));
  steps.push(leaf("rid", null, "uv", "crid"), { vector: [ref("crid"), ref("cro"), ref("cdep")], as: "vrec" }, mk(ED, `(${S}${V}I)V`, ["recs", ref("vrec"), 2], "drec"));
  steps.push(element("drec", null, "dm", "erec"), ...reads("erec"), ...elGetValue("erec", null));
  steps.push(...proc("erec", "recs.0.rid", "urn:a", false, 1, "rec0"), ...reads("rec0"), call("rec0", "getDescription", `()${L_ED}`, [], "rd0"), get("rd0", "mSPM"), get("rd0", "mOldSPM"));
  steps.push(...procGet("rec0", "r.rid", 1, "rec0rid"), ...reads("rec0rid"), call("rec0rid", "getDotNotation", `(${L("org.adl.datamodels.DataModel")})${S}`, [ref("dm")]));
  steps.push(...proc("erec", "recs.0.rid", "urn:b", false), ...proc("erec", "recs.3.rid", "urn:b", false), ...proc("erec", "recs.1.ro", "x", false));
  steps.push(...proc("erec", "recs.1.ro", "x", true), ...drain(), ...proc("erec", "recs.2.rid", "urn:c", false), ...drain());
  steps.push(...proc("erec", "recs.3.dep", "x", true), ...proc("erec", "recs.3.nope", "x", true), ...proc("erec", "recs.3", "x", true), ...proc("erec", "recs.3", "rid", true));
  steps.push(...procGet("erec", "recs.0", 1, "grec0"), ...reads("grec0"), ...procGet("erec", "recs.2"), ...procGet("erec", "recs.3"), ...procGet("erec", "recs.9"));
  steps.push(...procGet("erec", "recs._count", 1, "cnt"), ...elGetValue("cnt", null), ...procGet("erec", "recs._children"), ...procGet("erec", "recs.x"), ...procGet("erec", "recs._version"));
  steps.push(...procGet("erec", "recs.-1"), ...procGet("erec", "recs.x.rid"));
  // The index at the size and just past it; a child's binding asked of the collection itself.
  steps.push(...procGet("erec", "recs.4"), ...procGet("erec", "recs.5"), ...procGet("erec", "recs.rid"), ...proc("erec", "recs.rid", "urn:a", false));
  // A maximum of one record.
  steps.push(mk(ED, `(${S}${V}I)V`, ["recs", ref("vrec"), 1], "dmax"), set("dmax", "mMaximum", true), element("dmax", null, "dm", "emax"));
  steps.push(...proc("emax", "recs.0.rid", "urn:a", false), ...proc("emax", "recs.1.rid", "urn:a", false), ...proc("emax", "recs.5.rid", "urn:a", false), ...drain());
  // No DataModel: the warning's getDotNotation throws after the record is added.
  steps.push(mk(ED, `(${S}${V}I)V`, ["recs", ref("vrec"), 1], "dnull"), element("dnull", null, null, "enull"));
  steps.push(...proc("enull", "recs.0.rid", "urn:a", false), ...proc("enull", "recs.1.rid", "urn:a", false), ...procGet("enull", "recs._count", 1, "cnt2"), ...elGetValue("cnt2", null), ...drain());
  return { name: "processRequest on element trees and records", steps };
}

/** What a "type" value installs: descriptors set by handleCorrectResponses / handleLearnerResponse. */
const TYPES = [
  "true-false", "choice", "fill-in", "long-fill-in", "likert", "matching", "performance", "sequencing", "numeric", "other",
  "bogus", "choice", "choice", "other",
];
const LONG = "a".repeat(300);
const PATTERN_PROBES = [
  "true", "a", "1", "a[,]b", "{case_matters=true}abc", "{case_matters=false}abc", "{order_matters=false}a[,]b", "{order_matters=true}a[,]b",
  "{lang=fr}{case_matters=true}x", "{lang=en}x", "1[:]2", "a[.]b", "", LONG,
];
const RESPONSE_PROBES = ["true", "a", "1", "a[,]b", "{lang=fr}hello", "{lang=en}hello", "1[.]2", "", LONG];
/** Compared with the learner_response before it is set (its value is ""), without validation. */
const EMPTY_PROBES = ["", " ", "a[.]b", "true"];

/** validate, setValue and the stored value; for a probe with delimiters, also what getValue reports. */
function probe(e: string, p: string): Step[] {
  const [u, us] = token(p);
  const out: Step[] = [us, call(e, "validate", D.elValidate, [ref(u)]), call(e, "setValue", D.elSet, [ref(u), false]), call(e, "getInternalValue", D.str)];
  if (p.startsWith("{")) out.push(...elGetValue(e, null, false, false), ...elGetValue(e, null, false, true));
  return out;
}

function validatorReads(desc: string): Step[] {
  const v = fresh("val");
  return [
    get(desc, "mSPM"),
    get(desc, "mValueSPM"),
    get(desc, "mIsUnique"),
    get(desc, "mMaximum"),
    get(desc, "mValidator", v),
    call(v, "getTypeName", D.str),
  ];
}

function interactionTypes(): Scenario {
  const steps: Step[] = [
    mk(NAV, "()V", [], "dm"),
    logInstance,
    leaf("type", null, null, "dtype"),
    leaf("pattern", null, null, "dpat"),
    { vector: [ref("dpat")], as: "vpat" },
    mk(ED, `(${S}${V}I)V`, ["correct_responses", ref("vpat"), 10], "dcr"),
    leaf("learner_response", null, null, "dlr"),
    leaf("description", null, null, "ddesc"),
    { vector: [ref("dtype"), ref("dcr"), ref("ddesc"), ref("dlr")], as: "vint" },
    mk(ED, `(${S}${V})V`, ["int", ref("vint")], "dint"),
    element("dint", null, "dm", "eint"),
    ...procGet("eint", "int.type", 1, "et"),
    ...procGet("eint", "int.correct_responses", 1, "cr0"),
    call("cr0", "getDescription", `()${L_ED}`, [], "crd0"),
    get("crd0", "mSPM"),
    get("crd0", "mMaximum"),
  ];
  for (const ty of TYPES) {
    const [t, ts] = token(ty);
    steps.push(ts, call("et", "setValue", D.elSet, [ref(t), false]), ...reads("et"));
    // correct_responses: the element now under the interaction, its descriptor, one record and its pattern.
    const cr = fresh("cr");
    const crd = fresh("crd");
    const rec = fresh("rec");
    const pat = fresh("pat");
    const pd = fresh("pd");
    steps.push(...procGet("eint", "int.correct_responses", 1, cr), call(cr, "getDescription", `()${L_ED}`, [], crd), get(crd, "mSPM"), get(crd, "mMaximum"));
    steps.push(...proc(cr, "cr.0.pattern", "x", true, 1, rec), ...procGet(rec, "r.pattern", 1, pat), call(pat, "getDescription", `()${L_ED}`, [], pd), ...validatorReads(pd));
    steps.push(...proc(cr, "cr.1.pattern", "x", true), ...proc(cr, "cr.10.pattern", "x", true));
    for (const p of PATTERN_PROBES) steps.push(...probe(pat, p), ...drain());
    // learner_response.
    const lr = fresh("lr");
    const lrd = fresh("lrd");
    steps.push(...procGet("eint", "int.learner_response", 1, lr), ...reads(lr), call(lr, "getDescription", `()${L_ED}`, [], lrd), ...validatorReads(lrd));
    for (const p of EMPTY_PROBES) {
      const [u, us] = token(p);
      steps.push(us, call(lr, "equals", D.elEqualsZ, [ref(u), false]));
    }
    for (const p of RESPONSE_PROBES) steps.push(...probe(lr, p), ...drain());
    // description is not rebuilt.
    steps.push(...procGet("eint", "int.description", 1, fresh("desc")));
  }
  // A second interaction built from the original descriptors: correct_responses' child Vector was shared
  // with every clone, so its pattern is the last one installed above.
  steps.push(element("dint", null, "dm", "eint2"), ...procGet("eint2", "int.correct_responses", 1, "cr2"), call("cr2", "getDescription", `()${L_ED}`, [], "crd2"));
  steps.push(get("crd2", "mSPM"), get("crd2", "mMaximum"), ...proc("cr2", "cr.0.pattern", "x", true, 1, "rec2"), ...procGet("rec2", "r.pattern", 1, "pat2"));
  steps.push(call("pat2", "getDescription", `()${L_ED}`, [], "pd2"), ...validatorReads("pd2"), ...procGet("eint2", "int.learner_response", 1, "lr2"), call("lr2", "getDescription", `()${L_ED}`, [], "lrd2"), ...validatorReads("lrd2"));
  // The original pattern descriptor itself is unchanged; it is no longer in the Vector.
  steps.push(...validatorReads("dpat"));
  // A "type" element without a parent.
  const [t, ts] = token("choice");
  steps.push(element("dtype", null, "dm", "orphan"), ts, call("orphan", "setValue", D.elSet, [ref(t), false]), ...reads("orphan"), call("orphan", "setValue", D.elSet, [ref(t), false]));
  return { name: "interaction type rebuilds correct_responses and learner_response", steps };
}

export function buildScenarios(): Scenario[] {
  seq = 0;
  return [leaves(), settingValues(), delimiters(), trees(), interactionTypes()];
}

if (process.argv[1]?.replace(/\\/g, "/").endsWith("oracle/scenarios/ieee-element.ts")) {
  process.stdout.write(JSON.stringify(buildScenarios()) + "\n");
}
