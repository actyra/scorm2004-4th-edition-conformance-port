/**
 * Call scenarios for cp-xml.md section 6 entry 7 (#122): org.apache.xerces.impl.dtd's XMLDTDProcessor (the DTD
 * filter between the scanner and the grammar) and XMLDTDValidator (the document filter that finds or makes the
 * grammar, adds the declared defaults, normalizes and validates attributes and content). For oracle/call-oracle.js:
 *
 *   node --experimental-strip-types oracle/scenarios/xerces-dtd-processor.ts > oracle/scenarios/xerces-dtd-processor.json
 *   npm run oracle -- call oracle/scenarios/xerces-dtd-processor.json oracle/golden/xerces-dtd-processor.json
 *
 * The pipeline is the parser's: a component manager double (its features and properties by name) resets both
 * filters with a real XMLErrorReporter (XMLMessageFormatter for the XML domain, the xmlErrorHandler double, the
 * xmlLocator double as its locator), SymbolTable, ValidationManager and DTDDVFactoryImpl; the processor takes the
 * validator as its validator/dtd property, so they share the grammar bucket. The xniSink double is the document
 * handler, DTD handler and content model handler, and prints each event it is passed; with "err": true the
 * manager's feature and property names, each report and each event are compared in order. Every name the scanner
 * would pass as a symbol (element and attribute names, the attribute types and default types, which both
 * classes compare with XMLSymbols' constants by ==) is given as {"intern": ...}. System ids are absolute, so
 * XMLEntityManager.expandSystemId gives them back unchanged and no working folder reaches the record.
 *
 * Where the branches part:
 * - reset of each: no manager, each feature not recognized (the defaults), each property not recognized, of
 *   another class (the processor's validator property caught, the others thrown), null, and left out (the
 *   double's XNIException, which neither catches); a validating reset twice; the validator's with no datatype
 *   validator factory (init's printStackTrace: that scenario does not record System.err, as the port prints
 *   toString without the frames).
 * - The processor's events with a grammar of its own and without one (the active grammar immutable after endDTD),
 *   with handlers and with none; startDTD with no active grammar and with no bucket.
 * - Its checks with validation on: an element declared twice; an attribute declared twice, with the warning on
 *   and off; two ID attributes, two NOTATION attributes, an ID with a default (no default type, #FIXED, #REQUIRED,
 *   empty); the default of each type, valid and not; normalizeDefaultAttrValue over leading, inner and trailing
 *   spaces, a single trailing space (kept, as the original keeps it) and all spaces (length -1); a type twice in
 *   mixed content; ten unparsed entities and twelve NOTATION values with undeclared notations, past the
 *   Hashtables' first rehash, reported in Java's order; the grammar pool told of the grammar; the null names and
 *   arrays that are NullPointerExceptions; declarations after endDTD, whose tables are null.
 * - The validator: a document with no DTD (validation off, on, dynamic, with the schema feature, with a document
 *   source it hands the handler to); a validated document with EMPTY, ANY, mixed and children content, valid,
 *   invalid and incomplete, undeclared elements, character data, whitespace and CDATA in element content, and
 *   the root not the doctype's; attributes defaulted (namespaces on and off, a colon in the name), required and
 *   missing, undeclared, normalized (normalizeAttrValue over leading, inner and trailing spaces) and validated by
 *   each type, valid and not (validateDTDattribute's StringBuffer as a message argument), the IDREFs checked at
 *   the end of the root; a standalone document with whitespace in externally declared element content, an
 *   externally declared default, a value normalization changed, and entity references in attribute values
 *   (external, through an internal one, internal, character, undeclared, at the end, with no ";": substring's
 *   StringIndexOutOfBoundsException); startGeneralEntity's standalone check; the grammar pool's initial set
 *   (null: a NullPointerException), a grammar found in the bucket, one the pool gives, and none; doctypeDecl
 *   before startDocument; documents nested past 8 elements and past 32, and with more than 32 children by start
 *   tags and by character data; an endElement with no element open, on a fresh validator (FWK008) and after a
 *   validated document (ArrayIndexOutOfBoundsException); a NOTATION attribute with no enumeration, set through
 *   the grammar's protected setAttributeDecl.
 */
import type { Scenario, Step } from "./messages.ts";

const DTD = "org.apache.xerces.impl.dtd.";
const P = DTD + "XMLDTDProcessor";
const V = DTD + "XMLDTDValidator";
const G = DTD + "DTDGrammar";
const DESC = DTD + "XMLDTDDescription";
const AD = DTD + "XMLAttributeDecl";
const ER = "org.apache.xerces.impl.XMLErrorReporter";
const MF = "org.apache.xerces.impl.msg.XMLMessageFormatter";
const ST = "org.apache.xerces.util.SymbolTable";
const VM = "org.apache.xerces.impl.validation.ValidationManager";
const DVF = "org.apache.xerces.impl.dv.dtd.DTDDVFactoryImpl";
const XAI = "org.apache.xerces.util.XMLAttributesImpl";
const QN = "org.apache.xerces.xni.QName";
const XSTR = "org.apache.xerces.xni.XMLString";
const RIDI = "org.apache.xerces.util.XMLResourceIdentifierImpl";

const S = "Ljava/lang/String;";
const O = "Ljava/lang/Object;";
const AUG = "Lorg/apache/xerces/xni/Augmentations;";
const XS = "Lorg/apache/xerces/xni/XMLString;";
const RID = "Lorg/apache/xerces/xni/XMLResourceIdentifier;";
const QND = "Lorg/apache/xerces/xni/QName;";
const XAD = "Lorg/apache/xerces/xni/XMLAttributes;";
const LOC = "Lorg/apache/xerces/xni/XMLLocator;";
const MGRD = "Lorg/apache/xerces/xni/parser/XMLComponentManager;";

const XML = "http://www.w3.org/TR/1998/REC-xml-19980210";
const HANDLER = "http://apache.org/xml/properties/internal/error-handler";
const F_VALIDATION = "http://xml.org/sax/features/validation";
const F_SCHEMA = "http://apache.org/xml/features/validation/schema";
const F_DYNAMIC = "http://apache.org/xml/features/validation/dynamic";
const F_WARN = "http://apache.org/xml/features/validation/warn-on-duplicate-attdef";
const F_NAMESPACES = "http://xml.org/sax/features/namespaces";
const P_ST = "http://apache.org/xml/properties/internal/symbol-table";
const P_ER = "http://apache.org/xml/properties/internal/error-reporter";
const P_GP = "http://apache.org/xml/properties/internal/grammar-pool";
const P_DTDV = "http://apache.org/xml/properties/internal/validator/dtd";
const P_VM = "http://apache.org/xml/properties/internal/validation-manager";
const P_DVF = "http://apache.org/xml/properties/internal/datatype-validator-factory";
const SYS = "http://example.com/doc.dtd";

const SEQ = 1;
const CHOICE = 0;
const OPT = 2;
const STAR = 3;
const PLUS = 4;

type Ref = { ref: string };
type Feature = boolean | "xce";
type Property = Ref | null | "xce";
const r = (ref: string): Ref => ({ ref });
const i = (text: string): { intern: string } => ({ intern: text });
const part = (p: string | null): { intern: string } | null => (p === null ? null : i(p));
const call = (ref: string, method: string, desc: string, args: unknown[] = [], as?: string): Step =>
  as === undefined ? { call: ref, method, desc, args } : { call: ref, method, desc, args, as };
const get = (ref: string, field: string, as?: string): Step => (as === undefined ? { get: ref, field } : { get: ref, field, as });
const set = (ref: string, field: string, value: unknown): Step => ({ set: ref, field, value });
const same = (a: string, b: string): Step => ({ same: [a, b] });
const str = (ref: string): Step => call(ref, "toString", `()${S}`);
const codes = (s: string): number[] => [...s].map((c) => c.charCodeAt(0));

let serial = 0;
const fresh = (p: string): string => `${p}${serial++}`;

const xstr = (as: string, text: string): Step[] => [{ new: XSTR, desc: "()V", args: [], as }, call(as, "setValues", "([CII)V", [codes(text), 0, text.length])];
const qn = (as: string, prefix: string | null, local: string | null, raw: string | null, uri: string | null = null): Step => ({
  new: QN,
  desc: `(${S}${S}${S}${S})V`,
  args: [part(prefix), part(local), part(raw), part(uri)],
  as,
});
const rid = (as: string, pub: string | null, lit: string | null, base: string | null, exp: string | null): Step => ({
  new: RIDI,
  desc: `(${S}${S}${S}${S})V`,
  args: [pub, lit, base, exp],
  as,
});

