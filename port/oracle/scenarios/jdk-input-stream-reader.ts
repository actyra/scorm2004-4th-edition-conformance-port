/**
 * Call scenarios for java.io.InputStreamReader(InputStream, String) (src/java/InputStreamReader.ts), the reader
 * XMLEntityManager.createReader makes for an encoding it has no reader of its own for.
 *
 *   node --experimental-strip-types oracle/scenarios/jdk-input-stream-reader.ts > oracle/scenarios/jdk-input-stream-reader.json
 *   npm run -s oracle -- call oracle/scenarios/jdk-input-stream-reader.json oracle/golden/jdk-input-stream-reader.json
 *
 * The reader reads from an inputStream double (oracle/call-oracle.js header): each bulk read gives at most the
 * count its reads list names, and available() answers from its avails list, so the scenarios decide when
 * StreamDecoder's buffer runs out and whether it reads again. Every call the double takes is printed to
 * System.err and recorded ("err": true). The char[] the reader fills is an XMLStringBuffer's, read back whole
 * after each call (canon "chars").
 *
 * The charsets are the names oracle/jdk-charsets.json records: each single-byte one reads its 256 bytes; the
 * reader's own rules are read over ISO8859_1, whose bytes are their chars; the three UTF-16 names read byte
 * order marks, surrogates and pieces split between reads.
 */
import { readFileSync } from "node:fs";
import type { Scenario, Step } from "./messages.ts";

const S = "Ljava/lang/String;";
const IN = "Ljava/io/InputStream;";
const READ = "([CII)I";

const hex = (bytes: readonly number[]): string => bytes.map((b) => b.toString(16).padStart(2, "0")).join("");
const stream = (bytes: readonly number[], reads: readonly number[] = [], avails: readonly (number | "ioe" | "rte")[] = []): Step => ({ double: "inputStream", bytes: hex(bytes), reads: [...reads], avails: [...avails], as: "in" });
/** An XMLStringBuffer of n chars, its ch the array the reader fills. */
const buffer = (n: number): Step[] => [
  { new: "org.apache.xerces.util.XMLStringBuffer", desc: "(I)V", args: [n], as: "b" },
  { get: "b", field: "ch", as: "c" },
];
const chars: Step = { get: "b", field: "ch", canon: "chars" };
const reader = (name: string | null, input: string | null = "in", as = "r"): Step => ({ new: "java.io.InputStreamReader", desc: `(${IN}${S})V`, args: [input === null ? null : { ref: input }, name], as });
const read = (off: number, len: number): Step[] => [{ call: "r", method: "read", desc: READ, args: [{ ref: "c" }, off, len] }, chars];
const close: Step = { call: "r", method: "close", desc: "()V", args: [] };

/** A reader of the charset over the bytes, read with each (off, len) in turn into a char[] of `size`. */
function readCase(name: string, bytes: readonly number[], calls: readonly (readonly [number, number])[], reads: readonly number[] = [], avails: readonly (number | "ioe" | "rte")[] = [], size = 16): Step[] {
  return [stream(bytes, reads, avails), ...buffer(size), reader(name), ...calls.flatMap(([off, len]) => read(off, len))];
}

interface Charset {
  name: string;
  single?: string;
  utf16?: string;
}
const charsets = (JSON.parse(readFileSync(new URL("../jdk-charsets.json", import.meta.url), "utf8")) as { charsets: Charset[] }).charsets;
const ALL = Array.from({ length: 256 }, (_, b) => b);

const scenarios: Scenario[] = [];

scenarios.push({
  name: "every single-byte charset: its 256 bytes, then the end",
  err: true,
  steps: charsets.filter((c) => c.single !== undefined).flatMap((c) => readCase(c.name, ALL, [[0, 256], [0, 256]], [], [], 256)),
});

const L1 = "ISO8859_1";
const text = (n: number, from = 0x61): number[] => Array.from({ length: n }, (_, i) => from + (i % 26));

scenarios.push({
  name: "the constructor: a null stream, a null name, and the name Java refuses",
  err: true,
  steps: [
    stream([]),
    // A constructor that throws leaves its name unset (oracle/call-oracle.js header), so these use their own.
    reader(L1, null, "x"),
    reader(null, null, "x"),
    reader(null, "in", "x"),
    reader("CP924", "in", "x"),
    reader("CP924", null, "x"),
    reader(L1),
    ...buffer(4),
    ...read(0, 4),
    ...read(0, 4),
  ],
});

