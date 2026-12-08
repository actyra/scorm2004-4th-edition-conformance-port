/**
 * Call scenarios for the log formatters that read the test home: org.adl.logging.HTMLMessageFormatter and
 * org.adl.logging.XMLLogMessageProcessor, for oracle/call-oracle.js.
 *
 *   node --experimental-strip-types oracle/scenarios/log-formatters.ts > oracle/scenarios/log-formatters.json
 *   npm run oracle -- call oracle/scenarios/log-formatters.json oracle/golden/log-formatters.json
 *
 * Both read the test home through CTSEnvironmentVariable (cmd.exe, oracle/scenarios/cts-env.ts), so every
 * scenario gives osName, and the environments vary the home: the oracle's (the test home, "${HOME}" in the
 * golden), one holding characters formatMessageText escapes ("[", "]", "'"), and the home unset (""), each
 * also with AuditorIndicator.ON (the auditor's variable, unset). The java.util.logging records are compared
 * too (entering, exiting, and finest with the source the JDK infers).
 * - HTMLMessageFormatter: every message type 0..27 and two outside, each with texts that take each arm of
 *   the escape test ("file:///", twenty "*", "<br", "<BR", "<HR", "<hr", "&nbsp;") and of type 0's "\\"
 *   test and the default's "HR" test, "" and null; then type 24 with the suite's log names
 *   (LogFileGenerator: "<stamp>-<test>_DetailedLog.xml") for each test ID shape, and other names whose
 *   pieces are regexes in the port's subset; a null LogMessage.
 * - XMLLogMessageProcessor: the constructor with "Summary", other names and null; prepareFile and endFile;
 *   every type once; the three link types repeated and interleaved (the heading goes out once per type);
 *   messages with a test ID; a null LogMessage. The private fields are read after each call.
 * Stamps are written "2009-04-07_12-30-451" (dashes): a real "yyyy-MM-dd_kk.mm.ssS" stamp would be rewritten
 * to "${TS}" in the golden (oracle/normalize.ts), which the replay's output is not.
 */
import type { Scenario, Step } from "./messages.ts";

const HTML = "org.adl.logging.HTMLMessageFormatter";
const XLP = "org.adl.logging.XMLLogMessageProcessor";
const LM = "org.adl.util.LogMessage";
const AUD = "org.adl.testsuite.util.AuditorIndicator";
const S = "Ljava/lang/String;";
const LMD = "Lorg/adl/util/LogMessage;";
const WIN = "Windows 11";

let seq = 0;
const fresh = (p: string): string => `${p}${seq++}`;
const ref = (r: string): { ref: string } => ({ ref: r });

/** A LogMessage (type, text) or (type, text, test ID), then the formatter's formatMessage on it. */
function format(f: string, type: number, text: string | null, testId?: string | null): Step[] {
  const m = fresh("m");
  const mk: Step = testId === undefined
    ? { new: LM, desc: `(I${S})V`, args: [type, text], as: m }
    : { new: LM, desc: `(I${S}${S})V`, args: [type, text, testId], as: m };
  return [mk, { call: f, method: "formatMessage", desc: `(${LMD})${S}`, args: [ref(m)] }];
}

const HTML_FIELDS = ["mWarnStr", "mErrorStr", "mADLHome", "mInfoIcon", "mWarningIcon", "mPassedIcon", "mFailedIcon", "mTerminateIcon", "mCompIcon"];
const XLP_FIELDS = ["mMDLinkFound", "mSCOLinkFound", "mLMSLinkFound", "mRtnMsg", "mStylesheet", "mXMLHeader"];
const fields = (r: string, names: string[]): Step[] => names.map((field) => ({ get: r, field }));

const TEXTS: (string | null)[] = [
  "plain text",
  "a & b < c > \"q\" 'x' [y]",
  "C:\\dir\\\\file and C:\\one",
  "file:///C:/x & <y>",
  "******************** & <z>",
  "line<br>& next",
  "line<BR>&",
  "<HR> & x",
  "<hr> & x",
  "a&nbsp;b <c>",
  "HR inside & <it>",
  "HREF",
  "&lt;HR&gt;",
  "",
  null,
];
const TYPES = [...Array.from({ length: 28 }, (_, i) => i), -1, 99];

const LOG_NAMES = [
  "C:\\TS\\logs\\2009-04-07_12-30-451-CM-01_DetailedLog.xml",
  "C:\\TS\\logs\\2009-04-07_12-30-451-API_DetailedLog.xml",
  "C:\\TS\\logs\\2009-04-07_12-30-451-DDMa_DetailedLog.xml",
  "C:\\TS\\logs\\2009-04-07_12-30-451-T-01a_DetailedLog.xml",
  "C:\\TS\\logs\\2009-04-07_12-30-451-SX-24ab_SummaryLog.xml",
  "C:/TS/logs/2009-04-07_12-30-451-OB-40_DetailedLog.xml",
  "\\\\server\\share\\x-DMB_DetailedLog.xml",
  "file:///C:/TS/logs/x-RU-48c_DetailedLog.xml",
  "x.xml",
  "axml-CO-01.xml",
  "a+b_CT-07.xml",
  "AB-12abc",
  "CM-01aCO-02",
  "C:\\TS\\logs\\",
  "",
];

