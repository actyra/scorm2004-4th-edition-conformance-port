/**
 * Call scenarios for the small classes of phase1/basics: the constants classes (every constant read by
 * reflection, names taken from ledger/ledger.json, which lists the class files' fields, not from the
 * translation), AuditorIndicator, LogFlagHandler, SummaryLogMessageCollection, DataMapData and
 * ValidatorMessage. The four interfaces translated beside them have no code to run.
 *
 *   node --experimental-strip-types oracle/scenarios/basics.ts > oracle/scenarios/basics.json
 */
import { readFileSync } from "node:fs";
import type { Scenario, Step } from "./messages.ts";

const S = "Ljava/lang/String;";
const AI = "org.adl.testsuite.util.AuditorIndicator";
const LFH = "org.adl.logging.LogFlagHandler";
const SLMC = "org.adl.logging.SummaryLogMessageCollection";
const LM = "org.adl.util.LogMessage";
const DMD = "org.adl.testsuite.contentpackage.util.validator.DataMapData";
const VM = "org.adl.validator.util.ValidatorMessage";

const mk = (cls: string, desc: string, args: unknown[], as: string): Step => ({ new: cls, desc, args, as });
const call = (target: string, method: string, desc: string, args: unknown[] = [], as?: string): Step =>
  as === undefined ? { call: target, method, desc, args } : { call: target, method, desc, args, as };
const get = (holder: string, field: string): Step => ({ get: holder, field });
const set = (holder: string, field: string, value: unknown): Step => ({ set: holder, field, value });
const ref = (r: string) => ({ ref: r });

interface LedgerUnit {
  id: string;
  members: { key: string }[];
}
const ledger = JSON.parse(readFileSync(new URL("../../ledger/ledger.json", import.meta.url), "utf8")) as { units: LedgerUnit[] };

function constants(cls: string): Scenario {
  const unit = ledger.units.find((u) => u.id === `java:${cls}`);
  if (!unit) throw new Error(`not in the ledger: ${cls}`);
  const steps: Step[] = [];
  for (const m of unit.members) {
    const k = m.key.match(/^(\w+):(I|Ljava\/lang\/String;)$/);
    if (k) steps.push(get(cls, k[1]));
  }
  if (steps.length === 0) throw new Error(`no constants: ${cls}`);
  steps.push(mk(cls, "()V", [], "o"));
  return { name: `${cls}: constants`, steps };
}

function auditorIndicator(): Scenario {
  return {
    name: "AuditorIndicator: ON and OFF as initialized, and assignable",
    steps: [get(AI, "ON"), get(AI, "OFF"), mk(AI, "()V", [], "a"), set(AI, "ON", true), set(AI, "OFF", false), get(AI, "ON"), get(AI, "OFF"), mk(AI, "()V", [], "b"), get(AI, "ON"), get(AI, "OFF")],
  };
}

function logFlagHandler(): Scenario {
  const steps: Step[] = [
    get(LFH, "mSCORunning"),
    mk(LFH, "()V", [], "h1"),
    call("h1", "getSCORunning", "()Z"),
    call("h1", "setSCORunning", "(Z)V", [true]),
    call("h1", "getSCORunning", "()Z"),
    get(LFH, "mSCORunning"),
    // A second instance shares the static, and its constructor clears it.
    mk(LFH, "()V", [], "h2"),
    call("h1", "getSCORunning", "()Z"),
    call("h2", "setSCORunning", "(Z)V", [true]),
    call("h1", "getSCORunning", "()Z"),
    call("h1", "setSCORunning", "(Z)V", [false]),
    call("h2", "getSCORunning", "()Z"),
    call("h2", "setSCORunning", "(Z)V", [true]),
    call("h2", "setSCORunning", "(Z)V", [true]),
    call("h1", "getSCORunning", "()Z"),
  ];
  return { name: "LogFlagHandler: one flag shared by every instance, cleared by each constructor", steps };
}

