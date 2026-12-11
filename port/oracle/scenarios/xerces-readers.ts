/**
 * Call scenarios for Xerces's byte readers (UTF8Reader, ASCIIReader, UCSReader), XMLInputSource, EncodingMap and
 * XMLChar's two encoding-name tests (#109).
 *
 *   node --experimental-strip-types oracle/scenarios/xerces-readers.ts > oracle/scenarios/xerces-readers.json
 *   npm run -s oracle -- call oracle/scenarios/xerces-readers.json oracle/golden/xerces-readers.json
 *
 * A reader reads from an inputStream double (oracle/call-oracle.js header), which gives each bulk read at most the
 * count its reads list names, so a character can be split between a bulk read and the single-byte reads the
 * reader makes to finish it, or between two calls. The char[] a reader fills is an XMLStringBuffer's, read back
 * whole after each call (canon "chars"). Every call the double takes is printed to System.err, so each scenario
 * records it ("err": true).
 */
import { readFileSync } from "node:fs";
import type { Scenario, Step } from "./messages.ts";

const S = "Ljava/lang/String;";
const IN = "Ljava/io/InputStream;";
const MF = "Lorg/apache/xerces/util/MessageFormatter;";
const LOC = "Ljava/util/Locale;";
const IO = "org.apache.xerces.impl.io.";
const READ = "([CII)I";

const hex = (bytes: readonly number[]): string => bytes.map((b) => b.toString(16).padStart(2, "0")).join("");
const stream = (bytes: readonly number[], reads: readonly number[] = [], as = "in"): Step => ({ double: "inputStream", bytes: hex(bytes), reads: [...reads], as });
/** An XMLStringBuffer of n chars, its ch the array a reader fills. */
const buffer = (n: number): Step[] => [
  { new: "org.apache.xerces.util.XMLStringBuffer", desc: "(I)V", args: [n], as: "b" },
  { get: "b", field: "ch", as: "c" },
];
const chars: Step = { get: "b", field: "ch", canon: "chars" };
const read = (off: number, len: number, r = "r"): Step[] => [{ call: r, method: "read", desc: READ, args: [{ ref: "c" }, off, len] }, chars];
const formatter: Step[] = [
  { new: "org.apache.xerces.impl.msg.XMLMessageFormatter", desc: "()V", args: [], as: "f" },
  { new: "java.util.Locale", desc: `(${S}${S})V`, args: ["en", "US"], as: "l" },
];
const utf8 = (size: number, input = "in"): Step => ({ new: IO + "UTF8Reader", desc: `(${IN}I${MF}${LOC})V`, args: [{ ref: input }, size, { ref: "f" }, { ref: "l" }], as: "r" });

const scenarios: Scenario[] = [];

/** A UTF8Reader of fBuffer size `size` over the bytes, read `calls` times into a char[] of 16. */
function utf8Case(bytes: readonly number[], reads: readonly number[], size: number, calls: readonly (readonly [number, number])[]): Step[] {
  return [stream(bytes, reads), ...buffer(16), utf8(size), ...calls.flatMap(([off, len]) => read(off, len)), { get: "r", field: "fOffset" }, { get: "r", field: "fBuffer", canon: "bytes" }];
}
const again: readonly (readonly [number, number])[] = [
  [0, 16],
  [0, 16],
  [0, 16],
];

// Every form a first byte takes, alone and after an ASCII character.
const forms: number[][] = [
  [0x41],
  [0x7f],
  [0xc3, 0xa9],
  [0xc0, 0x80],
  [0xdf, 0xbf],
  [0xe2, 0x82, 0xac],
  [0xed, 0xa0, 0x80],
  [0xef, 0xbf, 0xbf],
  [0xf0, 0x9f, 0x98, 0x80],
  [0xf4, 0x8f, 0xbf, 0xbf],
  [0xf4, 0x90, 0x80, 0x80],
  [0xf5, 0x80, 0x80, 0x80],
  [0xf7, 0xbf, 0xbf, 0xbf],
  [0x80],
  [0xbf],
  [0xf8],
  [0xfe],
  [0xff],
];
scenarios.push({
  name: "UTF8Reader: every form of a character, alone, after an ASCII one, and before one",
  err: true,
  steps: [...formatter, ...forms.flatMap((f) => [...utf8Case(f, [], 8, again), ...utf8Case([0x61, ...f], [], 8, again), ...utf8Case([...f, 0x7a], [], 8, again)])],
});

