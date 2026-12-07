// Writes oracle/plants/log-formatters.json, run against test/log-formatters.test.ts: the proposer's
// candidates (scripts/propose-plants.mjs) for HTMLMessageFormatter and XMLLogMessageProcessor, plus hand
// plants for every member: in HTMLMessageFormatter each constructor read sent to the wrong field, each
// operand of the escape test dropped, each case's icon, label and warning/error prefix changed, the case
// groups split, the link texts swapped, each step of type 24's naming changed; in XMLLogMessageProcessor the
// stylesheet choice, each piece of the header, each heading's text, flag and test, the reset of mRtnMsg,
// the return. Every `from` must occur exactly once in its file. Mutants that survive a run and are then
// shown equivalent go to "equivalent" with their reasons.
// Usage, from port/:
//   node scripts/propose-plants.mjs . <proposed.json> src/org/adl/logging/HTMLMessageFormatter.ts src/org/adl/logging/XMLLogMessageProcessor.ts
//   node scripts/plants-log-formatters.mjs . <proposed.json>
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [root, proposedFile] = process.argv.slice(2);
const H = "src/org/adl/logging/HTMLMessageFormatter.ts";
const X = "src/org/adl/logging/XMLLogMessageProcessor.ts";
const text = Object.fromEntries([H, X].map((f) => [f, readFileSync(join(root, f), "utf8")]));

function check(p) {
  const n = text[p.file].split(p.from).length - 1;
  if (n !== 1) throw new Error(`${p.name}: "from" occurs ${n} times`);
  if (p.from === p.to) throw new Error(`${p.name}: no change`);
  return p;
}
const h = (file, name, from, to) => check({ name, file, from, to });

/** The text of one switch case of HTMLMessageFormatter.formatMessage: from "case <n>:" to the next "case" or "default". */
function caseBody(n) {
  const t = text[H];
  const start = t.indexOf(`      case ${n}:`);
  if (start < 0) throw new Error(`no case ${n}`);
  const next = t.slice(start + 1).search(/\n      (case \d+:|default:)/);
  return t.slice(start, start + 1 + next);
}
/** A plant on the one occurrence of `from` inside case n; widened to start at "case n:". */
function inCase(n, name, from, to) {
  const body = caseBody(n);
  if (body.split(from).length - 1 !== 1) throw new Error(`${name}: "from" not once in case ${n}`);
  const at = body.indexOf(from);
  const slice = body.slice(0, at + from.length);
  return h(H, name, slice, slice.slice(0, at) + to);
}

const proposed = JSON.parse(readFileSync(proposedFile, "utf8"));
const kept = (proposed.plants ?? proposed).map(check);
const hand = [];
const PH = (name, from, to) => hand.push(h(H, `HTMLMessageFormatter#${name}`, from, to));
const PC = (n, name, from, to) => hand.push(inCase(n, `HTMLMessageFormatter#formatMessage case ${n}: ${name}`, from, to));
const PX = (name, from, to) => hand.push(h(X, `XMLLogMessageProcessor#${name}`, from, to));

// --- HTMLMessageFormatter: the constructor.
const ICONS = [["mInfoIcon", "infoIcon"], ["mWarningIcon", "warningIcon"], ["mPassedIcon", "passedIcon"], ["mFailedIcon", "failedIcon"], ["mTerminateIcon", "terminateIcon"], ["mCompIcon", "complianceIcon"]];
for (let k = 0; k < ICONS.length; k++) {
  const [field, key] = ICONS[k];
  const other = ICONS[(k + 1) % ICONS.length][1];
  PH(`<init>: ${field} reads ${other}`, `this.${field} = LoggingMessages.getString$S("HTMLMessageFormatter.${key}");`, `this.${field} = LoggingMessages.getString$S("HTMLMessageFormatter.${other}");`);
}
PH("<init>: warning and error prefixes swapped", "this.mWarnStr = LoggingMessages.getString$S(\"MessageFormatter.warningString\");", "this.mWarnStr = LoggingMessages.getString$S(\"MessageFormatter.errorString\");");
PH("<init>: error prefix is the warning's", "this.mErrorStr = LoggingMessages.getString$S(\"MessageFormatter.errorString\");", "this.mErrorStr = LoggingMessages.getString$S(\"MessageFormatter.warningString\");");
PH("<init>: no test home", "this.mADLHome = CTSEnvironmentVariable.getCTSEnvironmentVariable();", "this.mADLHome = \"\";");

