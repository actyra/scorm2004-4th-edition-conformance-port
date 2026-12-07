/**
 * Call scenarios for org.adl.testsuite.contentpackage.util.validator.LaunchInfo and its LaunchItem, for
 * oracle/call-oracle.js.
 *
 *   node --experimental-strip-types oracle/scenarios/launch-info.ts > oracle/scenarios/launch-info.json
 *   npm run oracle -- call oracle/scenarios/launch-info.json oracle/golden/launch-info.json
 *
 * The list is recorded by its toString (each LaunchItem is Object.toString, the identity hash pinned to 1
 * by the oracle), so the items themselves are read through getLaunchLine and getResourceID.
 * - The shared instance: getInstance twice, clearCollection, a fresh instance, the old one keeping its list.
 * - addSCO: the location cut at the first "." ("", ".htm", "a.b.htm", "..." and null), a null id.
 * - getLaunchLine: found, missing, the first of two equal ids, null against a null id.
 * - getResourceID: the location decoded first (escapes, "+" kept), the first of two, a location whose "%"
 *   throws, null.
 */
import type { Scenario, Step } from "./messages.ts";

const LI = "org.adl.testsuite.contentpackage.util.validator.LaunchInfo";
const S = "Ljava/lang/String;";
const DESC_LI = "()Lorg/adl/testsuite/contentpackage/util/validator/LaunchInfo;";

const instance = (as: string): Step => ({ static: LI, method: "getInstance", desc: DESC_LI, args: [], as });
const list = (ref: string): Step => ({ call: ref, method: "getSCOList", desc: "()Ljava/util/List;", args: [] });
const add = (ref: string, id: string | null, loc: string | null): Step[] => [{ call: ref, method: "addSCO", desc: `(${S}${S})Z`, args: [id, loc] }, list(ref)];
const line = (ref: string, id: string | null): Step => ({ call: ref, method: "getLaunchLine", desc: `(${S})${S}`, args: [id] });
const rid = (ref: string, loc: string | null): Step => ({ call: ref, method: "getResourceID", desc: `(${S})${S}`, args: [loc] });
const inst: Step = { get: LI, field: "instance" };

const scenarios: Scenario[] = [];

scenarios.push({
  name: "the shared instance",
  steps: [
    inst, instance("a"), inst, instance("b"), { same: ["a", "b"] }, list("a"), ...add("a", "R1", "sco1.htm"), list("b"),
    { call: "a", method: "clearCollection", desc: "()V", args: [] }, inst, list("a"), instance("c"), { same: ["a", "c"] }, list("c"),
    line("a", "R1"), line("c", "R1"), ...add("c", "R2", "sco2.htm"), list("a"), { call: "c", method: "clearCollection", desc: "()V", args: [] },
    { call: "c", method: "clearCollection", desc: "()V", args: [] }, inst, instance("d"), { same: ["c", "d"] }, { same: ["a", "d"] }, line("d", "R2"),
  ],
});

scenarios.push({
  name: "addSCO and getLaunchLine",
  steps: [
    instance("a"),
    ...add("a", "R1", "sco1.htm"), ...add("a", "R2", "dir/sco2.html"), ...add("a", "R3", "a.b.htm"), ...add("a", "R4", ""), ...add("a", "R5", ".htm"),
    ...add("a", "R6", "noext"), ...add("a", "R7", "..."), ...add("a", "R8", null), ...add("a", "R1", "dup.htm"), ...add("a", "", "empty-id.htm"),
    ...add("a", "R9", "a%20b.htm"), ...add("a", "R10", "C:\\x.y\\z.htm"), ...add("a", "R11", ". htm"),
    ...["R1", "R2", "R3", "R4", "R5", "R6", "R7", "R8", "", "R9", "R10", "R11", "r1", "nope"].map((id) => line("a", id)),
    line("a", null),
  ],
});

scenarios.push({
  name: "getResourceID decodes each location",
  steps: [
    instance("a"),
    ...add("a", "R1", "sco1.htm"), ...add("a", "R2", "a%20b.htm"), ...add("a", "R3", "%41%42.htm"), ...add("a", "R4", "a+b.htm"), ...add("a", "R5", "sco1.x"),
    ...add("a", "R6", "%25.htm"), ...add("a", "R7", ".htm"), ...add("a", "R8", "%e9t%e9.htm"),
    ...["sco1", "sco1.htm", "a b", "a%20b", "AB", "%41%42", "a+b", "a b+", "%", "%25", "", "été", "SCO1"].map((loc) => rid("a", loc)),
    rid("a", null),
  ],
});

scenarios.push({
  name: "a location whose escape throws, and null ids",
  steps: [
    instance("a"), rid("a", "x"), line("a", "x"),
    ...add("a", null, "first.htm"), rid("a", "first"), line("a", "R1"),
    ...add("a", "R1", "50%.htm"), rid("a", "first"), rid("a", "50%"), rid("a", "other"), line("a", "R1"), line("a", null),
  ],
});

scenarios.push({
  name: "a bad escape after the match",
  steps: [instance("a"), ...add("a", "R1", "ok.htm"), ...add("a", "R2", "%zz.htm"), ...add("a", "R3", "ab%4.htm"), rid("a", "ok"), rid("a", "nope"), line("a", "R3")],
});

scenarios.push({
  name: "a bad escape before the match",
  steps: [instance("a"), ...add("a", "R2", "ab%4.htm"), ...add("a", "R1", "ok.htm"), rid("a", "ok")],
});

process.stdout.write(JSON.stringify(scenarios) + "\n");