// Each multibyte character split after each of its bytes: the bulk read ends there, the rest comes from read().
const multi = forms.filter((f) => f.length > 1);
scenarios.push({
  name: "UTF8Reader: a character split between the bulk read and single-byte reads",
  err: true,
  steps: [
    ...formatter,
    ...multi.flatMap((f) => f.slice(1).flatMap((_, j) => [...utf8Case(f, [j + 1], 8, again), ...utf8Case([0x61, ...f], [j + 2], 8, again)])),
  ],
});

// Each multibyte character cut short: the stream ends after each of its bytes.
scenarios.push({
  name: "UTF8Reader: a character the stream ends inside, read in one bulk read or two",
  err: true,
  steps: [
    ...formatter,
    ...multi.flatMap((f) =>
      f.slice(1).flatMap((_, j) => {
        const cut = f.slice(0, j + 1);
        return [...utf8Case(cut, [], 8, again), ...utf8Case([0x61, ...cut], [], 8, again), ...utf8Case([0x61, ...cut], [1], 8, again), ...utf8Case([0x61, 0x62, ...cut], [2], 8, again)];
      }),
    ),
  ],
});

// Each multibyte character with a byte that is no continuation in each place after the first.
scenarios.push({
  name: "UTF8Reader: a byte that is no continuation, in the buffer and from read()",
  err: true,
  steps: [
    ...formatter,
    ...multi.flatMap((f) =>
      f.slice(1).flatMap((_, j) => {
        const bad = [...f.slice(0, j + 1), 0x41, ...f.slice(j + 2)];
        const bad2 = [...f.slice(0, j + 1), 0xc0, ...f.slice(j + 2)];
        return [
          ...utf8Case(bad, [], 8, again),
          ...utf8Case([0x61, ...bad], [], 8, again),
          ...utf8Case([0x61, ...bad], [j + 2], 8, again),
          ...utf8Case([0x61, ...bad2], [j + 2], 8, again),
        ];
      }),
    ),
  ],
});

// A longer text in several bulk reads, through a small buffer, at an offset in the char[].
const text = [0x3c, 0x61, 0x3e, 0xc3, 0xa9, 0xe2, 0x82, 0xac, 0xf0, 0x9f, 0x98, 0x80, 0x7a, 0xf0, 0x9f, 0x98, 0x80, 0x0d, 0x0a];
scenarios.push({
  name: "UTF8Reader: a text in pieces, the buffer smaller than asked, an offset into the array",
  err: true,
  steps: [
    ...formatter,
    ...[1, 2, 3, 4, 5, 8, 64].flatMap((size) => utf8Case(text, [], size, [[0, 16], [0, 16], [0, 16], [0, 16], [0, 16], [0, 16], [0, 16], [0, 16], [0, 16], [0, 16], [0, 16]])),
    ...utf8Case(text, [3, 1, 0, 2, 5], 64, [[0, 16], [0, 16], [0, 16], [0, 16], [0, 16], [0, 16], [0, 16]]),
    ...utf8Case(text, [], 64, [[4, 3], [4, 3], [10, 6], [0, 0], [15, 1], [15, 1], [15, 1], [15, 1]]),
    // Asked for one more than the buffer holds: cut to it.
    ...utf8Case(text, [], 4, [[0, 5], [0, 5], [0, 5], [0, 5], [0, 5], [0, 5], [0, 5], [0, 5]]),
    // A bad first byte after a character, at an offset: the count is of the characters from the offset.
    ...utf8Case([0x61, 0xff], [], 8, [[4, 8], [4, 8]]),
    ...utf8Case([0x61, 0x62, 0xc3], [], 8, [[5, 8], [5, 8]]),
    // Asked for more than the array holds from the offset: the array write past its end.
    ...utf8Case(text, [], 64, [[12, 8]]),
    ...utf8Case(text, [], 64, [[-1, 4]]),
  ],
});

