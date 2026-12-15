/**
 * Scenarios for Xerces's DOM (docs/design/cp-xml.md section 6 entry 14b): the node classes, their maps and documents,
 * DocumentImpl's mutation events, DOMMessageFormatter, and DOMErrorHandlerWrapper. Run by oracle/call-oracle.js on
 * Java 8, replayed by test/xerces-dom.test.ts.
 *
 *   node --experimental-strip-types --no-warnings oracle/scenarios/xerces-dom.ts > oracle/scenarios/xerces-dom.json
 *
 * Every scenario has "nodes": true, so a node is recorded by the ref that names it, and a step that gives a node shows
 * which one. After a change the fields are read (state): the flags, the owner and the sibling, child and value links.
 *
 * - make: each factory, with a name that is one, one that is not and none, with error checking on and off; then what
 *   each kind of node answers to every getter it has.
 * - names: the namespace constructors over prefixes, uris and the reserved names.
 * - insert and remove: each error, a fragment, a node before itself, and first, middle and last, in a parent node and
 *   in an attribute.
 * - walk: pseudo-random runs of the tree operations, the whole tree's fields compared as it goes. The seed is fixed.
 * - lists, maps, defaults, types, entities, copies, text, errors: one class or behavior each.
 * - events (DocumentImpl): the suite never turns mutation events on and adds no listener, but the code that asks is in
 *   the slice, so the flag, LCount's counts and the listeners are put in the fields their outside writers would set.
 */
import type { Scenario, Step } from "./messages.ts";

const S = "Ljava/lang/String;";
const P = "org.apache.xerces.dom.";
const CORE = P + "CoreDocumentImpl";
const FULL = P + "DocumentImpl";
/** "S!" a String, "@X" org.w3c.dom.X, "%X" org.apache.xerces.dom.X, "~X" java.util.X; ";" ends a name a letter follows. */
const expand = (d: string): string => d.replace(/@([A-Za-z/]+);?/g, "Lorg/w3c/dom/$1;").replace(/%([A-Za-z$]+);?/g, "Lorg/apache/xerces/dom/$1;").replace(/~([A-Za-z]+);?/g, "Ljava/util/$1;").replace(/S!/g, S);

/** The methods called, by a name of this file's own where Java overloads one. */
const DESC: Record<string, string> = {
  appendChild: "(@Node)@Node", insertBefore: "(@Node@Node)@Node", removeChild: "(@Node)@Node", cloneNode: "(Z)@Node",
  getNodeType: "()S", getNodeName: "()S!", getNodeValue: "()S!", setNodeValue: "(S!)V", getNamespaceURI: "()S!", getLocalName: "()S!",
  getAttributes: "()@NamedNodeMap", hasChildNodes: "()Z", getChildNodes: "()@NodeList", getFirstChild: "()@Node", getLastChild: "()@Node",
  getLength: "()I", item: "(I)@Node", getParentNode: "()@Node", getNextSibling: "()@Node", getPreviousSibling: "()@Node",
  getOwnerDocument: "()@Document", ownerDocument: "()%CoreDocumentImpl", parentNode: "()%NodeImpl", previousSibling: "()%ChildNode", toString: "()S!",
  setReadOnly: "(ZZ)V", isReadOnly: "()Z", "isReadOnly=": "(Z)V", "needsSyncData=": "(Z)V", "needsSyncChildren=": "(Z)V",
  isNormalized: "()Z", "isNormalized=": "(Z)V", isSpecified: "()Z", "isSpecified=": "(Z)V", hasStringValue: "()Z", isIdAttribute: "()Z", "isIdAttribute=": "(Z)V",
  internalIsIgnorableWhitespace: "()Z", "isIgnorableWhitespace=": "(Z)V", isIgnorableWhitespace: "()Z", setIgnorableWhitespace: "(Z)V",
  lastChild: "()%ChildNode", "lastChild=": "(%ChildNode)V", internalInsertBefore: "(@Node@Node;Z)@Node", internalRemoveChild: "(@Node;Z)@Node",
  createElement: "(S!)@Element", createAttribute: "(S!)@Attr", createEntityReference: "(S!)@EntityReference", createEntity: "(S!)@Entity", createNotation: "(S!)@Notation",
  createElementDefinition: "(S!)%ElementDefinitionImpl", createProcessingInstruction: "(S!S!)@ProcessingInstruction", createDocumentType: "(S!S!S!)@DocumentType",
  createTextNode: "(S!)@Text", createCDATASection: "(S!)@CDATASection", createComment: "(S!)@Comment", createDocumentFragment: "()@DocumentFragment",
  createElementNS: "(S!S!)@Element", "createElementNS/3": "(S!S!S!)@Element", createAttributeNS: "(S!S!)@Attr", "createAttributeNS/3": "(S!S!S!)@Attr",
  importNode: "(@Node;ZZ~Hashtable)@Node", putIdentifier: "(S!@Element)V", removeIdentifier: "(S!)V", clone: "()Ljava/lang/Object;",
  getDoctype: "()@DocumentType", getDocumentElement: "()@Element", getImplementation: "()@DOMImplementation", getDocumentURI: "()S!", setDocumentURI: "(S!)V",
  getBaseURI: "()S!", setBaseURI: "(S!)V", getMutationEvents: "()Z", setMutationEvents: "(Z)V", setStrictErrorChecking: "(Z)V", setActualEncoding: "(S!)V", setEncoding: "(S!)V",
  setVersion: "(S!)V", setStandalone: "(Z)V", isKidOK: "(@Node@Node)Z", changed: "()V", getNodeListCache: "(%ParentNode)%NodeListCache", freeNodeListCache: "(%NodeListCache)V",
  getName: "()S!", getValue: "()S!", setValue: "(S!)V", getSpecified: "()Z", setSpecified: "(Z)V", getOwnerElement: "()@Element", setIdAttribute: "(Z)V", makeChildNode: "()V",
  getAttributeNode: "(S!)@Attr", setAttribute: "(S!S!)V", setAttributeNode: "(@Attr)@Attr", setAttributeNS: "(S!S!S!)V", getAttributeNodeNS: "(S!S!)@Attr", setAttributeNodeNS: "(@Attr)@Attr",
  setIdAttributeNode: "(@Attr)V", getDefaultAttributes: "()%NamedNodeMapImpl",
  getNamedItem: "(S!)@Node", getNamedItemNS: "(S!S!)@Node", setNamedItem: "(@Node)@Node", setNamedItemNS: "(@Node)@Node", removeNamedItem: "(S!)@Node", removeNamedItemNS: "(S!S!)@Node",
  internalRemoveNamedItem: "(S!Z)@Node", internalRemoveNamedItemNS: "(S!S!Z)@Node", cloneMap: "(%NodeImpl)%NamedNodeMapImpl", "map.setReadOnly": "(ZZ)V", hasDefaults: "()Z", cloneContent: "(%NamedNodeMapImpl)V",
  getPublicId: "()S!", getSystemId: "()S!", setPublicId: "(S!)V", setSystemId: "(S!)V", setInternalSubset: "(S!)V", getEntities: "()@NamedNodeMap", getNotations: "()@NamedNodeMap", getElements: "()@NamedNodeMap",
  getNotationName: "()S!", setNotationName: "(S!)V", "findNamePoint/ns": "(S!S!)I", getData: "()S!", setData: "(S!)V", appendData: "(S!)V", replaceData: "(S!)V", removeData: "()S!",
  hasFeature: "(S!S!)Z", dispatchEvent: "(@events/Event)Z", "doc.dispatchEvent": "(%NodeImpl@events/Event)Z", initEvent: "(S!ZZ)V", getType: "()S!", callUserDataHandlers: "(@Node@Node;S)V",
  modifiedAttrValue: "(%AttrImpl;S!)V", getEventListeners: "(%NodeImpl)~Vector", saveEnclosingAttr: "(%NodeImpl)V",
  getSeverity: "()S", getMessage: "()S!", getLocation: "()Lorg/apache/xerces/dom3/DOMLocator;", getLineNumber: "()I", getColumnNumber: "()I", getOffset: "()I", getErrorNode: "()@Node", getUri: "()S!",
};
const javaName = (name: string): string => name.replace(/^.*\./, "").replace(/[=/].*$/, "");

/** An argument naming a ref: "#d". Any other string is that string. */
const arg = (a: unknown): unknown => (typeof a === "string" && a.startsWith("#") ? { ref: a.slice(1) } : a);
const m = (ref: string, name: string, ...args: unknown[]): Step => {
  if (DESC[name] === undefined) throw new Error("no descriptor for " + name);
  return { call: ref, method: javaName(name), desc: expand(DESC[name]), args: args.map(arg) };
};
const as = (step: Step, ref: string): Step => ({ ...step, as: ref });
const get = (ref: string, field: string): Step => ({ get: ref, field });
const set = (ref: string, field: string, value: unknown): Step => ({ set: ref, field, value: arg(value) });
const make = (cls: string, desc: string, args: unknown[], ref: string): Step => ({ new: cls, desc: expand(desc), args: args.map(arg), as: ref });
/** A step that should throw a DOMException, and its code, which the exception's toString leaves out. */
const fails = (step: Step): Step[] => [{ ...step, thrownAs: "x" }, get("x", "code")];
/** A getter or setter run with its node's data, or children, marked as still to come from a deferred tree. */
const synced = (what: "Data" | "Children", step: Step): Step[] => [m(step.call!, `needsSync${what}=`, true), step, get(step.call!, "flags")];
const doc = (cls: string, ref = "d"): Step => make(cls, "()V", [], ref);

type Kind = "leaf" | "parent" | "attr" | "node";
const FIELDS: Record<Kind, string[]> = {
  node: ["flags", "ownerNode"],
  leaf: ["flags", "ownerNode", "previousSibling", "nextSibling"],
  parent: ["flags", "ownerNode", "previousSibling", "nextSibling", "firstChild"],
  attr: ["flags", "ownerNode", "value"],
};
/** The fields that make up each node's place in the tree. A ref's first letter gives its kind. */
const kindOf = (ref: string): Kind => ({ e: "parent", f: "parent", d: "parent", r: "parent", y: "parent", n: "parent", q: "parent", t: "leaf", c: "leaf", p: "leaf", a: "attr", o: "node" })[ref[0]] as Kind;
const state = (...refs: string[]): Step[] => refs.flatMap((ref) => FIELDS[kindOf(ref)].map((f) => get(ref, f)));

const el = (ref: string, name = ref, d = "d"): Step => as(m(d, "createElement", name), ref);
const text = (ref: string, value: string | null = ref, d = "d"): Step => as(m(d, "createTextNode", value), ref);
const attr = (ref: string, name = ref, d = "d"): Step => as(m(d, "createAttribute", name), ref);
const attrNS = (ref: string, uri: string | null, name: string, d = "d"): Step => as(m(d, "createAttributeNS", uri, name), ref);
const frag = (ref: string, d = "d"): Step => as(m(d, "createDocumentFragment"), ref);
const add = (parent: string, ...kids: string[]): Step[] => kids.map((k) => m(parent, "appendChild", "#" + k));

