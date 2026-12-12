/**
 * Call scenarios for cp-xml.md section 6 entry 5 (#120): the DTD content models of
 * org.apache.xerces.impl.dtd.models (the CMNode tree, CMStateSet, and the Simple, Mixed and DFA content
 * models) and the DTD datatype validators of org.apache.xerces.impl.dv and .dv.dtd (DTDDVFactory, its
 * implementation's table, the seven validators, and DatatypeException's message). For oracle/call-oracle.js:
 *
 *   node --experimental-strip-types oracle/scenarios/xerces-dtd-dv.ts > oracle/scenarios/xerces-dtd-dv.json
 *   npm run oracle -- call oracle/scenarios/xerces-dtd-dv.json oracle/golden/xerces-dtd-dv.json
 *
 * Reference identity: the content models compare rawname, uri and localpart with ==, and DFAContentModel
 * compares a leaf's localpart with its interned fEpsilonString (ledger/xerces-identity.json, kind
 * interned). The parser fills a QName with symbols, so every part is passed as {"intern": ...}, the epsilon
 * text included; the false arms come from distinct texts.
 *
 * Where the branches part:
 * - CMStateSet: the two ints up to 64 bits and the byte array past them (65 bits is 9 bytes), seen through
 *   fBits1, fBits2, fByteArray and hashCode, which also show the sign bits: bit 31 of an int, bit 7 of a byte
 *   (a byte reads signed), setBit(-1) under 65 bits (bit 31 of fBits1: Java masks 1 << -1) and over 64 (byte
 *   index -1). Each method's arms: a bit past the count, a negative count, sets of other sizes, null, and
 *   toString's catch (no array: NullPointerException; a short one: ArrayIndexOutOfBoundsException).
 * - The CMNode tree: the leaf, wildcard, unary and binary nodes; bad node types; firstPos and lastPos before
 *   setMaxStates (a set of -1 bits), cached after; nullability of choices, sequences and repetitions; null
 *   children.
 * - SimpleContentModel: operators 0 to 5 over counts 0 to 3, an offset, an unknown operator, no second child.
 * - MixedContentModel: ordered and unordered, element and wildcard children (types 6, 7, 8), character data
 *   (localpart null) skipped; the original's offset bug, with an offset and a wildcard, so that the uri it
 *   reads (qNameArray[n4]) differs from the child's (qNameArray[n + n4]); more children than the ordered list.
 * - DFAContentModel: sequences, choices and repetitions; repeated names sharing a symbol; wildcards (all
 *   with a null rawname, so sharing the first wildcard's symbol); an epsilon leaf; character data with mixed;
 *   bad trees (a CMAny with a non-wildcard type reaches the CMLeaf, CMBinOp and CMUniOp casts; an unknown
 *   type; counts that do not match the leaves; negative counts); and state-table growth, from
 *   (a|b)* a (a|b)^6, whose 129 states (2^7, and the start state, which no input leads back to) pass 4 per
 *   leaf twice (64, 96, 144), read back through the lengths of fFinalStateFlags and fTransTable and the first
 *   null row, 129. fTransTableSize is read too: it is never written, so it stays 0.
 * - DTDDVFactory: getInstance() and getInstance(String) with the default name, the only name the original
 *   passes; another name would give the port's plain Error (src/java/Thread.ts) where Java gives a
 *   DVFactoryException, so no scenario passes one. The table: IDREF and NMTOKEN shared with their lists,
 *   ENTITY's entry a second instance; two factories share one table.
 * - The validators, with a real ValidationState over the entityState double: valid and invalid values, a
 *   duplicate ID, the lists' tokenizer (empty, whitespace only, mixed delimiters), a list whose middle token
 *   is invalid (the tokens before it are recorded), null values and contexts. Their keys are not in
 *   XMLSchemaMessages, so a thrown one's toString throws MissingResourceException (recorded as the class name
 *   and what toString threw, call-oracle.js header).
 * - DatatypeException: a key in the bundle formatted with String and null arguments, too few arguments, no
 *   arguments array, a quoted pattern; FormatFailed, from an argument whose toString throws (a
 *   DatatypeException whose key is missing); a missing key; a null key. No argument is a number: the
 *   port's MessageFormat refuses Number arguments (src/java/MessageFormat.ts).
 */
import type { Scenario, Step } from "./messages.ts";

const QN = "org.apache.xerces.xni.QName";
const MD = "org.apache.xerces.impl.dtd.models.";
const SS = MD + "CMStateSet";
const LEAF = MD + "CMLeaf";
const ANY = MD + "CMAny";
const BIN = MD + "CMBinOp";
const UNI = MD + "CMUniOp";
const DFA = MD + "DFAContentModel";
const MIX = MD + "MixedContentModel";
const SIM = MD + "SimpleContentModel";
const DV = "org.apache.xerces.impl.dv.";
const FACTORY = DV + "DTDDVFactory";
const IMPL = DV + "dtd.DTDDVFactoryImpl";
const LIST = DV + "dtd.ListDatatypeValidator";
const DE = DV + "DatatypeException";
const IDVE = DV + "InvalidDatatypeValueException";
const DVFE = DV + "DVFactoryException";
const VS = "org.apache.xerces.impl.validation.ValidationState";

const S = "Ljava/lang/String;";
const QND = "Lorg/apache/xerces/xni/QName;";
const QNA = "[" + QND;
const NODE = "Lorg/apache/xerces/impl/dtd/models/CMNode;";
const SSD = "Lorg/apache/xerces/impl/dtd/models/CMStateSet;";
const CTX = "Lorg/apache/xerces/impl/dv/ValidationContext;";
const DVD = "Lorg/apache/xerces/impl/dv/DatatypeValidator;";
const OBJA = "[Ljava/lang/Object;";

const U1 = "urn:example:one";
const U2 = "urn:example:two";
const EPSILON = "<<CMNODE_EPSILON>>";

