/**
 * java.lang.System.out. ADL prints with println(String) and println(Object); the text goes to a sink the
 * host sets (the replay records it, production can drop it or show it). The line separator is
 * "\r\n": the suite runs on Windows, and the oracle recorded Windows output.
 */
export type OutSink = (text: string) => void;

let sink: OutSink = () => {};
let lineSeparator = "\r\n";

export function setSystemOut(s: OutSink): void {
  sink = s;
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
  print(x: unknown): void {
    sink(valueOf(x));
  }
  /** println() / println(x) */
  println(...x: [] | [unknown]): void {
    sink((x.length === 0 ? "" : valueOf(x[0])) + lineSeparator);
  }
}

/**
 * System properties other than line.separator. Only user.timezone is set, by the host: Joda's DateTimeZone
 * takes its default zone from it (docs/design/joda-slice.md section 4). The replay sets it to the zone the
 * oracle recorded in; a property nobody set reads as null, as an unset Java property does.
 */
const properties = new Map<string, string>();

/** Sets a system property, or removes it when value is null (System.setProperty / clearProperty). */
export function setSystemProperty(name: string, value: string | null): void {
  if (value === null) properties.delete(name);
  else properties.set(name, value);
}

export const System = {
  out: new PrintStream(),
  getProperty(name: string): string | null {
    return name === "line.separator" ? lineSeparator : (properties.get(name) ?? null);
  },
  /**
   * Refused. Joda's DateTimeUtils.currentTimeMillis() is in the slice, but only paths that take "now" for
   * a null instant reach it, and DateTimeValidator never passes one (docs/design/joda-slice.md section 8).
   * A result that depended on the time it runs could not equal a recording, so reaching this is an error.
   */
  currentTimeMillis(): never {
    throw new Error("System.currentTimeMillis is not supported by the port: no path the Test Suite runs takes the current time");
  },
};