// A surrogate held over from read() (which nothing in the slice calls): the tests set fSurrogate.
const held = (bytes: readonly number[], size: number, off: number, len: number): Step[] => [
  stream(bytes),
  ...buffer(16),
  utf8(size),
  { set: "r", field: "fSurrogate", value: 0xdc00 },
  ...read(off, len),
  { get: "r", field: "fSurrogate" },
  ...read(0, 16),
];
scenarios.push({
  name: "UTF8Reader: a surrogate held over, written at n + 1",
  err: true,
  steps: [
    ...formatter,
    ...held([0x61, 0x62, 0x63], 8, 0, 16),
    ...held([0x61, 0x62, 0x63], 8, 3, 2),
    ...held([0x61, 0x62, 0x63], 8, 3, 1),
    ...held([], 8, 0, 16),
    ...held([0xc3, 0xa9], 8, 0, 16),
    ...held([0xc3, 0x41], 8, 0, 16),
    ...held([0xc3], 8, 0, 16),
    // A buffer of one byte: the character put back does not fit.
    ...held([0xc3, 0x41], 1, 0, 16),
    ...held([0xe2, 0x82, 0x41], 2, 0, 16),
    ...held([0xf0, 0x9f, 0x98, 0x41], 3, 0, 16),
    ...held([0x61], 8, 15, 4),
    // The held surrogate is counted as a byte read: a call that reads one byte decodes two, the second left in the
    // buffer by the call before.
    stream([0xc3, 0xa9, 0xc3, 0x41], [2, 1]),
    ...buffer(16),
    utf8(8),
    ...read(0, 16),
    { set: "r", field: "fSurrogate", value: 0xdc00 },
    ...read(0, 16),
    { get: "r", field: "fBuffer", canon: "bytes" },
    ...read(0, 16),
    stream([0xe2, 0x82, 0xac, 0xe2, 0x82, 0x41], [3, 2]),
    ...buffer(16),
    utf8(8),
    ...read(0, 16),
    { set: "r", field: "fSurrogate", value: 0xdc00 },
    ...read(0, 16),
    { get: "r", field: "fBuffer", canon: "bytes" },
    ...read(0, 16),
  ],
});

// What the reader is given: null stream, null formatter, an empty stream, a count of 0, close.
scenarios.push({
  name: "UTF8Reader: its fields, close, and what it is given",
  err: true,
  steps: [
    ...formatter,
    stream([0x61]),
    utf8(5),
    { get: "r", field: "fBuffer", canon: "bytes" },
    { get: "r", field: "fOffset" },
    { get: "r", field: "fSurrogate" },
    { get: "r", field: "fFormatter" },
    { get: "r", field: "fLocale" },
    { get: "r", field: "fInputStream" },
    { call: "r", method: "close", desc: "()V", args: [] },
    { call: "r", method: "close", desc: "()V", args: [] },
    { new: IO + "UTF8Reader", desc: `(${IN}I${MF}${LOC})V`, args: [null, 4, { ref: "f" }, { ref: "l" }], as: "n" },
    ...buffer(4),
    ...read(0, 4, "n"),
    { call: "n", method: "close", desc: "()V", args: [] },
    stream([0xff], [], "bad"),
    { new: IO + "UTF8Reader", desc: `(${IN}I${MF}${LOC})V`, args: [{ ref: "bad" }, 4, null, null], as: "nf" },
    ...read(0, 4, "nf"),
    stream([0x80], [], "bad2"),
    { new: IO + "UTF8Reader", desc: `(${IN}I${MF}${LOC})V`, args: [{ ref: "bad2" }, 4, { ref: "f" }, null], as: "nl" },
    ...read(0, 4, "nl"),
    { new: IO + "UTF8Reader", desc: `(${IN}I${MF}${LOC})V`, args: [{ ref: "bad2" }, 0, { ref: "f" }, null], as: "z" },
    ...read(0, 4, "z"),
    ...read(0, 4, "z"),
    // The private methods that throw, called directly.
    { call: "r", method: "expectedByte", desc: "(II)V", args: [7, 9] },
    { call: "r", method: "invalidByte", desc: "(III)V", args: [-1, 0, 5] },
    { call: "r", method: "invalidSurrogate", desc: "(I)V", args: [255] },
    { call: "r", method: "invalidSurrogate", desc: "(I)V", args: [-1] },
  ],
});

// ASCIIReader: every byte value, through buffers of several sizes.
const ascii = (size: number, input = "in"): Step => ({ new: IO + "ASCIIReader", desc: `(${IN}I${MF}${LOC})V`, args: [{ ref: input }, size, { ref: "f" }, { ref: "l" }], as: "r" });
const every = Array.from({ length: 256 }, (_, i) => i);
scenarios.push({
  name: "ASCIIReader: every byte, in pieces",
  err: true,
  steps: [
    ...formatter,
    ...[256, 300, 100, 7].flatMap((size) => [
      stream(every, [64, 0, 200]),
      { new: "org.apache.xerces.util.XMLStringBuffer", desc: "(I)V", args: [300], as: "b" },
      { get: "b", field: "ch", as: "c" },
      ascii(size),
      ...read(0, 300),
      ...read(0, 300),
      ...read(40, 300),
      ...read(40, 300),
      ...read(0, 0),
      ...read(0, 300),
      ...read(0, 300),
      ...read(0, 300),
      ...read(0, 300),
      ...read(0, 300),
    ]),
    // Asked for one more than the buffer holds: cut to it.
    stream(every.slice(60, 70), [], "in3"),
    ...buffer(16),
    ascii(4, "in3"),
    ...read(0, 5),
    ...read(0, 5),
    ...read(0, 5),
    ...read(0, 5),
    { get: "r", field: "fFormatter" },
    { get: "r", field: "fLocale" },
    stream([0x61, 0x62, 0x63]),
    ...buffer(2),
    ascii(8),
    ...read(1, 8),
    stream([0x61], [], "in2"),
    ascii(8, "in2"),
    ...read(-1, 8),
    { call: "r", method: "close", desc: "()V", args: [] },
    { new: IO + "ASCIIReader", desc: `(${IN}I${MF}${LOC})V`, args: [null, 4, null, null], as: "n" },
    ...read(0, 2, "n"),
    { call: "n", method: "close", desc: "()V", args: [] },
    { get: "r", field: "fBuffer", canon: "bytes" },
  ],
});