// ---- The pipeline -------------------------------------------------------------------------------------

/** The error reporter "er" (formatter, handler double, locator double "loc"), and "st", "vm", "dv", the sink "k". */
const parts: Step[] = [
  { new: ER, desc: "()V", args: [], as: "er" },
  { double: "xmlErrorHandler", as: "h" },
  { new: MF, desc: "()V", args: [], as: "mf" },
  call("er", "putMessageFormatter", `(${S}Lorg/apache/xerces/util/MessageFormatter;)V`, [XML, r("mf")]),
  call("er", "setProperty", `(${S}${O})V`, [HANDLER, r("h")]),
  { double: "xmlLocator", as: "loc" },
  call("er", "setDocumentLocator", `(${LOC})V`, [r("loc")]),
  { new: ST, desc: "()V", args: [], as: "st" },
  { new: VM, desc: "()V", args: [], as: "vm" },
  { new: DVF, desc: "()V", args: [], as: "dv" },
  { double: "xniSink", as: "k" },
];

interface Opts {
  validation?: Feature;
  schema?: Feature;
  dynamic?: Feature;
  warn?: Feature;
  namespaces?: Feature;
  pool?: Property;
  validator?: Property;
}
/** A component manager double "as" for both filters: every name the two resets ask for is listed. */
const manager = (as: string, o: Opts = {}, props: Record<string, Property> = {}): Step => ({
  double: "xmlComponentManager",
  as,
  features: {
    [F_VALIDATION]: o.validation ?? true,
    [F_SCHEMA]: o.schema ?? "xce",
    [F_DYNAMIC]: o.dynamic ?? false,
    [F_WARN]: o.warn ?? true,
    [F_NAMESPACES]: o.namespaces ?? true,
  },
  properties: {
    [P_ER]: r("er"),
    [P_ST]: r("st"),
    [P_GP]: o.pool ?? null,
    [P_DTDV]: o.validator ?? r("v"),
    [P_VM]: r("vm"),
    [P_DVF]: r("dv"),
    ...props,
  },
});
const resetP = (p: string, m: string | null): Step => call(p, "reset", `(${MGRD})V`, [m === null ? null : r(m)]);
const resetV = (v: string, m: string | null): Step => call(v, "reset", `(${MGRD})V`, [m === null ? null : r(m)]);
/** Validator "v" and processor "p", reset by manager "m", the sink as every handler. */
const pipeline = (o: Opts = {}, sink = true): Step[] => [
  { new: V, desc: "()V", args: [], as: "v" },
  { new: P, desc: "()V", args: [], as: "p" },
  manager("m", o),
  resetV("v", "m"),
  resetP("p", "m"),
  ...(sink
    ? [
        call("v", "setDocumentHandler", "(Lorg/apache/xerces/xni/XMLDocumentHandler;)V", [r("k")]),
        call("p", "setDTDHandler", "(Lorg/apache/xerces/xni/XMLDTDHandler;)V", [r("k")]),
        call("p", "setDTDContentModelHandler", "(Lorg/apache/xerces/xni/XMLDTDContentModelHandler;)V", [r("k")]),
      ]
    : []),
];

// ---- The validator's document events -------------------------------------------------------------------

const startDocument = (v = "v"): Step => call(v, "startDocument", `(${LOC}${S}${AUG})V`, [r("loc"), "UTF-8", null]);
const xmlDecl = (standalone: string | null, v = "v"): Step => call(v, "xmlDecl", `(${S}${S}${S}${AUG})V`, ["1.0", "UTF-8", standalone, null]);
const doctypeDecl = (root: string, sys: string | null = SYS, v = "v"): Step => call(v, "doctypeDecl", `(${S}${S}${S}${AUG})V`, [i(root), null, sys, null]);
type Att = [raw: string, type: string, value: string | null];
/** An XMLAttributes as the scanner leaves it: each attribute added with its type and value, then specified. */
const attrs = (as: string, list: Att[]): Step[] => {
  const steps: Step[] = [{ new: XAI, desc: "()V", args: [], as }];
  list.forEach(([raw, type, value], n) => {
    const colon = raw.indexOf(":");
    const q = `${as}q${n}`;
    steps.push(qn(q, colon < 0 ? null : raw.slice(0, colon), colon < 0 ? raw : raw.slice(colon + 1), raw));
    steps.push(call(as, "addAttribute", `(${QND}${S}${S})I`, [r(q), i(type), value]));
    steps.push(call(as, "setSpecified", "(IZ)V", [n, true]));
  });
  return steps;
};
/**
 * The first n attributes of an XMLAttributes after the validator has had it: the count, then each one's prefix,
 * local part and uri (getName into a QName) and its type (the Attribute's field: the port's XMLAttributesImpl
 * translates no getType).
 */
const inspect = (a: string, n: number): Step[] => [
  call(a, "getLength", "()I"),
  get(a, "fAttributes", a + "arr"),
  ...Array.from({ length: n }, (_, k): Step[] => [
    qn(`${a}n${k}`, null, null, null),
    call(a, "getName", `(I${QND})V`, [k, r(`${a}n${k}`)]),
    get(`${a}n${k}`, "prefix"),
    get(`${a}n${k}`, "localpart"),
    get(`${a}n${k}`, "uri"),
    { element: a + "arr", index: k, as: `${a}at${k}` },
    get(`${a}at${k}`, "type"),
  ]).flat(),
];
const start = (name: string, list: Att[] = [], v = "v", look = 0): Step[] => {
  const q = fresh("sq");
  const a = fresh("sa");
  return [qn(q, null, name, name), ...attrs(a, list), call(v, "startElement", `(${QND}${XAD}${AUG})V`, [r(q), r(a), null]), ...inspect(a, look)];
};
const empty = (name: string, list: Att[] = [], v = "v", look = 0): Step[] => {
  const q = fresh("eq");
  const a = fresh("ea");
  return [qn(q, null, name, name), ...attrs(a, list), call(v, "emptyElement", `(${QND}${XAD}${AUG})V`, [r(q), r(a), null]), ...inspect(a, look)];
};
const end = (name: string, v = "v"): Step[] => {
  const q = fresh("nq");
  return [qn(q, null, name, name), call(v, "endElement", `(${QND}${AUG})V`, [r(q), null])];
};
const text = (s: string, v = "v"): Step[] => {
  const x = fresh("tx");
  return [...xstr(x, s), call(v, "characters", `(${XS}${AUG})V`, [r(x), null])];
};
const startCDATA = (v = "v"): Step => call(v, "startCDATA", `(${AUG})V`, [null]);
const endCDATA = (v = "v"): Step => call(v, "endCDATA", `(${AUG})V`, [null]);
const endDocument = (v = "v"): Step => call(v, "endDocument", `(${AUG})V`, [null]);
const generalEntity = (name: string, v = "v"): Step[] => {
  const id = fresh("gid");
  return [
    rid(id, null, "ent.xml", "file:///C:/pkg/", "file:///C:/pkg/ent.xml"),
    call(v, "startGeneralEntity", `(${S}${RID}${S}${AUG})V`, [i(name), r(id), "UTF-8", null]),
    call(v, "textDecl", `(${S}${S}${AUG})V`, ["1.0", "UTF-8", null]),
    call(v, "endGeneralEntity", `(${S}${AUG})V`, [i(name), null]),
  ];
};
/** Every forwarding event of the validator, in one document with no DTD. */
const forwards = (v = "v"): Step[] => [
  startDocument(v),
  xmlDecl(null, v),
  call(v, "startPrefixMapping", `(${S}${S}${AUG})V`, [i("x"), "urn:x", null]),
  ...start("root", [["a", "CDATA", "1"]], v),
  ...text("some text", v),
  ...xstr("iw" + v, "  "),
  call(v, "ignorableWhitespace", `(${XS}${AUG})V`, [r("iw" + v), null]),
  ...xstr("cm" + v, " a comment "),
  call(v, "comment", `(${XS}${AUG})V`, [r("cm" + v), null]),
  call(v, "processingInstruction", `(${S}${XS}${AUG})V`, [i("pi"), r("cm" + v), null]),
  startCDATA(v),
  ...text("<b>", v),
  endCDATA(v),
  ...generalEntity("ent", v),
  ...empty("child", [], v),
  call(v, "endPrefixMapping", `(${S}${AUG})V`, [i("x"), null]),
  ...end("root", v),
  endDocument(v),
];

