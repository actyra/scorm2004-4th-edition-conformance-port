/**
 * Call scenarios for Xerces's SymbolTable (with its Entry), XMLString, XMLStringBuffer and QName (step 2 part
 * (b) of docs/design/cp-xml.md), the members the SAX parse runs (oracle/sax-touched.json). For
 * oracle/call-oracle.js:
 *
 *   node --experimental-strip-types oracle/scenarios/xerces-strings.ts > oracle/scenarios/xerces-strings.json
 *   npm run oracle -- call oracle/scenarios/xerces-strings.json oracle/golden/xerces-strings.json
 *
 * A char is given as its code unit and a char[] as an array of code units (src/java/chars.ts). Where the
 * branches part:
 * - SymbolTable: a one-bucket table, so every symbol collides: a bucket entry of another length, one of the
 *   same length that differs at the first and at the last character, and a match, by String and by char[]
 *   (the two kinds of Entry share the bucket). The hashes at int overflow: eight U+FFFF and eight 'z' wrap
 *   n * 37 + ch past 2^31, and the 27-bit mask (0x7FFFFFF) leaves a value that tells an int from a double
 *   and a 27-bit mask from a 31-bit one. Each bucket's chain is read back through fBuckets, element and the
 *   Entry fields. The 101-entry default and a 7-entry table spread the same symbols over different buckets.
 *   Negative sizes and lengths, ranges past the array, and null arguments, each where Java throws.
 * - XMLString: toString with a length of 0 and above, an offset past the array; setValues from another
 *   XMLString, which shares its array.
 * - XMLStringBuffer: append without and with growth (32 more than needed), from each argument type; growth
 *   from a zero-length buffer; clear, which keeps the array; fOneCharBuffer, the one-char array append(char)
 *   goes through.
 * - XMLString (#117): clear, which leaves a length of -1; equals(String) for null, a different length, a
 *   difference at the first and at a later char, a match at an offset, the empty string against a length of 0
 *   and of -1, a null array (NullPointerException) and a window past the array's end
 *   (ArrayIndexOutOfBoundsException).
 * - QName: the four fields after each setter and clear, and a copy from another QName; the two constructors
 *   #117 adds, from four strings (nulls among them) and from a QName, and from a null QName.
 */
import type { Scenario, Step } from "./messages.ts";

const ST = "org.apache.xerces.util.SymbolTable";
const XS = "org.apache.xerces.xni.XMLString";
const XB = "org.apache.xerces.util.XMLStringBuffer";
const QN = "org.apache.xerces.xni.QName";
const S = "Ljava/lang/String;";

const codes = (s: string): number[] => Array.from({ length: s.length }, (_, i) => s.charCodeAt(i));
const add = (t: string, s: string | null): Step => ({ call: t, method: "addSymbol", desc: `(${S})${S}`, args: [s] });
const addChars = (t: string, a: number[] | null, off: number, n: number): Step => ({ call: t, method: "addSymbol", desc: `([CII)${S}`, args: [a, off, n] });
const hash = (t: string, s: string | null): Step => ({ call: t, method: "hash", desc: `(${S})I`, args: [s] });
const hashChars = (t: string, a: number[] | null, off: number, n: number): Step => ({ call: t, method: "hash", desc: "([CII)I", args: [a, off, n] });
/**
 * The chain of bucket i of table t, depth entries long: each entry's symbol, its characters (by length) and
 * its next, which is null after the last. depth comes from buckets() below, so a wrong count is a harness
 * error (a get on a ref holding null), not a quiet pass.
 */
function chain(t: string, i: number, depth: number, p: string = t): Step[] {
  const steps: Step[] = [{ get: t, field: "fBuckets", as: `${p}b` }, { element: `${p}b`, index: i, as: `${p}e0` }];
  for (let k = 0; k < depth; k++) {
    const e = `${p}e${k}`;
    steps.push({ get: e, field: "symbol" }, { get: e, field: "characters", as: `${e}c` }, { get: e, field: "next", as: `${p}e${k + 1}` });
  }
  return steps;
}
/** Java's SymbolTable.hash(String), to place symbols in buckets when writing the scenarios. */
function javaHash(s: string): number {
  let n = 0;
  for (let i = 0; i < s.length; i++) n = (Math.imul(n, 37) + s.charCodeAt(i)) | 0;
  return n & 0x7ffffff;
}
/** Each non-empty bucket of a table of the given size holding the given distinct symbols: [bucket, count]. */
function buckets(symbols: string[], size: number): [number, number][] {
  const count = new Map<number, number>();
  for (const s of symbols) count.set(javaHash(s) % size, (count.get(javaHash(s) % size) ?? 0) + 1);
  return [...count.entries()].sort((a, b) => a[0] - b[0]);
}

