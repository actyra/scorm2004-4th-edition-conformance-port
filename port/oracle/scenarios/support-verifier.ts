/**
 * Call scenarios for org.adl.util.support.SupportVerifier (with its PrivilegedGetSP) and org.adl.util.MessageBox,
 * for oracle/call-oracle.js.
 *
 *   node --experimental-strip-types oracle/scenarios/support-verifier.ts > oracle/scenarios/support-verifier.json
 *   npm run oracle -- call oracle/scenarios/support-verifier.json oracle/golden/support-verifier.json
 *
 * The dialogs MessageBox shows and its System.exit are recorded by the oracle's stub in their place
 * (oracle/stubs/portoracle/Dialogs.java), read with dialogCalls steps. Every scenario pins what it reads of
 * the machine: os.name (osName), java.version and sun.os.patch.level (props), so nothing depends on the
 * recording machine's Windows or Java version.
 * - MessageBox: the private constructor; each kind (SEVERE ends with the exit, which no handler catches, so
 *   the step throws and its ref stays unset), an unknown kind (printed, nothing shown), null text and title;
 *   the four box methods called directly.
 * - verifyJRESupportBoolean(String) over version strings at each edge of its rules: one piece, the 1.4 and
 *   1.5 cut-offs on each side, no third piece, "_" pieces (a trailing "_" reads past the split's array),
 *   empty pieces, a trailing ".", signs, non-digits; and with null and "", which read java.version.
 * - verifyJRESupportBoolean() and getCurrentJRE with java.version set to supported and unsupported
 *   versions, "", and unset (NullPointerException).
 * - verifyOSSupportBoolean and getCurrentOS: the three unsupported names in other cases, near misses, os.name
 *   unset; the patch level with and without "Service Pack" (case-sensitive), twice, unset.
 * - PrivilegedGetSP directly: a set key, an unset one, and null (System.getProperty's NullPointerException,
 *   caught and printed: run() gives null).
 * - verifyEnvironmentVariable: a set variable (no box), an unset one, one whose value starts with "%" (both
 *   ""), null (the variable "null"), "" ; each followed by dialogCalls.
 */
import type { Scenario, Step } from "./messages.ts";

const SV = "org.adl.util.support.SupportVerifier";
const SP = "org.adl.util.support.SupportVerifier$PrivilegedGetSP";
const MB = "org.adl.util.MessageBox";
const S = "Ljava/lang/String;";
const ST = "SCORM4ED_TS10ST_HOME";
const AT = "SCORM4ED_CTS10AT_HOME";
/** The os.name the scenarios that do not test it give: the Windows the original supported and the host reports. */
const XP = "Windows XP";
const PROPS = { "java.version": "1.8.0_491", "sun.os.patch.level": "Service Pack 3" };

const dialogs: Step = { dialogCalls: true };
const sv: Step = { new: SV, desc: "()V", args: [], as: "sv" };
const call = (method: string, desc: string, args: unknown[] = [], as?: string): Step => ({ call: "sv", method, desc, args, ...(as !== undefined ? { as } : {}) });
const jre = (v: string | null): Step => call("verifyJRESupportBoolean", `(${S})Z`, [v]);

const scenarios: Scenario[] = [];
const add = (sc: Scenario): void => {
  scenarios.push(sc);
};

// MessageBox: each kind, then what it showed.
const box = (kind: number, text: string | null, title: string | null, as: string): Step[] => [{ new: MB, desc: `(I${S}${S})V`, args: [kind, text, title], as }, dialogs];
add({
  name: "MessageBox: each kind",
  osName: XP,
  props: PROPS,
  steps: [
    { new: MB, desc: "()V", args: [], as: "m0" },
    dialogs,
    ...box(1, "An error.", "Error title", "m1"),
    ...box(2, "A warning.", "Warning title", "m2"),
    ...box(3, "Some information.", "Info title", "m3"),
    ...box(4, "Not shown.", "Unknown kind", "m4"),
    ...box(-1, "Not shown either.", "Negative kind", "m5"),
    ...box(1, null, null, "m6"),
    ...box(3, "", "", "m7"),
    ...box(0, "Severe: the JVM ends.", "Severe title", "m8"),
    // m8 was never made (the exit threw): a call on it is not run.
    { call: "m8", method: "infoBox", desc: `(${S}${S})V`, args: ["after", "after"] },
    dialogs,
  ],
});
add({
  name: "MessageBox: the box methods called directly",
  osName: XP,
  props: PROPS,
  steps: [
    { new: MB, desc: "()V", args: [], as: "m" },
    { call: "m", method: "infoBox", desc: `(${S}${S})V`, args: ["i", "it"] },
    { call: "m", method: "warningBox", desc: `(${S}${S})V`, args: ["w", null] },
    { call: "m", method: "errorBox", desc: `(${S}${S})V`, args: [null, "et"] },
    dialogs,
    { call: "m", method: "severeBox", desc: `(${S}${S})V`, args: ["s", "st"] },
    dialogs,
    { call: "m", method: "severeBox", desc: `(${S}${S})V`, args: [null, null] },
    { call: "m", method: "infoBox", desc: `(${S}${S})V`, args: ["still here", "the object is"] },
    dialogs,
  ],
});

