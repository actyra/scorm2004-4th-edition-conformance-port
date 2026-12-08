/**
 * Log files for the log view's oracle (scripts/log-view-golden.ts) that the recorded runs of the original do
 * not reach: every branch of the two stylesheets (TestSuite/xsl/LogMessageTranslater{Detailed,Summary}.xsl)
 * that the corpus of finished logs from oracle/golden/ leaves out, and text that tests the output's escaping.
 * Each is written as the suite's log writers write a log: the declaration, the xml-stylesheet instruction,
 * <logmessages> and an <envVar>.
 */
export interface LogViewCase {
  readonly from: string;
  readonly xml: string;
}

const DETAILED = "util/LogMessageTranslaterDetailed.xsl";
const SUMMARY = "util/LogMessageTranslaterSummary.xsl";

function log(xsl: string, body: string): string {
  return `<?xml version="1.0"?>\n<?xml-stylesheet type="text/xsl" href="${xsl}"?>\n<logmessages>\n<envVar>C:\\ADL</envVar>\n${body}</logmessages>\n`;
}

/** Every element and type the two stylesheets test for, and text that needs escaping or carries markup. */
function everyBranch(xsl: string): string {
  return [
    `<header type="head">Head &lt;b&gt;bold&lt;/b&gt; &amp; plain</header>`,
    `<header type="info">Info header</header>`,
    `<header type="warn">Warn header</header>`,
    `<header type="none">Not shown</header>`,
    `<title type="title">A title</title>`,
    `<title type="sub">A sub title</title>`,
    `<message type="info">prop_SCORM Compliance Category:</message>`,
    `<message type="info">An info &lt;message&gt; &amp; "quotes" 'apostrophes' caf\u00e9 \u00ae</message>`,
    `<message type="pass">Passed</message>`,
    `<message type="other">Other &lt;i&gt;markup&lt;/i&gt;</message>`,
    `<message type="fail">Failed &lt;x&gt;</message>`,
    `<message type="warn">Warned</message>`,
    `<message type="term">Terminated</message>`,
    `<message type="stop">Stopped</message>`,
    `<message type="conf">Conformance &lt;br&gt; text</message>`,
    `<message type="head">Message head &lt;u&gt;u&lt;/u&gt;</message>`,
    `<message type="logTitle">Log title &lt;i&gt;t&lt;/i&gt;</message>`,
    `<message type="unknown">Unknown type</message>`,
    `<message>No type</message>`,
    `<message type="info"></message>`,
    `<other type="TH">MD</other>`,
    `<other type="TH">SCO</other>`,
    `<other type="TH">LMS</other>`,
    `<other type="TH">Other</other>`,
    `<other type="HR"></other>`,
    `<other type="retry">Retry</other>`,
    `<link type="MD" name="md &amp; name">md_DetailedLog.xml</link>`,
    `<link type="SCO" name="sco caf\u00e9">sco caf\u00e9_DetailedLog.xml</link>`,
    `<link type="CP" name="cp">cp&amp;x_DetailedLog.xml</link>`,
    `<link type="LMS" name="API">API_DetailedLog.xml</link>`,
    `<link type="other" name="o">o.xml</link>`,
    `<unknown type="info">An element neither stylesheet selects</unknown>`,
    `<!-- a comment --><?pi data?>`,
  ].join("\n") + "\n";
}

export const CASES: readonly LogViewCase[] = [
  { from: "log-view-cases | every branch | detailed", xml: log(DETAILED, everyBranch(DETAILED)) },
  { from: "log-view-cases | every branch | summary", xml: log(SUMMARY, everyBranch(SUMMARY)) },
  { from: "log-view-cases | empty log | detailed", xml: log(DETAILED, "") },
  { from: "log-view-cases | empty log | summary", xml: log(SUMMARY, "") },
  {
    from: "log-view-cases | CDATA, character references and line ends | detailed",
    xml: log(DETAILED, `<message type="info"><![CDATA[CDATA <b>text</b> & more]]></message>\r\n<message type="pass">&#65;&#x42;&#169; line\r\nend\rbare</message>\n<message type="other"><![CDATA[<i>DOE</i>]]></message>\n`),
  },
  {
    from: "log-view-cases | attributes in single quotes, spaced | summary",
    xml: log(SUMMARY, `<message  type = 'fail' >Spaced</message>\n<link type='SCO' name='a &quot;q&quot;'>a.xml</link>\n`),
  },
];
