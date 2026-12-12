/**
 * Call scenarios for the Xerces utilities of step 2 part (d) (docs/design/cp-xml.md, PR 3): XMLSymbols,
 * NamespaceContext, NamespaceSupport with its Context, AugmentationsImpl with its SmallContainer,
 * XMLAttributesImpl with its Attribute, ValidationState, ValidationManager's two methods that take one, and
 * ParserConfigurationSettings. For oracle/call-oracle.js:
 *
 *   node --experimental-strip-types oracle/scenarios/xerces-utilities.ts > oracle/scenarios/xerces-utilities.json
 *   npm run oracle -- call oracle/scenarios/xerces-utilities.json oracle/golden/xerces-utilities.json
 *
 * Reference identity: NamespaceSupport compares prefixes with == (ledger/xerces-identity.json). The parser
 * passes it symbols, so these scenarios do too: every prefix and URI given to declarePrefix and getURI is a
 * ref to a SymbolTable symbol (addSymbol interns, so "xml" is XMLSymbols.PREFIX_XML itself), never a literal
 * the harness makes, whose identity on the JVM would be the harness's and not the parser's.
 *
 * Where the branches part:
 * - NamespaceSupport: before reset (popContext reads fContext[0]); after reset, the two built-in prefixes, a
 *   count of 2 that reset leaves (fContext[1] is still 0); declarePrefix refusing xml and xmlns, replacing in
 *   the current context, adding in an inner one; getURI from the innermost out; a null prefix and a null URI;
 *   popContext past the first context, which decrements before the array read throws; growth of fContext
 *   (the eighth context) and of fNamespace (the seventeenth pair); getDeclaredPrefixAt past fNamespace.
 * - NamespaceSupport$Context: getParentContext gives a Context, whose own getParentContext moves it out and
 *   returns itself (same), then null at the first context; its getURI scans the whole namespace array, as
 *   the original's does, not only the contexts it stands for.
 * - AugmentationsImpl: the parse never puts an item, so SmallContainer's loops are reached by setting
 *   fAugmentations and fNumEntries as putItem would leave them: a hit, a miss, a value asked for as a key
 *   (the loop steps over pairs), a null key slot below
 *   fNumEntries (NullPointerException), a count past the array (ArrayIndexOutOfBoundsException), clear()
 *   nulling only the first 2 * fNumEntries slots, and a negative count.
 * - XMLAttributesImpl: add by rawname (uri null or "") and by uri and local part, a re-add that reuses the
 *   index (a uri of "" with another local part found by its rawname), growth at the fifth attribute (4 more
 *   slots, each with a new Attribute and AugmentationsImpl), a null local part getIndex(String, String) skips;
 *   every getter in range, at -1 and at the length (null, also where the slot holds a removed attribute),
 *   and the setters; getIndex by rawname and by uri;
 *   addAttribute clearing the augmentations of the index it fills; removeAttributeAt at 0, the middle, the
 *   last index, past the end (fLength still drops) and at -1 (it throws before); the Attribute and
 *   Augmentations objects moved to the end (same); a negative fLength, where the next addAttribute throws.
 * - ValidationState: checkIDRefID over ten IDREFs, which rehash the table from 11 buckets to 23, so keys()
 *   gives Java 8's bucket order, not insertion order: each undeclared name in turn, declared, until none;
 *   resetIDTables; null names (NullPointerException); isEntityUnparsed with no EntityState, with the
 *   entityState double, and with fSymbolTable set (the SymbolTable arm of getSymbol, which nothing translated
 *   sets: a set step), which leaves the symbol in the table's bucket.
 * - ValidationManager: setEntityState over its states from the last to the first, a null one throwing before
 *   the earlier ones are reached; reset() emptying the list.
 * - ParserConfigurationSettings: with no parent, an unrecognized name throws XMLConfigurationException
 *   (type 0, the name as its message) and puts nothing; recognized names, duplicates and null in the lists; set and unset
 *   features and properties; null names and a null property value (NullPointerException). With the
 *   xmlComponentManager double as parent: its answer for an unrecognized name dropped (false, null), its
 *   XMLConfigurationException and XNIException passed on.
 */
import type { Scenario, Step } from "./messages.ts";

const NS = "org.apache.xerces.util.NamespaceSupport";
const ST = "org.apache.xerces.util.SymbolTable";
const XA = "org.apache.xerces.util.XMLAttributesImpl";
const AI = "org.apache.xerces.util.AugmentationsImpl";
const QN = "org.apache.xerces.xni.QName";
const VS = "org.apache.xerces.impl.validation.ValidationState";
const VM = "org.apache.xerces.impl.validation.ValidationManager";
const PCS = "org.apache.xerces.util.ParserConfigurationSettings";
const S = "Ljava/lang/String;";
const NC = "Lorg/apache/xerces/xni/NamespaceContext;";
const QD = "Lorg/apache/xerces/xni/QName;";
const r = (ref: string): { ref: string } => ({ ref });
/** Java's SymbolTable.hash(String), to find a symbol's bucket in the default table of 101. */
function javaHash(s: string): number {
  let n = 0;
  for (let i = 0; i < s.length; i++) n = (Math.imul(n, 37) + s.charCodeAt(i)) | 0;
  return n & 0x7ffffff;
}