// UCSReader: each encoding constant (and two that are none), even and odd counts, the stream ending.
const ucs = (enc: number, size: number | null, input = "in"): Step =>
  size === null
    ? { new: IO + "UCSReader", desc: `(${IN}S)V`, args: [{ ref: input }, enc], as: "r" }
    : { new: IO + "UCSReader", desc: `(${IN}IS)V`, args: [{ ref: input }, size, enc], as: "r" };
const ucsBytes = [0x00, 0x41, 0x30, 0xd8, 0x01, 0x00, 0xff, 0xfe, 0x12, 0x34, 0x56, 0x78, 0x9a, 0xbc, 0xde, 0xf0, 0x00, 0x01, 0x00, 0x42];
const ucsCase = (enc: number, size: number | null, bytes: readonly number[], reads: readonly number[], calls: readonly (readonly [number, number])[]): Step[] => [
  stream(bytes, reads),
  ...buffer(16),
  ucs(enc, size),
  ...calls.flatMap(([off, len]) => read(off, len)),
  { get: "r", field: "fBuffer", canon: size === null ? undefined : "bytes" },
];
const ucsCalls: readonly (readonly [number, number])[] = [
  [0, 3],
  [0, 3],
  [2, 2],
  [0, 16],
  [0, 16],
  [0, 16],
];
for (const enc of [1, 2, 4, 8, 0, 3]) {
  scenarios.push({
    name: `UCSReader: encoding ${enc}`,
    err: true,
    steps: [
      ...ucsCase(enc, 64, ucsBytes, [], ucsCalls),
      ...ucsCase(enc, 64, ucsBytes, [3, 5, 1, 2], ucsCalls),
      ...ucsCase(enc, 64, ucsBytes, [0, 7], ucsCalls),
      ...ucsCase(enc, 64, ucsBytes.slice(0, 7), [], ucsCalls),
      ...ucsCase(enc, 64, ucsBytes.slice(0, 5), [2], ucsCalls),
      ...ucsCase(enc, 64, [], [], ucsCalls),
      // A buffer that a count it does not divide fills: the character finished past its end.
      ...ucsCase(enc, 6, ucsBytes, [], ucsCalls),
      ...ucsCase(enc, 5, ucsBytes, [], ucsCalls),
      ...ucsCase(enc, 4, ucsBytes, [3], ucsCalls),
      ...ucsCase(enc, 8, ucsBytes, [7, 5], ucsCalls),
      ...ucsCase(enc, null, ucsBytes, [], [[0, 16], [0, 16]]),
      ...ucsCase(enc, 64, ucsBytes, [], [[12, 8]]),
    ],
  });
}
scenarios.push({
  name: "UCSReader: its fields, close, a null stream",
  err: true,
  steps: [
    stream([1, 2]),
    ucs(2, null),
    { get: "r", field: "fEncoding" },
    { get: "r", field: "fBuffer" },
    { call: "r", method: "close", desc: "()V", args: [] },
    ucs(4, 16),
    { get: "r", field: "fBuffer", canon: "bytes" },
    { new: IO + "UCSReader", desc: `(${IN}S)V`, args: [null, 1], as: "n" },
    ...buffer(4),
    ...read(0, 2, "n"),
    { call: "n", method: "close", desc: "()V", args: [] },
  ],
});

// XMLInputSource: the three constructors, the getters, the setters it has.
const SRC = "org.apache.xerces.xni.parser.XMLInputSource";
const getters = (x: string): Step[] =>
  [
    ["getPublicId", S],
    ["getSystemId", S],
    ["getBaseSystemId", S],
    ["getByteStream", IN],
    ["getCharacterStream", "Ljava/io/Reader;"],
    ["getEncoding", S],
  ].map(([m, d]) => ({ call: x, method: m, desc: `()${d}`, args: [] }));
