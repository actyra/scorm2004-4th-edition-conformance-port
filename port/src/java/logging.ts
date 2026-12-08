/**
 * The part of java.util.logging that ADL's code touches: Logger.getLogger, entering/exiting, the level
 * methods, handlers, levels, LogManager.readConfiguration over ADL's adllog.properties, and the
 * LogRecord/Formatter surface its ADLSimpleFormatter reads. LogConfig (org.adl.util.debug) is the one ADL
 * class that configures it: it reads the configuration, then adds ConsoleHandlers and FileHandlers with
 * SimpleFormatter or ADLSimpleFormatter to its six loggers.
 *
 * Records. Every call builds the record the JDK would build: logger name, level, source class, source
 * method, message, parameters. entering/exiting name the source explicitly, as ADL's calls do. For
 * info/finer/finest/severe/... the JDK *infers* the source from the call stack (the first frame outside
 * java.util.logging); TypeScript cannot, so those calls pass it: `log.info(msg, at("validateSCO"))`,
 * with `at = sourceOf("org.adl.testsuite.rte.sco.SCORTETester")` defined once per module.
 *
 * Every record also goes to `Logger.recordSink` when one is installed, before any level check. The
 * equivalence replay installs one; the oracle captures the original's records the same way (a handler
 * at Level.ALL), so both sides record everything the code logs, whatever the configuration prints.
 *
 * Handlers, configuration and SimpleFormatter follow Java 8's code (java.util.logging in the 1.8.0_491
 * runtime), checked against that runtime by jdk-oracle case "logging" (oracle/jdk-oracle.js):
 * - LogManager.readConfiguration(): with the system property java.util.logging.config.class set, it makes
 *   an instance of that class and returns, reading nothing (the oracle's harness sets java.lang.Object, so
 *   that LogConfig cannot reset its capture handler; the replay sets the same). Otherwise it opens the file
 *   java.util.logging.config.file names (a missing file is FileNotFoundException, before anything is
 *   reset), resets (every logger's handlers are removed and closed, every level cleared, the root's set to
 *   INFO), loads the properties and sets "<name>.level" on the loggers that exist ("Bad level value for
 *   property: <key>" on System.err for a value that names no level). The root's handlers ("handlers") are
 *   made when the root is first asked for them, as Java's are.
 * - FileHandler(String pattern, boolean append): a lock file "<name>.lck" made with CREATE_NEW, the name
 *   numbered ".1", ".2", ... while this JVM holds a lock of that name, up to 100 ("Couldn't get lock for
 *   <pattern>, maxLocks: 100"); a lock file left from an earlier run is taken over. A lock that cannot be
 *   made is NoSuchFileException (a missing folder) or AccessDeniedException (a folder of that name); the log
 *   itself is opened next (FileNotFoundException when it cannot be, and the lock stays held, as Java leaks
 *   it, so the next handler for the pattern is numbered).
 *   Each publish writes the formatted record and flushes; close() writes the tail, closes and deletes the
 *   lock. The writer encodes in the default charset, UTF-8: the oracle's JVM runs with file.encoding=UTF-8
 *   (oracle/run-oracle.ts); a Windows applet's JVM would use windows-1252, which differs only outside ASCII.
 * - SimpleFormatter.format: Java 8's default format, "%1$tb %1$td, %1$tY %1$tl:%1$tM:%1$tS %1$Tp %2$s%n
 *   %4$s: %5$s%6$s%n", in the default zone and en_US.
 * Not ported, refused with a plain Error: a format given by java.util.logging.SimpleFormatter.format, "%t"
 * and "%h" in a FileHandler pattern, handler classes other than ConsoleHandler among the root's "handlers",
 * "config" classes, and XMLFormatter's output (FileHandler's default formatter, which LogConfig always
 * replaces before anything is written).
 */
import { hostCurrentTimeMillis } from "./Date.ts";
import { JavaFile, JavaFileInputStream, JavaFileOutputStream, fileSystem } from "./io.ts";
import { parseProperties, readPropertiesText } from "./properties.ts";
import { JavaException, deref, javaValueOf, throwJava } from "./runtime.ts";
import { System } from "./system.ts";
import { JavaTimeZone } from "./TimeZone.ts";

