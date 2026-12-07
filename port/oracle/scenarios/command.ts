/**
 * Call scenarios for org.adl.testsuite.rte.lms.util.Command, for oracle/call-oracle.js with the LMS test
 * applet's jars ("archive": "lms"). The page is the jsobject double: each scenario lists the page's answers
 * (by method and args), and a calls step reads back every call and member read Command made, args as they
 * were when called.
 *
 *   node --experimental-strip-types oracle/scenarios/command.ts > oracle/scenarios/command.json
 *   npm run oracle -- call oracle/scenarios/command.json oracle/golden/command.json
 *
 * - Plain commands with params: a value after '!', a trailing '!', no '!', no params at all, more commands
 *   than params.
 * - Ids looked up through '&': objectives and adl.data, found, not found, a count that does not parse or is
 *   null, the found index carried into later Results; '&' parts that name neither, split short ("data&x",
 *   "objective&x&"), "-1" in a param with no '&', one '&' and two.
 * - compareObjIds: a count of ids, none, one that does not parse, a null one; skipped with no page.
 * - No page (evaluate(null)): the commands and args printed to System.out; then the same Command with a page.
 * - Null answers (getMember gives null), a null command, parseForIndex before and after evaluate, the lists.
 * Every Result is read whole (value, error code, index, type, and a FailedResult's message or a
 * SpecialResult's ids); getResult one past the end shows how many there are.
 */
import type { Scenario, Step } from "./messages.ts";

const CMD = "org.adl.testsuite.rte.lms.util.Command";
const S = "Ljava/lang/String;";
const RES = "Lorg/adl/testsuite/rte/lms/util/Result;";
const RESULTS = "Lorg/adl/testsuite/rte/lms/util/Results;";
const JSO = "Lnetscape/javascript/JSObject;";
type Answer = [string, (string | null)[], string | null];

let k = 0;
const make = (as: string, commands: (string | null)[], params: string[]): Step[] => [
  { new: CMD, desc: "()V", args: [], as },
  ...commands.map((c): Step => ({ call: as, method: "addCommand", desc: `(${S})V`, args: [c] })),
  ...params.map((p): Step => ({ call: as, method: "addParams", desc: `(${S})V`, args: [p] })),
];
const page = (as: string, answers: Answer[], otherwise: string | null = ""): Step => ({ double: "jsobject", answers, otherwise, as });
/** evaluate, then every Result: read whole, and one past the end. */
const evaluate = (cmd: string, pageRef: string | null, results: { failed?: number[]; special?: [number, number][] } & { count: number }): Step[] => {
  const r = `res${k++}`;
  const steps: Step[] = [{ call: cmd, method: "evaluate", desc: `(${JSO})${RESULTS}`, args: [pageRef === null ? null : { ref: pageRef }], as: r }];
  for (let n = 0; n < results.count; n++) {
    const e = `${r}e${n}`;
    steps.push(
      { call: r, method: "getResult", desc: `(I)${RES}`, args: [n], as: e },
      { call: e, method: "getValue", desc: `()${S}`, args: [] },
      { call: e, method: "getErrorCode", desc: `()${S}`, args: [] },
      { call: e, method: "getIndex", desc: "()I", args: [] },
      { call: e, method: "getType", desc: `()${S}`, args: [] },
    );
    if (results.failed?.includes(n)) steps.push({ call: e, method: "getMessage", desc: `()${S}`, args: [] });
    const sp = results.special?.find(([i]) => i === n);
    if (sp !== undefined) {
      steps.push({ call: e, method: "getCount", desc: "()I", args: [] });
      for (let i = 0; i <= sp[1]; i++) steps.push({ call: e, method: "getObj", desc: `(I)${S}`, args: [i] });
    }
  }
  steps.push({ call: r, method: "getResult", desc: `(I)${RES}`, args: [results.count] });
  return steps;
};
const calls = (p: string): Step => ({ calls: p });
const parse = (cmd: string, s: string | null): Step => ({ call: cmd, method: "parseForIndex", desc: `(${S})${S}`, args: [s] });

const E: [string, string] = ["", ""];
const lastError = (v: string | null): Answer => ["doGetLastError", E, v];
const objectives = (ids: (string | null)[], count: string | null = String(ids.length)): Answer[] => [
  ["doGetValue", ["cmi.objectives._count"], count],
  ...ids.map((id, i): Answer => ["doGetValue", [`cmi.objectives.${i}.id`], id]),
];
const data = (ids: string[], count: string | null = String(ids.length)): Answer[] => [
  ["doGetValue", ["adl.data._count"], count],
  ...ids.map((id, i): Answer => ["doGetValue", [`adl.data.${i}.id`], id]),
];

