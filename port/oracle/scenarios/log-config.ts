/**
 * Call scenarios for org.adl.util.debug.LogConfig, for oracle/call-oracle.js with the LMS test applet's jars
 * ("archive": "lms", which load debug.jar first).
 *
 *   node --experimental-strip-types oracle/scenarios/log-config.ts > oracle/scenarios/log-config.json
 *   npm run oracle -- call oracle/scenarios/log-config.json oracle/golden/log-config.json
 *
 * Each scenario has a folder of its own ("${FILES}"), seeded with config/adllog.properties (or not), and calls
 * configure("${FILES}", append). What it chose is read back with handlers steps (each logger's handlers, their
 * formatters and levels), and what a FileHandler writes with log steps through ADLSimpleFormatter, whose lines
 * carry no time. Records through SimpleFormatter are not logged: the oracle's LogRecord takes the real clock
 * (oracle/agent/ClockAgent.java rewrites no java.util.logging class); jdk-oracle case "logging" covers
 * SimpleFormatter with a set time. ConsoleHandler output goes to System.err, which is not recorded.
 *
 * The harness sets java.util.logging.config.class to java.lang.Object, so readConfiguration reads nothing,
 * except in the scenarios marked readsLogConfig (oracle/call-oracle.js header): there LogManager reads the
 * file as in the Test Suite, and those scenarios have no log steps.
 *
 * - no config folder, and a config folder without the file (FileNotFoundException, every switch off);
 * - every switch off, every switch on with ADLSimpleFormatter, every switch on with SimpleFormatter;
 * - flags spelled TRUE, True, " true" (leading space, trimmed by Properties), "true " (kept), "yes", "";
 * - a key missing (its flag stays null: NullPointerException out of configure, after the loggers before it),
 *   the first key missing, the last key missing;
 * - appending to every log, truncating every log, appending to a log that is not there; configure twice and
 *   a third time from a second LogConfig (each later handler's log numbered: .1, .2);
 * - a folder at each of the six log paths (each FileHandler block's catch, its message); a folder at a lock
 *   path; a malformed \uXXXX escape in the properties file (IllegalArgumentException, which no catch takes);
 *   comments, blank lines and the three key-value separators;
 * - readsLogConfig: the Test Suite's own adllog.properties; a missing file (readConfiguration's IOException
 *   handler, then the properties read's FileNotFoundException handler); ConsoleHandler.level FINE; a second
 *   configure, whose reset removes the first one's handlers.
 */
import { readFileSync } from "node:fs";
import type { LogStep, Scenario, Step } from "./messages.ts";

/** The Test Suite's own config/adllog.properties, as installed (CRLF line breaks, ASCII). */
const SHIPPED = readFileSync(new URL("../../../legacy/extracted/PrimaryVolumePath/ADL/SCORM_2004_4th_Ed_TS_V1.0_ST/config/adllog.properties", import.meta.url), "latin1");
if (/[^\x20-\x7e\r\n]/.test(SHIPPED)) throw new Error("log-config: the shipped adllog.properties is not printable ASCII");

const C = "org.adl.util.debug.LogConfig";
const CONFIGURE = "(Ljava/lang/String;Z)V";
const LOGGERS = ["testsuite", "sequencer", "samplerte", "validator", "datamodel", "misc"] as const;
type Name = (typeof LOGGERS)[number];
const full = (n: Name): string => `org.adl.util.debug.${n}`;

/** The four flags of one logger. */
interface Flags {
  printConsole?: string | null;
  timestampConsole?: string | null;
  printFile?: string | null;
  timestampFile?: string | null;
}

/** adllog.properties with the flags given; a null flag leaves its key out. */
function props(flags: Partial<Record<Name, Flags>>, base: Flags = {}): string {
  const lines: string[] = ["# adllog.properties, as a scenario writes it"];
  for (const n of LOGGERS) {
    const f = { printConsole: "false", timestampConsole: "false", printFile: "false", timestampFile: "false", ...base, ...flags[n] };
    const put = (k: string, v: string | null | undefined): void => {
      if (v !== null && v !== undefined) lines.push(`org.adl.util.debug.${k}.${n}=${v}`);
    };
    put("print.console", f.printConsole);
    put("timestamp.console", f.timestampConsole);
    put("print.file", f.printFile);
    put("timestamp.file", f.timestampFile);
  }
  return lines.join("\n") + "\n";
}