const scenarios: Scenario[] = [];

// The constants: each a string the class interns in <clinit>.
const SYMBOLS = [
  "EMPTY_STRING", "PREFIX_XML", "PREFIX_XMLNS", "fANYSymbol", "fCDATASymbol", "fIDSymbol", "fIDREFSymbol",
  "fIDREFSSymbol", "fENTITYSymbol", "fENTITIESSymbol", "fNMTOKENSymbol", "fNMTOKENSSymbol", "fNOTATIONSymbol",
  "fENUMERATIONSymbol", "fIMPLIEDSymbol", "fREQUIREDSymbol", "fFIXEDSymbol",
];
scenarios.push({
  name: "XMLSymbols and NamespaceContext: the interned constants",
  steps: [
    ...SYMBOLS.map((f): Step => ({ get: "org.apache.xerces.util.XMLSymbols", field: f })),
    { get: "org.apache.xerces.xni.NamespaceContext", field: "XML_URI" },
    { get: "org.apache.xerces.xni.NamespaceContext", field: "XMLNS_URI" },
  ],
});

// NamespaceSupport steps on ref "ns" (or another).
const sym = (s: string, as: string): Step => ({ call: "st", method: "addSymbol", desc: `(${S})${S}`, args: [s], as });
const declare = (p: string | null, u: string | null, ns = "ns"): Step => ({ call: ns, method: "declarePrefix", desc: `(${S}${S})Z`, args: [p === null ? null : r(p), u === null ? null : r(u)] });
const uri = (p: string | null, on = "ns"): Step => ({ call: on, method: "getURI", desc: `(${S})${S}`, args: [p === null ? null : r(p)] });
const count = (on = "ns"): Step => ({ call: on, method: "getDeclaredPrefixCount", desc: "()I", args: [] });
const prefixAt = (i: number, on = "ns"): Step => ({ call: on, method: "getDeclaredPrefixAt", desc: `(I)${S}`, args: [i] });
const parent = (on: string, as?: string): Step => ({ call: on, method: "getParentContext", desc: `()${NC}`, args: [], ...(as === undefined ? {} : { as }) });
const nsCall = (m: "reset" | "pushContext" | "popContext", on = "ns"): Step => ({ call: on, method: m, desc: "()V", args: [] });

scenarios.push({
  name: "NamespaceSupport: before reset, reset, the built-in prefixes, declarations in nested contexts",
  steps: [
    { new: ST, desc: "()V", as: "st" },
    sym("xml", "xml"), sym("xmlns", "xmlns"), sym("a", "a"), sym("b", "b"), sym("c", "c"), sym("zz", "zz"),
    sym("urn:u1", "u1"), sym("urn:u2", "u2"), sym("urn:u3", "u3"),
    { new: NS, desc: "()V", as: "fresh" },
    { get: "fresh", field: "fNamespace" },
    { get: "fresh", field: "fContext" },
    { get: "fresh", field: "fNamespaceSize" },
    { get: "fresh", field: "fCurrentContext" },
    // Before reset: fContext[0] is 0, so popContext leaves the size 0 and the context -1.
    nsCall("popContext", "fresh"),
    { get: "fresh", field: "fCurrentContext" },
    { get: "fresh", field: "fNamespaceSize" },
    uri("xml", "fresh"),
    { new: NS, desc: "()V", as: "ns" },
    nsCall("reset"),
    { get: "ns", field: "fNamespaceSize" },
    { get: "ns", field: "fCurrentContext" },
    uri("xml"), uri("xmlns"), uri("a"), uri(null),
    // reset leaves fContext[1] at 0: the first context counts the two built-in pairs.
    count(), prefixAt(0), prefixAt(1), prefixAt(2), prefixAt(-1), prefixAt(14), prefixAt(15), prefixAt(16),
    parent("ns"),
    declare("xml", "u1"), declare("xmlns", "u1"), uri("xml"),
    nsCall("pushContext"),
    count(),
    declare("a", "u1"), declare("a", "u2"), declare("b", "u1"),
    { get: "ns", field: "fNamespaceSize" },
    count(), prefixAt(0), prefixAt(1), prefixAt(2), uri("a"), uri("b"), uri("zz"),
    nsCall("pushContext"),
    declare("a", "u3"), declare(null, "u1"), declare("c", null),
    count(), uri("a"), uri("b"), uri(null), uri("c"), uri("zz"),
    // The parent of the third context is a Context at the second; its getURI scans the whole array.
    parent("ns", "c1"),
    count("c1"), prefixAt(0, "c1"), prefixAt(1, "c1"), prefixAt(-3, "c1"), uri("a", "c1"), uri("zz", "c1"), uri("xml", "c1"),
    parent("c1", "c2"),
    { same: ["c1", "c2"] },
    count("c1"), prefixAt(0, "c1"),
    parent("c1"),
    nsCall("popContext"),
    uri("a"), uri("c"), count(),
    nsCall("popContext"),
    uri("a"), uri("xml"), count(),
    // Past the first context: to 0, to -1, then fContext[-1] throws after the decrement.
    nsCall("popContext"),
    { get: "ns", field: "fCurrentContext" },
    { get: "ns", field: "fNamespaceSize" },
    uri("xml"),
    nsCall("popContext"),
    { get: "ns", field: "fCurrentContext" },
    nsCall("popContext"),
    { get: "ns", field: "fCurrentContext" },
    count(),
    nsCall("pushContext"),
    { get: "ns", field: "fCurrentContext" },
    nsCall("reset"),
    { get: "ns", field: "fCurrentContext" },
    uri("xml"),
  ],
});

