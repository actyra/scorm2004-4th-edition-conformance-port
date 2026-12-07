/**
 * A test double for the host's command runner (src/java/process.ts setHostExec): what the recording
 * machine's cmd.exe printed for ADL's one command, `cmd.exe /c echo %NAME%`, in the environment the oracle
 * gave the scenario (oracle/run-oracle.ts). It is not part of the port. The goldens are recorded from the
 * real cmd.exe, so a replay that matches them shows this double answers as cmd.exe did for every
 * environment the scenarios use.
 *
 * What cmd.exe does here (Windows 11, recorded):
 * - `echo %NAME%` with NAME unset prints "%NAME%" (cmd leaves an undefined variable as written);
 * - with NAME set, it prints the value; a value that is "on" or "off" (any case, blanks around it) is taken
 *   by echo as a switch and prints nothing;
 * - every line ends "\r\n".
 * - `command.com` does not exist on Windows NT, so it cannot be started (exec throws IOException).
 * Values holding cmd metacharacters (& | < > ^ ") would be parsed by cmd as more commands or redirections;
 * the double refuses them, and the scenarios do not use them.
 * The environment is the oracle's: SCORM4ED_TS10ST_HOME is the test home, which the golden spells
 * "${HOME}" (oracle/normalize.ts), SCORM4ED_CTS10AT_HOME is unset, and a scenario's "env" overrides them.
 */
import type { HostExec } from "../../src/java/process.ts";

export const ORACLE_ENV: Readonly<Record<string, string | null>> = {
  SCORM4ED_TS10ST_HOME: "${HOME}",
  SCORM4ED_CTS10AT_HOME: null,
};

export function cmdEchoRunner(scenarioEnv: Record<string, string | null> | undefined): HostExec {
  const env = new Map<string, string | null>();
  for (const [k, v] of Object.entries({ ...ORACLE_ENV, ...(scenarioEnv ?? {}) })) env.set(k.toUpperCase(), v);
  return (command) => {
    const m = /^(cmd\.exe|command\.com) \/c echo %([^%]*)%$/.exec(command);
    if (m === null) throw new Error(`cmd-echo double: unexpected command ${JSON.stringify(command)}`);
    if (m[1] === "command.com") return null;
    const name = m[2];
    const value = env.get(name.toUpperCase());
    if (value === undefined && !/^SCORM4ED_/i.test(name) && name !== "null" && name !== "") throw new Error(`cmd-echo double: ${name} is not in the oracle's environment`);
    if (value === null || value === undefined) return { stdout: `%${name}%\r\n` };
    if (/[&|<>^"]/.test(value)) throw new Error(`cmd-echo double: a value with cmd metacharacters is not modeled: ${JSON.stringify(value)}`);
    if (/^\s*(on|off)\s*$/i.test(value)) return { stdout: "" };
    return { stdout: `${value}\r\n` };
  };
}