// ---- The processor's DTD events ------------------------------------------------------------------------

const startDTD = (p = "p"): Step => call(p, "startDTD", `(${LOC}${AUG})V`, [r("loc"), null]);
const endDTD = (p = "p"): Step => call(p, "endDTD", `(${AUG})V`, [null]);
const elementDecl = (name: string, model: string, p = "p"): Step => call(p, "elementDecl", `(${S}${S}${AUG})V`, [i(name), model, null]);
const cm = {
  start: (name: string, p = "p"): Step => call(p, "startContentModel", `(${S}${AUG})V`, [i(name), null]),
  any: (p = "p"): Step => call(p, "any", `(${AUG})V`, [null]),
  empty: (p = "p"): Step => call(p, "empty", `(${AUG})V`, [null]),
  group: (p = "p"): Step => call(p, "startGroup", `(${AUG})V`, [null]),
  pcdata: (p = "p"): Step => call(p, "pcdata", `(${AUG})V`, [null]),
  element: (name: string, p = "p"): Step => call(p, "element", `(${S}${AUG})V`, [i(name), null]),
  separator: (s: number, p = "p"): Step => call(p, "separator", `(S${AUG})V`, [s, null]),
  occurrence: (s: number, p = "p"): Step => call(p, "occurrence", `(S${AUG})V`, [s, null]),
  endGroup: (p = "p"): Step => call(p, "endGroup", `(${AUG})V`, [null]),
  end: (p = "p"): Step => call(p, "endContentModel", `(${AUG})V`, [null]),
};
const emptyModel = (name: string, p = "p"): Step[] => [cm.start(name, p), cm.empty(p), cm.end(p), elementDecl(name, "EMPTY", p)];
const anyModel = (name: string, p = "p"): Step[] => [cm.start(name, p), cm.any(p), cm.end(p), elementDecl(name, "ANY", p)];
/** (#PCDATA|a|b)*, or (#PCDATA) with no names. */
const mixedModel = (name: string, kids: string[], p = "p"): Step[] => [
  cm.start(name, p),
  cm.group(p),
  cm.pcdata(p),
  ...kids.flatMap((kid) => [cm.separator(CHOICE, p), cm.element(kid, p)]),
  cm.endGroup(p),
  ...(kids.length > 0 ? [cm.occurrence(STAR, p)] : []),
  cm.end(p),
  elementDecl(name, kids.length > 0 ? `(#PCDATA|${kids.join("|")})*` : "(#PCDATA)", p),
];
/** (a, b+, c?) and so on: each child with its occurrence, or none. */
const seqModel = (name: string, kids: [string, number | null][], groupOcc: number | null = null, p = "p"): Step[] => {
  const sign = (o: number | null): string => (o === OPT ? "?" : o === STAR ? "*" : o === PLUS ? "+" : "");
  return [
    cm.start(name, p),
    cm.group(p),
    ...kids.flatMap(([kid, occ], n) => [...(n > 0 ? [cm.separator(SEQ, p)] : []), cm.element(kid, p), ...(occ === null ? [] : [cm.occurrence(occ, p)])]),
    cm.endGroup(p),
    ...(groupOcc === null ? [] : [cm.occurrence(groupOcc, p)]),
    cm.end(p),
    elementDecl(name, `(${kids.map(([kid, occ]) => kid + sign(occ)).join(",")})${sign(groupOcc)}`, p),
  ];
};
/**
 * An attribute declaration: the type, the default type and each enumerated name as the scanner's symbols, the default value (and the same
 * text as the non-normalized value) or none; after the call the default's XMLString is read back, since the
 * processor normalizes it in place.
 */
const attributeDecl = (el: string | null, name: string | null, type: string, en: (string | null)[] | null, def: string | null, value: string | null, p = "p"): Step[] => {
  const dv = fresh("dv");
  const raw = fresh("raw");
  return [
    ...(value === null ? [] : [...xstr(dv, value), ...xstr(raw, value)]),
    call(p, "attributeDecl", `(${S}${S}${S}[${S}${S}${XS}${XS}${AUG})V`, [part(el), part(name), i(type), en === null ? null : en.map(part), part(def), value === null ? null : r(dv), value === null ? null : r(raw), null]),
    ...(value === null ? [] : [str(dv), get(dv, "length"), get(dv, "offset")]),
  ];
};
const attlist = (el: string, decls: [name: string, type: string, en: string[] | null, def: string | null, value: string | null][], p = "p"): Step[] => [
  call(p, "startAttlist", `(${S}${AUG})V`, [i(el), null]),
  ...decls.flatMap(([name, type, en, def, value]) => attributeDecl(el, name, type, en, def, value, p)),
  call(p, "endAttlist", `(${AUG})V`, [null]),
];
const internalEntity = (name: string, value: string, p = "p"): Step[] => {
  const t = fresh("ie");
  return [...xstr(t, value), call(p, "internalEntityDecl", `(${S}${XS}${XS}${AUG})V`, [i(name), r(t), r(t), null])];
};
const externalEntity = (name: string, p = "p"): Step[] => {
  const id = fresh("xid");
  return [rid(id, null, name + ".xml", "file:///C:/pkg/", `file:///C:/pkg/${name}.xml`), call(p, "externalEntityDecl", `(${S}${RID}${AUG})V`, [i(name), r(id), null])];
};
const unparsedEntity = (name: string | null, notation: string | null, p = "p"): Step[] => {
  const id = fresh("uid");
  return [rid(id, null, "pic.gif", "file:///C:/pkg/", "file:///C:/pkg/pic.gif"), call(p, "unparsedEntityDecl", `(${S}${RID}${S}${AUG})V`, [part(name), r(id), part(notation), null])];
};
const notationDecl = (name: string, p = "p"): Step[] => {
  const id = fresh("nid");
  return [rid(id, null, name, "file:///C:/pkg/", `file:///C:/pkg/${name}`), call(p, "notationDecl", `(${S}${RID}${AUG})V`, [i(name), r(id), null])];
};
const startExternalSubset = (p = "p"): Step[] => {
  const id = fresh("esid");
  return [rid(id, null, SYS, "file:///C:/pkg/imsmanifest.xml", SYS), call(p, "startExternalSubset", `(${RID}${AUG})V`, [r(id), null])];
};
const endExternalSubset = (p = "p"): Step => call(p, "endExternalSubset", `(${AUG})V`, [null]);
/** Every other DTD event of the processor once: comment, PI, text declaration, parameter entity, conditional sections. */
const dtdOthers = (p = "p"): Step[] => {
  const c = fresh("dc");
  const pe = fresh("peid");
  return [
    ...xstr(c, " in the DTD "),
    call(p, "comment", `(${XS}${AUG})V`, [r(c), null]),
    call(p, "processingInstruction", `(${S}${XS}${AUG})V`, [i("dtdpi"), r(c), null]),
    call(p, "textDecl", `(${S}${S}${AUG})V`, ["1.0", "UTF-8", null]),
    rid(pe, null, "pe.ent", "file:///C:/pkg/", "file:///C:/pkg/pe.ent"),
    call(p, "startParameterEntity", `(${S}${RID}${S}${AUG})V`, [i("%pe"), r(pe), "UTF-8", null]),
    call(p, "endParameterEntity", `(${S}${AUG})V`, [i("%pe"), null]),
    call(p, "startConditional", `(S${AUG})V`, [1, null]),
    get(p, "fInDTDIgnore"),
    call(p, "ignoredCharacters", `(${XS}${AUG})V`, [r(c), null]),
    call(p, "endConditional", `(${AUG})V`, [null]),
    get(p, "fInDTDIgnore"),
    call(p, "startConditional", `(S${AUG})V`, [0, null]),
    get(p, "fInDTDIgnore"),
    call(p, "endConditional", `(${AUG})V`, [null]),
  ];
};
/** The document's start, its doctype declaration for root, and the DTD's start: validator then processor. */
const prolog = (root: string, standalone: string | null = null): Step[] => [startDocument(), xmlDecl(standalone), doctypeDecl(root), startDTD()];