// Growth: fContext from 8 to 16 at the eighth context, fNamespace from 32 to 64 at the seventeenth pair.
const growth: Step[] = [
  { new: ST, desc: "()V", as: "st" },
  sym("urn:g", "ug"),
  { new: NS, desc: "()V", as: "ns" },
  nsCall("reset"),
];
for (let i = 0; i < 7; i++) growth.push(nsCall("pushContext"), { get: "ns", field: "fContext" }, { get: "ns", field: "fCurrentContext" });
growth.push({ get: "ns", field: "fContext", as: "ctx" });
for (let i = 0; i < 9; i++) growth.push({ element: "ctx", index: i });
for (let i = 0; i < 15; i++) {
  growth.push(sym(`p${i}`, `p${i}`), declare(`p${i}`, "ug"), { get: "ns", field: "fNamespace" }, { get: "ns", field: "fNamespaceSize" });
}
growth.push({ get: "ns", field: "fNamespace", as: "names" });
for (const i of [0, 1, 2, 3, 30, 31, 32, 33, 34, 35]) growth.push({ element: "names", index: i });
growth.push(uri("p0"), uri("p14"), count(), prefixAt(0), prefixAt(14), prefixAt(15), prefixAt(31), prefixAt(32));
for (let i = 0; i < 7; i++) growth.push(nsCall("popContext"));
growth.push({ get: "ns", field: "fCurrentContext" }, { get: "ns", field: "fNamespaceSize" }, uri("p0"));
scenarios.push({ name: "NamespaceSupport: fContext and fNamespace grow to twice their length", steps: growth });

scenarios.push({
  name: "AugmentationsImpl: getItem and clear, empty and as putItem would leave the SmallContainer",
  steps: [
    { new: AI, desc: "()V", as: "aug" },
    { call: "aug", method: "getItem", desc: `(${S})Ljava/lang/Object;`, args: ["k"] },
    { call: "aug", method: "getItem", desc: `(${S})Ljava/lang/Object;`, args: [null] },
    { call: "aug", method: "clear", desc: "()V", args: [] },
    { get: "aug", field: "fAugmentationsContainer", as: "sc" },
    { get: "sc", field: "fAugmentations" },
    { get: "sc", field: "fNumEntries" },
    { new: QN, desc: "()V", as: "item" },
    { set: "sc", field: "fAugmentations", value: ["k1", "v1", "k2", r("item"), "k3", "v3", "k4", "v4"] },
    { set: "sc", field: "fNumEntries", value: 2 },
    { call: "aug", method: "getItem", desc: `(${S})Ljava/lang/Object;`, args: ["k1"] },
    // A value is not a key: the loop steps over pairs.
    { call: "aug", method: "getItem", desc: `(${S})Ljava/lang/Object;`, args: ["v1"] },
    { call: "aug", method: "getItem", desc: `(${S})Ljava/lang/Object;`, args: ["k2"], as: "got" },
    { same: ["got", "item"] },
    // k3 lies past 2 * fNumEntries: not found.
    { call: "aug", method: "getItem", desc: `(${S})Ljava/lang/Object;`, args: ["k3"] },
    { call: "aug", method: "getItem", desc: `(${S})Ljava/lang/Object;`, args: [null] },
    { call: "sc", method: "getItem", desc: "(Ljava/lang/Object;)Ljava/lang/Object;", args: [r("item")] },
    { set: "sc", field: "fNumEntries", value: 4 },
    { call: "aug", method: "getItem", desc: `(${S})Ljava/lang/Object;`, args: ["k4"] },
    // Past the array: the loop reads index 8 of an array of 8.
    { set: "sc", field: "fNumEntries", value: 5 },
    { call: "aug", method: "getItem", desc: `(${S})Ljava/lang/Object;`, args: ["zz"] },
    { call: "aug", method: "getItem", desc: `(${S})Ljava/lang/Object;`, args: ["k4"] },
    // A null key below the count.
    { set: "sc", field: "fAugmentations", value: ["k1", "v1", null, "v2", "k3", "v3"] },
    { set: "sc", field: "fNumEntries", value: 3 },
    { call: "aug", method: "getItem", desc: `(${S})Ljava/lang/Object;`, args: ["k1"] },
    { call: "aug", method: "getItem", desc: `(${S})Ljava/lang/Object;`, args: ["k3"] },
    // clear nulls the first 2 * fNumEntries slots and nothing past them.
    { set: "sc", field: "fAugmentations", value: ["k1", "v1", "k2", "v2", "k3", "v3", "k4", "v4"] },
    { set: "sc", field: "fNumEntries", value: 2 },
    { get: "sc", field: "fAugmentations", as: "arr" },
    { call: "aug", method: "clear", desc: "()V", args: [] },
    { get: "sc", field: "fNumEntries" },
    ...[0, 1, 2, 3, 4, 5, 6, 7].map((i): Step => ({ element: "arr", index: i })),
    { call: "aug", method: "getItem", desc: `(${S})Ljava/lang/Object;`, args: ["k3"] },
    // clear past the array throws once the index reaches its length.
    { set: "sc", field: "fNumEntries", value: 5 },
    { call: "aug", method: "clear", desc: "()V", args: [] },
    { get: "sc", field: "fNumEntries" },
    { set: "sc", field: "fNumEntries", value: -1 },
    { call: "aug", method: "getItem", desc: `(${S})Ljava/lang/Object;`, args: ["k1"] },
    { call: "aug", method: "clear", desc: "()V", args: [] },
    { get: "sc", field: "fNumEntries" },
    { set: "sc", field: "fAugmentations", value: null },
    { set: "sc", field: "fNumEntries", value: 1 },
    { call: "aug", method: "getItem", desc: `(${S})Ljava/lang/Object;`, args: ["k1"] },
    { call: "aug", method: "clear", desc: "()V", args: [] },
    { set: "aug", field: "fAugmentationsContainer", value: null },
    { call: "aug", method: "getItem", desc: `(${S})Ljava/lang/Object;`, args: ["k1"] },
    { call: "aug", method: "clear", desc: "()V", args: [] },
  ],
});