function summaryCollection(): Scenario {
  const size = (r: string) => call(r, "getSize", "()I");
  const steps: Step[] = [
    { static: SLMC, method: "getInstance", desc: `()L${SLMC.replace(/\./g, "/")};`, args: [], as: "i1" },
    size("i1"),
    mk(LM, `(I${S})V`, [0, "first"], "m1"),
    mk(LM, `(I${S})V`, [3, "second"], "m2"),
    call("i1", "addMessage", "(Lorg/adl/util/LogMessage;)V", [ref("m1")]),
    // hasMessages() wait()s while the queue is empty (for the log writer thread to be notified), so it is
    // only asked with a message queued: on an empty queue with no other thread it never returns.
    call("i1", "hasMessages", "()Z"),
    // getInstance hands out the same object: the message added through i1 is seen through i2.
    { static: SLMC, method: "getInstance", desc: `()L${SLMC.replace(/\./g, "/")};`, args: [], as: "i2" },
    size("i2"),
    call("i2", "addMessage", "(Lorg/adl/util/LogMessage;)V", [ref("m2")]),
    size("i1"),
    call("i1", "getMessage", "()Lorg/adl/util/LogMessage;", [], "g1"),
    call("g1", "getMessageText", `()${S}`),
    size("i2"),
    // The public constructor makes a separate, empty queue; getInstance still returns the first.
    mk(SLMC, "()V", [], "other"),
    size("other"),
    call("other", "addMessage", "(Lorg/adl/util/LogMessage;)V", [ref("m1")]),
    size("other"),
    size("i1"),
    { static: SLMC, method: "getInstance", desc: `()L${SLMC.replace(/\./g, "/")};`, args: [], as: "i3" },
    size("i3"),
    call("i3", "getMessage", "()Lorg/adl/util/LogMessage;", [], "g2"),
    call("g2", "getMessageText", `()${S}`),
    size("i3"),
  ];
  return { name: "SummaryLogMessageCollection: one shared instance", steps };
}

function dataMapData(): Scenario {
  const reads = (r: string): Step[] => [
    call(r, "getTargetID", `()${S}`),
    call(r, "getWriteSharedData", `()${S}`),
    call(r, "getReadSharedData", `()${S}`),
    get(r, "mTargetID"),
    get(r, "mWriteSharedData"),
    get(r, "mReadSharedData"),
  ];
  const steps: Step[] = [mk(DMD, "()V", [], "d0"), ...reads("d0")];
  const triples: (string | null)[][] = [["obj1", "true", "false"], [null, null, null], ["", "", ""], ["urn:x", "False", " true "]];
  triples.forEach((t, i) => steps.push(mk(DMD, `(${S}${S}${S})V`, t, `d${i + 1}`), ...reads(`d${i + 1}`)));
  for (const v of ["t2", null, ""]) {
    steps.push(call("d0", "setTargetID", `(${S})V`, [v]), call("d0", "setWriteSharedData", `(${S})V`, [v === null ? "w" : v + "w"]), call("d0", "setReadSharedData", `(${S})V`, [v === null ? null : v + "r"]), ...reads("d0"));
  }
  return { name: "DataMapData: both constructors and every accessor", steps };
}

function validatorMessage(): Scenario {
  const steps: Step[] = ["INFO", "WARNING", "PASSED", "FAILED", "OTHER"].map((f) => get(VM, f));
  const kinds: [number, string | null][] = [[0, "info text"], [1, "warn"], [2, "ok"], [3, "bad"], [9, "other"], [4, "four"], [5, "five"], [-1, "neg"], [2147483647, "max"], [2, null], [3, ""]];
  kinds.forEach(([n, t], i) => {
    const r = `v${i}`;
    steps.push(mk(VM, `(I${S})V`, [n, t], r), call(r, "getMessageType", "()I"), call(r, "getMessageText", `()${S}`), call(r, "getTestID", `()${S}`), call(r, "toString", `()${S}`));
  });
  // The default locale is en_US: dotless i and sharp s upper-case to I and SS, so "ınfo" is INFO and
  // "paßed" is PASSED; dotted capital I does not lower its way back.
  const names: (string | null)[] = [
    "PASSED", "passed", "Passed", "FAILED", "failed", "WARNING", "warning", "WaRnInG", "INFO", "info", "OTHER", "other", "", " info", "info ",
    "pass", "PASSEDX", "ınfo", "paßed", "warnıng", "İnfo", "faıled", "Ｐassed", "ínfo", null,
  ];
  for (const s of names) steps.push({ static: VM, method: "findMessageType", desc: `(${S})I`, args: [s] });
  return { name: "ValidatorMessage: constructor, accessors, toString and findMessageType", steps };
}

export function buildScenarios(): Scenario[] {
  return [
    constants("org.adl.api.ecmascript.APIErrorCodes"),
    constants("org.adl.datamodels.DMErrorCodes"),
    constants("org.adl.sequencer.SeqNavRequests"),
    constants("org.adl.util.MessageType"),
    constants("org.adl.validator.util.ValidatorCheckerNames"),
    constants("org.adl.validator.util.ValidatorKeyNames"),
    auditorIndicator(),
    logFlagHandler(),
    summaryCollection(),
    dataMapData(),
    validatorMessage(),
  ];
}

if (process.argv[1]?.replace(/\\/g, "/").endsWith("oracle/scenarios/basics.ts")) {
  process.stdout.write(JSON.stringify(buildScenarios()) + "\n");
}
