/**
 * Call scenarios for the content package validator's value classes, for oracle/call-oracle.js:
 * ValidatorMessageWriter, MetadataData, ValidatorResult and org.adl.validator.util.Result.
 *
 *   node --experimental-strip-types oracle/scenarios/cp-values.ts > oracle/scenarios/cp-values.json
 *   npm run oracle -- call oracle/scenarios/cp-values.json oracle/golden/cp-values.json
 *
 * Lists are recorded by their toString (LogMessage and ValidatorMessage print their own text).
 * - ValidatorMessageWriter: both lists start empty; the (int, String) summary message is stored as its bare
 *   text (the type dropped, "~" not split, null kept); LogMessages and null go on either list; nothing
 *   reaches the shared summary or detailed collection (read through their getInstance afterwards).
 * - MetadataData: the defaults ("" and null), each setter with text and null, isInlineMetadata with no
 *   node, a node (the w3cNode double) and the node cleared.
 * - ValidatorResult: the defaults, each flag both ways, the outcome list replaced by a Vector and by null.
 * - Result: the defaults, each flag, the two message lists (null and messages), the checker name, which
 *   messages addPackageCheckerMessage rewrites (a "[" and over 1000 characters) or refuses (null), and
 *   processMessage: no bracket, one, several, nested, empty, exactly 1000 and 1001 characters inside, a
 *   "]" before the "[", no "]", a lone "[", and null.
 */
import type { Scenario, Step } from "./messages.ts";

const S = "Ljava/lang/String;";
const VMW = "org.adl.testsuite.contentpackage.util.logging.ValidatorMessageWriter";
const MD = "org.adl.testsuite.contentpackage.util.validator.MetadataData";
const VR = "org.adl.testsuite.contentpackage.util.validator.ValidatorResult";
const R = "org.adl.validator.util.Result";
const LM = "org.adl.util.LogMessage";
const VM = "org.adl.validator.util.ValidatorMessage";
const LM_DESC = "Lorg/adl/util/LogMessage;";
const VM_DESC = "Lorg/adl/validator/util/ValidatorMessage;";

const call = (ref: string, method: string, desc: string, args: unknown[] = [], as?: string): Step =>
  (as === undefined ? { call: ref, method, desc, args } : { call: ref, method, desc, args, as }) as Step;

const scenarios: Scenario[] = [];

// ValidatorMessageWriter
{
  const sum = (): Step => call("w", "getSummaryLogMessages", "()Ljava/util/List;");
  const det = (): Step => call("w", "getDetailedLogMessages", "()Ljava/util/List;");
  scenarios.push({
    name: "ValidatorMessageWriter keeps its messages",
    steps: [
      { new: VMW, desc: "()V", args: [], as: "w" }, sum(), det(),
      call("w", "addSummaryLogMessage", `(I${S})V`, [1, "plain text"]), sum(),
      call("w", "addSummaryLogMessage", `(I${S})V`, [7, "msg~TEST-1"]), sum(),
      call("w", "addSummaryLogMessage", `(I${S})V`, [0, null]), sum(),
      call("w", "addSummaryLogMessage", `(I${S})V`, [2, ""]), sum(),
      { new: LM, desc: `(I${S})V`, args: [1, "a log message"], as: "m1" },
      { new: LM, desc: `(I${S}${S})V`, args: [3, "with id", "ID-9"], as: "m2" },
      call("w", "addSummaryLogMessage", `(${LM_DESC})V`, [{ ref: "m1" }]), sum(),
      call("w", "addSummaryLogMessage", `(${LM_DESC})V`, [null]), sum(),
      call("w", "addDetailedLogMessage", `(${LM_DESC})V`, [{ ref: "m2" }]), det(),
      call("w", "addDetailedLogMessage", `(${LM_DESC})V`, [null]), det(),
      call("w", "addDetailedLogMessage", `(${LM_DESC})V`, [{ ref: "m1" }]), det(), sum(),
      call("w", "getSummaryLogMessages", "()Ljava/util/List;", [], "l1"), call("w", "getSummaryLogMessages", "()Ljava/util/List;", [], "l2"), { same: ["l1", "l2"] },
      { static: "org.adl.logging.SummaryLogMessageCollection", method: "getInstance", desc: "()Lorg/adl/logging/SummaryLogMessageCollection;", args: [], as: "sc" },
      call("sc", "getSize", "()I"),
      { static: "org.adl.logging.DetailedLogMessageCollection", method: "getInstance", desc: "()Lorg/adl/logging/DetailedLogMessageCollection;", args: [], as: "dc" },
      call("dc", "getSize", "()I"),
    ],
  });
  scenarios.push({
    name: "two ValidatorMessageWriters have their own lists",
    steps: [
      { new: VMW, desc: "()V", args: [], as: "w" }, { new: VMW, desc: "()V", args: [], as: "x" },
      call("w", "addSummaryLogMessage", `(I${S})V`, [1, "only in w"]),
      call("x", "addDetailedLogMessage", `(${LM_DESC})V`, [null]),
      sum(), det(), call("x", "getSummaryLogMessages", "()Ljava/util/List;"), call("x", "getDetailedLogMessages", "()Ljava/util/List;"),
    ],
  });
}