// XMLAttributesImpl steps on "at".
const qname = (as: string, prefix: string | null, local: string | null, raw: string | null, u: string | null): Step => ({ new: QN, desc: `(${S}${S}${S}${S})V`, args: [prefix, local, raw, u], as });
const addAttr = (q: string | null, type: string | null, value: string | null): Step => ({ call: "at", method: "addAttribute", desc: `(${QD}${S}${S})I`, args: [q === null ? null : r(q), type, value] });
const atI = (method: string, ret: string, i: number): Step => ({ call: "at", method, desc: `(I)${ret}`, args: [i] });
const getters = (i: number): Step[] => [
  atI("getPrefix", S, i), atI("getURI", S, i), atI("getLocalName", S, i), atI("getQName", S, i), atI("getValue", S, i),
  atI("getNonNormalizedValue", S, i), atI("isSpecified", "Z", i),
];
const nameOf = (i: number): Step[] => [
  { new: QN, desc: "()V", as: "out" },
  { call: "at", method: "getName", desc: `(I${QD})V`, args: [i, r("out")] },
  { get: "out", field: "prefix" }, { get: "out", field: "localpart" }, { get: "out", field: "rawname" }, { get: "out", field: "uri" },
];
const length: Step = { call: "at", method: "getLength", desc: "()I", args: [] };
const augAt = (i: number, as?: string): Step => ({ call: "at", method: "getAugmentations", desc: "(I)Lorg/apache/xerces/xni/Augmentations;", args: [i], ...(as === undefined ? {} : { as }) });
const indexOf = (raw: string | null): Step => ({ call: "at", method: "getIndex", desc: `(${S})I`, args: [raw] });
const indexOf2 = (u: string | null, local: string | null): Step => ({ call: "at", method: "getIndex", desc: `(${S}${S})I`, args: [u, local] });

