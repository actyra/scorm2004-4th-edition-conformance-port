/**
 * Call scenarios for org.adl.testsuite.rte.lms.testcase.TestCaseEvaluator, for oracle/call-oracle.js with
 * the LMS test applet's jars ("archive": "lms"). With no logger the evaluator prints each message to
 * System.out; with the lmsLogger double each message is printed by the double; the step's captured output
 * records both.
 *
 *   node --experimental-strip-types oracle/scenarios/test-case-evaluator.ts > oracle/scenarios/test-case-evaluator.json
 *   npm run oracle -- call oracle/scenarios/test-case-evaluator.json oracle/golden/test-case-evaluator.json
 *
 * - The launch checks and the user-interface answers (equal, different, counts that do not match, '<b>'
 *   stripped, nulls), and reportActivityStatus resetting both success flags.
 * - evaluateResults: lists of different sizes; every branch of evaluateCurrentResult (a FailedResult, a
 *   SpecialResult against a SpecialResult or a plain Result, learner_name, request_valid, comments_from_lms
 *   and its error codes, a regular get through the data model, an objective id by '&', a value opening
 *   with '{', GetErrorString, GetDiagnostic, and the plain comparison); the ids and interaction types the
 *   evaluator fills into its own data model, from the index the last call left off; elements that are not
 *   found, have children or are malformed; params ending in '!' or holding one; a command too short to
 *   name; null values where the original dereferences them.
 */
import type { Scenario, Step } from "./messages.ts";

const TCE = "org.adl.testsuite.rte.lms.testcase.TestCaseEvaluator";
const CMD = "org.adl.testsuite.rte.lms.util.Command";
const RESULTS = "org.adl.testsuite.rte.lms.util.Results";
const RESULT = "org.adl.testsuite.rte.lms.util.Result";
const FAILED = "org.adl.testsuite.rte.lms.util.FailedResult";
const SPECIAL = "org.adl.testsuite.rte.lms.util.SpecialResult";
const S = "Ljava/lang/String;";
const LOGGER = "Lorg/adl/logging/LmsLoggerInterface;";

/** A Result: [value, errorCode], [value, errorCode, type], [value, errorCode, index]; or a failed or special one. */
type R = [string | null, string | null] | [string | null, string | null, string | null] | [string | null, string | null, number] | { failed: string | null } | { special: (string | null)[] };

let k = 0;
const evaluator = (as: string, logger: boolean): Step[] =>
  logger
    ? [{ double: "lmsLogger", as: `${as}Log` }, { new: TCE, desc: `(${LOGGER})V`, args: [{ ref: `${as}Log` }], as }]
    : [{ new: TCE, desc: `(${LOGGER})V`, args: [null], as }];
