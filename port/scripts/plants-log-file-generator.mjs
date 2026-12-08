// Writes oracle/plants/log-file-generator.json, run against test/log-file-generator.test.ts: hand plants for
// every LogFileGenerator member (each branch test inverted or forced, each state change and printed text
// dropped or changed, each escape of encode, the copy loop's bounds) and for the replay harness pieces its
// scenarios added (test/lib/call-replay.ts: the seed and its checks, the per-step folders, the scenario clock
// and the clock step). Checks that every "from" occurs exactly once in its file. Three equivalents were
// planted, run and missed before their reasons were written. Run from port/: node scripts/plants-log-file-generator.mjs
import { readFileSync, writeFileSync } from "node:fs";
const R = String.raw;
const C = "src/org/adl/logging/LogFileGenerator.ts";
const H = "test/lib/call-replay.ts";
const p = (file, name, from, to) => ({ name, file, from, to });
const c = (name, from, to) => p(C, name, from, to);
const h = (name, from, to) => p(H, name, from, to);
const plants = [
  c("logger: another name", R`Logger.getLogger("org.adl.util.debug.testsuite")`, R`Logger.getLogger("org.adl.util.debug")`),
  c("clinit: the manifest name lower-cased", R`LogFileGenerator.mMANIFEST_NAME = "Manifest";`, R`LogFileGenerator.mMANIFEST_NAME = "manifest";`),
  c("init(S): the environment variable not kept", R`    this.mEnvironmentVariable = string;
`, ""),
  c("getLogName: finest text", R`"\tlogIsDetailed is: "`, R`"\tdetailed: "`),
  c("getLogName: the name not encoded", R`deref(LogFileGenerator.encode(string2, "UTF-16")) === string2`, R`deref(string2) === string2`),
  c("getLogName: SCO test inverted", R`} else if (deref(string) === "SCO") {`, R`} else if (deref(string) !== "SCO") {`),
  c("getLogName: a null type not dereferenced", R`} else if (deref(string) === "SCO") {`, R`} else if (string === "SCO") {`),
  c("getLogName: a null resource ID kept", R`        this.mTestFileName = "SCO";
`, ""),
  c("getLogName: the manifest name for SCO too", R`      this.mTestFileName = LaunchInfo.getInstance().getResourceID(string2);`, R`      this.mTestFileName = LogFileGenerator.mMANIFEST_NAME;`),
  c("getLogName: http and ftp not checked", R`    this.checkForHttpAndFtp();
`, ""),
  c("getLogName: the folder named on every call", R`    if (!LogFileGenerator.mTestFolderNameCreated) {
      this.createTestFolderName();`, R`    if (true) {
      this.createTestFolderName();`),
  c("getLogName: date taken after the folder is named", R`    this.createDateTimeString();
    if (!LogFileGenerator.mTestFolderNameCreated) {
      this.createTestFolderName();
    }`, R`    if (!LogFileGenerator.mTestFolderNameCreated) {
      this.createTestFolderName();
    }
    this.createDateTimeString();`),
  c("getLogName: detailed and summary swapped", R`string3 = bl ? "_DetailedLog.xml" : "_SummaryLog.xml";`, R`string3 = bl ? "_SummaryLog.xml" : "_DetailedLog.xml";`),
  c("getLogName: an empty name names the log by the file name", R`"-" + javaValueOf(string) + string3 :`, R`"-" + javaValueOf(this.mTestFileName) + string3 :`),
  c("getLogName: the log name without its date", R`javaValueOf(LogFileGenerator.mTestLogFolder) + javaValueOf(this.mDateTimeString) + "-" + javaValueOf(this.mTestFileName) + string3;`, R`javaValueOf(LogFileGenerator.mTestLogFolder) + javaValueOf(this.mTestFileName) + string3;`),
  c("getLogName: no folder made", R`    this.createLogFile();
`, ""),
  c("getLogName: finer text", R`.finer("returning " + this.mTestLogName`, R`.finer("returning: " + this.mTestLogName`),
  c("setTestLogFolder: the folder not kept", R`    LogFileGenerator.mTestLogFolder = string;
`, ""),
  c("setTestLogFolder: the name flag not set", R`    LogFileGenerator.mTestLogFolder = string;
    LogFileGenerator.mTestFolderNameCreated = true;
`, R`    LogFileGenerator.mTestLogFolder = string;
`),
  c("setTestLogFolder: the made flag not set", R`    LogFileGenerator.mTestFolderNameCreated = true;
    LogFileGenerator.mTestFolderCreated = true;
    deref(this.mLogger).exiting("LogFileGenerator", "setTestLogFolder()");`, R`    LogFileGenerator.mTestFolderNameCreated = true;
    deref(this.mLogger).exiting("LogFileGenerator", "setTestLogFolder()");`),
  c("createDateTimeString: day and month swapped", R`new$S("yyyy-MM-dd_kk.mm.ssS")`, R`new$S("yyyy-dd-MM_kk.mm.ssS")`),
  c("createDateTimeString: milliseconds padded", R`new$S("yyyy-MM-dd_kk.mm.ssS")`, R`new$S("yyyy-MM-dd_kk.mm.ssSSS")`),
  c("createLogFile: info text", R`"mTestLogName is: "`, R`"mTestLogName: "`),
  c("createLogFile: the folder made every time", R`      if (!LogFileGenerator.mTestFolderCreated) {`, R`      if (true) {`),
  c("createLogFile: copies made when the folder is there", R`        if (!file2.exists()) {`, R`        if (true) {`),
  c("createLogFile: mkdir for mkdirs", R`          file2.mkdirs();`, R`          file2.mkdir();`),
  c("createLogFile: no copies", R`          this.copyRequiredFiles();
`, ""),
  c("createLogFile: the made flag not set", R`        LogFileGenerator.mTestFolderCreated = true;
      }
      // Dead`, R`      }
      // Dead`),
  c("createLogFile: the folder is the log name itself", R`        const file2 = new JavaFile(string);`, R`        const file2 = new JavaFile(this.mTestLogName);`),
  c("createTestFolderName: Log for Logs", R`JavaFile.separator + "Logs" + JavaFile.separator + javaValueOf(this.mLogType)`, R`JavaFile.separator + "Log" + JavaFile.separator + javaValueOf(this.mLogType)`),
  c("createTestFolderName: no closing separator", R`"-" + javaValueOf(this.mTestFileName) + JavaFile.separator;`, R`"-" + javaValueOf(this.mTestFileName);`),
  c("createTestFolderName: the name flag not set", R`    LogFileGenerator.mTestFolderNameCreated = true;
  }

  // @port java:org.adl.logging.LogFileGenerator#checkForHttpAndFtp()V`, R`  }

  // @port java:org.adl.logging.LogFileGenerator#checkForHttpAndFtp()V`),
  c("checkForHttpAndFtp: ftp not checked", R` || deref(this.mTestFileName).indexOf("ftp:") !== -1`, ""),
  c("checkForHttpAndFtp: http not checked", R`deref(this.mTestFileName).indexOf("http:") !== -1 || `, ""),
  c("checkForHttpAndFtp: cut at the first separator", R`deref(this.mTestFileName).lastIndexOf(JavaFile.separatorChar) + 1`, R`deref(this.mTestFileName).indexOf(JavaFile.separatorChar) + 1`),
  c("checkForHttpAndFtp: the separator kept", R`deref(this.mTestFileName).lastIndexOf(JavaFile.separatorChar) + 1`, R`deref(this.mTestFileName).lastIndexOf(JavaFile.separatorChar)`),
  c("checkForHttpAndFtp: the slash kept", R`deref(this.mTestFileName).lastIndexOf("/") + 1`, R`deref(this.mTestFileName).lastIndexOf("/")`),
  c("checkForHttpAndFtp: slash before separator", R`      if (deref(this.mTestFileName).indexOf(JavaFile.separatorChar) !== -1) {`, R`      if (deref(this.mTestFileName).indexOf("/") !== -1) {`),
  c("copyRequiredFiles: either folder enough", R`    if (file.isDirectory() && file2.isDirectory()) {`, R`    if (file.isDirectory() || file2.isDirectory()) {`),
  c("copyRequiredFiles: utils for util", R`JavaFile.separator + "util");`, R`JavaFile.separator + "utils");`),
  c("copyRequiredFiles: util not made", R`      file3.mkdir();
`, ""),
  c("copyRequiredFiles: images not copied", R`      let fileArray = deref(file2.listFiles());
      for (n = 0; n < fileArray.length; ++n) {
        this.copy(fileArray[n], JavaFile.new$FS(file3, fileArray[n].getName()));
      }
`, R`      let fileArray = deref(file2.listFiles());
`),
  c("copyRequiredFiles: xsl listed as images", R`      fileArray = deref(file.listFiles());`, R`      fileArray = deref(file2.listFiles());`),
  c("copyRequiredFiles: the message names xsl", R`JavaFile.separator + "css" + "\n\t" + javaValueOf(this.mEnvironmentVariable) + JavaFile.separator + javaValueOf(VersionHandler.getTestsuiteDirectory()) + JavaFile.separator + "images", at("copyRequiredFiles"));`, R`JavaFile.separator + "xsl" + "\n\t" + javaValueOf(this.mEnvironmentVariable) + JavaFile.separator + javaValueOf(VersionHandler.getTestsuiteDirectory()) + JavaFile.separator + "images", at("copyRequiredFiles"));`),
  c("copyRequiredFiles: nothing printed", R`      System.out.println("ERROR: Either css folder`, R`      void ("ERROR: Either css folder`),
  c("copy: a last chunk of one byte dropped", R`while ((n = fileInputStream.read$B(byArray)) > 0) {`, R`while ((n = fileInputStream.read$B(byArray)) > 1) {`),
  c("copy: the whole buffer written", R`fileOutputStream.write$BII(byArray, 0, n);`, R`fileOutputStream.write$BII(byArray, 0, byArray.length);`),
  c("copy: the output not closed", R`      fileOutputStream.close();
`, ""),
  c("copy: the error not printed", R`      System.out.println("IOException occurred in LogFileGenerator.copy()\n" + iOException.toString());
`, ""),
  c("copy: the input closed when the output cannot open", R`      const fileOutputStream = JavaFileOutputStream.new$File(file2);`, R`      let fileOutputStream; try { fileOutputStream = JavaFileOutputStream.new$File(file2); } catch (e) { fileInputStream.close(); throw e; }`),
  c("encode: % not escaped", R`    string3 = javaReplaceAll(string3, "%", "%25");
`, ""),
  c("encode: % escaped last", R`    string3 = javaReplaceAll(string3, "%", "%25");
    string3 = javaReplaceAll(string3, "[{]", "%7B");`, R`    string3 = javaReplaceAll(string3, "[{]", "%7B");
    string3 = javaReplaceAll(string3, "%", "%25");`),
  c("encode: { not escaped", R`    string3 = javaReplaceAll(string3, "[{]", "%7B");
`, ""),
  c("encode: } not escaped", R`    string3 = javaReplaceAll(string3, "[}]", "%7D");
`, ""),
  c("encode: ^ not escaped", R`    string3 = javaReplaceAll(string3, "\\^", "%5E");
`, ""),
  c("encode: & not escaped", R`    string3 = javaReplaceAll(string3, "&", "%26");
`, ""),
  c("encode: backquote not escaped", R`    string3 = javaReplaceAll(string3, "` + "`" + R`", "%60");
`, ""),
  c("encode: # not escaped", R`    string3 = javaReplaceAll(string3, "#", "%23");
`, ""),
  c("encode: 0x7f escaped", R`c > 0x7f ?`, R`c >= 0x7f ?`),
  c("encode: 0x80 kept", R`c > 0x7f ?`, R`c > 0x80 ?`),
  c("encode: decimal for hex", R`javaIntegerToString(c, 16)`, R`javaIntegerToString(c, 10)`),
  c("encode: the charset ignored", R`      const byArray = javaGetBytes(string5, string4);`, R`      const byArray = javaGetBytes(string5, "UTF-16");`),
  c("encode: an unknown charset returns the escaped text", R`      caught($e, "UnsupportedEncodingException");
      return string;`, R`      caught($e, "UnsupportedEncodingException");
      return string5;`),
  c("encode: a null charset not dereferenced first", R`    const string4: string = deref(string2);`, R`    const string4: string = string2 as string;`),
  h("harness: seed files left empty", R`      fs.write(opened.handle, Uint8Array.from(v as string, (c) => c.charCodeAt(0)));
`, ""),
  h("harness: a seeded folder not made", R`    const dirs = folder ? names : names.slice(0, -1);`, R`    const dirs = names.slice(0, -1);`),
  h("harness: the seed not primed for files", R`  if (fs !== null) {
    fileDeltas(fs, seen);
    dirDeltas(fs, seenDirs);
  }`, R`  if (fs !== null) {
    dirDeltas(fs, seenDirs);
  }`),
  h("harness: the seed not primed for folders", R`  if (fs !== null) {
    fileDeltas(fs, seen);
    dirDeltas(fs, seenDirs);
  }`, R`  if (fs !== null) {
    fileDeltas(fs, seen);
  }`),
  h("harness: folders not recorded", R`        if (dirs.length > 0) rec.dirs = dirs;
`, ""),
  h("harness: folders recorded again", R`    if (!seen.has(rel)) {
      seen.add(rel);
      out.push(rel);`, R`    if (!seen.has(rel)) {
      out.push(rel);`),
  h("harness: the scenario clock not pinned", R`setHostClock(scenario.clock === undefined ? null : pinnedClock(scenario.clock));`, R`setHostClock(null);`),
  h("harness: the clock step ignored", R`          setHostClock(pinnedClock(s.clock));
`, ""),
  h("harness: the clock not checked for decimal text", R`  if (!/^-?\d+$/.test(ms)) throw new Error("replay: the clock must be decimal milliseconds as text");
`, ""),
  h("harness: a seed without files accepted", R`    if (fs === null) throw new Error(` + "`replay: ${scenario.name}: a seed needs files: true`" + R`);
`, ""),
  h("harness: seed text not checked", R`    if (!folder && (typeof v !== "string" || /[^\x20-\x7e\r\n]/.test(v))) throw`, R`    if (false) throw`),
  h("harness: seed paths not checked", R`    if (/(^|\/)\.\.?(\/|$)|\\|^\//.test(rel)) throw`, R`    if (false) throw`),
  h("harness: a seed's folder and text not checked", R`    if (folder !== (v === null)) throw`, R`    if (false) throw`),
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
  "copy: the output not closed": R`FileOutputStream writes straight to the file (no buffer), so each copy holds the same bytes whether or not its stream is closed; what stays open is a handle on the copy in util, and no ADL code opens, moves or deletes the files in a test folder's util (grep of decompiled/cfr for delete and renameTo: the deletes target PackageImport, testsuite\saves, the temporary zip folder, currentLog.xml and LmsLogger's newer log files beside the log, never util's contents). Planted and run: missed.`,
  "copy: the input closed when the output cannot open": R`The original leaves the source file's FileInputStream open when the output cannot be opened (a test folder mkdirs could not make: "http:x", "a?b.xml", "a<b.xml" here); reading it again or not is the same to every caller, and no ADL code moves or deletes TestSuite\xsl or TestSuite\images (grep of decompiled/cfr for delete and renameTo: the deletes target PackageImport, testsuite\saves, the temporary zip folder and log folders). Kept as the original has it. Planted and run: missed.`,
  "encode: a null charset not dereferenced first": R`With a null charset the original's new String(null) throws a bare NullPointerException before the escaping; without that dereference String.getBytes(null) throws the same bare NullPointerException, which the catch of UnsupportedEncodingException lets through, and the escaping between the two runs on a local string only. Planted and run: missed.`,
};
const kept = plants.filter((pl) => !(pl.name in EQUIV));
if (kept.length !== plants.length - Object.keys(EQUIV).length) throw new Error("equivalents not found");
const out = { plants: kept, equivalent: Object.entries(EQUIV).map(([name, reason]) => ({ name, reason })) };
writeFileSync("oracle/plants/log-file-generator.json", JSON.stringify(out, null, 2) + "\n");
console.log(`plants ${out.plants.length} equivalent ${out.equivalent.length}`);