scenarios.push({
  name: "XMLAttributesImpl: add, grow, read and set each attribute",
  steps: [
    { new: XA, desc: "()V", as: "at" },
    length,
    { get: "at", field: "fAttributes" }, { get: "at", field: "fAugmentations" }, { get: "at", field: "fNamespaces" },
    qname("q0", null, "a", "a", null),
    qname("q1", "", "b", "b", ""),
    qname("q2", "p", "c", "p:c", "urn:u"),
    qname("q2b", "q", "c", "q:c", "urn:u"),
    qname("q3", "p", "c", "p2:c", "urn:u2"),
    qname("q4", null, "d", null, "urn:u"),
    addAttr("q0", "CDATA", "v0"), addAttr("q1", "ID", "v1"), addAttr("q2", "NMTOKEN", "v2"),
    length,
    // A re-add by rawname and by uri and local part reuses the index, its values replaced.
    addAttr("q0", "IDREF", "v0b"), addAttr("q2b", "ENTITY", "v2b"),
    length,
    qname("qb2", "", "zz", "b", ""),
    addAttr("qb2", "CDATA", "vb2"),
    length, atI("getLocalName", S, 1), atI("getValue", S, 1),
    addAttr("q3", "CDATA", "v3"),
    { get: "at", field: "fAttributes" },
    // The fifth grows the arrays by 4.
    addAttr("q4", "CDATA", "v4"),
    length,
    qname("q5", null, null, "raw5", null),
    addAttr("q5", "CDATA", "v5"),
    length,
    { get: "at", field: "fAttributes", as: "attrs" }, { get: "at", field: "fAugmentations" },
    ...[0, 1, 2, 3, 4].flatMap((i) => [...getters(i), ...nameOf(i)]),
    ...getters(-1), ...getters(5), ...getters(7), ...getters(8),
    augAt(-1), augAt(5), augAt(8),
    { element: "attrs", index: 4, as: "a4" },
    { get: "a4", field: "type" }, { get: "a4", field: "value" }, { get: "a4", field: "nonNormalizedValue" }, { get: "a4", field: "specified" },
    { get: "a4", field: "name", as: "a4n" }, { get: "a4n", field: "localpart" },
    { element: "attrs", index: 7, as: "a7" },
    { get: "a7", field: "type" }, { get: "a7", field: "name", as: "a7n" }, { get: "a7n", field: "rawname" },
    indexOf("a"), indexOf("p:c"), indexOf("q:c"), indexOf("zz"), indexOf(null),
    indexOf2(null, "a"), indexOf2("", "b"), indexOf2("urn:u", "c"), indexOf2("urn:u2", "c"), indexOf2("urn:u", "d"),
    indexOf2("urn:u", "zz"), indexOf2("urn:zz", "c"), indexOf2(null, "c"), indexOf2("urn:u", null), indexOf2(null, null),
    // Setters.
    { call: "at", method: "setValue", desc: `(I${S})V`, args: [0, "w0"] }, atI("getValue", S, 0), atI("getNonNormalizedValue", S, 0),
    { call: "at", method: "setNonNormalizedValue", desc: `(I${S})V`, args: [0, "raw0"] }, atI("getValue", S, 0), atI("getNonNormalizedValue", S, 0),
    { call: "at", method: "setNonNormalizedValue", desc: `(I${S})V`, args: [0, null] }, atI("getNonNormalizedValue", S, 0),
    { call: "at", method: "setValue", desc: `(I${S})V`, args: [1, null] },
    { call: "at", method: "setNonNormalizedValue", desc: `(I${S})V`, args: [1, null] }, atI("getNonNormalizedValue", S, 1),
    { call: "at", method: "setSpecified", desc: "(IZ)V", args: [2, true] }, atI("isSpecified", "Z", 2),
    { call: "at", method: "setType", desc: `(I${S})V`, args: [3, "NOTATION"] },
    { element: "attrs", index: 3, as: "a3" }, { get: "a3", field: "type" },
    { call: "at", method: "setName", desc: `(I${QD})V`, args: [1, r("q3")] }, ...nameOf(1),
    { call: "at", method: "setNamespaces", desc: "(Z)V", args: [false] },
    atI("getLocalName", S, 0), atI("getLocalName", S, -1), atI("getLocalName", S, 9),
    { call: "at", method: "setNamespaces", desc: "(Z)V", args: [true] },
    atI("getLocalName", S, 0),
    // Within the arrays but past fLength, and past the arrays.
    { call: "at", method: "setValue", desc: `(I${S})V`, args: [6, "x"] }, atI("getNonNormalizedValue", S, 6), atI("getValue", S, 6),
    { call: "at", method: "setValue", desc: `(I${S})V`, args: [8, "x"] },
    { call: "at", method: "setType", desc: `(I${S})V`, args: [-1, "x"] },
    { call: "at", method: "setSpecified", desc: "(IZ)V", args: [8, true] },
    { call: "at", method: "setNonNormalizedValue", desc: `(I${S})V`, args: [8, null] },
    { call: "at", method: "setNonNormalizedValue", desc: `(I${S})V`, args: [8, "x"] },
    { call: "at", method: "setName", desc: `(I${QD})V`, args: [8, r("q0")] },
    { call: "at", method: "setName", desc: `(I${QD})V`, args: [0, null] },
    { call: "at", method: "getName", desc: `(I${QD})V`, args: [8, r("out")] },
    { call: "at", method: "getName", desc: `(I${QD})V`, args: [0, null] },
    addAttr(null, "CDATA", "x"),
    length,
  ],
});