/** A grammar "as" whose description matches what doctypeDecl builds for root doc and SYS. */
const matching = (as: string): Step[] => [
  { new: DESC, desc: `(${S}${S}${S}${S}${S})V`, args: [null, SYS, "file:///C:/pkg/imsmanifest.xml", SYS, i("doc")], as: as + "d" },
  { new: G, desc: "(Lorg/apache/xerces/util/SymbolTable;Lorg/apache/xerces/impl/dtd/XMLDTDDescription;)V", args: [r("st"), r(as + "d")], as },
];

const scenarios: Scenario[] = [];

// ---- The members that do not depend on a reset ----------------------------------------------------------

scenarios.push({
  name: "XMLDTDProcessor and XMLDTDValidator: the recognized features and properties (copies), and the setters that do nothing",
  steps: [
    { new: P, desc: "()V", args: [], as: "p" },
    { new: V, desc: "()V", args: [], as: "v" },
    ...["p", "v"].flatMap((c): Step[] => [
      call(c, "getRecognizedFeatures", `()[${S}`, [], c + "f1"),
      call(c, "getRecognizedFeatures", `()[${S}`, [], c + "f2"),
      same(c + "f1", c + "f2"),
      call(c, "getRecognizedProperties", `()[${S}`, [], c + "p1"),
      call(c, "getRecognizedProperties", `()[${S}`, [], c + "p2"),
      same(c + "p1", c + "p2"),
      call(c, "setFeature", `(${S}Z)V`, [F_VALIDATION, true]),
      call(c, "setFeature", `(${S}Z)V`, [null, false]),
      call(c, "setProperty", `(${S}${O})V`, [P_ST, null]),
      call(c, "setProperty", `(${S}${O})V`, [null, "x"]),
    ]),
    call("v", "getGrammarBucket", "()Lorg/apache/xerces/impl/dtd/DTDGrammarBucket;", [], "b1"),
    call("v", "getGrammarBucket", "()Lorg/apache/xerces/impl/dtd/DTDGrammarBucket;", [], "b2"),
    same("b1", "b2"),
    get("v", "fElementDepth"),
    get("v", "fCurrentElementIndex"),
    get("v", "fCurrentContentSpecType"),
    get("p", "fInDTDIgnore"),
  ],
});

// ---- reset ---------------------------------------------------------------------------------------------

const pFields = (p = "p"): Step[] => [
  get(p, "fValidation"),
  get(p, "fDTDValidation"),
  get(p, "fWarnDuplicateAttdef"),
  get(p, "fGrammarPool"),
  get(p, "fValidator"),
  get(p, "fGrammarBucket"),
  get(p, "fDTDGrammar"),
  get(p, "fInDTDIgnore"),
];
scenarios.push({
  name: "XMLDTDProcessor.reset: no manager, the defaults, each property's answers, a validating reset twice",
  err: true,
  steps: [
    ...parts,
    { new: V, desc: "()V", args: [], as: "v" },
    { new: P, desc: "()V", args: [], as: "p" },
    { double: "xmlGrammarPool", initial: [], retrieves: null, as: "pool" },
    resetP("p", null),
    // Every feature not recognized: validation false, DTD validation true, no warning; pool and validator too.
    { double: "xmlComponentManager", as: "m1", features: { [F_VALIDATION]: "xce", [F_SCHEMA]: "xce", [F_WARN]: "xce" }, properties: { [P_ER]: r("er"), [P_ST]: r("st"), [P_GP]: "xce", [P_DTDV]: "xce" } },
    resetP("p", "m1"),
    ...pFields(),
    // The validator property of another class: the ClassCastException is caught; the pool kept.
    { double: "xmlComponentManager", as: "m2", features: { [F_VALIDATION]: true, [F_SCHEMA]: true, [F_WARN]: true }, properties: { [P_ER]: r("er"), [P_ST]: r("st"), [P_GP]: r("pool"), [P_DTDV]: r("st") } },
    resetP("p", "m2"),
    ...pFields(),
    // A validator: its grammar bucket is the processor's.
    { double: "xmlComponentManager", as: "m3", features: { [F_VALIDATION]: true, [F_SCHEMA]: false, [F_WARN]: false }, properties: { [P_ER]: r("er"), [P_ST]: r("st"), [P_GP]: null, [P_DTDV]: r("v") } },
    resetP("p", "m3"),
    ...pFields(),
    get("p", "fGrammarBucket", "pb"),
    call("v", "getGrammarBucket", "()Lorg/apache/xerces/impl/dtd/DTDGrammarBucket;", [], "vb"),
    same("pb", "vb"),
    resetP("p", "m3"),
    get("p", "fValidation"),
    // What reset does not catch: the error reporter and symbol table not recognized or of another class, the
    // pool of another class, the validator left out (the double's XNIException).
    ...(
      [
        ["m4", { [P_ER]: "xce" }],
        ["m5", { [P_ER]: r("st") }],
        ["m6", { [P_ER]: r("er"), [P_ST]: "xce" }],
        ["m7", { [P_ER]: r("er"), [P_ST]: r("er") }],
        ["m8", { [P_ER]: r("er"), [P_ST]: r("st"), [P_GP]: r("st") }],
        ["m9", { [P_ER]: r("er"), [P_ST]: r("st"), [P_GP]: null }],
        ["m10", { [P_ER]: null, [P_ST]: null, [P_GP]: null, [P_DTDV]: null }],
      ] as [string, Record<string, Property>][]
    ).flatMap(([m, props]): Step[] => [{ double: "xmlComponentManager", as: m, features: { [F_VALIDATION]: false, [F_SCHEMA]: false, [F_WARN]: false }, properties: props }, resetP("p", m), ...pFields()]),
  ],
});

const vFields = (v = "v"): Step[] => [
  get(v, "fNamespaces"),
  get(v, "fValidation"),
  get(v, "fDTDValidation"),
  get(v, "fDynamicValidation"),
  get(v, "fWarnDuplicateAttdef"),
  get(v, "fGrammarPool"),
  get(v, "fValidationManager"),
  get(v, "fDatatypeValidatorFactory"),
  get(v, "fElementDepth"),
  get(v, "fCurrentElementIndex"),
  get(v, "fCurrentContentSpecType"),
  get(v, "fValID"),
  get(v, "fValNOTATION"),
];
scenarios.push({
  name: "XMLDTDValidator.reset: no manager, the defaults, validation on, each property's answers",
  err: true,
  steps: [
    ...parts,
    { new: V, desc: "()V", args: [], as: "v" },
    { double: "xmlGrammarPool", initial: [], retrieves: null, as: "pool" },
    resetV("v", null),
    ...vFields(),
    {
      double: "xmlComponentManager",
      as: "m1",
      features: { [F_NAMESPACES]: "xce", [F_VALIDATION]: "xce", [F_SCHEMA]: "xce", [F_DYNAMIC]: "xce", [F_WARN]: "xce" },
      properties: { [P_VM]: r("vm"), [P_ER]: r("er"), [P_ST]: r("st"), [P_GP]: "xce", [P_DVF]: r("dv") },
    },
    resetV("v", "m1"),
    ...vFields(),
    {
      double: "xmlComponentManager",
      as: "m2",
      features: { [F_NAMESPACES]: false, [F_VALIDATION]: true, [F_SCHEMA]: true, [F_DYNAMIC]: true, [F_WARN]: true },
      properties: { [P_VM]: r("vm"), [P_ER]: r("er"), [P_ST]: r("st"), [P_GP]: r("pool"), [P_DVF]: r("dv") },
    },
    resetV("v", "m2"),
    ...vFields(),
    get("v", "fValidationManager", "gotVm"),
    same("gotVm", "vm"),
    ...(
      [
        ["m3", { [P_VM]: "xce" }],
        ["m4", { [P_VM]: r("st") }],
        ["m5", { [P_VM]: null }],
        ["m6", { [P_VM]: r("vm"), [P_ER]: r("st") }],
        ["m7", { [P_VM]: r("vm"), [P_ER]: r("er"), [P_ST]: r("er") }],
        ["m8", { [P_VM]: r("vm"), [P_ER]: r("er"), [P_ST]: r("st"), [P_GP]: r("st") }],
        ["m9", { [P_VM]: r("vm"), [P_ER]: r("er"), [P_ST]: r("st"), [P_GP]: null, [P_DVF]: r("st") }],
        ["m10", { [P_VM]: r("vm"), [P_ER]: r("er"), [P_ST]: r("st"), [P_GP]: null }],
        ["m11", { [P_VM]: r("vm"), [P_ER]: null, [P_ST]: null, [P_GP]: null, [P_DVF]: null }],
      ] as [string, Record<string, Property>][]
    ).flatMap(([m, props]): Step[] => [
      { double: "xmlComponentManager", as: m, features: { [F_NAMESPACES]: true, [F_VALIDATION]: false, [F_SCHEMA]: false, [F_DYNAMIC]: false, [F_WARN]: false }, properties: props },
      resetV("v", m),
      ...vFields(),
    ]),
  ],
});