const r = (ref: string): { ref: string } => ({ ref });
const i = (text: string): { intern: string } => ({ intern: text });
type Part = string | null;
const part = (p: Part): { intern: string } | null => (p === null ? null : i(p));
const qn = (as: string, prefix: Part, local: Part, raw: Part, uri: Part): Step => ({
  new: QN,
  desc: `(${S}${S}${S}${S})V`,
  args: [part(prefix), part(local), part(raw), part(uri)],
  as,
});
/** A QName as the scanner makes one for an element with no prefix: localpart and rawname the name. */
const el = (as: string, name: string, uri: Part = null): Step => qn(as, null, name, name, uri);
const call = (ref: string, method: string, desc: string, args: unknown[] = [], as?: string): Step =>
  as === undefined ? { call: ref, method, desc, args } : { call: ref, method, desc, args, as };
const get = (ref: string, field: string, as?: string): Step => (as === undefined ? { get: ref, field } : { get: ref, field, as });
const elem = (ref: string, index: number, as?: string): Step => (as === undefined ? { element: ref, index } : { element: ref, index, as });
const str = (ref: string): Step => call(ref, "toString", `()${S}`);
const same = (a: string, b: string): Step => ({ same: [a, b] });
const refs = (names: (string | null)[]): ({ ref: string } | null)[] => names.map((n) => (n === null ? null : r(n)));

const scenarios: Scenario[] = [];

// ---- CMStateSet ----------------------------------------------------------------------------------------

const ssNew = (as: string, n: number): Step => ({ new: SS, desc: "(I)V", args: [n], as });
const bit = (ref: string, method: "getBit" | "setBit", n: number): Step => call(ref, method, method === "getBit" ? "(I)Z" : "(I)V", [n]);
const shape = (ref: string): Step[] => [
  get(ref, "fBitCount"), get(ref, "fByteCount"), get(ref, "fBits1"), get(ref, "fBits2"), get(ref, "fByteArray"),
  str(ref), call(ref, "isEmpty", "()Z"), call(ref, "hashCode", "()I"),
];

{
  const steps: Step[] = [{ new: SS, desc: "(I)V", args: [-1] }];
  for (const n of [0, 1, 31, 32, 33, 63, 64, 65, 72, 73]) steps.push(ssNew(`s${n}`, n), ...shape(`s${n}`));
  scenarios.push({ name: "CMStateSet: ints up to 64 bits, a byte array past them", steps });
}

scenarios.push({
  name: "CMStateSet: setBit and getBit at the edges, with the sign bits",
  steps: [
    ssNew("s64", 64),
    bit("s64", "setBit", 0), bit("s64", "setBit", 31), bit("s64", "setBit", 32), bit("s64", "setBit", 63),
    ...shape("s64"),
    bit("s64", "getBit", 31), bit("s64", "getBit", 30), bit("s64", "getBit", 63), bit("s64", "getBit", 62),
    bit("s64", "getBit", 64), bit("s64", "setBit", 64),
    ssNew("s32", 32), bit("s32", "setBit", -1), ...shape("s32"), bit("s32", "getBit", -1), bit("s32", "getBit", 31),
    bit("s32", "setBit", -33), get("s32", "fBits1"), bit("s32", "getBit", 32),
    // One bit of the pair 0 and 32 alone: each int is read for its own half.
    ssNew("lo", 64), bit("lo", "setBit", 0), bit("lo", "getBit", 32), bit("lo", "getBit", 0), str("lo"),
    ssNew("hi", 64), bit("hi", "setBit", 32), bit("hi", "getBit", 0), bit("hi", "getBit", 32), str("hi"), call("hi", "hashCode", "()I"),
    ssNew("s40", 40), bit("s40", "setBit", 33), bit("s40", "setBit", 39), ...shape("s40"), bit("s40", "getBit", 1),
    ssNew("s72", 72), bit("s72", "setBit", 7), get("s72", "fByteArray", "b72"), elem("b72", 0), ...shape("s72"),
    bit("s72", "setBit", 71), bit("s72", "setBit", 64), bit("s72", "setBit", 8), elem("b72", 8), elem("b72", 1), ...shape("s72"),
    bit("s72", "getBit", 7), bit("s72", "getBit", 6), bit("s72", "getBit", 71), bit("s72", "getBit", 72),
    bit("s72", "setBit", 72), bit("s72", "setBit", -1), bit("s72", "getBit", -1),
    // Bit 7 of every byte: the hash sums nine -128s in 32-bit arithmetic.
    ...[15, 23, 31, 39, 47, 55, 63].map((n) => bit("s72", "setBit", n)), call("s72", "hashCode", "()I"), str("s72"),
    call("s72", "zeroBits", "()V"), ...shape("s72"),
  ],
});

scenarios.push({
  name: "CMStateSet: union, setTo, isSameSet and equals across sizes",
  steps: [
    ssNew("a", 40), ssNew("b", 40), bit("a", "setBit", 3), bit("b", "setBit", 35),
    call("a", "union", `(${SSD})V`, [r("b")]), ...shape("a"),
    call("a", "isSameSet", `(${SSD})Z`, [r("b")]), call("b", "union", `(${SSD})V`, [r("a")]), call("a", "isSameSet", `(${SSD})Z`, [r("b")]),
    call("a", "equals", "(Ljava/lang/Object;)Z", [r("b")]), call("a", "equals", "(Ljava/lang/Object;)Z", ["{ 3 35 }"]),
    call("a", "equals", "(Ljava/lang/Object;)Z", [null]), call("a", "equals", "(Ljava/lang/Object;)Z", [r("a")]),
    ssNew("c", 41), call("a", "isSameSet", `(${SSD})Z`, [r("c")]), call("a", "equals", "(Ljava/lang/Object;)Z", [r("c")]),
    call("a", "setTo", `(${SSD})V`, [r("c")]), call("a", "setTo", `(${SSD})V`, [null]),
    call("a", "union", `(${SSD})V`, [null]), call("a", "isSameSet", `(${SSD})Z`, [null]),
    // Union with a set of another size: the ints are or-ed whatever the sizes.
    bit("c", "setBit", 40), call("a", "union", `(${SSD})V`, [r("c")]), ...shape("a"),
    ssNew("d", 72), ssNew("e", 72), bit("d", "setBit", 7), bit("e", "setBit", 70),
    call("d", "isSameSet", `(${SSD})Z`, [r("e")]), call("d", "union", `(${SSD})V`, [r("e")]), ...shape("d"),
    call("e", "setTo", `(${SSD})V`, [r("d")]), call("d", "isSameSet", `(${SSD})Z`, [r("e")]), call("d", "equals", "(Ljava/lang/Object;)Z", [r("e")]),
    call("d", "hashCode", "()I"), call("e", "hashCode", "()I"), bit("e", "setBit", 0), call("d", "isSameSet", `(${SSD})Z`, [r("e")]),
    // A byte array of ten against one of nine: union reads past the shorter one.
    ssNew("f", 73), ssNew("g", 80), call("g", "union", `(${SSD})V`, [r("d")]), call("f", "union", `(${SSD})V`, [r("d")]), ...shape("f"),
    call("f", "isSameSet", `(${SSD})Z`, [r("g")]), call("g", "setTo", `(${SSD})V`, [r("f")]), call("d", "union", `(${SSD})V`, [null]),
    // Under 65 bits union reads only the ints: a byte-array set is or-ed through its (zero) ints.
    ssNew("h", 10), bit("h", "setBit", 2), call("h", "union", `(${SSD})V`, [r("d")]), ...shape("h"),
  ],
});