scenarios.push({
  name: "XMLAttributesImpl: remove at each place, the moved objects, a negative length",
  steps: [
    { new: XA, desc: "()V", as: "at" },
    // q0 has a URI, so after its removal getURI at fLength, the slot it moved to, would give it, not null.
    ...[0, 1, 2, 3, 4].map((i) => qname(`q${i}`, null, `n${i}`, `n${i}`, i === 0 ? "urn:u0" : null)),
    ...[0, 1, 2, 3, 4].map((i) => addAttr(`q${i}`, "CDATA", `v${i}`)),
    { get: "at", field: "fAttributes", as: "attrs0" },
    ...[0, 1, 2, 3, 4].map((i): Step => ({ element: "attrs0", index: i, as: `a${i}` })),
    ...[0, 1, 2, 3, 4].map((i) => augAt(i, `g${i}`)),
    // At 0: the rest move down, the removed Attribute and Augmentations go to the old last index.
    { call: "at", method: "removeAttributeAt", desc: "(I)V", args: [0] },
    length,
    ...[0, 1, 2, 3].flatMap((i) => [atI("getQName", S, i), atI("getValue", S, i)]),
    atI("getQName", S, 4), atI("getValue", S, 4), atI("getURI", S, 4), atI("getPrefix", S, 4), atI("getLocalName", S, 4),
    augAt(0, "h0"), augAt(3, "h3"), augAt(4),
    { same: ["h0", "g1"] }, { same: ["h3", "g4"] },
    { get: "at", field: "fAttributes", as: "attrs1" },
    { same: ["attrs0", "attrs1"] },
    { element: "attrs1", index: 4, as: "b4" }, { same: ["b4", "a0"] },
    { element: "attrs1", index: 0, as: "b0" }, { same: ["b0", "a1"] },
    { get: "at", field: "fAugmentations", as: "augs1" },
    { element: "augs1", index: 4, as: "c4" }, { same: ["c4", "g0"] },
    // In the middle.
    { call: "at", method: "removeAttributeAt", desc: "(I)V", args: [1] },
    length, atI("getQName", S, 0), atI("getQName", S, 1), atI("getQName", S, 2), atI("getQName", S, 3),
    { element: "attrs1", index: 3, as: "d3" }, { same: ["d3", "a2"] },
    // The last index: nothing moves.
    { call: "at", method: "removeAttributeAt", desc: "(I)V", args: [2] },
    length, atI("getQName", S, 1), atI("getQName", S, 2),
    { element: "attrs1", index: 2, as: "e2" }, { same: ["e2", "a4"] },
    // Past the end: nothing moves, and fLength still drops.
    { call: "at", method: "removeAttributeAt", desc: "(I)V", args: [10] },
    length,
    // At -1: the read of fAttributes[-1] throws, and fLength stays.
    { call: "at", method: "removeAttributeAt", desc: "(I)V", args: [-1] },
    length,
    // addAttribute clears the augmentations of the index it fills.
    augAt(0, "k0"),
    { get: "k0", field: "fAugmentationsContainer", as: "k0c" },
    { set: "k0c", field: "fAugmentations", value: ["key", "value"] },
    { set: "k0c", field: "fNumEntries", value: 1 },
    { call: "k0", method: "getItem", desc: `(${S})Ljava/lang/Object;`, args: ["key"] },
    addAttr("q1", "CDATA", "again"),
    { get: "k0c", field: "fNumEntries" },
    { call: "k0", method: "getItem", desc: `(${S})Ljava/lang/Object;`, args: ["key"] },
    length,
    { call: "at", method: "removeAllAttributes", desc: "()V", args: [] },
    length, atI("getQName", S, 0), indexOf("n2"),
    // At length 0, removeAttributeAt(0) leaves -1; addAttribute then fills index -1, which throws after the
    // length is back to 0.
    { call: "at", method: "removeAttributeAt", desc: "(I)V", args: [0] },
    length,
    addAttr("q1", "CDATA", "x"),
    length,
    addAttr("q1", "CDATA", "y"),
    length, atI("getQName", S, 0),
  ],
});

// ValidationState: IDREFs that rehash the table (11 buckets to 23 at the ninth).
const IDREFS = ["ref", "idA", "x1", "chapter", "fig9", "n", "zeta", "B", "item42", "last"];
const vs = (method: string, desc: string, args: unknown[], on = "vs"): Step => ({ call: on, method, desc, args });
const check: Step = vs("checkIDRefID", `()${S}`, []);
const idSteps: Step[] = [{ new: VS, desc: "()V", as: "vs" }, check];
for (const n of IDREFS) idSteps.push(vs("addIdRef", `(${S})V`, [n]));
idSteps.push(vs("addIdRef", `(${S})V`, ["ref"]), vs("addId", `(${S})V`, ["idA"]), vs("addId", `(${S})V`, ["notReferenced"]));
for (const n of [...IDREFS, "notReferenced", "absent"]) idSteps.push(vs("isIdDeclared", `(${S})Z`, [n]));
// Each undeclared name in keys() order (all but idA, nine): declare the one named, then ask again, until none
// is left.
for (let i = 0; i < IDREFS.length - 1; i++) idSteps.push({ ...check, as: `u${i}` }, vs("addId", `(${S})V`, [r(`u${i}`)]));
idSteps.push(check);
idSteps.push(
  vs("isIdDeclared", `(${S})Z`, [null]), vs("addId", `(${S})V`, [null]), vs("addIdRef", `(${S})V`, [null]),
  vs("resetIDTables", "()V", []), check, vs("isIdDeclared", `(${S})Z`, ["idA"]),
  vs("addIdRef", `(${S})V`, ["late"]), check, vs("addId", `(${S})V`, ["late"]), check,
);
scenarios.push({ name: "ValidationState: IDs and IDREFs, checkIDRefID in Java's bucket order", steps: idSteps });

