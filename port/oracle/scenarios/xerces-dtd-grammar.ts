/**
 * Call scenarios for cp-xml.md section 6 entry 6 (#121): the DTD grammar of org.apache.xerces.impl.dtd
 * (DTDGrammar, with its QNameHashtable and ChildrenList), the grammar bucket and description
 * (DTDGrammarBucket, XMLDTDDescription) and the declaration classes (XMLSimpleType, XMLAttributeDecl,
 * XMLElementDecl, XMLNotationDecl, XMLContentSpec). For oracle/call-oracle.js:
 *
 *   node --experimental-strip-types oracle/scenarios/xerces-dtd-grammar.ts > oracle/scenarios/xerces-dtd-grammar.json
 *   npm run oracle -- call oracle/scenarios/xerces-dtd-grammar.json oracle/golden/xerces-dtd-grammar.json
 *
 * Reference identity: the grammar's three QNameHashtables compare names with ==, and XMLContentSpec.equals
 * compares its values with == (ledger/xerces-identity.json, kind interned). The DTD scanner passes symbols,
 * so every name that reaches the grammar is passed as {"intern": ...}. A content spec value given straight
 * to an Object parameter cannot be interned (call-oracle.js refuses {intern} there), so equals is only
 * asked of specs whose values the grammar made, or of values that differ in text, or are null. For the same
 * reason the content models built from such specs (which compare uris with ==) only validate children with no
 * uri or a uri whose text no spec has (urn:example:three): Java and the port then agree whatever the identity.
 *
 * Where the branches part:
 * - The declaration classes: their fields as made, setValues and clear; XMLSimpleType.setValues of another
 *   type (the enumeration array shared) and of null.
 * - XMLContentSpec: hashCode with String values, with the int[] values of a node the grammar made (identity
 *   hashes, pinned by the oracle's -XX:hashCode=2), and with a null value (NullPointerException); equals of
 *   itself, null, a String, a fresh spec, specs filled from the same and from different nodes.
 * - XMLDTDDescription and the bucket: equals with and without a root name, possible roots on either side
 *   (one in common, none, an empty list), the expanded system id and the public id each set or null;
 *   hashCode by each; getGrammar before and after endDTD gives the description its possible roots (the
 *   stored key's equals is what Hashtable.get calls); null to putGrammar and getGrammar.
 * - Content models through the handler calls, in the order the DTD scanner makes them (startContentModel,
 *   the group events, endContentModel, then elementDecl): EMPTY, ANY, children (sequence, choice, nested
 *   groups, each occurrence), mixed ((#PCDATA), (#PCDATA|a|b|c)*, past ChildrenList's 2 slots), an
 *   element declared twice, one declared by an attribute first. Each element read back with getElementDecl
 *   (the validator class, made once and cached), getContentSpecAsString, and validate on children.
 * - Content specs added through the protected methods, for the arms the scanner's events cannot reach:
 *   leaves with a uri, wildcards (types 6, 7 and 8), an unknown type (9), a String where an int[] is cast
 *   (ClassCastException), a non-leaf with no value; every case of getContentSpecAsString and
 *   appendContentSpec (each operator under each parent, with and without parentheses), createChildModel's
 *   arms (each SimpleContentModel shape, the DFA, VAL_NPCD and VAL_CST), buildSyntaxTree's and
 *   contentSpecTree's throws.
 * - getElementContentModelValidator for type 4 (null), type 0 (its RuntimeException), and an element stored
 *   with the list flag, which getElementDecl masks and the validator does not (kept as the original has it).
 * - Growth: each kind's count set to 1024, so that the next create doubles the outer arrays (4 to 8 chunks)
 *   and makes chunk 4, read back by length; the content model stacks past 8 groups; the parameter entity
 *   stack past 4.
 * - QNameHashtable: six names in one bucket (e59, e122, e260, e378, e409, e547: the bucket grows from 9 slots
 *   to 17 at the fifth), an overwrite, a name not in a bucket that exists, an empty bucket, null (hash 0), a
 *   name long enough that the hash overflows.
 * - attributeDecl with each type and default, the unknown type (System.err), NOTATION and ENUMERATION
 *   with no enumeration (the Hashtable put throws NullPointerException), an attribute declared twice, a null
 *   attribute name; getAttributeDeclIndex with a name that is not the stored reference.
 * - Entities and notations: parameter and general, internal, external and unparsed, declared twice;
 *   isEntityUnparsed; reading external versus internal subset, and through parameter entities.
 * - The handler methods that do nothing, and the calls made before any content model (NullPointerException).
 */
import type { Scenario, Step } from "./messages.ts";

const DTD = "org.apache.xerces.impl.dtd.";
const G = DTD + "DTDGrammar";
const QHT = DTD + "DTDGrammar$QNameHashtable";
const BUCKET = DTD + "DTDGrammarBucket";
const DESC = DTD + "XMLDTDDescription";
const ST = DTD + "XMLSimpleType";
const AD = DTD + "XMLAttributeDecl";
const ED = DTD + "XMLElementDecl";
const ND = DTD + "XMLNotationDecl";
const END = DTD + "XMLEntityDecl";
const CS = DTD + "XMLContentSpec";
const QN = "org.apache.xerces.xni.QName";
const XSTR = "org.apache.xerces.xni.XMLString";
const RIDI = "org.apache.xerces.util.XMLResourceIdentifierImpl";

const S = "Ljava/lang/String;";
const O = "Ljava/lang/Object;";
const AUG = "Lorg/apache/xerces/xni/Augmentations;";
const XS = "Lorg/apache/xerces/xni/XMLString;";
const RID = "Lorg/apache/xerces/xni/XMLResourceIdentifier;";
const QND = "Lorg/apache/xerces/xni/QName;";
const EDD = "Lorg/apache/xerces/impl/dtd/XMLElementDecl;";
const ADD = "Lorg/apache/xerces/impl/dtd/XMLAttributeDecl;";
const ENDD = "Lorg/apache/xerces/impl/dtd/XMLEntityDecl;";
const NDD = "Lorg/apache/xerces/impl/dtd/XMLNotationDecl;";
const CSD = "Lorg/apache/xerces/impl/dtd/XMLContentSpec;";
const STD = "Lorg/apache/xerces/impl/dtd/XMLSimpleType;";
const CMV = "Lorg/apache/xerces/impl/dtd/models/ContentModelValidator;";
const GD = "Lorg/apache/xerces/xni/grammars/XMLGrammarDescription;";

const r = (ref: string): { ref: string } => ({ ref });
const i = (text: string): { intern: string } => ({ intern: text });
type Part = string | null;
const part = (p: Part): { intern: string } | null => (p === null ? null : i(p));
const call = (ref: string, method: string, desc: string, args: unknown[] = [], as?: string): Step =>
  as === undefined ? { call: ref, method, desc, args } : { call: ref, method, desc, args, as };
const get = (ref: string, field: string, as?: string): Step => (as === undefined ? { get: ref, field } : { get: ref, field, as });
const set = (ref: string, field: string, value: unknown): Step => ({ set: ref, field, value });
const elem = (ref: string, index: number, as?: string): Step => (as === undefined ? { element: ref, index } : { element: ref, index, as });
const str = (ref: string): Step => call(ref, "toString", `()${S}`);
const same = (a: string, b: string): Step => ({ same: [a, b] });
const codes = (s: string): number[] => [...s].map((c) => c.charCodeAt(0));

const qn = (as: string, prefix: Part, local: Part, raw: Part, uri: Part): Step => ({
  new: QN, desc: `(${S}${S}${S}${S})V`, args: [part(prefix), part(local), part(raw), part(uri)], as,
});
const xstr = (as: string, text: string): Step[] => [
  { new: XSTR, desc: "()V", args: [], as },
  call(as, "setValues", "([CII)V", [codes(text), 0, text.length]),
];
const rid = (as: string, pub: string | null, lit: string | null, base: string | null, exp: string | null): Step => ({
  new: RIDI, desc: `(${S}${S}${S}${S})V`, args: [pub, lit, base, exp], as,
});
const desc = (as: string, pub: string | null, lit: string | null, base: string | null, exp: string | null, root: Part): Step => ({
  new: DESC, desc: `(${S}${S}${S}${S}${S})V`, args: [pub, lit, base, exp, part(root)], as,
});
/** A grammar with no symbol table (the grammar only keeps it) and a description of its own. */
const grammar = (as: string): Step[] => [
  desc(as + "d", null, "doc.dtd", "file:///base/", "file:///base/doc.dtd", null),
  { new: G, desc: `(Lorg/apache/xerces/util/SymbolTable;Lorg/apache/xerces/impl/dtd/XMLDTDDescription;)V`, args: [null, r(as + "d")], as },
];

