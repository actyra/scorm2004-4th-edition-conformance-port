/**
 * The part of java.util.logging that ADL's code touches: Logger.getLogger, entering/exiting, the level
 * methods, handlers, levels, LogManager.readConfiguration over ADL's adllog.properties, and the
 * LogRecord/Formatter surface its ADLSimpleFormatter reads.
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
 */
import { parseProperties } from "./properties.ts";
import { deref } from "./runtime.ts";

export class Level {
  static readonly OFF = new Level("OFF", 2147483647);
  static readonly SEVERE = new Level("SEVERE", 1000);
  static readonly WARNING = new Level("WARNING", 900);
  static readonly INFO = new Level("INFO", 800);
  static readonly CONFIG = new Level("CONFIG", 700);
  static readonly FINE = new Level("FINE", 500);
  static readonly FINER = new Level("FINER", 400);
  static readonly FINEST = new Level("FINEST", 300);
  static readonly ALL = new Level("ALL", -2147483648);
  private static readonly byName = new Map<string, Level>();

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
  /** Level.parse for the names that occur in properties files (numbers too, as the JDK allows). */
  static parse(s: string): Level {
    const t = s.trim();
    for (const l of [Level.OFF, Level.SEVERE, Level.WARNING, Level.INFO, Level.CONFIG, Level.FINE, Level.FINER, Level.FINEST, Level.ALL]) {
      if (l.name === t || String(l.value) === t) return l;
    }
    throw new Error("Bad level \"" + t + "\""); // IllegalArgumentException in the JDK; never reached by ADL's file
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
  abstract format(r: LogRecord): string;
  /**
   * Formatter.formatMessage, as Java 8 has it for a record with no resource bundle (Logger.getLogger(name)
   * gives none, and ADL names none): with no parameters, the message as it is, null included (the null
   * makes no NullPointerException: the method returns before it looks into the message). A record with
   * parameters goes through java.text.MessageFormat, which is not ported: no ADL call logs parameters
   * (searched decompiled/cfr for log, logp, logrb and three-argument entering/exiting: every entering and
   * exiting has two String arguments), so it is refused with a plain Error.
   */
  formatMessage(r: LogRecord): string | null {
    const format = r.getMessage();
    const p = r.getParameters();
    if (p === null || p.length === 0) return format;
    throw new Error("Formatter.formatMessage of a record with parameters (java.text.MessageFormat) is not supported by the port");
  }
}

/**
 * java.util.logging.SimpleFormatter, as a superclass: ADLSimpleFormatter extends it and overrides format.
 * Its own format (a timestamped two-line layout from the jdk.system.logger format property) is not ported;
 * LogConfig sets it on a handler only when adllog.properties asks for timestamps, which the carried file
 * does not.
 */
export class SimpleFormatter extends Formatter {
  static readonly $javaName: string = "java.util.logging.SimpleFormatter";
  format(_r: LogRecord): string {
    throw new Error("SimpleFormatter.format is not supported by the port");
  }
}

export abstract class Handler {
  private level: Level = Level.ALL;
  private formatter: Formatter | null = null;
  setLevel(l: Level): void {
    this.level = l;
  }
  getLevel(): Level {
    return this.level;
  }
  setFormatter(f: Formatter): void {
    this.formatter = f;
  }
  getFormatter(): Formatter | null {
    return this.formatter;
  }
  isLoggable(r: LogRecord): boolean {
    return r.getLevel().intValue() >= this.level.intValue() && this.level !== Level.OFF;
  }
  abstract publish(r: LogRecord): void;
}

/** Where ConsoleHandler and FileHandler text goes; the host provides it (System.err and files on a JVM). */
export interface LogOutput {
  console(text: string): void;
  file(path: string, text: string, append: boolean): void;
}

let output: LogOutput = { console: () => {}, file: () => {} };
export function setLogOutput(o: LogOutput): void {
  output = o;
}

/** LogManager.getLogManager() configuration, as read by readConfiguration. */
const config = new Map<string, string>();

export class ConsoleHandler extends Handler {
  constructor() {
    super();
    const l = config.get("java.util.logging.ConsoleHandler.level");
    this.setLevel(l !== undefined ? Level.parse(l) : Level.INFO);
  }
  publish(r: LogRecord): void {
    const f = this.getFormatter();
    if (this.isLoggable(r) && f !== null) output.console(f.format(r));
  }
}

export class FileHandler extends Handler {
  private first = true;
  private readonly pattern: string;
  private readonly append: boolean;
  constructor(pattern: string, append: boolean) {
    super();
    this.pattern = pattern;
    this.append = append;
  }
  publish(r: LogRecord): void {
    const f = this.getFormatter();
    if (!this.isLoggable(r) || f === null) return;
    output.file(this.pattern, f.format(r), this.append || !this.first);
    this.first = false;
  }
}

export class Logger {
  /** Receives every record before level checks (installed by the equivalence replay). */
  static recordSink: ((r: LogRecord) => void) | null = null;
  private static readonly loggers = new Map<string, Logger>();
  private static readonly root = new Logger("");

  private level: Level | null = null;
  private readonly handlers: Handler[] = [];
  private useParentHandlers = true;

  private readonly name: string;
  private constructor(name: string) {
    this.name = name;
  }

  static getLogger(name: string): Logger {
    let l = Logger.loggers.get(name);
    if (!l) {
      l = new Logger(name);
      Logger.loggers.set(name, l);
      const configured = config.get(name + ".level");
      if (configured !== undefined) l.level = Level.parse(configured);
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
  addHandler(h: Handler): void {
    this.handlers.push(h);
  }
  removeHandler(h: Handler): void {
    const i = this.handlers.indexOf(h);
    if (i >= 0) this.handlers.splice(i, 1);
  }
  getHandlers(): Handler[] {
    return [...this.handlers];
  }
  setUseParentHandlers(b: boolean): void {
    this.useParentHandlers = b;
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
    for (const h of this.handlers) h.publish(r);
    if (this.useParentHandlers && this !== Logger.root) for (const h of Logger.root.handlers) h.publish(r);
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

  /** Test support: forget every logger, handler and configuration value (a fresh JVM). */
  static resetAll(): void {
    Logger.loggers.clear();
    Logger.root.handlers.length = 0;
    Logger.root.level = null;
    config.clear();
  }
}

/**
 * LogManager.readConfiguration() for a properties text: reset (every logger loses its handlers and
 * level), then the root level from ".level", named levels from "<name>.level", root handlers from
 * "handlers". The equivalence oracle neutralises this call on the Java side (so its capture handler
 * survives), which is why the record sink above sits before every level check.
 */
export const LogManager = {
  readConfiguration(propertiesText: string | null): void {
    config.clear();
    if (propertiesText !== null) for (const [k, v] of parseProperties(propertiesText)) config.set(k, v);
    for (const l of [...(Logger as unknown as { loggers: Map<string, Logger> }).loggers.values()]) {
      for (const h of l.getHandlers()) l.removeHandler(h);
      l.setLevel(config.has(l.getName() + ".level") ? Level.parse(config.get(l.getName() + ".level")!) : null);
    }
    const root = (Logger as unknown as { root: Logger }).root;
    for (const h of root.getHandlers()) root.removeHandler(h);
    root.setLevel(config.has(".level") ? Level.parse(config.get(".level")!) : Level.INFO);
    for (const name of (config.get("handlers") ?? "").split(/[\s,]+/).filter((x) => x !== "")) {
      if (name === "java.util.logging.ConsoleHandler") root.addHandler(new ConsoleHandler());
    }
  },
};