export class Level {
  static readonly $javaName: string = "java.util.logging.Level";
  static readonly OFF = new Level("OFF", 2147483647);
  static readonly SEVERE = new Level("SEVERE", 1000);
  static readonly WARNING = new Level("WARNING", 900);
  static readonly INFO = new Level("INFO", 800);
  static readonly CONFIG = new Level("CONFIG", 700);
  static readonly FINE = new Level("FINE", 500);
  static readonly FINER = new Level("FINER", 400);
  static readonly FINEST = new Level("FINEST", 300);
  static readonly ALL = new Level("ALL", -2147483648);
  private static readonly known: readonly Level[] = [Level.OFF, Level.SEVERE, Level.WARNING, Level.INFO, Level.CONFIG, Level.FINE, Level.FINER, Level.FINEST, Level.ALL];

  readonly name: string;
  readonly value: number;
  private constructor(name: string, value: number) {
    this.name = name;
    this.value = value;
  }

  getName(): string {
    return this.name;
  }
  /** English names: the suite ran with an English locale (see docs/design). */
  getLocalizedName(): string {
    return this.name;
  }
  intValue(): number {
    return this.value;
  }
  toString(): string {
    return this.name;
  }
  /**
   * Level.findLevel, as LogManager's getLevelProperty uses it: a standard level by name or by value, null
   * for anything else. A value that is a number but no standard level's would make a new Level in Java; no
   * ADL configuration has one, so it is refused.
   */
  static findLevel(s: string): Level | null {
    for (const l of Level.known) if (l.name === s) return l;
    if (/^[+-]?\d+$/.test(s)) {
      const n = Number(s);
      for (const l of Level.known) if (l.value === n) return l;
      throw new Error(`Level ${s}: a level made from a number is not supported by the port`);
    }
    return null;
  }
  /** Level.parse for the names that occur in properties files (numbers too, as the JDK allows). */
  static parse(s: string): Level {
    const l = Level.findLevel(s.trim());
    if (l === null) throw new Error("Bad level \"" + s.trim() + "\""); // IllegalArgumentException in the JDK; never reached by ADL's file
    return l;
  }
}

export interface SourceRef {
  cls: string;
  method: string;
}

/** Binds a class's binary name, so call sites can name only the method: `at("run")`. */
export function sourceOf(cls: string): (method: string) => SourceRef {
  return (method) => ({ cls, method });
}

export class LogRecord {
  static readonly $javaName: string = "java.util.logging.LogRecord";
  loggerName: string | null;
  readonly level: Level;
  sourceClassName: string | null;
  sourceMethodName: string | null;
  readonly message: string | null;
  parameters: readonly string[] | null;
  /**
   * The record's time. Java's constructor reads System.currentTimeMillis(); the port reads the host's clock
   * when the time is first asked for (getMillis), which on its one thread is when a handler formats the
   * record, right after it was made, so every log call need not read the clock.
   */
  private millis: bigint | null = null;
  /**
   * new LogRecord(Level, String): no logger name, source or parameters. Java 8 checks the level first
   * (level.getClass(): NullPointerException for a null one). Its getSourceClassName and
   * getSourceMethodName infer a caller lazily, from the first frame after a java.util.logging.Logger frame,
   * until a setter runs; a record built directly and handed to a formatter has no Logger frame below it, so
   * it infers none and both stay null, as here. The harness's logRecord step builds records this way.
   */
  static new$OS(level: Level | null, msg: string | null): LogRecord {
    return new LogRecord(null, deref(level), null, null, msg, null);
  }
  setLoggerName(name: string | null): void {
    this.loggerName = name;
  }
  setSourceClassName(name: string | null): void {
    this.sourceClassName = name;
  }
  setSourceMethodName(name: string | null): void {
    this.sourceMethodName = name;
  }
  setParameters(parameters: readonly string[] | null): void {
    this.parameters = parameters;
  }
  setMillis(millis: bigint): void {
    this.millis = millis;
  }
  getMillis(): bigint {
    if (this.millis === null) this.millis = hostCurrentTimeMillis();
    return this.millis;
  }
  constructor(loggerName: string | null, level: Level, sourceClassName: string | null, sourceMethodName: string | null, message: string | null, parameters: readonly string[] | null) {
    this.loggerName = loggerName;
    this.level = level;
    this.sourceClassName = sourceClassName;
    this.sourceMethodName = sourceMethodName;
    this.message = message;
    this.parameters = parameters;
  }
  getLoggerName(): string | null {
    return this.loggerName;
  }
  getLevel(): Level {
    return this.level;
  }
  getSourceClassName(): string | null {
    return this.sourceClassName;
  }
  getSourceMethodName(): string | null {
    return this.sourceMethodName;
  }
  getMessage(): string | null {
    return this.message;
  }
  getParameters(): readonly string[] | null {
    return this.parameters;
  }
}