// MetadataData
{
  const all = (): Step[] => [
    call("d", "getApplicationProfileType", `()${S}`), call("d", "getLocation", `()${S}`), call("d", "getIdentifier", `()${S}`),
    call("d", "getRootLOMNode", "()Lorg/w3c/dom/Node;"), call("d", "isInlineMetadata", "()Z"),
  ];
  scenarios.push({
    name: "MetadataData",
    steps: [
      { new: MD, desc: "()V", args: [], as: "d" }, ...all(),
      call("d", "setApplicationProfileType", `(${S})V`, ["adlreg"]), call("d", "setLocation", `(${S})V`, ["meta/md.xml"]),
      call("d", "setIdentifier", `(${S})V`, ["MD-1"]), ...all(),
      { double: "w3cNode", as: "n" }, call("d", "setRootLOMNode", "(Lorg/w3c/dom/Node;)V", [{ ref: "n" }]), ...all(),
      call("d", "getRootLOMNode", "()Lorg/w3c/dom/Node;", [], "n2"), { same: ["n", "n2"] },
      call("d", "setRootLOMNode", "(Lorg/w3c/dom/Node;)V", [null]),
      call("d", "setApplicationProfileType", `(${S})V`, [null]), call("d", "setLocation", `(${S})V`, [null]),
      call("d", "setIdentifier", `(${S})V`, [null]), ...all(),
      call("d", "setLocation", `(${S})V`, [""]), call("d", "setIdentifier", `(${S})V`, [""]), ...all(),
    ],
  });
}

// ValidatorResult
{
  const flags = ["ManifestOutcome", "SubmanifestReferenced", "ExternalFileReferenced", "ExecuteScoTesting"];
  const all = (): Step[] => [...flags.map((f) => call("r", `get${f}`, "()Z")), call("r", "getMetadataOutcomes", "()Ljava/util/List;")];
  scenarios.push({
    name: "ValidatorResult",
    steps: [
      { new: VR, desc: "()V", args: [], as: "r" }, ...all(),
      ...flags.map((f) => call("r", `set${f}`, "(Z)V", [true])), ...all(),
      ...flags.flatMap((f) => [call("r", `set${f}`, "(Z)V", [false]), ...all()]),
      call("r", "setManifestOutcome", "(Z)V", [true]), call("r", "setSubmanifestReferenced", "(Z)V", [true]),
      call("r", "setExecuteScoTesting", "(Z)V", [false]), ...all(),
      { vector: ["a", "b", null], as: "v" }, call("r", "setMetadataOutcomes", "(Ljava/util/List;)V", [{ ref: "v" }]),
      call("r", "getMetadataOutcomes", "()Ljava/util/List;", [], "m"), { same: ["v", "m"] }, ...all(),
      call("r", "setMetadataOutcomes", "(Ljava/util/List;)V", [null]), ...all(),
      { new: VR, desc: "()V", args: [], as: "r2" }, call("r2", "getMetadataOutcomes", "()Ljava/util/List;", [], "m2"),
      call("r", "getMetadataOutcomes", "()Ljava/util/List;"),
    ],
  });
}