// The handler calls, each with a null Augmentations, as the scanner passes when it keeps none.
const h = {
  startDTD: (g: string): Step => call(g, "startDTD", `(Lorg/apache/xerces/xni/XMLLocator;${AUG})V`, [null, null]),
  endDTD: (g: string): Step => call(g, "endDTD", `(${AUG})V`, [null]),
  elementDecl: (g: string, name: string | null, model: string | null): Step => call(g, "elementDecl", `(${S}${S}${AUG})V`, [part(name), model, null]),
  startContentModel: (g: string, name: string | null): Step => call(g, "startContentModel", `(${S}${AUG})V`, [part(name), null]),
  startGroup: (g: string): Step => call(g, "startGroup", `(${AUG})V`, [null]),
  pcdata: (g: string): Step => call(g, "pcdata", `(${AUG})V`, [null]),
  element: (g: string, name: string | null): Step => call(g, "element", `(${S}${AUG})V`, [part(name), null]),
  separator: (g: string, s: number): Step => call(g, "separator", `(S${AUG})V`, [s, null]),
  occurrence: (g: string, s: number): Step => call(g, "occurrence", `(S${AUG})V`, [s, null]),
  endGroup: (g: string): Step => call(g, "endGroup", `(${AUG})V`, [null]),
  any: (g: string): Step => call(g, "any", `(${AUG})V`, [null]),
  empty: (g: string): Step => call(g, "empty", `(${AUG})V`, [null]),
  endContentModel: (g: string): Step => call(g, "endContentModel", `(${AUG})V`, [null]),
  attributeDecl: (g: string, el: string | null, name: string | null, type: string | null, en: string[] | null, def: string | null, value: string | null, raw: string | null): Step =>
    call(g, "attributeDecl", `(${S}${S}${S}[${S}${S}${XS}${XS}${AUG})V`, [part(el), part(name), type, en, def, value === null ? null : r(value), raw === null ? null : r(raw), null]),
  internalEntityDecl: (g: string, name: string | null, text: string | null): Step => call(g, "internalEntityDecl", `(${S}${XS}${XS}${AUG})V`, [part(name), text === null ? null : r(text), null, null]),
  externalEntityDecl: (g: string, name: string | null, id: string | null): Step => call(g, "externalEntityDecl", `(${S}${RID}${AUG})V`, [part(name), id === null ? null : r(id), null]),
  unparsedEntityDecl: (g: string, name: string | null, id: string | null, notation: string | null): Step =>
    call(g, "unparsedEntityDecl", `(${S}${RID}${S}${AUG})V`, [part(name), id === null ? null : r(id), part(notation), null]),
  notationDecl: (g: string, name: string | null, id: string | null): Step => call(g, "notationDecl", `(${S}${RID}${AUG})V`, [part(name), id === null ? null : r(id), null]),
  startParameterEntity: (g: string, name: string): Step => call(g, "startParameterEntity", `(${S}${RID}${S}${AUG})V`, [i(name), null, null, null]),
  endParameterEntity: (g: string, name: string): Step => call(g, "endParameterEntity", `(${S}${AUG})V`, [i(name), null]),
  startExternalSubset: (g: string): Step => call(g, "startExternalSubset", `(${RID}${AUG})V`, [null, null]),
  endExternalSubset: (g: string): Step => call(g, "endExternalSubset", `(${AUG})V`, [null]),
};
const SEQ = 1;
const CHOICE = 0;
const OPT = 2;
const STAR = 3;
const PLUS = 4;

const index = (g: string, name: string | null): Step => call(g, "getElementDeclIndex", `(${S})I`, [part(name)]);
const asString = (g: string, n: number): Step => call(g, "getContentSpecAsString", `(I)${S}`, [n]);
const getDecl = (g: string, n: number, out: string): Step => call(g, "getElementDecl", `(I${EDD})Z`, [n, r(out)]);
/** An element read back: the decl's fields, its validator's class, and the content spec text. */
const readElement = (g: string, n: number, tag: string): Step[] => [
  { new: ED, desc: "()V", args: [], as: tag },
  getDecl(g, n, tag),
  get(tag, "type"), get(tag, "scope"), get(tag, "name", tag + "n"), str(tag + "n"), get(tag, "simpleType", tag + "s"), get(tag + "s", "list"),
  get(tag + "s", "defaultType"), get(tag, "contentModelValidator", tag + "v"),
  asString(g, n),
  call(g, "getElementDeclIsExternal", "(I)Z", [n]),
];
const children = (as: string, names: Part[]): Step[] => {
  const steps: Step[] = [];
  names.forEach((n, k) => steps.push(qn(`${as}${k}`, null, n, n, null)));
  return steps;
};
const validate = (v: string, kids: string, names: Part[]): Step[] => [
  ...children(kids, names),
  call(v, "validate", `([${QND}II)I`, [names.map((_, k) => r(`${kids}${k}`)), 0, names.length]),
];

const scenarios: Scenario[] = [];

// ---- The declaration classes ---------------------------------------------------------------------------

{
  const stFields = (ref: string): Step[] => ["type", "name", "enumeration", "list", "defaultType", "defaultValue", "nonNormalizedDefaultValue", "datatypeValidator"].map((f) => get(ref, f));
  scenarios.push({
    name: "Declaration classes: XMLSimpleType, XMLAttributeDecl, XMLElementDecl, XMLNotationDecl as made and set",
    steps: [
      { new: ST, desc: "()V", args: [], as: "st" }, ...stFields("st"),
      call("st", "setValues", `(S${S}[${S}ZS${S}${S}Lorg/apache/xerces/impl/dv/DatatypeValidator;)V`, [2, i("color"), ["red", "green"], true, 1, "red", " red ", null]),
      ...stFields("st"), get("st", "enumeration", "e1"), elem("e1", 1),
      { new: ST, desc: "()V", args: [], as: "st2" }, call("st2", "setValues", `(${STD})V`, [r("st")]), ...stFields("st2"),
      get("st2", "enumeration", "e2"), same("e1", "e2"),
      call("st2", "setValues", `(${STD})V`, [null]), get("st2", "type"),
      call("st", "clear", "()V"), ...stFields("st"),
      { new: AD, desc: "()V", args: [], as: "ad" }, get("ad", "name", "adn"), str("adn"), get("ad", "simpleType"), get("ad", "optional"),
      qn("q", "p", "local", "p:local", "urn:example:one"),
      call("st", "setValues", `(S${S}[${S}ZS${S}${S}Lorg/apache/xerces/impl/dv/DatatypeValidator;)V`, [5, i("local"), null, false, 2, null, null, null]),
      call("ad", "setValues", `(${QND}${STD}Z)V`, [r("q"), r("st"), true]),
      get("ad", "name", "adn2"), str("adn2"), same("adn", "adn2"), get("ad", "optional"), get("ad", "simpleType", "ads"), get("ads", "type"), get("ads", "defaultType"),
      same("ads", "st"),
      call("ad", "setValues", `(${QND}${STD}Z)V`, [null, r("st"), false]),
      call("ad", "setValues", `(${QND}${STD}Z)V`, [r("q"), null, false]), get("ad", "optional"),
      { new: ED, desc: "()V", args: [], as: "ed" }, get("ed", "type"), get("ed", "scope"), get("ed", "name", "edn"), str("edn"),
      get("ed", "simpleType", "eds"), ...stFields("eds"), get("ed", "contentModelValidator"),
      { new: ND, desc: "()V", args: [], as: "nd" }, get("nd", "name"), get("nd", "publicId"), get("nd", "systemId"), get("nd", "baseSystemId"),
      call("nd", "setValues", `(${S}${S}${S}${S})V`, [i("gif"), "-//EX//GIF//EN", "gif.exe", "file:///base/"]),
      get("nd", "name"), get("nd", "publicId"), get("nd", "systemId"), get("nd", "baseSystemId"),
      // The enumeration is copied, not kept: an array given back is a new one; an empty one is not kept.
      { new: ST, desc: "()V", args: [], as: "st3" },
      call("st3", "setValues", `(S${S}[${S}ZS${S}${S}Lorg/apache/xerces/impl/dv/DatatypeValidator;)V`, [2, i("color"), r("e1"), false, 0, null, null, null]),
      get("st3", "enumeration", "e3"), same("e1", "e3"), elem("e3", 0),
      call("st3", "setValues", `(S${S}[${S}ZS${S}${S}Lorg/apache/xerces/impl/dv/DatatypeValidator;)V`, [2, i("color"), [], false, 0, null, null, null]),
      get("st3", "enumeration"),
    ],
  });
}