const scenarios: Scenario[] = [];
const scenario = (name: string, steps: Step[], extra: Partial<Scenario> = {}): void => {
  scenarios.push({ name, nodes: true, ...extra, steps } as Scenario);
};
const both = (name: string, steps: (cls: string) => Step[]): void => {
  for (const cls of [CORE, FULL]) scenario(`${name} (${cls.slice(P.length)})`, [doc(cls), ...steps(cls)]);
};

// make
const GETTERS = ["getNodeType", "getNodeName", "getNodeValue", "getNamespaceURI", "getLocalName", "getAttributes", "hasChildNodes", "getChildNodes", "getFirstChild", "getLastChild", "getLength",
  "getParentNode", "getNextSibling", "getPreviousSibling", "getOwnerDocument", "ownerDocument", "parentNode", "toString"];
const answers = (ref: string): Step[] => [...GETTERS.map((g) => m(ref, g)), m(ref, "item", 0), m(ref, "item", 1), ...state(ref)];
const named: [string, string, unknown[]][] = [["createElement", "e", []], ["createAttribute", "a", []], ["createEntityReference", "r", []], ["createEntity", "n", []], ["createNotation", "o", []],
  ["createElementDefinition", "q", []], ["createProcessingInstruction", "p", ["data"]], ["createDocumentType", "y", ["pub", "sys"]]];
both("make: each factory, a name, a wrong name and none", () => [
  ...named.flatMap(([f, ref, rest]) => [as(m("d", f, "name", ...rest), ref), ...answers(ref), ...fails(m("d", f, "1 bad", ...rest)), ...fails(m("d", f, null, ...rest)), ...fails(m("d", f, "", ...rest))]),
  ...fails(m("d", "createElementNS", "u", "1 bad")), ...fails(m("d", "createAttributeNS", "u", "1 bad")),
  text("t"), ...answers("t"), text("tn", null), m("tn", "getNodeValue"), m("tn", "getLength"),
  as(m("d", "createCDATASection", "cd"), "tc"), ...answers("tc"), as(m("d", "createComment", "com"), "c"), ...answers("c"), frag("f"), ...answers("f"),
  ...answers("d"), m("d", "getDoctype"), m("d", "getDocumentElement"), get("d", "features"), get("d", "errorChecking"), doc(FULL, "dy"), as(m("dy", "createDocumentType", "y", null, null), "y9"), ...add("dy", "y9"), m("dy", "removeChild", "#y9"), ...fails(m("d", "insertBefore", "#y9", null)), get("y9", "ownerDocument"), get("d", "allowGrammarAccess"), get("d", "changes"),
]);
both("make: error checking off", () => [
  m("d", "setStrictErrorChecking", false),
  ...named.flatMap(([f, ref, rest]) => [as(m("d", f, "1 bad", ...rest), ref), m(ref, "getNodeName"), as(m("d", f, null, ...rest), ref + "0"), m(ref + "0", "getNodeName")]),
  as(m("d", "createElementNS", "u", "1 bad"), "e1"), m("e1", "getLocalName"), as(m("d", "createAttributeNS", "u", "1 bad"), "a1"), m("a1", "getLocalName"),
  m("d", "createElementNS", "u", null), m("d", "createAttributeNS", "u", null),
]);
scenario("make: the constructors no factory calls", [
  doc(FULL), make(FULL, "(Z)V", [true], "d1"), get("d1", "allowGrammarAccess"), m("d1", "getMutationEvents"), make(CORE, "(Z)V", [true], "d2"), get("d2", "allowGrammarAccess"), m("d2", "getMutationEvents"), m("d2", "setMutationEvents", true), m("d2", "getMutationEvents"),
  make(P + "AttrNSImpl", "(%CoreDocumentImpl;S!)V", ["#d", "x:a"], "a"), ...answers("a"), make(P + "ElementNSImpl", "(%CoreDocumentImpl;S!)V", ["#d", "x:e"], "e"), ...answers("e"),
  make(P + "DocumentTypeImpl", "(%CoreDocumentImpl;S!)V", ["#d", "y"], "y"), ...answers("y"), m("y", "getPublicId"), m("y", "getSystemId"),
  make(P + "DocumentTypeImpl", "(%CoreDocumentImpl;S!S!S!)V", [null, "y", "p", "s"], "y1"), get("y1", "ownerDocument"),
  make(P + "events.EventImpl", "()V", [], "v"), get("v", "type"), make(P + "events.MutationEventImpl", "()V", [], "w"), get("w", "prevValue"), m("w", "getType"),
], { clock: "1230768000000" });

// names
const URIS = [null, "", "u", "http://www.w3.org/XML/1998/namespace", "http://www.w3.org/2000/xmlns/"];
const QNAMES = ["a", "p:a", ":a", "a:", "a:b:c", "xml:a", "xmlns", "xmlns:a", ":"];
for (const kind of ["Element", "Attribute"]) {
  for (const strict of [true, false]) {
    scenario(`names: create${kind}NS, error checking ${strict ? "on" : "off"}`, [doc(FULL), m("d", "setStrictErrorChecking", strict),
      ...URIS.flatMap((u, i) => QNAMES.flatMap((q, j) => [{ ...as(m("d", `create${kind}NS`, u, q), `${kind === "Element" ? "e" : "a"}${i}_${j}`), thrownAs: "x" } as Step, ...["getNamespaceURI", "getLocalName", "getNodeName"].map((g) => m(`${kind === "Element" ? "e" : "a"}${i}_${j}`, g)), get("x", "code")])),
      as(m("d", `create${kind}NS/3`, "u", "p:a", "l"), "e"), m("e", "getNamespaceURI"), m("e", "getLocalName"), m("e", "getNodeName"),
    ]);
  }
}

// insert and remove
both("insert: a parent node", (cls) => [
  doc(cls, "d9"), el("e"), el("e1"), el("e2"), el("e3"), text("t1"), text("t2"), text("t3"), text("t9", "t9", "d9"), attr("a"), as(m("d", "createNotation", "o"), "o"),
  ...add("e", "t1"), ...state("e", "t1"), ...add("e", "e1"), ...state("e", "t1", "e1"), ...add("e", "t2"), ...state("e", "t1", "e1", "t2"),
  m("e", "insertBefore", "#e2", "#t1"), ...state("e", "e2", "t1", "e1", "t2"), m("e", "insertBefore", "#t3", "#e1"), ...state("e", "e2", "t1", "t3", "e1", "t2"), m("e", "isNormalized"),
  // Before itself, at each place.
  m("e", "insertBefore", "#e2", "#e2"), ...state("e", "e2", "t1"), m("e", "insertBefore", "#t3", "#t3"), m("e", "insertBefore", "#t2", "#t2"), ...state("e", "e2", "t1", "t3", "e1", "t2"),
  // From another parent, and to the end of its own.
  ...add("e1", "t1"), ...state("e", "e1", "t1", "e2", "t3"), ...add("e", "e2"), ...state("e", "e1", "t1", "e2", "t3", "t2"),
  // The errors.
  ...fails(m("e1", "appendChild", "#e")), ...fails(m("e1", "appendChild", "#e1")), ...fails(m("e", "appendChild", "#t9")), ...fails(m("e", "appendChild", "#a")), ...fails(m("e", "appendChild", "#d")), ...fails(m("e", "insertBefore", "#e3", "#t1")),
  m("e", "appendChild", null), m("e", "insertBefore", null, null), ...fails(m("e", "removeChild", "#e3")), m("e", "removeChild", null),
  m("e", "isReadOnly=", true), ...fails(m("e", "appendChild", "#e3")), ...fails(m("e", "removeChild", "#e2")), m("e", "isReadOnly=", false),
  // A fragment: its children move, and one that does not fit stops the rest before any move.
  frag("f"), ...add("f", "e3"), text("t4"), ...add("f", "t4"), m("e", "insertBefore", "#f", "#t3"), ...state("e", "f", "e3", "t4", "t3"), m("e", "appendChild", "#f"),
  ...add("f", "t4"), ...fails(m("d", "appendChild", "#f")), ...state("f", "d"),
  // Unchecked.
  m("d", "setStrictErrorChecking", false), ...add("f", "e3"), ...add("e", "f", "t9"), ...state("e", "t9", "f"), m("e1", "removeChild", "#t1"), ...state("e1", "t1"), m("e", "appendChild", "#o"),
  // Taken out first, middle, last, only.
  m("d", "setStrictErrorChecking", true), el("ea"), ...["t5", "t6", "t7", "t8"].map((t) => text(t)), ...add("ea", "t5", "t6", "t7", "t8"), m("ea", "removeChild", "#t5"), ...state("ea", "t5", "t6"), m("ea", "removeChild", "#t7"), ...state("ea", "t6", "t7", "t8"),
  m("ea", "removeChild", "#t8"), ...state("ea", "t6", "t8"), m("ea", "removeChild", "#t6"), ...state("ea", "t6"),
  get("d", "changes"),
]);
both("insert: an attribute", (cls) => [
  doc(cls, "d9"), attr("a"), el("e"), text("t1"), text("t2"), text("t3"), text("t9", "t9", "d9"), as(m("d", "createEntityReference", "r"), "r"), as(m("d", "createEntityReference", "r2"), "r2"),
  ...answers("a"), ...fails(m("a", "removeChild", "#t1")), m("a", "setValue", "v"), ...answers("a"), as(m("a", "getFirstChild"), "t0"), ...state("a", "t0"), m("a", "getLength"),
  ...add("a", "t1"), ...state("a", "t0", "t1"), m("a", "getValue"), m("a", "isNormalized"), m("a", "insertBefore", "#r", "#t0"), ...state("a", "r", "t0", "t1"), m("a", "insertBefore", "#t2", "#t1"), ...state("a", "r", "t0", "t2", "t1"), m("a", "getLength"), m("a", "item", 0), m("a", "item", 3), m("a", "item", 4), m("a", "toString"), m("a", "getLastChild"),
  m("a", "insertBefore", "#t2", "#t2"), ...state("a", "r", "t0", "t2", "t1"),
  ...fails(m("a", "appendChild", "#e")), ...fails(m("a", "appendChild", "#t9")), ...fails(m("a", "insertBefore", "#t3", "#e")), ...fails(m("a", "removeChild", "#t3")), m("a", "removeChild", null), m("a", "appendChild", null),
  m("a", "isReadOnly=", true), ...fails(m("a", "appendChild", "#t3")), ...fails(m("a", "removeChild", "#t1")), ...fails(m("a", "setValue", "w")), m("a", "isReadOnly=", false),
  frag("f"), ...add("f", "t3"), ...add("a", "f"), ...state("a", "f", "t1", "t3"), ...add("f", "e"), ...fails(m("a", "appendChild", "#f")),
  m("a", "removeChild", "#r"), ...state("a", "r", "t0"), m("a", "removeChild", "#t2"), ...state("a", "t0", "t2", "t1"), m("a", "isNormalized"), m("a", "removeChild", "#t3"), ...state("a", "t0", "t1", "t3"), m("a", "removeChild", "#t0"), m("a", "removeChild", "#t1"), ...state("a", "t1"), m("a", "getValue"), m("a", "getLength"), m("a", "item", 0), m("a", "hasChildNodes"), m("a", "getLastChild"), m("a", "lastChild=", "#t1"),
  ...add("a", "t1"), m("a", "lastChild=", "#t1"), m("a", "lastChild"), m("a", "setValue", "again"), ...state("a", "t1"), m("a", "setValue", null), m("a", "getValue"), m("a", "toString"), m("a", "item", 0), m("a", "getFirstChild"),
  m("d", "setStrictErrorChecking", false), ...add("e", "r2"), ...add("f", "r2"), ...add("a", "f", "t9"), ...state("a", "t9", "r2", "e"), m("a", "removeChild", "#r2"), ...state("a", "r2"),
  // An ancestor: an attribute has none, so only itself.
  m("d", "setStrictErrorChecking", true), attr("a2"), ...fails(m("a2", "appendChild", "#a2")),
  // A child that brings an unnormalized subtree.
  as(m("d", "createEntityReference", "r3"), "r3"), m("r3", "isNormalized=", false), attr("a3"), ...add("a3", "r3"), m("a3", "isNormalized"), as(m("d", "createElement", "e4"), "e4"), m("e4", "isNormalized=", false), el("e5"), ...add("e5", "e4"), m("e5", "isNormalized"), m("d", "isNormalized"),
]);
both("insert: the document", (cls) => [
  doc(cls, "d9"), el("e"), el("e1"), text("t"), as(m("d", "createComment", "c"), "c"), as(m("d", "createProcessingInstruction", "p", "x"), "p"), as(m("d", "createDocumentType", "y", null, null), "y"), as(m("d", "createDocumentType", "y2", null, null), "y2"),
  make(P + "DocumentTypeImpl", "(%CoreDocumentImpl;S!S!S!)V", [null, "yy", "p", "s"], "y3"),
  ...add("d", "c", "y", "e", "p"), ...state("d", "c", "y", "e", "p"), m("d", "getDoctype"), m("d", "getDocumentElement"), ...fails(m("d", "appendChild", "#e1")), ...fails(m("d", "appendChild", "#y2")), ...fails(m("d", "appendChild", "#t")),
  m("d", "removeChild", "#c"), m("d", "getDocumentElement"), m("d", "removeChild", "#e"), m("d", "getDocumentElement"), m("d", "removeChild", "#y"), m("d", "getDoctype"), m("d", "insertBefore", "#y3", "#p"), get("y3", "ownerDocument"), m("d", "getDoctype"), ...add("d", "e1"),
  m("d", "setStrictErrorChecking", false), ...add("d", "e"), m("d", "getDocumentElement"), ...synced("Children", m("d", "getDoctype")), ...synced("Children", m("d", "getDocumentElement")), m("d", "appendChild", null), m("d", "removeChild", null),
  m("d", "isKidOK", "#y", "#e"), m("d", "isKidOK", "#e", "#t"), make(cls, "(Z)V", [true], "dg"), m("dg", "isKidOK", "#y", "#e"), m("dg", "isKidOK", "#y", "#t"), m("dg", "isKidOK", "#e", "#t"), m("dg", "isKidOK", "#d", "#t"),
  m("d", "setDocumentURI", "file:///x.xml"), m("d", "getDocumentURI"), m("d", "getBaseURI"), m("d", "setEncoding", "UTF-8"), get("d", "encoding"), m("d", "setActualEncoding", "UTF-16"), get("d", "actualEncoding"), m("d", "setVersion", "1.0"), get("d", "version"), m("d", "setStandalone", true), get("d", "standalone"), m("d", "changed"), get("d", "changes"),
  ...add("d9", "e1"),
]);
const KIDS = ["#e", "#a", "#t", "#tc", "#r", "#n", "#p", "#c", "#d", "#y", "#f", "#o"];
scenario("insert: every kind under every kind", [doc(FULL), el("e"), attr("a"), text("t"), as(m("d", "createCDATASection", "x"), "tc"), as(m("d", "createEntityReference", "r"), "r"), as(m("d", "createEntity", "n"), "n"), as(m("d", "createProcessingInstruction", "p", ""), "p"), as(m("d", "createComment", "c"), "c"),
  as(m("d", "createDocumentType", "y", null, null), "y"), frag("f"), as(m("d", "createNotation", "o"), "o"), as(m("d", "createElementDefinition", "q"), "q"),
  ...KIDS.flatMap((p) => KIDS.map((k) => m("d", "isKidOK", p, k))), m("d", "isKidOK", "#q", "#e"), m("d", "isKidOK", "#e", "#q"), m("d", "isKidOK", null, "#e"), m("d", "isKidOK", "#e", null),
]);