// init's catch prints the exception with printStackTrace(System.err): Java's frames are not modeled, so this
// scenario does not record System.err (header).
scenarios.push({
  name: "XMLDTDValidator.reset with validation on and no datatype validator factory: init's NullPointerException caught",
  steps: [
    ...parts,
    { new: V, desc: "()V", args: [], as: "v" },
    {
      double: "xmlComponentManager",
      as: "m",
      features: { [F_NAMESPACES]: true, [F_VALIDATION]: true, [F_SCHEMA]: "xce", [F_DYNAMIC]: false, [F_WARN]: false },
      properties: { [P_VM]: r("vm"), [P_ER]: r("er"), [P_ST]: r("st"), [P_GP]: null, [P_DVF]: null },
    },
    resetV("v", "m"),
    ...vFields(),
    get("v", "fValIDRef"),
    get("v", "fValENTITY"),
  ],
});

// ---- A document with no DTD ----------------------------------------------------------------------------

scenarios.push({
  name: "XMLDTDValidator with no DTD and no validation: every event passed on, with a handler and with none",
  err: true,
  steps: [
    ...parts,
    ...pipeline({ validation: false }),
    ...forwards("v"),
    call("v", "getGrammarBucket", "()Lorg/apache/xerces/impl/dtd/DTDGrammarBucket;", [], "b"),
    xmlDecl("yes"),
    call("b", "getStandalone", "()Z"),
    xmlDecl("no"),
    call("b", "getStandalone", "()Z"),
    xmlDecl(null),
    call("b", "getStandalone", "()Z"),
    call("vm", "isGrammarFound", "()Z"),
    // The same events with no document handler: nothing is passed on.
    { new: V, desc: "()V", args: [], as: "v2" },
    resetV("v2", "m"),
    ...forwards("v2"),
    get("v2", "fElementDepth"),
  ],
});

scenarios.push({
  name: "XMLDTDValidator with no DTD and validation on: the grammar not found (reported once), dynamic validation and the schema feature (with a doctype and without), a document source",
  err: true,
  steps: [
    ...parts,
    ...pipeline({ validation: true }),
    startDocument(),
    ...start("root"),
    ...start("child", [["a", "CDATA", "1"]]),
    ...end("child"),
    ...empty("child"),
    ...end("root"),
    get("v", "fSkipValidation"),
    resetV("v", "m"),
    startDocument(),
    doctypeDecl("root"),
    ...start("root"),
    ...end("root"),
    resetV("v", "m"),
    startDocument(),
    ...start("root"),
    ...end("root"),
    get("v", "fPerformValidation"),
    call("vm", "isGrammarFound", "()Z"),
    // Dynamic validation and no doctype: nothing validated.
    { new: V, desc: "()V", args: [], as: "v2" },
    manager("m2", { validation: true, dynamic: true }),
    resetV("v2", "m2"),
    call("v2", "setDocumentHandler", "(Lorg/apache/xerces/xni/XMLDocumentHandler;)V", [r("k")]),
    startDocument("v2"),
    ...start("root", [], "v2"),
    ...end("root", "v2"),
    get("v2", "fPerformValidation"),
    // The schema feature on (no DTD validation) and no doctype: nothing validated.
    { new: V, desc: "()V", args: [], as: "v3" },
    manager("m3", { validation: true, schema: true }),
    resetV("v3", "m3"),
    startDocument("v3"),
    ...start("root", [], "v3"),
    ...end("root", "v3"),
    get("v3", "fPerformValidation"),
    // Dynamic validation, and the schema feature, with a doctype: validated (the root is not declared).
    ...([["v6", "m6", { validation: true, dynamic: true }], ["v7", "m7", { validation: true, schema: true }]] as [string, string, Opts][]).flatMap(([vv, mm, o]): Step[] => [
      { new: V, desc: "()V", args: [], as: vv },
      manager(mm, o),
      resetV(vv, mm),
      startDocument(vv),
      doctypeDecl("root", SYS, vv),
      ...start("root", [], vv),
      ...end("root", vv),
      get(vv, "fPerformValidation"),
    ]),
    // A document source: the validator gives it its own handler and drops out (emptyElement ends nothing).
    { new: V, desc: "()V", args: [], as: "v4" },
    resetV("v4", "m"),
    call("v4", "setDocumentHandler", "(Lorg/apache/xerces/xni/XMLDocumentHandler;)V", [r("k")]),
    { double: "xmlDocumentSource", as: "ds" },
    call("v4", "setDocumentSource", "(Lorg/apache/xerces/xni/parser/XMLDocumentSource;)V", [r("ds")]),
    startDocument("v4"),
    ...empty("root", [], "v4"),
    ...start("next", [], "v4"),
    get("v4", "fElementDepth"),
    { new: V, desc: "()V", args: [], as: "v5" },
    resetV("v5", "m"),
    call("v5", "setDocumentSource", "(Lorg/apache/xerces/xni/parser/XMLDocumentSource;)V", [r("ds")]),
    startDocument("v5"),
    ...start("root", [], "v5"),
  ],
});

// ---- A validated document: content -------------------------------------------------------------------

/** doc (head, body+), head EMPTY, body (#PCDATA|em|em)* (em twice), em ANY, note (#PCDATA), head declared twice. */
const contentDTD = (): Step[] => [
  ...seqModel("doc", [["head", null], ["body", PLUS]]),
  ...emptyModel("head"),
  ...mixedModel("body", ["em", "em"]),
  ...anyModel("em"),
  ...mixedModel("note", []),
  ...emptyModel("head"),
  // A children model whose element names repeat: the processor checks only mixed content.
  ...seqModel("pair", [["em", null], ["em", null]]),
  endDTD(),
];
scenarios.push({
  name: "A validated document: EMPTY, ANY, mixed and children content, valid and not, character data, whitespace and CDATA in element content",
  err: true,
  steps: [
    ...parts,
    ...pipeline(),
    ...prolog("doc"),
    ...contentDTD(),
    ...start("doc"),
    ...text("\n  "),
    ...empty("head"),
    ...start("head"),
    ...text("x"),
    ...end("head"),
    ...text("  "),
    ...start("body"),
    ...text("some "),
    ...start("em"),
    ...start("note"),
    ...text("deep"),
    ...end("note"),
    ...end("em"),
    ...start("strong"),
    ...end("strong"),
    ...end("body"),
    ...text("stray"),
    startCDATA(),
    ...text(" "),
    endCDATA(),
    ...start("pair"),
    ...empty("em"),
    ...empty("em"),
    ...end("pair"),
    ...end("doc"),
    endDocument(),
    get("v", "fElementDepth"),
    get("v", "fElementChildrenLength"),
  ],
});

scenarios.push({
  name: "A validated document: children content incomplete, the root element not the doctype's, a validated document with no handler",
  err: true,
  steps: [
    ...parts,
    ...pipeline(),
    ...prolog("doc"),
    ...contentDTD(),
    ...start("doc"),
    ...empty("head"),
    ...end("doc"),
    // A second document through the same filters: the root is not the doctype's, and is not declared.
    resetV("v", "m"),
    resetP("p", "m"),
    ...prolog("doc"),
    ...contentDTD(),
    ...start("other"),
    ...start("head"),
    ...end("head"),
    ...end("other"),
    // A validated document with no document handler.
    { new: V, desc: "()V", args: [], as: "v2" },
    { new: P, desc: "()V", args: [], as: "p2" },
    manager("m2", { validator: r("v2") }),
    resetV("v2", "m2"),
    resetP("p2", "m2"),
    startDocument("v2"),
    doctypeDecl("doc", SYS, "v2"),
    startDTD("p2"),
    ...seqModel("doc", [["head", null]], null, "p2"),
    ...emptyModel("head", "p2"),
    endDTD("p2"),
    ...start("doc", [], "v2"),
    ...text("  ", "v2"),
    ...empty("head", [], "v2"),
    ...end("doc", "v2"),
    // A DTD read without validation: a CDATA section in element content counts nothing.
    { new: V, desc: "()V", args: [], as: "v3" },
    { new: P, desc: "()V", args: [], as: "p3" },
    manager("m3", { validation: false, validator: r("v3") }),
    resetV("v3", "m3"),
    resetP("p3", "m3"),
    startDocument("v3"),
    doctypeDecl("doc", SYS, "v3"),
    startDTD("p3"),
    ...seqModel("doc", [["head", null]], null, "p3"),
    ...emptyModel("head", "p3"),
    endDTD("p3"),
    ...start("doc", [], "v3"),
    startCDATA("v3"),
    endCDATA("v3"),
    get("v3", "fElementChildrenLength"),
    ...end("doc", "v3"),
  ],
});