scenarios.push({
  name: "XMLContentSpec: fields, setValues, clear, hashCode and equals",
  steps: [
    { new: CS, desc: "()V", args: [], as: "c" }, get("c", "type"), get("c", "value"), get("c", "otherValue"),
    call("c", "hashCode", "()I"),
    call("c", "setValues", `(S${O}${O})V`, [5, "head", "body"]), get("c", "type"), get("c", "value"), get("c", "otherValue"),
    call("c", "hashCode", "()I"),
    call("c", "setValues", `(S${O}${O})V`, [0, "title", null]), call("c", "hashCode", "()I"),
    call("c", "setValues", `(S${O}${O})V`, [0, null, "urn:example:one"]), call("c", "hashCode", "()I"),
    call("c", "equals", `(${O})Z`, [r("c")]), call("c", "equals", `(${O})Z`, [null]), call("c", "equals", `(${O})Z`, ["c"]),
    { new: CS, desc: "()V", args: [], as: "d" }, call("c", "equals", `(${O})Z`, [r("d")]),
    call("c", "clear", "()V"), get("c", "type"), get("c", "value"), call("c", "equals", `(${O})Z`, [r("d")]),
    call("d", "setValues", `(S${O}${O})V`, [3, null, null]), call("c", "equals", `(${O})Z`, [r("d")]),
    call("c", "setValues", `(S${O}${O})V`, [3, "x", null]), call("c", "equals", `(${O})Z`, [r("d")]),
    call("d", "setValues", `(S${O}${O})V`, [3, "x", "y"]), call("c", "equals", `(${O})Z`, [r("d")]),
    call("c", "setValues", `(S${O}${O})V`, [-1, "", ""]), call("c", "hashCode", "()I"),
    // A value of another class: its own hashCode, here Object's identity hash (XMLNotationDecl has none).
    { new: ND, desc: "()V", args: [], as: "nd" },
    call("c", "setValues", `(S${O}${O})V`, [1, r("nd"), "x"]), call("c", "hashCode", "()I"), get("c", "value", "cv"), same("cv", "nd"),
    call("c", "setValues", `(S${O}${O})V`, [1, "x", r("nd")]), call("c", "hashCode", "()I"),
    // Specs filled from a grammar's nodes: the values are the grammar's own (an interned name, an int[1]).
    ...grammar("g"),
    call("g", "addContentSpecNode", `(S${S})I`, [0, i("head")]),
    call("g", "addContentSpecNode", `(S${S})I`, [0, i("body")]),
    call("g", "addContentSpecNode", "(SII)I", [5, 0, 1]),
    { new: CS, desc: "()V", args: [], as: "a" }, { new: CS, desc: "()V", args: [], as: "b" },
    call("g", "getContentSpec", `(I${CSD})Z`, [2, r("a")]), call("g", "getContentSpec", `(I${CSD})Z`, [2, r("b")]),
    call("a", "equals", `(${O})Z`, [r("b")]), call("a", "hashCode", "()I"), call("b", "hashCode", "()I"),
    get("a", "value", "av"), get("b", "value", "bv"), same("av", "bv"),
    call("g", "getContentSpec", `(I${CSD})Z`, [0, r("b")]), call("a", "equals", `(${O})Z`, [r("b")]),
    call("g", "getContentSpec", `(I${CSD})Z`, [0, r("a")]), call("a", "equals", `(${O})Z`, [r("b")]),
    call("a", "hashCode", "()I"),
    call("g", "getContentSpec", `(I${CSD})Z`, [1, r("a")]), call("a", "equals", `(${O})Z`, [r("b")]),
    call("g", "getContentSpec", `(I${CSD})Z`, [3, r("a")]), call("g", "getContentSpec", `(I${CSD})Z`, [-1, r("a")]), get("a", "type"),
    call("g", "getContentSpec", `(I${CSD})Z`, [0, null]),
  ],
});

// ---- XMLDTDDescription and DTDGrammarBucket ------------------------------------------------------------

scenarios.push({
  name: "XMLDTDDescription: equals and hashCode by root, possible roots, expanded system id and public id",
  steps: [
    desc("a", "-//EX//DTD//EN", "doc.dtd", "file:///base/", "file:///base/doc.dtd", null),
    desc("b", "-//EX//DTD//EN", "other.dtd", "file:///x/", "file:///base/doc.dtd", null),
    call("a", "getGrammarType", `()${S}`), call("a", "getRootName", `()${S}`), call("a", "hashCode", "()I"),
    call("a", "equals", `(${O})Z`, [r("b")]), call("a", "equals", `(${O})Z`, [r("a")]),
    call("a", "equals", `(${O})Z`, ["file:///base/doc.dtd"]), call("a", "equals", `(${O})Z`, [null]),
    desc("c", "-//EX//DTD//EN", null, null, null, null), call("c", "hashCode", "()I"),
    call("a", "equals", `(${O})Z`, [r("c")]), call("c", "equals", `(${O})Z`, [r("a")]),
    desc("e", null, null, null, null, null), call("e", "hashCode", "()I"), call("c", "equals", `(${O})Z`, [r("e")]), call("e", "equals", `(${O})Z`, [r("c")]),
    desc("e2", null, null, null, null, null), call("e", "equals", `(${O})Z`, [r("e2")]),
    desc("p", "-//EX//OTHER//EN", null, null, null, null), call("c", "equals", `(${O})Z`, [r("p")]),
    // A root name on one side, possible roots on the other.
    desc("r1", null, null, null, "file:///base/doc.dtd", "doc"), call("r1", "getRootName", `()${S}`),
    desc("r2", null, null, null, "file:///base/doc.dtd", "book"),
    call("r1", "equals", `(${O})Z`, [r("r2")]), call("r1", "equals", `(${O})Z`, [r("b")]),
    desc("n1", null, null, null, "file:///base/doc.dtd", null),
    call("r1", "equals", `(${O})Z`, [r("n1")]), call("n1", "equals", `(${O})Z`, [r("r1")]),
    { vector: ["doc", "chapter"], as: "v1" }, call("n1", "setPossibleRoots", "(Ljava/util/Vector;)V", [r("v1")]),
    call("r1", "equals", `(${O})Z`, [r("n1")]), call("n1", "equals", `(${O})Z`, [r("r1")]),
    call("r2", "equals", `(${O})Z`, [r("n1")]), call("n1", "equals", `(${O})Z`, [r("r2")]),
    desc("n2", null, null, null, "file:///base/doc.dtd", null),
    // Not symmetric: possible roots against none is false, none against possible roots is true.
    call("n1", "equals", `(${O})Z`, [r("n2")]), call("n2", "equals", `(${O})Z`, [r("n1")]),
    { vector: ["section", "chapter"], as: "v2" }, call("n2", "setPossibleRoots", "(Ljava/util/Vector;)V", [r("v2")]),
    call("n1", "equals", `(${O})Z`, [r("n2")]),
    { vector: ["appendix"], as: "v3" }, call("n2", "setPossibleRoots", "(Ljava/util/Vector;)V", [r("v3")]),
    call("n1", "equals", `(${O})Z`, [r("n2")]),
    { vector: [], as: "v4" }, call("n2", "setPossibleRoots", "(Ljava/util/Vector;)V", [r("v4")]),
    call("n2", "equals", `(${O})Z`, [r("n1")]), call("n1", "equals", `(${O})Z`, [r("n2")]),
    { vector: [null, "doc"], as: "v5" }, call("n2", "setPossibleRoots", "(Ljava/util/Vector;)V", [r("v5")]),
    call("n2", "equals", `(${O})Z`, [r("n1")]),
    { vector: ["chapter", "zzz"], as: "v6" }, call("n2", "setPossibleRoots", "(Ljava/util/Vector;)V", [r("v6")]), call("n2", "equals", `(${O})Z`, [r("n1")]),
    call("n1", "setPossibleRoots", "(Ljava/util/Vector;)V", [null]), call("n1", "equals", `(${O})Z`, [r("r1")]),
    // The ids: expanded set on one side only, then the public id.
    desc("x1", "-//A//EN", null, null, "file:///one.dtd", null), desc("x2", "-//A//EN", null, null, null, null),
    call("x1", "equals", `(${O})Z`, [r("x2")]), call("x2", "equals", `(${O})Z`, [r("x1")]),
    desc("x3", "-//B//EN", null, null, "file:///one.dtd", null), call("x1", "equals", `(${O})Z`, [r("x3")]),
    desc("x4", null, null, null, "file:///one.dtd", null), call("x1", "equals", `(${O})Z`, [r("x4")]), call("x4", "equals", `(${O})Z`, [r("x1")]),
    call("x4", "hashCode", "()I"), call("x1", "hashCode", "()I"),
  ],
});