// walk: a fixed pseudo-random sequence (a linear congruential generator), so the scenario file is reproducible.
const random = (seed: number): ((n: number) => number) => {
  let x = seed >>> 0;
  return (n) => {
    x = (Math.imul(x, 1103515245) + 12345) >>> 0;
    return (x >>> 16) % n;
  };
};
const walkNodes = ["e0", "e1", "e2", "t0", "t1", "t2", "t3", "c0", "r0", "r1", "f0", "a0", "a1"];
const walk = (seed: number, length: number): Step[] => {
  const n = random(seed);
  const pick = <T>(l: readonly T[]): T => l[n(l.length)];
  const steps: Step[] = [el("e0"), el("e1"), el("e2"), text("t0"), text("t1"), text("t2"), text("t3"), as(m("d", "createComment", "c0"), "c0"), as(m("d", "createEntityReference", "r0"), "r0"), as(m("d", "createEntityReference", "r1"), "r1"), frag("f0"), attr("a0"), attr("a1"),
    // Children of a reference are read-only; these two are opened so the walk can fill them.
    m("r0", "hasChildNodes"), m("r0", "isReadOnly=", false), m("r1", "hasChildNodes"), m("r1", "isReadOnly=", false), m("a0", "setNodeValue", "v0"), ...add("d", "e0")];
  const parents = ["e0", "e0", "e1", "e1", "e2", "r0", "r1", "f0", "a0", "a1", "d"];
  const kids = ["e1", "e2", "t0", "t1", "t2", "t3", "t0", "t1", "t2", "t3", "c0", "r0", "r1", "f0"];
  for (let i = 0; i < length; i++) {
    const parent = pick(parents);
    const kid = pick(kids);
    switch (n(12)) {
      case 0: case 1: case 2: steps.push(m(parent, "appendChild", "#" + kid), ...state(parent, kid)); break;
      case 3: case 4: case 5: { const before = pick(kids); steps.push(m(parent, "insertBefore", "#" + kid, "#" + before), ...state(parent, kid, before)); break; }
      case 6: case 7: steps.push(m(parent, "removeChild", "#" + kid), ...state(parent, kid)); break;
      case 8: case 9: steps.push(m(parent, "item", n(5)), m(parent, "getLength"), m(parent, "item", n(3))); break;
      case 10: steps.push(m(pick(["t0", "t1", "c0", "a0", "a1"]), "setNodeValue", "v" + i), m("a0", "getValue"), m("a1", "getValue")); break;
      default: steps.push(m(pick(["e0", "e1", "e2"]), "setAttributeNode", "#" + pick(["a0", "a1"])), ...state("a0", "a1"), m(parent, "isNormalized"));
    }
    if (i % 10 === 9) steps.push(...state("d", ...walkNodes), ...walkNodes.map((w) => m(w, "getLength")));
  }
  return steps;
};
for (let seed = 1; seed <= 6; seed++) scenario(`walk ${seed}: pseudo-random tree operations`, [doc(seed % 2 === 0 ? FULL : CORE), ...walk(seed, 60)]);

// lists: the cache getLength and item share, and the document's free list of them.
const cache = (ref: string, c = ref + "k"): Step[] => [as(get(ref, "fNodeListCache"), c), ...["fLength", "fChildIndex", "fChild", "fOwner", "next"].map((f) => get(c, f))];
both("lists: the node list cache", () => [
  el("e"), el("e1"), ...["t1", "t2", "t3", "t4", "t5"].map((t) => text(t)), m("e", "getLength"), m("e", "item", 0), m("e", "item", 1), ...add("e", "t1"), m("e", "getLength"), m("e", "item", 0), m("e", "item", 1), ...add("e", "t2", "t3"), ...add("e1", "t4", "t5"),
  m("e", "getLength"), ...cache("e"), m("e", "item", 1), ...cache("e"), m("e", "getLength"), m("e", "item", 2), ...cache("e"), m("e", "item", 1), m("e", "item", 1), ...cache("e"), m("e", "item", 0), get("d", "fFreeNLCache"),
  // The freed cache goes to the next list that asks, and its first owner loses it.
  m("e1", "getLength"), get("e", "fNodeListCache"), ...cache("e1"), m("e1", "item", -1), m("e1", "item", 7), ...cache("e1"), m("e1", "item", 1), m("e", "item", 1), ...cache("e"),
  // Changes with a length and a child held: before the held child, at it, and after it.
  m("e", "getLength"), text("t6"), m("e", "insertBefore", "#t6", "#t2"), ...cache("e"), m("e", "getLength"), m("e", "item", 2), m("e", "insertBefore", "#e1", "#t1"), ...cache("e"), m("e", "item", 1), ...cache("e"), m("e", "removeChild", "#t1"), ...cache("e"), m("e", "item", 2), m("e", "removeChild", "#t3"), ...cache("e"), m("e", "getLength"), ...cache("e"),
  // A child held without a length: counted from the child on.
  ...add("e", "t1", "t3"), set("ek", "fLength", -1), m("e", "item", 2), ...cache("e"), m("e", "getLength"), ...cache("e"), set("ek", "fLength", -1), ...add("e", "t4"), ...cache("e"), m("e", "removeChild", "#t4"), ...cache("e"), set("ek", "fChildIndex", 2), set("ek", "fChild", null), m("e", "getLength"), m("e", "item", 3), ...cache("e"),
  // A free cache with no owner.
  as(m("d", "getNodeListCache", "#e1"), "k1"), m("d", "freeNodeListCache", "#k1"), set("k1", "fOwner", null), as(m("d", "getNodeListCache", "#e"), "k2"), { same: ["k1", "k2"] }, get("k2", "fOwner"), get("d", "fFreeNLCache"),
]);