const command = (as: string, pairs: [string | null, string | null][]): Step[] => [
  { new: CMD, desc: "()V", args: [], as },
  ...pairs.map(([c]): Step => ({ call: as, method: "addCommand", desc: `(${S})V`, args: [c] })),
  ...pairs.map(([, p]): Step => ({ call: as, method: "addParams", desc: `(${S})V`, args: [p] })),
];
const results = (as: string, items: R[]): Step[] => {
  const steps: Step[] = [{ new: RESULTS, desc: "()V", args: [], as }];
  items.forEach((it, i) => {
    const r = `${as}r${i}`;
    if (Array.isArray(it)) {
      if (it.length === 2) steps.push({ new: RESULT, desc: `(${S}${S})V`, args: [it[0], it[1]], as: r });
      else if (typeof it[2] === "number") steps.push({ new: RESULT, desc: `(${S}${S}I)V`, args: [it[0], it[1], it[2]], as: r });
      else steps.push({ new: RESULT, desc: `(${S}${S}${S})V`, args: [it[0], it[1], it[2]], as: r });
    } else if ("failed" in it) {
      steps.push({ new: FAILED, desc: `(${S})V`, args: [it.failed], as: r });
    } else {
      steps.push({ new: SPECIAL, desc: "()V", args: [], as: r });
      for (const id of it.special) steps.push({ call: r, method: "addObj", desc: `(${S})V`, args: [id] });
    }
    steps.push({ call: as, method: "addResult", desc: `(L${RESULT.replace(/\./g, "/")};)V`, args: [{ ref: r }] });
  });
  return steps;
};
/** evaluateResults(command, expected, returned) on a fresh Command and Results pair. */
const judge = (ev: string, pairs: [string | null, string | null][], expected: R[], returned: R[]): Step[] => {
  const n = k++;
  return [
    ...command(`c${n}`, pairs),
    ...results(`e${n}`, expected),
    ...results(`r${n}`, returned),
    {
      call: ev,
      method: "evaluateResults",
      desc: `(L${CMD.replace(/\./g, "/")};L${RESULTS.replace(/\./g, "/")};L${RESULTS.replace(/\./g, "/")};)Z`,
      args: [{ ref: `c${n}` }, { ref: `e${n}` }, { ref: `r${n}` }],
    },
  ];
};
const status = (ev: string): Step => ({ call: ev, method: "reportActivityStatus", desc: "()Z", args: [] });
const tcLaunch = (ev: string, a: string | null, b: string | null): Step => ({ call: ev, method: "evaluateCorrectTCLaunch", desc: `(${S}${S})Z`, args: [a, b] });
const actLaunch = (ev: string, a: string | null, b: string | null): Step => ({ call: ev, method: "evaluateCorrectActivityLaunch", desc: `(${S}${S})Z`, args: [a, b] });
const ui = (ev: string, q: string | null, want: string | null, got: string | null): Step => ({ call: ev, method: "evaluateUIQuestions", desc: `(${S}${S}${S})Z`, args: [q, want, got] });

const LONG = "e".repeat(254);
const LONGER = "e".repeat(255);