scenarios.push({
  name: "ValidationState: isEntityUnparsed and getSymbol, with no EntityState, the double and a SymbolTable",
  err: true,
  steps: [
    { new: VS, desc: "()V", as: "vs" },
    vs("isEntityUnparsed", `(${S})Z`, ["logo"]),
    vs("isEntityUnparsed", `(${S})Z`, [null]),
    vs("getSymbol", `(${S})${S}`, ["abc"]),
    vs("getSymbol", `(${S})${S}`, [null]),
    { double: "entityState", as: "es" },
    vs("setEntityState", "(Lorg/apache/xerces/impl/validation/EntityState;)V", [r("es")]),
    vs("isEntityUnparsed", `(${S})Z`, ["logo"]),
    vs("isEntityUnparsed", `(${S})Z`, ["chart"]),
    vs("isEntityUnparsed", `(${S})Z`, ["other"]),
    vs("isEntityUnparsed", `(${S})Z`, [""]),
    vs("isEntityUnparsed", `(${S})Z`, [null]),
    // The SymbolTable arm: fSymbolTable is set only by setSymbolTable, which step 2 does not need.
    { new: ST, desc: "()V", as: "st" },
    { set: "vs", field: "fSymbolTable", value: r("st") },
    { get: "st", field: "fBuckets", as: "stb" },
    { element: "stb", index: javaHash("abc") % 101 },
    vs("getSymbol", `(${S})${S}`, ["abc"]),
    { element: "stb", index: javaHash("abc") % 101, as: "ste" },
    { get: "ste", field: "symbol" },
    vs("getSymbol", `(${S})${S}`, [""]),
    vs("getSymbol", `(${S})${S}`, [null]),
    vs("isEntityUnparsed", `(${S})Z`, ["chart"]),
    vs("isEntityUnparsed", `(${S})Z`, ["nope"]),
    vs("isEntityUnparsed", `(${S})Z`, [null]),
    vs("setEntityState", "(Lorg/apache/xerces/impl/validation/EntityState;)V", [null]),
    vs("isEntityUnparsed", `(${S})Z`, ["logo"]),
    vs("isEntityUnparsed", `(${S})Z`, [null]),
  ],
});

scenarios.push({
  name: "ValidationManager: setEntityState over its ValidationStates, last to first",
  err: true,
  steps: [
    { new: VM, desc: "()V", as: "vm" },
    { new: VS, desc: "()V", as: "v1" },
    { new: VS, desc: "()V", as: "v2" },
    { double: "entityState", as: "es" },
    vs("setEntityState", "(Lorg/apache/xerces/impl/validation/EntityState;)V", [r("es")], "vm"),
    vs("isEntityUnparsed", `(${S})Z`, ["logo"], "v1"),
    vs("addValidationState", "(Lorg/apache/xerces/impl/validation/ValidationState;)V", [r("v1")], "vm"),
    vs("addValidationState", "(Lorg/apache/xerces/impl/validation/ValidationState;)V", [r("v2")], "vm"),
    vs("setEntityState", "(Lorg/apache/xerces/impl/validation/EntityState;)V", [r("es")], "vm"),
    vs("isEntityUnparsed", `(${S})Z`, ["logo"], "v1"),
    vs("isEntityUnparsed", `(${S})Z`, ["chart"], "v2"),
    // A null state last: setEntityState throws on it before reaching v2 and v1, which keep the double.
    vs("addValidationState", "(Lorg/apache/xerces/impl/validation/ValidationState;)V", [null], "vm"),
    vs("setEntityState", "(Lorg/apache/xerces/impl/validation/EntityState;)V", [null], "vm"),
    vs("isEntityUnparsed", `(${S})Z`, ["logo"], "v1"),
    vs("isEntityUnparsed", `(${S})Z`, ["logo"], "v2"),
    vs("reset", "()V", [], "vm"),
    vs("setEntityState", "(Lorg/apache/xerces/impl/validation/EntityState;)V", [null], "vm"),
    vs("isEntityUnparsed", `(${S})Z`, ["logo"], "v1"),
    vs("addValidationState", "(Lorg/apache/xerces/impl/validation/ValidationState;)V", [r("v2")], "vm"),
    vs("addValidationState", "(Lorg/apache/xerces/impl/validation/ValidationState;)V", [r("v2")], "vm"),
    vs("setEntityState", "(Lorg/apache/xerces/impl/validation/EntityState;)V", [null], "vm"),
    vs("isEntityUnparsed", `(${S})Z`, ["logo"], "v2"),
    vs("isEntityUnparsed", `(${S})Z`, ["logo"], "v1"),
  ],
});