// deferred: every member that first asks for a node's data or children.
both("deferred: each member that synchronizes", () => [
  el("e"), attr("a"), as(m("d", "createAttributeNS", "u", "x:b"), "ab"), as(m("d", "createElementNS", "u", "x:e"), "en"), text("t"), as(m("d", "createProcessingInstruction", "p", "x"), "p"), as(m("d", "createDocumentType", "y", "pu", "sy"), "y"), as(m("d", "createEntity", "n"), "n"), as(m("d", "createNotation", "o"), "o"), as(m("d", "createEntityReference", "r"), "r"), as(m("d", "createElementDefinition", "q"), "q"), text("t1"), ...add("e", "t1"),
  ...([["e", "getNodeName"], ["e", "getAttributes"], ["e", "getAttributeNode", "z"], ["e", "setAttribute", "z", "1"], ["e", "setAttributeNode", "#a"], ["e", "setAttributeNS", "u", "x:z", "2"], ["e", "getAttributeNodeNS", "u", "z"], ["e", "setAttributeNodeNS", "#ab"], ["e", "setIdAttributeNode", "#a"], ["e", "cloneNode", false], ["e", "setReadOnly", false, false],
    ["en", "getNamespaceURI"], ["en", "getLocalName"], ["ab", "getNamespaceURI"], ["ab", "getLocalName"], ["a", "getNodeName"], ["a", "getName"], ["a", "getValue"], ["a", "setValue", "v"], ["a", "getSpecified"], ["a", "setSpecified", false], ["a", "cloneNode", true],
    ["t", "getNodeValue"], ["t", "setNodeValue", "n"], ["t", "getData"], ["t", "getLength"], ["t", "appendData", "m"], ["t", "setIgnorableWhitespace", true], ["t", "isIgnorableWhitespace"], ["p", "getNodeName"], ["p", "setBaseURI", "b"],
    ["y", "getNodeName"], ["y", "getPublicId"], ["y", "getSystemId"], ["y", "setInternalSubset", "i"], ["n", "getNodeName"], ["n", "getPublicId"], ["n", "getSystemId"], ["n", "getNotationName"], ["n", "setPublicId", "1"], ["n", "setSystemId", "2"], ["n", "setNotationName", "3"], ["n", "setEncoding", "4"], ["n", "setActualEncoding", "5"], ["n", "setVersion", "6"], ["n", "getBaseURI"], ["n", "setBaseURI", "7"],
    ["o", "getNodeName"], ["o", "getPublicId"], ["o", "getSystemId"], ["o", "setPublicId", "1"], ["o", "setSystemId", "2"], ["o", "setBaseURI", "3"], ["r", "getNodeName"], ["r", "getBaseURI"], ["r", "setBaseURI", "8"], ["r", "setReadOnly", true, false], ["q", "getNodeName"], ["d", "putIdentifier", "i1", "#e"], ["d", "removeIdentifier", "i1"],
  ] as [string, string, ...unknown[]][]).flatMap(([ref, name, ...args]) => synced("Data", m(ref, name, ...args))),
  ...([["e", "cloneNode", false], ["e", "hasChildNodes"], ["e", "getChildNodes"], ["e", "getFirstChild"], ["e", "getLastChild"], ["e", "appendChild", "#t"], ["e", "setReadOnly", false, true], ["a", "cloneNode", false], ["a", "setValue", "w"], ["a", "getValue"], ["a", "hasChildNodes"], ["a", "getChildNodes"], ["a", "getFirstChild"], ["a", "getLastChild"], ["a", "setReadOnly", false, true],
    ["y", "getEntities"], ["y", "getNotations"], ["y", "getElements"], ["y", "setReadOnly", false, false], ["q", "getAttributes"], ["r", "setReadOnly", true, true],
  ] as [string, string, ...unknown[]][]).flatMap(([ref, name, ...args]) => synced("Children", m(ref, name, ...args))),
  text("t2"), m("a", "needsSyncChildren=", true), ...add("a", "t2"), ...state("a", "t2"), m("d", "needsSyncChildren=", true), as(m("d", "cloneNode", false), "d2"), get("d", "flags"), get("n", "publicId"), get("n", "systemId"), get("n", "encoding"), get("n", "actualEncoding"), get("n", "version"), get("n", "notationName"), get("o", "baseURI"), get("p", "baseURI"), get("y", "internalSubset"),
]);

// flags
both("flags and the nodes with no children", () => [
  // Two members no other reached code calls on these classes.
  el("e9"), text("t8"), text("t9"), m("e9", "lastChild=", "#t8"), ...add("e9", "t8", "t9"), m("t8", "getPreviousSibling"), m("t9", "getPreviousSibling"), m("t9", "previousSibling"), m("e9", "lastChild=", "#t9"), m("e9", "lastChild"), attr("a9"), m("d", "modifiedAttrValue", "#a9", "x"), m("a9", "getValue"),
  el("e"), text("t"), as(m("d", "createNotation", "o"), "o"), attr("a"),
  ...["isReadOnly=", "isNormalized=", "isSpecified=", "isIdAttribute=", "isIgnorableWhitespace="].flatMap((f) => [m("o", f, true), get("o", "flags"), m("o", f, false), get("o", "flags")]),
  ...["isReadOnly", "isNormalized", "isSpecified", "isIdAttribute", "internalIsIgnorableWhitespace", "hasStringValue"].flatMap((f) => [m("o", f), m("a", f), m("t", f)]),
  ...["o", "t"].flatMap((ref) => [...fails(m(ref, "appendChild", "#e")), ...fails(m(ref, "insertBefore", "#e", null)), ...fails(m(ref, "removeChild", "#e")), m(ref, "setReadOnly", true, true), get(ref, "flags"), m(ref, "setReadOnly", false, false)]),
  m("o", "setNodeValue", "x"), m("o", "getNodeValue"), as(m("t", "getChildNodes"), "l"), m("l", "getLength"), m("l", "item", 0), text("t1"), as(m("t1", "getChildNodes"), "l1"), { same: ["l", "l1"] }, m("a", "parentNode"), m("a", "getParentNode"), m("a", "getNextSibling"), m("a", "getPreviousSibling"),
  ...add("e", "t", "t1"), m("t", "isNormalized=", false), m("e", "isNormalized"), m("d", "isNormalized"), m("t1", "previousSibling"), m("t", "previousSibling"), m("t1", "getPreviousSibling"), m("t", "getNextSibling"), m("t", "parentNode"), m("t", "getOwnerDocument"),
  // Read-only, over children that are and are not references, and over attributes.
  as(m("d", "createEntityReference", "r"), "r"), ...add("e", "r"), m("e", "setAttributeNode", "#a"), m("r", "isReadOnly=", false), m("e", "setReadOnly", true, true), ...state("e", "t", "t1", "r", "a"), m("e", "setReadOnly", false, false), ...state("e", "t", "a"),
  attr("a1"), m("a1", "setReadOnly", true, true), m("a1", "setReadOnly", false, false), as(m("d", "createEntityReference", "r1"), "r1"), text("t2"), ...add("a1", "t2", "r1"), m("r1", "isReadOnly=", false), m("a1", "setReadOnly", true, true), ...state("a1", "t2", "r1"), m("a1", "setReadOnly", false, false), ...state("a1", "t2"),
]);

// attr
both("attributes: values, ids and copies", () => [
  el("e"), attr("a"), m("a", "setValue", "one"), m("a", "getSpecified"), m("a", "setSpecified", false), m("a", "getSpecified"), m("a", "getOwnerElement"), m("e", "setAttributeNode", "#a"), m("a", "getOwnerElement"), m("e", "setIdAttributeNode", "#a"), get("d", "identifiers"), m("a", "setValue", "two"), as(get("d", "identifiers"), "h"),
  { call: "h", method: "get", desc: "(Ljava/lang/Object;)Ljava/lang/Object;", args: ["two"] }, { call: "h", method: "get", desc: "(Ljava/lang/Object;)Ljava/lang/Object;", args: ["one"] }, m("a", "setIdAttribute", false), m("a", "setValue", "three"), m("a", "setIdAttribute", true), m("a", "setValue", "four"), get("d", "identifiers"),
  as(m("a", "getFirstChild"), "t"), m("a", "setValue", "five"), ...state("a", "t"), m("a", "setNodeValue", "six"), m("a", "getNodeValue"), as(m("a", "cloneNode", true), "a1"), ...state("a1", "a"), m("a1", "getValue"), m("a1", "getOwnerElement"), as(m("a", "getFirstChild"), "t1"), text("t2"), ...add("a", "t2"), as(m("a", "cloneNode", false), "a2"), ...state("a2"), m("a2", "getValue"), m("a2", "getLength"), as(m("a2", "getFirstChild"), "t3"), ...state("a2", "t3"),
  // Two texts come together when what is between them goes.
  attr("a6"), text("t6"), text("t7"), as(m("d", "createEntityReference", "r6"), "r6"), ...add("a6", "t6", "r6", "t7"), m("a6", "isNormalized"), m("a6", "removeChild", "#r6"), m("a6", "isNormalized"), attr("a7"), text("t8"), ...add("a7", "r6"), m("a7", "insertBefore", "#t8", "#r6"), m("a7", "isNormalized"),
  m("a", "setSpecified", false), as(m("a", "cloneNode", true), "a3"), m("a3", "getSpecified"), m("e", "removeChild", null), m("a", "makeChildNode"), ...state("a"), attr("a4"), m("a4", "makeChildNode"), ...state("a4"), m("a4", "getValue"), as(m("a4", "cloneNode", true), "a5"), ...state("a5"),
  m("d", "putIdentifier", "k", "#e"), m("d", "putIdentifier", "k", null), m("d", "putIdentifier", null, "#e"), m("d", "removeIdentifier", "none"), get("d", "identifiers"),
]);
scenario("attributes: the document with no identifiers", [doc(CORE), el("e"), m("d", "removeIdentifier", "x"), m("d", "putIdentifier", "x", null), get("d", "identifiers"), m("d", "putIdentifier", "x", "#e"), get("d", "identifiers")]);

