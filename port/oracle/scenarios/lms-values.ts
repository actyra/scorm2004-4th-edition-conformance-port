/**
 * Call scenarios for Activity, org.adl.testsuite.rte.lms.util.Result and PackageChecker, for
 * oracle/call-oracle.js. FileManager and Initializer are interfaces with no run-time form, so they have no
 * scenarios.
 *
 *   node --experimental-strip-types oracle/scenarios/lms-values.ts > oracle/scenarios/lms-values.json
 *   npm run oracle -- call oracle/scenarios/lms-values.json oracle/golden/lms-values.json
 *
 * Activity and Result run with the LMS test applet's jars ("archive": "lms"); PackageChecker, in
 * adlvalidator.jar, with the default list.
 * - Activity: the defaults ("" and an empty list), the five-argument constructor with text, with nulls and
 *   with a null list (getCommandsKey then throws); its command list read live (the detailed log's message
 *   queue, a LinkedList, grown and shrunk after the Activity was made, a null element included); each
 *   getCommandsKey a fresh iterator. An Iterator is recorded drained, by its items.
 * - Result: each constructor's fields (read with get steps too, since they are package-private), null and ""
 *   arguments, negative and large indexes.
 * - PackageChecker: the packageChecker double (abstract class): the constructor leaves mResult null, check()
 *   is the double's.
 */
import type { Scenario, Step } from "./messages.ts";

const S = "Ljava/lang/String;";
const ACT = "org.adl.testsuite.rte.lms.testcase.Activity";
const RES = "org.adl.testsuite.rte.lms.util.Result";
const DLMC = "org.adl.logging.DetailedLogMessageCollection";
const LM = "org.adl.util.LogMessage";
const LM_DESC = "Lorg/adl/util/LogMessage;";
const ACT5 = `(${S}${S}${S}Ljava/util/List;${S})V`;

const call = (ref: string, method: string, desc: string, args: unknown[] = []): Step => ({ call: ref, method, desc, args });

const scenarios: Scenario[] = [];

// Activity
{
  const all = (a: string): Step[] => [
    call(a, "getName", `()${S}`), call(a, "getUIQuestionsKey", `()${S}`), call(a, "getUIAnswers", `()${S}`),
    call(a, "getCommandsKey", "()Ljava/util/Iterator;"), call(a, "getCurrentUserInstructions", `()${S}`),
  ];
  scenarios.push({
    name: "Activity defaults and the five-argument constructor",
    archive: "lms",
    steps: [
      { new: ACT, desc: "()V", args: [], as: "a" }, ...all("a"),
      { static: DLMC, method: "getInstance", desc: `()L${DLMC.replace(/\./g, "/")};`, args: [], as: "dc" },
      { get: "dc", field: "mMessages", as: "v" },
      { new: LM, desc: `(I${S})V`, args: [0, "cmd.one"], as: "c1" }, call("dc", "addMessage", `(${LM_DESC})V`, [{ ref: "c1" }]),
      call("dc", "addMessage", `(${LM_DESC})V`, [null]),
      { new: ACT, desc: ACT5, args: ["Act 1", "Q.key", "A.key", { ref: "v" }, "Do this"], as: "b" }, ...all("b"),
      { new: ACT, desc: ACT5, args: [null, null, null, { ref: "v" }, null], as: "c" }, ...all("c"),
      { new: ACT, desc: ACT5, args: ["", "", "", null, ""], as: "d" }, ...all("d"), call("d", "getCommandsKey", "()Ljava/util/Iterator;"),
      { get: "a", field: "mCommandsKey" }, { get: "d", field: "mCommandsKey" },
    ],
  });
  // A List an LMS-side class fills: the detailed log's message queue (a LinkedList), grown with addMessage
  // and shrunk with getMessage after the Activity was made.
  const add = (n: number, text: string | null): Step[] => [
    { new: LM, desc: `(I${S})V`, args: [n, text], as: `m${n}` }, call("dc", "addMessage", `(${LM_DESC})V`, [{ ref: `m${n}` }]),
  ];
  scenarios.push({
    name: "Activity reads its command list live",
    archive: "lms",
    steps: [
      { static: DLMC, method: "getInstance", desc: `()L${DLMC.replace(/\./g, "/")};`, args: [], as: "dc" },
      { get: "dc", field: "mMessages", as: "l" },
      ...add(1, "first"),
      { new: ACT, desc: ACT5, args: ["n", "q", "u", { ref: "l" }, "i"], as: "a" },
      call("a", "getCommandsKey", "()Ljava/util/Iterator;"),
      ...add(2, "second"), ...add(3, null),
      call("a", "getCommandsKey", "()Ljava/util/Iterator;"), call("a", "getCommandsKey", "()Ljava/util/Iterator;"),
      call("dc", "getMessage", `()${LM_DESC}`), call("a", "getCommandsKey", "()Ljava/util/Iterator;"),
      { call: "a", method: "getCommandsKey", desc: "()Ljava/util/Iterator;", args: [], as: "i1" },
      { call: "a", method: "getCommandsKey", desc: "()Ljava/util/Iterator;", args: [], as: "i2" }, { same: ["i1", "i2"] },
      call("dc", "getMessage", `()${LM_DESC}`), call("dc", "getMessage", `()${LM_DESC}`), call("a", "getCommandsKey", "()Ljava/util/Iterator;"),
    ],
  });
}

// Result
{
  const all = (r: string): Step[] => [
    call(r, "getValue", `()${S}`), call(r, "getErrorCode", `()${S}`), call(r, "getType", `()${S}`), call(r, "getIndex", "()I"),
    { get: r, field: "mValue" }, { get: r, field: "mErrorCode" }, { get: r, field: "mType" }, { get: r, field: "mIndex" },
  ];
  scenarios.push({
    name: "lms Result constructors",
    archive: "lms",
    steps: [
      { new: RES, desc: "()V", args: [], as: "r0" }, ...all("r0"),
      { new: RES, desc: `(${S}${S})V`, args: ["true", "0"], as: "r1" }, ...all("r1"),
      { new: RES, desc: `(${S}${S})V`, args: [null, null], as: "r2" }, ...all("r2"),
      { new: RES, desc: `(${S}${S}${S})V`, args: ["v", "201", "Initialize"], as: "r3" }, ...all("r3"),
      { new: RES, desc: `(${S}${S}${S})V`, args: ["", "", null], as: "r4" }, ...all("r4"),
      { new: RES, desc: `(${S}${S}I)V`, args: ["x", "403", 7], as: "r5" }, ...all("r5"),
      { new: RES, desc: `(${S}${S}I)V`, args: [null, "", -1], as: "r6" }, ...all("r6"),
      { new: RES, desc: `(${S}${S}I)V`, args: ["", null, 2147483647], as: "r7" }, ...all("r7"),
      { new: RES, desc: `(${S}${S}I)V`, args: ["0", "0", 0], as: "r8" }, ...all("r8"),
    ],
  });
}

// PackageChecker
scenarios.push({
  name: "PackageChecker through a subclass double",
  steps: [
    { double: "packageChecker", as: "p" }, { get: "p", field: "mResult" }, call("p", "check", "()Lorg/adl/validator/util/Result;"),
    { double: "packageChecker", as: "q" }, { same: ["p", "q"] }, { get: "q", field: "mResult" },
  ],
});

process.stdout.write(JSON.stringify(scenarios, null, 1) + "\n");