scenarios.push({
  name: "DTDGrammarBucket: putGrammar and getGrammar through the description's equals, before and after endDTD",
  steps: [
    { new: BUCKET, desc: "()V", args: [], as: "k" },
    call("k", "getStandalone", "()Z"), call("k", "setStandalone", "(Z)V", [true]), call("k", "getStandalone", "()Z"),
    call("k", "getActiveGrammar", `()L${G.split(".").join("/")};`),
    ...grammar("g"), call("g", "getGrammarDescription", `()${GD}`, [], "gd"), same("gd", "gd"),
    call("k", "putGrammar", `(L${G.split(".").join("/")};)V`, [r("g")]),
    call("k", "setActiveGrammar", `(L${G.split(".").join("/")};)V`, [r("g")]), call("k", "getActiveGrammar", `()L${G.split(".").join("/")};`, [], "ag"), same("ag", "g"),
    desc("same", null, "doc.dtd", null, "file:///base/doc.dtd", null),
    call("k", "getGrammar", `(${GD})L${G.split(".").join("/")};`, [r("same")], "got"), same("got", "g"),
    desc("root", null, null, null, "file:///base/doc.dtd", "doc"),
    call("k", "getGrammar", `(${GD})L${G.split(".").join("/")};`, [r("root")]),
    desc("other", null, null, null, "file:///base/other.dtd", null),
    call("k", "getGrammar", `(${GD})L${G.split(".").join("/")};`, [r("other")]),
    // endDTD gives the stored description the element names as its possible roots.
    h.elementDecl("g", "doc", "EMPTY"), h.elementDecl("g", "chapter", "ANY"),
    call("g", "isImmutable", "()Z"), h.endDTD("g"), call("g", "isImmutable", "()Z"),
    get("gd", "fPossibleRoots"),
    call("k", "getGrammar", `(${GD})L${G.split(".").join("/")};`, [r("same")]),
    call("k", "getGrammar", `(${GD})L${G.split(".").join("/")};`, [r("root")], "got2"), same("got2", "g"),
    desc("root2", null, null, null, "file:///base/doc.dtd", "book"),
    call("k", "getGrammar", `(${GD})L${G.split(".").join("/")};`, [r("root2")]),
    call("root", "equals", `(${O})Z`, [r("gd")]), call("gd", "equals", `(${O})Z`, [r("root")]),
    // A description with a root name keeps no possible roots: endDTD leaves it as it is.
    desc("rd", null, null, null, "file:///r.dtd", "doc"),
    { new: G, desc: `(Lorg/apache/xerces/util/SymbolTable;Lorg/apache/xerces/impl/dtd/XMLDTDDescription;)V`, args: [null, r("rd")], as: "g2" },
    h.elementDecl("g2", "doc", "EMPTY"), h.endDTD("g2"), get("rd", "fPossibleRoots"),
    call("k", "putGrammar", `(L${G.split(".").join("/")};)V`, [r("g2")]),
    call("k", "getGrammar", `(${GD})L${G.split(".").join("/")};`, [r("rd")], "got3"), same("got3", "g2"),
    call("k", "putGrammar", `(L${G.split(".").join("/")};)V`, [null]),
    call("k", "getGrammar", `(${GD})L${G.split(".").join("/")};`, [null]),
    // A grammar with no description: the Hashtable refuses the null key.
    { new: G, desc: `(Lorg/apache/xerces/util/SymbolTable;Lorg/apache/xerces/impl/dtd/XMLDTDDescription;)V`, args: [null, null], as: "g3" },
    call("k", "putGrammar", `(L${G.split(".").join("/")};)V`, [r("g3")]),
    h.endDTD("g3"),
    call("k", "clear", "()V"), call("k", "getStandalone", "()Z"), call("k", "getActiveGrammar", `()L${G.split(".").join("/")};`),
    call("k", "getGrammar", `(${GD})L${G.split(".").join("/")};`, [r("rd")]),
  ],
});

// ---- Content models through the handler calls ----------------------------------------------------------

{
  const g = "g";
  const steps: Step[] = [...grammar(g), h.startDTD(g)];
  // <!ELEMENT doc (head, body)>: element 0, specs 0 (head), 1 (body), 2 (seq).
  steps.push(h.startContentModel(g, "doc"), h.startGroup(g), h.element(g, "head"), h.separator(g, SEQ), h.element(g, "body"), h.endGroup(g), h.endContentModel(g), h.elementDecl(g, "doc", "(head,body)"));
  // <!ELEMENT head (title?)>: element 1, specs 3 (title), 4 (?).
  steps.push(h.startContentModel(g, "head"), h.startGroup(g), h.element(g, "title"), h.occurrence(g, OPT), h.endGroup(g), h.endContentModel(g), h.elementDecl(g, "head", "(title?)"));
  // <!ELEMENT body (p|list)+>: element 2, specs 5 (p), 6 (list), 7 (choice), 8 (+).
  steps.push(h.startContentModel(g, "body"), h.startGroup(g), h.element(g, "p"), h.separator(g, CHOICE), h.element(g, "list"), h.endGroup(g), h.occurrence(g, PLUS), h.endContentModel(g), h.elementDecl(g, "body", "(p|list)+"));
  // <!ELEMENT list ((item, note?)*, end)>: nested groups.
  steps.push(
    h.startContentModel(g, "list"), h.startGroup(g), h.startGroup(g), h.element(g, "item"), h.separator(g, SEQ), h.element(g, "note"), h.occurrence(g, OPT),
    h.endGroup(g), h.occurrence(g, STAR), h.separator(g, SEQ), h.element(g, "end"), h.endGroup(g), h.endContentModel(g), h.elementDecl(g, "list", "((item,note?)*,end)"),
  );
  // <!ELEMENT p (#PCDATA|em|b|i)*>: mixed, past ChildrenList's two slots.
  steps.push(
    h.startContentModel(g, "p"), h.startGroup(g), h.pcdata(g), h.separator(g, CHOICE), h.element(g, "em"), h.separator(g, CHOICE), h.element(g, "b"),
    h.separator(g, CHOICE), h.element(g, "i"), h.endGroup(g), h.occurrence(g, STAR), h.endContentModel(g), h.elementDecl(g, "p", "(#PCDATA|em|b|i)*"),
  );
  // <!ELEMENT title (#PCDATA)>, <!ELEMENT note EMPTY>, <!ELEMENT end ANY>.
  steps.push(h.startContentModel(g, "title"), h.startGroup(g), h.pcdata(g), h.endGroup(g), h.endContentModel(g), h.elementDecl(g, "title", "(#PCDATA)"));
  steps.push(h.startContentModel(g, "note"), h.empty(g), h.endContentModel(g), h.elementDecl(g, "note", "EMPTY"));
  steps.push(h.startContentModel(g, "end"), h.any(g), h.endContentModel(g), h.elementDecl(g, "end", "ANY"));
  // Declared twice: the second is ignored.
  steps.push(h.startContentModel(g, "note"), h.any(g), h.endContentModel(g), h.elementDecl(g, "note", "ANY"));
  steps.push(get(g, "fElementDeclCount"), get(g, "fContentSpecCount"));
  for (const [n, name] of ["doc", "head", "body", "list", "p", "title", "note", "end"].entries()) {
    steps.push(index(g, name), ...readElement(g, n, `e${n}`));
  }
  steps.push(index(g, "item"), index(g, null), call(g, "getElementDeclIndex", `(${QND})I`, [null]));
  steps.push(qn("dq", null, "body", "body", null), call(g, "getElementDeclIndex", `(${QND})I`, [r("dq")]));
  // The validator is made once: a second read gives the same object.
  steps.push(get("e0", "contentModelValidator", "v0"), { new: ED, desc: "()V", args: [], as: "again" }, getDecl(g, 0, "again"), get("again", "contentModelValidator", "v0b"), same("v0", "v0b"));
  steps.push(...validate("v0", "k0", ["head", "body"]), ...validate("v0", "k1", ["body"]), ...validate("v0", "k2", ["head", "body", "head"]));
  steps.push(...validate("e1v", "k3", []), ...validate("e1v", "k4", ["title"]), ...validate("e1v", "k5", ["title", "title"]));
  steps.push(...validate("e2v", "k6", ["list", "p", "p"]), ...validate("e2v", "k7", []));
  steps.push(...validate("e3v", "k8", ["item", "note", "item", "end"]), ...validate("e3v", "k9", ["item", "note", "note", "end"]), ...validate("e3v", "k10", ["end"]));
  steps.push(...validate("e4v", "k11", ["em", null, "i", "b"]), ...validate("e4v", "k12", ["em", "div"]));
  steps.push(...validate("e5v", "k13", [null]), ...validate("e5v", "k14", ["em"]));
  steps.push(getDecl(g, -1, "e0"), getDecl(g, 8, "e0"), call(g, "getElementDecl", `(I${EDD})Z`, [0, null]), asString(g, -1), asString(g, 8));
  // Every content spec the events made, as stored (the mixed models' #PCDATA leaves among them).
  steps.push({ new: CS, desc: "()V", args: [], as: "cs" });
  for (let k = 0; k < 32; k++) steps.push(call(g, "getContentSpec", `(I${CSD})Z`, [k, r("cs")]), get("cs", "type"), get("cs", "value"), get("cs", "otherValue"));
  scenarios.push({ name: "Content models through the handler calls: children, mixed, EMPTY and ANY, read back and validated", steps });
}