// elements and their attributes
both("elements: attributes by name", (cls) => [
  doc(cls, "d9"), el("e"), el("e1"), m("e", "getAttributeNode", "a"), m("e", "setAttribute", "b", "2"), m("e", "setAttribute", "a", "1"), m("e", "setAttribute", "c", "3"), m("e", "setAttribute", "b", "two"), as(m("e", "getAttributes"), "m"), m("m", "getLength"),
  ...[0, 1, 2, 3].flatMap((i) => [as(m("m", "item", i), "a" + i)]), ...[0, 1, 2].map((i) => m("a" + i, "toString")), m("e", "getAttributeNode", "b"), m("e", "getAttributeNode", "z"), m("e", "getAttributeNode", null),
  attr("ax", "b"), m("e", "setAttributeNode", "#ax"), ...state("ax", "a1"), m("e", "setAttributeNode", "#ax"), ...fails(m("e1", "setAttributeNode", "#ax")), attr("a9", "z", "d9"), ...fails(m("e", "setAttributeNode", "#a9")), m("e", "setAttributeNode", null),
  el("e2"), attr("ay"), m("e2", "setAttributeNode", "#ay"), m("e2", "getAttributes"), as(m("e1", "getAttributes"), "m1"), m("m1", "getLength"), m("m1", "item", 0), text("t"), ...fails(m("m1", "setNamedItem", "#t")), ...fails(m("m1", "setNamedItemNS", "#t")), ...fails(m("m1", "setNamedItem", "#a9")), ...fails(m("m1", "setNamedItemNS", "#a9")), ...fails(m("m1", "setNamedItem", "#ax")), ...fails(m("m1", "setNamedItemNS", "#ax")), m("m", "setNamedItemNS", "#ax"), m("m1", "setNamedItem", null),
  attr("au"), m("au", "isNormalized=", false), m("e1", "setAttributeNode", "#au"), m("e1", "isNormalized"), attrNS("av", "u", "v"), m("av", "isNormalized=", false), el("e3"), m("e3", "setAttributeNodeNS", "#av"), m("e3", "isNormalized"),
  m("e", "isReadOnly=", true), ...fails(m("e", "setAttribute", "q", "1")), ...fails(m("e", "setAttributeNode", "#ay")), ...fails(m("e", "setAttributeNS", "u", "q", "1")), ...fails(m("e", "setAttributeNodeNS", "#ay")), ...fails(m("e", "setIdAttributeNode", "#ax")), m("e", "isReadOnly=", false),
  ...fails(m("e", "setIdAttributeNode", "#ay")), m("e", "setIdAttributeNode", null), ...fails(m("e", "setAttributeNodeNS", "#a9")), m("m", "map.setReadOnly", true, false), ...fails(m("m", "setNamedItem", "#av")), ...fails(m("m", "setNamedItemNS", "#av")), ...fails(m("m", "removeNamedItem", "b")), ...fails(m("m", "removeNamedItemNS", null, "b")), m("m", "map.setReadOnly", false, false),
  ...fails(m("m", "removeNamedItem", "z")), m("m", "internalRemoveNamedItem", "z", false), m("e", "setIdAttributeNode", "#ax"), m("m", "removeNamedItem", "b"), ...state("ax"), get("d", "identifiers"), m("m", "getLength"), m("m", "removeNamedItem", "a"), m("m", "removeNamedItem", "c"), m("m", "getLength"), m("m", "item", 0),
  m("d", "setStrictErrorChecking", false), m("e", "isReadOnly=", true), m("e", "setAttribute", "q", "1"), m("e", "setAttributeNS", "u", "qq", "1"), m("e", "setAttributeNode", "#a9"), m("e", "setAttributeNodeNS", "#a9"), m("e", "setIdAttributeNode", "#ay"), get("d", "identifiers"),
]);
both("elements: attributes by namespace", () => [
  el("e"), m("e", "getAttributeNodeNS", "u", "a"), m("e", "setAttributeNS", "u", "p:a", "1"), m("e", "setAttributeNS", "u", "q:a", "2"), m("e", "setAttributeNS", null, "a", "3"), m("e", "setAttributeNS", "v", "b", "4"), m("e", "setAttributeNS", "w", "b", "5"), m("e", "setAttribute", "dom1", "6"), m("e", "setAttributeNS", null, "dom1", "7"), m("e", "setAttributeNS", "u", null, "8"),
  as(m("e", "getAttributes"), "m"), m("m", "getLength"), ...[0, 1, 2, 3, 4].flatMap((i) => [as(m("m", "item", i), "a" + i), m("a" + i, "toString"), m("a" + i, "getNamespaceURI"), m("a" + i, "getLocalName")]),
  ...[["u", "a"], [null, "a"], ["v", "b"], ["w", "b"], [null, "dom1"], ["u", null], [null, null], ["z", "a"], ["", "a"]].flatMap(([u, l]) => [m("e", "getAttributeNodeNS", u, l), m("m", "getNamedItemNS", u, l)]),
  attrNS("ax", "u", "r:a"), m("ax", "setValue", "9"), m("e", "setAttributeNodeNS", "#ax"), ...state("ax", "a3"), m("e", "setAttributeNodeNS", "#ax"), el("e1"), ...fails(m("e1", "setAttributeNodeNS", "#ax")), attrNS("ay", "u", "y"), m("e1", "setAttributeNodeNS", "#ay"), m("e1", "setAttributeNodeNS", null),
  ...fails(m("m", "removeNamedItemNS", "u", "none")), m("m", "internalRemoveNamedItemNS", "u", "none", false), m("e", "setIdAttributeNode", "#ax"), get("d", "identifiers"), m("m", "removeNamedItemNS", "u", "a"), ...state("ax"), get("d", "identifiers"), m("m", "removeNamedItemNS", "v", "b"), m("m", "removeNamedItemNS", null, "dom1"), m("m", "getLength"), as(m("e1", "getAttributes"), "m1"), m("m1", "removeNamedItemNS", "u", "y"),
]);
both("maps: NamedNodeMapImpl", (cls) => [
  doc(cls, "d9"), as(m("d", "createDocumentType", "y", null, null), "y"), as(m("y", "getEntities"), "m"), m("m", "getLength"), m("m", "item", 0), m("m", "getNamedItem", "a"), m("m", "getNamedItemNS", null, "a"),
  ...["b", "d", "a", "c"].flatMap((n) => [as(m("d", "createEntity", n), "n" + n), m("m", "setNamedItem", "#n" + n)]), ...[0, 1, 2, 3, 4, -1].map((i) => m("m", "item", i)), ...["a", "b", "c", "d", "e", "", "bb", null].map((n) => m("m", "getNamedItem", n)), m("m", "getNamedItemNS", null, "b"), m("m", "getNamedItemNS", "u", "b"),
  as(m("d", "createEntity", "b"), "nb2"), m("m", "setNamedItem", "#nb2"), m("m", "getNamedItem", "b"), as(m("d9", "createEntity", "b"), "n9"), ...fails(m("m", "setNamedItem", "#n9")), ...fails(m("m", "setNamedItemNS", "#n9")), m("m", "setNamedItem", null),
  make(P + "NamedNodeMapImpl", "(%NodeImpl)V", ["#y"], "m1"), attrNS("a1", "u", "p:x"), attrNS("a2", "u", "q:x"), attrNS("a3", "v", "q:x"), attr("a4", "p:x"), ...["a1", "a1", "a2", "a3", "a4"].map((a) => m("m1", "setNamedItemNS", "#" + a)), m("m1", "getLength"), ...[0, 1, 2, 3].map((i) => m("m1", "item", i)),
  as(m("m1", "cloneMap", "#y"), "m2"), m("m2", "getLength"), m("m1", "map.setReadOnly", true, true), ...state("a2"), ...fails(m("m1", "setNamedItem", "#a1")), ...fails(m("m1", "setNamedItemNS", "#a1")), m("m1", "map.setReadOnly", false, false), ...state("a2"), make(P + "NamedNodeMapImpl", "(%NodeImpl)V", ["#y"], "m3"), m("m3", "map.setReadOnly", true, true), as(m("m3", "cloneMap", "#y"), "m4"), m("m4", "getLength"),
]);
/** A document type whose element definition "e" has the defaults given, in the document's place for it. */
const defaults = (...attrs: Step[]): Step[] => [as(m("d", "createDocumentType", "y", null, null), "y"), as(m("d", "createElementDefinition", "e"), "q"), as(m("q", "getAttributes"), "qm"), ...attrs, as(m("y", "getElements"), "ym"), m("ym", "setNamedItem", "#q"), ...add("d", "y")];
both("defaults: the attributes of a declared element", () => [
  ...defaults(attr("a1", "a"), m("a1", "setValue", "da"), m("a1", "setSpecified", false), m("qm", "setNamedItem", "#a1"), attrNS("a2", "u", "p:b"), m("a2", "setValue", "db"), m("a2", "setIdAttribute", true), m("a2", "setSpecified", false), m("qm", "setNamedItem", "#a2")),
  el("e"), m("e", "getDefaultAttributes"), as(m("e", "getAttributes"), "m"), m("m", "getLength"), m("m", "hasDefaults"), as(m("m", "item", 0), "a3"), as(m("m", "item", 1), "a4"), ...state("a3", "a4"), m("a4", "getNodeName"),
  // Removed, a default comes back; an id comes back as one.
  m("m", "removeNamedItem", "a"), ...state("a3"), as(m("m", "getNamedItem", "a"), "a5"), ...state("a5"), m("a5", "getValue"), m("m", "removeNamedItem", "p:b"), get("d", "identifiers"), as(m("m", "getNamedItem", "p:b"), "a6"), ...state("a6", "a4"), m("m", "removeNamedItemNS", "u", "b"), get("d", "identifiers"), as(m("m", "getNamedItemNS", "u", "b"), "a7"), ...state("a7", "a6"),
  m("e", "setAttribute", "a", "set"), m("e", "setAttribute", "z", "own"), m("m", "removeNamedItem", "z"), m("m", "getLength"), m("e", "setAttributeNS", "n", "own", "1"), m("m", "removeNamedItemNS", "n", "own"), m("m", "getLength"), m("m", "removeNamedItemNS", null, "a"), m("m", "getNamedItem", "a"),
  // Two attributes of the default's name: the default waits for the last.
  attrNS("a8", "w", "p:b"), m("e", "setAttributeNodeNS", "#a8"), m("m", "getLength"), m("m", "removeNamedItemNS", "w", "b"), m("m", "getLength"), attrNS("a9", "w", "p:b"), m("e", "setAttributeNodeNS", "#a9"), m("m", "removeNamedItem", "p:b"), m("m", "getLength"), m("m", "item", 1), m("m", "removeNamedItem", "p:b"), m("m", "getLength"),
  // A copy of the element keeps its map's mark; one whose definition is gone gets nothing back.
  as(m("e", "cloneNode", true), "e1"), as(m("e1", "getAttributes"), "m1"), m("m1", "hasDefaults"), m("m1", "getLength"), m("d", "removeChild", "#y"), m("m1", "removeNamedItem", "a"), m("m1", "getLength"), m("e", "setIdAttributeNode", "#a5"), m("m", "removeNamedItemNS", "u", "b"), m("m", "getLength"), el("e2", "e"), m("e2", "getAttributes"), m("e2", "getDefaultAttributes"),
]);
both("defaults: declared after the element was made", () => [
  el("e"), attr("a", "a"), m("a", "setValue", "own"), m("e", "setAttributeNode", "#a"), as(m("e", "getAttributes"), "m"), m("m", "hasDefaults"), ...defaults(attr("a1", "a"), m("a1", "setValue", "da"), m("qm", "setNamedItem", "#a1")),
  as(m("e", "getDefaultAttributes"), "dm"), m("dm", "getLength"), m("m", "removeNamedItem", "a"), m("m", "getLength"), m("m", "findNamePoint/ns", null, "a"), m("e", "setAttribute", "a", "x"), m("m", "findNamePoint/ns", null, "a"), m("m", "findNamePoint/ns", null, "b"), m("m", "findNamePoint/ns", "u", null),
]);
// A map with no Vector yet, asked directly: its callers read only the sign.
both("maps: findNamePoint in a map never filled", () => [el("e"), as(m("e", "getAttributes"), "m"), m("m", "findNamePoint/ns", "u", "a")]);
both("flags: read-only kept by normalized, and normalized after a child goes", () => [
  el("e"), m("e", "isReadOnly=", true), m("e", "isNormalized=", true), m("e", "isReadOnly"), m("e", "isNormalized=", false), m("e", "isReadOnly"), get("e", "flags"),
  el("e1"), el("e2"), text("t1"), text("t2"), ...add("e1", "t1", "e2", "t2"), m("e1", "isNormalized"), m("e1", "removeChild", "#e2"), m("e1", "isNormalized"), ...state("e1", "t1", "t2"),
]);
both("defaults: an element not declared, one with no attributes, and a map given defaults", () => [
  ...defaults(), el("e"), as(m("e", "getAttributes"), "m"), m("m", "hasDefaults"), m("m", "getLength"), el("eo", "other"), m("eo", "getDefaultAttributes"), m("eo", "getAttributes"), make(P + "AttributeMap", "(%ElementImpl%NamedNodeMapImpl)V", ["#e", "#qm"], "m1"), m("m1", "hasDefaults"), attr("a1", "a"), m("qm", "setNamedItem", "#a1"), make(P + "AttributeMap", "(%ElementImpl%NamedNodeMapImpl)V", ["#e", "#qm"], "m2"), m("m2", "hasDefaults"), m("m2", "cloneContent", "#qm"), m("m2", "getLength"), m("m2", "cloneContent", "#m1"), m("m1", "cloneMap", "#y"),
  as(m("q", "cloneNode", true), "q1"), m("q1", "getAttributes"), as(m("q1", "getAttributes"), "qm1"), m("qm1", "getLength"),
]);