// ---- A validated document: attributes ----------------------------------------------------------------

const attributeDTD = (p = "p"): Step[] => [
  ...anyModel("doc", p),
  ...attlist("doc", [
    ["req", "CDATA", null, "#REQUIRED", null],
    ["dflt", "CDATA", null, null, "d v"],
    ["x:pre", "CDATA", null, null, "p"],
    ["plain", "CDATA", null, "#IMPLIED", null],
  ], p),
  ...anyModel("e", p),
  ...attlist("e", [
    ["fix", "CDATA", null, "#FIXED", "f"],
    ["tok", "NMTOKEN", null, "#IMPLIED", null],
    ["toks", "NMTOKENS", null, "#IMPLIED", null],
    ["id", "ID", null, "#IMPLIED", null],
    ["ref", "IDREF", null, "#IMPLIED", null],
    ["refs", "IDREFS", null, "#IMPLIED", null],
    ["ent", "ENTITY", null, "#IMPLIED", null],
    ["ents", "ENTITIES", null, "#IMPLIED", null],
    ["color", "ENUMERATION", ["red", "green"], null, "red"],
    ["not", "NOTATION", ["n1", "n2"], "#IMPLIED", null],
  ], p),
  // An element declared only by its attribute list.
  ...attlist("onlyatt", [["a", "CDATA", null, "#IMPLIED", null]], p),
  ...notationDecl("n1", p),
  ...notationDecl("n2", p),
  ...unparsedEntity("pic", "n1", p),
  endDTD(p),
];
/**
 * A NOTATION attribute "bare" on e with no enumeration, set through the grammar's protected setAttributeDecl
 * (DTDGrammar.attributeDecl throws before it stores one): e is element 1 and the decl the 16th, the indices
 * getElementDeclIndex and createAttributeDecl give, recorded. A value of it is not in a list it has none of.
 */
const bareNotation: Step[] = [
  get("v", "fDTDGrammar", "g"),
  call("g", "getElementDeclIndex", `(${S})I`, [i("e")]),
  { new: AD, desc: "()V", args: [], as: "nad" },
  get("nad", "name", "nadn"),
  call("nadn", "setValues", `(${S}${S}${S}${S})V`, [null, i("bare"), i("bare"), null]),
  get("nad", "simpleType", "nads"),
  set("nads", "type", 6),
  set("nads", "defaultType", 0),
  call("g", "createAttributeDecl", "()I"),
  call("g", "setAttributeDecl", "(IILorg/apache/xerces/impl/dtd/XMLAttributeDecl;)V", [1, 15, r("nad")]),
];
scenarios.push({
  name: "A validated document's attributes: defaults added, required ones missing, undeclared ones, normalized values, each type valid and not, IDREFs checked at the end",
  err: true,
  steps: [
    ...parts,
    ...pipeline(),
    ...prolog("doc"),
    ...attributeDTD(),
    ...bareNotation,
    ...start("doc", [["plain", "CDATA", "  p  q  "], ["bogus", "CDATA", "b"]], "v", 4),
    ...empty("e", [], "v", 2),
    ...empty("e", [
      ["fix", "CDATA", "g"],
      ["tok", "NMTOKEN", "  ab  "],
      ["toks", "NMTOKENS", "a   b"],
      ["id", "ID", "i1"],
      ["ref", "IDREF", "i9"],
      ["refs", "IDREFS", " i1  i1 "],
      ["ent", "ENTITY", "pic"],
      ["ents", "ENTITIES", "pic pic"],
      ["color", "ENUMERATION", "green"],
      ["not", "NOTATION", "n1"],
    ], "v", 10),
    ...empty("e", [
      ["fix", "CDATA", "f"],
      ["tok", "NMTOKEN", "a b"],
      ["toks", "NMTOKENS", "a ?"],
      ["id", "ID", "i1"],
      ["ref", "IDREF", "1x"],
      ["refs", "IDREFS", "1x"],
      ["ent", "ENTITY", "nope"],
      ["ents", "ENTITIES", "pic nope"],
      ["color", "ENUMERATION", "blue"],
      ["not", "NOTATION", "n3"],
      ["bare", "NOTATION", "x"],
    ]),
    ...empty("e", [["id", "ID", "1x"], ["toks", "NMTOKENS", "   "]]),
    ...empty("onlyatt", [["a", "CDATA", "v"]]),
    ...end("doc"),
    endDocument(),
    // A second document through the same filters: the ID tables were reset, so i1 is new again.
    resetV("v", "m"),
    resetP("p", "m"),
    ...prolog("doc"),
    ...attributeDTD(),
    ...start("doc", [["req", "CDATA", "r"]]),
    ...empty("e", [["id", "ID", "i1"]]),
    ...end("doc"),
  ],
});

scenarios.push({
  name: "Attributes of a document validated without namespaces, and of a DTD read without validation (defaults added, nothing reported)",
  err: true,
  steps: [
    ...parts,
    ...pipeline({ namespaces: false }),
    ...prolog("doc"),
    ...attributeDTD(),
    ...start("doc", [["req", "CDATA", "r"]], "v", 3),
    ...empty("e", [["tok", "NMTOKEN", " a "]]),
    ...end("doc"),
    { new: V, desc: "()V", args: [], as: "v2" },
    { new: P, desc: "()V", args: [], as: "p2" },
    manager("m2", { validation: false, validator: r("v2") }),
    resetV("v2", "m2"),
    resetP("p2", "m2"),
    call("v2", "setDocumentHandler", "(Lorg/apache/xerces/xni/XMLDocumentHandler;)V", [r("k")]),
    startDocument("v2"),
    doctypeDecl("doc", SYS, "v2"),
    startDTD("p2"),
    ...attributeDTD("p2"),
    ...start("doc", [["bogus", "CDATA", "b"]], "v2"),
    ...empty("e", [["tok", "NMTOKEN", "  a  b  "], ["color", "ENUMERATION", "blue"]], "v2"),
    ...empty("undeclared", [["a", "CDATA", "1"]], "v2"),
    ...end("doc", "v2"),
  ],
});

// ---- A standalone document -----------------------------------------------------------------------------

scenarios.push({
  name: "A standalone document: whitespace in externally declared element content, external defaults, values normalization changed, entity references in attribute values",
  err: true,
  steps: [
    ...parts,
    ...pipeline(),
    ...prolog("doc", "yes"),
    ...internalEntity("int", "&ext;"),
    ...internalEntity("plain", "x"),
    ...externalEntity("file"),
    ...startExternalSubset(),
    ...seqModel("doc", [["a", null]], STAR),
    ...emptyModel("a"),
    ...attlist("a", [
      ["d", "CDATA", null, null, "dv"],
      ["t", "NMTOKEN", null, "#IMPLIED", null],
    ]),
    ...internalEntity("ext", "y"),
    endExternalSubset(),
    endDTD(),
    // Before the root: nothing is validated yet.
    ...generalEntity("ext"),
    ...start("doc"),
    ...text("  "),
    ...empty("a"),
    ...empty("a", [["t", "NMTOKEN", "  x  "]]),
    ...empty("a", [["d", "CDATA", "&ext;"]]),
    ...empty("a", [["d", "CDATA", "&int;"]]),
    ...empty("a", [["d", "CDATA", "&plain;"]]),
    ...empty("a", [["d", "CDATA", "a&#38;b"]]),
    ...empty("a", [["d", "CDATA", "&nope;"]]),
    ...empty("a", [["d", "CDATA", "x&"]]),
    ...empty("a", [["d", "CDATA", null]]),
    ...generalEntity("ext"),
    ...generalEntity("nope"),
    ...generalEntity("plain"),
    // An external entity declared in the internal subset has no value: the recursion's length() of null.
    ...empty("a", [["d", "CDATA", "&file;"]]),
    // An "&" with no ";" after it: substring(i + 1, -1).
    ...empty("a", [["d", "CDATA", "&x"]]),
    get("v", "fElementDepth"),
  ],
});