// Result
{
  const all = (): Step[] => [
    call("r", "getPackageCheckerName", `()${S}`), call("r", "isPackageCheckerPassed", "()Z"), call("r", "isCheckerSkipped", "()Z"),
    call("r", "isTestStopped", "()Z"), call("r", "getPackageCheckerMessages", "()Ljava/util/List;"), call("r", "getOverallStatusMessage", "()Ljava/util/List;"),
  ];
  scenarios.push({
    name: "Result flags and messages",
    steps: [
      { new: R, desc: "()V", args: [], as: "r" }, ...all(),
      call("r", "setPackageCheckerName", `(${S})V`, ["Manifest Checker"]),
      call("r", "setPackageCheckerPassed", "(Z)V", [false]), ...all(), call("r", "setCheckerSkipped", "(Z)V", [true]), ...all(),
      call("r", "setTestStopped", "(Z)V", [true]), ...all(), call("r", "setCheckerSkipped", "(Z)V", [false]), ...all(),
      call("r", "setCheckerSkipped", "(Z)V", [true]),
      { new: VM, desc: `(I${S})V`, args: [0, "first"], as: "v0" }, { new: VM, desc: `(I${S})V`, args: [2, "second"], as: "v2" },
      { new: VM, desc: `(I${S})V`, args: [9, null], as: "v9" },
      call("r", "addPackageCheckerMessage", `(${VM_DESC})V`, [{ ref: "v0" }]), call("r", "addPackageCheckerMessage", `(${VM_DESC})V`, [null]),
      call("r", "addOverallStatusMessage", `(${VM_DESC})V`, [{ ref: "v2" }]), call("r", "addOverallStatusMessage", `(${VM_DESC})V`, [{ ref: "v9" }]),
      call("r", "addPackageCheckerMessage", `(${VM_DESC})V`, [{ ref: "v2" }]), ...all(),
      call("r", "setPackageCheckerName", `(${S})V`, [null]), call("r", "setPackageCheckerPassed", "(Z)V", [true]),
      call("r", "setCheckerSkipped", "(Z)V", [false]), call("r", "setTestStopped", "(Z)V", [false]), ...all(),
    ],
  });
  // addPackageCheckerMessage: a text with a "[" and over 1000 characters is put through processMessage (a
  // new message); exactly 1000, no "[", or a "[" in a short text is stored as given; a null text and a null
  // message throw, and so does a long text whose "[" has no "]" (at 1001 characters, not at 1000: the
  // 1000-character one is stored without processMessage). addOverallStatusMessage takes them all.
  const long = (inner: string, pad: number): string => "head " + "[" + inner + "]" + " ".repeat(pad);
  const msgs: [string, number, string | null][] = [
    ["l1", 1, long("z".repeat(1001), 0)],
    ["l2", 3, long("short", 1000)],
    ["l3", 0, "[" + "q".repeat(998) + "]"],
    ["l4", 0, "[" + "q".repeat(999) + "]"],
    ["l5", 2, "n".repeat(1500)],
    ["l6", 1, "[open " + "o".repeat(1000)],
    ["l7", 1, null],
    ["l8", 2, "[tiny]"],
    ["l9", 3, "[" + "u".repeat(999)],
    ["l10", 1, "[" + "u".repeat(1000)],
  ];
  const addP = (ref: string | null): Step => call("r", "addPackageCheckerMessage", `(${VM_DESC})V`, [ref === null ? null : { ref }]);
  const addO = (ref: string | null): Step => call("r", "addOverallStatusMessage", `(${VM_DESC})V`, [ref === null ? null : { ref }]);
  scenarios.push({
    name: "Result.addPackageCheckerMessage",
    steps: [
      { new: R, desc: "()V", args: [], as: "r" },
      ...msgs.map(([as, type, text]): Step => ({ new: VM, desc: `(I${S})V`, args: [type, text], as })),
      ...msgs.flatMap(([as]) => [addP(as), call("r", "getPackageCheckerMessages", "()Ljava/util/List;")]),
      addP(null), call("r", "getPackageCheckerMessages", "()Ljava/util/List;"),
      ...msgs.map(([as]) => addO(as)), addO(null), call("r", "getOverallStatusMessage", "()Ljava/util/List;"),
    ],
  });
  const k1000 = "x".repeat(1000);
  const k1001 = "y".repeat(1001);
  const texts: (string | null)[] = [
    "no brackets", "", "[value]", "[]", "a [b] c", "a[b]c[d]e", "[" + k1000 + "]", "[" + k1001 + "]",
    "before [" + k1001 + "] middle [short] after [" + k1000 + "z]", "[[nested]]", "[a]]", "a]b[c", "[abc", "[", "]", "text [", "[a][b", null,
  ];
  scenarios.push({
    name: "Result.processMessage",
    steps: [{ new: R, desc: "()V", args: [], as: "r" }, ...texts.map((t) => call("r", "processMessage", `(${S})${S}`, [t]))],
  });
}

process.stdout.write(JSON.stringify(scenarios, null, 1) + "\n");
