/**
 * java.lang.System.out. ADL prints with println(String) and println(Object); the text goes to a sink the
 * host sets (the replay records it, production can drop it or show it). The line separator is
 * "\r\n": the suite runs on Windows, and the oracle recorded Windows output.
 */
import { hostCurrentTimeMillis } from "./Date.ts";
import { throwJava } from "./runtime.ts";

export type OutSink = (text: string) => void;

let sink: OutSink = () => {};
let errSink: OutSink = () => {};
let lineSeparator = "\r\n";

export function setSystemOut(s: OutSink): void {
  sink = s;
}

/**
 * System.err's sink. Throwable.printStackTrace writes there (src/java/runtime.ts), and Xerces's
 * DefaultErrorHandler through a PrintWriter (src/java/PrintWriter.ts). The call oracle records it only for a
 * scenario with "err": true (oracle/call-oracle.js header), which the replay mirrors; printStackTrace's frames
 * cannot be reproduced, so a scenario that reaches one does not set that flag, and nothing compares it.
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

/**
 * The host's System.exit: what ending the JVM means where the port runs. It must not return (a real exit
 * never does, so no code after the call may run): the replay's double logs the call and throws; a page host
 * decides what the person sees. ADL's one caller is MessageBox's severe box, after its dialog.
 */
export type HostExit = (status: number) => never;

let hostExit: HostExit | null = null;

/** Installs the host's exit (null: none, and System.exit is refused). */
export function setHostExit(e: HostExit | null): void {
  hostExit = e;
}

export const System = {
  out: new PrintStream(),
  err: new PrintStream(true),
  /**
   * System.exit(int): the host's exit. Refused without one, and refused if the host's returns, since every
   * line after the call would then run where the original's never does.
   */
  exit(status: number): never {
    if (hostExit === null) throw new Error("System.exit: the host has not installed an exit (setHostExit)");
    hostExit(status);
    throw new Error("System.exit: the host's exit returned");
  },
  /**
   * System.getProperty(String): Java 8 checks the key first with the same checkKey setProperty runs (a null
   * key NullPointerException "key can't be null", an empty one IllegalArgumentException "key can't be
   * empty"; jdk-oracle case "logging", op setProp, for those texts), then the value or null. ADL's one caller
   * with a key it did not write is SupportVerifier.PrivilegedGetSP (replay support-verifier).
   */
  getProperty(name: string | null): string | null {
    if (name === null) throwJava("NullPointerException", "key can't be null");
    if (name === "") throwJava("IllegalArgumentException", "key can't be empty");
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
   * The host's clock (src/java/Date.ts setHostClock), read now, as a Java long; refused without one, as new
   * Date() is. The one ADL class that calls this directly is SCORTETester (ledger/jdk-surface.json;
   * oracle/probes/clock-probe.js): its Timer thread measures the time-out with it. The oracle's ClockAgent
   * rewrites that call in org/adl classes to read the pinned clock, so a recording and its replay read the
   * same instant. Joda's DateTimeUtils.currentTimeMillis() is in the slice too, but only paths that take
   * "now" for a null instant reach it, and DateTimeValidator never passes one (docs/design/joda-slice.md
   * section 8).
   */
  currentTimeMillis(): bigint {
    return hostCurrentTimeMillis();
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