const scenarios: Scenario[] = [
  {
    name: "plain commands",
    archive: "lms",
    steps: [
      page("p", [["doInitialize", E, "true"], ["doGetValue", ["cmi.location", ""], "here"], ["doSetValue", ["cmi.location", "somewhere"], "true"], ["doSetValue", ["cmi.suspend_data", ""], "false"], lastError("0")], "?"),
      ...make("c", ["doInitialize", "doGetValue", "doSetValue", "doSetValue", "doGetValue", "doTerminate"], ["", "cmi.location", "cmi.location!somewhere", "cmi.suspend_data!", "a!b!c", "x"]),
      ...evaluate("c", "p", { count: 6 }),
      calls("p"),
      // The same Command again: the lists are kept, and evaluate runs them all once more.
      ...evaluate("c", "p", { count: 6 }),
      calls("p"),
    ],
  },
  {
    name: "no params, and more commands than params",
    archive: "lms",
    steps: [
      page("p", [["doGetValue", E, "v"], lastError("101")]),
      ...make("c", ["doGetValue", "doCommit"], []),
      ...evaluate("c", "p", { count: 2 }),
      calls("p"),
      ...make("d", ["doGetValue", "doCommit"], ["cmi.mode"]),
      { call: "d", method: "evaluate", desc: `(${JSO})${RESULTS}`, args: [{ ref: "p" }] },
      calls("p"),
    ],
  },
  {
    name: "objectives and data looked up by id",
    archive: "lms",
    steps: [
      page("p", [...objectives(["obj1", "obj2", "obj3"]), ...data(["d1", "d2"]), ["doGetValue", ["cmi.objectives.1.score.raw", ""], "75"], ["doSetValue", ["adl.data.0.store", "abc"], "true"], lastError("0")], "x"),
      ...make("c", ["doGetValue", "doSetValue", "doGetValue", "doGetValue"], ["cmi.objectives.&obj2&.score.raw", "adl.data.&d1&.store!abc", "cmi.mode", "cmi.objectives.&nope&.id"]),
      ...evaluate("c", "p", { count: 4, failed: [3] }),
      calls("p"),
    ],
  },
  {
    // mObjIndex is never reset: a lookup's index carries into the next evaluate of the same Command, whose
    // plain first command takes it (2 after a found id, then -1 after an id not found).
    name: "the index carried into the next evaluate",
    archive: "lms",
    steps: [
      page("p", [...objectives(["a", "b", "c"]), lastError("0")], "v"),
      ...make("c", ["doGetValue", "doGetValue"], ["cmi.mode", "cmi.objectives.&c&.id"]),
      ...evaluate("c", "p", { count: 2 }),
      ...evaluate("c", "p", { count: 2 }),
      ...make("d", ["doGetValue", "doGetValue"], ["cmi.mode", "cmi.objectives.&nope&.id"]),
      ...evaluate("d", "p", { count: 2, failed: [1] }),
      ...evaluate("d", "p", { count: 2, failed: [1] }),
      calls("p"),
    ],
  },
  {
    name: "counts that do not parse",
    archive: "lms",
    steps: [
      page("p", [...objectives([], "x"), ...data([], null), lastError("0")]),
      ...make("c", ["doGetValue", "doGetValue"], ["cmi.objectives.&a&.id", "adl.data.&b&.store"]),
      ...evaluate("c", "p", { count: 2, failed: [0, 1] }),
      calls("p"),
      page("q", [...objectives(["a", null]), lastError("0")]),
      ...make("d", ["doGetValue"], ["cmi.objectives.&b&.id"]),
      { call: "d", method: "evaluate", desc: `(${JSO})${RESULTS}`, args: [{ ref: "q" }] },
      calls("q"),
    ],
  },
  {
    name: "'&' and '-1' shapes",
    archive: "lms",
    steps: [
      page("p", [...objectives(["o"]), ...data(["d"]), lastError("0")], "v"),
      ...make("a", ["doGetValue"], ["cmi.interactions.&x&.id"]),
      ...evaluate("a", "p", { count: 1 }),
      ...make("b", ["doGetValue"], ["cmi.data&x"]),
      { call: "b", method: "evaluate", desc: `(${JSO})${RESULTS}`, args: [{ ref: "p" }] },
      ...make("c", ["doGetValue"], ["cmi.objective&o&"]),
      { call: "c", method: "evaluate", desc: `(${JSO})${RESULTS}`, args: [{ ref: "p" }] },
      ...make("d", ["doGetValue", "doGetValue", "doGetValue"], ["cmi.x-10", "cmi.score.raw!-10", "a&b-1&c"]),
      ...evaluate("d", "p", { count: 3, failed: [0, 2] }),
      ...make("e", ["doGetValue"], ["a&b-1"]),
      { call: "e", method: "evaluate", desc: `(${JSO})${RESULTS}`, args: [{ ref: "p" }] },
      ...make("f", ["doGetValue"], ["cmi.objectives.&o&.id"]),
      ...evaluate("f", "p", { count: 1 }),
      ...make("g", ["doGetValue"], ["&&"]),
      { call: "g", method: "evaluate", desc: `(${JSO})${RESULTS}`, args: [{ ref: "p" }] },
      calls("p"),
    ],
  },
  {
    name: "compareObjIds",
    archive: "lms",
    steps: [
      page("p", [...objectives(["a", "b"]), lastError("0")]),
      ...make("c", ["compareObjIds", "doGetValue"], ["", "cmi.mode"]),
      ...evaluate("c", "p", { count: 2, special: [[0, 2]] }),
      calls("p"),
      page("q", [...objectives([]), lastError("0")]),
      ...make("d", ["compareObjIds"], []),
      ...evaluate("d", "q", { count: 1, special: [[0, 0]] }),
      page("r", [...objectives([], "x")]),
      { call: "d", method: "evaluate", desc: `(${JSO})${RESULTS}`, args: [{ ref: "r" }] },
      page("s", [...objectives([], null)]),
      { call: "d", method: "evaluate", desc: `(${JSO})${RESULTS}`, args: [{ ref: "s" }] },
      page("t", [...objectives([null])]),
      ...evaluate("d", "t", { count: 1, special: [[0, 1]] }),
      calls("t"),
    ],
  },
  {
    name: "no page",
    archive: "lms",
    steps: [
      ...make("c", ["doInitialize", "compareObjIds", "doSetValue", "doGetValue"], ["", "", "cmi.location!x", "cmi.objectives.&o&.id"]),
      ...evaluate("c", null, { count: 0 }),
      parse("c", "cmi.objectives.&o&.id"),
      page("p", [...objectives(["o"]), lastError("0")], "v"),
      ...evaluate("c", "p", { count: 4, special: [[1, 1]] }),
      calls("p"),
      ...evaluate("c", null, { count: 0 }),
      ...make("d", ["doGetValue"], []),
      ...evaluate("d", null, { count: 0 }),
    ],
  },
  {
    name: "null answers, a null command, parseForIndex, the lists",
    archive: "lms",
    steps: [
      page("p", [["doGetValue", ["cmi.a", ""], null], lastError("0")], "v"),
      ...make("c", ["doGetValue"], ["cmi.a"]),
      { call: "c", method: "evaluate", desc: `(${JSO})${RESULTS}`, args: [{ ref: "p" }] },
      calls("p"),
      page("q", [lastError(null)], "v"),
      { call: "c", method: "evaluate", desc: `(${JSO})${RESULTS}`, args: [{ ref: "q" }] },
      calls("q"),
      ...make("d", [null], []),
      { call: "d", method: "evaluate", desc: `(${JSO})${RESULTS}`, args: [{ ref: "p" }] },
      { call: "d", method: "evaluate", desc: `(${JSO})${RESULTS}`, args: [null] },
      ...make("e", ["doGetValue"], []),
      { call: "e", method: "addParams", desc: `(${S})V`, args: [null] },
      { call: "e", method: "evaluate", desc: `(${JSO})${RESULTS}`, args: [{ ref: "p" }] },
      ...make("f", [], []),
      parse("f", "cmi.objectives.&o&.id"),
      parse("f", null),
      parse("f", "plain"),
      ...evaluate("f", "p", { count: 0 }),
      parse("f", null),
      parse("f", "plain"),
      parse("f", "cmi.data.&o&.x"),
      parse("f", "cmi.objectives.&o&.x"),
      calls("p"),
      ...make("g", ["a", "b"], ["1", "2"]),
      { call: "g", method: "getCommList", desc: "()Ljava/util/List;", args: [] },
      { call: "g", method: "getParamList", desc: "()Ljava/util/List;", args: [] },
      { call: "g", method: "commandIterator", desc: "()Ljava/util/Iterator;", args: [] },
    ],
  },
];

console.log(JSON.stringify(scenarios, null, 1));