// --- formatMessage: the start.
PH("formatMessage: the home keeps its backslashes", "let string5: string | null = this.replace(this.mADLHome, \"\\\\\", \"/\");", "let string5: string | null = this.mADLHome;");
for (const marker of ["file:///", "********************", "<br", "<BR", "<HR", "<hr", "&nbsp;"]) {
  PH(`formatMessage: ${JSON.stringify(marker)} does not skip the escape`, `deref(string).indexOf(${JSON.stringify(marker)}) === -1`, "true");
}
PH("formatMessage: never escaped", "      string = this.formatMessageText(string);\n    }\n    switch", "    }\n    switch");
PH("formatMessage: entering names formatMessage", "entering(\"HTMLMessageFormatter\", \"formatMessage()\");", "entering(\"HTMLMessageFormatter\", \"formatMessage\");");
PH("formatMessage: exiting names formatMessage", "exiting(\"HTMLMessageFormatter\", \"formatMessage()\");", "exiting(\"HTMLMessageFormatter\", \"formatMessage\");");
PH("formatMessage: finest text changed", "finest(\"Formatted message is: \" + string6", "finest(\"Formatted message: \" + string6");
PH("formatMessage: finest source method changed", "src(\"formatMessage\")", "src(\"formatMessage()\")");

// --- The icon cases.
const ICON_CASES = [[0, "mInfoIcon", "info"], [1, "mWarningIcon", "warn"], [2, "mPassedIcon", "pass"], [3, "mFailedIcon", "fail"], [4, "mTerminateIcon", "term"], [26, "mTerminateIcon", "stop"], [5, "mCompIcon", "conf"]];
for (const [n, icon, label] of ICON_CASES) {
  PC(n, "icon is the info icon", `String(this.${icon})`, n === 0 ? "String(this.mPassedIcon)" : "String(this.mInfoIcon)");
  PC(n, "label is other", `LoggingMessages.getString$S("MessageFormatter.${label}")`, "LoggingMessages.getString$S(\"MessageFormatter.other\")");
  PC(n, "icon path not escaped", "this.formatMessageText(string5)", "string5");
  PC(n, "no image path folder", "LoggingMessages.getString$S(\"HTMLMessageFormatter.imgPath\")", "\"/\"");
  PC(n, "the cell has no icon", "LoggingMessages.getString$SSS(\"HTMLMessageFormatter.td\", string5, string2)", "LoggingMessages.getString$SSS(\"HTMLMessageFormatter.td\", \" \", string2)");
}
PC(1, "no warning prefix", "string3 = this.mWarnStr;", "string3 = \"\";");
PC(3, "no error prefix", "string3 = this.mErrorStr;", "string3 = \"\";");
PC(4, "warning prefix", "string3 = this.mErrorStr;", "string3 = this.mWarnStr;");
PC(0, "\\\\ kept", "string = this.replace(string, \"\\\\\\\\\", \"/\");", "string = string;");
PC(0, "\\\\ becomes \\", "string = this.replace(string, \"\\\\\\\\\", \"/\");", "string = this.replace(string, \"\\\\\\\\\", \"\\\\\");");
PC(0, "the \\\\ test looks for one backslash", "if (deref(string).indexOf(\"\\\\\\\\\") !== -1) {", "if (deref(string).indexOf(\"\\\\\") !== -1) {");

// --- The empty types and the case groups.
for (const n of [7, 8, 22]) {
  hand.push(h(H, `HTMLMessageFormatter#formatMessage: type ${n} goes to the default`, `      case ${n}:\n`, ""));
}
hand.push(h(H, "HTMLMessageFormatter#formatMessage: type 23 goes to the default", "      case 23: {\n        break;\n      }", "      case 99999: {\n        break;\n      }"));
hand.push(h(H, "HTMLMessageFormatter#formatMessage: type 26 falls into type 5", "        string4 = LoggingMessages.getString$S(\"MessageFormatter.stop\");\n        string2 = LoggingMessages.getString$SSSS(\"HTMLMessageFormatter.spanElement\", string4, string3, string);\n        string6 = LoggingMessages.getString$SSS(\"HTMLMessageFormatter.td\", string5, string2);\n        break;", "        string4 = LoggingMessages.getString$S(\"MessageFormatter.stop\");\n        string2 = LoggingMessages.getString$SSSS(\"HTMLMessageFormatter.spanElement\", string4, string3, string);\n        string6 = LoggingMessages.getString$SSS(\"HTMLMessageFormatter.td\", string5, string2);"));