scenarios.push({
  name: "XMLInputSource",
  err: true,
  steps: [
    ...formatter,
    stream([]),
    utf8(4),
    { new: SRC, desc: `(${S}${S}${S})V`, args: ["p", "s", "b"], as: "a" },
    ...getters("a"),
    { new: SRC, desc: `(${S}${S}${S}${IN}${S})V`, args: ["p2", "s2", "b2", { ref: "in" }, "UTF-8"], as: "x" },
    ...getters("x"),
    { new: SRC, desc: `(${S}${S}${S}Ljava/io/Reader;${S})V`, args: [null, null, null, { ref: "r" }, null], as: "y" },
    ...getters("y"),
    { call: "y", method: "setByteStream", desc: `(${IN})V`, args: [{ ref: "in" }] },
    { call: "y", method: "setCharacterStream", desc: "(Ljava/io/Reader;)V", args: [null] },
    { call: "y", method: "setEncoding", desc: `(${S})V`, args: ["ISO-8859-1"] },
    ...getters("y"),
    { call: "x", method: "setByteStream", desc: `(${IN})V`, args: [null] },
    { call: "x", method: "setCharacterStream", desc: "(Ljava/io/Reader;)V", args: [{ ref: "r" }] },
    { call: "x", method: "setEncoding", desc: `(${S})V`, args: [null] },
    ...getters("x"),
  ],
});

// EncodingMap: both tables whole, then a lookup of each name, its lower case, and names it does not hold.
const EM = "org.apache.xerces.util.EncodingMap";
const lookup = (name: string | null): Step => ({ static: EM, method: "getIANA2JavaMapping", desc: `(${S})${S}`, args: [name] });
const names = ["UTF-8", "utf-8", "UTF8", "UTF-16", "UTF-16BE", "UTF-16LE", "ISO-8859-1", "US-ASCII", "ASCII", "EBCDIC-CP-CH", "SHIFT_JIS", "WINDOWS-1252", "IBM037", "IBM-37", "ISO-10646-UCS-2", "ISO-10646-UCS-4", "", " UTF-8", "X0208dbiJIS_X0208-1983", "EBCDIC-LATIN9--EURO", null];
scenarios.push({
  name: "EncodingMap: both tables, and lookups",
  steps: [
    { get: EM, field: "fIANA2JavaMap", canon: "entries", as: "iana" },
    { get: EM, field: "fJava2IANAMap", canon: "entries" },
    ...names.map(lookup),
  ],
});
// The names the original's static initializer puts, read from its decompiled text.
const decompiled = readFileSync(new URL("../../decompiled/cfr/xercesImpl/org/apache/xerces/util/EncodingMap.java", import.meta.url), "utf8");
const heldNames = [...new Set([...decompiled.matchAll(/^\s+fIANA2JavaMap\.put\("([^"]*)", "([^"]*)"\);$/gm)].map((m) => m[1]))];
if (heldNames.length < 300) throw new Error("EncodingMap's names were not found");
scenarios.push({
  name: "EncodingMap: every name the table holds, upper and lower case",
  steps: heldNames.flatMap((n) => [lookup(n), lookup(n.toLowerCase())]),
});

// XMLChar: each ASCII character, and a few past it, first and later in a name.
const XC = "org.apache.xerces.util.XMLChar";
const probe: string[] = [];
for (let c = 0; c < 128; c++) {
  const ch = String.fromCharCode(c);
  probe.push(ch, "A" + ch, ch + "A", "A" + ch + "A");
}
probe.push("\u00e9", "A\u00e9", "\u0100", "A\uffff", "UTF-8", "ISO-8859-1", "x-user", "8bit", "-x", ".x", "_x", "");
scenarios.push({
  name: "XMLChar: isValidIANAEncoding and isValidJavaEncoding",
  steps: [null, ...probe].flatMap((s) => [
    { static: XC, method: "isValidIANAEncoding", desc: `(${S})Z`, args: [s] },
    { static: XC, method: "isValidJavaEncoding", desc: `(${S})Z`, args: [s] },
  ]),
});

// ASCII, every other character escaped: the files in the repository are ASCII. One step a line.
const lines = scenarios.map((s) => `{"name": ${JSON.stringify(s.name)}${s.err ? ', "err": true' : ""}, "steps": [\n${s.steps.map((x) => " " + JSON.stringify(x)).join(",\n")}\n]}`);
process.stdout.write(`[\n${lines.join(",\n")}\n]`.replace(/[^\n\x20-\x7e]/g, (c) => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0")) + "\n");