// types and entities
both("types: entities, notations and element definitions", () => [
  as(m("d", "createDocumentType", "y", "pub", "sys"), "y"), m("y", "getPublicId"), m("y", "getSystemId"), m("y", "setInternalSubset", "<!ENTITY n 'x'>"), as(m("y", "getEntities"), "m"), as(m("y", "getNotations"), "mo"), as(m("y", "getElements"), "mq"),
  as(m("d", "createEntity", "n"), "n"), m("m", "setNamedItem", "#n"), as(m("d", "createNotation", "o"), "o"), m("mo", "setNamedItem", "#o"), as(m("d", "createElementDefinition", "q"), "q"), m("mq", "setNamedItem", "#q"), m("y", "setReadOnly", true, true), ...state("y", "n", "o", "q"), m("mo", "isReadOnly"), m("y", "setReadOnly", false, false), ...state("y", "n", "o", "q"),
  as(m("y", "cloneNode", true), "y1"), m("y1", "getPublicId"), as(m("y1", "getEntities"), "m1"), m("m1", "getLength"), as(m("m1", "item", 0), "n1"), ...state("y1", "n1"), as(m("y1", "getNotations"), "mo1"), m("mo1", "getLength"), as(m("y1", "getElements"), "mq1"), m("mq1", "getLength"),
  // An entity is made read-only; a notation that is refuses its ids.
  m("n", "isReadOnly=", false), m("n", "setPublicId", "np"), m("n", "setSystemId", "ns"), m("n", "setNotationName", "nn"), m("n", "getPublicId"), m("n", "getSystemId"), m("n", "getNotationName"), m("n", "getBaseURI"), m("d", "setDocumentURI", "file:///doc"), m("n", "getBaseURI"), m("n", "setBaseURI", "file:///own"), m("n", "getBaseURI"), as(m("n", "cloneNode", true), "n2"), ...state("n2"), as(m("n", "cloneNode", false), "n3"), ...state("n3"),
  m("o", "setPublicId", "op"), m("o", "setSystemId", "os"), m("o", "getPublicId"), m("o", "getSystemId"), m("o", "isReadOnly=", true), ...fails(m("o", "setPublicId", "x")), ...fails(m("o", "setSystemId", "x")), as(m("o", "cloneNode", true), "o1"), ...state("o1"), m("o1", "getPublicId"),
]);
both("entity references: their children come from the entity", () => [
  as(m("d", "createEntityReference", "n"), "r0"), m("r0", "getBaseURI"), m("r0", "hasChildNodes"), ...state("r0"), as(m("d", "createDocumentType", "y", null, null), "y"), as(m("y", "getEntities"), "m"), ...add("d", "y"), as(m("d", "createEntityReference", "n"), "r1"), m("r1", "getBaseURI"), m("r1", "hasChildNodes"), ...state("r1"),
  as(m("d", "createEntity", "n"), "n"), m("n", "isReadOnly=", false), text("t1"), el("e1"), as(m("d", "createEntityReference", "other"), "r9"), ...add("n", "t1", "e1", "r9"), m("n", "setReadOnly", true, true), m("n", "setBaseURI", "file:///n"), m("m", "setNamedItem", "#n"),
  as(m("d", "createEntityReference", "n"), "r2"), m("r2", "getBaseURI"), as(m("r2", "getFirstChild"), "t2"), m("t2", "getNodeValue"), as(m("t2", "getNextSibling"), "e2"), ...state("r2", "t2", "e2", "t1"), m("r2", "getLength"), ...fails(m("r2", "removeChild", "#t2")), m("t2", "getNodeName"), ...fails(m("t2", "setNodeValue", "x")),
  as(m("r2", "cloneNode", true), "r3"), ...state("r3"), m("r3", "getLength"), as(m("r2", "cloneNode", false), "r4"), ...state("r4"), m("r4", "getLength"), as(m("d", "createEntityReference", "n"), "r5"), as(m("r5", "cloneNode", false), "r6"), ...state("r5", "r6"), m("r2", "setBaseURI", "file:///r"), m("r2", "getBaseURI"),
  as(m("d", "createEntityReference", "n"), "r7"), m("r7", "setReadOnly", false, true), ...state("r7"), as(m("r7", "getFirstChild"), "t7"), ...state("t7"), m("r7", "setReadOnly", true, false), ...state("r7", "t7"),
]);

// copies
const tree = (d: string, p: string): Step[] => [
  as(m(d, "createDocumentType", "root", "pub", "sys"), "y" + p), as(m("y" + p, "getEntities"), "me" + p), as(m(d, "createEntity", "ent"), "n" + p), m("n" + p, "setPublicId", "np"), m("n" + p, "setSystemId", "ns"), m("n" + p, "setNotationName", "nn"), m("n" + p, "isReadOnly=", false), text("tn" + p, "in entity", d), ...add("n" + p, "tn" + p), m("me" + p, "setNamedItem", "#n" + p),
  as(m("y" + p, "getNotations"), "mo" + p), as(m(d, "createNotation", "not"), "o" + p), m("o" + p, "setPublicId", "op"), m("o" + p, "setSystemId", "os"), m("mo" + p, "setNamedItem", "#o" + p),
  as(m(d, "createComment", "com"), "c" + p), as(m(d, "createProcessingInstruction", "pi", "data"), "p" + p), as(m(d, "createElementNS", "u", "x:root"), "e" + p), ...add(d, "c" + p, "y" + p, "p" + p, "e" + p),
  m("e" + p, "setAttributeNS", "u", "x:ns", "1"), m("e" + p, "setAttribute", "plain", "2"), attr("a" + p, "kids", d), text("ta" + p, "k1", d), as(m(d, "createEntityReference", "ent"), "ra" + p), ...add("a" + p, "ta" + p, "ra" + p), m("e" + p, "setAttributeNode", "#a" + p), attr("au" + p, "unspecified", d), m("au" + p, "setValue", "3"), m("e" + p, "setAttributeNode", "#au" + p), m("au" + p, "setSpecified", false),
  attr("ai" + p, "id", d), m("ai" + p, "setValue", "the-id"), m("e" + p, "setAttributeNode", "#ai" + p), m("e" + p, "setIdAttributeNode", "#ai" + p), el("e1" + p, "kid", d), text("t" + p, "text", d), as(m(d, "createCDATASection", "cd"), "tc" + p), as(m(d, "createEntityReference", "ent"), "r" + p), ...add("e" + p, "e1" + p, "t" + p, "tc" + p, "r" + p),
];
/** The whole of a small tree, down the first children and along the siblings, with the attributes. */
const dump = (ref: string, depth: number, p: string): Step[] => {
  const out: Step[] = [m(ref, "toString"), m(ref, "getNodeType"), m(ref, "getNamespaceURI"), m(ref, "getLocalName"), m(ref, "getOwnerDocument"), get(ref, "flags")];
  if (depth > 0) {
    out.push(as(m(ref, "getFirstChild"), p + "0"));
    out.push(...dump(p + "0", depth - 1, p + "0"), as(m(p + "0", "getNextSibling"), p + "1"), ...dump(p + "1", depth - 1, p + "1"), as(m(p + "1", "getNextSibling"), p + "2"), ...dump(p + "2", 0, p + "2"), as(m(p + "2", "getNextSibling"), p + "3"), ...dump(p + "3", depth - 1, p + "3"));
  }
  return out;
};
const attributesOf = (ref: string, p: string): Step[] => [as(m(ref, "getAttributes"), "m" + p), m("m" + p, "getLength"), ...[0, 1, 2, 3].flatMap((i) => [as(m("m" + p, "item", i), "a" + p + i), m("a" + p + i, "toString"), m("a" + p + i, "getNamespaceURI"), m("a" + p + i, "getSpecified"), m("a" + p + i, "getLength"), get("a" + p + i, "flags")])];
both("copies: cloneNode of the document", () => [
  ...tree("d", "s"), as(m("d", "cloneNode", false), "d1"), m("d1", "getDocumentElement"), as(m("d", "cloneNode", true), "d2"), ...dump("d2", 2, "g"), as(m("d2", "getDocumentElement"), "eg"), ...attributesOf("eg", "g"), as(m("d2", "getDoctype"), "yg"), m("yg", "getPublicId"), as(m("yg", "getEntities"), "mg1"), as(m("mg1", "item", 0), "ng"), ...dump("ng", 1, "gn"), m("ng", "getPublicId"), m("ng", "getNotationName"), as(m("yg", "getNotations"), "mg2"), as(m("mg2", "item", 0), "og"), m("og", "getSystemId"), get("d2", "identifiers"), get("d2", "changes"),
  as(get("d2", "identifiers"), "h"), { call: "h", method: "get", desc: "(Ljava/lang/Object;)Ljava/lang/Object;", args: ["the-id"], as: "ei" } as Step, { same: ["ei", "eg"] }, as(m("es", "cloneNode", true), "e2"), ...dump("e2", 1, "gc"), ...attributesOf("e2", "gc"), as(m("es", "cloneNode", false), "e3"), m("e3", "hasChildNodes"), ...state("e2", "e3"), as(m("d", "clone"), "d3"), m("d3", "getDocumentElement"), m("d3", "getDoctype"), get("d3", "firstChild"),
]);
for (const [from, to] of [[CORE, FULL], [FULL, CORE]]) {
  scenario(`copies: importNode, from ${from.slice(P.length)} to ${to.slice(P.length)}`, [
    doc(from), doc(to, "d2"), ...tree("d", "s"), frag("f"), el("e8"), ...add("f", "e8"), as(m("d", "createElementDefinition", "q"), "q"),
    ...["es", "e1s", "as", "ais", "ts", "tcs", "rs", "ns", "ps", "cs", "f", "os"].flatMap((ref, i) => [as(m("d2", "importNode", "#" + ref, true, false, null), "i" + i), ...dump("i" + i, 1, "i" + i + "_"), m("d2", "importNode", "#" + ref, false, false, null)]), ...attributesOf("i0", "i"),
    ...fails(m("d2", "importNode", "#ys", true, false, null)), ...fails(m("d2", "importNode", "#d", true, false, null)), ...fails(m("d2", "importNode", "#q", true, false, null)), m("d2", "importNode", null, true, false, null), as(m("d2", "importNode", "#ys", true, true, null), "yi"), m("yi", "getNodeName"), m("yi", "getSystemId"), get("d2", "identifiers"),
    { hashtable: [], as: "h" }, as(m("d2", "importNode", "#es", false, false, "#h"), "ei"), get("d2", "identifiers"), { call: "h", method: "put", desc: "(Ljava/lang/Object;Ljava/lang/Object;)Ljava/lang/Object;", args: [{ ref: "es" }, "k1"] }, { call: "h", method: "put", desc: "(Ljava/lang/Object;Ljava/lang/Object;)Ljava/lang/Object;", args: [{ ref: "e1s" }, "k2"] }, as(m("d2", "importNode", "#es", true, false, "#h"), "ej"), get("d2", "identifiers"),
  ]);
}
scenario("copies: user data handlers", [
  doc(CORE), el("e"), text("t"), ...add("d", "e"), ...add("e", "t"), m("d", "callUserDataHandlers", "#e", "#t", 1), { hashtable: [], as: "u" }, set("d", "userData", "#u"), m("e", "cloneNode", true), { hashtable: [], as: "ue" },
  { call: "u", method: "put", desc: "(Ljava/lang/Object;Ljava/lang/Object;)Ljava/lang/Object;", args: [{ ref: "e" }, { ref: "ue" }] }, m("e", "cloneNode", true),
  { double: "userDataRecord", document: { ref: "d" }, data: "some data", handles: true, as: "ur" }, { double: "userDataRecord", document: { ref: "d" }, data: "no handler", handles: false, as: "un" }, { hashtable: [["k", { ref: "ur" }], ["z", { ref: "un" }]], as: "ut" },
  { call: "u", method: "put", desc: "(Ljava/lang/Object;Ljava/lang/Object;)Ljava/lang/Object;", args: [{ ref: "e" }, { ref: "ut" }] }, m("e", "cloneNode", true), m("d", "callUserDataHandlers", "#e", "#t", 2), doc(CORE, "d1"), m("d", "importNode", "#e", false, false, null), m("d", "cloneNode", false),
  // The document's own.
  ...[CORE, FULL].flatMap((cls, i) => [doc(cls, "dd" + i), { double: "userDataRecord", document: { ref: "dd" + i }, data: "of the document", handles: true, as: "ud" + i }, { hashtable: [["k", { ref: "ud" + i }]], as: "udt" + i }, { hashtable: [], as: "uu" + i }, set("dd" + i, "userData", "#uu" + i),
    { call: "uu" + i, method: "put", desc: "(Ljava/lang/Object;Ljava/lang/Object;)Ljava/lang/Object;", args: [{ ref: "dd" + i }, { ref: "udt" + i }] }, m("dd" + i, "cloneNode", false)] as Step[]),
] as Step[], { err: true });