scenarios.push({
  name: "CMStateSet: toString's catch, and fields set out of shape",
  steps: [
    ssNew("t", 72), bit("t", "setBit", 0), bit("t", "setBit", 65),
    { set: "t", field: "fByteArray", value: null }, str("t"), call("t", "isEmpty", "()Z"), call("t", "hashCode", "()I"),
    { set: "t", field: "fByteArray", value: [3] }, str("t"), call("t", "hashCode", "()I"), call("t", "isEmpty", "()Z"),
    { set: "t", field: "fByteArray", value: [1, -1, 0, 0, 0, 0, 0, 0, -128] }, str("t"), call("t", "hashCode", "()I"),
    ssNew("u", 20), { set: "u", field: "fBits2", value: 2147483647 }, { set: "u", field: "fBits1", value: 5 },
    call("u", "hashCode", "()I"), str("u"), call("u", "isEmpty", "()Z"),
    { set: "u", field: "fBitCount", value: 70 }, str("u"), call("u", "isEmpty", "()Z"),
  ],
});

// ---- The CMNode tree -----------------------------------------------------------------------------------

const leaf = (as: string, name: string, pos: number | null, uri: Part = null): Step[] => [
  el(as + "q", name, uri),
  pos === null ? { new: LEAF, desc: `(${QND})V`, args: [r(as + "q")], as } : { new: LEAF, desc: `(${QND}I)V`, args: [r(as + "q"), pos], as },
];
const any = (as: string, type: number, uri: Part, pos: number): Step => ({ new: ANY, desc: `(I${S}I)V`, args: [type, part(uri), pos], as });
const bin = (as: string, type: number, left: string | null, right: string | null): Step => ({
  new: BIN, desc: `(I${NODE}${NODE})V`, args: [type, left === null ? null : r(left), right === null ? null : r(right)], as,
});
const uni = (as: string, type: number, child: string | null): Step => ({ new: UNI, desc: `(I${NODE})V`, args: [type, child === null ? null : r(child)], as });
const maxStates = (ref: string, n: number): Step => call(ref, "setMaxStates", "(I)V", [n]);
const firstPos = (ref: string, as?: string): Step => call(ref, "firstPos", `()${SSD}`, [], as);
const lastPos = (ref: string, as?: string): Step => call(ref, "lastPos", `()${SSD}`, [], as);
const positions = (ref: string): Step[] => [
  call(ref, "type", "()I"), call(ref, "isNullable", "()Z"), firstPos(ref, ref + "F"), str(ref + "F"), lastPos(ref, ref + "L"), str(ref + "L"),
];

scenarios.push({
  name: "CMLeaf and CMAny: positions, nullability, toString, and the state sets",
  steps: [
    ...leaf("a", "item", 0, U1), str("a"), call("a", "isNullable", "()Z"), call("a", "type", "()I"),
    call("a", "getElement", `()${QND}`, [], "ae"), str("ae"), same("ae", "aq"),
    firstPos("a"), lastPos("a"), maxStates("a", 3), ...positions("a"), firstPos("a", "aF2"), same("aF", "aF2"),
    ...leaf("e", "title", null), str("e"), call("e", "isNullable", "()Z"), maxStates("e", 2), ...positions("e"),
    call("e", "setPosition", "(I)V", [5]), call("e", "isNullable", "()Z"), str("e"), firstPos("e", "eF2"), same("eF", "eF2"),
    ...leaf("f", "x", 5), maxStates("f", 3), firstPos("f"), lastPos("f"),
    { new: LEAF, desc: `(${QND}I)V`, args: [null, 0] }, { new: LEAF, desc: `(${QND})V`, args: [null] },
    qn("blank", null, null, null, null), { new: LEAF, desc: `(${QND}I)V`, args: [r("blank"), 1], as: "b" }, str("b"),
    any("w", 6, U1, 2), str("w"), call("w", "getURI", `()${S}`), call("w", "getPosition", "()I"), maxStates("w", 4), ...positions("w"),
    any("w8", 8, null, -1), str("w8"), maxStates("w8", 4), ...positions("w8"),
    any("w7", 23, "", 0), str("w7"), maxStates("w7", 1), ...positions("w7"),
    any("wbad", 0, U2, 9), str("wbad"), call("wbad", "type", "()I"), maxStates("wbad", 9), firstPos("wbad"),
  ],
});