const scenarios: Scenario[] = [
  {
    name: "launches, user-interface answers and the status flags",
    archive: "lms",
    steps: [
      ...evaluator("v", false),
      tcLaunch("v", "SCO-1", "SCO-1"),
      tcLaunch("v", "SCO-1", "SCO-2"),
      tcLaunch("v", "SCO-1", null),
      tcLaunch("v", null, "SCO-1"),
      actLaunch("v", "act1", "act1"),
      actLaunch("v", "act1", "act2"),
      actLaunch("v", "act1", null),
      actLaunch("v", null, "act1"),
      status("v"),
      ui("v", "<b>Q1</b> shown?~Q2?", "Y~N", "Y~N"),
      status("v"),
      ui("v", "<b>Q1</b> shown?~Q2 <b>x</b>?~Q3", "Y~N~Y", "N~Y~Y"),
      status("v"),
      status("v"),
      ui("v", "Q1~Q2", "Y~N", "Y"),
      ui("v", "Q1~Q2", "Y~", "Y~N"),
      ui("v", "Q1", "Y", "maybe"),
      ui("v", "Q1", "Y", null),
      ui("v", null, "Y", "N"),
      ui("v", "Q1", null, "N"),
      status("v"),
      ...evaluator("w", true),
      actLaunch("w", "act1", "act1"),
      actLaunch("w", "act1", "act3"),
      ui("w", "<b>Q</b>", "Y", "N"),
      ui("w", "Q", "N", "N"),
      status("w"),
    ],
  },
  {
    name: "sizes, failed and special results",
    archive: "lms",
    steps: [
      ...evaluator("v", false),
      ...judge("v", [["doGetValue", "cmi.mode"]], [], [["normal", "0"]]),
      ...judge("v", [["doGetValue", "cmi.mode"]], [["normal", "0"]], []),
      ...judge("v", [["doGetValue", "cmi.mode"], ["doCommit", ""]], [["normal", "0"]], [["normal", "0"]]),
      status("v"),
      status("v"),
      ...judge("v", [["doGetValue", "cmi.objectives.&nope&.id"]], [["", "0"]], [{ failed: "Attempted to access an objective with the id \"nope\" but \"nope\" was not found." }]),
      ...judge("v", [["doGetValue", "x"]], [["", "0"]], [{ failed: null }]),
      ...judge("v", [["compareObjIds", ""]], [{ special: ["a", "b", "c"] }], [{ special: ["a", "b", "c"] }]),
      ...judge("v", [["compareObjIds", ""]], [{ special: ["a", "b", "c"] }], [{ special: ["c", "a", "b"] }]),
      ...judge("v", [["compareObjIds", ""]], [{ special: ["a", "b", "c"] }], [{ special: ["a", "x", "c"] }]),
      ...judge("v", [["compareObjIds", ""]], [{ special: ["a", "b"] }], [{ special: ["a", "b", "c"] }]),
      ...judge("v", [["compareObjIds", ""]], [{ special: [] }], [{ special: [] }]),
      ...judge("v", [["compareObjIds", ""]], [{ special: ["a", null] }], [{ special: [null, "a"] }]),
      ...judge("v", [["compareObjIds", ""]], [["", ""]], [{ special: ["a"] }]),
      status("v"),
      // Several results: every one is judged after a failure, and the verdict is the and of all.
      ...judge(
        "v",
        [["doInitialize", ""], ["compareObjIds", ""], ["doSetValue", "cmi.location!x"], ["doTerminate", ""]],
        [["true", "0"], { special: ["o"] }, ["true", "0"], ["true", "0"]],
        [["false", "0"], { special: ["o"] }, ["true", "0"], ["true", "101"]],
      ),
      status("v"),
    ],
  },
  {
    name: "the special branches of doGetValue",
    archive: "lms",
    steps: [
      ...evaluator("v", false),
      ...judge("v", [["doGetValue", "cmi.learner_name"]], [["Joe", "0"]], [["Jane", "0"]]),
      ...judge("v", [["doGetValue", "cmi.learner_name"]], [["Joe", "0"]], [["Jane", "403"]]),
      ...judge("v", [["doGetValue", "adl.nav.request_valid.choice.{target=a1}"]], [["", "0"]], [["true", "0"]]),
      ...judge("v", [["doGetValue", "adl.nav.request_valid.jump.{target=a1}"]], [["", "0"]], [["unknown", "0"]]),
      ...judge("v", [["doGetValue", "adl.nav.request_valid.choice.{target=a1}"]], [["", "0"]], [["maybe", "0"]]),
      ...judge("v", [["doGetValue", "adl.nav.request_valid.choice.{target=a1}"]], [["", "0"]], [[null, "0"]]),
      ...judge("v", [["doGetValue", "adl.nav.request_valid.continue"]], [["true", "0"]], [["false", "0"]]),
      ...judge("v", [["doGetValue", "adl.nav.request_valid.previous"]], [["", "0"]], [["false", "0"]]),
      ...judge("v", [["doGetValue", "cmi.comments_from_lms.0.comment"]], [["", "0"]], [["c", "0"]]),
      ...judge("v", [["doGetValue", "cmi.comments_from_lms.0.comment"]], [["", "0"]], [["", "301"]]),
      ...judge("v", [["doGetValue", "cmi.comments_from_lms.0.comment"]], [["", "0"]], [["", "403"]]),
      ...judge("v", [["doGetValue", "cmi.comments_from_lms.0.comment"]], [["", "0"]], [["", "401"]]),
      ...judge("v", [["doGetValue", "cmi.comments_from_lms"]], [["", "0"]], [["", "401"]]),
      ...judge("v", [["doGetValue", "cmi.comments_from_lms._count"]], [["", "0"]], [["2", "0"]]),
      ...judge("v", [["doGetValue", "cmi.comments_from_lms._children"]], [["", "0"]], [["comment", "0"]]),
      ...judge("v", [["doGetValue", "cmi.comments_from_lms.0.comment"]], [["", "0"]], [["", "x"]]),
      status("v"),
    ],
  },
  {
    name: "regular gets through the data model",
    archive: "lms",
    steps: [
      ...evaluator("v", false),
      ...judge("v", [["doGetValue", "cmi.location"]], [["here", "0"]], [["here", "0"]]),
      ...judge("v", [["doGetValue", "cmi.location"]], [["here", "0"]], [["there", "0"]]),
      ...judge("v", [["doGetValue", "cmi.location"]], [["here", "0"]], [["here", "403"]]),
      ...judge("v", [["doGetValue", "cmi.score.scaled"]], [["0.5", "0"]], [["0.50", "0"]]),
      ...judge("v", [["doGetValue", "cmi.completion_status"]], [["completed", "0"]], [["incomplete", "0"]]),
      ...judge("v", [["doGetValue", "cmi.nothing_here"]], [["x", "0"]], [["x", "0"]]),
      ...judge("v", [["doGetValue", "cmi.interactions"]], [["x", "0"]], [["x", "0"]]),
      ...judge("v", [["doGetValue", "cmi.location.more"]], [["x", "0"]], [["x", "0"]]),
      ...judge("v", [["doGetValue", "cmi.score"]], [["x", "0"]], [["x", "0"]]),
      ...judge("v", [["doGetValue", "cmi.location"]], [["here", "0"]], [[null, "0"]]),
      ...judge("v", [["doGetValue", "adl.nav.request"]], [["continue", "0"]], [["continue", "0"]]),
      ...judge("v", [["doGetValue", "adl.data.0.store"]], [["abc", "0"]], [["abc", "0"]]),
      ...judge("v", [["doGetValue", "nope.location"]], [["x", "0"]], [["x", "0"]]),
      ...judge("v", [["doGetValue", "cmi.location"]], [[null, "0"]], [["x", "0"]]),
      status("v"),
    ],
  },
  {
    name: "collections filled from the last index",
    archive: "lms",
    steps: [
      ...evaluator("v", false),
      ...judge("v", [["doGetValue", "cmi.objectives.2.id"]], [["id2", "0"]], [["id2", "0"]]),
      ...judge("v", [["doGetValue", "cmi.objectives.2.score.raw"]], [["75", "0"]], [["75", "0"]]),
      ...judge("v", [["doGetValue", "cmi.objectives.4.success_status"]], [["passed", "0"]], [["failed", "0"]]),
      ...judge("v", [["doGetValue", "cmi.objectives.1.id"]], [["id1", "0"]], [["id1", "0"]]),
      ...judge("v", [["doGetValue", "cmi.objectives.&obj&.score.raw"]], [["80", "0"]], [["80", "0", 3]]),
      ...judge("v", [["doGetValue", "cmi.interactions.1.type"]], [["true-false", "0", "true-false"]], [["true-false", "0"]]),
      ...judge("v", [["doGetValue", "cmi.interactions.2.correct_responses.0.pattern"]], [["true", "0", "true-false"]], [["true", "0"]]),
      ...judge("v", [["doGetValue", "cmi.interactions.0.correct_responses.1.pattern"]], [["false", "0", "true-false"]], [["false", "0"]]),
      ...judge("v", [["doGetValue", "cmi.interactions.0.objectives.0.id"]], [["o1", "0", "true-false"]], [["o1", "0"]]),
      ...judge("v", [["doGetValue", "cmi.interactions.3.learner_response"]], [["true", "0"]], [["true", "0"]]),
      ...judge("v", [["doGetValue", "cmi.interactions.5.description"]], [["d", "0", "fill-in"]], [["d", "0"]]),
      ...judge("v", [["doGetValue", "cmi.objectives.0"]], [["x", "0"]], [["x", "0"]]),
      ...judge("v", [["doGetValue", "cmi.objectives._count"]], [["5", "0"]], [["5", "0"]]),
      ...judge("v", [["doGetValue", "cmi.objectives.1.2"]], [["x", "0"]], [["x", "0"]]),
      ...judge("v", [["doGetValue", "cmi.objectives.7."]], [["x", "0"]], [["x", "0"]]),
      status("v"),
    ],
  },
  {
    name: "objective ids, values in braces, error strings and diagnostics",
    archive: "lms",
    steps: [
      ...evaluator("v", false),
      ...judge("v", [["doGetValue", "cmi.objectives.&obj1&.id"]], [["", "0"]], [["obj1", "0", 2]]),
      ...judge("v", [["doGetValue", "cmi.objectives.&obj1&.id"]], [["", "0"]], [["obj2", "0", 2]]),
      ...judge("v", [["doGetValue", "cmi.objectives.&obj1.id"]], [["", "0"]], [["obj1", "0"]]),
      ...judge("v", [["doGetValue", "cmi.objectives.&obj1&.id"]], [["", "0"]], [[null, "0"]]),
      ...judge("v", [["doGetValue", "cmi.interactions.0.learner_response"]], [["", "0"]], [["{case_matters=true}x", "0"]]),
      ...judge("v", [["doGetValue", "cmi.location"]], [["", "0"]], [["{x", "0"]]),
      ...judge("v", [["doGetValue", "cmi.location._count"]], [["", "0"]], [["{x", "0"]]),
      ...judge("v", [["doGetValue", "cmi.location"]], [["", "0"]], [["", "0"]]),
      ...judge("v", [["doGetValue", "cmi.location"]], [["", "0"]], [[null, "0"]]),
      ...judge("v", [["doGetErrorString", "101"]], [["less255", "0"]], [[LONG, "0"]]),
      ...judge("v", [["doGetErrorString", "101"]], [["less255", "0"]], [[LONGER, "0"]]),
      ...judge("v", [["doGetErrorString", "999"]], [["emptyCS", "0"]], [["", "0"]]),
      ...judge("v", [["doGetErrorString", "999"]], [["emptyCS", "0"]], [["x", "0"]]),
      ...judge("v", [["doGetErrorString", "0"]], [["No Error", "0"]], [["No Error", "0"]]),
      ...judge("v", [["doGetErrorString", "0"]], [["No Error", "0"]], [["no error", "0"]]),
      ...judge("v", [["doGetErrorString", "0"]], [[null, "0"]], [["x", "0"]]),
      ...judge("v", [["doGetErrorString", "0"]], [["less255", "0"]], [[null, "0"]]),
      ...judge("v", [["doGetDiagnostic", "101"]], [["x", "0"]], [[LONG, "0"]]),
      ...judge("v", [["doGetDiagnostic", ""]], [["x", "0"]], [[LONGER, "0"]]),
      ...judge("v", [["doGetDiagnostic", ""]], [["x", "0"]], [[null, "0"]]),
      status("v"),
    ],
  },
  {
    name: "the plain comparison and how the call is named",
    archive: "lms",
    steps: [
      ...evaluator("v", false),
      ...judge("v", [["doSetValue", "cmi.location!here"]], [["true", "0"]], [["true", "0"]]),
      ...judge("v", [["doSetValue", "cmi.location!"]], [["true", "0"]], [["false", "351"]]),
      ...judge("v", [["doSetValue", "cmi.suspend_data!a!b"]], [["true", "0"]], [["true", "0"]]),
      ...judge("v", [["doSetValue", "!"]], [["true", "0"]], [["true", "0"]]),
      ...judge("v", [["doSetValue", "!x"]], [["true", "0"]], [["true", "0"]]),
      ...judge("v", [["doSetValue", "cmi.objectives.&o&.id!o"]], [["true", "0"]], [["true", "0", 4]]),
      ...judge("v", [["doCommit", ""]], [["true", "0"]], [[null, "0"]]),
      ...judge("v", [["doGetValue", "cmi.objectives._count"]], [["", "0"]], [["2", "0"]]),
      ...judge("v", [["doTerminate", ""]], [["true", null]], [["true", "0"]]),
      ...judge("v", [["doTerminate", ""]], [["true", "0"]], [["true", null]]),
      ...judge("v", [["x", ""]], [["true", "0"]], [["true", "0"]]),
      ...judge("v", [["do", ""]], [["true", "0"]], [["true", "0"]]),
      ...judge("v", [[null, ""]], [["true", "0"]], [["true", "0"]]),
      ...judge("v", [["doCommit", null]], [["true", "0"]], [["true", "0"]]),
      status("v"),
    ],
  },
  {
    name: "a logger takes every message",
    archive: "lms",
    steps: [
      ...evaluator("w", true),
      ...judge(
        "w",
        [["doGetValue", "cmi.location"], ["compareObjIds", ""], ["doGetErrorString", "0"], ["doGetDiagnostic", "0"], ["doSetValue", "cmi.exit!suspend"]],
        [["here", "0"], { special: ["a"] }, ["emptyCS", "0"], ["x", "0"], ["true", "0"]],
        [["here", "0"], { special: ["b"] }, ["", "0"], ["", "0"], ["true", "0"]],
      ),
      ...judge("w", [["doGetValue", "cmi.objectives.&x&.id"]], [["", "0"]], [{ failed: "not found" }]),
      ...judge("w", [["doGetValue", "cmi.mode"]], [], []),
      status("w"),
    ],
  },
  {
    // Inputs found missing by the plants (scripts/plants-test-case-evaluator.mjs).
    name: "answers, branches and messages the first inputs left out",
    archive: "lms",
    steps: [
      ...evaluator("v", false),
      ui("v", "Q1", null, null),
      ui("v", "Q1~Q2", "Y~N", "Y~Y"),
      status("v"),
      ...judge("v", [["doGetValue", "cmi.objectives._count"]], [["5", "0"]], [["05", "0"]]),
      ...judge("v", [["doGetValue", "cmi.interactions._count"]], [["x", "0"]], [["x", "0"]]),
      ...judge("v", [["doGetValue", "cmi.objectives.&o&.score.raw"]], [["", "0"]], [["80", "0", 1]]),
      ...judge("v", [["doGetValue", "cmi.nothing_here"]], [["", "0"]], [["a{b", "0"]]),
      ...judge("v", [["doCommit", ""]], [[null, "0"]], [[null, "0"]]),
      ...judge("v", [["doGetErrorString", "0"]], [["No Error", "0"]], [[null, "0"]]),
      ...judge("v", [["doGetErrorStringX", ""]], [[null, "0"]], [["x", "0"]]),
      ...judge("v", [["doSetValue", "cmi.Diagnostic!x"]], [[null, "0"]], [["x", "0"]]),
      ...judge("v", [["compareObjIds", ""]], [{ special: ["a", "b"] }], [{ special: ["a", "a"] }]),
      ...judge("v", [["doGetValue", "cmi.location.{x}"]], [["here", "0"]], [["here", "0"]]),
      ...judge("v", [["doGetValue", "cmi.location.{x}.y"]], [["here", "0"]], [["here", "0"]]),
      ...judge("v", [["doGetValue", "cmi.objectives.0.id"]], [["o0", "0"]], [["o0", "0"]]),
      ...judge("v", [["doGetValue", "cmi.objectives.0.id.{x}"]], [["o0", "0"]], [["o0", "0"]]),
      ...judge("v", [["doGetValue", "cmi.objectives.0.id.{x}.y"]], [["o0", "0"]], [["o0", "0"]]),
      ...judge("v", [["doGetValue", "cmi.objectives.0.score.{x}.raw"]], [["1", "0"]], [["1", "0"]]),
      status("v"),
    ],
  },
  {
    // The evaluator's own data model: each fill shows only when a later element can or cannot be found,
    // so each sequence starts from a fresh evaluator.
    name: "the evaluator's own data model, from fresh evaluators",
    archive: "lms",
    steps: [
      // fill-in patterns: "id0" and "id1" are valid patterns, so pattern 1 can be set after them.
      ...evaluator("a", false),
      ...judge("a", [["doGetValue", "cmi.interactions.0.correct_responses.1.pattern"]], [["abc", "0", "fill-in"]], [["abc", "0"]]),
      ...judge("a", [["doGetValue", "cmi.interactions.0.correct_responses.1.pattern"]], [["abc", "0", "fill-in"]], [["abd", "0"]]),
      // A five-part objective element on an empty model: the ids below it are filled first.
      ...evaluator("b", false),
      ...judge("b", [["doGetValue", "cmi.objectives.1.score.raw"]], [["75", "0"]], [["75", "0"]]),
      ...judge("b", [["doGetValue", "cmi.objectives.3.completion_status"]], [["completed", "0"]], [["completed", "0"]]),
      // An interaction element ending in an index moves the objectives index; objectives then start there.
      ...evaluator("c", false),
      ...judge("c", [["doGetValue", "cmi.interactions.2.correct_responses.1"]], [["x", "0", "fill-in"]], [["x", "0"]]),
      ...judge("c", [["doGetValue", "cmi.objectives.1.score.raw"]], [["75", "0"]], [["75", "0"]]),
      ...judge("c", [["doGetValue", "cmi.interactions.1.correct_responses.0.pattern"]], [["p", "0", "fill-in"]], [["p", "0"]]),
      // Interactions filled from the last interaction index, types reset to the current expected type.
      ...evaluator("d", false),
      ...judge("d", [["doGetValue", "cmi.interactions.1.correct_responses.0.pattern"]], [["true", "0", "true-false"]], [["true", "0"]]),
      ...judge("d", [["doGetValue", "cmi.interactions.2.correct_responses.0.pattern"]], [["abc", "0", "fill-in"]], [["abc", "0"]]),
      ...judge("d", [["doGetValue", "cmi.interactions.0.correct_responses.0.pattern"]], [["true", "0", "true-false"]], [["true", "0"]]),
      ...judge("d", [["doGetValue", "cmi.interactions.1.correct_responses.1.pattern"]], [["false", "0", "true-false"]], [["false", "0"]]),
      ...judge("d", [["doGetValue", "cmi.interactions.0.type"]], [["true-false", "0"]], [["true-false", "0"]]),
      ...judge("d", [["doGetValue", "cmi.interactions.1.id"]], [["id1", "0"]], [["id1", "0"]]),
      ...judge("d", [["doGetValue", "cmi.interactions.2.objectives.1.id"]], [["obj", "0", "fill-in"]], [["obj", "0"]]),
      // Objective ids must be unique: an expected id equal to a filled "idN" elsewhere.
      ...evaluator("e", false),
      ...judge("e", [["doGetValue", "cmi.objectives.2.id"]], [["id0", "0"]], [["id0", "0"]]),
      ...judge("e", [["doGetValue", "cmi.objectives.0.id"]], [["id0", "0"]], [["id0", "0"]]),
      ...judge("e", [["doGetValue", "cmi.objectives.4.id"]], [["x", "0"]], [["x", "0"]]),
      ...judge("e", [["doGetValue", "cmi.objectives.4.score.raw"]], [["9", "0"]], [["9", "0"]]),
      // The value set through the data model before the element is compared.
      ...evaluator("f", false),
      ...judge("f", [["doGetValue", "cmi.comments_from_lms.0._children"]], [["comment,location,timestamp", "0"]], [["comment,location,timestamp", "0"]]),
      ...judge("f", [["doGetValue", "cmi.interactions.0.objectives.2.id"]], [["io", "0", "choice"]], [["io", "0"]]),
      ...judge("f", [["doGetValue", "cmi.interactions.0.objectives.1"]], [["x", "0", "choice"]], [["x", "0"]]),
    ],
  },
  {
    // Second round of plant gaps: the evaluator's own data model, where only a later lookup shows a fill.
    name: "fills shown by a later lookup",
    archive: "lms",
    steps: [
      // An argument token straight after the binding: no element to look up.
      ...evaluator("a", false),
      ...judge("a", [["doGetValue", "cmi.{x}"]], [["x", "0"]], [["x", "0"]]),
      // "_children" inside the '&' pair skips the comments branch and is replaced by the index before the
      // data model is set up; comments_from_lms skips the collection fill, so only setDMElement's own set
      // makes record 0.
      ...evaluator("b", false),
      ...judge("b", [["doGetValue", "cmi.comments_from_lms.&_children&.comment"]], [["hello", "0"]], [["hello", "0", 0]]),
      ...judge("b", [["doGetValue", "cmi.comments_from_lms.&_children&.location"]], [["there", "0"]], [["there", "0", 1]]),
      // An expected id "id1" at index 0; the next fill writes "id1" at index 1.
      ...evaluator("c", false),
      ...judge("c", [["doGetValue", "cmi.objectives.0.id"]], [["id1", "0"]], [["id1", "0"]]),
      ...judge("c", [["doGetValue", "cmi.objectives.1.score.raw"]], [["5", "0"]], [["5", "0"]]),
      ...judge("c", [["doGetValue", "cmi.objectives.2.score.raw"]], [["6", "0"]], [["6", "0"]]),
      // Interaction 2 first, typed true-false; then interaction 1 with a fill-in pattern, which Java does
      // not refill or retype (it fills from the last interaction index, 2).
      ...evaluator("d", false),
      ...judge("d", [["doGetValue", "cmi.interactions.2.objectives.0.id"]], [["o", "0", "true-false"]], [["o", "0"]]),
      ...judge("d", [["doGetValue", "cmi.interactions.1.correct_responses.0.pattern"]], [["abc", "0", "fill-in"]], [["abc", "0"]]),
      ...judge("d", [["doGetValue", "cmi.interactions.0.correct_responses.0.pattern"]], [["true", "0", "true-false"]], [["true", "0"]]),
      ...judge("d", [["doGetValue", "cmi.interactions.3.correct_responses.0.pattern"]], [["abc", "0", "fill-in"]], [["abc", "0"]]),
      ...judge("d", [["doGetValue", "cmi.interactions.2.correct_responses.0.pattern"]], [["xyz", "0", "fill-in"]], [["xyz", "0"]]),
      // A returned value that starts with '{' and matches. With an expected value the regular-get branch above
      // takes these; the brace route needs an empty expected value, so the last two match "" once the
      // delimiter is parsed.
      ...evaluator("e", false),
      ...judge("e", [["doGetValue", "cmi.comments_from_learner.0.comment"]], [["", "0"]], [["{lang=en}", "0"]]),
      ...judge("e", [["doGetValue", "cmi.comments_from_learner.0.comment"]], [["", "0"]], [["{lang=fr}", "0"]]),
      ...judge("e", [["doGetValue", "cmi.location"]], [["{x", "0"]], [["{x", "0"]]),
      ...judge("e", [["doGetValue", "cmi.comments_from_learner.0.comment"]], [["{lang=en}hi", "0"]], [["{lang=en}hi", "0"]]),
      ...judge("e", [["doGetValue", "cmi.comments_from_learner.0.comment"]], [["{lang=en}hi", "0"]], [["{lang=fr}hi", "0"]]),
    ],
  },
];

console.log(JSON.stringify(scenarios, null, 1));