// ---- The processor's checks ---------------------------------------------------------------------------

scenarios.push({
  name: "XMLDTDProcessor with validation: duplicates, ID and NOTATION attributes, the default of each type, normalized defaults, mixed content, the pool",
  err: true,
  steps: [
    ...parts,
    { double: "xmlGrammarPool", initial: [], retrieves: null, as: "pool" },
    ...pipeline({ pool: r("pool") }),
    ...prolog("doc"),
    ...anyModel("e"),
    ...anyModel("e"),
    ...attlist("e", [
      ["a1", "CDATA", null, "#IMPLIED", null],
      ["a1", "CDATA", null, "#IMPLIED", null],
      ["id1", "ID", null, null, "x"],
      ["id2", "ID", null, "#FIXED", "y"],
      ["id1", "ID", null, "#IMPLIED", null],
      ["id3", "ID", null, "#REQUIRED", "z"],
      ["nt1", "NOTATION", ["n1", "n2"], "#IMPLIED", null],
      ["nt2", "NOTATION", ["n3"], "#IMPLIED", null],
      ["nt1", "NOTATION", ["n1"], "#IMPLIED", null],
    ]),
    ...attlist("f", [
      ["id", "ID", null, "#IMPLIED", ""],
      ["toks1", "NMTOKENS", null, null, "a b"],
      ["toks2", "NMTOKENS", null, null, "a b!"],
      ["toks3", "NMTOKENS", null, null, ""],
      ["toks4", "NMTOKENS", null, "#FIXED", "  a   b  "],
      ["ents1", "ENTITIES", null, null, "x y"],
      ["ents2", "ENTITIES", null, null, "x 1y"],
      ["refs1", "IDREFS", null, null, "1x"],
      ["refs2", "IDREFS", null, null, "r s"],
      ["tok1", "NMTOKEN", null, null, "a!"],
      ["tok2", "NMTOKEN", null, null, "ok"],
      ["tok3", "NMTOKEN", null, null, "a "],
      ["tok4", "NMTOKEN", null, null, "  a"],
      ["tok5", "NMTOKEN", null, "#REQUIRED", "a!"],
      ["tok6", "NMTOKEN", null, "#IMPLIED", "a!"],
      ["en1", "ENUMERATION", ["a", "b"], null, "b"],
      ["en2", "ENUMERATION", ["a", "b"], null, "c"],
      ["en3", "ENUMERATION", ["a", "b"], null, "  a  b  "],
      ["en4", "ENUMERATION", ["a", "b"], null, "   "],
      ["ent1", "ENTITY", null, null, "1x"],
      ["ent2", "ENTITY", null, null, "pic"],
      ["ref1", "IDREF", null, "#FIXED", "r"],
      ["cd", "CDATA", null, null, "  a  "],
    ]),
    ...attlist("g", [["nt", "NOTATION", ["n2", "n9"], null, "n9"]]),
    ...attlist("h", [["nt", "NOTATION", ["n1", "n2"], null, "n7"]]),
    // Twelve NOTATION values, past the table's first rehash; n1 is declared.
    ...attlist("many", [["nv", "NOTATION", ["v0", "v1", "v2", "v3", "v4", "v5", "v6", "v7", "v8"], "#IMPLIED", null]]),
    // A type twice in mixed content; a new content model forgets the types; no check outside mixed content.
    cm.start("m"), cm.group(), cm.pcdata(), cm.separator(CHOICE), cm.element("x"), cm.separator(CHOICE), cm.element("y"), cm.separator(CHOICE), cm.element("x"), cm.endGroup(), cm.occurrence(STAR), cm.end(),
    elementDecl("m", "(#PCDATA|x|y|x)*"),
    cm.start("m2"), cm.group(), cm.pcdata(), cm.separator(CHOICE), cm.element("x"), cm.endGroup(), cm.occurrence(STAR), cm.end(),
    elementDecl("m2", "(#PCDATA|x)*"),
    ...seqModel("s", [["x", null], ["x", OPT]]),
    // Ten unparsed entities, past the table's first rehash, two of whose notations are declared.
    ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].flatMap((n) => unparsedEntity(`u${n}`, `nn${n}`)),
    ...notationDecl("nn0"),
    ...notationDecl("nn5"),
    ...notationDecl("n1"),
    // The null names and arrays that are NullPointerExceptions.
    ...attributeDecl(null, "idn", "ID", null, "#IMPLIED", null),
    ...attributeDecl("nn", "nt", "NOTATION", null, "#IMPLIED", null),
    ...attributeDecl("nn", "nt", "NOTATION", ["ok", null], "#IMPLIED", null),
    ...unparsedEntity("u10", null),
    ...dtdOthers(),
    endDTD(),
    get("p", "fTableOfIDAttributeNames"),
    // After endDTD the tables of ID and NOTATION attribute names are null: the next such declaration throws.
    ...attributeDecl("late", "id", "ID", null, "#IMPLIED", null),
    ...attributeDecl("late", "nt", "NOTATION", ["n1"], "#IMPLIED", null),
    ...attributeDecl("late", "c", "CDATA", null, "#IMPLIED", null),
    resetP("p", "m"),
    endDTD(),
  ],
});

scenarios.push({
  name: "XMLDTDProcessor with an immutable active grammar (no grammar of its own), with handlers and with none; startDTD with no active grammar and no bucket",
  err: true,
  steps: [
    ...parts,
    ...pipeline({ warn: false }),
    ...prolog("doc"),
    ...anyModel("a"),
    ...attlist("a", [["id", "ID", null, "#IMPLIED", null]]),
    ...internalEntity("e1", "v"),
    ...externalEntity("x1"),
    ...unparsedEntity("u1", "n1"),
    endDTD(),
    // A reset leaves the bucket's active grammar, now immutable: startDTD takes no grammar.
    resetP("p", "m"),
    startDTD(),
    get("p", "fDTDGrammar"),
    ...dtdOthers(),
    ...startExternalSubset(),
    endExternalSubset(),
    ...anyModel("a"),
    ...emptyModel("b"),
    ...mixedModel("c", ["d"]),
    ...attlist("a", [["id", "ID", null, "#IMPLIED", null], ["nt", "NOTATION", ["n1"], "#IMPLIED", null]]),
    ...internalEntity("e1", "again"),
    ...internalEntity("e2", "new"),
    ...externalEntity("x1"),
    ...externalEntity("x2"),
    ...unparsedEntity("u2", "n2"),
    ...notationDecl("n1"),
    endDTD(),
    // The same events with no handlers.
    resetP("p", "m"),
    call("p", "setDTDHandler", "(Lorg/apache/xerces/xni/XMLDTDHandler;)V", [null]),
    call("p", "setDTDContentModelHandler", "(Lorg/apache/xerces/xni/XMLDTDContentModelHandler;)V", [null]),
    startDTD(),
    ...dtdOthers(),
    ...startExternalSubset(),
    endExternalSubset(),
    ...mixedModel("c", ["d"]),
    ...attlist("a", [["id", "ID", null, "#IMPLIED", null]]),
    ...internalEntity("e3", "new"),
    ...externalEntity("x3"),
    ...unparsedEntity("u3", "n3"),
    ...notationDecl("n3"),
    endDTD(),
    // A grammar of its own and no handlers.
    resetV("v", "m"),
    resetP("p", "m"),
    startDocument(),
    doctypeDecl("doc"),
    startDTD(),
    ...dtdOthers(),
    ...startExternalSubset(),
    endExternalSubset(),
    ...mixedModel("c", ["d"]),
    ...anyModel("a"),
    ...emptyModel("b"),
    ...seqModel("doc", [["a", PLUS]]),
    ...attlist("a", [["id", "ID", null, "#IMPLIED", null]]),
    ...internalEntity("e3", "new"),
    ...externalEntity("x3"),
    ...unparsedEntity("u3", "n3"),
    ...notationDecl("n3"),
    endDTD(),
    // No active grammar (a fresh bucket), and no bucket (no validator).
    resetV("v", "m"),
    resetP("p", "m"),
    startDTD(),
    ...internalEntity("e4", "v"),
    ...externalEntity("x4"),
    ...attributeDecl("a", "id", "ID", null, "#IMPLIED", null),
    endDTD(),
    manager("m2", { validator: null }),
    resetP("p", "m2"),
    startDTD(),
    get("p", "fGrammarBucket"),
    // checkStandaloneEntityRef straight: an entity not declared, one declared internally.
    ...matching("lone"),
    ...xstr("lonev", "v"),
    call("lone", "internalEntityDecl", `(${S}${XS}${XS}${AUG})V`, [i("inside"), r("lonev"), r("lonev"), null]),
    { new: DTD + "XMLEntityDecl", desc: "()V", args: [], as: "led" },
    { static: P, method: "checkStandaloneEntityRef", desc: `(${S}Lorg/apache/xerces/impl/dtd/DTDGrammar;Lorg/apache/xerces/impl/dtd/XMLEntityDecl;Lorg/apache/xerces/impl/XMLErrorReporter;)V`, args: [i("inside"), r("lone"), r("led"), r("er")] },
    get("led", "inExternal"),
    { static: P, method: "checkStandaloneEntityRef", desc: `(${S}Lorg/apache/xerces/impl/dtd/DTDGrammar;Lorg/apache/xerces/impl/dtd/XMLEntityDecl;Lorg/apache/xerces/impl/XMLErrorReporter;)V`, args: [i("none"), r("lone"), r("led"), r("er")] },
    { static: P, method: "checkStandaloneEntityRef", desc: `(${S}Lorg/apache/xerces/impl/dtd/DTDGrammar;Lorg/apache/xerces/impl/dtd/XMLEntityDecl;Lorg/apache/xerces/impl/XMLErrorReporter;)V`, args: [i("none"), null, r("led"), r("er")] },
  ],
});

