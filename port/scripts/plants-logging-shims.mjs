// Puts the plants for the logging shims (src/java/logging.ts: SimpleFormatter, handlers, FileHandler, LogManager,
// Logger; src/java/system.ts System.setProperty; src/java/properties.ts Properties; src/java/io.ts
// FileOutputStream's append; and test/lib/memory-fs.ts, the host double, for append and CREATE_NEW) into
// oracle/plants/jdk-shim.json (run against test/jdk-shim.test.ts, jdk-oracle case "logging"), replacing any
// plant of the same name. With an argument, also writes this script's plants alone to that file, for a quick run:
//   node scripts/plants-logging-shims.mjs [.tools/plants-logging.json]
import { readFileSync, writeFileSync } from "node:fs";
const R = String.raw;
const lg = (name, from, to) => ({ name, file: "src/java/logging.ts", from, to });
const sys = (name, from, to) => ({ name, file: "src/java/system.ts", from, to });
const pr = (name, from, to) => ({ name, file: "src/java/properties.ts", from, to });
const io = (name, from, to) => ({ name, file: "src/java/io.ts", from, to });
const mem = (name, from, to) => ({ name, file: "test/lib/memory-fs.ts", from, to });
const plants = [
  // SimpleFormatter.format.
  lg("shim SimpleFormatter: a month misnamed", R`const MONTHS = ["Jan", "Feb",`, R`const MONTHS = ["Jan", "FEB",`),
  // Anchors that hold "${" are single-quoted: a template literal, String.raw included, would interpolate them.
  lg("shim SimpleFormatter: the day unpadded", '${MONTHS[local.getUTCMonth()]} ${two(local.getUTCDate())}', '${MONTHS[local.getUTCMonth()]} ${local.getUTCDate()}'),
  lg("shim SimpleFormatter: twelve o'clock as 0", '${h % 12 === 0 ? 12 : h % 12}', '${h % 12}'),
  lg("shim SimpleFormatter: noon as AM", '${h < 12 ? "AM" : "PM"}', '${h <= 12 ? "AM" : "PM"}'),
  lg("shim SimpleFormatter: UTC, not the default zone", R`const local = new Date(Number(millis) + zone.getOffset(millis));`, R`const local = new Date(Number(millis));`),
  lg("shim SimpleFormatter: minutes unpadded", ':${two(local.getUTCMinutes())}:', ':${local.getUTCMinutes()}:'),
  lg("shim SimpleFormatter: two-digit year", ', ${local.getUTCFullYear()} ', ', ${local.getUTCFullYear() % 100} '),
  lg("shim SimpleFormatter: the method dropped", R`      if (r.getSourceMethodName() !== null) source += " " + r.getSourceMethodName();
`, ""),
  lg("shim SimpleFormatter: no class gives the method", R`      source = r.getLoggerName();`, R`      source = r.getSourceMethodName();`),
  lg("shim SimpleFormatter: a null message printed empty", R`": " + javaValueOf(this.formatMessage(r)) + nl`, R`": " + (this.formatMessage(r) ?? "") + nl`),
  lg("shim SimpleFormatter: the level in lower case", R`return date + " " + javaValueOf(source) + nl + r.getLevel().getLocalizedName()`, R`return date + " " + javaValueOf(source) + nl + r.getLevel().getName().toLowerCase()`),
  lg("shim SimpleFormatter: lines end in LF", R`const nl = deref(System.getProperty("line.separator"));`, R`const nl = "\n";`),
  // LogRecord.
  lg("shim LogRecord: the clock read when the record is made", R`    this.message = message;
    this.parameters = parameters;
  }`, R`    this.message = message;
    this.parameters = parameters;
    this.millis = hostCurrentTimeMillis();
  }`),
  // Handler, StreamHandler, ErrorManager.
  lg("shim Handler: the level not compared", R`return !(r.getLevel().intValue() < levelValue || levelValue === Level.OFF.intValue());`, R`return !(levelValue === Level.OFF.intValue());`),
  lg("shim Handler: OFF passes a record at OFF", R`return !(r.getLevel().intValue() < levelValue || levelValue === Level.OFF.intValue());`, R`return !(r.getLevel().intValue() < levelValue);`),
  lg("shim StreamHandler: a format failure thrown", R`      this.reportError(e, FORMAT_FAILURE);
      return;`, R`      throw e;`),
  lg("shim ErrorManager: every error reported", R`    if (this.errorReported) return;
`, ""),
  lg("shim ErrorManager: the format failure's code", R`const FORMAT_FAILURE = 5;`, R`const FORMAT_FAILURE = 4;`),
  lg("shim StreamHandler: publish after close", R`    if (this.writer === null || r === null) return false;`, R`    if (r === null) return false;`),
  lg("shim StreamHandler: a null record published", R`    if (this.writer === null || r === null) return false;`, R`    if (this.writer === null) return false;`),
  lg("shim StreamHandler: no head written", R`      if (!this.doneHeader) {
        deref(this.writer).write(deref(this.getFormatter()).getHead(this));
        this.doneHeader = true;
      }
      deref(this.writer).write(msg);`, R`      deref(this.writer).write(msg);`),
  lg("shim StreamHandler: no tail written", R`      this.writer.write(deref(this.getFormatter()).getTail(this));
`, ""),
  // ConsoleHandler.
  lg("shim ConsoleHandler: level ALL by default", R`this.setLevel(levelProperty(cls + ".level", Level.INFO));`, R`this.setLevel(levelProperty(cls + ".level", Level.ALL));`),
  lg("shim ConsoleHandler: close closes", R`  override close(): void {
    this.flush();
  }`, R`  override close(): void {
    super.close();
  }`),
  lg("shim ConsoleHandler: System.out", R`write: (s) => System.err.print(s)`, R`write: (s) => System.out.print(s)`),
  lg("shim LogManager: a handler level untrimmed", R`  return Level.findLevel(v.trim()) ?? dflt;`, R`  return Level.findLevel(v) ?? dflt;`),
  // FileHandler.
  lg("shim FileHandler: level INFO by default", R`this.setLevel(levelProperty(cls + ".level", Level.ALL));`, R`this.setLevel(levelProperty(cls + ".level", Level.INFO));`),
  lg("shim FileHandler: no flush after publish", R`    super.publish(r);
    this.flush();
  }

  /** close(): the tail`, R`    super.publish(r);
  }

  /** close(): the tail`),
  lg("shim FileHandler: / not a separator", R`      if (ch === "/") {`, R`      if (false) {`),
  lg("shim FileHandler: %g as g", R`          word += "0";`, R`          word += "g";`),
  lg("shim FileHandler: %u always 0", R`          word += String(unique);`, R`          word += "0";`),
  lg("shim FileHandler: %% kept", R`          word += "%";`, R`          word += "%%";`),
  lg("shim FileHandler: %U not a token", R`const ch2 = ix < p.length ? p[ix].toLowerCase() : "";`, R`const ch2 = ix < p.length ? p[ix] : "";`),
  lg("shim FileHandler: the number added after %u", R`if (unique > 0 && !sawu) word += "." + unique;`, R`if (unique > 0) word += "." + unique;`),
  lg("shim FileHandler: a held lock taken again", R`      if (locks.has(lockFileName)) continue;
`, ""),
  lg("shim FileHandler: the lock limit's message", R`"Couldn't get lock for " + this.pattern + ", maxLocks: " + MAX_LOCKS`, R`"Couldn't get lock for " + this.pattern`),
  lg("shim FileHandler: 99 locks", R`const MAX_LOCKS = 100;`, R`const MAX_LOCKS = 99;`),
  lg("shim FileHandler: a folder at the lock as a missing folder", R`if (made.reason === "Access is denied") throwJava("AccessDeniedException", lockFileName);`, R`if (made.reason === "Access is denied") throwJava("NoSuchFileException", lockFileName);`),
  lg("shim FileHandler: a missing folder names the log", R`        throwJava("NoSuchFileException", lockFileName);`, R`        throwJava("NoSuchFileException", this.generate(unique).getPath());`),
  lg("shim FileHandler: a stale lock passed over", R`      if (made !== "created" && made !== "exists") {`, R`      if (made === "exists") continue;
      if (made !== "created") {`),
  lg("shim FileHandler: the lock not held", R`      locks.add(lockFileName);
`, ""),
  lg("shim FileHandler: close keeps the lock held", R`    locks.delete(this.lockFileName);
`, ""),
  lg("shim FileHandler: close keeps the lock file", R`    fileSystem("FileHandler").deleteFile(this.lockFileName);
`, ""),
  lg("shim FileHandler: a second close releases the lock again", R`    this.lockFileName = null;
  }`, R`  }`),
  io("shim FileOutputStream(String, boolean): append ignored", R`(append ? host.openForAppend(path) : host.openForWrite(path))`, R`host.openForWrite(path)`),
  // UTF-8 writer.
  lg("shim FileHandler writer: a high surrogate not held", R`      if (last >= 0xd800 && last <= 0xdbff) {`, R`      if (false) {`),
  lg("shim FileHandler writer: a held surrogate dropped at close", R`      this.out.write$BII(Uint8Array.of(0x3f), 0, 1);
`, ""),
  lg("shim FileHandler writer: a lone surrogate as U+FFFD", R`[\udc00-\udfff]/g, "?")`, R`[\udc00-\udfff]/g, "�")`),
  // LogManager and Logger.
  lg("shim LogManager: config.class java.lang.Object reads the file", R`      if (cname === "java.lang.Object") return;`, R`      if (cname === "java.lang.Object") {} else`),
  lg("shim LogManager: reset before the file opens", R`    const input = JavaFileInputStream.new$S(fname);`, R`    Logger.reset();
    const input = JavaFileInputStream.new$S(fname);`),
  lg("shim LogManager: reset leaves handlers open", R`      for (const h of hs) h.close();
`, ""),
  lg("shim LogManager: reset leaves the root's level unset", R`      l.level = l === Logger.root ? Level.INFO : null;`, R`      l.level = null;`),
  lg("shim LogManager: reset keeps the properties", R`  static reset(): void {
    config.clear();
`, R`  static reset(): void {
`),
  lg("shim LogManager: the root's handlers not made after a read", R`    Logger.rootHandlersMade = false;
  }`, R`  }`),
  lg("shim LogManager: the root's handlers made at each ask", R`    if (this === Logger.root && !Logger.rootHandlersMade) {
      Logger.rootHandlersMade = true;
`, R`    if (this === Logger.root && !Logger.rootHandlersMade) {
`),
  lg("shim LogManager: the root handler's level trimmed", R`          const l = Level.findLevel(levs);`, R`          const l = Level.findLevel(levs.trim());`),
  lg("shim LogManager: a bad level unreported", R`        System.err.println("Bad level value for property: " + key);
`, ""),
  lg("shim LogManager: existing loggers keep their level", R`      if (l !== undefined) l.level = level;`, R`      if (l !== undefined) {}`),
  lg("shim Logger: a new logger ignores its configured level", R`      if (configured !== undefined) l.level = Level.findLevel(configured.trim());`, R`      if (configured !== undefined) {}`),
  lg("shim Level.findLevel: numbers name no level", R`      for (const l of Level.known) if (l.value === n) return l;`, R`      return null;`),
  lg("shim Logger: parent handlers despite setUseParentHandlers(false)", R`if (this.useParentHandlers && this !== Logger.root)`, R`if (this !== Logger.root)`),
  lg("shim Logger: the level not compared", R`if (r.getLevel().intValue() < this.effectiveLevel().intValue() || this.effectiveLevel() === Level.OFF) return;`, R`if (this.effectiveLevel() === Level.OFF) return;`),
  lg("shim Logger: OFF passes a record at OFF", R`if (r.getLevel().intValue() < this.effectiveLevel().intValue() || this.effectiveLevel() === Level.OFF) return;`, R`if (r.getLevel().intValue() < this.effectiveLevel().intValue()) return;`),
  // System.setProperty and Properties.
  sys("shim System.setProperty: the new value returned", R`    properties.set(key, value);
    return previous;`, R`    properties.set(key, value);
    return value;`),
  sys("shim System.setProperty: a null key's message", R`throwJava("NullPointerException", "key can't be null");`, R`throwJava("NullPointerException");`),
  sys("shim System.setProperty: an empty key allowed", R`    if (key === "") throwJava("IllegalArgumentException", "key can't be empty");
`, ""),
  sys("shim System.setProperty: a null value allowed", R`    if (value === null) throwJava("NullPointerException");
    if (key === "line.separator")`, R`    if (key === "line.separator")`),
  pr("shim Properties.getProperty: a null key gives null", R`  getProperty(key: string | null): string | null {
    if (key === null) throwJava("NullPointerException");
`, R`  getProperty(key: string | null): string | null {
`),
  // The host double.
  mem("memory-fs createNew: a folder as an existing file", R`if (a.names.length === 0 || this.entries.get(MemoryFileSystem.key(a))?.kind === "directory") return { reason: "Access is denied" };`, R`if (a.names.length === 0 || this.entries.get(MemoryFileSystem.key(a))?.kind === "directory") return "exists";`),
  mem("memory-fs openForAppend: writes from the start", R`    this.handles.get(r.handle)!.pos = kept.length;
`, ""),
  mem("memory-fs openForAppend: the old bytes dropped", R`    if (e?.kind === "file") e.bytes = kept;
`, ""),
];
// Planted, run and missed, then found to change nothing a caller can see.
const EQUIV = {
  "shim FileHandler: no flush after publish":
    "The port's FileHandler writer keeps no buffer: each write is encoded and handed to FileOutputStream, which passes the bytes to the host at once, and its flush() does nothing (as in Java, a held high surrogate stays held through a flush). The flush empties Java's BufferedOutputStream, which the port does not have, so the file holds the same bytes after a publish with or without it. Planted and run (jdk-oracle case logging: the files read after publishes in six cases): missed.",
  "shim FileHandler: / not a separator":
    "java.io.File turns \"/\" into \"\\\" and collapses repeated separators, so the pieces generate() joins with File(File, String) name the same path as the whole pattern read as one File, for every pattern test/lib/memory-fs.ts models. The two differ only for a pattern that starts with \"//\": split, it is resolved against the current drive's root; whole, it stays a UNC name. The oracle cannot record that (it would write to C:\\ or ask the network) and the memory file system refuses root-relative paths. LogConfig, the only ADL caller (searched decompiled/cfr for FileHandler), builds its pattern with File.separator. Planted and run (jdk-oracle case logging: \"/\" patterns in one case): missed.",
  "shim Logger: OFF passes a record at OFF":
    "No record at Level.OFF reaches Logger.log: the port's Logger makes records only in severe ... finest and entering/exiting, the methods ADL calls, and ADL passes no level of its own (searched decompiled/cfr: no Level.OFF, no log, logp or logrb call). Every record is below OFF's value, so a logger at OFF already refuses it by the level comparison. Planted and run (jdk-oracle case logging: a logger at OFF given SEVERE): missed.",
};
const f = "oracle/plants/jdk-shim.json";
const j = JSON.parse(readFileSync(f, "utf8"));
const mine = new Set(plants.map((x) => x.name));
const live = plants.filter((x) => !(x.name in EQUIV));
const equivalent = plants.filter((x) => x.name in EQUIV).map((x) => ({ name: x.name, reason: EQUIV[x.name] }));
j.plants = [...j.plants.filter((x) => !mine.has(x.name)), ...live];
j.equivalent = [...(j.equivalent ?? []).filter((x) => !mine.has(x.name)), ...equivalent];
writeFileSync(f, JSON.stringify(j, null, 2) + "\n");
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify({ plants: live, equivalent }, null, 2) + "\n");
console.log("jdk-shim plants", j.plants.length, "of which this script's", live.length, "equivalent", equivalent.length);
