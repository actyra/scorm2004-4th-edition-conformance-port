/**
 * Call scenarios for TestSubjectData, VersionHandler, UIMessageProcessor and ValidatorWriter, for
 * oracle/call-oracle.js.
 *
 *   node --experimental-strip-types oracle/scenarios/subject.ts > oracle/scenarios/subject.json
 *   npm run oracle -- call oracle/scenarios/subject.json oracle/golden/subject.json
 *
 * What these classes do is put LogMessages on the detailed and summary queues (or, for
 * getPreliminaryInfo, into an array), so after each call the queues are drained message by message: their
 * size, then every message's type, text and test ID. getMessage() on an empty queue throws
 * NoSuchElementException, which is recorded; hasMessages() is never called (on an empty queue it wait()s,
 * see src/java/monitor.ts). The array getPreliminaryInfo returns is read element by element (element steps).
 *
 * VersionHandler reads AuditorIndicator.ON when it initializes, at its first use in Java and in the port
 * (src/java/classes.ts). The first scenario leaves ON alone (false, as everywhere in the suite); the
 * "auditor" scenarios set it before the first use, made by a static method, by new and by reading a field,
 * then set it back, which does not change the copy already made.
 */
import type { Scenario, Step } from "./messages.ts";

const S = "Ljava/lang/String;";
const TSD = "org.adl.testsuite.util.TestSubjectData";
const VH = "org.adl.testsuite.util.VersionHandler";
const UIP = "org.adl.logging.UIMessageProcessor";
const VW = "org.adl.testsuite.contentpackage.util.logging.ValidatorWriter";
const DLOG = "org.adl.logging.DetailedLogMessageCollection";
const SLOG = "org.adl.logging.SummaryLogMessageCollection";
const LM = "org.adl.util.LogMessage";
const L = (c: string): string => `L${c.replace(/\./g, "/")};`;

const ref = (r: string): { ref: string } => ({ ref: r });
const call = (r: string, method: string, desc: string, args: unknown[] = [], as?: string): Step =>
  as === undefined ? { call: r, method, desc, args } : { call: r, method, desc, args, as };
const stat = (cls: string, method: string, desc: string, args: unknown[] = [], as?: string): Step =>
  as === undefined ? { static: cls, method, desc, args } : { static: cls, method, desc, args, as };
const mk = (cls: string, desc: string, args: unknown[], as: string): Step => ({ new: cls, desc, args, as });

let seq = 0;
const fresh = (p: string): string => `${p}${seq++}`;

const logs: Step[] = [stat(DLOG, "getInstance", `()${L(DLOG)}`, [], "dlog"), stat(SLOG, "getInstance", `()${L(SLOG)}`, [], "slog")];

/** A LogMessage's three parts. */
function readMessage(m: string): Step[] {
  return [call(m, "getMessageType", "()I"), call(m, "getMessageText", `()${S}`), call(m, "getTestID", `()${S}`)];
}

/** A queue's size, then `n` messages taken off it (and one more, which throws when it is empty). */
function drain(log: string, n: number): Step[] {
  const out: Step[] = [call(log, "getSize", "()I")];
  for (let i = 0; i <= n; i++) {
    const m = fresh("m");
    out.push(call(log, "getMessage", `()${L(LM)}`, [], m), ...readMessage(m));
  }
  return out;
}

const STRING_FIELDS = ["CurrentBrowser", "CurrentJRE", "CurrentOS", "Date", "Product", "TestSubject", "Vendor", "Version"];
const INT_FIELDS = ["OSMsgType", "JREMsgType", "BrowMsgType"];

function readAll(t: string): Step[] {
  return [...STRING_FIELDS.map((f) => call(t, `get${f}`, `()${S}`)), ...INT_FIELDS.map((f) => call(t, `get${f}`, "()I"))];
}