scenarios.push({
  name: "the buffer: filled 8192 bytes at a time, read again only when available() says more is there",
  err: true,
  steps: [
    // All at once: the first read fills the buffer, the rest come from it, and the end is read once it is empty.
    ...readCase(L1, text(20), [[0, 16], [0, 16], [0, 16], [0, 16]]),
    // In pieces, available() 0: a read stops after the first piece that gave it chars.
    ...readCase(L1, text(20), [[0, 16], [0, 16], [0, 16], [0, 16], [0, 16]], [5, 5, 5]),
    // In pieces, available() more: it reads on until the array is full or available() says no.
    ...readCase(L1, text(20), [[0, 16], [0, 16], [0, 16]], [5, 5, 5, 5], [1, 1, 0]),
    ...readCase(L1, text(20), [[0, 16], [0, 16]], [5, 5, 5, 5], [7, 7, 7, 7]),
    // available() answers below 1, or throws: no.
    ...readCase(L1, text(20), [[0, 16], [0, 16]], [5, 5], [-1, 0]),
    ...readCase(L1, text(20), [[0, 16], [0, 16]], [5, 5], ["ioe", 3]),
    // Any other exception from available() is not caught.
    ...readCase(L1, text(20), [[0, 16], [0, 16], [0, 16]], [5, 5], ["rte", 3, 0]),
    // A stream that reads nothing into the buffer.
    ...readCase(L1, text(20), [[0, 16], [0, 16]], [3, 0]),
    ...readCase(L1, text(20), [[0, 16]], [0]),
    // An array smaller than what the buffer holds: the rest waits there.
    ...readCase(L1, text(10), [[0, 4], [0, 4], [0, 4], [0, 4]]),
    ...readCase(L1, text(10), [[3, 4], [10, 6], [15, 1]]),
    // Past 8192 bytes.
    ...readCase(L1, text(8200), [[0, 16]], [8191, 8191]),
  ],
});

scenarios.push({
  name: "read of one char, the char kept, its bounds, and close",
  err: true,
  steps: [
    // One char: two are decoded and the second kept for the next read.
    ...readCase(L1, text(5), [[0, 1], [0, 1], [0, 1], [0, 3], [0, 1], [0, 1], [0, 2]]),
    ...readCase(L1, text(5), [[0, 1], [0, 3], [0, 3]], [2, 1, 2], [0, 0, 0]),
    ...readCase(L1, text(5), [[0, 1], [0, 3]], [2, 1, 2], [1, 1, 1]),
    ...readCase(L1, text(3), [[0, 1], [0, 2], [0, 1]]),
    ...readCase(L1, text(1), [[0, 1], [0, 1], [0, 2]]),
    // The kept char, then available() says more is there, but the stream is at its end.
    ...readCase(L1, text(2), [[0, 1], [0, 2], [0, 2]], [], [5]),
    ...readCase(L1, [], [[0, 1], [0, 2], [0, 0]]),
    // The bounds.
    ...readCase(L1, text(4), [[0, 0], [-1, 2], [0, -1], [17, 0], [16, 0], [15, 2], [16, 1], [2147483647, 2147483647]]),
    { call: "r", method: "read", desc: READ, args: [null, 0, 2] },
    // Closed: once, and a read after it fails before its bounds are looked at.
    close,
    close,
    { call: "r", method: "read", desc: READ, args: [{ ref: "c" }, 0, 2] },
    { call: "r", method: "read", desc: READ, args: [{ ref: "c" }, -1, 2] },
    { call: "r", method: "read", desc: READ, args: [null, 0, 2] },
  ],
});

const be = (...units: number[]): number[] => units.flatMap((u) => [u >> 8, u & 0xff]);
const le = (...units: number[]): number[] => units.flatMap((u) => [u & 0xff, u >> 8]);
const all3 = (f: (name: string) => Step[]): Step[] => ["Unicode", "UnicodeBig", "UnicodeLittle"].flatMap(f);

