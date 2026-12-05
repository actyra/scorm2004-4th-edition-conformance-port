/**
 * Call scenarios for MessageFormatter, XMLMessageFormatter and ComplianceLabel, for oracle/call-oracle.js.
 *
 *   node --experimental-strip-types oracle/scenarios/formatter.ts > oracle/scenarios/formatter.json
 *   npm run oracle -- call oracle/scenarios/formatter.json oracle/golden/formatter.json
 *
 * MessageFormatter is abstract, so its two methods are driven through an XMLMessageFormatter, directly
 * (both are protected; the harness calls them by reflection) and through formatMessage. Every step also
 * records the java.util.logging records it makes: formatMessage logs "entering" and "exiting" on the
 * org.adl.util.debug.testsuite logger, which the oracle captures at Level.ALL.
 *
 * replace(s, "", r) never returns in Java (an empty target matches at every position), so no step passes
 * an empty target.
 */
import type { Scenario, Step } from "./messages.ts";

const S = "Ljava/lang/String;";
const XF = "org.adl.logging.XMLMessageFormatter";
const LM = "org.adl.util.LogMessage";
const CL = "org.adl.testsuite.util.ComplianceLabel";
const L = (c: string): string => `L${c.replace(/\./g, "/")};`;

const ref = (r: string): { ref: string } => ({ ref: r });
const call = (r: string, method: string, desc: string, args: unknown[] = [], as?: string): Step =>
  as === undefined ? { call: r, method, desc, args } : { call: r, method, desc, args, as };
const stat = (cls: string, method: string, desc: string, args: unknown[] = []): Step => ({ static: cls, method, desc, args });
const mk = (cls: string, desc: string, args: unknown[], as: string): Step => ({ new: cls, desc, args, as });

let seq = 0;
const fresh = (p: string): string => `${p}${seq++}`;

/** Texts for every message type: plain, each escaped character, entities, &nbsp;, paths, regex specials. */
const TEXTS: (string | null)[] = [
  "plain text",
  "",
  "a&b\"c<d>e[f]g'h\\i",
  "&lt;HR&gt;",
  "&lt;HR&gt; ",
  "&amp;already",
  "x&nbsp;y&nbsp;&nbsp;z",
  "&nbsp;",
  "C:\\dir\\sub\\sco_1.htm",
  "noSeparator.htm",
  "trailing\\",
  "a/b/c.xml",
  "$1 and \\0 p1 p2 {0}",
  "\u00e9\u00e8 \ud83d\ude00",
];

function formatAll(types: number[], ids: (string | null)[]): Step[] {
  const steps: Step[] = [];
  for (const type of types) {
    for (const text of TEXTS) {
      for (const id of ids) {
        const m = fresh("m");
        steps.push(id === null ? mk(LM, `(I${S})V`, [type, text], m) : mk(LM, `(I${S}${S})V`, [type, text, id], m));
        steps.push(call("f", "formatMessage", `(${L(LM)})${S}`, [ref(m)]));
      }
    }
  }
  return steps;
}

const ALL_TYPES = Array.from({ length: 27 }, (_, i) => i);

function xmlFormatter(): Scenario {
  const steps: Step[] = [mk(XF, "()V", [], "f"), ...formatAll(ALL_TYPES, [null, "TEST-7"])];
  return { name: "XMLMessageFormatter.formatMessage, every type", steps };
}

function xmlFormatterEdges(): Scenario {
  const steps: Step[] = [mk(XF, "()V", [], "f"), ...formatAll([-1, 27, 100, -2147483648], [null])];
  // A null text (replaceAll on null), a null LogMessage, and a second formatter sharing the logger.
  for (const type of [2, 10, 18, 23]) {
    const m = fresh("m");
    steps.push(mk(LM, `(I${S})V`, [type, null], m), call("f", "formatMessage", `(${L(LM)})${S}`, [ref(m)]));
  }
  steps.push(call("f", "formatMessage", `(${L(LM)})${S}`, [null]));
  steps.push(mk(XF, "()V", [], "g"), mk(LM, `(I${S}${S})V`, [17, "x\\y.htm", "id"], "mm"), call("g", "formatMessage", `(${L(LM)})${S}`, [ref("mm")]));
  return { name: "XMLMessageFormatter.formatMessage, types outside the table and nulls", steps };
}

function baseMethods(): Scenario {
  const steps: Step[] = [mk(XF, "()V", [], "f")];
  const texts: (string | null)[] = [
    ...TEXTS, null, "&", "&&", "\"\"", "<>", "><", "[]", "'", "\\", "&lt;HR&gt;&", "&LT;HR&GT;", "& \" < > [ ] ' \\",
  ];
  for (const t of texts) steps.push(call("f", "formatMessageText", `(${S})${S}`, [t]));
  const cases: [string | null, string | null, string | null][] = [
    ["aaa", "a", "b"],
    ["aaa", "a", "aa"],
    ["aaa", "aa", "a"],
    ["abcabc", "bc", "&amp;"],
    ["abc", "x", "y"],
    ["", "x", "y"],
    ["aXa", "a", ""],
    ["xyz", "xyz", ""],
    ["aba", "a", null],
    ["bbb", "a", null],
    [null, "a", "b"],
    ["abc", null, "b"],
    ["a.b.c", ".", "\\"],
    ["$a$", "$", "$$"],
  ];
  for (const [s, t, r] of cases) steps.push(call("f", "replace", `(${S}${S}${S})${S}`, [s, t, r]));
  return { name: "MessageFormatter.formatMessageText and replace", steps };
}

function complianceLabel(): Scenario {
  const steps: Step[] = [];
  const names = ["NONCOMPLIANT", "LMSRTE1", "LMSRTE0", "LMSCAM1", "LMSCAM0", "LMSSN1", "LMSSN0", "SCORTE1", "SCORTE0", "MDXML1", "MDXML0",
    "MANIFEST1", "MANIFEST0", "ADLCP1", "ADLCP0", "CPCAM1", "CPCAM0", "CPRTE1", "CPRTE0", "SCORM2004"];
  for (const n of names) steps.push({ get: CL, field: n });
  const numbers = [-2147483648, -1, ...Array.from({ length: 21 }, (_, i) => i), 2147483647];
  for (const n of numbers) steps.push(stat(CL, "getComplianceLabel", `(I)${S}`, [n]));
  for (const n of numbers) for (const what of ["LMS", null, ""]) steps.push(stat(CL, "getComplianceText", `(I${S})${S}`, [n, what]));
  steps.push(stat(CL, "getCertificationStatement", `()${S}`), mk(CL, "()V", [], "c"));
  return { name: "ComplianceLabel", steps };
}

export function buildScenarios(): Scenario[] {
  seq = 0;
  return [xmlFormatter(), xmlFormatterEdges(), baseMethods(), complianceLabel()];
}

if (process.argv[1]?.replace(/\\/g, "/").endsWith("oracle/scenarios/formatter.ts")) {
  process.stdout.write(JSON.stringify(buildScenarios()) + "\n");
}
