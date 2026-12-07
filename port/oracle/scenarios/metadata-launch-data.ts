/**
 * Call scenarios for org.adl.testsuite.contentpackage.util.validator.MetadataLaunchData, for
 * oracle/call-oracle.js (the default jar list, which holds ContentPackageTest.jar).
 *
 *   node --experimental-strip-types oracle/scenarios/metadata-launch-data.ts > oracle/scenarios/metadata-launch-data.json
 *   npm run oracle -- call oracle/scenarios/metadata-launch-data.json oracle/golden/metadata-launch-data.json
 *
 * - The constructor's values (MetadataData's, the location set to "" again), and the inherited setters.
 * - getIdentifiers: none, one, several in HashSet's order (not the order added), a duplicate, the empty
 *   string, enough to resize the set twice, and a null identifier (NullPointerException).
 */
import type { Scenario, Step } from "./messages.ts";

const MLD = "org.adl.testsuite.contentpackage.util.validator.MetadataLaunchData";
const S = "Ljava/lang/String;";

const make = (as = "m"): Step => ({ new: MLD, desc: "()V", args: [], as });
const add = (v: string | null, r = "m"): Step => ({ call: r, method: "addIdentifier", desc: `(${S})V`, args: [v] });
const ids = (r = "m"): Step => ({ call: r, method: "getIdentifiers", desc: `()${S}`, args: [] });
const get = (name: string, desc = `()${S}`, r = "m"): Step => ({ call: r, method: name, desc, args: [] });

const scenarios: Scenario[] = [
  {
    name: "the constructor and the inherited values",
    steps: [
      make(), get("getLocation"), get("getApplicationProfileType"), get("getIdentifier"), get("getRootLOMNode", "()Lorg/w3c/dom/Node;"), get("isInlineMetadata", "()Z"), ids(),
      { call: "m", method: "setLocation", desc: `(${S})V`, args: ["meta.xml"] }, get("getLocation"),
      { call: "m", method: "setApplicationProfileType", desc: `(${S})V`, args: ["adlreg"] }, get("getApplicationProfileType"),
    ],
  },
  {
    name: "identifiers in the set's order",
    steps: [
      make(), add("only"), ids(),
      make("n"), ...["ITEM-3", "ITEM-1", "ITEM-2", "RES-1", "Aa", "BB", "", "ITEM-1", "z"].map((v) => add(v, "n")), ids("n"),
      make("k"), ...Array.from({ length: 30 }, (_, i) => add("id" + i, "k")), ids("k"),
    ],
  },
  {
    name: "a null identifier",
    steps: [make(), add("a"), add(null), add("b"), ids(), make("o"), add(null, "o"), ids("o")],
  },
];

console.log(JSON.stringify(scenarios, null, 1));