scenarios.push({
  name: "CMBinOp and CMUniOp: types, nullability, first and last positions",
  steps: [
    ...leaf("a", "a", 0), ...leaf("b", "b", 1), ...leaf("n", "n", null),
    // Before setMaxStates a node's sets have -1 bits: refused even for a leaf that sets none.
    firstPos("n"), lastPos("n"),
    bin("bad3", 3, "a", "b"), bin("bad6", 6, "a", "b"), bin("bad0", 0, null, null),
    uni("ubad0", 0, "a"), uni("ubad4", 4, "a"), uni("ubad5", 5, null),
    bin("ch", 4, "a", "b"), call("ch", "getLeft", `()${NODE}`, [], "chl"), same("chl", "a"), call("ch", "getRight", `()${NODE}`, [], "chr"), same("chr", "b"),
    // A child's own sets need its own setMaxStates: the choice's alone is not enough.
    maxStates("ch", 2), call("ch", "isNullable", "()Z"), firstPos("ch"),
    maxStates("a", 2), maxStates("b", 2), maxStates("n", 2), ...positions("ch"),
    bin("seq", 5, "a", "b"), maxStates("seq", 2), ...positions("seq"),
    uni("opt", 1, "a"), maxStates("opt", 2), ...positions("opt"),
    uni("star", 2, "b"), maxStates("star", 2), ...positions("star"),
    uni("plus", 3, "a"), maxStates("plus", 2), ...positions("plus"), call("plus", "getChild", `()${NODE}`, [], "pc"), same("pc", "a"),
    uni("plusn", 3, "n"), maxStates("plusn", 2), ...positions("plusn"),
    bin("seqOptFirst", 5, "opt", "b"), maxStates("seqOptFirst", 2), ...positions("seqOptFirst"),
    bin("seqStarLast", 5, "a", "star"), maxStates("seqStarLast", 2), ...positions("seqStarLast"),
    bin("seqNull", 5, "opt", "star"), maxStates("seqNull", 2), ...positions("seqNull"),
    bin("chNull", 4, "a", "n"), maxStates("chNull", 2), ...positions("chNull"),
    bin("chNone", 4, null, null), call("chNone", "isNullable", "()Z"), maxStates("chNone", 2), firstPos("chNone"), lastPos("chNone"),
    bin("seqNone", 5, null, "b"), call("seqNone", "isNullable", "()Z"), maxStates("seqNone", 2), firstPos("seqNone"), lastPos("seqNone"),
    bin("seqRight", 5, "a", null), call("seqRight", "isNullable", "()Z"), maxStates("seqRight", 2), lastPos("seqRight"), firstPos("seqRight"),
    uni("optNone", 1, null), call("optNone", "isNullable", "()Z"), maxStates("optNone", 2), firstPos("optNone"),
    uni("plusNone", 3, null), call("plusNone", "isNullable", "()Z"),
  ],
});

// ---- SimpleContentModel --------------------------------------------------------------------------------

const sim = (as: string, op: number, first: string | null, second: string | null): Step => ({
  new: SIM, desc: `(S${QND}${QND})V`, args: [op, first === null ? null : r(first), second === null ? null : r(second)], as,
});
const validate = (model: string, children: (string | null)[] | null, off: number, len: number): Step =>
  call(model, "validate", `(${QNA}II)I`, [children === null ? null : refs(children), off, len]);

{
  const kids = [el("a", "a"), el("b", "b"), el("c", "c"), qn("none", null, null, null, null)];
  const runs: [(string | null)[], number, number][] = [
    [[], 0, 0], [["a"], 0, 1], [["b"], 0, 1], [["c"], 0, 1], [["a", "a"], 0, 2], [["a", "b"], 0, 2], [["b", "a"], 0, 2],
    [["b", "b"], 0, 2], [["a", "b", "a"], 0, 3], [["a", "a", "a"], 0, 3], [["c", "a", "b"], 1, 2], [["c", "a"], 1, 1], [["none"], 0, 1],
  ];
  const steps: Step[] = [...kids];
  for (let op = 0; op <= 5; op++) {
    steps.push(sim(`m${op}`, op, "a", "b"));
    for (const [children, off, len] of runs) steps.push(validate(`m${op}`, children, off, len));
  }
  steps.push(
    sim("m6", 6, "a", "b"), validate("m6", ["a"], 0, 1), sim("mneg", -1, "a", null), validate("mneg", [], 0, 0),
    // No second child: cleared, so its rawname is null, which a child with a null rawname matches.
    sim("or1", 4, "a", null), validate("or1", ["c"], 0, 1), validate("or1", ["none"], 0, 1), validate("or1", ["a"], 0, 1),
    sim("seq1", 5, "a", null), validate("seq1", ["a", "none"], 0, 2), validate("seq1", ["a", "b"], 0, 2),
    { new: SIM, desc: `(S${QND}${QND})V`, args: [0, null, null] },
    validate("m0", null, 0, 0), validate("m0", null, 0, 1), validate("m0", [null], 0, 1), validate("m2", ["a"], 0, 2),
    validate("m5", ["a"], 0, 2), validate("m3", ["a", "a"], 1, 2), validate("m4", ["a"], 0, -1), validate("m5", ["a", "b"], 0, -2),
  );
  scenarios.push({ name: "SimpleContentModel: the six operators over short child lists", steps });
}

// ---- MixedContentModel ---------------------------------------------------------------------------------

const mix = (as: string, children: string[], types: number[], off: number, count: number, ordered: boolean): Step => ({
  new: MIX, desc: `(${QNA}[IIIZ)V`, args: [refs(children), types, off, count, ordered], as,
});