export abstract class Formatter {
  static readonly $javaName: string = "java.util.logging.Formatter";
  abstract format(r: LogRecord): string;
  /** Formatter.getHead(Handler): "" unless a formatter overrides it. */
  getHead(_h: Handler): string {
    return "";
  }
  /** Formatter.getTail(Handler): "" unless a formatter overrides it. */
  getTail(_h: Handler): string {
    return "";
  }
  /**
   * Formatter.formatMessage, as Java 8 has it for a record with no resource bundle (Logger.getLogger(name)
   * gives none, and ADL names none): with no parameters, the message as it is, null included (the null
   * makes no NullPointerException: the method returns before it looks into the message). A record with
   * parameters goes through java.text.MessageFormat, which this path does not port: MessageFormat.ts has only the subset Xerces's XMLMessageFormatter uses, and no ADL
   * call logs parameters (searched decompiled/cfr for log, logp, logrb and three-argument entering/exiting:
   * every entering and exiting has two String arguments), so it is refused with a plain Error.
   */
  formatMessage(r: LogRecord): string | null {
    const format = r.getMessage();
    const p = r.getParameters();
    if (p === null || p.length === 0) return format;
    throw new Error("Formatter.formatMessage of a record with parameters (java.text.MessageFormat) is not supported by the port");
  }
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/**
 * java.util.logging.SimpleFormatter: Java 8's default format (header). ADLSimpleFormatter extends it and
 * overrides format. Java reads the format once, when the class is initialized, from the system property
 * java.util.logging.SimpleFormatter.format and then from the logging configuration; the port carries only
 * the default and refuses a record when either is set.
 */
export class SimpleFormatter extends Formatter {
  static override readonly $javaName: string = "java.util.logging.SimpleFormatter";
  format(r: LogRecord): string {
    const key = "java.util.logging.SimpleFormatter.format";
    if (System.getProperty(key) !== null || config.has(key)) throw new Error(`SimpleFormatter: a format given by ${key} is not supported by the port`);
    const millis = r.getMillis();
    const zone = JavaTimeZone.getDefault();
    const local = new Date(Number(millis) + zone.getOffset(millis));
    const two = (v: number): string => String(v).padStart(2, "0");
    const h = local.getUTCHours();
    const date = `${MONTHS[local.getUTCMonth()]} ${two(local.getUTCDate())}, ${local.getUTCFullYear()} ${h % 12 === 0 ? 12 : h % 12}:${two(local.getUTCMinutes())}:${two(local.getUTCSeconds())} ${h < 12 ? "AM" : "PM"}`;
    let source: string | null;
    if (r.getSourceClassName() !== null) {
      source = r.getSourceClassName();
      if (r.getSourceMethodName() !== null) source += " " + r.getSourceMethodName();
    } else {
      source = r.getLoggerName();
    }
    const nl = deref(System.getProperty("line.separator"));
    return date + " " + javaValueOf(source) + nl + r.getLevel().getLocalizedName() + ": " + javaValueOf(this.formatMessage(r)) + nl;
  }
}

/** java.util.logging.XMLFormatter, FileHandler's default formatter: its output is not ported (header). */
export class XMLFormatter extends Formatter {
  static override readonly $javaName: string = "java.util.logging.XMLFormatter";
  format(_r: LogRecord): string {
    throw new Error("XMLFormatter is not supported by the port");
  }
  override getHead(_h: Handler): string {
    throw new Error("XMLFormatter is not supported by the port");
  }
  override getTail(_h: Handler): string {
    throw new Error("XMLFormatter is not supported by the port");
  }
}

/** LogManager's properties, as the last readConfiguration that read a file left them. */
const config = new Map<string, string>();

/** LogManager.getLevelProperty: the trimmed value as a standard level, or the default when unset or bad. */
function levelProperty(name: string, dflt: Level): Level {
  const v = config.get(name);
  if (v === undefined) return dflt;
  return Level.findLevel(v.trim()) ?? dflt;
}

/** The properties a handler's configure() reads that the port does not carry: refused when set. */
function refuseHandlerProperty(cls: string, prop: string, allowed: string | null = null): void {
  const v = config.get(cls + "." + prop);
  if (v !== undefined && v.trim() !== allowed) throw new Error(`${cls}.${prop} = ${v} is not supported by the port`);
}

export abstract class Handler {
  static readonly $javaName: string = "java.util.logging.Handler";
  private level: Level = Level.ALL;
  private formatter: Formatter | null = null;
  /** ErrorManager: reports the first error only. */
  private errorReported = false;
  setLevel(l: Level | null): void {
    this.level = deref(l);
  }
  getLevel(): Level {
    return this.level;
  }
  /** setFormatter(Formatter): a null one is NullPointerException (Java calls getClass() on it). */
  setFormatter(f: Formatter | null): void {
    this.formatter = deref(f);
  }
  getFormatter(): Formatter | null {
    return this.formatter;
  }
  /** isLoggable(LogRecord), for a record StreamHandler has checked is not null; no filter is ever set. */
  isLoggable(r: LogRecord): boolean {
    const levelValue = this.level.intValue();
    return !(r.getLevel().intValue() < levelValue || levelValue === Level.OFF.intValue());
  }
  /**
   * reportError: ErrorManager.error, which prints "java.util.logging.ErrorManager: <code>" and the trace on
   * System.err the first time and nothing after.
   */
  protected reportError(e: unknown, code: number): void {
    // Java's handlers catch Exception; anything else here is the port refusing, which must not be swallowed.
    if (!(e instanceof JavaException)) throw e;
    if (this.errorReported) return;
    this.errorReported = true;
    System.err.println("java.util.logging.ErrorManager: " + code);
    e.printStackTrace();
  }
  abstract publish(r: LogRecord | null): void;
  abstract flush(): void;
  abstract close(): void;
}

/** ErrorManager's codes. */
const WRITE_FAILURE = 1;
const CLOSE_FAILURE = 3;
const FORMAT_FAILURE = 5;

/**
 * The text a StreamHandler's writer has taken in the default charset, UTF-8 (header): characters are
 * encoded as they are written, a high surrogate that ends a write is held for the next one (and written
 * as "?" by close() when none comes), and a lone surrogate is "?", UTF-8's replacement.
 */
class Utf8Writer {
  private held: string | null = null;
  private readonly out: JavaFileOutputStream;
  constructor(out: JavaFileOutputStream) {
    this.out = out;
  }
  write(s: string): void {
    let text = (this.held ?? "") + s;
    this.held = null;
    if (text.length > 0) {
      const last = text.charCodeAt(text.length - 1);
      if (last >= 0xd800 && last <= 0xdbff) {
        this.held = text[text.length - 1];
        text = text.slice(0, -1);
      }
    }
    if (text.length === 0) return;
    const bytes = new TextEncoder().encode(text.replace(/[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g, "?"));
    this.out.write$BII(bytes, 0, bytes.length);
  }
  flush(): void {
    this.out.flush();
  }
  close(): void {
    if (this.held !== null) {
      this.held = null;
      this.out.write$BII(Uint8Array.of(0x3f), 0, 1);
    }
    this.out.close();
  }
}

/** java.util.logging.StreamHandler, the part ConsoleHandler and FileHandler run. */
abstract class StreamHandler extends Handler {
  protected writer: { write(s: string): void; flush(): void; close(): void } | null = null;
  private doneHeader = false;