/** The three outputs for one product kind: both logs drained, then the array read element by element. */
function outputs(t: string, kind: string | null): Step[] {
  const arr = fresh("arr");
  const steps: Step[] = [
    call(t, "sendToDetailedLog", `(${S})V`, [kind]),
    ...drain("dlog", 11),
    call(t, "sendToSummaryLog", `(${S})V`, [kind]),
    ...drain("slog", 12),
    call(t, "getPreliminaryInfo", `(${S})[${L(LM)}`, [kind], arr),
  ];
  for (let i = 0; i < 12; i++) {
    const e = fresh("e");
    steps.push({ element: arr, index: i, as: e }, ...readMessage(e));
  }
  return steps;
}

function versionHandler(): Scenario {
  const steps: Step[] = [];
  for (const m of ["getSCORMVersion", "getTestsuiteVersion", "getTestsuiteDirectory", "getJarVersion", "getCertStmt", "getCertStmtUtil"]) {
    steps.push(stat(VH, m, `()${S}`));
  }
  steps.push(mk(VH, "()V", [], "vh"), { get: "org.adl.testsuite.util.AuditorIndicator", field: "ON" });
  return { name: "VersionHandler", steps };
}

const AI = "org.adl.testsuite.util.AuditorIndicator";
const getters = (): Step[] =>
  ["getSCORMVersion", "getTestsuiteVersion", "getTestsuiteDirectory", "getJarVersion", "getCertStmt", "getCertStmtUtil"].map((m) => stat(VH, m, `()${S}`));

function versionHandlerAuditor(): Scenario[] {
  const on: Step = { set: AI, field: "ON", value: true };
  const off: Step = { set: AI, field: "ON", value: false };
  const jar = (): Step => stat(VH, "getJarVersion", `()${S}`);
  // Each static method as the first use (a getter without its initClass would read the null default).
  const byMethod: Scenario[] = getters().map((g, k) => ({
    name: `VersionHandler, auditor: first use by ${g.method}`,
    steps: [on, ...getters().slice(k), ...getters().slice(0, k), off, jar()],
  }));
  return [
    ...byMethod,
    { name: "VersionHandler, auditor: first use by new", steps: [on, mk(VH, "()V", [], "vh"), off, ...getters()] },
    { name: "VersionHandler, auditor: first use by a field read", steps: [on, { get: VH, field: "VERSION_TYPE" }, off, jar()] },
    { name: "VersionHandler, auditor: set after first use", steps: [jar(), on, ...getters(), { get: AI, field: "ON" }] },
  ];
}

function subjectData(): Scenario {
  const steps: Step[] = [...logs, stat(TSD, "getInstance", `()${L(TSD)}`, [], "t"), ...readAll("t"), ...outputs("t", "LMS")];
  // Every field set, then read back through a second getInstance (the same instance).
  const values: Record<string, string> = {
    CurrentBrowser: "Browser: Firefox 3.0", CurrentJRE: "JRE: 1.6.0_13", CurrentOS: "OS: Windows XP", Date: "04/07/2009",
    Product: "Example LMS", TestSubject: "LMS", Vendor: "Example Vendor's Co.", Version: "2.1 {0}",
  };
  for (const f of STRING_FIELDS) steps.push(call("t", `set${f}`, `(${S})V`, [values[f]]));
  INT_FIELDS.forEach((f, k) => steps.push(call("t", `set${f}`, "(I)V", [[3, 2, 1][k]])));
  steps.push(stat(TSD, "getInstance", `()${L(TSD)}`, [], "t2"), ...readAll("t2"), ...outputs("t2", "LMS"), ...outputs("t2", "Content Package"));
  // A product kind that is null or empty, and fields set to null.
  steps.push(...outputs("t", null), ...outputs("t", ""));
  for (const f of STRING_FIELDS) steps.push(call("t", `set${f}`, `(${S})V`, [null]));
  INT_FIELDS.forEach((f) => steps.push(call("t", `set${f}`, "(I)V", [-7])));
  steps.push(...readAll("t"), ...outputs("t", "SCO"));
  // The public constructor: a separate instance with the defaults; the shared one keeps its values.
  steps.push(mk(TSD, "()V", [], "own"), ...readAll("own"), call("own", "setProduct", `(${S})V`, ["mine"]), call("own", "getProduct", `()${S}`));
  steps.push(stat(TSD, "getInstance", `()${L(TSD)}`, [], "t3"), call("t3", "getProduct", `()${S}`), call("t3", "getOSMsgType", "()I"), ...outputs("own", "SCO"));
  return { name: "TestSubjectData", steps };
}

