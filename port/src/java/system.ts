/**
 * java.lang.System.out. ADL prints with println(String) and println(Object); the text goes to a sink the
 * host sets (the replay records it, production can drop it or show it). The line separator is
 * "\r\n": the suite runs on Windows, and the oracle recorded Windows output.
 */
import { throwJava } from "./runtime.ts";

export type OutSink = (text: string) => void;

let sink: OutSink = () => {};
let errSink: OutSink = () => {};
let lineSeparator = "\r\n";

export function setSystemOut(s: OutSink): void {
  sink = s;
}

/**
 * System.err's sink. Only Throwable.printStackTrace writes there (src/java/runtime.ts). The oracle records
 * System.out and java.util.logging, never System.err, so nothing compares what reaches it.
 */
export function setSystemErr(s: OutSink): void {
  errSink = s;
}

export function setLineSeparator(sep: string): void {
  lineSeparator = sep;
}

/** String.valueOf(x) as print/println apply it: null prints "null", objects print toString(). */
function valueOf(x: unknown): string {
  if (x === null || x === undefined) return "null";
  if (typeof x === "string") return x;
  return String(x);
}

export class PrintStream {
  private readonly toErr: boolean;
  constructor(toErr = false) {
    this.toErr = toErr;
  }
  private write(text: string): void {
    if (this.toErr) errSink(text);
    else sink(text);
  }
  print(x: unknown): void {
    this.write(valueOf(x));
  }
  /** println() / println(x) */
  println(...x: [] | [unknown]): void {
    this.write((x.length === 0 ? "" : valueOf(x[0])) + lineSeparator);
  }
}

/**
 * System properties other than line.separator. Only user.timezone is held: Joda's DateTimeZone takes its
 * default zone from it (docs/design/joda-slice.md section 4). It starts as Java 8 starts it, "" (an empty
 * string, not unset: oracle/probes/TzProbe.java), and TimeZone's first default-zone read writes the zone's id
 * into it (src/java/TimeZone.ts). A host may set it first, as -Duser.timezone does; the replay sets it to
 * what the oracle recorded with. A property nobody set reads as null, as an unset Java property does.
 * os.name is the host's, as the JVM takes it from the operating system ("Windows 11" for the oracle's Java 8
 * here): CTSEnvironmentVariable and EnvironmentVariable test it for Windows 95, 98 and Me. The port does
 * not guess it; a host that reaches those lookups sets it first (the replay sets the scenario's osName).
 */
const properties = new Map<string, string>([["user.timezone", ""]]);

/** Sets a system property, or removes it when value is null (System.setProperty / clearProperty). */
export function setSystemProperty(name: string, value: string | null): void {
  if (value === null) properties.delete(name);
  else properties.set(name, value);
}

export const System = {
  out: new PrintStream(),
  err: new PrintStream(true),
  getProperty(name: string): string | null {
    return name === "line.separator" ? lineSeparator : (properties.get(name) ?? null);
  },
  /**
   * System.setProperty(String, String), Java 8's checks: a null key is NullPointerException "key can't be
   * null", an empty one IllegalArgumentException "key can't be empty", a null value NullPointerException
   * (Hashtable.put); the previous value, or null, is returned (jdk-oracle case "logging", op setProp).
   * line.separator is refused: setting it changes the property but not the separator Java's code uses.
   */
  setProperty(key: string | null, value: string | null): string | null {
    if (key === null) throwJava("NullPointerException", "key can't be null");
    if (key === "") throwJava("IllegalArgumentException", "key can't be empty");
    if (value === null) throwJava("NullPointerException");
    if (key === "line.separator") throw new Error("System.setProperty(\"line.separator\") is not supported by the port");
    const previous = properties.get(key) ?? null;
    properties.set(key, value);
    return previous;
  },
  /**
   * Refused. The time is a host input (src/java/Date.ts setHostClock), and the one ADL class that calls this
   * directly, SCORTETester (ledger/jdk-surface.json; oracle/probes/clock-probe.js), is not translated yet;
   * when it is, this reads the host clock as new Date() does. Joda's DateTimeUtils.currentTimeMillis() is in
   * the slice, but only paths that take "now" for a null instant reach it, and DateTimeValidator never passes
   * one (docs/design/joda-slice.md section 8). Reaching this is an error.
   */
  currentTimeMillis(): never {
    throw new Error("System.currentTimeMillis is not supported by the port: new Date() reads the host clock (setHostClock); no translated class calls this directly");
  },
};

/**
 * java.lang.Integer.getInteger(String): the system property decoded as an Integer, or null when it is not
 * set. The only callers are Joda's cache-size reads (CachedDateTimeZone, BaseGJChronology), whose
 * properties the Test Suite never sets (its applet tags pass no java_arguments; docs/design/joda-slice.md
 * section 15), so an unset property gives null and a set one is refused rather than decoded.
 */
export const JavaInteger = {
  getInteger(name: string): number | null {
    const v = System.getProperty(name);
    if (v === null) return null;
    throw new Error(`Integer.getInteger(${name}) is not supported by the port for a set property: the original never sets it`);
  },
};