// --- The link cases.
const LINKS = [[18, "mdLinkTxt"], [17, "scoLinkTxt"], [19, "cpLinkTxt"], [20, "manifestLinkTxt"]];
for (let k = 0; k < LINKS.length; k++) {
  const [n, key] = LINKS[k];
  PC(n, `link text is ${LINKS[(k + 1) % LINKS.length][1]}`, `"MessageFormatter.${key}"`, `"MessageFormatter.${LINKS[(k + 1) % LINKS.length][1]}"`);
  PC(n, "href keeps backslashes", "this.replace(string, \"\\\\\", \"/\")", "string");
  PC(n, "the cell's first column is empty", "getString$SSS(\"HTMLMessageFormatter.td\", \" \", string2)", "getString$SSS(\"HTMLMessageFormatter.td\", \"\", string2)");
}
PC(24, "the whole path, not the file name", "string7 = new JavaFile(string7).getName();", "string7 = deref(string7);");
PC(24, "the file name after the last /", "string7 = new JavaFile(string7).getName();", "string7 = deref(string7).substring(deref(string7).lastIndexOf(\"/\") + 1);");
PC(24, "two capitals are not a test ID", "Pattern.compile(\"([A-Z]{3})|([A-Z]{1,2})-\\\\d{2}[a-z]{0,2}\")", "Pattern.compile(\"([A-Z]{3})|([A-Z]{1})-\\\\d{2}[a-z]{0,2}\")");
PC(24, "one letter suffix only", "Pattern.compile(\"([A-Z]{3})|([A-Z]{1,2})-\\\\d{2}[a-z]{0,2}\")", "Pattern.compile(\"([A-Z]{3})|([A-Z]{1,2})-\\\\d{2}[a-z]{0,1}\")");
PC(24, "the last piece kept", "i < stringArray.length; ++i", "i < stringArray.length - 1; ++i");
PC(24, "the pieces removed literally", "string8 = javaReplaceAll(string8, deref(at(stringArray, i)), \"\");", "string8 = string8.split(deref(at(stringArray, i))).join(\"\");");
PC(24, "only the first match of a piece removed", "string8 = javaReplaceAll(string8, deref(at(stringArray, i)), \"\");", "string8 = string8.replace(deref(at(stringArray, i)), \"\");");
PC(24, "the link names the file", "getString$SS(\"MessageFormatter.lmsLinkTxt\", string8)", "getString$SS(\"MessageFormatter.lmsLinkTxt\", string7)");
PC(24, "href keeps backslashes", "this.replace(string, \"\\\\\", \"/\")", "string");
for (const [n, key, other] of [[15, "sublogHeading", "sublogSubheading"], [21, "sublogSubheading", "sublogHeading"], [13, "pass", "warn"], [14, "warn", "pass"]]) {
  PC(n, `label is ${other}`, `getString$S("MessageFormatter.${key}")`, `getString$S("MessageFormatter.${other}")`);
  PC(n, "an icon cell", "getString$SSS(\"HTMLMessageFormatter.td\", \" \", string2)", "getString$SSS(\"HTMLMessageFormatter.td\", string5, string2)");
}
PH("formatMessage: default: the HR test is case-insensitive", "if (deref(string).indexOf(\"HR\") !== -1) {", "if (deref(string).toUpperCase().indexOf(\"HR\") !== -1) {");
PH("formatMessage: default: no hr cell", "string6 = \"<td>\" + LoggingMessages.getString$S(\"HTMLMessageFormatter.hr\") + \"</td>\";", "string6 = LoggingMessages.getString$S(\"HTMLMessageFormatter.hr\");");
PH("formatMessage: default: label is info", "LoggingMessages.getString$SSSS(\"HTMLMessageFormatter.spanElement\", LoggingMessages.getString$S(\"MessageFormatter.other\"), string3, string);", "LoggingMessages.getString$SSSS(\"HTMLMessageFormatter.spanElement\", LoggingMessages.getString$S(\"MessageFormatter.info\"), string3, string);");