scenarios.push({
  name: "MixedContentModel: ordered and unordered, elements and wildcards, the offset bug kept",
  steps: [
    el("a", "a"), el("b", "b"), qn("w1", null, null, null, U1), qn("wn", null, null, null, null),
    el("x1", "x", U1), el("x2", "y", U2), el("xn", "z"), qn("pc", null, null, null, null),
    mix("o", ["a", "w1", "wn", "w1"], [0, 6, 8, 7], 0, 4, true),
    get("o", "fCount"), get("o", "fOrdered"), get("o", "fChildren", "oc"), elem("oc", 0, "oc0"), same("oc0", "a"), str("oc0"),
    get("o", "fChildrenType", "ot"), elem("ot", 3),
    validate("o", ["a", "x1", "xn", "x2"], 0, 4), validate("o", ["a", "x2"], 0, 2), validate("o", ["a", "x1", "x1"], 0, 3),
    validate("o", ["a", "x1", "xn", "x1"], 0, 4), validate("o", ["b"], 0, 1), validate("o", ["a", "pc", "x1"], 0, 3),
    validate("o", ["pc", "pc"], 0, 2), validate("o", [], 0, 0), validate("o", ["a", "x1", "xn", "x2", "a"], 0, 5),
    validate("o", ["a", "x1", "xn", "x2", "pc"], 0, 5), validate("o", [null], 0, 1), validate("o", null, 0, 1),
    // The offset bug: the wildcard arms read qNameArray[n4], not [n + n4].
    validate("o", ["x2", "a", "x1"], 1, 2), validate("o", ["x2", "a", "x2"], 1, 2),
    mix("o8", ["a", "wn"], [0, 8], 0, 2, true), validate("o8", ["x1", "a", "x1"], 1, 2), validate("o8", ["x1", "a", "xn"], 1, 2),
    mix("o7", ["a", "w1"], [0, 7], 0, 2, true), validate("o7", ["x1", "a", "x1"], 1, 2), validate("o7", ["x1", "a", "x2"], 1, 2),
    // An unknown type passes in the ordered loop and matches nothing in the unordered one.
    mix("o3", ["a"], [3], 0, 1, true), validate("o3", ["b"], 0, 1),
    mix("u", ["a", "w1"], [0, 6], 0, 2, false),
    validate("u", ["a", "x1", "a"], 0, 3), validate("u", ["b"], 0, 1), validate("u", ["x2"], 0, 1), validate("u", ["pc", "x1", "b"], 0, 3),
    validate("u", ["x1", "x2"], 1, 1), validate("u", ["x2", "x1"], 1, 1),
    mix("u8", ["a", "wn"], [0, 8], 0, 2, false), validate("u8", ["b", "x1"], 1, 1), validate("u8", ["x1", "b"], 1, 1),
    mix("u7", ["a", "w1"], [0, 7], 0, 2, false), validate("u7", ["x2", "x1"], 1, 1), validate("u7", ["x1", "x2"], 1, 1),
    mix("u6n", ["wn"], [6], 0, 1, false), validate("u6n", ["x1", "x2", "b"], 0, 3),
    mix("u3", ["a"], [3], 0, 1, false), validate("u3", ["a"], 0, 1), validate("u3", ["pc"], 0, 1),
    mix("uo", ["b", "a", "w1"], [9, 0, 6], 1, 2, false), get("uo", "fCount"), validate("uo", ["a", "x1"], 0, 2), validate("uo", ["b"], 0, 1),
    { new: MIX, desc: `(${QNA}[IIIZ)V`, args: [refs(["a"]), [0], 0, -1, true] },
    { new: MIX, desc: `(${QNA}[IIIZ)V`, args: [refs(["a"]), [0], 0, 2, true] },
    { new: MIX, desc: `(${QNA}[IIIZ)V`, args: [refs(["a", "b"]), [0], 0, 2, true] },
    { new: MIX, desc: `(${QNA}[IIIZ)V`, args: [refs(["a"]), null, 0, 1, true] },
    { new: MIX, desc: `(${QNA}[IIIZ)V`, args: [[null], [0], 0, 1, true] },
    { new: MIX, desc: `(${QNA}[IIIZ)V`, args: [null, null, 0, 0, false], as: "empty" }, validate("empty", ["a"], 0, 1), validate("empty", ["pc"], 0, 1),
  ],
});

// ---- DFAContentModel -----------------------------------------------------------------------------------

const dfa = (as: string, tree: string | null, count: number, mixed: boolean): Step => ({
  new: DFA, desc: `(${NODE}IZ)V`, args: [tree === null ? null : r(tree), count, mixed], as,
});
/** The built automaton: sizes, flags and the first rows of the transition table (rows past the last state are null). */
const readDfa = (m: string, rows: number, symbols: number): Step[] => {
  const steps: Step[] = [
    get(m, "fElemMapSize"), get(m, "fEOCPos"), get(m, "fEmptyContentIsValid"), get(m, "fTransTableSize"), get(m, "fLeafCount"),
    get(m, "fMixed"), get(m, "fHeadNode"), get(m, "fLeafList"), get(m, "fFollowList"),
    get(m, "fFinalStateFlags", m + "ff"), get(m, "fTransTable", m + "tt"), get(m, "fElemMap", m + "em"), get(m, "fElemMapType", m + "et"),
    get(m, "fQName", m + "q"), str(m + "q"),
  ];
  for (let k = 0; k < symbols; k++) steps.push(elem(m + "em", k, `${m}em${k}`), str(`${m}em${k}`), elem(m + "et", k));
  for (let k = 0; k < rows; k++) {
    steps.push(elem(m + "ff", k), elem(m + "tt", k, `${m}r${k}`));
    for (let j = 0; j < symbols; j++) steps.push(elem(`${m}r${k}`, j));
  }
  return steps;
};