function uiMessages(): Scenario {
  const steps: Step[] = [...logs, mk(UIP, "()V", [], "ui")];
  for (const f of ["BOTH", "DLOG", "SLOG"]) steps.push({ get: UIP, field: f });
  const cases: [number, number, string | null][] = [
    [0, 10, "to both"], [1, 3, "detailed only"], [2, 13, "summary only"], [0, 0, null], [1, 99, ""], [3, 1, "nowhere"], [-1, 2, null], [7, -4, "x\ty"],
  ];
  for (const [n, type, text] of cases) {
    steps.push(call("ui", "writeLogEntry", `(II${S})V`, [n, type, text]), ...drain("dlog", 1), ...drain("slog", 1));
  }
  return { name: "UIMessageProcessor", steps };
}

function validatorWriter(): Scenario {
  const steps: Step[] = [...logs, mk(VW, "()V", [], "vw")];
  steps.push(mk(LM, `(I${S})V`, [2, "passed"], "lm1"), mk(LM, `(I${S}${S})V`, [3, "failed", "CP-1"], "lm2"));
  steps.push(call("vw", "addSummaryLogMessage", `(${L(LM)})V`, [ref("lm1")]), call("vw", "addSummaryLogMessage", `(${L(LM)})V`, [ref("lm2")]));
  steps.push(call("vw", "addSummaryLogMessage", `(${L(LM)})V`, [null]), ...drain("slog", 3));
  steps.push(call("vw", "addDetailedLogMessage", `(${L(LM)})V`, [ref("lm2")]), call("vw", "addDetailedLogMessage", `(${L(LM)})V`, [null]), ...drain("dlog", 2));
  const texts: (string | null)[] = ["one part", "message~TEST-7", "a~b~c", "~", "~~", "a~", "~b", "", "a~~", "~b~", " ~ ", null];
  for (const text of texts) {
    steps.push(call("vw", "addSummaryLogMessage", `(I${S})V`, [1, text]), ...drain("slog", 1));
  }
  return { name: "ValidatorWriter", steps };
}

/**
 * The element step itself, on an array field that can be null: VocabularyValidator keeps the String[] it
 * was built from (mVocabList), so a validator built from null holds a null array. getPreliminaryInfo
 * above never returns null, so without this no scenario would read an element of a null array.
 */
function arraySteps(): Scenario {
  const VV = "org.adl.datamodels.datatypes.VocabularyValidator";
  const steps: Step[] = [
    mk(VV, "([Ljava/lang/String;)V", [["yes", "no", null]], "vv"),
    { get: "vv", field: "mVocabList", as: "words" },
    { element: "words", index: 0 }, { element: "words", index: 1 }, { element: "words", index: 2 },
    mk(VV, "([Ljava/lang/String;)V", [[]], "ve"),
    { get: "ve", field: "mVocabList", as: "none" },
    mk(VV, "([Ljava/lang/String;)V", [null], "vn"),
    { get: "vn", field: "mVocabList", as: "nul" },
    { element: "nul", index: 0 },
  ];
  return { name: "element steps", steps };
}

export function buildScenarios(): Scenario[] {
  seq = 0;
  return [versionHandler(), ...versionHandlerAuditor(), subjectData(), uiMessages(), validatorWriter(), arraySteps()];
}

if (process.argv[1]?.replace(/\\/g, "/").endsWith("oracle/scenarios/subject.ts")) {
  process.stdout.write(JSON.stringify(buildScenarios()) + "\n");
}
