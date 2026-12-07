// Writes oracle/plants/validator-logger.json, run against test/validator-logger.test.ts: hand plants for every
// member of ValidatorLogger (each constructor assignment, each stored URL and its order, each message type and
// key, each test inverted or moved, each loop bound, each cast and dereference whose loss shows, each message
// sent to the other log). Checks that every "from" occurs exactly once in its file. Equivalents are planted,
// run and missed before their reasons are written.
// Run from port/: node scripts/plants-validator-logger.mjs
import { readFileSync, writeFileSync } from "node:fs";
const R = String.raw;
const F = "src/org/adl/testsuite/contentpackage/util/logging/ValidatorLogger.ts";
const v = (name, from, to) => ({ name, file: F, from, to });
const VMCAST = R`javaCheckCast(deref(list3).get(n), isValidatorMessage, "org.adl.validator.util.ValidatorMessage")`;
const plants = [
  // Constructors
  v("new: linespace left null", R`    this.mLinespace = "";
    this.mValidatorWriter = ValidatorWriter.new$();`, R`    this.mValidatorWriter = ValidatorWriter.new$();`),
  v("new: no writer", R`    this.mValidatorWriter = ValidatorWriter.new$();`, R`    this.mValidatorWriter = null;`),
  v("new(writer): linespace left null", R`    this.mLinespace = "";
    this.mValidatorWriter = validatorMessageWriter;`, R`    this.mValidatorWriter = validatorMessageWriter;`),
  v("new(writer): the writer ignored", R`    this.mValidatorWriter = validatorMessageWriter;`, R`    this.mValidatorWriter = ValidatorWriter.new$();`),
  // logResultCollectionMessages
  v("log: the URL not stored", R`    this.mDetailedLogFileURL = string2;
`, ""),
  v("log: the URL stored after the header", R`    this.mDetailedLogFileURL = string2;
    this.setSummaryHeader(string, bl);`, R`    this.setSummaryHeader(string, bl);
    this.mDetailedLogFileURL = string2;`),
  v("log: the header after the walk", R`    this.setSummaryHeader(string, bl);
    list = deref(resultCollection).getPackageResultsCollection();
    bl2 = this.logCheckerResults(list);`, R`    list = deref(resultCollection).getPackageResultsCollection();
    bl2 = this.logCheckerResults(list);
    this.setSummaryHeader(string, bl);`),
  v("log: the walk's verdict dropped", R`    bl2 = this.logCheckerResults(list);`, R`    this.logCheckerResults(list);`),
  v("log: the flag starts true", R`    let bl3 = false;`, R`    let bl3 = true;`),
  v("log: the URL logged as type 17", R`      this.addSummaryLogMessage$IS(19, this.mDetailedLogFileURL + "~ ");`, R`      this.addSummaryLogMessage$IS(17, this.mDetailedLogFileURL + "~ ");`),
  v("log: the URL logged without its test ID", R`      this.addSummaryLogMessage$IS(19, this.mDetailedLogFileURL + "~ ");`, R`      this.addSummaryLogMessage$IS(19, this.mDetailedLogFileURL + "");`),
  v("log: no closing rule", R`    this.addSummaryLogMessage$IS(9, Messages.getString$S("ContentPackageTester.36"));
    const logMessage`, R`    const logMessage`),
  v("log: SUBMANIFEST not read", R`getPackageResult("SUBMANIFEST")).isTestStopped() ||`, R`getPackageResult("RESOURCE_HREF")).isTestStopped() ||`),
  v("log: RESOURCE_HREF not read", R`|| deref(deref(resultCollection).getPackageResult("RESOURCE_HREF")).isTestStopped()`, R`|| deref(deref(resultCollection).getPackageResult("SUBMANIFEST")).isTestStopped()`),
  v("log: both stops needed", R`.isTestStopped() || deref(deref(resultCollection)`, R`.isTestStopped() && deref(deref(resultCollection)`),
  v("log: a stop logged as type 4", R`? LogMessage.new$IS(26, Messages.getString$S("ContentPackageTester.46"))`, R`? LogMessage.new$IS(4, Messages.getString$S("ContentPackageTester.46"))`),
  v("log: passed and failed swapped", R`(bl2 ? LogMessage.new$IS(2,`, R`(!bl2 ? LogMessage.new$IS(2,`),
  v("log: passed says failed", R`LogMessage.new$IS(2, Messages.getString$S("ContentPackageTester.96"))`, R`LogMessage.new$IS(2, Messages.getString$S("ContentPackageTester.100"))`),
  v("log: failed typed as passed", R`LogMessage.new$IS(3, Messages.getString$S("ContentPackageTester.100"))`, R`LogMessage.new$IS(2, Messages.getString$S("ContentPackageTester.100"))`),
  v("log: the outcome not logged", R`    this.addDetailedLogMessage(logMessage);
  }`, R`  }`),
  // logMDResultCollectionMessages
  v("md: the URL not stored", R`    this.mDetailedLogFileURL = string;
`, ""),
  v("md: the URL stored before the list is read", R`    list = deref(resultCollection).getPackageResultsCollection();
    this.mDetailedLogFileURL = string;`, R`    this.mDetailedLogFileURL = string;
    list = deref(resultCollection).getPackageResultsCollection();`),
  v("md: the walk skipped", R`    this.logCheckerResults(list);
    this.addSummaryLogMessage$IS(18,`, R`    this.addSummaryLogMessage$IS(18,`),
  v("md: the URL logged as type 19", R`    this.addSummaryLogMessage$IS(18,`, R`    this.addSummaryLogMessage$IS(19,`),
  v("md: the test ID not joined", R`this.mDetailedLogFileURL + "~" + string2);`, R`this.mDetailedLogFileURL + "~");`),
  // logCheckerResults
  v("walk: the verdict starts false", R`    let bl2 = true;`, R`    let bl2 = false;`),
  v("walk: reads one past the end", R`    for (let i = 0; i < deref(list2).size(); ++i) {`, R`    for (let i = 0; i <= deref(list2).size(); ++i) {`),
  v("walk: skips the first result", R`    for (let i = 0; i < deref(list2).size(); ++i) {`, R`    for (let i = 1; i < deref(list2).size(); ++i) {`),
  v("walk: the result cast dropped", R`      result = javaCheckCast(deref(list2).get(i), isResult, "org.adl.validator.util.Result");`, R`      result = deref(list2).get(i) as Result | null;`),
  v("walk: every result passes", R`      bl = deref(result).isPackageCheckerPassed();`, R`      bl = true;`),
  v("walk: the overall test inverted", R`      if (!javaEquals(deref(deref(result).getOverallStatusMessage()), "[]")) {`, R`      if (javaEquals(deref(deref(result).getOverallStatusMessage()), "[]")) {`),
  v("walk: the overall list compared as text", R`      if (!javaEquals(deref(deref(result).getOverallStatusMessage()), "[]")) {`, R`      if (String(deref(deref(result).getOverallStatusMessage())) !== "[]") {`),
  v("walk: overall messages read past the end", R`        for (n = 0; n < deref(list3).size(); ++n) {
          this.addSummaryLogMessage$O`, R`        for (n = 0; n <= deref(list3).size(); ++n) {
          this.addSummaryLogMessage$O`),
  v("walk: overall messages to the detailed log", R`          this.addSummaryLogMessage$O(this.convertToLogMessage(${VMCAST}));`, R`          this.addDetailedLogMessage(this.convertToLogMessage(${VMCAST}));`),
  v("walk: the overall message cast dropped", R`          this.addSummaryLogMessage$O(this.convertToLogMessage(${VMCAST}));`, R`          this.addSummaryLogMessage$O(this.convertToLogMessage(deref(list3).get(n) as ValidatorMessage | null));`),
  v("walk: the skipped test inverted", R`      if (!deref(result).isCheckerSkipped()) {`, R`      if (deref(result).isCheckerSkipped()) {`),
  v("walk: checker messages read from the overall list", R`        list3 = deref(result).getPackageCheckerMessages();`, R`        list3 = deref(result).getOverallStatusMessage();`),
  v("walk: no leading space", R`        this.addDetailedLogMessage(LogMessage.new$IS(9, this.mLinespace));
        for (n = 0;`, R`        for (n = 0;`),
  v("walk: checker messages read past the end", R`        for (n = 0; n < deref(list3).size(); ++n) {
          this.addDetailedLogMessage`, R`        for (n = 0; n <= deref(list3).size(); ++n) {
          this.addDetailedLogMessage`),
  v("walk: checker messages to the summary", R`          this.addDetailedLogMessage(this.convertToLogMessage(${VMCAST}));`, R`          this.addSummaryLogMessage$O(this.convertToLogMessage(${VMCAST}));`),
  v("walk: the checker message cast dropped", R`          this.addDetailedLogMessage(this.convertToLogMessage(${VMCAST}));`, R`          this.addDetailedLogMessage(this.convertToLogMessage(deref(list3).get(n) as ValidatorMessage | null));`),
  v("walk: the closing lines on no messages", R`        if (deref(list3).size() !== 0) {`, R`        if (deref(list3).size() === 0) {`),
  v("walk: no trailing space", R`          this.addDetailedLogMessage(LogMessage.new$IS(9, this.mLinespace));
          this.addDetailedLogMessage(LogMessage.new$IS(9, Messages`, R`          this.addDetailedLogMessage(LogMessage.new$IS(9, Messages`),
  v("walk: no trailing rule", R`          this.addDetailedLogMessage(LogMessage.new$IS(9, Messages.getString$S("ContentPackageTester.36")));
`, ""),
  v("walk: SUBMANIFEST matched without a stop", R`if ((deref(result).isTestStopped() && deref(deref(result).getPackageCheckerName()) === "SUBMANIFEST")`, R`if ((deref(deref(result).getPackageCheckerName()) === "SUBMANIFEST")`),
  v("walk: RESOURCE_HREF matched without a stop", R`|| (deref(result).isTestStopped() && deref(deref(result).getPackageCheckerName()) === "RESOURCE_HREF")`, R`|| (deref(deref(result).getPackageCheckerName()) === "RESOURCE_HREF")`),
  v("walk: SUBMANIFEST not matched", R`deref(deref(result).getPackageCheckerName()) === "SUBMANIFEST")`, R`deref(deref(result).getPackageCheckerName()) === "MANIFEST")`),
  v("walk: RESOURCE_HREF not matched", R`deref(deref(result).getPackageCheckerName()) === "RESOURCE_HREF")`, R`deref(deref(result).getPackageCheckerName()) === "RESOURCE")`),
  v("walk: the SUBMANIFEST name not dereferenced", R`&& deref(deref(result).getPackageCheckerName()) === "SUBMANIFEST")`, R`&& deref(result).getPackageCheckerName() === "SUBMANIFEST")`),
  v("walk: the RESOURCE_HREF name not dereferenced", R`&& deref(deref(result).getPackageCheckerName()) === "RESOURCE_HREF")`, R`&& deref(result).getPackageCheckerName() === "RESOURCE_HREF")`),
  v("walk: a named stop logged as type 4", R`        this.addSummaryLogMessage$IS(26, Messages.getString$S("ContentPackageTester.46"));`, R`        this.addSummaryLogMessage$IS(4, Messages.getString$S("ContentPackageTester.46"));`),
  v("walk: another stop not logged", R`      } else if (deref(result).isTestStopped()) {`, R`      } else if (false) {`),
  v("walk: another stop logged as type 26", R`        this.addSummaryLogMessage$IS(4, Messages.getString$S("ContentPackageTester.46"));`, R`        this.addSummaryLogMessage$IS(26, Messages.getString$S("ContentPackageTester.46"));`),
  v("walk: the verdict is the last result's", R`      bl2 = bl && bl2;`, R`      bl2 = bl;`),
  v("walk: the verdict is any result's", R`      bl2 = bl && bl2;`, R`      bl2 = bl || bl2;`),
  // convertToLogMessage and the writer calls
  v("convert: the type dropped", R`    return LogMessage.new$IS(n, string);`, R`    return LogMessage.new$IS(0, string);`),
  v("convert: the text dropped", R`    return LogMessage.new$IS(n, string);`, R`    return LogMessage.new$IS(n, null);`),
  v("write: a summary message sent to the detailed log", R`    deref(this.mValidatorWriter).addSummaryLogMessage$O(logMessage);`, R`    deref(this.mValidatorWriter).addDetailedLogMessage(logMessage);`),
  v("write: a summary line's type dropped", R`    deref(this.mValidatorWriter).addSummaryLogMessage$IS(n, string);`, R`    deref(this.mValidatorWriter).addSummaryLogMessage$IS(0, string);`),
  v("write: a summary line with no writer ignored", R`    deref(this.mValidatorWriter).addSummaryLogMessage$IS(n, string);`, R`    this.mValidatorWriter?.addSummaryLogMessage$IS(n, string);`),
  v("write: a detailed message sent to the summary", R`    deref(this.mValidatorWriter).addDetailedLogMessage(logMessage);`, R`    deref(this.mValidatorWriter).addSummaryLogMessage$O(logMessage);`),
  // setSummaryHeader
  v("header: the type test inverted", R`deref(string) === "contentaggregation" ?`, R`deref(string) !== "contentaggregation" ?`),
  v("header: a null type not dereferenced", R`deref(string) === "contentaggregation" ?`, R`string === "contentaggregation" ?`),
  v("header: manifest and package swapped", R`    const string3 = bl ? "Manifest" : "Content Package";`, R`    const string3 = bl ? "Content Package" : "Manifest";`),
  v("header: the title typed as information", R`    this.addSummaryLogMessage$IS(21, Messages`, R`    this.addSummaryLogMessage$IS(0, Messages`),
  v("header: the profile typed as a title", R`    this.addSummaryLogMessage$IS(0, Messages.getString$SS("ContentPackageTester.63", string2));`, R`    this.addSummaryLogMessage$IS(21, Messages.getString$SS("ContentPackageTester.63", string2));`),
  v("header: the lines swapped", R`    this.addSummaryLogMessage$IS(21, Messages.getString$SS("ContentPackageTester.62", string3));
    this.addSummaryLogMessage$IS(0, Messages.getString$SS("ContentPackageTester.63", string2));`, R`    this.addSummaryLogMessage$IS(0, Messages.getString$SS("ContentPackageTester.63", string2));
    this.addSummaryLogMessage$IS(21, Messages.getString$SS("ContentPackageTester.62", string3));`),
];
let bad = 0;
for (const pl of plants) {
  const text = readFileSync(pl.file, "utf8");
  const n = text.split(pl.from).length - 1;
  if (n !== 1) { console.log(`from occurs ${n} times: ${pl.name}`); bad++; }
}
const names = new Set();
for (const pl of plants) { if (names.has(pl.name)) { console.log("duplicate name " + pl.name); bad++; } names.add(pl.name); }
if (bad > 0) process.exit(1);
const EQUIV = {
  "walk: the SUBMANIFEST name not dereferenced":
    "The name is compared only when the result is stopped; a stopped result with no name then fails in the RESOURCE_HREF comparison, which dereferences the same null name, with the same NullPointerException and nothing logged in between. Planted, run: the stopped nameless result still records NullPointerException.",
  "walk: the RESOURCE_HREF name not dereferenced":
    "The RESOURCE_HREF comparison is reached on a stopped result only after the SUBMANIFEST comparison has dereferenced the same name, so a null name has already thrown NullPointerException there. Planted, run: the stopped nameless result still records NullPointerException.",
};
const out = { plants: plants.filter((pl) => !(pl.name in EQUIV)), equivalent: plants.filter((pl) => pl.name in EQUIV).map((pl) => ({ name: pl.name, reason: EQUIV[pl.name] })) };
writeFileSync("oracle/plants/validator-logger.json", JSON.stringify(out, null, 2) + "\n");
console.log(`plants ${out.plants.length} equivalent ${out.equivalent.length}`);