{
  const g = "g";
  const steps: Step[] = [...grammar(g)];
  // Before any content model the stacks are null: element adds its node, then its store throws.
  steps.push(h.element(g, "a"), get(g, "fContentSpecCount"), h.separator(g, SEQ), h.occurrence(g, OPT), h.endGroup(g));
  steps.push(h.pcdata(g), h.element(g, "a"), get(g, "fContentSpecCount"), h.separator(g, SEQ), h.occurrence(g, OPT), h.endGroup(g));
  // elementDecl with no stacks (none set the content spec index), then startDTD clears them again.
  steps.push(h.elementDecl(g, "x", "(a)"), call(g, "getContentSpecAsString", `(I)${S}`, [0]));
  steps.push(h.startContentModel(g, "x"), get(g, "fDepth"), h.startDTD(g), h.elementDecl(g, "y", "(a)"), asString(g, 1));
  // A mixed group whose depth-0 node is already set: the #PCDATA leaf is chosen with it.
  steps.push(h.startContentModel(g, "z"), h.element(g, "pre"), h.startGroup(g), h.pcdata(g), h.element(g, "q"), h.elementDecl(g, "z", "(#PCDATA|q)"), asString(g, 2), get(g, "fContentSpecCount"), call(g, "setContentSpecIndex", "(II)V", [2, 4]), asString(g, 2));
  // Depth 1 with a children model (no endGroup), and depth 2: the index is not set.
  steps.push(h.startContentModel(g, "w"), h.startGroup(g), h.element(g, "a"), h.elementDecl(g, "w", "(a)"), asString(g, 3));
  steps.push(h.startContentModel(g, "v"), h.startGroup(g), h.startGroup(g), h.element(g, "a"), h.elementDecl(g, "v", "(#PCDATA)"), asString(g, 4));
  // A model text that is none of the four: the type stays -1, and a later decl of the name takes its index.
  steps.push(h.elementDecl(g, "u", "MIXED"), ...readElement(g, 5, "u0"), h.elementDecl(g, "u", "EMPTY"), get(g, "fElementDeclCount"), ...readElement(g, 5, "u1"));
  steps.push(h.elementDecl(g, null, "EMPTY"));
  steps.push(h.elementDecl(g, "t", null), get(g, "fElementDeclCount"));
  // separator after an operator of the other kind, and occurrence's unknown value: nothing happens.
  steps.push(h.startContentModel(g, "s"), h.startGroup(g), h.element(g, "a"), h.separator(g, SEQ), h.element(g, "b"), h.separator(g, CHOICE), h.separator(g, 7), h.occurrence(g, 9),
    h.element(g, "c"), h.separator(g, SEQ), h.element(g, "d"), h.endGroup(g), h.endContentModel(g), h.elementDecl(g, "s", "(a,b,c,d)"), get(g, "fElementDeclCount"));
  // The null name made no element, so s is element 7, r 8 and deep 9.
  steps.push(index(g, "s"), asString(g, 7));
  steps.push(h.startContentModel(g, "r"), h.startGroup(g), h.element(g, "a"), h.separator(g, CHOICE), h.element(g, "b"), h.separator(g, SEQ),
    h.element(g, "c"), h.separator(g, CHOICE), h.element(g, "d"), h.endGroup(g), h.endContentModel(g), h.elementDecl(g, "r", "(a|b|c|d)"), index(g, "r"), asString(g, 8));
  // Content model stacks past 8 groups.
  steps.push(h.startContentModel(g, "deep"));
  for (let k = 0; k < 9; k++) steps.push(h.startGroup(g));
  steps.push(get(g, "fOpStack"), get(g, "fNodeIndexStack"), get(g, "fPrevNodeIndexStack"), get(g, "fDepth"), h.element(g, "leaf"));
  for (let k = 0; k < 9; k++) steps.push(h.endGroup(g));
  steps.push(get(g, "fDepth"), h.elementDecl(g, "deep", "(((((((((leaf)))))))))"), index(g, "deep"), asString(g, 9), asString(g, 10));
  steps.push(h.startContentModel(g, "deep2"));
  for (let k = 0; k < 17; k++) steps.push(h.startGroup(g));
  steps.push(get(g, "fOpStack"), get(g, "fDepth"));
  scenarios.push({ name: "Content model events out of order: no stacks, other depths, operator switches, unknown values, deep groups", steps });
}

// ---- Content specs through the protected methods -------------------------------------------------------