  protected setWriter(w: { write(s: string): void; flush(): void; close(): void }): void {
    this.flushAndClose();
    this.writer = w;
    this.doneHeader = false;
  }
  override isLoggable(r: LogRecord | null): boolean {
    if (this.writer === null || r === null) return false;
    return super.isLoggable(r);
  }
  publish(r: LogRecord | null): void {
    if (!this.isLoggable(r)) return;
    let msg: string;
    try {
      msg = deref(this.getFormatter()).format(deref(r));
    } catch (e) {
      this.reportError(e, FORMAT_FAILURE);
      return;
    }
    try {
      if (!this.doneHeader) {
        deref(this.writer).write(deref(this.getFormatter()).getHead(this));
        this.doneHeader = true;
      }
      deref(this.writer).write(msg);
    } catch (e) {
      this.reportError(e, WRITE_FAILURE);
    }
  }
  /**
   * flush(). Java reports a failed flush (FLUSH_FAILURE); the port's writers cannot fail one (a
   * FileOutputStream keeps no buffer, System.err's sink takes text as it comes), so nothing is caught.
   */
  flush(): void {
    if (this.writer === null) return;
    this.writer.flush();
  }
  protected flushAndClose(): void {
    if (this.writer === null) return;
    try {
      if (!this.doneHeader) {
        this.writer.write(deref(this.getFormatter()).getHead(this));
        this.doneHeader = true;
      }
      this.writer.write(deref(this.getFormatter()).getTail(this));
      this.writer.flush();
      this.writer.close();
    } catch (e) {
      this.reportError(e, CLOSE_FAILURE);
    }
    this.writer = null;
  }
  close(): void {
    this.flushAndClose();
  }
}

/**
 * java.util.logging.ConsoleHandler: level from java.util.logging.ConsoleHandler.level (INFO by default), a
 * SimpleFormatter, System.err. Each publish is flushed; close() only flushes (System.err stays open).
 */
export class ConsoleHandler extends StreamHandler {
  static override readonly $javaName: string = "java.util.logging.ConsoleHandler";
  constructor() {
    super();
    const cls = "java.util.logging.ConsoleHandler";
    this.setLevel(levelProperty(cls + ".level", Level.INFO));
    refuseHandlerProperty(cls, "filter");
    refuseHandlerProperty(cls, "formatter", "java.util.logging.SimpleFormatter");
    refuseHandlerProperty(cls, "encoding");
    this.setFormatter(new SimpleFormatter());
    this.writer = { write: (s) => System.err.print(s), flush: () => {}, close: () => {} };
  }
  /** new ConsoleHandler(). */
  static new$(): ConsoleHandler {
    return new ConsoleHandler();
  }
  override publish(r: LogRecord | null): void {
    super.publish(r);
    this.flush();
  }
  override close(): void {
    this.flush();
  }
}

/** FileHandler.locks: the lock files this JVM holds. */
const locks = new Set<string>();

/**
 * Forgets the locks held (test support). The oracle gives each call scenario a fresh folder, so a lock its JVM
 * still holds from an earlier scenario never names a later one's file; the replay's folder is "${FILES}" in
 * every scenario, so it forgets them at each scenario's start instead.
 */
export function forgetFileHandlerLocks(): void {
  locks.clear();
}
/** FileHandler.MAX_LOCKS, the maxLocks used when java.util.logging.FileHandler.maxLocks is unset (it is refused). */
const MAX_LOCKS = 100;

/** java.util.logging.FileHandler, the FileHandler(String pattern, boolean append) constructor (header). */
export class FileHandler extends StreamHandler {
  static override readonly $javaName: string = "java.util.logging.FileHandler";
  private readonly pattern: string;
  private lockFileName: string | null = null;