// verifyJRESupportBoolean(String) over the version strings.
const VERSIONS: (string | null)[] = [
  "1", "2", "0", "10", "-1", "+2", "a", " 1",
  "0.9", "2.0", "1.0", "1.1", "1.2", "1.3", "1.3.1_20", "1.6", "1.6.0", "1.7.0_80", "1.8.0_491", "1.10", "1.04.2_13", "1.+5.0_10",
  "1.4", "1.4.2", "1.4.3", "1.4.1_99", "1.4.2_12", "1.4.2_13", "1.4.2_14", "1.4.10", "1.4.3_01", "1.4.2.5", "1.4.2_13_b", "1.4.2_", "1.4.2__13",
  "1.5", "1.5.0", "1.5.1", "1.5.0_09", "1.5.0_10", "1.5.0_11", "1.5.0_", "1.5._1", "1.5.0_10-ea", "1.5.-1_99", "1.5.1_00",
  "1.", "1..5", ".5", ".", "..", "1.x", "x.5", "1.5.x", "1.5.0_x",
  "", null,
];
add({ name: "verifyJRESupportBoolean(String)", osName: XP, props: PROPS, steps: [sv, ...VERSIONS.map(jre), call("getCurrentJRE", `()${S}`)] });

// The no-argument check and the version getter, with java.version set to each kind of value and unset.
for (const v of ["1.8.0_491", "1.4.2_12", "1.5.0_10", "1.3.1", "", "1.", null]) {
  add({
    name: `java.version ${JSON.stringify(v)}`,
    osName: XP,
    props: { ...PROPS, "java.version": v },
    steps: [sv, call("verifyJRESupportBoolean", "()Z"), jre(null), jre(""), jre("1.6.0"), call("getCurrentJRE", `()${S}`)],
  });
}

// os.name and the patch level.
const osSteps = (): Step[] => [sv, call("verifyOSSupportBoolean", "()Z"), call("getCurrentOS", `()${S}`), call("getCurrentOS", `()${S}`)];
for (const os of ["Windows 95", "Windows 98", "Windows NT", "WINDOWS 95", "windows nt", "wINDOWS 98", "Windows NT ", "Windows Me", "Windows 2000", "Windows XP", "Windows 11", "Linux", ""]) {
  add({ name: `os.name ${JSON.stringify(os)}`, osName: os, props: PROPS, steps: osSteps() });
}
add({ name: "os.name unset", osName: null, props: PROPS, steps: osSteps() });
for (const level of ["Service Pack 3", "", "Service Pack 2 Service Pack 1", "service pack 1", "Service  Pack 1", "Service Pack", "SP2", "Dodatek Service Pack 3", "$1 Service Pack \\1", null]) {
  add({ name: `sun.os.patch.level ${JSON.stringify(level)}`, osName: XP, props: { ...PROPS, "sun.os.patch.level": level }, steps: osSteps() });
}

// PrivilegedGetSP directly.
const sp = (key: string | null, as: string): Step[] => [
  { new: SP, desc: `(L${SV.replace(/\./g, "/")};${S})V`, args: [{ ref: "sv" }, key], as },
  { get: as, field: "mSPKey" },
  { get: as, field: "mSPValue" },
  { call: as, method: "run", desc: "()Ljava/lang/Object;", args: [] },
  { get: as, field: "mSPValue" },
  { call: as, method: "run", desc: "()Ljava/lang/Object;", args: [] },
];
add({ name: "PrivilegedGetSP", osName: XP, props: PROPS, steps: [sv, ...sp("sun.os.patch.level", "a"), ...sp("java.version", "b"), ...sp("portoracle.unset.property", "c"), ...sp(null, "d"), ...sp("", "e")] });

// verifyEnvironmentVariable: what EnvironmentVariable gives decides whether a box is shown.
const envSteps = (): Step[] => [sv, ...[ST, AT, ST.toLowerCase(), null, "", "SCORM4ED_NOT_SET_ANYWHERE"].flatMap((n) => [call("verifyEnvironmentVariable", `(${S})V`, [n]), dialogs])];
add({ name: "verifyEnvironmentVariable: the oracle's environment (ST the test home, AT unset)", osName: XP, props: PROPS, steps: envSteps() });
add({ name: "verifyEnvironmentVariable: ST starting with %, AT set", osName: XP, props: PROPS, env: { [ST]: "%not-expanded", [AT]: "D:\\Auditor Home\\CTS" }, steps: envSteps() });
add({ name: "verifyEnvironmentVariable: os.name Windows 98 (command.com cannot start)", osName: "Windows 98", props: PROPS, steps: envSteps() });

process.stdout.write(JSON.stringify(scenarios) + "\n");
