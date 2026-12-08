/**
 * Call scenarios for org.adl.testsuite.rte.lms.comm.LMSMessageObject, for oracle/call-oracle.js with the LMS
 * test applet's jars ("archive": "lms").
 *
 *   node --experimental-strip-types oracle/scenarios/lms-message-object.ts > oracle/scenarios/lms-message-object.json
 *   npm run oracle -- call oracle/scenarios/lms-message-object.json oracle/golden/lms-message-object.json
 *
 * Every constructor, with null and non-null arguments; the value each leaves (the same object for a Command
 * or a Results, "true"/"false" through Boolean.toString, "" for the String-only one); the timestamp under
 * pinned clocks at the edges of a long, read through getTimestamp and the field; serialVersionUID.
 */
import type { Scenario, Step } from "./messages.ts";

const MO = "org.adl.testsuite.rte.lms.comm.LMSMessageObject";
const CMD = "org.adl.testsuite.rte.lms.util.Command";
const RESULTS = "org.adl.testsuite.rte.lms.util.Results";
const S = "Ljava/lang/String;";
const O = "Ljava/lang/Object;";

/** The three getters and the timestamp field of the message the ref holds. */
const read = (as: string): Step[] => [
  { call: as, method: "getFunction", desc: `()${S}`, args: [] },
  { call: as, method: "getValue", desc: `()${O}`, args: [] },
  { call: as, method: "getTimestamp", desc: "()J", args: [] },
  { get: as, field: "mTimestamp" },
];

const scenarios: Scenario[] = [
  {
    name: "every constructor and what it leaves",
    archive: "lms",
    steps: [
      { clock: "1234567890123" },
      { new: MO, desc: `(${S}${O})V`, args: ["doSetValue", "cmi.location"], as: "a" },
      ...read("a"),
      { new: MO, desc: `(${S}${O})V`, args: [null, null], as: "b" },
      ...read("b"),
      { new: MO, desc: `(${S}Z)V`, args: ["commit", true], as: "c" },
      ...read("c"),
      { new: MO, desc: `(${S}Z)V`, args: [null, false], as: "d" },
      ...read("d"),
      { new: MO, desc: `(${S})V`, args: ["terminate"], as: "e" },
      ...read("e"),
      { new: MO, desc: `(${S})V`, args: [null], as: "f" },
      ...read("f"),
      { new: CMD, desc: "()V", args: [], as: "cmd" },
      { new: MO, desc: `(L${CMD.replace(/\./g, "/")};)V`, args: [{ ref: "cmd" }], as: "g" },
      ...read("g"),
      { call: "g", method: "getValue", desc: `()${O}`, args: [], as: "gv" },
      { same: ["gv", "cmd"] },
      { new: MO, desc: `(L${CMD.replace(/\./g, "/")};)V`, args: [null], as: "h" },
      ...read("h"),
      { new: RESULTS, desc: "()V", args: [], as: "res" },
      { new: MO, desc: `(L${RESULTS.replace(/\./g, "/")};)V`, args: [{ ref: "res" }], as: "i" },
      ...read("i"),
      { call: "i", method: "getValue", desc: `()${O}`, args: [], as: "iv" },
      { same: ["iv", "res"] },
      { same: ["iv", "cmd"] },
      { new: MO, desc: `(L${RESULTS.replace(/\./g, "/")};)V`, args: [null], as: "j" },
      ...read("j"),
      // A Command passed as the Object of the two-argument constructor: the function is kept.
      { new: MO, desc: `(${S}${O})V`, args: ["send", { ref: "cmd" }], as: "k" },
      ...read("k"),
      { get: MO, field: "serialVersionUID" },
    ],
  },
  {
    name: "the clock is read when the message is made",
    archive: "lms",
    steps: [
      { clock: "0" },
      { new: MO, desc: `(${S})V`, args: ["zero"], as: "a" },
      { clock: "-1" },
      { new: MO, desc: `(${S}Z)V`, args: ["minus", true], as: "b" },
      { clock: "9223372036854775807" },
      { new: MO, desc: `(${S}${O})V`, args: ["max", "v"], as: "c" },
      { clock: "-9223372036854775808" },
      { new: MO, desc: `(${S})V`, args: ["min"], as: "d" },
      // Read after the clock has moved: each keeps the time it was made with.
      { clock: "42" },
      ...read("a"),
      ...read("b"),
      ...read("c"),
      ...read("d"),
    ],
  },
];

process.stdout.write(JSON.stringify(scenarios, null, 1) + "\n");
