/**
 * Call scenarios for org.adl.testsuite.rte.lms.util.LMSParser, for oracle/call-oracle.js with the LMS test
 * applet's jars ("archive": "lms").
 *
 *   node --experimental-strip-types oracle/scenarios/lms-parser.ts > oracle/scenarios/lms-parser.json
 *   npm run oracle -- call oracle/scenarios/lms-parser.json oracle/golden/lms-parser.json
 *
 * Each parse puts its command keys in a java.util.ArrayList (an Activity's command list is one), hands the
 * list's iterator (an iterate step) and a new Command to LMSParser(Iterator, Command), runs parseCommands,
 * and reads back the Command's two lists, every expected Result (value, error code, type, index) and the
 * parser's mRes / mResSpecial. A key that throws gets a parse of its own, so what was added before the
 * throw is read too.
 * - GET, I and C keys: data model parameters with no "~", with 2 to 7 parts, the INTR form with "!" (the
 *   third Result argument) and without, the a~n~r forms with 4 and 6 parts; middle parts that are keys, not
 *   keys, "es" (text ""), "" and several; too few parts ("GET", "GET->c~", "GET->c~INTR~0~ID!").
 * - SET keys: parameters with 1 to 7 parts, the last part ending in "!", holding "!", lacking it
 *   (substring(0, -1)), "!" alone; both 5-part forms with and without "!"; middle parts; "SET" alone.
 * - T, GLE, GES, GeDi, COI keys, with too few parts; unknown keys, "", "->"; a non-String element.
 * - Learner info (GET keys with LN or LI): no packages, index 0, the API package, another package with and
 *   without an L2 name, a null L2 name, a null package (with an L2 name, so only the package's own
 *   dereference throws).
 * - The no-argument constructor: parseUIKeys over plain keys, "@" with and without ".", a trailing "@",
 *   missing keys, "~" alone, "", null; parseCommands is a NullPointerException; the question array.
 * - A second parse into the same parser, through mIter set again: the Results are appended to.
 */
import type { Scenario, Step } from "./messages.ts";

const P = "org.adl.testsuite.rte.lms.util.LMSParser";
const CMD = "org.adl.testsuite.rte.lms.util.Command";
const SES = "org.adl.testsuite.rte.lms.util.LMSSession";
const S = "Ljava/lang/String;";
const L = "Ljava/util/List;";
const SESD = `L${SES.replace(/\./g, "/")};`;
const CMDD = `L${CMD.replace(/\./g, "/")};`;
const RESULTD = "Lorg/adl/testsuite/rte/lms/util/Result;";

const call = (as: string, method: string, desc: string, args: unknown[] = [], save?: string): Step => (save ? { call: as, method, desc, args, as: save } : { call: as, method, desc, args });

/** Reads result n of the Results the ref holds: the value, error code, type and index. */
const readResult = (rs: string, n: number, tag: string): Step[] => [
  call(rs, "getResult", `(I)${RESULTD}`, [n], `${tag}r${n}`),
  call(`${tag}r${n}`, "getValue", `()${S}`),
  call(`${tag}r${n}`, "getErrorCode", `()${S}`),
  call(`${tag}r${n}`, "getType", `()${S}`),
  call(`${tag}r${n}`, "getIndex", "()I"),
];

/** The Command's lists, the Results (count results read, one more to show there are no others) and mRes / mResSpecial. */
const readBack = (tag: string, count: number, special: number[] = []): Step[] => {
  const steps: Step[] = [
    call(`${tag}c`, "getCommList", `()${L}`),
    call(`${tag}c`, "getParamList", `()${L}`),
    call(`${tag}p`, "getExpectedResults", "()Lorg/adl/testsuite/rte/lms/util/Results;", [], `${tag}rs`),
    call(`${tag}p`, "getCommands", `()${CMDD}`, [], `${tag}cc`),
    { same: [`${tag}cc`, `${tag}c`] },
  ];
  for (let n = 0; n <= count; n++) steps.push(...readResult(`${tag}rs`, n, tag));
  for (const n of special) {
    steps.push(call(`${tag}r${n}`, "getCount", "()I"));
    for (let k = 0; k < 4; k++) steps.push(call(`${tag}r${n}`, "getObj", `(I)${S}`, [k]));
  }
  steps.push({ get: `${tag}p`, field: "mRes" }, { get: `${tag}p`, field: "mResSpecial" });
  return steps;
};