{
  const g = "g";
  const steps: Step[] = [...grammar(g)];
  let specs = 0;
  const leaf = (name: Part): number => {
    steps.push(call(g, "addContentSpecNode", `(S${S})I`, [0, part(name)]));
    return specs++;
  };
  const node = (type: number, a: number, b: number): number => {
    steps.push(call(g, "addContentSpecNode", "(SII)I", [type, a, b]));
    return specs++;
  };
  /** A spec of the given type and String values, through setContentSpec. */
  const raw = (type: number, value: string | null, other: string | null): number => {
    steps.push(call(g, "createContentSpec", "()I"), call("cs", "setValues", `(S${O}${O})V`, [type, value, other]), call(g, "setContentSpec", `(I${CSD})V`, [specs, r("cs")]));
    return specs++;
  };
  let elems = 0;
  /** An element whose content spec is the given node, declared as children (type 3) or mixed (type 2). */
  const decl = (spec: number, mixed = false): number => {
    const name = `e${elems}`;
    steps.push(h.elementDecl(g, name, mixed ? "(#PCDATA)" : "(x)"), call(g, "setContentSpecIndex", "(II)V", [elems, spec]));
    return elems++;
  };
  const show = (e: number): void => {
    steps.push(asString(g, e), { new: ED, desc: "()V", args: [], as: `d${e}` }, getDecl(g, e, `d${e}`), get(`d${e}`, "contentModelValidator", `d${e}v`));
  };
  steps.push({ new: CS, desc: "()V", args: [], as: "cs" });
  const a = leaf("a");
  const b = leaf("b");
  const c = leaf("c");
  const pcd = leaf(null);
  const ua = raw(0, "u", "urn:example:one");
  const anyU = raw(0, null, "urn:example:two");
  const w6 = raw(6, null, null);
  const w6u = raw(6, null, "urn:example:one");
  const w7 = raw(7, null, "urn:example:two");
  const w8 = raw(8, null, null);
  const w9 = node(9, a, b);
  const bad = raw(1, "a", null);
  const choiceAB = node(4, a, b);
  const seqAB = node(5, a, b);
  const choiceABC = node(4, choiceAB, c);
  const seqInChoice = node(4, seqAB, c);
  const optA = node(1, a, -1);
  const starA = node(2, a, -1);
  const plusA = node(3, a, -1);
  // getContentSpecAsString's top-level cases, each read back with the validator getElementDecl makes.
  const shown: number[] = [];
  const top = (spec: number, mixed = false): void => {
    const e = decl(spec, mixed);
    shown.push(e);
  };
  top(a); top(pcd); top(ua); top(anyU); top(w6); top(w6u); top(w7); top(w8); top(w9);
  top(optA); top(node(1, optA, -1)); top(node(1, starA, -1)); top(node(1, plusA, -1)); top(node(1, choiceAB, -1)); top(node(1, w6u, -1));
  top(starA); top(node(2, pcd, -1)); top(node(2, ua, -1)); top(node(2, choiceAB, -1)); top(node(2, plusA, -1)); top(node(2, w7, -1));
  top(plusA); top(node(3, pcd, -1)); top(node(3, ua, -1)); top(node(3, starA, -1)); top(node(3, seqAB, -1)); top(node(3, w8, -1));
  top(choiceAB); top(seqAB); top(choiceABC); top(seqInChoice); top(node(5, choiceAB, seqAB));
  // appendContentSpec's cases under a choice (parent type 4) and under each repetition.
  top(node(4, optA, starA)); top(node(4, plusA, pcd)); top(node(4, ua, anyU)); top(node(4, w6, w6u)); top(node(4, w7, w8)); top(node(5, w9, a));
  top(node(3, node(1, choiceAB, -1), -1)); top(node(2, node(3, seqAB, -1), -1)); top(node(1, node(2, choiceABC, -1), -1));
  top(node(3, node(3, node(3, a, -1), -1), -1));
  // Mixed content through contentSpecTree: leaves, wildcards, the choice and the repetitions.
  top(node(2, node(4, node(4, pcd, w6u), node(4, w7, w8)), -1), true); top(node(4, a, node(1, b, -1)), true); top(w9, true); top(pcd, true);
  // Wildcards at the top with the high bits of their type set (46, 47): the text reads the low four bits.
  top(raw(22, null, "urn:example:one")); top(raw(39, null, "urn:example:two"));
  for (const e of shown) show(e);
  steps.push(qn("ka", null, "a", "a", null), qn("kb", null, "b", "b", null), qn("kw", null, "w", "w", "urn:example:three"));
  // Children (0 to 36) and mixed content (42, 43, 45), where a child's type picks the wildcard's test.
  for (const e of [0, 2, 4, 5, 6, 7, 27, 28, 29, 35, 36, 42, 43, 45]) {
    for (const kids of [["ka"], ["kw"], ["ka", "kb"], ["kb", "kw"]]) steps.push(call(`d${e}v`, "validate", `([${QND}II)I`, [kids.map(r), 0, kids.length]));
  }
  // The casts: a String where an int[] is cast.
  steps.push({ new: ED, desc: "()V", args: [], as: "x" });
  const castE = decl(bad);
  steps.push(asString(g, castE), getDecl(g, castE, "x"));
  const castE2 = decl(node(4, bad, a));
  steps.push(asString(g, castE2), getDecl(g, castE2, "x"));
  const castE3 = decl(bad, true);
  steps.push(getDecl(g, castE3, "x"));
  // A non-leaf with no value: contentSpecTree reads -1, and its type then throws.
  steps.push(call(g, "getContentSpec", `(I${CSD})Z`, [w9, r("cs")]), set("cs", "value", null), call(g, "createContentSpec", "()I"), call(g, "setContentSpec", `(I${CSD})V`, [specs, r("cs")]));
  const noValue = specs++;
  const nvE = decl(noValue, true);
  steps.push(getDecl(g, nvE, "x"));
  // A repetition with no second value: contentSpecTree returns before it.
  const noOther = raw(1, null, null);
  const noE = decl(noOther, true);
  steps.push(getDecl(g, noE, "x"), get("x", "contentModelValidator"));
  // A type-0 leaf with neither value: createChildModel's VAL_NPCD; an unknown type at the top: VAL_CST.
  const npcdE = decl(pcd);
  steps.push(call(g, "getElementContentModelValidator", `(I)${CMV}`, [npcdE]));
  const cstE = decl(w9);
  steps.push(call(g, "getElementContentModelValidator", `(I)${CMV}`, [cstE]));
  // An unknown type with no value: createChildModel throws VAL_CST before buildSyntaxTree would read the value.
  const cstE2 = decl(raw(9, null, null));
  steps.push(call(g, "getElementContentModelValidator", `(I)${CMV}`, [cstE2]));
  // The content spec index of an element that has none, and an index past the specs.
  const missE = decl(specs + 50);
  steps.push(asString(g, missE), get(g, "fContentSpecCount"));
  steps.push(call(g, "setContentSpecIndex", "(II)V", [-1, 2]), call(g, "setContentSpecIndex", "(II)V", [elems, 2]), call(g, "createElementDecl", "()I"), asString(g, elems), asString(g, 0));
  scenarios.push({ name: "Content specs through the protected methods: every string case, every validator arm, the casts", steps });
}

scenarios.push({
  name: "getElementContentModelValidator: type 4, type 0, and an element stored with the list flag",
  steps: [
    ...grammar("g"),
    { new: ED, desc: "()V", args: [], as: "ed" }, get("ed", "name", "edn"), call("edn", "setValues", `(${S}${S}${S}${S})V`, [null, i("four"), i("four"), null]),
    set("ed", "type", 4),
    call("g", "createElementDecl", "()I"), call("g", "setElementDecl", `(I${EDD})V`, [0, r("ed")]),
    call("g", "getElementContentModelValidator", `(I)${CMV}`, [0]),
    { new: ED, desc: "()V", args: [], as: "out" }, getDecl("g", 0, "out"), get("out", "type"), get("out", "contentModelValidator"),
    call("edn", "setValues", `(${S}${S}${S}${S})V`, [null, i("zero"), i("zero"), null]), set("ed", "type", 0),
    call("g", "createElementDecl", "()I"), call("g", "setElementDecl", `(I${EDD})V`, [1, r("ed")]),
    call("g", "getElementContentModelValidator", `(I)${CMV}`, [1]),
    call("edn", "setValues", `(${S}${S}${S}${S})V`, [null, i("list"), i("list"), null]), set("ed", "type", 2),
    get("ed", "simpleType", "eds"), set("eds", "list", true),
    call("g", "createElementDecl", "()I"), call("g", "setElementDecl", `(I${EDD})V`, [2, r("ed")]),
    get("g", "fElementDeclType", "types"), elem("types", 0, "t0"), elem("t0", 2),
    getDecl("g", 2, "out"),
    call("edn", "setValues", `(${S}${S}${S}${S})V`, [null, i("listed"), i("listed"), null]), set("ed", "type", 1),
    call("g", "createElementDecl", "()I"), call("g", "setElementDecl", `(I${EDD})V`, [3, r("ed")]),
    getDecl("g", 3, "out"), get("out", "type"), get("out", "simpleType", "outs"), get("outs", "list"), get("outs", "defaultType"),
    get("g", "fElementDeclCount"),
    // A fresh decl (type -1): getElementDecl reports -1 and no list.
    call("g", "createElementDecl", "()I"), getDecl("g", 4, "out"), get("out", "type"), get("outs", "list"),
    call("g", "setElementDecl", `(I${EDD})V`, [9, r("ed")]), call("g", "setElementDecl", `(I${EDD})V`, [-1, r("ed")]), call("g", "setElementDecl", `(I${EDD})V`, [5, r("ed")]),
    call("g", "setElementDecl", `(I${EDD})V`, [4, null]),
    call("g", "getElementDeclIndex", `(${S})I`, [i("listed")]),
  ],
});

// ---- Growth --------------------------------------------------------------------------------------------