/**
 * Every scenario pins the clock: SimpleFormatter's constructor (so ADLSimpleFormatter's too) makes a
 * new Date() (Java 8 rt.jar, javap), whose time the oracle's clock agent answers. The formatter only sets it.
 */
const CLOCK = "1228694400000";
const make: Step = { new: C, desc: "()V", args: [], as: "c" };
const configure = (append: boolean, folder: string | null = "${FILES}"): Step => ({ call: "c", method: "configure", desc: CONFIGURE, args: [folder, append] });
const handlersOfAll: Step[] = LOGGERS.map((n) => ({ handlers: full(n) }));
const log = (n: Name, level: LogStep["level"], message: string | null): Step => ({ log: { logger: full(n), level, message } });
const logEach: Step[] = LOGGERS.map((n) => log(n, "INFO", `to ${n}`));

/** A scenario with a folder, the properties file (or none) and extra seeds. */
function sc(name: string, text: string | null, steps: Step[], seed: Record<string, string | null> = {}): Scenario {
  const s: Record<string, string | null> = { "config/": null, ...seed };
  if (text !== null) s["config/adllog.properties"] = text;
  return { name, archive: "lms", files: true, clock: CLOCK, seed: s, steps };
}

const ALL_ON_ADL: Flags = { printConsole: "true", timestampConsole: "false", printFile: "true", timestampFile: "false" };
const ALL_ON_TS: Flags = { printConsole: "true", timestampConsole: "true", printFile: "true", timestampFile: "true" };
const FILE_ONLY: Flags = { printFile: "true" };
/** Each logger's log, already holding a line. */
const EARLIER: Record<string, string | null> = Object.fromEntries(LOGGERS.map((n) => [`config/debug_${n}.log`, `earlier in ${n}\r\n`]));