const HIGH = "\uffff".repeat(8);
const Z8 = "z".repeat(8);
const scenarios: Scenario[] = [];

scenarios.push({
  name: "SymbolTable: one bucket, every symbol colliding",
  steps: [
    { new: ST, desc: "(I)V", args: [1], as: "t" },
    { get: "t", field: "fTableSize" },
    add("t", "abc"),
    add("t", "ab"), // another length in the bucket
    add("t", "xbc"), // same length, differs at the first character
    add("t", "abx"), // same length, differs at the last
    add("t", "abc"), // a match, after three entries that are not
    addChars("t", codes("--abc--"), 2, 3), // the String's entry, found from a char[]
    addChars("t", codes("abd"), 0, 3), // a char[] entry
    add("t", "abd"), // found by String
    addChars("t", codes("ab"), 0, 2),
    addChars("t", codes("xab"), 1, 0), // the empty symbol
    add("t", ""),
    // Newest first: "", abd, abx, xbc, ab, abc.
    ...chain("t", 0, 6),
    { element: "te1c", index: 0 },
    { element: "te1c", index: 2 },
  ],
});

const WORDS = ["a", "b", "xml", "version", "encoding", "CP", "LMS", "\u00e9t\u00e9", HIGH, Z8, "item", "title", "adlcp", "imsss"];
scenarios.push({
  name: "SymbolTable: the default table and a 7-entry one spread the same symbols",
  steps: [
    { new: ST, desc: "()V", args: [], as: "d" },
    { get: "d", field: "fTableSize" },
    { new: ST, desc: "(I)V", args: [7], as: "s" },
    ...WORDS.flatMap((w) => [add("d", w), add("s", w), hash("d", w)]),
    ...buckets(WORDS, 7).flatMap(([i, n]) => chain("s", i, n, `s${i}_`)),
    ...buckets(WORDS, 101).filter(([, n]) => n > 1).flatMap(([i, n]) => chain("d", i, n, `d${i}_`)),
  ],
});

scenarios.push({
  name: "SymbolTable.hash: int overflow and the 27-bit mask, by String and char[]",
  steps: [
    { new: ST, desc: "()V", args: [], as: "t" },
    hash("t", ""),
    hash("t", "a"),
    hash("t", HIGH),
    hash("t", Z8),
    hash("t", "\ud800\udc00" + HIGH + "q"),
    hash("t", "The quick brown fox jumps over the lazy dog"),
    hashChars("t", codes(HIGH), 0, 8),
    hashChars("t", codes("." + Z8 + "."), 1, 8),
    hashChars("t", codes("abc"), 0, 0),
    hashChars("t", codes("abc"), 3, 0),
    hashChars("t", codes("abc"), 9, -1), // a negative length: the loop does not run
    hashChars("t", codes("abc"), 1, 3), // past the end: index 3
    hashChars("t", codes("abc"), -2, 1), // before the start: index -2
    hashChars("t", null, 0, 1),
    hashChars("t", null, 0, 0),
    hash("t", null),
  ],
});

scenarios.push({
  name: "SymbolTable: where Java throws",
  steps: [
    { new: ST, desc: "(I)V", args: [-1] },
    { new: ST, desc: "(I)V", args: [0], as: "z" },
    add("z", "a"), // hash % 0
    { new: ST, desc: "()V", args: [], as: "t" },
    add("t", null),
    addChars("t", codes("abc"), 2, 2), // index 3 in hash
    addChars("t", null, 0, 1),
    addChars("t", null, 0, 0), // the hash reads nothing; System.arraycopy in Entry refuses the null
    addChars("t", codes("abc"), 0, -1), // new char[-1] in Entry
    addChars("t", codes("abc"), 4, 0), // arraycopy at srcPos 4 of 3
    addChars("t", codes("abc"), 3, 0),
    ...chain("t", 0, 1),
  ],
});