{
  const g = "g";
  const steps: Step[] = [...grammar(g)];
  const kinds: [string, string, string[]][] = [
    ["fElementDeclCount", "createElementDecl", ["fElementDeclIsExternal", "fElementDeclName", "fElementDeclType", "fElementDeclContentModelValidator", "fElementDeclContentSpecIndex", "fElementDeclFirstAttributeDeclIndex", "fElementDeclLastAttributeDeclIndex"]],
    ["fAttributeDeclCount", "createAttributeDecl", ["fAttributeDeclIsExternal", "fAttributeDeclName", "fAttributeDeclType", "fAttributeDeclEnumeration", "fAttributeDeclDefaultType", "fAttributeDeclDatatypeValidator", "fAttributeDeclDefaultValue", "fAttributeDeclNonNormalizedDefaultValue", "fAttributeDeclNextAttributeDeclIndex"]],
    ["fEntityCount", "createEntityDecl", ["fEntityName", "fEntityValue", "fEntityPublicId", "fEntitySystemId", "fEntityBaseSystemId", "fEntityNotation", "fEntityIsPE", "fEntityInExternal"]],
    ["fNotationCount", "createNotationDecl", ["fNotationName", "fNotationPublicId", "fNotationSystemId", "fNotationBaseSystemId"]],
    ["fContentSpecCount", "createContentSpec", ["fContentSpecType", "fContentSpecValue", "fContentSpecOtherValue"]],
  ];
  for (const [count, create, arrays] of kinds) {
    steps.push(call(g, create, "()I"), call(g, create, "()I"));
    for (const f of arrays) steps.push(get(g, f, `${f}A`), elem(`${f}A`, 0), elem(`${f}A`, 1));
    steps.push(set(g, count, 255), call(g, create, "()I"), call(g, create, "()I"), get(g, arrays[0], "x"), elem("x", 1));
    // Chunk 3 made before the resize to 8 chunks, so the resize has a first and a last chunk to copy.
    steps.push(set(g, count, 1000), call(g, create, "()I"));
    steps.push(set(g, count, 1024), call(g, create, "()I"), call(g, create, "()I"), get(g, count));
    for (const f of arrays) steps.push(get(g, f, `${f}B`), elem(`${f}B`, 4), elem(`${f}B`, 3), elem(`${f}B`, 5), elem(`${f}B`, 0));
    steps.push(set(g, count, 2048), call(g, create, "()I"));
    for (const f of arrays) steps.push(get(g, f, `${f}C`));
  }
  // Read back the boundary items made by the creates.
  steps.push({ new: ED, desc: "()V", args: [], as: "ed" }, getDecl(g, 1024, "ed"), get("ed", "type"), getDecl(g, 1025, "ed"), getDecl(g, 1026, "ed"), getDecl(g, 2048, "ed"), getDecl(g, 2049, "ed"));
  steps.push({ new: AD, desc: "()V", args: [], as: "ad" }, call(g, "getAttributeDecl", `(I${ADD})Z`, [1025, r("ad")]), get("ad", "name", "adn"), str("adn"), get("ad", "simpleType", "ads"), get("ads", "type"), get("ads", "defaultType"), get("ads", "list"), call(g, "getAttributeDecl", `(I${ADD})Z`, [2049, r("ad")]));
  steps.push({ new: END, desc: "()V", args: [], as: "en" }, call(g, "getEntityDecl", `(I${ENDD})Z`, [1025, r("en")]), get("en", "isPE"), get("en", "name"), call(g, "getEntityDecl", `(I${ENDD})Z`, [2049, r("en")]));
  steps.push({ new: CS, desc: "()V", args: [], as: "cs" }, call(g, "getContentSpec", `(I${CSD})Z`, [1025, r("cs")]), get("cs", "type"), call(g, "getContentSpec", `(I${CSD})Z`, [2049, r("cs")]));
  // The parameter entity stack past 4.
  for (let k = 0; k < 5; k++) steps.push(k === 2 ? h.startExternalSubset(g) : get(g, "fReadingExternalDTD"), h.startParameterEntity(g, `%pe${k}`));
  steps.push(get(g, "fPEntityStack"), get(g, "fPEDepth"), get(g, "fReadingExternalDTD"));
  for (let k = 4; k >= 0; k--) steps.push(h.endParameterEntity(g, `%pe${k}`), get(g, "fReadingExternalDTD"));
  steps.push(get(g, "fPEDepth"), h.endParameterEntity(g, "%none"));
  scenarios.push({ name: "Growth: each kind past 1024 and 2048, chunk by chunk, and the parameter entity stack past 4", steps });
}

// ---- QNameHashtable ------------------------------------------------------------------------------------

{
  const t = "t";
  const put = (name: Part, n: number): Step => call(t, "put", `(${S}I)V`, [part(name), n]);
  const lookup = (name: Part): Step => call(t, "get", `(${S})I`, [part(name)]);
  const bucket = (k: number, as: string): Step[] => [get(t, "fHashTable", "ht"), elem("ht", k, as)];
  const steps: Step[] = [{ new: QHT, desc: "()V", args: [], as: t }, get(t, "fHashTable"), lookup("e59"), call(t, "hash", `(${S})I`, [null]), call(t, "hash", `(${S})I`, ["averyveryverylongelementname"])];
  const names = ["e59", "e122", "e260", "e378", "e409", "e547"];
  names.forEach((n, k) => {
    steps.push(put(n, k * 10), ...bucket(0, `b${k}`), elem(`b${k}`, 0, `c${k}`), elem(`c${k}`, 0));
  });
  for (const n of names) steps.push(lookup(n));
  steps.push(lookup("c"), put("c", 99), lookup("c"), ...bucket(0, "bc"), elem("bc", 13), elem("bc", 15));
  steps.push(put("e260", 7), lookup("e260"), ...bucket(0, "bo"), elem("bo", 0, "co"), elem("co", 0), elem("bo", 5), elem("bo", 6, "io"), elem("io", 0));
  steps.push(lookup("e1"), put(null, 3), lookup(null), ...bucket(2, "bn"), elem("bn", 1));
  steps.push(put("averyveryverylongelementname", 1), lookup("averyveryverylongelementname"), ...bucket(98, "bl"), elem("bl", 1));
  for (const n of ["doc", "head", "body", "title", "a", "b", "chapter", "section", "element"]) steps.push(call(t, "hash", `(${S})I`, [n]));
  steps.push(put("chapter", 5), lookup("chapter"), ...bucket(80, "bch"), elem("bch", 1));
  scenarios.push({ name: "QNameHashtable: one bucket's growth, overwrite, misses, null and an overflowing hash", steps });
}

// ---- Attributes ----------------------------------------------------------------------------------------

{
  const g = "g";
  const steps: Step[] = [...grammar(g), ...xstr("dv", "en"), ...xstr("raw", " en ")];
  const types: [string, string, string[] | null, string | null][] = [
    ["cd", "CDATA", null, null], ["id", "ID", null, "#IMPLIED"], ["idr", "IDREF", null, "#REQUIRED"], ["idrs", "IDREFS", null, "#FIXED"],
    ["ent", "ENTITY", null, "#OTHER"], ["ents", "ENTITIES", null, null], ["nm", "NMTOKEN", null, null], ["nms", "NMTOKENS", null, null],
    ["nt", "NOTATION", ["gif", "png"], null], ["en", "ENUMERATION", ["yes", "no"], "#FIXED"],
  ];
  // The element is declared by its first attribute (type -1), and by elementDecl after.
  for (const [name, type, en, def] of types) steps.push(h.attributeDecl(g, "img", name, type, en, def, def === null ? null : "dv", def === null ? null : "raw"));
  steps.push(get(g, "fElementDeclCount"), get(g, "fAttributeDeclCount"), index(g, "img"));
  steps.push(h.elementDecl(g, "img", "EMPTY"), get(g, "fElementDeclCount"), index(g, "img"));
  steps.push({ new: AD, desc: "()V", args: [], as: "ad" });
  for (let k = 0; k < types.length; k++) {
    steps.push(
      call(g, "getAttributeDeclIndex", `(I${S})I`, [0, types[k][0]]),
      call(g, "getAttributeDecl", `(I${ADD})Z`, [k, r("ad")]), get("ad", "name", `n${k}`), str(`n${k}`), get("ad", "simpleType", `s${k}`),
      ...["type", "name", "enumeration", "list", "defaultType", "defaultValue", "nonNormalizedDefaultValue", "datatypeValidator"].map((f) => get(`s${k}`, f)),
      call(g, "getAttributeDeclIsExternal", "(I)Z", [k]), call(g, "getNextAttributeDeclIndex", "(I)I", [k]),
    );
  }
  steps.push(call(g, "getFirstAttributeDeclIndex", "(I)I", [0]), call(g, "getAttributeDeclIndex", `(I${S})I`, [0, "missing"]), call(g, "getAttributeDeclIndex", `(I${S})I`, [-1, "cd"]));
  steps.push(call(g, "getAttributeDecl", `(I${ADD})Z`, [-1, r("ad")]), call(g, "getAttributeDecl", `(I${ADD})Z`, [99, r("ad")]), call(g, "getAttributeDeclIsExternal", "(I)Z", [-1]));
  // Declared twice: the second is ignored.
  steps.push(h.attributeDecl(g, "img", "cd", "ID", null, null, null, null), get(g, "fAttributeDeclCount"));
  // From the external subset, on a second element.
  steps.push(h.startExternalSubset(g), h.attributeDecl(g, "a", "href", "CDATA", null, "#REQUIRED", null, null), h.endExternalSubset(g), call(g, "getAttributeDeclIsExternal", "(I)Z", [10]));
  steps.push(h.attributeDecl(g, "a", "rel", "CDATA", null, null, null, null), call(g, "getAttributeDeclIsExternal", "(I)Z", [11]), call(g, "getNextAttributeDeclIndex", "(I)I", [10]), call(g, "getFirstAttributeDeclIndex", "(I)I", [1]));
  steps.push(call(g, "getAttributeDeclIndex", `(I${S})I`, [1, "rel"]), call(g, "getAttributeDeclIndex", `(I${S})I`, [1, null]));
  // NOTATION and ENUMERATION with no enumeration: the attribute index is made, then the put throws.
  steps.push(h.attributeDecl(g, "b", "fmt", "NOTATION", null, null, null, null), get(g, "fAttributeDeclCount"), h.attributeDecl(g, "b", "on", "ENUMERATION", null, null, null, null), get(g, "fAttributeDeclCount"), call(g, "getFirstAttributeDeclIndex", "(I)I", [2]));
  // A null attribute name on an element with none, then again; a null type.
  steps.push(h.attributeDecl(g, "c", null, "CDATA", null, null, null, null), get(g, "fAttributeDeclCount"), h.attributeDecl(g, "c", null, "ID", null, null, null, null), get(g, "fAttributeDeclCount"));
  steps.push(h.attributeDecl(g, "c", "t", null, null, null, null, null), get(g, "fAttributeDeclCount"));
  steps.push(h.attributeDecl(g, null, "t", "CDATA", null, null, null, null));
  // setAttributeDecl of an attribute already in the element's list, and of one through the last.
  steps.push(call(g, "setAttributeDecl", `(II${ADD})V`, [0, 3, r("ad")]), call(g, "getNextAttributeDeclIndex", "(I)I", [3]), call(g, "getFirstAttributeDeclIndex", "(I)I", [0]));
  // The list's last attribute still ends it: 3 was found in the list, so it was not appended after 9.
  steps.push(call(g, "getNextAttributeDeclIndex", "(I)I", [9]));
  scenarios.push({ name: "attributeDecl: each type and default, read back; declared twice; external; no enumeration; null names", steps });
}