// text
both("text: the character data", () => [
  text("t", "abc"), m("t", "getLength"), m("t", "appendData", "def"), m("t", "getData"), m("t", "appendData", null), m("t", "setData", "x"), m("t", "getNodeValue"), m("t", "replaceData", "rep"), m("t", "getData"), m("t", "removeData"), m("t", "getData"), m("t", "setNodeValue", null), m("t", "getLength"), m("t", "appendData", "after null"), m("t", "getData"),
  m("t", "setIgnorableWhitespace", true), m("t", "isIgnorableWhitespace"), m("t", "setIgnorableWhitespace", false), m("t", "isIgnorableWhitespace"), m("t", "isReadOnly=", true), ...fails(m("t", "appendData", "x")), ...fails(m("t", "setData", "x")), as(m("t", "cloneNode", true), "t1"), ...state("t1"), m("t1", "getData"),
  as(m("d", "createProcessingInstruction", "p", "data"), "p"), m("p", "setBaseURI", "b"), as(m("p", "cloneNode", true), "p1"), m("p1", "toString"), get("p1", "baseURI"),
]);

// errors
const FORMATTER = P + "DOMMessageFormatter";
const format = (domain: string | null, key: string | null, args: unknown): Step => ({ static: FORMATTER, method: "formatMessage", desc: expand("(S!S![Ljava/lang/Object;)S!"), args: [domain, key, args] });
const DOM = "http://www.w3.org/dom/DOMTR";
const SER = "http://apache.org/xml/serializer";
scenario("errors: DOMMessageFormatter", [
  doc(CORE), attr("a"), as(m("d", "createComment", "c"), "c"), set("a", "value", "#c"), ...["DOMSTRING_SIZE_ERR", "INDEX_SIZE_ERR", "NO_DATA_ALLOWED_ERR", "INUSE_ATTRIBUTE_ERR", "SYNTAX_ERR", "UNSPECIFIED_EVENT_TYPE_ERR", "FEATURE_NOT_FOUND"].map((k) => format(DOM, k, null)),
  format(DOM, "FEATURE_NOT_FOUND", ["f1"]), format(DOM, "UNSPECIFIED_EVENT_TYPE_ERR", []), format(DOM, "FEATURE_NOT_FOUND", []), format(DOM, "FEATURE_NOT_FOUND", [null]), format(DOM, "FEATURE_NOT_FOUND", [{ ref: "a" }]), format(DOM, "none", null), format(DOM, null, null), format(SER, "ArgumentIsNull", ["x"]), format(SER, "ArgumentIsNull", null), format(SER, "ArgumentIsNull", [{ ref: "a" }]), format("other", "k", null), format(null, "k", null),
]);
const FEATURES = ["Core", "core", "XML", "xml", "LS-Load", "Events", "MutationEvents", "Traversal", "Range", "HTML", ""];
for (const cls of ["CoreDOMImplementationImpl", "DOMImplementationImpl"]) {
  scenario(`implementation: ${cls}`, [doc(cls === "DOMImplementationImpl" ? FULL : CORE), as(m("d", "getImplementation"), "i"), { static: P + cls, method: "getDOMImplementation", desc: expand("()@DOMImplementation"), args: [], as: "i1" }, { same: ["i", "i1"] }, get("i", "free"),
    ...FEATURES.flatMap((f) => [null, "", "1.0", "2.0", "3.0"].map((v) => m("i", "hasFeature", f, v))), m("i", "hasFeature", null, "1.0")]);
}
const XPE = "org.apache.xerces.xni.parser.XMLParseException";
const WRAPPER = "org.apache.xerces.util.DOMErrorHandlerWrapper";
const report = (method: string, pe: string): Step => ({ call: "h", method, desc: `(${S}${S}L${XPE.replace(/\./g, "/")};)V`, args: ["domain", "key", { ref: pe }] });
scenario("errors: DOMErrorHandlerWrapper, its own handler", [
  doc(CORE), el("e"), { double: "xmlLocator", as: "loc" }, { double: "xmlLocatorBare", as: "bare" }, ...([["pe", { ref: "loc" }, "the message"], ["pb", { ref: "bare" }, "bare"], ["pn", null, null]] as const).map(([ref, loc, msg]) => ({ new: XPE, desc: `(Lorg/apache/xerces/xni/XMLLocator;${S})V`, args: [loc, msg], as: ref }) as Step),
  make(WRAPPER, "()V", [], "h"), get("h", "eStatus"), report("warning", "pe"), set("h", "fDomErrorHandler", "#h"), report("warning", "pe"), report("error", "pe"), get("h", "eStatus"), report("fatalError", "pe"), get("h", "eStatus"), set("h", "fCurrentNode", "#e"), report("warning", "pb"), report("error", "pb"), report("fatalError", "pb"), report("warning", "pn"), report("error", "pn"), report("fatalError", "pn"),
  as(get("h", "fDOMError"), "er"), m("er", "getSeverity"), m("er", "getMessage"), as(m("er", "getLocation"), "lo"), ...["getLineNumber", "getColumnNumber", "getOffset", "getErrorNode", "getUri"].map((g) => m("lo", g)), get("er", "fException"), set("er", "fLocator", null), report("warning", "pe"), report("error", "pe"), report("fatalError", "pe"),
  make(P + "DOMErrorImpl", "()V", [], "er1"), m("er1", "getSeverity"), m("er1", "getLocation"), make(P + "DOMLocatorImpl", "()V", [], "lo1"), ...["getLineNumber", "getColumnNumber", "getOffset", "getErrorNode", "getUri"].map((g) => m("lo1", g)), ...["file:///a/b.xml", "b.xml", "a/"].flatMap((u) => [set("lo1", "fUri", u), set("er1", "fLocator", "#lo1"), { call: "h", method: "handleError", desc: "(Lorg/apache/xerces/dom3/DOMError;)Z", args: [{ ref: "er1" }] } as Step]),
], { err: true });