/** A parse of the keys (strings, or refs for a non-String element) with a new Command. */
const parse = (tag: string, keys: unknown[], count: number, special: number[] = []): Step[] => [
  { new: "java.util.ArrayList", desc: "()V", args: [], as: `${tag}l` },
  ...keys.map((k): Step => ({ addTo: `${tag}l`, value: k })),
  { iterate: `${tag}l`, as: `${tag}it` },
  { new: CMD, desc: "()V", args: [], as: `${tag}c` },
  { new: P, desc: `(Ljava/util/Iterator;${CMDD})V`, args: [{ ref: `${tag}it` }, { ref: `${tag}c` }], as: `${tag}p` },
  call(`${tag}p`, "parseCommands", "()V"),
  ...readBack(tag, count, special),
];

const session = (as: string): Step => ({ static: SES, method: "getInstance", desc: `()${SESD}`, args: [], as });

const scenarios: Scenario[] = [
  {
    name: "GET, I and C keys",
    archive: "lms",
    steps: [
      ...parse("a", [
        "I->->true->0",
        "GET->c~V->1.0->0",
        "GET->c~LOC->es->0",
        "GET->c~LOC->->0",
        "GET->c~LOC->comp->incomp->0",
        "GET->c~LOC->nokey->0",
        "GET->c->x->0",
        "GET->c~V",
        "GET->c~INTR~0~ID!WOV->x->0",
        "GET->c~INTR~0~ID->x->0",
        "GET->c~OB~0~S~SCA~RW->1->0",
        "GET->c~OB~0~S~SCA~RW~MX->1->0",
        "GET->a~n~r~rv->true->0",
        "GET->a~n~r~rv~tar~Activity 2->true->0",
        "GET->a~n~rv~x~tar~Act->true->0",
        "GET->c~INTR~0~CR~0!IlSt~P->x->0",
        "GET->c~INTR~0!ivd~ID!WOV->x->0",
        "GET->c~S!t~SCA->x->0",
        "C->->true->0",
      ], 19),
      ...parse("b", ["GET->c~V->1->0", "GET"], 2),
      ...parse("d", ["GET->c~"], 1),
      ...parse("e", ["GET->c~INTR~0~ID!"], 1),
    ],
  },
  {
    name: "SET keys",
    archive: "lms",
    steps: [
      ...parse("a", [
        "SET->c~LOC!->hello->0",
        "SET->c~CS!comp->->0",
        "SET->c~S~SCA!0.5->x->0",
        "SET->c~INTR~0~ID!test->x->0",
        "SET->a~n~r!tar~Activity 2~x->x->0",
        "SET->c~OB~0~S~RW!5->x->0",
        "SET->c~INTR~0~CR~0~P!x->x->0",
        "SET->c->x->0",
        "SET->c~a~b~c~d~e~f->x->0",
        "SET->c~!->x->0",
        "SET->c~LOC!",
        "SET->c~LOC!->a->comp->0",
        "SET->c~LOC!->es->0",
        "SET",
        "SET->c~LOC!t->ivd->ill->es->201",
        "SET->c~INTR~a~ID!WOV->x->0",
      ], 16),
      ...parse("b", ["SET->c~LOC->x->0"], 1),
      ...parse("d", ["SET->a~n~r~x~y->x->0"], 1),
      ...parse("e", ["SET->c~OB~0~S~RW->x->0"], 1),
      ...parse("f", ["SET->c~OB~0~S~RW!->x->0"], 1),
      ...parse("g", ["SET->c~x"], 1),
    ],
  },
  {
    name: "T, GLE, GES, GeDi and COI keys, unknown keys and non-strings",
    archive: "lms",
    steps: [
      ...parse("a", [
        "T->x",
        "T",
        "GLE->->0->0",
        "GLE->1->2->3->4",
        "GES->101->text->0",
        "GeDi->101->d->0",
        "GES->1->2->3->4->5",
        "COI->a,b,c",
        "COI->,a",
        "XYZ->1->2",
        "",
        "get->c~V->1->0",
        "COI->x",
      ], 10, [7, 8, 9]),
      ...parse("b", ["GLE->x->y"], 1),
      ...parse("d", ["GES->101"], 1),
      ...parse("e", ["GES->101->text"], 1),
      ...parse("f", ["COI"], 1),
      ...parse("g", ["COI->"], 1),
      ...parse("h", ["->"], 1),
      ...parse("i", ["T->x", "GLE", "T->y"], 2),
      { new: CMD, desc: "()V", args: [], as: "obj" },
      ...parse("j", ["T->x", { ref: "obj" }, "T->y"], 2),
    ],
  },
  {
    name: "learner info",
    archive: "lms",
    steps: [
      session("s0"),
      ...parse("a", ["GET->c~LN->x->0"], 1),
      call("s0", "setPackagesToRun", "([Ljava/lang/String;)V", [["API", "DMI", null]]),
      ...parse("b", ["GET->c~LI->x->0"], 1),
      call("s0", "getTestCase", `()${S}`),
      call("s0", "setL1Name", `(${S})V`, ["Learner One"]),
      call("s0", "setL1ID", `(${S})V`, ["L1"]),
      call("s0", "setL2Name", `(${S})V`, ["Learner Two"]),
      call("s0", "setL2ID", `(${S})V`, ["L2"]),
      ...parse("d", ["GET->c~LN->x->0", "GET->c~LI->x->0", "GET->c~LOC->x->0", "GET->c~LIx~LN->x->0"], 4),
      call("s0", "getTestCase", `()${S}`),
      ...parse("e", ["GET->c~LN->x->0", "GET->c~LI->x->0"], 2),
      call("s0", "setL2Name", `(${S})V`, [""]),
      ...parse("f", ["GET->c~LN->x->0", "GET->c~LI->x->0"], 2),
      call("s0", "setL2Name", `(${S})V`, [null]),
      ...parse("g", ["GET->c~LI->x->0"], 1),
      call("s0", "getTestCase", `()${S}`),
      call("s0", "setL2Name", `(${S})V`, ["Learner Two again"]),
      ...parse("h", ["GET->c~LN->x->0"], 1),
      call("s0", "resetState", "()V"),
      session("s1"),
      call("s1", "setPackagesToRun", "([Ljava/lang/String;)V", [["DMI"]]),
      call("s1", "getTestCase", `()${S}`),
      call("s1", "setL1Name", `(${S})V`, ["Only One"]),
      ...parse("i", ["GET->c~LN->x->0", "GET->c~LI->x->0"], 2),
    ],
  },
  {
    name: "UI keys and the no-argument constructor",
    archive: "lms",
    steps: [
      { new: P, desc: "()V", args: [], as: "p" },
      call("p", "getCommands", `()${CMDD}`),
      { get: "p", field: "mIter" },
      { get: "p", field: "mRes" },
      { get: "p", field: "mResSpecial" },
      { get: "p", field: "mRess" },
      { get: "p", field: "mUIQuestionArray" },
      call("p", "parseCommands", "()V"),
      call("p", "parseUIKeys", `(${S})${S}`, ["continue.enabled"]),
      call("p", "parseUIKeys", `(${S})${S}`, ["continue.enabled~toc.enabled~click.button"]),
      call("p", "parseUIKeys", `(${S})${S}`, ["toc.enabled@Activity 1.selectable"]),
      call("p", "parseUIKeys", `(${S})${S}`, ["ui.visible@Continue~toc.visible@Activity 3"]),
      call("p", "parseUIKeys", `(${S})${S}`, ["toc.enabled@Act.1.selectable"]),
      call("p", "parseUIKeys", `(${S})${S}`, ["missing.key~previous.disabled"]),
      call("p", "parseUIKeys", `(${S})${S}`, ["x@y@z"]),
      call("p", "parseUIKeys", `(${S})${S}`, ["@x~@x.y"]),
      call("p", "parseUIKeys", `(${S})${S}`, ["toc.visible@"]),
      call("p", "parseUIKeys", `(${S})${S}`, ["a~~b"]),
      { get: "p", field: "mUIQuestionArray", as: "q" },
      { element: "q", index: 0 },
      { element: "q", index: 1 },
      { element: "q", index: 2 },
      call("p", "parseUIKeys", `(${S})${S}`, ["~"]),
      { get: "p", field: "mUIQuestionArray" },
      call("p", "parseUIKeys", `(${S})${S}`, [""]),
      { get: "p", field: "mUIQuestionArray" },
      call("p", "parseUIKeys", `(${S})${S}`, ["toc.visible@Activity 4~ui.visible@"]),
      { get: "p", field: "mUIQuestionArray" },
      call("p", "parseUIKeys", `(${S})${S}`, [null]),
      { get: "p", field: "mUIQuestionArray" },
      call("p", "getCommands", `()${CMDD}`),
      call("p", "getExpectedResults", "()Lorg/adl/testsuite/rte/lms/util/Results;", [], "rs"),
      call("rs", "getResult", `(I)${RESULTD}`, [0]),
    ],
  },
  {
    name: "a second parse into the same parser",
    archive: "lms",
    steps: [
      ...parse("a", ["T->x", "GLE->->1->2"], 2),
      call("ap", "parseCommands", "()V"),
      { new: "java.util.ArrayList", desc: "()V", args: [], as: "l2" },
      { addTo: "l2", value: "GES->1->2->3" },
      { addTo: "l2", value: "COI->q" },
      { iterate: "l2", as: "it2" },
      { set: "ap", field: "mIter", value: { ref: "it2" } },
      call("ap", "parseCommands", "()V"),
      ...readBack("a", 4, [3]),
    ],
  },
];

console.log(JSON.stringify(scenarios, null, 2));
