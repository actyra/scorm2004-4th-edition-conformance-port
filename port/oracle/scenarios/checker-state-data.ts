/**
 * Call scenarios for org.adl.validator.util.CheckerStateData, for oracle/call-oracle.js (the default jar list,
 * which holds adlvalidator.jar). The class is a singleton, kept from one scenario to the next in one JVM, as it
 * is in the replay; each scenario starts by clearing it.
 *
 *   node --experimental-strip-types oracle/scenarios/checker-state-data.ts > oracle/scenarios/checker-state-data.json
 *   npm run oracle -- call oracle/scenarios/checker-state-data.json oracle/golden/checker-state-data.json
 *
 * - The singleton: the same instance twice, a new one after clearCollection, the old one still usable.
 * - setObject's answer for a new name, a name set again, a name holding null, a reserved name; null as a
 *   name and as a value; an object as a value.
 * - Reserved names: added once, refused twice, reserved after being set, null.
 * - getValueKeys: the names in HashMap's order, over enough names to resize the map twice, and with a null
 *   name (NullPointerException).
 */
import type { Scenario, Step } from "./messages.ts";

const CSD = "org.adl.validator.util.CheckerStateData";
const S = "Ljava/lang/String;";
const O = "Ljava/lang/Object;";

const inst = (as: string): Step => ({ static: CSD, method: "getInstance", desc: `()L${CSD.replace(/\./g, "/")};`, args: [], as });
const setObject = (k: string | null, v: unknown, r = "c"): Step => ({ call: r, method: "setObject", desc: `(${S}${O})Z`, args: [k, v] });
const getValue = (k: string | null, r = "c"): Step => ({ call: r, method: "getObjectValue", desc: `(${S})${O}`, args: [k] });
const reserve = (k: string | null, r = "c"): Step => ({ call: r, method: "addReservedKey", desc: `(${S})Z`, args: [k] });
const keys = (r = "c"): Step => ({ call: r, method: "getValueKeys", desc: "()Ljava/util/List;", args: [] });
const clear = (r = "c"): Step => ({ call: r, method: "clearCollection", desc: "()V", args: [] });

const scenarios: Scenario[] = [
  {
    name: "values and reserved names",
    steps: [
      inst("c"), clear(), inst("c"), inst("c2"), { same: ["c", "c2"] },
      keys(),
      setObject("a", "1"), setObject("a", "2"), getValue("a"),
      setObject("n", null), getValue("n"), setObject("n", "x"), getValue("n"),
      setObject("self", { ref: "c" }), getValue("self"),
      getValue("missing"),
      reserve("r"), reserve("r"), setObject("r", "v"), getValue("r"),
      reserve("a"), setObject("a", "3"), getValue("a"),
      reserve(null), reserve(null), setObject(null, "v"), getValue(null),
      reserve(""), setObject("", "e"), getValue(""),
      keys(),
    ],
  },
  {
    name: "the names in the map's order",
    steps: [
      inst("c"), clear(), inst("c"),
      ...["b", "a", "cmi.core.lesson_status", "Aa", "BB", "zz", "adlcp:scormType", "identifierref", "href"].map((k, i) => setObject(k, String(i))),
      keys(),
      ...Array.from({ length: 40 }, (_, i) => setObject("key" + i, String(i))),
      keys(),
    ],
  },
  {
    name: "a null name, and the singleton cleared",
    steps: [
      inst("c"), clear(), inst("c"),
      setObject("x", "1"), setObject(null, "v"), getValue(null), setObject(null, "w"),
      keys(),
      clear(), inst("d"), { same: ["c", "d"] },
      keys("d"), setObject("y", "2", "d"), keys("d"),
      keys("c"), getValue("x", "c"),
      inst("d2"), { same: ["d", "d2"] },
    ],
  },
];

console.log(JSON.stringify(scenarios, null, 1));
