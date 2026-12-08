/**
 * Call scenarios for org.adl.testsuite.rte.lms.util.SpecialResult, for oracle/call-oracle.js, with the LMS test
 * applet's jars ("archive": "lms").
 *
 *   node --experimental-strip-types oracle/scenarios/special-result.ts > oracle/scenarios/special-result.json
 *   npm run oracle -- call oracle/scenarios/special-result.json oracle/golden/special-result.json
 *
 * - The constructor: Result()'s fields, then an empty list.
 * - Names: added (a null and an empty one among them), counted, read back by index (each end, one past, a
 *   negative index), and looked up with contains (equal, unequal by case, null, the empty string).
 * - Something that is not a String, put into the private list with an addTo step: getObj's cast fails on it,
 *   contains compares past it.
 */
import type { Scenario, Step } from "./messages.ts";

const SR = "org.adl.testsuite.rte.lms.util.SpecialResult";
const S = "Ljava/lang/String;";
const call = (method: string, desc: string, args: unknown[] = [], r = "r"): Step => ({ call: r, method, desc, args });
const getObj = (n: number, r = "r"): Step => call("getObj", `(I)${S}`, [n], r);
const contains = (v: string | null, r = "r"): Step => call("contains", `(${S})Z`, [v], r);

const scenarios: Scenario[] = [
  {
    name: "the constructor and the inherited fields",
    archive: "lms",
    steps: [
      { new: SR, desc: "()V", args: [], as: "r" },
      { get: "r", field: "mValue" },
      { get: "r", field: "mErrorCode" },
      { get: "r", field: "mType" },
      { get: "r", field: "mIndex" },
      { get: "r", field: "mObjs" },
      call("getCount", "()I"),
      getObj(0),
      contains("a"),
      contains(null),
    ],
  },
  {
    name: "names added, read back and looked up",
    archive: "lms",
    steps: [
      { new: SR, desc: "()V", args: [], as: "r" },
      call("addObj", `(${S})V`, ["cmi.core.lesson_status"]),
      call("addObj", `(${S})V`, [null]),
      call("addObj", `(${S})V`, [""]),
      call("addObj", `(${S})V`, ["cmi.core.score.raw"]),
      call("getCount", "()I"),
      getObj(0),
      getObj(1),
      getObj(2),
      getObj(3),
      getObj(4),
      getObj(-1),
      contains("cmi.core.lesson_status"),
      contains("CMI.CORE.LESSON_STATUS"),
      contains("cmi.core.score.raw"),
      contains("cmi.core.score"),
      contains(null),
      contains(""),
      { get: "r", field: "mObjs" },
      { new: SR, desc: "()V", args: [], as: "r2" },
      call("addObj", `(${S})V`, ["x"], "r2"),
      contains(null, "r2"),
      contains("x", "r"),
    ],
  },
  {
    name: "something that is not a String in the list",
    archive: "lms",
    steps: [
      { new: SR, desc: "()V", args: [], as: "r" },
      call("addObj", `(${S})V`, ["first"]),
      { get: "r", field: "mObjs", as: "list" },
      { addTo: "list", value: { ref: "r" } },
      call("addObj", `(${S})V`, ["last"]),
      call("getCount", "()I"),
      getObj(0),
      getObj(1),
      getObj(2),
      contains("last"),
      contains("missing"),
      contains(null),
    ],
  },
];

console.log(JSON.stringify(scenarios, null, 1));