  private constructor(pattern: string) {
    super();
    this.pattern = pattern;
  }

  /** new FileHandler(String pattern, boolean append). */
  static new$SZ(pattern: string | null, append: boolean): FileHandler {
    if (deref(pattern).length < 1) throwJava("IllegalArgumentException");
    const h = new FileHandler(pattern!);
    h.configure();
    h.openFiles(append);
    return h;
  }

  /** configure(): the class's logging properties; limit, count and the pattern are the constructor's. */
  private configure(): void {
    const cls = "java.util.logging.FileHandler";
    this.setLevel(levelProperty(cls + ".level", Level.ALL));
    refuseHandlerProperty(cls, "filter");
    refuseHandlerProperty(cls, "formatter", "java.util.logging.XMLFormatter");
    refuseHandlerProperty(cls, "encoding");
    refuseHandlerProperty(cls, "maxLocks");
    this.setFormatter(new XMLFormatter());
  }

  /** generate(pattern, generation 0, unique) with count 1: the name as File builds it. */
  private generate(unique: number): JavaFile {
    let file: JavaFile | null = null;
    let word = "";
    let sawu = false;
    const p = this.pattern;
    for (let ix = 0; ix < p.length; ) {
      const ch = p[ix];
      ix++;
      const ch2 = ix < p.length ? p[ix].toLowerCase() : "";
      if (ch === "/") {
        file = file === null ? new JavaFile(word) : JavaFile.new$FS(file, word);
        word = "";
        continue;
      } else if (ch === "%") {
        if (ch2 === "t" || ch2 === "h") throw new Error(`FileHandler pattern ${p}: %t and %h are not supported by the port`);
        if (ch2 === "g") {
          word += "0";
          ix++;
          continue;
        } else if (ch2 === "u") {
          word += String(unique);
          ix++;
          sawu = true;
          continue;
        } else if (ch2 === "%") {
          word += "%";
          ix++;
          continue;
        }
      }
      word += ch;
    }
    if (unique > 0 && !sawu) word += "." + unique;
    if (word.length > 0) file = file === null ? new JavaFile(word) : JavaFile.new$FS(file, word);
    return deref(file);
  }