scenarios.push({
  name: "DFAContentModel: sequences, choices and repetitions",
  steps: [
    get(DFA, "fEpsilonString"), get(DFA, "fEOCString"),
    el("a", "a"), el("b", "b"), el("c", "c"), qn("pc", null, null, null, null),
    // (a, b)*
    ...leaf("la", "a", 0), ...leaf("lb", "b", 1), bin("ab", 5, "la", "lb"), uni("abStar", 2, "ab"),
    dfa("m1", "abStar", 2, false), ...readDfa("m1", 4, 3),
    validate("m1", [], 0, 0), validate("m1", ["a", "b"], 0, 2), validate("m1", ["a", "b", "a", "b"], 0, 4), validate("m1", ["a"], 0, 1),
    validate("m1", ["b"], 0, 1), validate("m1", ["a", "a"], 0, 2), validate("m1", ["c"], 0, 1), validate("m1", ["c", "a", "b"], 1, 2),
    validate("m1", ["a", "pc", "b"], 0, 3), validate("m1", null, 0, 0), validate("m1", null, 0, 1), validate("m1", [null], 0, 1),
    validate("m1", ["a", "b"], 0, -1),
    // (a | b) with mixed content: character data (localpart null) is skipped.
    ...leaf("ma", "a", 0), ...leaf("mb", "b", 1), bin("aorb", 4, "ma", "mb"), dfa("m2", "aorb", 2, true), ...readDfa("m2", 3, 3),
    validate("m2", ["pc", "a", "pc"], 0, 3), validate("m2", ["pc"], 0, 1), validate("m2", ["a", "b"], 0, 2), validate("m2", [], 0, 0),
    validate("m2", ["b"], 0, 1),
    // a+ and a?
    ...leaf("pa", "a", 0), uni("aplus", 3, "pa"), dfa("m3", "aplus", 1, false), ...readDfa("m3", 3, 2),
    validate("m3", [], 0, 0), validate("m3", ["a", "a", "a"], 0, 3), validate("m3", ["a", "b"], 0, 2),
    ...leaf("qa", "a", 0), uni("aopt", 1, "qa"), dfa("m4", "aopt", 1, false), ...readDfa("m4", 3, 2),
    validate("m4", [], 0, 0), validate("m4", ["a"], 0, 1), validate("m4", ["a", "a"], 0, 2),
    // (a, b)?: the follow sets inside a zero-or-one node.
    ...leaf("oa", "a", 0), ...leaf("ob", "b", 1), bin("oab", 5, "oa", "ob"), uni("oabOpt", 1, "oab"), dfa("m7", "oabOpt", 2, false),
    ...readDfa("m7", 4, 3), validate("m7", ["a", "b"], 0, 2), validate("m7", ["a"], 0, 1), validate("m7", [], 0, 0), validate("m7", ["b"], 0, 1),
    // (a, a): two leaves of one name share an input symbol.
    ...leaf("s1", "a", 0), ...leaf("s2", "a", 1), bin("aa", 5, "s1", "s2"), dfa("m5", "aa", 2, false), ...readDfa("m5", 4, 2),
    validate("m5", ["a", "a"], 0, 2), validate("m5", ["a"], 0, 1), validate("m5", ["a", "a", "a"], 0, 3),
    // ((a | b)*, c)
    ...leaf("ta", "a", 0), ...leaf("tb", "b", 1), ...leaf("tc", "c", 2), bin("tab", 4, "ta", "tb"), uni("tabs", 2, "tab"), bin("t", 5, "tabs", "tc"),
    dfa("m6", "t", 3, false), ...readDfa("m6", 4, 4),
    validate("m6", ["a", "b", "a", "c"], 0, 4), validate("m6", ["c"], 0, 1), validate("m6", ["a", "b"], 0, 2), validate("m6", ["c", "a"], 0, 2),
  ],
});

{
  const steps: Step[] = [
    el("x1", "x", U1), el("x2", "y", U2), el("xn", "z"), el("a", "a"),
    // (##any:U1, ##local): both leaves have a null rawname, so they share the first wildcard's symbol.
    any("w6", 6, U1, 0), any("w8", 8, null, 1), bin("ww", 5, "w6", "w8"), dfa("m1", "ww", 2, false), ...readDfa("m1", 4, 2),
    validate("m1", ["x1", "xn"], 0, 2), validate("m1", ["x1", "x1"], 0, 2), validate("m1", ["x2"], 0, 1), validate("m1", ["x1"], 0, 1),
    // ##other:U1 with a type whose high bits are set (16 + 7): validate masks the type with 15.
    any("w7", 23, U1, 0), ...leaf("lb", "b", 1), bin("w7b", 5, "w7", "lb"), dfa("m2", "w7b", 2, false), ...readDfa("m2", 4, 3),
    validate("m2", ["x2"], 0, 1), validate("m2", ["x1"], 0, 1), validate("m2", ["xn"], 0, 1), el("b", "b"), validate("m2", ["xn", "b"], 0, 2),
    // ##any with no uri accepts anything.
    any("wa", 6, null, 0), uni("was", 2, "wa"), dfa("m3", "was", 1, true), validate("m3", ["x1", "x2", "xn", "a"], 0, 4),
    // ##local alone, so its type 8 is in the element map (in m1 it shares the ##any's symbol): a child in no
    // namespace is accepted, one in a namespace is not.
    any("wl", 8, null, 0), uni("wls", 2, "wl"), dfa("m6", "wls", 1, false), ...readDfa("m6", 3, 2),
    validate("m6", ["xn", "a", "xn"], 0, 3), validate("m6", ["xn", "x1"], 0, 2), validate("m6", ["x2"], 0, 1),
    // An epsilon leaf (localpart the interned fEpsilonString) is not entered: with the count one short it fits.
    ...leaf("ea", "a", 0), qn("epsq", null, EPSILON, EPSILON, null), { new: LEAF, desc: `(${QND})V`, args: [r("epsq")], as: "eps" },
    bin("ae", 5, "ea", "eps"), dfa("m4", "ae", 1, false), ...readDfa("m4", 3, 2), validate("m4", ["a"], 0, 1), validate("m4", [], 0, 0),
    ...leaf("ea2", "a", 0), { new: LEAF, desc: `(${QND})V`, args: [r("epsq")], as: "eps2" }, bin("ae2", 5, "ea2", "eps2"), dfa("m5", "ae2", 2, false),
  ];
  scenarios.push({ name: "DFAContentModel: wildcards, the epsilon leaf, and a count one short", steps });
}

scenarios.push({
  name: "DFAContentModel: trees the builder refuses, and counts that do not fit",
  steps: [
    ...leaf("a", "a", 0), ...leaf("b", "b", 1),
    // A CMAny with a non-wildcard type reaches the casts by its type.
    any("any0", 0, U1, 0), dfa("x0", "any0", 1, false),
    any("any4", 4, U1, 0), dfa("x4", "any4", 1, false),
    any("any5", 5, U1, 0), dfa("x5", "any5", 1, false),
    any("any2", 2, U1, 0), dfa("x2", "any2", 1, false),
    any("any1", 1, U1, 0), dfa("x1", "any1", 1, false),
    any("any9", 9, U1, 0), dfa("x9", "any9", 1, false),
    any("any16", 16, U1, 0), dfa("x16", "any16", 1, false),
    any("anyNeg", -1, U1, 0), dfa("xneg", "anyNeg", 1, false),
    dfa("xnull", null, 0, false),
    bin("ab", 5, "a", "b"),
    dfa("xbig", "ab", 3, false), dfa("xsmall", "ab", 1, false), dfa("xm1", "ab", -1, false), dfa("xm2", "ab", -2, false),
    // Fresh nodes build; built again at the same count, the nodes' cached state sets fit.
    ...leaf("a2", "a", 0), ...leaf("b2", "b", 1), bin("ab2", 5, "a2", "b2"),
    dfa("xok", "ab2", 2, false), validate("xok", ["a2q", "b2q"], 0, 2), validate("xok", ["b2q"], 0, 1),
    dfa("xagain", "ab2", 2, false), validate("xagain", ["a2q", "b2q"], 0, 2),
    // The nodes built at count 3 above keep their 4-bit sets (CMNode caches firstPos and lastPos), and setTo
    // refuses a set of another size: VAL_CMSI.
    dfa("xstale", "ab", 2, false),
  ],
});