scenarios.push({
  name: "UTF-16: the byte order mark, and the order taken without one",
  err: true,
  steps: all3((n) => [
    ...readCase(n, [0xfe, 0xff, ...be(0x41, 0xfeff, 0x42)], [[0, 16], [0, 16]]),
    ...readCase(n, [0xff, 0xfe, ...le(0x41, 0xfeff, 0x42)], [[0, 16], [0, 16]]),
    ...readCase(n, be(0x41, 0x42), [[0, 16], [0, 16]]),
    ...readCase(n, [0xfe, 0xff], [[0, 16], [0, 16]]),
    ...readCase(n, [0xfe], [[0, 16], [0, 16]]),
    ...readCase(n, [0xfe, 0xff, 0x00], [[0, 16], [0, 16]]),
    ...readCase(n, [0xfe, 0xff, ...be(0xfffe, 0x41, 0xfffe)], [[0, 16]]),
    // The mark split between reads, and as the only bytes of the first read.
    ...readCase(n, [0xff, 0xfe, ...le(0x41, 0x42)], [[0, 16], [0, 16], [0, 16]], [1, 1, 1], [1, 1, 1, 1]),
    ...readCase(n, [0xff, 0xfe, ...le(0x41, 0x42)], [[0, 16], [0, 16], [0, 16]], [2, 3], [0, 0, 0]),
  ]),
});

scenarios.push({
  name: "UTF-16: surrogates, U+FFFE, an odd byte, and pieces between reads",
  err: true,
  steps: all3((n) => [
    ...readCase(n, [0xfe, 0xff, ...be(0xd83d, 0xde00, 0x41)], [[0, 16], [0, 16]]),
    ...readCase(n, [0xfe, 0xff, ...be(0xd83d, 0x41, 0x42)], [[0, 16], [0, 16]]),
    ...readCase(n, [0xfe, 0xff, ...be(0xd83d, 0xd83d, 0xde00)], [[0, 16], [0, 16]]),
    ...readCase(n, [0xfe, 0xff, ...be(0xde00, 0x41)], [[0, 16], [0, 16]]),
    ...readCase(n, [0xfe, 0xff, ...be(0x41, 0xd83d)], [[0, 16], [0, 16]]),
    ...readCase(n, [0xfe, 0xff, ...be(0x41, 0xd83d), 0xde], [[0, 16], [0, 16]]),
    ...readCase(n, [0xfe, 0xff, ...be(0x41, 0x42), 0x43], [[0, 16], [0, 16]]),
    ...readCase(n, [0xfe, 0xff, ...be(0xfffe, 0xd800)], [[0, 16], [0, 16]]),
    // A pair split after each of its bytes, the reader asked for more each time.
    ...[1, 2, 3, 4, 5].flatMap((k) => readCase(n, [0xfe, 0xff, ...be(0xd83d, 0xde00, 0x41)], [[0, 16], [0, 16], [0, 16]], [k + 2], [1, 1, 1, 1])),
    ...[1, 2, 3].flatMap((k) => readCase(n, [0xfe, 0xff, ...be(0xd83d, 0xde00, 0x41)], [[0, 16], [0, 16], [0, 16]], [k + 2], [0, 0, 0])),
    // Room for one char: a pair does not fit, and waits for the next read.
    ...readCase(n, [0xfe, 0xff, ...be(0x41, 0xd83d, 0xde00, 0x42)], [[0, 2], [0, 2], [0, 2], [0, 2]]),
    ...readCase(n, [0xfe, 0xff, ...be(0xd83d, 0xde00, 0x42)], [[0, 1], [0, 1], [0, 1], [0, 1]]),
    ...readCase(n, [0xfe, 0xff, ...be(0x41, 0xfffe, 0xde00)], [[0, 2], [0, 2], [0, 2]]),
    // A stream that ends after the byte order mark, then gives more: the end resets the decoder, so the order is
    // decided again.
    ...readCase(n, [0xff, 0xfe, ...le(0x41, 0x42)], [[0, 16], [0, 16], [0, 16]], [2, -1], [0, 0]),
    ...readCase(n, [0xfe, 0xff, ...be(0x41, 0x42)], [[0, 16], [0, 16], [0, 16]], [2, -1], [0, 0]),
    ...readCase(n, [0xfe, 0xff, ...be(0x41), 0x42], [[0, 16], [0, 16], [0, 16]], [3, -1], [1, 0]),
    // An odd byte left when the buffer is refilled moves to its front.
    ...readCase(n, [0xfe, 0xff, ...be(0x41, 0x42, 0x43)], [[0, 16], [0, 16], [0, 16]], [3, 3]),
  ]),
});

process.stdout.write(JSON.stringify(scenarios, null, 1) + "\n");