// events
const TYPES = ["DOMAttrModified", "DOMSubtreeModified", "DOMCharacterDataModified", "DOMNodeInserted", "DOMNodeInsertedIntoDocument", "DOMNodeRemoved", "DOMNodeRemovedFromDocument"];
const lcount = (type: string, counts: Partial<Record<"captures" | "bubbles" | "defaults", number>>): Step[] => [{ static: P + "LCount", method: "lookup", desc: expand("(S!)%LCount"), args: [type], as: "n_" + type }, ...Object.entries(counts).map(([k, v]) => set("n_" + type, k, v))];
interface Listener { on: string; type: string; capture?: boolean; does?: "stop" | "prevent"; clears?: string; throws?: string }
/** The listeners put in the document's table: one Vector for each node, in order. */
const listen = (...ls: Listener[]): Step[] => {
  const out: Step[] = [{ hashtable: [], as: "ht" }, set("d", "eventListeners", "#ht")];
  for (const on of [...new Set(ls.map((l) => l.on))]) {
    const mine = ls.filter((l) => l.on === on);
    out.push({ vector: [], as: "lv_" + on });
    mine.forEach((l, i) => out.push({ double: "domListenerEntry", document: { ref: "d" }, type: l.type, capture: l.capture === true, ...(l.does ? { does: l.does } : {}), ...(l.clears ? { clears: { ref: "lv_" + l.clears } } : {}), ...(l.throws ? { throws: { ref: l.throws } } : {}), as: `l_${on}_${i}` } as unknown as Step));
    out.push({ vector: mine.map((_, i) => ({ ref: `l_${on}_${i}` })), as: "lv2_" + on }, { call: "ht", method: "put", desc: "(Ljava/lang/Object;Ljava/lang/Object;)Ljava/lang/Object;", args: [{ ref: on }, { ref: "lv2_" + on }] });
  }
  return out;
};
const EVENTS = { err: true, clock: "1230768000000" } as const;
const family: Step[] = [doc(FULL), el("e"), el("e1"), el("e2"), text("t"), ...add("d", "e"), ...add("e", "e1"), ...add("e1", "e2"), ...add("e2", "t")];
const event = (ref: string, type: string | null, bubbles = true, cancelable = true): Step[] => [make(P + "events.EventImpl", "()V", [], ref), m(ref, "initEvent", type, bubbles, cancelable)];
const eventState = (ref: string): Step[] => ["type", "target", "currentTarget", "eventPhase", "initialized", "bubbles", "cancelable", "stopPropagation", "preventDefault", "timeStamp"].map((f) => get(ref, f));
scenario("events: dispatchEvent refuses or has nobody to tell", [
  ...family, m("e2", "dispatchEvent", null), make(P + "events.EventImpl", "()V", [], "v"), ...eventState("v"), ...fails(m("e2", "dispatchEvent", "#v")), m("v", "initEvent", null, true, true), ...fails(m("e2", "dispatchEvent", "#v")), m("v", "initEvent", "", true, true), ...fails(m("e2", "dispatchEvent", "#v")), m("v", "initEvent", "click", false, true), m("v", "getType"), m("e2", "dispatchEvent", "#v"), ...eventState("v"), m("d", "getEventListeners", "#e"),
  set("v", "preventDefault", true), m("e2", "dispatchEvent", "#v"), ...lcount("click", { defaults: 1 }), m("e2", "dispatchEvent", "#v"), ...eventState("v"), ...lcount("click", { captures: 1, bubbles: 1 }), m("e2", "dispatchEvent", "#v"), ...eventState("v"), doc(CORE, "d1"), el("e9", "e9", "d1"), m("e9", "dispatchEvent", "#v"),
], EVENTS);
const click = (on: string, capture = false, extra: Partial<Listener> = {}): Listener => ({ on, type: "click", capture, ...extra });
const CLICKS: [string, boolean, Listener[]][] = [
  ["every node, both phases", true, ["d", "e", "e1", "e2"].flatMap((n) => [click(n, true), click(n, false)])],
  ["an event that does not bubble", false, ["d", "e", "e1", "e2"].flatMap((n) => [click(n, true), click(n, false)])],
  ["two on one node, and another type", true, [click("e2"), { on: "e2", type: "other" }, click("e2"), click("e", true), { on: "e", type: "other", capture: true }, click("e"), { on: "e", type: "other" }]],
  ["stopped in the capture phase", true, [click("d", true), click("e", true, { does: "stop" }), click("e", true), click("e1", true), click("e2"), click("d")]],
  ["stopped at the target", true, [click("e2", false, { does: "stop" }), click("e2"), click("e1")]],
  ["stopped while it bubbles", true, [click("e2"), click("e1", false, { does: "stop" }), click("e1"), click("e")]],
  ["prevented", true, [click("e2", false, { does: "prevent" }), click("e1")]],
];
for (const [name, bubbles, ls] of CLICKS) scenario(`events: ${name}`, [...family, ...lcount("click", { captures: 1, bubbles: 1 }), ...listen(...ls), ...event("v", "click", bubbles), m("e2", "dispatchEvent", "#v"), ...eventState("v"), m("e", "dispatchEvent", "#v"), m("d", "dispatchEvent", "#v")], EVENTS);
scenario("events: listeners that throw", [...family, { new: "org.apache.xerces.xni.XNIException", desc: `(${S})V`, args: ["from a listener"], as: "ex" }, ...lcount("click", { captures: 1, bubbles: 1 }), ...listen(...["d", "e", "e1", "e2"].flatMap((n) => [click(n, true, { throws: "ex" }), click(n, false, { throws: "ex" })])), ...event("v", "click"), m("e2", "dispatchEvent", "#v")], EVENTS);
// A listener taken out while the event is with its node: the Vector the loop copied still has it, the live one not.
for (const [name, at, capture] of [["in the capture phase", "e", true], ["at the target", "e2", false], ["while it bubbles", "e1", false]] as const) {
  scenario(`events: a listener removed ${name}`, [...family, ...lcount("click", { captures: 1, bubbles: 1 }), { hashtable: [], as: "ht" }, set("d", "eventListeners", "#ht"), { vector: [], as: "lv" },
    { double: "domListenerEntry", document: { ref: "d" }, type: "click", capture, as: "l1" } as unknown as Step, { double: "domListenerEntry", document: { ref: "d" }, type: "click", capture, clears: { ref: "lv" }, as: "l2" } as unknown as Step,
    ...["l1", "l2"].map((l) => ({ call: "lv", method: "addElement", desc: "(Ljava/lang/Object;)V", args: [{ ref: l }] }) as Step), { call: "ht", method: "put", desc: "(Ljava/lang/Object;Ljava/lang/Object;)Ljava/lang/Object;", args: [{ ref: at }, { ref: "lv" }] }, ...event("v", "click"), m("e2", "dispatchEvent", "#v"), m("e2", "dispatchEvent", "#v")], EVENTS);
}
const watch = (...nodes: string[]): Step[] => listen(...nodes.flatMap((n) => TYPES.map((type) => ({ on: n, type }))));
const MUTATIONS: Step[] = [
  el("e3"), text("t3"), ...add("e2", "e3"), ...add("e3", "t3"), m("t3", "setNodeValue", "changed"), m("t3", "appendData", "+"), m("e2", "insertBefore", "#e3", "#t"), m("e2", "removeChild", "#t"), m("e", "removeChild", "#e1"), ...add("e", "e1"), ...add("e3", "t"),
  m("e2", "setAttribute", "a", "1"), as(m("e2", "getAttributeNode", "a"), "a"), m("a", "setValue", "2"), m("a", "getLength"), text("t4"), ...add("a", "t4"), m("t4", "setNodeValue", "4"), m("a", "setValue", "5"), ...fails(m("a", "removeChild", "#t4")), ...add("a", "t4"), m("a", "removeChild", "#t4"), as(m("a", "getFirstChild"), "t6"), m("a", "removeChild", "#t6"), attr("a1", "a"), m("a1", "setValue", "new"), m("e2", "setAttributeNode", "#a1"), as(m("e2", "getAttributes"), "m"), m("m", "removeNamedItem", "a"), m("e2", "setAttributeNS", "u", "x:b", "ns"), m("m", "removeNamedItemNS", "u", "b"),
  // A reference inside an attribute: its attribute is found through it. One that is in nothing.
  as(m("d", "createEntityReference", "r"), "r"), m("r", "hasChildNodes"), m("r", "isReadOnly=", false), m("e2", "setAttributeNode", "#a"), ...add("a", "r"), text("t5"), ...add("r", "t5"), m("t5", "setNodeValue", "in a reference"), m("r", "removeChild", "#t5"), attr("a2"), ...add("a2", "t5"), m("t5", "setNodeValue", "no element"), m("a2", "setValue", "x"), m("a2", "setValue", "y"), as(m("d", "createEntityReference", "r2"), "r2"), m("r2", "hasChildNodes"), m("r2", "isReadOnly=", false), ...add("r2", "t5"), m("r2", "removeChild", "#t5"),
  // Outside the document, and with a subtree that has attributes.
  el("e5"), el("e6"), ...add("e5", "e6"), m("e6", "setAttribute", "z", "1"), m("e5", "removeChild", "#e6"), ...add("e", "e6"), m("e", "removeChild", "#e6"), m("a", "setIdAttribute", true), m("a", "setValue", "id1"), m("a", "setValue", "id2"), get("d", "identifiers"), m("e1", "cloneNode", true), m("d", "cloneNode", true), get("d", "savedEnclosingAttr"),
  // A null value becomes a text with none, and the next change reads it: new StringBuffer(null) and a NullPointerException when the attribute has a second child.
  attr("a3"), m("a3", "setValue", null), m("a3", "getValue"), text("t7"), m("a3", "appendChild", "#t7"), m("a3", "setValue", "z"),
];
for (const [name, counts] of [["counted", { captures: 1, bubbles: 1 }], ["counted by a default action only", { defaults: 1 }], ["not counted", {}]] as const) {
  scenario(`events: mutations, ${name}`, [...family, ...watch("d", "e", "e1", "e2"), ...TYPES.flatMap((t) => lcount(t, counts)), m("d", "setMutationEvents", true), m("d", "getMutationEvents"), ...MUTATIONS], EVENTS);
}
for (const t of TYPES) scenario(`events: mutations, only ${t}`, [...family, ...watch("d", "e", "e1", "e2"), ...lcount(t, { bubbles: 1 }), m("d", "setMutationEvents", true), ...MUTATIONS], EVENTS);
// The event goes to the inserted element, its attributes and its children, each with the listeners of its own.
scenario("events: a subtree that enters and leaves the document, its attribute told too", [...family, el("e7"), attr("a7"), text("t7"), ...add("e7", "t7"), m("a7", "setValue", "v"), m("e7", "setAttributeNode", "#a7"), ...watch("e", "e7", "a7", "t7"), ...TYPES.flatMap((t) => lcount(t, { bubbles: 1 })), m("d", "setMutationEvents", true), ...add("e", "e7"), m("e", "removeChild", "#e7")], EVENTS);
scenario("events: no enclosing attribute is saved with the events off", [...family, attr("a"), text("t8"), ...lcount("DOMAttrModified", { bubbles: 1 }), m("e", "setAttributeNode", "#a"), ...add("a", "t8"), get("d", "savedEnclosingAttr"), m("a", "removeChild", "#t8"), get("d", "savedEnclosingAttr"), m("d", "setMutationEvents", true), ...add("a", "t8"), get("d", "savedEnclosingAttr")], EVENTS);
scenario("events: mutations with the events off", [...family, ...watch("d", "e2"), ...TYPES.flatMap((t) => lcount(t, { bubbles: 1 })), ...MUTATIONS], EVENTS);
scenario("events: the attributes' shared text node", [...family, ...TYPES.flatMap((t) => lcount(t, { bubbles: 1 })), ...watch("d", "e"), attr("a"), attr("b", "b"), m("a", "setValue", "a1"), m("b", "setValue", "b1"), m("e", "setAttributeNode", "#a"), m("d", "setMutationEvents", true), m("a", "setValue", "a2"), ...state("a"), m("b", "setValue", "b2"), m("a", "setValue", "a3"), m("a", "getLength"), m("e", "cloneNode", true), m("d", "saveEnclosingAttr", "#a"), get("d", "savedEnclosingAttr"), m("d", "saveEnclosingAttr", "#t"), get("d", "savedEnclosingAttr"), m("d", "saveEnclosingAttr", null)], EVENTS);

// A step with no arguments says so; the two sides need the list.
for (const s of scenarios) for (const st of s.steps) if ((st.new !== undefined || st.call !== undefined || st.static !== undefined) && st.args === undefined) st.args = [];

process.stdout.write(JSON.stringify(scenarios) + "\n");