{
  // (a | b)*, a, (a | b), (a | b), (a | b), (a | b), (a | b), (a | b): a is the seventh from last. 15 leaves and
  // the end make 16, so the tables start at 64 states and grow to 96 and 144 for its 129 states (2^7 windows of the
  // last seven names, and the start state): the golden has rows 0 to 128 set and row 129 null.
  const steps: Step[] = [el("a", "a"), el("b", "b")];
  let pos = 0;
  const choice = (as: string): void => {
    steps.push(...leaf(as + "a", "a", pos++), ...leaf(as + "b", "b", pos++), bin(as, 4, as + "a", as + "b"));
  };
  choice("c0");
  steps.push(uni("star", 2, "c0"), ...leaf("la", "a", pos++), bin("t0", 5, "star", "la"));
  let tree = "t0";
  for (let k = 1; k <= 6; k++) {
    choice(`c${k}`);
    steps.push(bin(`t${k}`, 5, tree, `c${k}`));
    tree = `t${k}`;
  }
  steps.push(
    dfa("m", tree, pos, false),
    get("m", "fLeafCount"), get("m", "fElemMapSize"), get("m", "fTransTableSize"), get("m", "fFinalStateFlags", "ff"), get("m", "fTransTable", "tt"),
    ...[0, 1, 63, 64, 95, 96, 127, 128, 129, 143].flatMap((k) => [elem("ff", k), elem("tt", k)]),
    elem("tt", 127, "r127"), elem("r127", 0), elem("r127", 1), elem("r127", 2),
  );
  const words = ["aaaaaaa", "baaaaaa", "abbbbbb", "babbbbbb", "bbbbbbbbbbbbbbabbbbbb", "aaaaaab", "a", ""];
  for (const w of words) steps.push(validate("m", [...w], 0, w.length));
  scenarios.push({ name: "DFAContentModel: 129 states grow the tables twice", steps });
}

// ---- DTDDVFactory and the validators -------------------------------------------------------------------

const NAMES = ["string", "ID", "IDREF", "IDREFS", "ENTITY", "ENTITIES", "NOTATION", "NMTOKEN", "NMTOKENS"];
const dv = (f: string, name: string | null, as?: string): Step => call(f, "getBuiltInDV", `(${S})${DVD}`, [name], as);
const val = (v: string, value: string | null, ctx: string | null = "vs", thrownAs?: string): Step => ({
  call: v, method: "validate", desc: `(${S}${CTX})V`, args: [value, ctx === null ? null : r(ctx)], ...(thrownAs === undefined ? {} : { thrownAs }),
});
const vsCall = (method: string, desc: string, args: unknown[] = []): Step => call("vs", method, desc, args);

scenarios.push({
  name: "DTDDVFactory: getInstance, and the implementation's shared table",
  steps: [
    { static: FACTORY, method: "getInstance", desc: "()Lorg/apache/xerces/impl/dv/DTDDVFactory;", args: [], as: "f1" },
    { static: FACTORY, method: "getInstance", desc: `(${S})Lorg/apache/xerces/impl/dv/DTDDVFactory;`, args: [IMPL], as: "f2" },
    same("f1", "f2"),
    ...NAMES.map((n) => dv("f1", n, `v${n}`)),
    dv("f2", "IDREF", "v2IDREF"), same("vIDREF", "v2IDREF"), dv("f2", "string", "v2string"), same("vstring", "v2string"),
    get("vIDREFS", "fItemValidator", "iIDREFS"), same("iIDREFS", "vIDREF"),
    get("vENTITIES", "fItemValidator", "iENTITIES"), same("iENTITIES", "vENTITY"),
    get("vNMTOKENS", "fItemValidator", "iNMTOKENS"), same("iNMTOKENS", "vNMTOKEN"),
    same("vID", "vIDREF"), dv("f1", "CDATA"), dv("f1", "id"), dv("f1", ""), dv("f1", null),
    get(IMPL, "fBuiltInTypes"),
  ],
});

scenarios.push({
  name: "The DTD validators over a ValidationState: valid, invalid and duplicate values",
  err: true,
  steps: [
    { static: FACTORY, method: "getInstance", desc: "()Lorg/apache/xerces/impl/dv/DTDDVFactory;", args: [], as: "f" },
    ...NAMES.map((n) => dv("f", n, n)),
    { new: VS, desc: "()V", as: "vs" }, { double: "entityState", as: "es" },
    vsCall("setEntityState", "(Lorg/apache/xerces/impl/validation/EntityState;)V", [r("es")]),
    val("string", "any text"), val("string", null, null), val("NOTATION", "gif"), val("NOTATION", null, null),
    val("ENTITY", "logo"), val("ENTITY", "other", "vs", "e1"),
    call("e1", "getKey", `()${S}`), call("e1", "getArgs", `()${OBJA}`, [], "e1a"), elem("e1a", 0), call("e1", "getMessage", `()${S}`), str("e1"),
    val("ENTITY", null), val("ENTITY", "logo", null),
    val("ID", "id1"), val("ID", "id1", "vs", "e2"), call("e2", "getKey", `()${S}`), val("ID", "1bad", "vs", "e3"), call("e3", "getKey", `()${S}`),
    val("ID", ""), val("ID", null), val("ID", "1bad", null), val("ID", "ok2", null), vsCall("isIdDeclared", `(${S})Z`, ["id1"]),
    val("IDREF", "r1"), val("IDREF", "id1"), val("IDREF", "1r"), val("IDREF", ""), val("IDREF", null), val("IDREF", "r2", null),
    vsCall("checkIDRefID", `()${S}`),
    val("NMTOKEN", "1abc"), val("NMTOKEN", "a:b.c-d_e"), val("NMTOKEN", "a b"), val("NMTOKEN", ""), val("NMTOKEN", null), val("NMTOKEN", "x", null),
  ],
});

