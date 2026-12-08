// Writes oracle/plants/adl-simple-formatter.json, run against test/adl-simple-formatter.test.ts: plants for the
// statements of ADLSimpleFormatter and for what it reaches in src/java that this replay drives
// (Formatter.formatMessage's no-parameter path, GetPropertyAction, the LogRecord getters and
// Level.getLocalizedName). Checks that every "from" occurs exactly once in its file. Equivalents are planted,
// run and missed before their reasons are written.
// Run from port/: node scripts/plants-adl-simple-formatter.mjs
import { readFileSync, writeFileSync } from "node:fs";
const R = String.raw;
const p = (file) => (name, from, to) => ({ name, file, from, to });
const a = p("src/org/adl/util/debug/ADLSimpleFormatter.ts");
const lg = p("src/java/logging.ts");
const sec = p("src/java/security.ts");

const plants = [
  a("init: another property", R`JavaGetPropertyAction.new$S("line.separator")`, R`JavaGetPropertyAction.new$S("path.separator")`),
  a("init: no separator", R`    this.mLineSeparator = javaCheckCast(`, R`    void javaCheckCast(`),
  a("format: class test inverted", R`if (deref(logRecord).getSourceClassName() !== null) {`, R`if (deref(logRecord).getSourceClassName() === null) {`),
  a("format: class always", R`if (deref(logRecord).getSourceClassName() !== null) {`, R`if (true) {`),
  a("format: logger name never", R`      stringBuffer += String(deref(logRecord).getLoggerName());`, R`      stringBuffer += "";`),
  a("format: null logger name empty", R`      stringBuffer += String(deref(logRecord).getLoggerName());`, R`      stringBuffer += deref(logRecord).getLoggerName() ?? "";`),
  a("format: method test inverted", R`if (deref(logRecord).getSourceMethodName() !== null) {`, R`if (deref(logRecord).getSourceMethodName() === null) {`),
  a("format: method always", R`if (deref(logRecord).getSourceMethodName() !== null) {`, R`if (true) {`),
  a("format: no space before the method", R`      stringBuffer += " ";
      stringBuffer += deref(logRecord).getSourceMethodName();`, R`      stringBuffer += deref(logRecord).getSourceMethodName();`),
  a("format: no method", R`      stringBuffer += " ";
      stringBuffer += deref(logRecord).getSourceMethodName();`, R`      stringBuffer += " ";`),
  a("format: no space before the level", R`    stringBuffer += " ";
    const string = this.formatMessage`, R`    const string = this.formatMessage`),
  a("format: level name, not localized", R`deref(logRecord).getLevel().getLocalizedName()`, R`deref(logRecord).getLevel().getName().toLowerCase()`),
  a("format: no level", R`    stringBuffer += deref(logRecord).getLevel().getLocalizedName();
`, ""),
  a("format: another colon", R`    stringBuffer += ": ";`, R`    stringBuffer += ":";`),
  a("format: null message empty", R`    stringBuffer += String(string);`, R`    stringBuffer += string ?? "";`),
  a("format: raw message", R`    const string = this.formatMessage(deref(logRecord));`, R`    const string = deref(logRecord).getMessage();`),
  a("format: no separator", R`    stringBuffer += String(this.mLineSeparator);
`, ""),
  a("format: \n separator", R`    stringBuffer += String(this.mLineSeparator);`, R`    stringBuffer += "\n";`),
  a("format: null record tolerated", R`    if (deref(logRecord).getSourceClassName() !== null) {`, R`    if (logRecord === null) return "";
    if (deref(logRecord).getSourceClassName() !== null) {`),

  lg("formatMessage: null message empty", R`    if (p === null || p.length === 0) return format;`, R`    if (p === null || p.length === 0) return format ?? "";`),
  lg("formatMessage: {0} substituted", R`    if (p === null || p.length === 0) return format;`, R`    if (p === null || p.length === 0) return format === null ? null : format.replace("{0}", "");`),
  lg("getLocalizedName: lower case", R`  getLocalizedName(): string {
    return this.name;`, R`  getLocalizedName(): string {
    return this.name.toLowerCase();`),
  lg("LogRecord: logger name not set", R`  setLoggerName(name: string | null): void {
    this.loggerName = name;`, R`  setLoggerName(name: string | null): void {
    void name;`),
  lg("LogRecord: source class not set", R`  setSourceClassName(name: string | null): void {
    this.sourceClassName = name;`, R`  setSourceClassName(name: string | null): void {
    void name;`),
  lg("LogRecord: source method not set", R`  setSourceMethodName(name: string | null): void {
    this.sourceMethodName = name;`, R`  setSourceMethodName(name: string | null): void {
    void name;`),
  lg("LogRecord: a direct record named", R`    return new LogRecord(null, deref(level), null, null, msg, null);`, R`    return new LogRecord("", deref(level), null, null, msg, null);`),
  sec("GetPropertyAction: null", R`    return System.getProperty(this.theProp);`, R`    return null;`),
];

let bad = 0;
const names = new Set();
for (const pl of plants) {
  const n = readFileSync(pl.file, "utf8").split(pl.from).length - 1;
  if (n !== 1) { console.log(`from occurs ${n} times: ${pl.name}`); bad++; }
  if (names.has(pl.name)) { console.log("duplicate name " + pl.name); bad++; }
  names.add(pl.name);
}
if (bad > 0) process.exit(1);

const EQUIV = {
  "format: raw message": "Formatter.formatMessage returns the record's message unchanged when the record has no resource bundle and no parameters, and every record ADL makes has neither: Logger.getLogger(name) gives no bundle, and no ADL call logs parameters (searched decompiled/cfr for log, logp, logrb and three-argument entering/exiting; the shim refuses a record with parameters). The logRecord step offers neither, for the same reason. Planted, run and missed 2026-12-07.",
};
const out = { plants: plants.filter((pl) => !(pl.name in EQUIV)), equivalent: plants.filter((pl) => pl.name in EQUIV).map((pl) => ({ name: pl.name, reason: EQUIV[pl.name] })) };
writeFileSync("oracle/plants/adl-simple-formatter.json", JSON.stringify(out, null, 2) + "\n");
console.log(`oracle/plants/adl-simple-formatter.json: plants ${out.plants.length} equivalent ${out.equivalent.length}`);