// ---- The grammar pool and the bucket ----------------------------------------------------------------

scenarios.push({
  name: "startDocument and doctypeDecl with a grammar pool: the initial set, a grammar found in the bucket, one the pool gives, none; doctypeDecl before startDocument",
  err: true,
  steps: [
    ...parts,
    ...matching("g1"),
    ...matching("g2"),
    { double: "xmlGrammarPool", initial: [r("g1")], retrieves: null, as: "pool1" },
    ...pipeline({ pool: r("pool1") }),
    startDocument(),
    doctypeDecl("doc"),
    get("v", "fDTDGrammar", "got1"),
    same("got1", "g1"),
    call("vm", "isCachedDTD", "()Z"),
    // The pool's initial set empty and its grammar given at the doctype.
    { double: "xmlGrammarPool", initial: [], retrieves: r("g2"), as: "pool2" },
    manager("m2", { pool: r("pool2") }),
    resetV("v", "m2"),
    call("vm", "isCachedDTD", "()Z"),
    startDocument(),
    doctypeDecl("doc"),
    get("v", "fDTDGrammar", "got2"),
    same("got2", "g2"),
    call("vm", "isCachedDTD", "()Z"),
    // Neither: a new grammar.
    { double: "xmlGrammarPool", initial: [], retrieves: null, as: "pool3" },
    manager("m3", { pool: r("pool3") }),
    resetV("v", "m3"),
    startDocument(),
    doctypeDecl("doc", null),
    get("v", "fDTDGrammar", "got3"),
    same("got3", "g2"),
    call("vm", "isCachedDTD", "()Z"),
    // No pool, a system id the bucket does not hold.
    resetV("v", "m"),
    startDocument(),
    doctypeDecl("doc", "http://example.com/other.dtd"),
    call("vm", "isCachedDTD", "()Z"),
    // The initial set null, and one with a null grammar.
    { double: "xmlGrammarPool", initial: null, retrieves: null, as: "pool4" },
    manager("m4", { pool: r("pool4") }),
    resetV("v", "m4"),
    startDocument(),
    { double: "xmlGrammarPool", initial: [null], retrieves: null, as: "pool5" },
    manager("m5", { pool: r("pool5") }),
    resetV("v", "m5"),
    startDocument(),
    // doctypeDecl with no document locator yet.
    { new: V, desc: "()V", args: [], as: "v2" },
    resetV("v2", "m"),
    doctypeDecl("doc", SYS, "v2"),
    get("v2", "fSeenDoctypeDecl"),
    get("v2", "fRootElement", "rootq"),
    get("rootq", "rawname"),
  ],
});

// ---- The stacks ----------------------------------------------------------------------------------------

const nest = (n: number): Step[] => {
  const steps: Step[] = [];
  for (let k = 0; k < n; k++) steps.push(...start("n"));
  for (let k = 0; k < n; k++) steps.push(...end("n"));
  return steps;
};
/** The DTD of the stack scenarios: doc (c*), c (n*), n ANY. */
const stackDTD = (): Step[] => [...prolog("doc"), ...seqModel("doc", [["c", STAR]]), ...seqModel("c", [["n", STAR]]), ...anyModel("n"), endDTD()];
scenarios.push({
  name: "XMLDTDValidator's stacks: documents nested past 8 elements and past 32, with validation and without",
  err: true,
  steps: [
    ...parts,
    ...pipeline(),
    ...stackDTD(),
    ...start("doc"),
    ...start("c"),
    ...nest(40),
    ...end("c"),
    ...end("doc"),
    get("v", "fElementDepth"),
    get("v", "fElementChildrenLength"),
    // Without validation the nesting still grows the element stacks (not the children's).
    { new: V, desc: "()V", args: [], as: "v2" },
    manager("m2", { validation: false }),
    resetV("v2", "m2"),
    call("v2", "setDocumentHandler", "(Lorg/apache/xerces/xni/XMLDocumentHandler;)V", [r("k")]),
    startDocument("v2"),
    ...Array.from({ length: 20 }, () => start("n", [], "v2")).flat(),
    ...Array.from({ length: 20 }, () => end("n", "v2")).flat(),
    get("v2", "fElementDepth"),
  ],
});
scenarios.push({
  name: "XMLDTDValidator's stacks: more than 32 children by start tags",
  err: true,
  steps: [...parts, ...pipeline(), ...stackDTD(), ...start("doc"), ...start("c"), ...Array.from({ length: 40 }, () => empty("n")).flat(), ...end("c"), ...end("doc"), get("v", "fElementChildrenLength"),
    // The children array's capacity after it grew (recorded as its length): 32 doubled once.
    get("v", "fElementChildren")],
});
scenarios.push({
  name: "XMLDTDValidator's stacks: more than 32 children by character data in element content",
  err: true,
  steps: [...parts, ...pipeline(), ...stackDTD(), ...start("doc"), ...start("c"), ...Array.from({ length: 40 }, () => text("x")).flat(), ...end("c"), ...end("doc"), get("v", "fElementChildrenLength"),
    // The children array's capacity after it grew (recorded as its length): 32 doubled once.
    get("v", "fElementChildren")],
});
scenarios.push({
  name: "XMLDTDValidator's stacks: more than 32 children by CDATA sections in element content",
  err: true,
  steps: [...parts, ...pipeline(), ...stackDTD(), ...start("doc"), ...start("c"), ...Array.from({ length: 34 }, () => [startCDATA(), endCDATA()]).flat(), ...end("c"), ...end("doc")],
});

scenarios.push({
  name: "XMLDTDValidator: an endElement with no element open, on a fresh validator (FWK008) and after a validated document (ArrayIndexOutOfBoundsException)",
  err: true,
  steps: [
    ...parts,
    ...pipeline(),
    ...end("x"),
    get("v", "fElementDepth"),
    ...end("y"),
    // A validated document, then a reset with validation off: fPerformValidation is left true.
    resetV("v", "m"),
    resetP("p", "m"),
    ...prolog("doc"),
    ...anyModel("doc"),
    endDTD(),
    ...start("doc"),
    ...end("doc"),
    manager("m2", { validation: false }),
    resetV("v", "m2"),
    get("v", "fPerformValidation"),
    ...end("z"),
    get("v", "fElementDepth"),
  ],
});

process.stdout.write(JSON.stringify(scenarios, null, 1) + "\n");