scenarios.push({
  name: "The list validators: the tokenizer's delimiters, empty lists, and an invalid token mid-list",
  err: true,
  steps: [
    { static: FACTORY, method: "getInstance", desc: "()Lorg/apache/xerces/impl/dv/DTDDVFactory;", args: [], as: "f" },
    ...NAMES.map((n) => dv("f", n, n)),
    { new: VS, desc: "()V", as: "vs" }, { double: "entityState", as: "es" },
    vsCall("setEntityState", "(Lorg/apache/xerces/impl/validation/EntityState;)V", [r("es")]),
    val("IDREFS", "", "vs", "l1"), call("l1", "getKey", `()${S}`), call("l1", "getArgs", `()${OBJA}`), call("l1", "getMessage", `()${S}`),
    val("IDREFS", " \t\n\r\f "), val("NMTOKENS", "   "), val("ENTITIES", ""), val("IDREFS", "", null),
    val("IDREFS", "x y\tz\nw\rv\fu"), vsCall("checkIDRefID", `()${S}`),
    val("IDREFS", "p 1bad q", "vs", "l2"), call("l2", "getArgs", `()${OBJA}`, [], "l2a"), elem("l2a", 0),
    vsCall("addId", `(${S})V`, ["x"]), vsCall("addId", `(${S})V`, ["y"]), vsCall("addId", `(${S})V`, ["z"]), vsCall("addId", `(${S})V`, ["w"]),
    vsCall("addId", `(${S})V`, ["v"]), vsCall("addId", `(${S})V`, ["u"]), vsCall("checkIDRefID", `()${S}`),
    vsCall("addId", `(${S})V`, ["p"]), vsCall("checkIDRefID", `()${S}`), vsCall("addId", `(${S})V`, ["q"]), vsCall("checkIDRefID", `()${S}`),
    val("ENTITIES", "logo chart"), val("ENTITIES", "logo\tother chart"), val("ENTITIES", "logo\u000Bchart"),
    val("NMTOKENS", "a b c"), val("NMTOKENS", "a b,c"), val("NMTOKENS", "a\u00A0b"), val("NMTOKENS", null), val("NMTOKENS", "a", null),
    { new: LIST, desc: `(${DVD})V`, args: [null], as: "nolist" }, val("nolist", ""), val("nolist", "x"),
    { new: LIST, desc: `(${DVD})V`, args: [r("ID")], as: "ids" }, val("ids", "i1 i2 i1"), vsCall("isIdDeclared", `(${S})Z`, ["i2"]),
    get("ids", "fItemValidator", "idsItem"), same("idsItem", "ID"),
  ],
});

scenarios.push({
  name: "DatatypeException's message, InvalidDatatypeValueException and DVFactoryException",
  steps: [
    { new: DE, desc: `(${S}${OBJA})V`, args: ["Internal-Error", ["boom"]], as: "d1" },
    call("d1", "getKey", `()${S}`), call("d1", "getArgs", `()${OBJA}`), call("d1", "getMessage", `()${S}`), str("d1"),
    { new: DE, desc: `(${S}${OBJA})V`, args: ["Internal-Error", null], as: "d2" }, call("d2", "getMessage", `()${S}`), call("d2", "getArgs", `()${OBJA}`),
    { new: DE, desc: `(${S}${OBJA})V`, args: ["Internal-Error", []], as: "d3" }, call("d3", "getMessage", `()${S}`),
    { new: DE, desc: `(${S}${OBJA})V`, args: ["Internal-Error", [null]], as: "d4" }, call("d4", "getMessage", `()${S}`),
    { new: DE, desc: `(${S}${OBJA})V`, args: ["dt-whitespace", ["myUnion", "extra"]], as: "d5" }, call("d5", "getMessage", `()${S}`), str("d5"),
    // No arguments array: the pattern unformatted, its doubled quotes kept.
    { new: DE, desc: `(${S}${OBJA})V`, args: ["dt-whitespace", null], as: "d5n" }, call("d5n", "getMessage", `()${S}`),
    { new: DE, desc: `(${S}${OBJA})V`, args: ["BadMessageKey", ["unused"]], as: "d6" }, call("d6", "getMessage", `()${S}`),
    el("q", "item", U1), { new: DE, desc: `(${S}${OBJA})V`, args: ["Internal-Error", [r("q")]], as: "d7" }, call("d7", "getMessage", `()${S}`),
    // FormatFailed: MessageFormat calls the argument's toString, which throws (its key is not in the bundle).
    { new: DE, desc: `(${S}${OBJA})V`, args: ["IDInvalid", ["x"]], as: "missing" }, call("missing", "getMessage", `()${S}`), str("missing"),
    { new: DE, desc: `(${S}${OBJA})V`, args: ["Internal-Error", [r("missing")]], as: "d8" }, call("d8", "getMessage", `()${S}`), str("d8"),
    { new: DE, desc: `(${S}${OBJA})V`, args: ["IDInvalid", null], as: "d9" }, call("d9", "getMessage", `()${S}`),
    { new: DE, desc: `(${S}${OBJA})V`, args: [null, null], as: "d10" }, call("d10", "getKey", `()${S}`), call("d10", "getMessage", `()${S}`), str("d10"),
    { new: IDVE, desc: `(${S}${OBJA})V`, args: ["Internal-Error", ["x"]], as: "iv" }, call("iv", "getMessage", `()${S}`), str("iv"), call("iv", "getKey", `()${S}`),
    { new: DVFE, desc: `(${S})V`, args: ["no factory"], as: "fe" }, call("fe", "getMessage", `()${S}`), str("fe"),
    { new: DVFE, desc: `(${S})V`, args: [null], as: "fe2" }, call("fe2", "getMessage", `()${S}`), str("fe2"),
    { new: DVFE, desc: `(${S})V`, args: [""], as: "fe3" }, str("fe3"),
  ],
});

// A new or call step with no arguments says so.
for (const s of scenarios) for (const st of s.steps) if ((st.new !== undefined || st.call !== undefined || st.static !== undefined) && st.args === undefined) st.args = [];

process.stdout.write(JSON.stringify(scenarios, null, 1) + "\n");