const scenarios: Scenario[] = [];
const ENVS: [string, Record<string, string | null> | undefined][] = [
  ["the oracle's home", undefined],
  ["a home with [ ] and '", { SCORM4ED_TS10ST_HOME: "C:\\Users\\ADL [v1]'s home\\TS" }],
  ["the home unset", { SCORM4ED_TS10ST_HOME: null }],
];

for (const [label, env] of ENVS) {
  for (const auditor of [false, true]) {
    const pre: Step[] = auditor ? [{ set: AUD, field: "ON", value: true }] : [];
    const tag = `${label}${auditor ? ", AuditorIndicator.ON" : ""}`;

    // HTMLMessageFormatter: every type with every text.
    {
      const f = fresh("h");
      const steps: Step[] = [...pre, { new: HTML, desc: "()V", args: [], as: f }, ...fields(f, HTML_FIELDS)];
      if (!auditor) for (const t of TYPES) for (const x of TEXTS) steps.push(...format(f, t, x));
      else for (const t of [0, 1, 24]) steps.push(...format(f, t, "C:\\a\\b-CM-01_DetailedLog.xml"));
      scenarios.push({ name: `HTMLMessageFormatter, every type and text: ${tag}`, osName: WIN, env, steps });
    }

    // XMLLogMessageProcessor: the constructor's names, the file ends, every type, the link headings.
    {
      const steps: Step[] = [...pre];
      for (const name of ["Summary", "Detailed", "summary", "", " Summary"]) {
        const p = fresh("x");
        steps.push({ new: XLP, desc: `(${S})V`, args: [name], as: p }, ...fields(p, XLP_FIELDS),
          { call: p, method: "prepareFile", desc: `()${S}`, args: [] }, { call: p, method: "endFile", desc: `()${S}`, args: [] });
      }
      steps.push({ new: XLP, desc: `(${S})V`, args: [null], as: fresh("x") });
      const p = fresh("x");
      steps.push({ new: XLP, desc: `(${S})V`, args: ["Summary"], as: p });
      if (!auditor) {
        for (const t of [...TYPES.filter((n) => n < 27 && n >= 0 && ![6, 7, 8].includes(n))]) steps.push(...format(p, t, "text & <" + t + ">", "TC-" + t), ...fields(p, XLP_FIELDS));
        for (const t of [18, 18, 17, 24, 17, 24, 18, 24]) steps.push(...format(p, t, "C:\\TS\\logs\\x-CM-01_DetailedLog.xml"), ...fields(p, XLP_FIELDS));
      } else {
        for (const t of [24, 24, 0]) steps.push(...format(p, t, "C:\\TS\\logs\\x-CM-01_DetailedLog.xml"), ...fields(p, XLP_FIELDS));
      }
      scenarios.push({ name: `XMLLogMessageProcessor: ${tag}`, osName: WIN, env, steps });
    }
  }
}

// Each heading on its own processor, first of its kind after other messages.
for (const first of [18, 17, 24]) {
  const p = fresh("x");
  const steps: Step[] = [{ new: XLP, desc: `(${S})V`, args: ["Detailed"], as: p }];
  for (const t of [0, 16, first, first, 0, first]) steps.push(...format(p, t, "C:\\l\\x-API_DetailedLog.xml", "ID"), ...fields(p, XLP_FIELDS));
  scenarios.push({ name: `XMLLogMessageProcessor: type ${first} heading once`, osName: WIN, steps });
}

// Type 24 names in HTMLMessageFormatter, with and without the escape-skipping texts.
{
  const f = fresh("h");
  const steps: Step[] = [{ new: HTML, desc: "()V", args: [], as: f }];
  for (const x of LOG_NAMES) steps.push(...format(f, 24, x), ...format(f, 18, x), ...format(f, 17, x));
  scenarios.push({ name: "HTMLMessageFormatter: LMS log names", osName: WIN, steps });
}

// Null messages and null texts.
{
  const f = fresh("h");
  const p = fresh("x");
  const steps: Step[] = [
    { new: HTML, desc: "()V", args: [], as: f },
    { call: f, method: "formatMessage", desc: `(${LMD})${S}`, args: [null] },
    { new: XLP, desc: `(${S})V`, args: ["Summary"], as: p },
    { call: p, method: "formatMessage", desc: `(${LMD})${S}`, args: [null] },
    ...fields(p, XLP_FIELDS),
    ...format(p, 18, null), ...fields(p, XLP_FIELDS),
    ...format(p, 0, null, null), ...fields(p, XLP_FIELDS),
  ];
  scenarios.push({ name: "null messages and texts", osName: WIN, steps });
}

process.stdout.write(JSON.stringify(scenarios) + "\n");