scenarios.push({
  name: "XMLString: setValues and toString",
  steps: [
    { new: XS, desc: "()V", args: [], as: "x" },
    { get: "x", field: "ch" },
    { get: "x", field: "offset" },
    { get: "x", field: "length" },
    { call: "x", method: "toString", desc: `()${S}`, args: [] },
    { call: "x", method: "setValues", desc: "([CII)V", args: [codes("<hello/>"), 1, 5] },
    { call: "x", method: "toString", desc: `()${S}`, args: [] },
    { get: "x", field: "ch", as: "xc" },
    { element: "xc", index: 0 },
    { get: "x", field: "offset" },
    { get: "x", field: "length" },
    { new: XS, desc: "()V", args: [], as: "y" },
    { call: "y", method: "setValues", desc: "(Lorg/apache/xerces/xni/XMLString;)V", args: [{ ref: "x" }] },
    { get: "y", field: "ch", as: "yc" },
    { same: ["xc", "yc"] }, // the array itself, not a copy
    { call: "y", method: "toString", desc: `()${S}`, args: [] },
    { call: "x", method: "setValues", desc: "([CII)V", args: [codes("ab"), 0, 0] },
    { call: "x", method: "toString", desc: `()${S}`, args: [] },
    { call: "x", method: "setValues", desc: "([CII)V", args: [codes("ab"), 1, -4] },
    { call: "x", method: "toString", desc: `()${S}`, args: [] },
    { call: "x", method: "setValues", desc: "([CII)V", args: [codes("ab"), 1, 2] },
    { call: "x", method: "toString", desc: `()${S}`, args: [] },
    { call: "x", method: "setValues", desc: "([CII)V", args: [codes("ab"), -1, 1] },
    { call: "x", method: "toString", desc: `()${S}`, args: [] },
    { call: "x", method: "setValues", desc: "([CII)V", args: [null, 0, 1] },
    { call: "x", method: "toString", desc: `()${S}`, args: [] },
    { call: "x", method: "setValues", desc: "(Lorg/apache/xerces/xni/XMLString;)V", args: [null] },
    { get: "x", field: "length" },
  ],
});

const eq = (x: string, s: string | null): Step => ({ call: x, method: "equals", desc: `(${S})Z`, args: [s] });
scenarios.push({
  name: "XMLString: clear and equals(String)",
  steps: [
    { new: XS, desc: "()V", args: [], as: "x" },
    { call: "x", method: "setValues", desc: "([CII)V", args: [codes("<item/>"), 1, 4] },
    eq("x", null),
    eq("x", "ite"),
    eq("x", "items"),
    eq("x", "jtem"),
    eq("x", "itex"),
    eq("x", "item"),
    { call: "x", method: "setValues", desc: "([CII)V", args: [codes("ab"), 1, 0] },
    eq("x", ""),
    eq("x", "b"),
    { call: "x", method: "clear", desc: "()V", args: [] },
    { get: "x", field: "ch" },
    { get: "x", field: "offset" },
    { get: "x", field: "length" },
    eq("x", ""),
    { call: "x", method: "toString", desc: `()${S}`, args: [] },
    { call: "x", method: "setValues", desc: "([CII)V", args: [null, 0, 1] },
    eq("x", "a"),
    { call: "x", method: "setValues", desc: "([CII)V", args: [codes("ab"), 1, 2] },
    eq("x", "bc"),
    { call: "x", method: "setValues", desc: "([CII)V", args: [codes("ab"), 1, 2] },
    eq("x", "cd"),
  ],
});

const app = (b: string, desc: string, args: unknown[]): Step => ({ call: b, method: "append", desc, args });
const text = (b: string): Step => ({ call: b, method: "toString", desc: `()${S}`, args: [] });
const len = (b: string, as?: string): Step => (as === undefined ? { get: b, field: "ch" } : { get: b, field: "ch", as });

scenarios.push({
  name: "XMLStringBuffer: append without and with growth, from each argument type",
  steps: [
    { new: XB, desc: "()V", args: [], as: "b" },
    len("b"),
    { get: "b", field: "length" },
    text("b"),
    app("b", "(C)V", [0x3c]),
    { get: "b", field: "fOneCharBuffer", as: "one" },
    { element: "one", index: 0 },
    app("b", `(${S})V`, ["svg"]),
    app("b", "([CII)V", [codes("xx:path yy"), 2, 5]),
    { new: XS, desc: "()V", args: [], as: "x" },
    { call: "x", method: "setValues", desc: "([CII)V", args: [codes("<!\ud800\udc00/>"), 2, 4] },
    app("b", "(Lorg/apache/xerces/xni/XMLString;)V", [{ ref: "x" }]),
    text("b"),
    { get: "b", field: "length" },
    len("b"),
    app("b", `(${S})V`, ["0123456789abcdefghij"]), // 16 + 20 > 32: a new array of 32 + 20 + 32
    len("b"),
    text("b"),
    app("b", "([CII)V", [codes("k".repeat(60)), 0, 60]), // 36 + 60 > 84: 84 + 60 + 32
    len("b"),
    { get: "b", field: "length" },
    app("b", "(C)V", [0xffff]),
    { get: "b", field: "length" },
    { get: "b", field: "ch", as: "bc" },
    { element: "bc", index: 96 },
    { element: "bc", index: 0 },
    { set: "b", field: "offset", value: 5 }, // as the inherited setValues could leave it
    { call: "b", method: "clear", desc: "()V", args: [] },
    { get: "b", field: "offset" },
    { get: "b", field: "length" },
    len("b"), // clear keeps the array
    text("b"),
    app("b", `(${S})V`, [""]),
    text("b"),
  ],
});