// --- XMLLogMessageProcessor: the constructor.
PX("<init>: Summary compared ignoring case", "deref(string) === \"Summary\"", "deref(string).toLowerCase() === \"summary\"");
PX("<init>: stylesheets swapped", "? LoggingMessages.getString$S(\"XMLLogMessageProcessor.xmlStylesheetSummary\") : LoggingMessages.getString$S(\"XMLLogMessageProcessor.xmlStylesheetDetailed\")", "? LoggingMessages.getString$S(\"XMLLogMessageProcessor.xmlStylesheetDetailed\") : LoggingMessages.getString$S(\"XMLLogMessageProcessor.xmlStylesheetSummary\")");
PX("<init>: a null name is not dereferenced", "deref(string) === \"Summary\"", "string === \"Summary\"");
PX("<init>: no XML declaration", "LoggingMessages.getString$S(\"XMLLogMessageProcessor.xmlDeclaration\") + \"\\n\" + this.mStylesheet", "\"\\n\" + this.mStylesheet");
PX("<init>: no stylesheet line", "\"\\n\" + this.mStylesheet + \"\\n\"", "\"\\n\"");
PX("<init>: no root element", "LoggingMessages.getString$S(\"XMLLogMessageProcessor.openingRootElement\") + \"\\n\"", "\"\\n\"");
PX("<init>: the home not escaped", "this.mf.formatMessageText(CTSEnvironmentVariable.getCTSEnvironmentVariable())", "CTSEnvironmentVariable.getCTSEnvironmentVariable()");
PX("<init>: no final newline", "CTSEnvironmentVariable.getCTSEnvironmentVariable())) + \"\\n\";", "CTSEnvironmentVariable.getCTSEnvironmentVariable()));");
PX("<init>: mRtnMsg starts null", "    this.mRtnMsg = \"\";\n    this.mStylesheet = \"\";", "    this.mRtnMsg = null;\n    this.mStylesheet = \"\";");
PX("mLMSLinkFound starts true", "private mLMSLinkFound: boolean = false;", "private mLMSLinkFound: boolean = true;");
PX("endFile: the opening element", "getString$S(\"XMLLogMessageProcessor.closingRootElement\")", "getString$S(\"XMLLogMessageProcessor.openingRootElement\")");
PX("prepareFile: the stylesheet only", "    return this.mXMLHeader;", "    return this.mStylesheet;");

// --- formatMessage.
PX("formatMessage: finest text changed", "\"\\tmessageText is: \"", "\" messageText is: \"");
PX("formatMessage: finest source method changed", "at(\"formatMessage\")", "at(\"formatMessage()\")");
PX("formatMessage: mRtnMsg not reset", "    this.mRtnMsg = \"\";\n    if (", "    if (");
for (const [n, flag, id, other] of [[18, "mMDLinkFound", "MD", "SCO"], [17, "mSCOLinkFound", "SCO", "LMS"], [24, "mLMSLinkFound", "LMS", "MD"]]) {
  PX(`formatMessage: the ${id} heading says ${other}`, `LogMessage.new$ISS(16, "TH", "${id}")`, `LogMessage.new$ISS(16, "TH", "${other}")`);
  PX(`formatMessage: ${flag} never set`, `        this.${flag} = true;\n`.replace("        ", n === 24 ? "      " : "        "), "");
}
PX("formatMessage: the MD heading on every metadata link", "      if (!this.mMDLinkFound) {", "      if (true) {");
PX("formatMessage: the SCO heading on every SCO link", "      if (!this.mSCOLinkFound) {", "      if (true) {");
PX("formatMessage: the LMS heading on every LMS link", "getMessageType() === 24 && !this.mLMSLinkFound", "getMessageType() === 24");
PX("formatMessage: the heading type is 15", "LogMessage.new$ISS(16, \"TH\", \"MD\")", "LogMessage.new$ISS(15, \"TH\", \"MD\")");
PX("formatMessage: the heading's test ID", "LogMessage.new$ISS(16, \"TH\", \"SCO\")", "LogMessage.new$ISS(16, \"TS\", \"SCO\")");
PX("formatMessage: the heading after the message", "return String(this.mRtnMsg) + String(deref(this.mf).formatMessage(logMessage));", "return String(deref(this.mf).formatMessage(logMessage)) + String(this.mRtnMsg);");
PX("formatMessage: the heading dropped", "return String(this.mRtnMsg) + String(deref(this.mf).formatMessage(logMessage));", "return String(deref(this.mf).formatMessage(logMessage));");
PX("formatMessage: exiting before the work", "    deref(this.mLogger).exiting(\"XMLLogMessageProcessor\", \"formatMessage\");\n    return", "    return");

const equivalent = [
  {
    name: "HTMLMessageFormatter#formatMessage case 0: the \\\\ test looks for one backslash",
    reason: "The test only guards replace(string, \"\\\\\\\\\", \"/\"), which changes nothing when the text holds no two backslashes in a row. Widening the test to one backslash runs that replace on texts with single backslashes only, where it finds nothing to replace; texts with two in a row pass both tests. Planted and run: missed.",
  },
];
const EQUIVALENT = new Set(equivalent.map((e) => e.name));
const plants = [...kept, ...hand].filter((p) => !EQUIVALENT.has(p.name));
const names = new Set();
for (const p of plants) {
  if (names.has(p.name)) throw new Error(`duplicate plant name ${p.name}`);
  names.add(p.name);
}
for (const e of equivalent) if (![...kept, ...hand].some((p) => p.name === e.name)) throw new Error(`equivalent without a plant: ${e.name}`);
writeFileSync(join(root, "oracle/plants/log-formatters.json"), JSON.stringify({ plants, equivalent }, null, 2) + "\n");
console.log("log-formatters", plants.length, "plants,", equivalent.length, "equivalent");
