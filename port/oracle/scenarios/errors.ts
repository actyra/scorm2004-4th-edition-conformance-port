/**
 * Call scenarios for org.adl.api.ecmascript.APIErrorManager, for oracle/call-oracle.js.
 *
 *   node --experimental-strip-types oracle/scenarios/errors.ts > oracle/scenarios/errors.json
 *   npm run oracle -- call oracle/scenarios/errors.json oracle/golden/errors.json
 *
 * The four tables are private, so they are read back through the public methods: every integer key that
 * appears in either branch of the constructor (and integers that appear in neither) is set as the current
 * code and read through getCurrentErrorCode, getErrorDescription() and the getErrorDiagnostic forms; every
 * string key of the abstract-code map (and strings that are not keys) goes through the one-argument forms
 * and isValidErrorCode. That covers each entry of all four tables in both modes, so the 259 generated put()
 * statements are checked against the class file entry by entry.
 */
import type { Scenario, Step } from "./messages.ts";

const S = "Ljava/lang/String;";
const EM = "org.adl.api.ecmascript.APIErrorManager";

const call = (ref: string, method: string, desc: string, args: unknown[] = []): Step => ({ call: ref, method, desc, args });

/** Every integer key in either branch of the constructor, then integers that are keys in neither. */
const CODES: number[] = [
  0, 101, 102, 103, 104, 111, 112, 113, 122, 123, 132, 133, 142, 143, 201, 301, 351, 391, 401, 402, 403, 404, 405,
  406, 407, 408, 1000, 1001, 1002, 1003, 1004, 1005, 1006, 1007, 1008, 1009, 2000, 9000,
  -1, 1, 5, 100, 202, 203, 999, 1010, 8999, 2147483647, -2147483648,
];

/** Every string key of the abstract-code map in either branch, then strings that are keys in neither. */
const NAMES: (string | null)[] = [
  "0", "101", "102", "103", "104", "111", "112", "113", "122", "123", "132", "133", "142", "143", "201", "202", "203",
  "301", "351", "391", "401", "402", "403", "404", "405", "406", "407", "408",
  null, "", " ", "00", "0 ", " 101", "+101", "1000", "1003", "2000", "9000", "abc", "-1", "General Exception", "١٠١",
];

/** What the no-argument forms report for the current code. */
function currentReads(ref: string): Step[] {
  return [
    call(ref, "getCurrentErrorCode", `()${S}`),
    call(ref, "getErrorDescription", `()${S}`),
    call(ref, "getErrorDiagnostic", `()${S}`),
    call(ref, "getErrorDiagnostic", `(${S})${S}`, [""]),
    call(ref, "getErrorDiagnostic", `(${S})${S}`, [null]),
  ];
}

function modeScenario(mode: number): Scenario {
  const steps: Step[] = [{ new: EM, desc: "(I)V", args: [mode], as: "m" }, ...currentReads("m")];
  for (const c of CODES) steps.push(call("m", "setCurrentErrorCode", "(I)V", [c]), ...currentReads("m"));
  for (const n of NAMES) {
    steps.push(
      call("m", "getErrorDescription", `(${S})${S}`, [n]),
      call("m", "getErrorDiagnostic", `(${S})${S}`, [n]),
      call("m", "isValidErrorCode", `(${S})Z`, [n]),
    );
  }
  steps.push(call("m", "setCurrentErrorCode", "(I)V", [404]), call("m", "clearCurrentErrorCode", "()V"), ...currentReads("m"));
  return { name: `${EM}(${mode})`, steps };
}

/** mCurrentErrorCode is static: a second manager's constructor resets the first's, and a set on one shows on the other. */
function sharedScenario(): Scenario {
  const steps: Step[] = [
    { new: EM, desc: "(I)V", args: [2], as: "a" },
    call("a", "setCurrentErrorCode", "(I)V", [404]),
    ...currentReads("a"),
    { new: EM, desc: "(I)V", args: [1], as: "b" },
    ...currentReads("a"),
    ...currentReads("b"),
    call("b", "setCurrentErrorCode", "(I)V", [112]),
    ...currentReads("a"),
    ...currentReads("b"),
    call("a", "setCurrentErrorCode", "(I)V", [1003]),
    ...currentReads("b"),
    call("b", "clearCurrentErrorCode", "()V"),
    ...currentReads("a"),
  ];
  return { name: `${EM} shared current code`, steps };
}

export const scenarios: Scenario[] = [2, 1, 0, 3, -1].map(modeScenario).concat(sharedScenario());

if (process.argv[1]?.endsWith("errors.ts")) process.stdout.write(JSON.stringify(scenarios) + "\n");
