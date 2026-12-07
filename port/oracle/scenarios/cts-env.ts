/**
 * Call scenarios for the suite's two environment-variable lookups, org.adl.testsuite.util.CTSEnvironmentVariable
 * and org.adl.util.EnvironmentVariable, for oracle/call-oracle.js.
 *
 *   node --experimental-strip-types oracle/scenarios/cts-env.ts > oracle/scenarios/cts-env.json
 *   npm run oracle -- call oracle/scenarios/cts-env.json oracle/golden/cts-env.json
 *
 * Both run `cmd.exe /c echo %NAME%` through Runtime.exec, so the golden is recorded from the real cmd.exe in
 * the environment run-oracle.ts gives each scenario's JVM: by default SCORM4ED_TS10ST_HOME is the test home
 * and SCORM4ED_CTS10AT_HOME is unset; a scenario's env changes them. Only names the oracle pins are asked
 * for (and "null" and "", which no Windows environment defines), so nothing depends on the recording
 * machine's own variables. Every scenario gives osName, so nothing depends on its Windows version either.
 * - The name getter, with AuditorIndicator.ON false and true.
 * - The cached lookup: set, unset (returned as ""), a value starting with "%", a value echo takes as a
 *   switch ("off", "ON": nothing printed, so readLine gives null and startsWith throws), a path with
 *   spaces; with ON false and true, and ON changed after the first read (the cache keeps the first).
 * - os.name Windows 95, 98, Me (any case: equalsIgnoreCase): command.com cannot be started on Windows NT,
 *   so exec throws IOException; the message is printed and nothing is cached, so a second call prints
 *   again. Near misses ("Windows 95 ", "Windows XP") use cmd.exe. os.name cleared: NullPointerException.
 * - The private getValue and EnvironmentVariable.getValue directly: names in other cases (the Windows
 *   environment is case-insensitive), an unset name, null, "".
 * The static fields are read after every lookup (get steps), since the cache flag is only seen by its effect
 * on a later call otherwise.
 */
import type { Scenario, Step } from "./messages.ts";

const CTS = "org.adl.testsuite.util.CTSEnvironmentVariable";
const EV = "org.adl.util.EnvironmentVariable";
const AUD = "org.adl.testsuite.util.AuditorIndicator";
const S = "Ljava/lang/String;";
const ST = "SCORM4ED_TS10ST_HOME";
const AT = "SCORM4ED_CTS10AT_HOME";

const stat = (cls: string, method: string, desc: string, args: unknown[] = []): Step => ({ static: cls, method, desc, args });
const fields = (): Step[] => ["dataAlreadyLookedUp", "mEnvironmentVariable", "ST_ENV", "AT_ENV"].map((field) => ({ get: CTS, field }));
const setOn = (v: boolean): Step => ({ set: AUD, field: "ON", value: v });
const name = (): Step => stat(CTS, "getCTSEnvironmentVarName", `()${S}`);
const lookup = (): Step[] => [stat(CTS, "getCTSEnvironmentVariable", `()${S}`), ...fields()];
const ctsValue = (n: string | null): Step[] => [stat(CTS, "getValue", `(${S})${S}`, [n]), ...fields()];
const evValue = (n: string | null): Step => stat(EV, "getValue", `(${S})${S}`, [n]);
const ctors: Step[] = [{ new: CTS, desc: "()V", args: [], as: "c" }, { new: EV, desc: "()V", args: [], as: "e" }];

const WIN = "Windows 11";
const NAMES: (string | null)[] = [ST, ST.toLowerCase(), "Scorm4ed_Ts10st_Home", AT, "SCORM4ED_NOT_SET_ANYWHERE", "null", null, ""];

const scenarios: Scenario[] = [];
const add = (sc: Scenario): void => {
  scenarios.push(sc);
};

// The name getter; the constructors.
add({ name: "names and constructors", osName: WIN, steps: [...ctors, ...fields(), name(), setOn(true), name(), setOn(false), name(), ...fields()] });

// The cached lookup, in each environment, with ON false then true and true then false.
const ENVS: [string, Record<string, string | null> | undefined][] = [
  ["the oracle's environment (ST the test home, AT unset)", undefined],
  ["ST unset", { [ST]: null }],
  ["ST a path with spaces, AT set", { [ST]: "C:\\Program Files\\ADL\\SCORM Test Suite", [AT]: "D:\\Auditor Home\\CTS" }],
  ["ST starting with %", { [ST]: "%not-expanded", [AT]: "%" }],
  ["ST off, AT ON (echo switches)", { [ST]: "off", [AT]: "ON" }],
];
for (const [label, env] of ENVS) {
  add({ name: `lookup, ON false then true: ${label}`, osName: WIN, env, steps: [...fields(), ...lookup(), ...lookup(), setOn(true), ...lookup()] });
  add({ name: `lookup, ON true then false: ${label}`, osName: WIN, env, steps: [setOn(true), ...lookup(), ...lookup(), setOn(false), ...lookup()] });
  add({ name: `getValue for each name: ${label}`, osName: WIN, env, steps: NAMES.flatMap((n) => [...ctsValue(n), evValue(n), evValue(n)]) });
}

// os.name: the three that pick command.com, in other cases, and near misses.
for (const os of ["Windows 95", "Windows 98", "Windows Me", "WINDOWS 95", "windows 98", "wINDOWS mE", "Windows 95 ", "Windows XP", "Windows 10", "Linux"]) {
  add({ name: `os.name ${JSON.stringify(os)}`, osName: os, steps: [...lookup(), ...lookup(), setOn(true), ...lookup(), ...ctsValue(AT), evValue(ST), evValue(null)] });
}

// os.name cleared (System.clearProperty): equalsIgnoreCase on null throws NullPointerException before any
// command runs; neither handler catches it, and nothing is cached.
add({ name: "os.name cleared", osName: null, steps: [...lookup(), ...lookup(), ...ctsValue(ST), evValue(ST), evValue(null)] });

process.stdout.write(JSON.stringify(scenarios) + "\n");
