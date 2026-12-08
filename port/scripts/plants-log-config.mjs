// Writes oracle/plants/log-config.json, run against test/log-config.test.ts, and
// oracle/plants/log-config-faults.json, run against test/log-config-faults.test.ts: plants for the statements
// of LogConfig and for what this PR added to the call replay (the log and handlers steps, the readsLogConfig
// option, the logging state each scenario starts from, the lock-file skip and the UTF-8 decode). The six
// logger blocks are planted alike, each through its own locals. Checks that every "from" occurs exactly once
// in its file. Equivalents are planted, run and missed before their reasons are written.
// Run from port/: node scripts/plants-log-config.mjs
import { readFileSync, writeFileSync } from "node:fs";
const R = String.raw;
const p = (file) => (name, from, to) => ({ name, file, from, to });
const c = p("src/org/adl/util/debug/LogConfig.ts");
const h = p("test/lib/call-replay.ts");

// Each logger's block: its field, its print/timestamp flags (console, file), its locals and catch message.
const BLOCKS = [
  { n: "testsuite", field: "mLoggerTestSuite", other: "mLoggerSequencer", pc: "var6", tc: "var7", pf: "var8", tf: "var9", ch: "var43", path: "var44", fh: "var31", ex: "var37", msg: "Handler IOException Error TestSuite: " },
  { n: "sequencer", field: "mLoggerSequencer", other: "mLoggerSampleRTE", pc: "var10", tc: "var11", pf: "var12", tf: "var13", ch: "var45", path: "var46", fh: "var55", ex: "var36", msg: "Handler IOException Error Sequencer: " },
  { n: "samplerte", field: "mLoggerSampleRTE", other: "mLoggerValidator", pc: "var14", tc: "var15", pf: "var16", tf: "var17", ch: "var47", path: "var48", fh: "var56", ex: "var35", msg: "Handler IOException Error: " },
  { n: "validator", field: "mLoggerValidator", other: "mLoggerDataModel", pc: "var18", tc: "var19", pf: "var20", tf: "var21", ch: "var49", path: "var50", fh: "var57", ex: "var34", msg: "Handler IOException Error: " },
  { n: "datamodel", field: "mLoggerDataModel", other: "mLoggerMisc", pc: "var22", tc: "var23", pf: "var24", tf: "var25", ch: "var51", path: "var52", fh: "var58", ex: "var33", msg: "Handler IOException Error: " },
  { n: "misc", field: "mLoggerMisc", other: "mLoggerTestSuite", pc: "var26", tc: "var27", pf: "var28", tf: "var29", ch: "var53", path: "var54", fh: "var59", ex: "var32", msg: "Handler IOException Error: " },
];

const plants = [
  c("init: no log manager", R`    this.mLogManager = LogManager.getLogManager();`, R`    this.mLogManager = null;`),
  c("configure: another file name", R`    const var3 = "\\adllog.properties";`, R`    const var3 = "\\adllog.props";`),
  c("configure: / before config", R`    const var4 = javaValueOf(var1) + "\\config" + var3;`, R`    const var4 = javaValueOf(var1) + "/config" + var3;`),
  c("configure: another property", R`    System.setProperty("java.util.logging.config.file", var4);`, R`    System.setProperty("java.util.logging.config.files", var4);`),
  c("configure: no readConfiguration", R`      deref(this.mLogManager).readConfiguration();`, ""),
  c("configure: readConfiguration message", R`        System.out.println("IOException Error: " + var41);`, R`        System.out.println("IOException Error:" + var41);`),
  c("configure: readConfiguration failure not caught", R`        const var41 = deref(asJava($e));`, R`        throw $e;`),
  c("configure: flags start null (print.console.testsuite)", R`    let var6: string | null = "";`, R`    let var6: string | null = null;`),
  c("configure: flags start null (print.file.sequencer)", R`    let var12: string | null = "";`, R`    let var12: string | null = null;`),
  c("configure: flags start null (print.file.misc)", R`    let var28: string | null = "";`, R`    let var28: string | null = null;`),
  c("configure: flags start true", R`    let var8: string | null = "";`, R`    let var8: string | null = "true";`),
  c("configure: properties not loaded", R`      var5.load(var30);`, ""),
  c("configure: not found message", R`        System.out.println("FileNotFoundException " + var38);`, R`        System.out.println("FileNotFoundException: " + var38);`),
  c("configure: not found taken as IOException", R`      if (isJava($e, "FileNotFoundException")) {`, R`      if (isJava($e, "FileNotFoundExceptionX")) {`),
  c("configure: not found not caught", R`        const var38 = deref(asJava($e));`, R`        throw $e;`),
  c("configure: case-sensitive flags", R`    if (javaEqualsIgnoreCase(var18, "true")) {`, R`    if (var18 === "true") {`),
  c("configure: trimmed flags", R`    if (javaEqualsIgnoreCase(var22, "true")) {`, R`    if (javaEqualsIgnoreCase(var22 === null ? null : var22.trim(), "true")) {`),
];

