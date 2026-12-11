/**
 * Call scenarios for java.io.StringReader (src/java/StringReader.ts), the reader XMLEntityManager.startEntity
 * makes over an internal entity's replacement text.
 *
 *   node --experimental-strip-types oracle/scenarios/jdk-string-reader.ts > oracle/scenarios/jdk-string-reader.json
 *   npm run -s oracle -- call oracle/scenarios/jdk-string-reader.json oracle/golden/jdk-string-reader.json
 *
 * The char[] the reader fills is an XMLStringBuffer's, read back whole after each call (canon "chars").
 */
import type { Scenario, Step } from "./messages.ts";

const READ = "([CII)I";

/** An XMLStringBuffer of n chars, its ch the array the reader fills. */
const buffer = (n: number): Step[] => [
  { new: "org.apache.xerces.util.XMLStringBuffer", desc: "(I)V", args: [n], as: "b" },
  { get: "b", field: "ch", as: "c" },
];
const chars: Step = { get: "b", field: "ch", canon: "chars" };
const reader = (s: string | null, as = "r"): Step => ({ new: "java.io.StringReader", desc: "(Ljava/lang/String;)V", args: [s], as });
const read = (off: number, len: number): Step[] => [{ call: "r", method: "read", desc: READ, args: [{ ref: "c" }, off, len] }, chars];
const readNull = (off: number, len: number): Step => ({ call: "r", method: "read", desc: READ, args: [null, off, len] });
const close: Step = { call: "r", method: "close", desc: "()V", args: [] };

const scenarios: Scenario[] = [];

scenarios.push({
  name: "the constructor, and reads to the end of the text",
  steps: [
    // A constructor that throws leaves its name unset (oracle/call-oracle.js header), so it uses its own.
    reader(null, "x"),
    reader("abcdefghij"),
    ...buffer(4),
    ...read(0, 4),
    ...read(0, 4),
    ...read(0, 4),
    ...read(0, 4),
    ...read(0, 0),
    ...read(4, 0),
    // Into the middle of the array, and a count past what is left.
    reader("klmnop"),
    ...read(1, 2),
    ...read(3, 1),
    ...read(0, 3),
    ...read(0, 1),
    // The empty string, and text with chars outside ASCII: a surrogate pair split between two reads.
    reader(""),
    ...read(0, 0),
    ...read(0, 4),
    reader("\u00e9\ud83d\ude00\u4e2dz"),
    ...read(0, 2),
    ...read(0, 4),
    ...read(0, 4),
  ],
});

scenarios.push({
  name: "the bounds, a null array, and close",
  steps: [
    reader("abcdef"),
    ...buffer(4),
    ...read(-1, 1),
    ...read(5, 0),
    ...read(4, 1),
    ...read(0, -1),
    ...read(0, 5),
    ...read(3, 2),
    ...read(2, 2),
    readNull(0, 1),
    readNull(0, 0),
    ...read(0, 3),
    close,
    ...read(0, 1),
    ...read(-1, 1),
    readNull(0, 1),
    ...read(0, 0),
    close,
    ...read(0, 1),
    // Closed before any read; and the end reached, then closed.
    reader("gh"),
    close,
    ...read(0, 1),
    reader("ij"),
    ...read(0, 4),
    ...read(0, 4),
    close,
    ...read(0, 4),
  ],
});

console.log(JSON.stringify(scenarios, null, 1));
