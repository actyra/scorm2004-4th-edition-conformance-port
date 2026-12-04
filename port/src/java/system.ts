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

export const System = {
  out: new PrintStream(),
  getProperty(name: string): string | null {
    return name === "line.separator" ? lineSeparator : null;
  },
};