for (const b of BLOCKS) {
  const key = (kind) => R`= var5.getProperty("org.adl.util.debug.${kind}.${b.n}");`;
  plants.push(
    ...[[b.pc, "print.console"], [b.tc, "timestamp.console"], [b.pf, "print.file"], [b.tf, "timestamp.file"]].map(([v, kind]) =>
      c(`configure: ${kind}.${b.n} misspelled`, R`      ${v} ${key(kind)}`, R`      ${v} = var5.getProperty("org.adl.util.debug.${kind}.${b.n}x");`)),
    c(`${b.n}: console always`, R`    if (javaEqualsIgnoreCase(${b.pc}, "true")) {`, R`    if (true) {`),
    c(`${b.n}: console never`, R`    if (javaEqualsIgnoreCase(${b.pc}, "true")) {`, R`    if (${b.pc} === "never") {`),
    c(`${b.n}: console timestamp always`, R`      if (javaEqualsIgnoreCase(${b.tc}, "true")) {`, R`      if (true) {`),
    c(`${b.n}: console timestamp never`, R`      if (javaEqualsIgnoreCase(${b.tc}, "true")) {`, R`      if (${b.tc} === "never") {`),
    c(`${b.n}: console on another logger`, R`      deref(this.${b.field}).addHandler(${b.ch});`, R`      deref(this.${b.other}).addHandler(${b.ch});`),
    c(`${b.n}: console not added`, R`      deref(this.${b.field}).addHandler(${b.ch});`, ""),
    c(`${b.n}: file always`, R`    if (javaEqualsIgnoreCase(${b.pf}, "true")) {`, R`    if (true) {`),
    c(`${b.n}: file never`, R`    if (javaEqualsIgnoreCase(${b.pf}, "true")) {`, R`    if (${b.pf} === "never") {`),
    c(`${b.n}: file timestamp always`, R`        if (javaEqualsIgnoreCase(${b.tf}, "true")) {`, R`        if (true) {`),
    c(`${b.n}: file timestamp never`, R`        if (javaEqualsIgnoreCase(${b.tf}, "true")) {`, R`        if (${b.tf} === "never") {`),
    c(`${b.n}: another log name`, R`"debug_${b.n}.log";`, R`"debug-${b.n}.log";`),
    c(`${b.n}: log outside config`, R`        const ${b.path} = javaValueOf(var1) + JavaFile.separator + "config" + JavaFile.separator`, R`        const ${b.path} = javaValueOf(var1) + JavaFile.separator + "configs" + JavaFile.separator`),
    c(`${b.n}: always append`, R`FileHandler.new$SZ(${b.path}, var2);`, R`FileHandler.new$SZ(${b.path}, true);`),
    c(`${b.n}: never append`, R`FileHandler.new$SZ(${b.path}, var2);`, R`FileHandler.new$SZ(${b.path}, false);`),
    c(`${b.n}: file on another logger`, R`        deref(this.${b.field}).addHandler(${b.fh});`, R`        deref(this.${b.other}).addHandler(${b.fh});`),
    c(`${b.n}: file not added`, R`        deref(this.${b.field}).addHandler(${b.fh});`, ""),
    c(`${b.n}: another catch message`, R`        System.out.println("${b.msg}" + ${b.ex});`, R`        System.out.println("${b.msg.replace("Error", "error")}" + ${b.ex});`),
    c(`${b.n}: handler failure not caught`, R`        const ${b.ex} = caught($e, "IOException");`, R`        throw $e;`),
  );
}