  /** openFiles(): the lock, then the log (header). */
  private openFiles(append: boolean): void {
    const fs = fileSystem("FileHandler");
    let unique = -1;
    for (;;) {
      unique++;
      if (unique > MAX_LOCKS) throwJava("IOException", "Couldn't get lock for " + this.pattern + ", maxLocks: " + MAX_LOCKS);
      const lockFileName = this.generate(unique).getPath() + ".lck";
      if (locks.has(lockFileName)) continue;
      const made = fs.createNew(lockFileName);
      // "exists": a lock file left from an earlier run. Java reopens it to append (it is a file, and its folder
      // is writable, or the host would have refused) and takes it: no other process holds a lock in the port,
      // so the tryLock that follows succeeds. A refusal is FileChannel.open's exception, thrown out of the
      // constructor: Windows' "path not found" is NoSuchFileException (a missing folder), "access denied"
      // AccessDeniedException (a folder at the lock's name); jdk-oracle case "logging".
      if (made !== "created" && made !== "exists") {
        if (made.reason === "Access is denied") throwJava("AccessDeniedException", lockFileName);
        if (made.reason !== "The system cannot find the path specified") throw new Error(`FileHandler: making the lock ${lockFileName} failed with "${made.reason}", which the port does not map`);
        throwJava("NoSuchFileException", lockFileName);
      }
      locks.add(lockFileName);
      this.lockFileName = lockFileName;
      break;
    }
    // Java opens the log directly when appending, and through rotate() otherwise, whose failure is kept by
    // the InitializationErrorManager and thrown at the end: the same exception either way.
    const name = this.generate(unique).getPath();
    this.setWriter(new Utf8Writer(JavaFileOutputStream.new$SZ(name, append)));
  }

  override publish(r: LogRecord | null): void {
    if (!this.isLoggable(r)) return;
    super.publish(r);
    this.flush();
  }

  /** close(): the tail and the close, then the lock released and its file deleted. */
  override close(): void {
    super.close();
    if (this.lockFileName === null) return;
    locks.delete(this.lockFileName);
    fileSystem("FileHandler").deleteFile(this.lockFileName);
    this.lockFileName = null;
  }
}

export class Logger {
  static readonly $javaName: string = "java.util.logging.Logger";
  /** Receives every record before level checks (installed by the equivalence replay). */
  static recordSink: ((r: LogRecord) => void) | null = null;
  private static readonly loggers = new Map<string, Logger>();
  private static readonly root = new Logger("");
  /** LogManager.initializedGlobalHandlers: whether the root's configured handlers were made. */
  private static rootHandlersMade = true;