const scenarios: Scenario[] = [
  { name: "no config folder", archive: "lms", files: true, clock: CLOCK, steps: [make, configure(false), ...handlersOfAll, log("testsuite", "INFO", "x")] },
  sc("a config folder without the file", null, [make, configure(false), ...handlersOfAll, log("testsuite", "INFO", "x")]),
  sc("every switch off", props({}), [make, configure(false), ...handlersOfAll, ...logEach]),
  sc("every switch on, ADLSimpleFormatter", props({}, ALL_ON_ADL), [
    make,
    configure(false),
    ...handlersOfAll,
    ...logEach,
    ...(["SEVERE", "WARNING", "CONFIG", "FINE", "FINER", "FINEST"] as const).map((l) => log("testsuite", l, `at ${l}`)),
    log("misc", "INFO", null),
    log("misc", "INFO", ""),
    log("datamodel", "WARNING", "two\nlines and éü"),
    log("validator", "FINEST", "last"),
  ]),
  sc("every switch on, SimpleFormatter", props({}, ALL_ON_TS), [make, configure(false), ...handlersOfAll]),
  // Here, not with the other readsLogConfig scenarios: the next scenario's consoles must be back at INFO, so
  // this one shows the configuration it read does not outlive it (the reset after it, call-oracle.js header).
  {
    ...sc("LogManager reads ConsoleHandler.level FINE, every switch on", "java.util.logging.ConsoleHandler.level = FINE\r\n.level=WARNING\r\n" + props({}, ALL_ON_ADL), [make, configure(true), ...handlersOfAll]),
    readsLogConfig: true,
  },
  sc("each logger its own mix", props({
    testsuite: { printConsole: "true" },
    sequencer: { printFile: "true", timestampFile: "true" },
    samplerte: { printConsole: "true", timestampConsole: "true", printFile: "true" },
    validator: { printConsole: "TRUE", printFile: "True" },
    // Properties strips a value's leading blanks, not its trailing ones: " true" is on, "true " is off.
    datamodel: { printConsole: "true ", printFile: " true" },
    misc: { printConsole: "yes", printFile: "" },
    // Not the sequencer: its file has SimpleFormatter, whose line carries the oracle's real time.
  }), [make, configure(false), ...handlersOfAll, ...logEach.filter((s) => s.log?.logger !== full("sequencer"))]),
  sc("print.file.sequencer missing", props({ testsuite: ALL_ON_ADL, sequencer: { printConsole: "true", printFile: null } }), [make, configure(false), ...handlersOfAll, ...logEach]),
  sc("the first key missing", props({ testsuite: { printConsole: null } }, ALL_ON_ADL), [make, configure(false), ...handlersOfAll]),
  sc("the last key missing", props({ misc: { timestampFile: null } }, ALL_ON_ADL), [make, configure(false), ...handlersOfAll, ...logEach]),
  sc("a timestamp key missing where print is off", props({ validator: { timestampConsole: null, timestampFile: null } }), [make, configure(false), ...handlersOfAll]),
  sc("appending to every log", props({}, FILE_ONLY), [make, configure(true), ...handlersOfAll, ...logEach], EARLIER),
  sc("truncating every log", props({}, FILE_ONLY), [make, configure(false), ...handlersOfAll, ...logEach], EARLIER),
  sc("appending to a log that is not there", props({ misc: FILE_ONLY }), [make, configure(true), log("misc", "INFO", "new")]),
  sc("configure twice", props({ testsuite: FILE_ONLY, misc: { printConsole: "true" } }), [
    make,
    configure(false),
    log("testsuite", "INFO", "one handler"),
    configure(true),
    ...handlersOfAll,
    log("testsuite", "INFO", "two handlers"),
    { new: C, desc: "()V", args: [], as: "c2" },
    { call: "c2", method: "configure", desc: CONFIGURE, args: ["${FILES}", false] },
    { handlers: full("testsuite") },
    log("testsuite", "FINE", "three handlers"),
  ]),
  sc("a folder at each log path", props({}, FILE_ONLY), [make, configure(false), ...handlersOfAll, ...logEach],
    Object.fromEntries(LOGGERS.map((n) => [`config/debug_${n}.log/`, null]))),
  sc("a folder at a lock path", props({ sequencer: FILE_ONLY, datamodel: FILE_ONLY }), [make, configure(false), ...handlersOfAll, ...logEach],
    { "config/debug_sequencer.log.lck/": null }),
  sc("a malformed \\u escape", "org.adl.util.debug.print.console.testsuite=\\uZZZZ\n", [make, configure(false), ...handlersOfAll]),
  sc("comments, blank lines and spacing", [
    "! a comment",
    "",
    "   org.adl.util.debug.print.file.testsuite  =  true",
    "org.adl.util.debug.timestamp.file.testsuite:false",
    "org.adl.util.debug.print.console.testsuite false",
    props({}).split("\n").filter((l) => !l.includes(".testsuite=")).join("\n"),
  ].join("\n"), [make, configure(false), ...handlersOfAll, log("testsuite", "INFO", "spaced")]),
  // LogManager reads the file, as in the Test Suite (readsLogConfig: the oracle's harness leaves
  // java.util.logging.config.class unset). Its reset removes the oracle's capture, so these have no log steps.
  { ...sc("LogManager reads the Test Suite's own adllog.properties", SHIPPED, [make, configure(false), ...handlersOfAll]), readsLogConfig: true },
  { name: "LogManager reads a file that is not there", archive: "lms", files: true, clock: CLOCK, readsLogConfig: true, steps: [make, configure(false), ...handlersOfAll] },
  {
    ...sc("LogManager's reset on a second configure removes the first handlers", props({ testsuite: FILE_ONLY, misc: { printConsole: "true" } }), [make, configure(false), ...handlersOfAll, configure(false), ...handlersOfAll]),
    readsLogConfig: true,
  },
];

process.stdout.write(JSON.stringify(scenarios) + "\n");
