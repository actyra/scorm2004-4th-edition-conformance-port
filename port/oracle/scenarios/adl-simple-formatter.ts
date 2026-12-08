/**
 * Call scenarios for org.adl.util.debug.ADLSimpleFormatter, for oracle/call-oracle.js with the LMS test
 * applet's jars ("archive": "lms", which load debug.jar first).
 *
 *   node --experimental-strip-types oracle/scenarios/adl-simple-formatter.ts > oracle/scenarios/adl-simple-formatter.json
 *   npm run oracle -- call oracle/scenarios/adl-simple-formatter.json oracle/golden/adl-simple-formatter.json
 *
 * A new formatter (its mLineSeparator read back), then format(LogRecord) over records built by logRecord
 * steps, the way LogConfig's handlers hand it the records ADL's loggers make:
 * - the source: class and method set, class only, method only (so the logger name stands in), neither set
 *   (built directly, so nothing is inferred), set to null explicitly, set to "";
 * - the logger name: set, null (never set), "";
 * - the message: text, null, "", text with "{0}" and apostrophes (no parameters, so it is not formatted),
 *   text with a line break and non-ASCII characters;
 * - every standard level, for its localized name;
 * - the same record twice, and a second formatter; format(null).
 * Each scenario pins the clock: the formatter's constructor reads it (SimpleFormatter's new Date(), which
 * the clock agent rewrites; the formatter never prints it). LogRecord's constructor reads the real clock,
 * which the agent leaves alone (docs/design/translation-conventions.md, the logRecord step).
 */
import type { Scenario, Step } from "./messages.ts";

const F = "org.adl.util.debug.ADLSimpleFormatter";
const FORMAT = "(Ljava/util/logging/LogRecord;)Ljava/lang/String;";
type Rec = NonNullable<Step["logRecord"]>;

let n = 0;
/** A record and the formatter's line for it. */
const fmt = (rec: Rec, f = "f"): Step[] => {
  const r = `r${n++}`;
  return [{ logRecord: rec, as: r }, { call: f, method: "format", desc: FORMAT, args: [{ ref: r }] }];
};

const LOGGER = "org.adl.util.debug.testsuite";
const scenarios: Scenario[] = [
  {
    name: "sources, logger names and messages",
    archive: "lms",
    clock: "1228694400000",
    steps: [
      { new: F, desc: "()V", args: [], as: "f" },
      { get: "f", field: "mLineSeparator" },
      ...fmt({ level: "INFO", message: "hello", loggerName: LOGGER, sourceClassName: "LMSInfo", sourceMethodName: "getTCHash()" }),
      ...fmt({ level: "INFO", message: "hello", loggerName: LOGGER, sourceClassName: "LMSInfo" }),
      ...fmt({ level: "INFO", message: "hello", loggerName: LOGGER, sourceMethodName: "getTCHash()" }),
      ...fmt({ level: "INFO", message: "hello", loggerName: LOGGER }),
      ...fmt({ level: "INFO", message: "hello", loggerName: LOGGER, sourceClassName: null, sourceMethodName: null }),
      ...fmt({ level: "INFO", message: "hello", loggerName: LOGGER, sourceClassName: "", sourceMethodName: "" }),
      ...fmt({ level: "INFO", message: "hello" }),
      ...fmt({ level: "INFO", message: "hello", loggerName: null }),
      ...fmt({ level: "INFO", message: "hello", loggerName: "" }),
      ...fmt({ level: "INFO", message: "hello", loggerName: "", sourceMethodName: "m" }),
      ...fmt({ level: "FINER", message: null, loggerName: LOGGER, sourceClassName: "LMSInfo", sourceMethodName: "getTCHash()" }),
      ...fmt({ level: "FINER", message: "", loggerName: LOGGER }),
      ...fmt({ level: "SEVERE", message: "can't read {0} or '{1}'", loggerName: LOGGER }),
      ...fmt({ level: "WARNING", message: "line one\nline two\ttab éü 中", loggerName: LOGGER, sourceClassName: "a.b.C$D" }),
    ],
  },
  {
    name: "every standard level",
    archive: "lms",
    clock: "1228694400000",
    steps: [
      { new: F, desc: "()V", args: [], as: "f" },
      ...["OFF", "SEVERE", "WARNING", "INFO", "CONFIG", "FINE", "FINER", "FINEST", "ALL"].flatMap((level) => fmt({ level, message: "m", loggerName: LOGGER })),
    ],
  },
  {
    name: "a record twice, a second formatter, a null record",
    archive: "lms",
    clock: "1228694400000",
    steps: [
      { new: F, desc: "()V", args: [], as: "f" },
      { new: F, desc: "()V", args: [], as: "g" },
      { same: ["f", "g"] },
      { logRecord: { level: "CONFIG", message: "again", loggerName: LOGGER, sourceClassName: "X", sourceMethodName: "y" }, as: "r" },
      { call: "f", method: "format", desc: FORMAT, args: [{ ref: "r" }] },
      { call: "f", method: "format", desc: FORMAT, args: [{ ref: "r" }] },
      { call: "g", method: "format", desc: FORMAT, args: [{ ref: "r" }] },
      { get: "g", field: "mLineSeparator" },
      { call: "f", method: "format", desc: FORMAT, args: [null] },
    ],
  },
];

console.log(JSON.stringify(scenarios, null, 2));