scenarios.push({
  name: "attributeDecl: an unknown attribute type prints to System.err",
  err: true,
  steps: [...grammar("g"), h.attributeDecl("g", "e", "x", "WEIRD", null, null, null, null), { new: AD, desc: "()V", args: [], as: "ad" },
    call("g", "getAttributeDecl", `(I${ADD})Z`, [0, r("ad")]), get("ad", "simpleType", "s"), get("s", "type"), get("s", "list")],
});

// ---- Entities and notations ----------------------------------------------------------------------------

{
  const g = "g";
  const steps: Step[] = [...grammar(g), ...xstr("text", "Example & Co"), rid("id1", "-//EX//ENT//EN", "chap.xml", "file:///base/", "file:///base/chap.xml"), rid("id2", null, "pic.gif", "file:///base/", "file:///base/pic.gif")];
  steps.push(h.internalEntityDecl(g, "co", "text"), h.internalEntityDecl(g, "%pe", "text"), h.internalEntityDecl(g, "co", null));
  steps.push(h.startExternalSubset(g), h.externalEntityDecl(g, "chap", "id1"), h.externalEntityDecl(g, "chap", null), h.endExternalSubset(g));
  steps.push(h.unparsedEntityDecl(g, "pic", "id2", "gif"), h.unparsedEntityDecl(g, "pic", "id1", "png"), h.unparsedEntityDecl(g, "%upe", "id2", null));
  steps.push(get(g, "fEntityCount"), { new: END, desc: "()V", args: [], as: "en" });
  for (let k = 0; k < 5; k++) {
    steps.push(call(g, "getEntityDecl", `(I${ENDD})Z`, [k, r("en")]), ...["name", "publicId", "systemId", "baseSystemId", "notation", "value", "isPE", "inExternal"].map((f) => get("en", f)));
  }
  steps.push(call(g, "getEntityDecl", `(I${ENDD})Z`, [-1, r("en")]), call(g, "getEntityDecl", `(I${ENDD})Z`, [0, null]));
  for (const n of ["co", "%pe", "chap", "pic", "%upe", "none"]) steps.push(call(g, "getEntityDeclIndex", `(${S})I`, [i(n)]), call(g, "isEntityUnparsed", `(${S})Z`, [i(n)]));
  steps.push(call(g, "getEntityDeclIndex", `(${S})I`, [null]), call(g, "isEntityUnparsed", `(${S})Z`, [null]));
  steps.push(h.internalEntityDecl(g, null, "text"), get(g, "fEntityCount"), h.externalEntityDecl(g, null, "id1"), get(g, "fEntityCount"), h.unparsedEntityDecl(g, null, "id1", null), get(g, "fEntityCount"), h.externalEntityDecl(g, "x", null), get(g, "fEntityCount"));
  steps.push(h.unparsedEntityDecl(g, "y", null, "gif"), get(g, "fEntityCount"));
  steps.push(h.notationDecl(g, "gif", "id2"), h.notationDecl(g, "gif", "id1"), h.notationDecl(g, "png", "id1"), get(g, "fNotationCount"));
  steps.push(call(g, "getNotationDeclIndex", `(${S})I`, [i("gif")]), call(g, "getNotationDeclIndex", `(${S})I`, [i("png")]), call(g, "getNotationDeclIndex", `(${S})I`, [i("jpg")]), call(g, "getNotationDeclIndex", `(${S})I`, [null]));
  steps.push(get(g, "fNotationSystemId", "ns"), elem("ns", 0, "ns0"), elem("ns0", 0), elem("ns0", 1), get(g, "fNotationPublicId", "np"), elem("np", 0, "np0"), elem("np0", 0), elem("np0", 1));
  steps.push(h.notationDecl(g, null, "id1"), get(g, "fNotationCount"), h.notationDecl(g, "bmp", null), get(g, "fNotationCount"));
  steps.push({ new: END, desc: "()V", args: [], as: "set" }, call("set", "setValues", `(${S}${S}${S}${S}${S}${S}ZZ)V`, [null, null, null, null, null, "v", false, true]),
    call(g, "createEntityDecl", "()I"), call(g, "setEntityDecl", `(I${ENDD})V`, [5, r("set")]), call(g, "getEntityDeclIndex", `(${S})I`, [i("v")]),
    call(g, "setEntityDecl", `(I${ENDD})V`, [5, null]));
  steps.push({ new: ND, desc: "()V", args: [], as: "nd" }, call(g, "createNotationDecl", "()I"), call(g, "setNotationDecl", `(I${NDD})V`, [2, r("nd")]), call(g, "setNotationDecl", `(I${NDD})V`, [2, null]));
  // Element declarations in the external subset, and through a parameter entity there.
  steps.push(h.startExternalSubset(g), h.elementDecl(g, "ext", "EMPTY"), h.startParameterEntity(g, "%pe"), h.endExternalSubset(g), h.elementDecl(g, "inpe", "EMPTY"), h.endParameterEntity(g, "%pe"), h.elementDecl(g, "after", "EMPTY"));
  steps.push(call(g, "getElementDeclIsExternal", "(I)Z", [0]), call(g, "getElementDeclIsExternal", "(I)Z", [1]), call(g, "getElementDeclIsExternal", "(I)Z", [2]), call(g, "getElementDeclIsExternal", "(I)Z", [-1]));
  scenarios.push({ name: "Entities and notations: internal, external, unparsed, declared twice, read back; the external subset", steps });
}

scenarios.push({
  name: "The handler methods that do nothing, and getGrammarDescription",
  steps: [
    ...grammar("g"), ...xstr("x", "text"),
    call("g", "textDecl", `(${S}${S}${AUG})V`, ["1.0", "UTF-8", null]),
    call("g", "comment", `(${XS}${AUG})V`, [r("x"), null]),
    call("g", "processingInstruction", `(${S}${XS}${AUG})V`, [i("pi"), r("x"), null]),
    call("g", "startAttlist", `(${S}${AUG})V`, [i("e"), null]),
    call("g", "endAttlist", `(${AUG})V`, [null]),
    call("g", "startConditional", `(S${AUG})V`, [0, null]),
    call("g", "ignoredCharacters", `(${XS}${AUG})V`, [r("x"), null]),
    call("g", "endConditional", `(${AUG})V`, [null]),
    h.any("g"), h.empty("g"), h.endContentModel("g"),
    call("g", "getGrammarDescription", `()${GD}`, [], "gd"), same("gd", "gd"), call("gd", "getGrammarType", `()${S}`),
    get("g", "fElementDeclCount"), get("g", "fContentSpecCount"), call("g", "isImmutable", "()Z"),
    call("g", "initializeContentModelStack", "()V"), get("g", "fOpStack"), get("g", "fDepth"),
    get("g", "fOpStack", "ops"), elem("ops", 0), get("g", "fNodeIndexStack", "nis"), elem("nis", 0), get("g", "fPrevNodeIndexStack", "pis"), elem("pis", 0),
  ],
});

for (const s of scenarios) for (const st of s.steps) if ((st.new !== undefined || st.call !== undefined || st.static !== undefined) && st.args === undefined) st.args = [];

process.stdout.write(JSON.stringify(scenarios, null, 1) + "\n");