scenarios.push({
  name: "XMLStringBuffer: zero and negative sizes, and where append throws",
  steps: [
    { new: XB, desc: "(I)V", args: [-1] },
    { new: XB, desc: "(I)V", args: [0], as: "z" },
    len("z"),
    app("z", "(C)V", [0x41]), // 0 + 1 > 0: a new array of 0 + 1 + 32
    len("z"),
    text("z"),
    { new: XB, desc: "(I)V", args: [0], as: "s" },
    app("s", `(${S})V`, ["abc"]),
    len("s"),
    { new: XB, desc: "(I)V", args: [4], as: "b" },
    app("b", `(${S})V`, [null]),
    app("b", "([CII)V", [null, 0, 1]),
    app("b", "([CII)V", [null, 0, 0]),
    app("b", "([CII)V", [codes("abc"), 2, 2]), // within the array's room, past the argument's end
    app("b", "([CII)V", [codes("abc"), -1, 1]),
    app("b", "([CII)V", [codes("abc"), 0, -1]), // 0 + -1 > 4 is false; arraycopy refuses the length
    { get: "b", field: "length" },
    app("b", "(Lorg/apache/xerces/xni/XMLString;)V", [null]),
    { new: XS, desc: "()V", args: [], as: "x" },
    app("b", "(Lorg/apache/xerces/xni/XMLString;)V", [{ ref: "x" }]), // ch null, length 0
    { get: "b", field: "length" },
    text("b"),
    // Growth only past the array: a buffer filled exactly keeps its array, by each append.
    { new: XB, desc: "(I)V", args: [3], as: "e" },
    app("e", "([CII)V", [codes("abc"), 0, 3]),
    len("e"),
    app("e", "(C)V", [0x64]), // 3 + 1 > 3: 3 + 1 + 32
    len("e"),
    { new: XB, desc: "(I)V", args: [2], as: "f" },
    app("f", `(${S})V`, ["ab"]),
    len("f"),
    text("f"),
    // append(char) through a one-char array that is not there: null, then empty.
    { set: "f", field: "fOneCharBuffer", value: null },
    app("f", "(C)V", [0x63]),
    { set: "f", field: "fOneCharBuffer", value: [] },
    app("f", "(C)V", [0x63]),
    text("f"),
    { set: "b", field: "ch", value: null },
    app("b", `(${S})V`, ["a"]),
    app("b", "([CII)V", [codes("a"), 0, 1]),
  ],
});

const fields = (q: string): Step[] => ["prefix", "localpart", "rawname", "uri"].map((field) => ({ get: q, field }));
scenarios.push({
  name: "QName: the setters, clear and a copy",
  steps: [
    { new: QN, desc: "()V", args: [], as: "q" },
    ...fields("q"),
    { call: "q", method: "setValues", desc: `(${S}${S}${S}${S})V`, args: ["adlcp", "location", "adlcp:location", "http://www.adlnet.org/xsd/adlcp_v1p3"] },
    ...fields("q"),
    { new: QN, desc: "()V", args: [], as: "r" },
    { call: "r", method: "setValues", desc: "(Lorg/apache/xerces/xni/QName;)V", args: [{ ref: "q" }] },
    ...fields("r"),
    { call: "q", method: "clear", desc: "()V", args: [] },
    ...fields("q"),
    ...fields("r"),
    { call: "r", method: "setValues", desc: `(${S}${S}${S}${S})V`, args: [null, "item", "item", null] },
    ...fields("r"),
    { call: "r", method: "setValues", desc: "(Lorg/apache/xerces/xni/QName;)V", args: [null] },
    ...fields("r"),
  ],
});

scenarios.push({
  name: "QName: the constructors from four strings and from a QName",
  steps: [
    { new: QN, desc: `(${S}${S}${S}${S})V`, args: ["adlcp", "location", "adlcp:location", "http://www.adlnet.org/xsd/adlcp_v1p3"], as: "q" },
    ...fields("q"),
    { new: QN, desc: `(${S}${S}${S}${S})V`, args: [null, "item", "item", null], as: "n" },
    ...fields("n"),
    { new: QN, desc: "(Lorg/apache/xerces/xni/QName;)V", args: [{ ref: "q" }], as: "c" },
    ...fields("c"),
    { call: "q", method: "clear", desc: "()V", args: [] },
    ...fields("c"),
    { new: QN, desc: "(Lorg/apache/xerces/xni/QName;)V", args: [null], as: "z" },
  ],
});

process.stdout.write(JSON.stringify(scenarios, null, 1) + "\n");
