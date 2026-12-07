/**
 * Call scenarios for org.adl.testsuite.util.AppletList, for oracle/call-oracle.js (the SCO pages' jar list,
 * which holds testsuiteutil.jar).
 *
 *   node --experimental-strip-types oracle/scenarios/applet-list.ts > oracle/scenarios/applet-list.json
 *   npm run oracle -- call oracle/scenarios/applet-list.json oracle/golden/applet-list.json
 *
 * The applets are plain java.applet.Applet instances (new steps), recorded as <component> (call-oracle.js
 * header); which applet a lookup gives is checked with same steps.
 * - Empty: size, hasApplet, getApplet and getApplets before anything is registered.
 * - The names ADL uses, registered, looked up, replaced, removed; a name never registered removed; the
 *   empty name.
 * - Twelve names, past the Hashtable's first rehash (11 buckets, threshold 8), enumerated after each
 *   registration and while they are removed: the bucket order, not registration order.
 * - Nulls: a null name in every method (NullPointerException, after register's and remove's log line) and
 *   a null applet; nothing is added.
 * - The constructor, which nothing in ADL calls.
 */
import type { Scenario, Step } from "./messages.ts";

const L = "org.adl.testsuite.util.AppletList";
const S = "Ljava/lang/String;";
const A = "Ljava/applet/Applet;";
const call = (method: string, desc: string, args: unknown[], as?: string): Step => ({ static: L, method, desc, args, ...(as !== undefined ? { as } : {}) });
const register = (name: string | null, applet: string | null): Step => call("register", `(${S}${A})V`, [name, applet === null ? null : { ref: applet }]);
const remove = (name: string | null): Step => call("remove", `(${S})V`, [name]);
const get = (name: string | null, as?: string): Step => call("getApplet", `(${S})${A}`, [name], as);
const has = (name: string | null): Step => call("hasApplet", `(${S})Z`, [name]);
const size = (): Step => call("size", "()I", []);
const applets = (): Step => call("getApplets", "()Ljava/util/Enumeration;", []);
const applet = (as: string): Step => ({ new: "java.applet.Applet", desc: "()V", args: [], as });

const ADL = ["APIImplementation", "logInterface", "LMSTestApplet"];
const MANY = ["APIImplementation", "logInterface", "LMSTestApplet", "a", "b", "c", "zz", "Aa", "BB", "", "applet10", "applet11"];

const scenarios: Scenario[] = [
  {
    name: "register, look up, replace, remove",
    steps: [
      size(),
      has("APIImplementation"),
      get("APIImplementation"),
      applets(),
      applet("a1"),
      applet("a2"),
      applet("a3"),
      register("APIImplementation", "a1"),
      size(),
      has("APIImplementation"),
      has("apiimplementation"),
      get("APIImplementation", "g1"),
      { same: ["g1", "a1"] },
      get("apiimplementation"),
      register("logInterface", "a2"),
      register("LMSTestApplet", "a3"),
      size(),
      applets(),
      ...ADL.flatMap((n, i): Step[] => [get(n, `h${i}`), { same: [`h${i}`, `a${i + 1}`] }]),
      register("logInterface", "a1"),
      size(),
      get("logInterface", "r1"),
      { same: ["r1", "a1"] },
      { same: ["r1", "a2"] },
      remove("logInterface"),
      size(),
      has("logInterface"),
      get("logInterface"),
      remove("logInterface"),
      remove("never registered"),
      size(),
      register("", "a2"),
      has(""),
      get("", "e1"),
      { same: ["e1", "a2"] },
      applets(),
      remove("APIImplementation"),
      remove("LMSTestApplet"),
      remove(""),
      size(),
      applets(),
    ],
  },
  {
    name: "twelve names, past a rehash",
    steps: [
      ...MANY.map((_, i) => applet(`m${i}`)),
      ...MANY.flatMap((n, i): Step[] => [register(n, `m${i}`), applets()]),
      size(),
      ...MANY.flatMap((n, i): Step[] => [get(n, `k${i}`), { same: [`k${i}`, `m${i}`] }]),
      ...[...MANY].reverse().flatMap((n): Step[] => [remove(n), size(), applets()]),
    ],
  },
  {
    name: "nulls",
    steps: [
      applet("a1"),
      register(null, "a1"),
      register("x", null),
      register(null, null),
      size(),
      has("x"),
      remove(null),
      get(null),
      has(null),
      register("x", "a1"),
      remove(null),
      get(null),
      has(null),
      size(),
      applets(),
    ],
  },
  {
    name: "the constructor",
    steps: [{ new: L, desc: "()V", args: [], as: "l" }, size()],
  },
];

console.log(JSON.stringify(scenarios, null, 2));