  private level: Level | null = null;
  private readonly handlers: Handler[] = [];
  private useParentHandlers = true;

  private readonly name: string;
  private constructor(name: string) {
    this.name = name;
  }

  static getLogger(name: string): Logger {
    if (name === "") return Logger.root;
    let l = Logger.loggers.get(name);
    if (!l) {
      l = new Logger(name);
      Logger.loggers.set(name, l);
      const configured = config.get(name + ".level");
      if (configured !== undefined) l.level = Level.findLevel(configured.trim());
    }
    return l;
  }

  getName(): string {
    return this.name;
  }
  setLevel(l: Level | null): void {
    this.level = l;
  }
  getLevel(): Level | null {
    return this.level;
  }
  /** addHandler(Handler): a null handler is NullPointerException. */
  addHandler(h: Handler | null): void {
    this.handlers.push(deref(h));
  }
  removeHandler(h: Handler | null): void {
    const i = h === null ? -1 : this.handlers.indexOf(h);
    if (i >= 0) this.handlers.splice(i, 1);
  }
  getHandlers(): Handler[] {
    return [...this.accessHandlers()];
  }
  setUseParentHandlers(b: boolean): void {
    this.useParentHandlers = b;
  }
  getUseParentHandlers(): boolean {
    return this.useParentHandlers;
  }

  /** The handlers, the root's configured ones made first if they are not yet (initializeGlobalHandlers). */
  private accessHandlers(): Handler[] {
    if (this === Logger.root && !Logger.rootHandlersMade) {
      Logger.rootHandlersMade = true;
      for (const name of (config.get("handlers") ?? "").split(/[\s,]+/).filter((x) => x !== "")) {
        if (name !== "java.util.logging.ConsoleHandler") throw new Error(`LogManager handlers: ${name} is not supported by the port`);
        const h = new ConsoleHandler();
        // loadLoggerHandlers sets the level once more, from the untrimmed value.
        const levs = config.get(name + ".level");
        if (levs !== undefined) {
          const l = Level.findLevel(levs);
          if (l !== null) h.setLevel(l);
          else System.err.println("Can't set level for " + name);
        }
        this.handlers.push(h);
      }
    }
    return this.handlers;
  }

  private effectiveLevel(): Level {
    if (this.level !== null) return this.level;
    if (this !== Logger.root) {
      // Parent of every named ADL logger is the root: no intermediate logger is ever created.
      return Logger.root.effectiveLevel();
    }
    return Level.INFO;
  }

  private log(r: LogRecord): void {
    Logger.recordSink?.(r);
    if (r.getLevel().intValue() < this.effectiveLevel().intValue() || this.effectiveLevel() === Level.OFF) return;
    for (const h of this.accessHandlers()) h.publish(r);
    if (this.useParentHandlers && this !== Logger.root) for (const h of Logger.root.accessHandlers()) h.publish(r);
  }

  private logp(level: Level, cls: string | null, method: string | null, msg: string | null, params: string[] | null = null): void {
    this.log(new LogRecord(this.name, level, cls, method, msg, params));
  }

  entering(cls: string, method: string): void {
    this.logp(Level.FINER, cls, method, "ENTRY");
  }
  exiting(cls: string, method: string): void {
    this.logp(Level.FINER, cls, method, "RETURN");
  }
  severe(msg: string, src: SourceRef): void {
    this.logp(Level.SEVERE, src.cls, src.method, msg);
  }
  warning(msg: string, src: SourceRef): void {
    this.logp(Level.WARNING, src.cls, src.method, msg);
  }
  info(msg: string, src: SourceRef): void {
    this.logp(Level.INFO, src.cls, src.method, msg);
  }
  config(msg: string, src: SourceRef): void {
    this.logp(Level.CONFIG, src.cls, src.method, msg);
  }
  fine(msg: string, src: SourceRef): void {
    this.logp(Level.FINE, src.cls, src.method, msg);
  }
  finer(msg: string, src: SourceRef): void {
    this.logp(Level.FINER, src.cls, src.method, msg);
  }
  finest(msg: string, src: SourceRef): void {
    this.logp(Level.FINEST, src.cls, src.method, msg);
  }