plants.push(
  h("harness: ADL loggers keep their level", R`      l.setLevel(Level.ALL);
      l.setUseParentHandlers(false);`, R`      l.setUseParentHandlers(false);`),
  h("harness: ADL loggers keep parent handlers", R`      l.setLevel(Level.ALL);
      l.setUseParentHandlers(false);`, R`      l.setLevel(Level.ALL);`),
  h("harness: ADL loggers keep their handlers", R`      for (const h of l.getHandlers()) l.removeHandler(h);`, ""),
  h("harness: locks kept across scenarios", R`    forgetFileHandlerLocks();`, ""),
  h("harness: readsLogConfig ignored", R`      setSystemProperty("java.util.logging.config.class", null);`, ""),
  h("harness: no reset after readsLogConfig", R`      Logger.reset();`, ""),
  h("harness: log step FINER as FINEST", R`            case "FINER": l.finer(msg, src); break;`, R`            case "FINER": l.finest(msg, src); break;`),
  h("harness: handlers step without levels", R`              return [javaName(h), f === null ? null : javaName(f), h.getLevel().getName()];`, R`              return [javaName(h), f === null ? null : javaName(f), "ALL"];`),
  h("harness: handlers step without formatters", R`              return [javaName(h), f === null ? null : javaName(f), h.getLevel().getName()];`, R`              return [javaName(h), null, h.getLevel().getName()];`),
  h("harness: files decoded as Latin-1", R`      return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(b);`, R`      return new TextDecoder("latin1").decode(b);`),
  h("harness: lock files reported", R`    if (/\.lck$/i.test(rel)) continue;`, ""),
);

const faults = [
  c("faults: stream not closed", R`      var30.close();`, ""),
  c("faults: IOException message", R`        System.out.println("IOException " + var39);`, R`        System.out.println("IOException: " + var39);`),
  c("faults: IOException not caught", R`        const var39 = deref(asJava($e));`, R`        throw $e;`),
  c("faults: close before the flags", R`      var6 = var5.getProperty("org.adl.util.debug.print.console.testsuite");`, R`      var30.close();
      var6 = var5.getProperty("org.adl.util.debug.print.console.testsuite");`),
];

function check(list) {
  let bad = 0;
  const names = new Set();
  for (const pl of list) {
    const n = readFileSync(pl.file, "utf8").split(pl.from).length - 1;
    if (n !== 1) { console.log(`from occurs ${n} times: ${pl.name}`); bad++; }
    if (names.has(pl.name)) { console.log("duplicate name " + pl.name); bad++; }
    names.add(pl.name);
  }
  return bad;
}
if (check(plants) + check(faults) > 0) process.exit(1);

const EQUIV = {
  "configure: / before config": "On Windows java.io.File normalizes \"/\" to \"\\\" (WinNTFileSystem.normalize) before FileInputStream opens the path or names it in its FileNotFoundException, and LogManager opens the property's value through File too; the port's JavaFile normalizes the same way, so the file opened and every recorded message are the same. The property's own text differs, and nothing reads it but LogManager. Planted, run and missed 2026-12-07.",
  "harness: ADL loggers keep parent handlers": "No scenario gives the root logger a handler: the harness reads no configuration (java.util.logging.config.class java.lang.Object), and no file a readsLogConfig scenario reads has a handlers key (those scenarios have no log steps besides). A record passed on to the root reaches nothing, on both sides. Planted, run and missed 2026-12-07.",
  "harness: lock files reported": "The port's FileHandler never writes to its .lck file, and an empty file is never reported (a new file's text \"\" equals the empty start). The skip exists for the oracle, where reading a lock file an open handler region-locks fails on Windows. Planted, run and missed 2026-12-07.",
};
const write = (file, list) => {
  const out = { plants: list.filter((pl) => !(pl.name in EQUIV)), equivalent: list.filter((pl) => pl.name in EQUIV).map((pl) => ({ name: pl.name, reason: EQUIV[pl.name] })) };
  writeFileSync(file, JSON.stringify(out, null, 2) + "\n");
  console.log(`${file}: plants ${out.plants.length} equivalent ${out.equivalent.length}`);
};
write("oracle/plants/log-config.json", plants);
write("oracle/plants/log-config-faults.json", faults);
