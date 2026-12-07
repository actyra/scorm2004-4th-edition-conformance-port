/**
 * Call scenarios for org.adl.testsuite.contentpackage.util.validator.LaunchData, for oracle/call-oracle.js (the
 * default jar list, which holds ContentPackageTest.jar).
 *
 *   node --experimental-strip-types oracle/scenarios/launch-data.ts > oracle/scenarios/launch-data.json
 *   npm run oracle -- call oracle/scenarios/launch-data.json oracle/golden/launch-data.json
 *
 * - The constructor's values, read through every getter; every setter, read back (a null among them).
 * - getXMLBase over each combination of "", "a", "a/" for the manifest, resources and resource xml:base, a
 *   null resources or resource part, and a null manifest part (NullPointerException).
 * - getLaunchLine over xml:base, location and parameters of every shape its branches tell apart: leading
 *   '?' and '&', a '#' fragment with and without a '#' in the location, a '?' already in the location, escapes
 *   for decodeHandler, a null location or parameters.
 * - The data map list: the one made by the constructor, replaced, replaced by null.
 */
import type { Scenario, Step } from "./messages.ts";

const LD = "org.adl.testsuite.contentpackage.util.validator.LaunchData";
const S = "Ljava/lang/String;";
const STRINGS = ["OrganizationIdentifier", "ItemIdentifier", "ResourceIdentifier", "ManifestXMLBase", "ResourcesXMLBase", "ResourceXMLBase", "Parameters", "PersistState", "Location", "SCORMType", "ItemTitle", "DataFromLMS", "TimeLimitAction", "MinNormalizedMeasure", "AttemptAbsoluteDurationLimit", "CompletionThreshold", "ObjectivesList"];
const BOOLS = ["Previous", "Continue", "Exit", "ExitAll", "Abandon", "SuspendAll"];

const make = (as = "d"): Step => ({ new: LD, desc: "()V", args: [], as });
const set = (name: string, v: string | null, r = "d"): Step => ({ call: r, method: "set" + name, desc: `(${S})V`, args: [v] });
const get = (name: string, r = "d"): Step => ({ call: r, method: "get" + name, desc: `()${S}`, args: [] });
const getAll = (r = "d"): Step[] => [
  ...STRINGS.map((n) => get(n, r)),
  ...BOOLS.map((n): Step => ({ call: r, method: "get" + n, desc: "()Z", args: [] })),
  get("XMLBase", r),
  get("LaunchLine", r),
];

const scenarios: Scenario[] = [];

scenarios.push({ name: "the constructor's values", steps: [make(), ...getAll(), { call: "d", method: "getDataMapDataList", desc: "()Ljava/util/List;", args: [] }] });

scenarios.push({
  name: "every setter, read back",
  steps: [
    make(),
    ...STRINGS.map((n, i) => set(n, `${n.toLowerCase()}-${i}`)),
    ...BOOLS.map((n): Step => ({ call: "d", method: "set" + n, desc: "(Z)V", args: [true] })),
    ...getAll(),
    ...BOOLS.map((n): Step => ({ call: "d", method: "set" + n, desc: "(Z)V", args: [false] })),
    ...STRINGS.filter((n) => !["ManifestXMLBase", "ResourcesXMLBase", "ResourceXMLBase", "Parameters", "Location"].includes(n)).map((n) => set(n, null)),
    ...getAll(),
  ],
});

const PARTS = ["", "a", "a/"];
const xmlSteps: Step[] = [make()];
for (const m of PARTS) for (const rs of PARTS) for (const r of PARTS) xmlSteps.push(set("ManifestXMLBase", m), set("ResourcesXMLBase", rs), set("ResourceXMLBase", r), get("XMLBase"));
for (const [m, rs, r] of [["a", null, "b"], ["a", "b", null], ["", null, ""], ["a", null, null], ["/", "/", "/"], ["x/", "y", "/z"]] as (string | null)[][]) xmlSteps.push(set("ManifestXMLBase", m), set("ResourcesXMLBase", rs), set("ResourceXMLBase", r), get("XMLBase"));
xmlSteps.push(set("ManifestXMLBase", null), set("ResourcesXMLBase", "b"), set("ResourceXMLBase", "c"), get("XMLBase"), get("LaunchLine"));
scenarios.push({ name: "getXMLBase", steps: xmlSteps });

const BASES: [string, string][] = [["", ""], ["http://h/x", ""], ["base/", "res"]];
const LOCATIONS = ["a.htm", "a.htm?x=1", "a.htm#t", "a%20b.htm", "a+b.htm", "%41.htm", "", "a?b#c"];
const PARAMS = ["", "?p=1", "&&p=1", "??&p=1", "#frag", "?#frag", "&#frag", "p=1", "?", "&", "?&?", "p=%20"];
const launch: Step[] = [make()];
for (const [m, rs] of BASES) {
  launch.push(set("ManifestXMLBase", m), set("ResourcesXMLBase", rs));
  for (const loc of LOCATIONS) for (const p of PARAMS) launch.push(set("Location", loc), set("Parameters", p), get("LaunchLine"));
}
launch.push(set("Location", null), set("Parameters", ""), get("LaunchLine"));
launch.push(set("Location", null), set("Parameters", "p=1"), get("LaunchLine"));
launch.push(set("Location", null), set("Parameters", "#f"), get("LaunchLine"));
launch.push(set("Location", "a.htm"), set("Parameters", null), get("LaunchLine"));
scenarios.push({ name: "getLaunchLine", steps: launch });

scenarios.push({
  name: "the data map list",
  steps: [
    make(),
    { call: "d", method: "getDataMapDataList", desc: "()Ljava/util/List;", args: [], as: "l1" },
    { call: "d", method: "getDataMapDataList", desc: "()Ljava/util/List;", args: [], as: "l2" },
    { same: ["l1", "l2"] },
    make("e"),
    { call: "e", method: "getDataMapDataList", desc: "()Ljava/util/List;", args: [], as: "l3" },
    { same: ["l1", "l3"] },
    { call: "d", method: "setDataMapDataList", desc: "(Ljava/util/List;)V", args: [{ ref: "l3" }] },
    { call: "d", method: "getDataMapDataList", desc: "()Ljava/util/List;", args: [], as: "l4" },
    { same: ["l3", "l4"] },
    { call: "d", method: "setDataMapDataList", desc: "(Ljava/util/List;)V", args: [null] },
    { call: "d", method: "getDataMapDataList", desc: "()Ljava/util/List;", args: [] },
  ],
});

console.log(JSON.stringify(scenarios, null, 1));