  /** LogManager.reset(): every logger's handlers removed and closed, levels cleared, the root's INFO. */
  static reset(): void {
    config.clear();
    Logger.rootHandlersMade = true;
    for (const l of [Logger.root, ...Logger.loggers.values()]) {
      // Java removes each handler and closes it, ignoring any exception; the port's handlers report a failed
      // close to their ErrorManager rather than throw (StreamHandler.flushAndClose), so there is none to ignore.
      const hs = l.handlers.splice(0);
      for (const h of hs) h.close();
      l.level = l === Logger.root ? Level.INFO : null;
    }
  }

  /**
   * A fresh JVM's logging (test support): no loggers, no configuration, no held locks. The root's handlers
   * are the ones an empty configuration names: none.
   */
  static resetAll(): void {
    Logger.loggers.clear();
    Logger.root.handlers.length = 0;
    Logger.root.level = null;
    Logger.root.useParentHandlers = true;
    Logger.rootHandlersMade = true;
    config.clear();
    locks.clear();
  }

  /** readConfiguration's last steps: the properties kept, then "<name>.level" set on existing loggers. */
  static configureFrom(text: string): void {
    for (const [k, v] of parseProperties(text)) config.set(k, v);
    if (config.has("config")) throw new Error("LogManager config classes are not supported by the port");
    for (const key of config.keys()) {
      if (key.endsWith(".handlers") || key.endsWith(".useParentHandlers")) throw new Error(`LogManager property ${key} is not supported by the port`);
    }
    // Java walks the keys in Hashtable order, which the port does not carry: one bad value prints the same
    // either way, more than one could print in another order.
    const bad = [...config.keys()].filter((key) => key.endsWith(".level") && Level.findLevel(config.get(key)!.trim()) === null);
    if (bad.length > 1) throw new Error(`LogManager: more than one bad level value (${bad.join(", ")}) is not supported by the port`);
    for (const key of config.keys()) {
      if (!key.endsWith(".level")) continue;
      const name = key.slice(0, key.length - ".level".length);
      const level = Level.findLevel(config.get(key)!.trim());
      if (level === null) {
        System.err.println("Bad level value for property: " + key);
        continue;
      }
      const l = name === "" ? Logger.root : Logger.loggers.get(name);
      if (l !== undefined) l.level = level;
    }
    Logger.rootHandlersMade = false;
  }
}

/** java.util.logging.LogManager: the one manager, and readConfiguration() (header). */
export class LogManager {
  static readonly $javaName: string = "java.util.logging.LogManager";
  private static readonly manager = new LogManager();
  private constructor() {}

  /** LogManager.getLogManager(). */
  static getLogManager(): LogManager {
    return LogManager.manager;
  }

  /** getProperty(String): the configuration's value, or null. */
  getProperty(name: string): string | null {
    return config.get(name) ?? null;
  }

  /** readConfiguration(). */
  readConfiguration(): void {
    const cname = System.getProperty("java.util.logging.config.class");
    if (cname !== null) {
      // Java makes an instance of the class and returns; its constructor is to configure logging.
      if (cname === "java.lang.Object") return;
      throw new Error(`LogManager: the configuration class ${cname} is not supported by the port`);
    }
    const fname = System.getProperty("java.util.logging.config.file");
    if (fname === null) throw new Error("LogManager: the JRE's lib/logging.properties is not supported by the port (java.util.logging.config.file unset)");
    const input = JavaFileInputStream.new$S(fname);
    // Java resets, then Properties.load reads the stream; the port reads it first, which no record can tell
    // apart (a read of a file the host opened does not fail).
    let text: string;
    try {
      text = readPropertiesText(input);
    } finally {
      input.close();
    }
    Logger.reset();
    Logger.configureFrom(text);
  }
}