// ParserConfigurationSettings steps.
const MGR = "Lorg/apache/xerces/xni/parser/XMLComponentManager;";
const pc = (on: string, method: string, desc: string, args: unknown[]): Step => ({ call: on, method, desc, args });
const getF = (on: string, n: string | null): Step => pc(on, "getFeature", `(${S})Z`, [n]);
const setF = (on: string, n: string | null, b: boolean): Step => pc(on, "setFeature", `(${S}Z)V`, [n, b]);
const getP = (on: string, n: string | null): Step => pc(on, "getProperty", `(${S})Ljava/lang/Object;`, [n]);
const setP = (on: string, n: string | null, v: unknown): Step => pc(on, "setProperty", `(${S}Ljava/lang/Object;)V`, [n, v]);
const addF = (on: string, names: (string | null)[] | null): Step => pc(on, "addRecognizedFeatures", `([${S})V`, [names]);
const addP = (on: string, names: (string | null)[] | null): Step => pc(on, "addRecognizedProperties", `([${S})V`, [names]);

scenarios.push({
  name: "ParserConfigurationSettings: no parent, recognized and unrecognized names",
  steps: [
    { new: PCS, desc: `(${MGR})V`, args: [null], as: "p" },
    { get: "p", field: "fParentSettings" },
    getF("p", "f"), setF("p", "f", true), getP("p", "q"), setP("p", "q", "v"), setF("p", null, true), getF("p", null),
    addF("p", ["f", "g", "f"]), addF("p", null), addF("p", []),
    getF("p", "f"), getF("p", "g"), getF("p", "h"),
    setF("p", "f", true), getF("p", "f"), setF("p", "f", false), getF("p", "f"), setF("p", "g", true), getF("p", "g"),
    setF("p", "h", true), getF("p", "h"), getF("p", "F"),
    // null in the list: recognized, but the Hashtable refuses it.
    setF("p", null, true), addF("p", [null]), setF("p", null, true), getF("p", null),
    addP("p", ["q", "r", "q"]), addP("p", null),
    getP("p", "q"), setP("p", "q", "value"), getP("p", "q"), setP("p", "q", "second"), getP("p", "q"),
    { new: QN, desc: "()V", as: "obj" },
    setP("p", "r", r("obj")), { call: "p", method: "getProperty", desc: `(${S})Ljava/lang/Object;`, args: ["r"], as: "back" }, { same: ["back", "obj"] },
    setP("p", "q", null), getP("p", "q"), getP("p", "s"), setP("p", "s", "x"), getP("p", null), setP("p", null, "x"),
    addP("p", [null]), setP("p", null, "x"), getP("p", null),
    addF("p", ["f", null]),
    // The exception's type, which its toString leaves out: 0 (NOT_RECOGNIZED) from both checks. A step
    // that returns leaves its thrownAs ref unset, and the step using it is not run.
    { ...getF("p", "unknown"), thrownAs: "xf" }, pc("xf", "getType", "()S", []),
    { ...getP("p", "unknownp"), thrownAs: "xp" }, pc("xp", "getType", "()S", []),
    { ...getF("p", "f"), thrownAs: "none" }, pc("none", "getType", "()S", []),
  ],
});

scenarios.push({
  name: "ParserConfigurationSettings: a parent asked for unrecognized names",
  err: true,
  steps: [
    { double: "xmlComponentManager", features: { pf: true, pn: false, px: "xce" }, properties: { pp: null, py: "xce" }, as: "mgr" },
    { new: PCS, desc: `(${MGR})V`, args: [r("mgr")], as: "p" },
    { get: "p", field: "fParentSettings", as: "par" }, { same: ["par", "mgr"] },
    // The parent's answer is dropped: an unset feature is false, an unset property null.
    getF("p", "pf"), getF("p", "pn"), getF("p", "px"), getF("p", "other"),
    setF("p", "pf", true), getF("p", "pf"), setF("p", "pn", false), getF("p", "pn"),
    setF("p", "px", true), getF("p", "px"), setF("p", "other", true),
    getP("p", "pp"), getP("p", "py"), getP("p", "other"),
    setP("p", "pp", "v"), getP("p", "pp"), setP("p", "py", "v"), setP("p", "other", "v"),
    addF("p", ["own"]), getF("p", "own"), setF("p", "own", true), getF("p", "own"),
    addP("p", ["ownp"]), getP("p", "ownp"),
    setF("p", null, true), getF("p", null), getP("p", null),
  ],
});

// A new or call step with no arguments says so.
for (const s of scenarios) for (const st of s.steps) if ((st.new !== undefined || st.call !== undefined) && st.args === undefined) st.args = [];

process.stdout.write(JSON.stringify(scenarios, null, 1) + "\n");
