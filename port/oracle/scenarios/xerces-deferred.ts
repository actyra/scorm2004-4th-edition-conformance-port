/**
 * Scenarios for Xerces's deferred DOM (docs/design/cp-xml.md section 6 entry 14d): DeferredDocumentImpl's tables and the
 * deferred node classes, which take their names, values and children from the tables when they are first asked. Run by
 * oracle/call-oracle.js on Java 8, replayed by test/xerces-deferred.test.ts.
 *
 *   node --experimental-strip-types --no-warnings oracle/scenarios/xerces-deferred.ts > oracle/scenarios/xerces-deferred.json
 *
 * Reading a table empties it: a getter without a flag, or with true, clears the entry and drops a chunk of 2,048 whose
 * last entry it was. So each order of reading is a scenario of its own. getNodeValueString frees even when told not to:
 * it takes a text's link to the node before it, which cuts the tree there if the document has not been read yet.
 *
 * - tables: each create method, then each getter without freeing, with it, and again when the entry is gone.
 * - links: insertBefore, setAsLastChild, cloneNode, and the text and CDATA runs that getNodeValueString joins.
 * - chunks: the second chunk, a chunk freed and made again, and the tables past 32 chunks.
 * - definitions: lookupElementDefinition. It compares names with ==, so they are interned here, as the DTD scanner's are.
 * - walk: a whole document read through the DOM, first to last, last to first, and children before names.
 * - ids: the identifiers a document finds for itself, and those getNodeObject puts.
 * - types: each node getNodeObject makes, and the types it refuses.
 * - doctype: the children a document type sorts into its maps, and the one it prints about.
 */
import type { Scenario, Step } from "./messages.ts";
import { FULL, P, add, arg, as, attr, doc, el, expand, get, m, make, set, state, text } from "./dom-steps.ts";

const D = P + "DeferredDocumentImpl";

const TABLE: Record<string, string> = {
  createDeferredDocument: "()I", createDeferredDocumentType: "(S!S!S!)I", setInternalSubset: "(I;S!)V", createDeferredNotation: "(S!S!S!S!)I",
  createDeferredEntity: "(S!S!S!S!S!)I", getDeferredEntityBaseURI: "(I)S!", setEntityInfo: "(I;S!S!)V", setActualEncoding: "(I;S!)V",
  createDeferredEntityReference: "(S!S!)I", createDeferredElement: "(S!S!)I", setDeferredAttribute: "(I;S!S!S!Z)I",
  "createDeferredAttribute/3": "(S!S!Z)I", createDeferredAttribute: "(S!S!S!Z)I", createDeferredElementDefinition: "(S!)I", createDeferredTextNode: "(S!Z)I",
  createDeferredCDATASection: "(S!)I", createDeferredProcessingInstruction: "(S!S!)I", setDeferredPIBaseURI: "(I;S!)I", createDeferredComment: "(S!)I",
  cloneNode: "(IZ)I", appendChild: "(II)V", setIdAttributeNode: "(II)V", setIdAttribute: "(I)V", insertBefore: "(III)I", setAsLastChild: "(II)V",
  "getParentNode/Z": "(IZ)I", getLastChild: "(I)I", "getLastChild/Z": "(IZ)I", getPrevSibling: "(I)I", "getPrevSibling/Z": "(IZ)I",
  getRealPrevSibling: "(I)I", "getRealPrevSibling/Z": "(IZ)I", lookupElementDefinition: "(S!)I", getNodeObject: "(I)%DeferredNode",
  getNodeName: "(I)S!", "getNodeName/Z": "(IZ)S!", getNodeValueString: "(I)S!", "getNodeValueString/Z": "(IZ)S!", getNodeValue: "(I)S!", "getNodeValue/Z": "(IZ)S!",
  getNodeExtra: "(I)I", "getNodeExtra/Z": "(IZ)I", getNodeType: "(I)S", "getNodeType/Z": "(IZ)S", getNodeURI: "(I)S!", "getNodeURI/Z": "(IZ)S!",
  putIdentifier: "(S!I)V", getNodeIndex: "()I", synchronizeData: "()V", synchronizeChildren: "()V", ensureCapacity: "(I)V", createNode: "(S)I",
};
/** A call on the document's tables, or on a deferred node's own methods. */
const t = (name: string, args: unknown[] = [], ref = "d"): Step => {
  if (TABLE[name] === undefined) throw new Error("no descriptor for " + name);
  return { call: ref, method: name.replace(/\/.*$/, ""), desc: expand(TABLE[name].replace(/I;/g, "I")), args: args.map(arg) };
};

/** A node of a tree being built: its index in the tables, and its children and attributes, which the walk follows. */
interface Item { at: number; kids: Item[]; attrs: number }
/** Builds a tree in a document's tables. Indexes count up, so they are known here; the recording's returns confirm them. */
class Tree {
  readonly steps: Step[] = [];
  next = 0;
  private made(name: string, args: unknown[], entries = 1): Item {
    this.steps.push(t(name, args));
    const item = { at: this.next, kids: [], attrs: 0 };
    this.next += entries;
    return item;
  }
  document = (): Item => this.made("createDeferredDocument", []);
  doctype = (name: string | null, pub: string | null, sys: string | null): Item => this.made("createDeferredDocumentType", [name, pub, sys], 2);
  notation = (...a: (string | null)[]): Item => this.made("createDeferredNotation", a, 2);
  entity = (...a: (string | null)[]): Item => this.made("createDeferredEntity", a, 3);
  reference = (name: string, base: string | null): Item => this.made("createDeferredEntityReference", [name, base]);
  element = (uri: string | null, name: string): Item => this.made("createDeferredElement", [uri, name]);
  definition = (name: string): Item => this.made("createDeferredElementDefinition", [{ intern: name }]);
  text = (value: string | null, ignorable = false): Item => this.made("createDeferredTextNode", [value, ignorable]);
  cdata = (value: string | null): Item => this.made("createDeferredCDATASection", [value]);
  pi = (target: string, data: string | null): Item => this.made("createDeferredProcessingInstruction", [target, data]);
  comment = (value: string | null): Item => this.made("createDeferredComment", [value]);
  attribute = (name: string, uri: string | null, value: string | null, specified = true): Item => this.made("createDeferredAttribute", [name, uri, value, specified]);
  /** setDeferredAttribute: an attribute put on an element. */
  put(e: Item, name: string, uri: string | null, value: string | null, specified = true): Item {
    e.attrs++;
    return this.made("setDeferredAttribute", [e.at, name, uri, value, specified]);
  }
  kids(parent: Item, ...items: Item[]): Item {
    for (const k of items) this.steps.push(t("appendChild", [parent.at, k.at]));
    parent.kids.push(...items);
    return parent;
  }
  /** Any other step on the tables. */
  do(name: string, ...args: unknown[]): this {
    this.steps.push(t(name, args));
    return this;
  }
}

const scenarios: Scenario[] = [];
const scenario = (name: string, steps: Step[], extra: Partial<Scenario> = {}): void => {
  scenarios.push({ name, nodes: true, ...extra, steps } as Scenario);
};
const deferred = (namespaces: boolean, ref = "d"): Step => make(D, "(Z)V", [namespaces], ref);
/** The same steps with namespaces on and off: the two make different element and attribute classes. */
const both = (name: string, steps: (namespaces: boolean) => Step[]): void => {
  for (const ns of [true, false]) scenario(`${name}, namespaces ${ns ? "on" : "off"}`, [deferred(ns), ...steps(ns)]);
};

const READS = ["getNodeType", "getNodeName", "getNodeValue", "getNodeURI", "getNodeExtra", "getRealPrevSibling", "getLastChild"];
const peek = (i: number): Step[] => [...READS.map((r) => t(r + "/Z", [i, false])), t("getNodeValueString/Z", [i, false]), t("getPrevSibling/Z", [i, false]), t("getParentNode/Z", [i, false])];

/** A document with one of everything, as AbstractDOMParser builds one. */
function sample(b: Tree): { doc: Item; type: Item; root: Item } {
  const d = b.document();
  const type = b.doctype("root", "pub", "sys");
  b.do("setInternalSubset", type.at, "<!ENTITY g 'x'>");
  const note = b.notation("gif", "np", "ns", "nbase");
  const ent = b.entity("g", "ep", "es", null, "ebase");
  b.do("setEntityInfo", ent.at, "1.0", "UTF-8").do("setActualEncoding", ent.at, "UTF-16").do("getDeferredEntityBaseURI", ent.at);
  b.kids(ent, b.text("from entity"), b.comment("in entity"));
  const unparsed = b.entity("pic", null, "pic.gif", "gif", null);
  const def = b.definition("item");
  const given = b.attribute("kind", null, "plain", false);
  b.kids(def, given);
  b.kids(type, note, ent, unparsed, def);
  const root = b.element("urn:r", "r:root");
  b.put(root, "xmlns:r", "http://www.w3.org/2000/xmlns/", "urn:r");
  b.put(root, "id", null, "top");
  const item = b.element("", "item");
  const a = b.put(item, "r:code", "urn:r", "c1");
  b.kids(a, b.text("c"), b.reference("g", "abase"), b.text("1"));
  const one = b.put(item, "one", null, "single");
  b.kids(one, b.text("single"));
  const ref = b.reference("g", "rbase");
  b.kids(ref, b.text("from entity"), b.comment("in entity"));
  const cd = b.cdata("a<b");
  const empty = b.element(null, "empty");
  b.kids(item, b.text("one "), b.text("two "), b.text("three"), ref, cd, b.text("\n ", true), empty);
  const pi = b.pi("target", "data");
  b.do("setDeferredPIBaseURI", pi.at, "pibase");
  b.kids(root, b.text("\n", true), item, b.comment("inside"), pi);
  b.kids(d, b.pi("before", null), type, root, b.comment("after"));
  return { doc: d, type, root };
}

// tables
both("tables: every entry, read, freed and read again", () => {
  const b = new Tree();
  sample(b);
  const all = [...Array(b.next).keys()];
  return [...b.steps, get("d", "fNodeCount"), t("getNodeIndex"), ...all.flatMap(peek),
    // The getters without a flag are the freeing ones, except that getPrevSibling never frees.
    ...all.flatMap((i) => [...READS.map((r) => t(r, [i])), t("getPrevSibling", [i]), t("getNodeValueString", [i]), t("getParentNode/Z", [i, true])]),
    ...all.slice(0, 6).flatMap((i) => [...peek(i), ...READS.map((r) => t(r, [i]))])];
});
scenario("tables: no node, and the values that are not there", [deferred(true), ...peek(-1), ...READS.map((r) => t(r, [-1])), t("getNodeValueString", [-1]), t("getPrevSibling", [-1]), t("getNodeObject", [-1]),
  t("getDeferredEntityBaseURI", [-1]), t("lookupElementDefinition", [{ intern: "e" }]), t("createDeferredDocument"), t("lookupElementDefinition", [{ intern: "e" }]),
  t("createDeferredElement", [null, "e"]), t("setEntityInfo", [1, "1.0", "UTF-8"]), ...peek(1), t("createDeferredAttribute/3", ["a", "v", true]), t("createDeferredAttribute/3", ["b", null, false]), ...peek(2), ...peek(3),
  t("createDeferredTextNode", [null, false]), ...peek(4), t("createDeferredDocumentType", [null, null, null]), ...peek(5), ...peek(6),
  // An entry set again, to a value and to none.
  t("setInternalSubset", [5, "one"]), t("setInternalSubset", [5, "two"]), t("getNodeValue/Z", [6, false]), t("setInternalSubset", [5, null]), t("getNodeValue/Z", [6, false]), t("setInternalSubset", [5, null])]);
scenario("tables: a document that has made no node", [deferred(false), t("getNodeType/Z", [0, false]), t("getNodeName", [0]), t("getNodeObject", [0])]);

// links
both("links: inserting, and the last child set by itself", () => {
  const b = new Tree();
  const d = b.document(), e = b.element(null, "e");
  const [x, y, z, w] = [b.comment("x"), b.comment("y"), b.comment("z"), b.comment("w")];
  b.kids(d, e);
  b.do("insertBefore", e.at, x.at, -1).do("insertBefore", e.at, z.at, -1).do("insertBefore", e.at, y.at, z.at).do("insertBefore", e.at, w.at, x.at);
  const links = [e, x, y, z, w].flatMap((i) => [t("getPrevSibling/Z", [i.at, false]), t("getParentNode/Z", [i.at, false]), t("getLastChild/Z", [i.at, false])]);
  return [...b.steps, ...links, t("setAsLastChild", [e.at, y.at]), ...links, t("setAsLastChild", [e.at, -1]), ...links, t("setAsLastChild", [e.at, z.at]),
    as(m("d", "getDocumentElement"), "e"), m("e", "getLength"), as(m("e", "getFirstChild"), "c1"), m("c1", "getNodeValue"), as(m("c1", "getNextSibling"), "c2"), m("c2", "getNodeValue"), ...state("e", "c1", "c2")];
});
both("links: copies of a node, shallow and deep", () => {
  const b = new Tree();
  const d = b.document(), e = b.element("u", "p:e");
  const a = b.put(e, "a", null, "v", false);
  const inner = b.element(null, "in");
  b.kids(inner, b.text("t", true), b.comment("c"));
  b.kids(e, b.text("first"), b.text("second"), inner);
  const ent = b.entity("g", "p", "s", null, "base"), note = b.notation("n", "p", "s", "base");
  b.kids(d, e);
  const from = b.next;
  b.do("cloneNode", a.at, false).do("cloneNode", inner.at, false).do("cloneNode", inner.at, true).do("cloneNode", e.kids[0].at, true).do("cloneNode", ent.at, true).do("cloneNode", note.at, false).do("cloneNode", e.at, true);
  return [...b.steps, ...[...Array(24).keys()].flatMap((i) => peek(from + i)), get("d", "fNodeCount")];
});
for (const first of [true, false]) both(`links: runs of text, and a CDATA section's, ${first ? "each read by its index first" : "through the DOM only"}`, () => {
  const b = new Tree();
  const d = b.document(), e = b.element(null, "e");
  const cd = b.cdata("a"), bare = b.cdata("alone"), none = b.cdata(null);
  b.kids(cd, b.text("b"), b.text("c"));
  b.kids(e, b.text("1"), b.text("2"), b.text("3"), b.comment("-"), b.text("4"), cd, b.text("5"), b.text("6"), bare, none);
  b.kids(d, e);
  return [...b.steps, ...(first ? e.kids.flatMap((k) => [t("getPrevSibling", [k.at]), t("getNodeValueString/Z", [k.at, false])]) : []), as(m("d", "getDocumentElement"), "e"), m("e", "getLength"),
    ...["c1", "c2", "c3", "c4", "c5", "c6", "c7"].flatMap((r, i) => [as(i === 0 ? m("e", "getFirstChild") : m("c" + i, "getNextSibling"), r), m(r, "getNodeType"), m(r, "getNodeValue"), ...state(r)])];
});

// chunks
scenario("chunks: across the first boundary, a chunk freed, and one made again", [deferred(true), t("createDeferredDocument"), t("createDeferredElement", ["u", "e"]), t("appendChild", [0, 1]), set("d", "fNodeCount", 2046),
  ...["a", "b", "c", "d"].map((v) => t("createDeferredComment", [v])), ...[2046, 2047, 2048, 2049].map((i) => t("appendChild", [1, i])), ...[2046, 2047, 2048, 2049].flatMap(peek),
  // The second chunk's two values go, and the chunk with them; a read of it then finds none.
  t("getNodeValue", [2048]), t("getNodeValue/Z", [2049, false]), t("getNodeValue", [2049]), t("getNodeValue/Z", [2049, false]), t("getNodeValue", [2048]),
  t("getNodeType", [2048]), t("getNodeType", [2049]), t("getNodeType/Z", [2049, false]), t("getNodeType", [2049]), t("createDeferredComment", ["again"]), ...peek(2050), ...peek(2046)]);
both("chunks: each operation on nodes of the second chunk", () => {
  const b = new Tree();
  const d = b.document(), low = b.element(null, "low"), lowKid = b.comment("low kid");
  b.kids(low, lowKid);
  b.steps.push(set("d", "fNodeCount", 3000));
  b.next = 3000;
  const s = sample(b);
  const [x, y, z] = [b.comment("x"), b.comment("y"), b.comment("z")];
  b.do("insertBefore", s.root.at, x.at, -1).do("insertBefore", s.root.at, y.at, x.at).do("insertBefore", s.root.at, lowKid.at, y.at);
  const e = b.element(null, "ids"), a1 = b.put(e, "one", null, "v1"), a2 = b.put(e, "two", null, "v2"), c = b.put(low, "three", null, "v3");
  b.kids(s.root, e);
  // Under the document itself, not the second one the sample made.
  b.do("appendChild", d.at, s.type.at).do("appendChild", d.at, s.root.at);
  b.do("setIdAttributeNode", e.at, a1.at).do("setIdAttribute", a2.at).do("setIdAttribute", c.at).do("setAsLastChild", e.at, z.at);
  b.do("cloneNode", s.root.at, true).do("cloneNode", a1.at, false);
  const reads = READS.filter((g) => g !== "getLastChild").map((g) => g + "/Z");
  return [...b.steps, get("d", "fNodeCount"), ...[d, low, lowKid].flatMap((i) => peek(i.at)), ...[...Array(90).keys()].flatMap((i) => [...reads, "getLastChild/Z", "getParentNode/Z"].map((g) => t(g, [3000 + i, false]))),
    ...[s.root, s.type, x, e, a1].flatMap((i, k) => [as(t("getNodeObject", [i.at]), "n" + k), m("n" + k, "getNodeName"), m("n" + k, "getFirstChild"), m("n" + k, "getLength"), t("getNodeIndex", [], "n" + k)])];
});
scenario("chunks: the tables past 32", [deferred(false), t("ensureCapacity", [0]), t("ensureCapacity", [0]), t("createDeferredDocument"), t("createDeferredElement", ["u", "kept"]), t("ensureCapacity", [31]), t("ensureCapacity", [32]), t("ensureCapacity", [32]),
  ...peek(0), ...peek(1), set("d", "fNodeCount", 65536), t("createDeferredElement", ["v", "far"]), t("appendChild", [1, 65536]), ...peek(65536), ...peek(1), t("ensureCapacity", [63]), t("ensureCapacity", [64]), ...peek(65536), t("ensureCapacity", [200]), t("ensureCapacity", [-1])]);

// definitions
scenario("definitions: found, not found, and no document type", (() => {
  const b = new Tree();
  const look = (...names: string[]): void => { for (const n of names) b.do("lookupElementDefinition", { intern: n }); };
  const d = b.document(), e = b.element(null, "e");
  look("a");
  b.kids(d, e);
  look("a", "e");
  const y = b.doctype("e", null, null);
  b.kids(d, y, b.comment("after"));
  look("a");
  b.kids(y, b.definition("a"), b.notation("a", null, "s", null), b.definition("b"), b.definition("c"), b.entity("b", null, "s", null, null));
  look("a", "b", "c", "e", "zz");
  return [deferred(true), ...b.steps];
})());

// walk
type Order = "down" | "back" | "children first";
/** Reads a tree through the DOM. Adjacent text is one node there, so the model has more children than the walk finds: the rest are noRef. */
function walk(ref: string, item: Item, order: Order): Step[] {
  const own = ["getNodeType", "getNodeName", "getNodeValue", "getNamespaceURI", "getLocalName"].map((g) => m(ref, g));
  const attrs: Step[] = item.attrs === 0 ? [] : [as(m(ref, "getAttributes"), ref + "m"), m(ref + "m", "getLength"), ...[...Array(item.attrs + 1).keys()].flatMap((i) => {
    const a = `a${ref}${i}`;
    return [as(m(ref + "m", "item", i), a), t("getNodeIndex", [], a), ...(order === "children first" ? [as(m(a, "getFirstChild"), `t${a}`), m(`t${a}`, "getNodeValue"), as(m(`t${a}`, "getNextSibling"), `n${a}`), m(`n${a}`, "getNodeName")] : []),
      ...["getNodeName", "getNodeValue", "getNamespaceURI", "getLocalName", "getSpecified", "isIdAttribute", "getOwnerElement"].map((g) => m(a, g)), ...state(a)];
  })];
  const n = item.kids.length;
  const kids = item.kids.flatMap((k, i) => {
    const r = `n${ref}${order === "back" ? n - 1 - i : i}`, kid = order === "back" ? item.kids[n - 1 - i] : k;
    const prev = `n${ref}${order === "back" ? n - i : i - 1}`;
    const step = i === 0 ? m(ref, order === "back" ? "getLastChild" : "getFirstChild") : m(prev, order === "back" ? "getPreviousSibling" : "getNextSibling");
    return [as(step, r), t("getNodeIndex", [], r), ...walk(r, kid, order)];
  });
  const after = [get(ref, "flags"), m(ref, "isReadOnly")];
  return order === "children first" ? [...kids, ...attrs, ...own, ...after] : [...own, ...attrs, ...kids, ...after];
}
for (const order of ["down", "back", "children first"] as const) {
  both(`walk: a whole document, ${order}`, () => {
    const b = new Tree();
    const s = sample(b);
    return [...b.steps, ...walk("d", s.doc, order), m("d", "getDoctype"), m("d", "getDocumentElement"), ...state("d"), get("d", "changes")];
  });
}
both("walk: mutation events on, and the flag kept", () => {
  const b = new Tree();
  const s = sample(b);
  return [...b.steps, m("d", "setMutationEvents", true), as(m("d", "getDocumentElement"), "e"), m("d", "getMutationEvents"), as(m("e", "getFirstChild"), "t"), m("t", "getNodeValue"), as(m("t", "getNextSibling"), "e1"), m("e1", "getNodeName"), m("d", "getMutationEvents"),
    as(m("e1", "getAttributes"), "m"), as(m("m", "item", 0), "a"), as(m("m", "item", 2), "a2"), m("a", "getValue"), m("a", "getLength"), m("a2", "getValue"), m("a2", "getLength"), m("d", "getMutationEvents"), as(m("d", "getDoctype"), "y"), m("y", "getEntities"), m("d", "getMutationEvents"),
    m("y", "getLength"), get("d", "changes"), t("getNodeIndex", [], "e"), t("getNodeType/Z", [s.root.at, false])];
});
both("walk: names with colons, and the xmlns names", () => {
  const b = new Tree();
  const d = b.document();
  const e = b.element("u", "p:e:f");
  const names: [string, string | null][] = [["xmlns", null], ["xmlns:p", null], ["p:a", null], ["a", ""], ["b", "u"], [":c", null], ["xmlns:q", "given"], ["d:", ""]];
  for (const [name, uri] of names) b.put(e, name, uri, "v");
  const kids = [b.element(null, "x"), b.element("", ":y"), b.element("w", "z:")];
  b.kids(e, ...kids);
  b.kids(d, e);
  return [...b.steps, as(m("d", "getDocumentElement"), "e"), ...walk("e", e, "down")];
});
both("walk: a tree changed as it is read", () => {
  const b = new Tree();
  sample(b);
  return [...b.steps, as(m("d", "getDocumentElement"), "e"), el("e9", "new"), text("t9", "new"), as(m("e", "getFirstChild"), "t0"), m("e", "insertBefore", "#e9", "#t0"), ...state("e", "e9", "t0"), as(m("t0", "getNextSibling"), "e1"), m("e1", "appendChild", "#t9"), m("e1", "getLength"),
    m("e1", "setAttribute", "kind", "given"), attr("a9", "a9"), m("e1", "setAttributeNode", "#a9"), as(m("e1", "getAttributes"), "m"), m("m", "getLength"), as(m("e", "cloneNode", true), "e2"), m("e2", "getNodeName"), m("e2", "getLength"), as(m("e2", "getFirstChild"), "e3"), m("e3", "getNodeName"),
    m("e", "removeChild", "#e1"), ...state("e", "e1"), m("d", "removeChild", "#e"), m("d", "getDocumentElement"), get("d", "changes")];
});

// ids
const found = (...names: string[]): Step[] => [as(get("d", "identifiers"), "h"), ...names.map((n): Step => ({ call: "h", method: "get", desc: expand("(Ljava/lang/Object;)Ljava/lang/Object;"), args: [n] }))];
both("ids: found by the document, before its tree is read", () => {
  const b = new Tree();
  const d = b.document(), root = b.element(null, "root");
  // Deeper than the 15 the index vector starts with.
  let at = root;
  for (let i = 0; i < 18; i++) {
    const e = b.element(null, "e" + i);
    b.kids(at, b.comment("x"), e, b.text("y"));
    if (i === 3 || i === 17) {
      const a = b.put(e, "id", null, "id" + i);
      b.do("setIdAttributeNode", e.at, a.at);
      if (i === 3) b.do("putIdentifier", "second", e.at).do("putIdentifier", null, e.at);
    }
    at = e;
  }
  b.kids(d, b.comment("c"), root);
  b.do("putIdentifier", "root", root.at).do("putIdentifier", null, root.at);
  return [...b.steps, get("d", "fIdCount"), t("synchronizeData"), ...found("id3", "second", "id17", "root", "none"), t("synchronizeData"), as(m("d", "getDocumentElement"), "e"), m("e", "getNodeName"), m("d", "removeIdentifier", "second"), ...found("second", "id3")];
});
both("ids: a child's before its parent's", () => {
  const b = new Tree();
  const d = b.document(), root = b.element(null, "root"), outer = b.element(null, "outer"), inner = b.element(null, "inner");
  b.kids(outer, b.element(null, "x"), inner);
  b.kids(root, outer);
  b.kids(d, root);
  // Two out of order: the search made for the outer element starts at the inner one's and misses its own.
  b.do("putIdentifier", "in", inner.at).do("putIdentifier", "out", outer.at);
  return [...b.steps, t("synchronizeData"), ...found("in", "out").flatMap((s, i) => (i === 0 ? [s] : [as(s, "e" + i), get("e" + i, "flags"), m("e" + i, "getNodeName")]))];
});
both("ids: put as the nodes are made", () => {
  const b = new Tree();
  const d = b.document(), root = b.element(null, "root");
  const kids = ["a", "b", "c", "d"].map((n) => {
    const e = b.element(null, n);
    b.kids(root, e);
    return e;
  });
  b.kids(d, root);
  b.do("putIdentifier", "a1", kids[0].at).do("putIdentifier", "b1", kids[1].at).do("putIdentifier", "b2", kids[1].at).do("putIdentifier", null, kids[1].at).do("putIdentifier", "b3", kids[1].at).do("putIdentifier", "d1", kids[3].at);
  return [...b.steps, ...[kids[2], kids[1], kids[3], kids[0]].flatMap((k, i) => [as(t("getNodeObject", [k.at]), "e" + i), ...found("a1", "b1", "b2", "b3", "d1")]), m("d", "getDocumentElement"), t("synchronizeData"), ...found("a1", "d1")];
});
for (const count of [64, 130]) scenario(`ids: ${count === 64 ? "as many as" : "more than"} the 64 the tables start with`, (() => {
  const b = new Tree();
  const d = b.document(), root = b.element(null, "root");
  b.kids(d, root);
  for (let i = 0; i < count; i++) {
    const e = b.element(null, "e" + i);
    b.kids(root, e);
    b.do("putIdentifier", "i" + i, e.at);
  }
  return [deferred(true), ...b.steps, get("d", "fIdCount"), t("synchronizeData"), ...found("i0", "i63", "i64", "i127", "i128", "i129", "i130"), as(m("d", "getDocumentElement"), "e"), m("e", "getLength")];
})());
scenario("ids: past a node that was not in the tables, and one that is not there", (() => {
  const b = new Tree();
  const d = b.document(), root = b.element(null, "root"), x = b.element(null, "x"), lost = b.element(null, "lost");
  // Never read, so the walk does not empty the tables of links.
  b.kids(lost, b.comment("1"), b.comment("2"));
  b.kids(root, x);
  b.kids(d, root);
  return [deferred(false), ...b.steps, as(m("d", "getDocumentElement"), "e"), as(m("e", "getFirstChild"), "e1"), m("e1", "getNodeName"), el("e9", "plain"), m("e", "appendChild", "#e9"),
    // The tables' own links have been freed by the walk, so the parents are set again.
    t("putIdentifier", ["late", x.at]), t("putIdentifier", ["later", x.at]), t("putIdentifier", [null, x.at]), t("appendChild", [root.at, x.at]), t("appendChild", [d.at, root.at]), m("d", "needsSyncData=", true), t("synchronizeData"), ...found("late", "later"),
    // No child of the root has this index: the last node found is the element's parent.
    t("putIdentifier", ["lost", lost.at]), t("appendChild", [root.at, lost.at]), m("d", "needsSyncData=", true), t("synchronizeData"), ...found("lost"),
    // An element with no parent: the node found is the document, which is no Element.
    t("createDeferredElement", [null, "alone"]), t("putIdentifier", ["alone", b.next]), m("d", "needsSyncData=", true), t("synchronizeData")];
})());
both("ids: three, each the one its search ends at", () => {
  const b = new Tree();
  const d = b.document(), root = b.element(null, "root");
  const kids = ["a", "b", "c"].map((n) => b.element(null, n));
  b.kids(root, ...kids);
  b.kids(d, root);
  for (const k of kids) b.do("putIdentifier", "id" + k.at, k.at);
  return [...b.steps, ...kids.flatMap((k, i) => [as(t("getNodeObject", [k.at]), "e" + i), ...found(...kids.map((x) => "id" + x.at))])];
});
both("ids: out of order, so the search for a node's own can miss", () => {
  const b = new Tree();
  const d = b.document(), root = b.element(null, "root");
  const kids = [..."abcdefg"].map((n) => b.element(null, n));
  b.kids(root, ...kids);
  b.kids(d, root);
  const names: string[] = [];
  for (const i of [5, 5, 1, 6, 6, 6, 0, 3, 3]) {
    names.push(`k${i}_${names.length}`);
    b.do("putIdentifier", names[names.length - 1], kids[i].at);
  }
  return [...b.steps, ...[5, 6, 3].map((i) => as(t("getNodeObject", [kids[i].at]), "e" + i)), ...found(...names), t("synchronizeData"), ...found(...names), as(m("d", "getDocumentElement"), "e"), m("e", "getLength"), ...found(...names)];
});
scenario("ids: the flags of an attribute", [deferred(true), t("createDeferredDocument"), t("createDeferredElement", [null, "e"]), t("setDeferredAttribute", [1, "a", null, "v", true]), t("setDeferredAttribute", [1, "b", null, "w", false]),
  t("setDeferredAttribute", [1, "c", null, "x", true]), t("setIdAttribute", [2]), t("setIdAttributeNode", [1, 3]), ...[2, 3, 4].map((i) => t("getNodeExtra/Z", [i, false])), t("appendChild", [0, 1]), as(m("d", "getDocumentElement"), "e"), as(m("e", "getAttributes"), "m"),
  ...[0, 1, 2].flatMap((i) => [as(m("m", "item", i), "a" + i), m("a" + i, "getNodeName"), m("a" + i, "isIdAttribute"), m("a" + i, "getSpecified"), ...state("a" + i)]), ...found("w", "v")]);

// types
const KINDS: [string, (b: Tree) => Item, string, string[]][] = [
  ["an attribute", (b) => b.attribute("p:a", "u", "v"), "a", ["getNodeName", "getValue", "getNamespaceURI", "getLocalName", "getSpecified"]],
  ["a text", (b) => b.text("t", true), "t", ["getNodeValue", "isIgnorableWhitespace", "getLength"]],
  ["a CDATA section", (b) => b.cdata("cd"), "t", ["getNodeValue", "getNodeName"]],
  ["an entity reference", (b) => {
    const r = b.reference("g", "base");
    b.kids(r, b.text("in it"));
    return r;
  }, "r", ["getNodeName", "getBaseURI", "getLength"]],
  ["an entity", (b) => {
    const e = b.entity("g", "p", "s", "n", "base");
    b.do("setEntityInfo", e.at, "1.0", "UTF-8").do("setActualEncoding", e.at, "UTF-16");
    b.kids(e, b.text("in it"));
    return e;
  }, "n", ["getNodeName", "getPublicId", "getSystemId", "getNotationName", "getBaseURI", "getLength"]],
  ["a processing instruction", (b) => {
    const p = b.pi("p", "d");
    b.do("setDeferredPIBaseURI", p.at, "pibase");
    return p;
  }, "p", ["getNodeName", "getNodeValue"]],
  ["a comment", (b) => b.comment("c"), "c", ["getNodeValue"]],
  ["a document type", (b) => b.doctype("y", "p", "s"), "y", ["getNodeName", "getPublicId", "getSystemId", "getLength"]],
  ["a notation", (b) => b.notation("o", "p", "s", "base"), "o", ["getNodeName", "getPublicId", "getSystemId"]],
  ["an element definition", (b) => b.definition("q"), "q", ["getNodeName", "getAttributes", "getLength"]],
  ["an element", (b) => b.element("u", "p:e"), "e", ["getNodeName", "getNamespaceURI", "getLocalName", "getAttributes", "getLength"]],
];
both("types: each node by its index", (ns) => KINDS.flatMap(([, build, ref, getters], i) => {
  const d = "d" + i, r = ref + i, b = new Tree();
  const item = build(b);
  const on = (s: Step): Step => (s.call === "d" ? { ...s, call: d } : s);
  // Each getter is asked of a node of its own, so each is the one that brings the data.
  return getters.flatMap((g, j) => {
    const n = new Tree();
    build(n);
    return [deferred(ns, d), ...n.steps.map(on), as(on(t("getNodeObject", [item.at])), `${r}_${j}`), get(`${r}_${j}`, "flags"), m(`${r}_${j}`, g), ...state(`${r}_${j}`), t("getNodeIndex", [], `${r}_${j}`), m(`${r}_${j}`, "toString"), ...(ref === "o" || ref === "p" ? ["baseURI"] : ref === "n" ? ["version", "encoding", "actualEncoding"] : []).map((x) => get(`${r}_${j}`, x)),
      ...(ref === "n" || ref === "r" ? [as(m(`${r}_${j}`, "getFirstChild"), `t${r}_${j}`), ...state(`${r}_${j}`, `t${r}_${j}`), m(`${r}_${j}`, "isReadOnly"), m(`t${r}_${j}`, "isReadOnly")] : [])];
  });
}));
scenario("types: the ones that are no node, and a node made twice", [deferred(true), ...[0, 11, 13, -5].map((k) => t("createNode", [k])), ...[0, 1, 2, 3].map((i) => t("getNodeObject", [i])),
  t("createDeferredDocument"), t("getNodeObject", [4]), t("createDeferredElement", [null, "e"]), as(t("getNodeObject", [5]), "e"), as(t("getNodeObject", [5]), "q"), m("q", "getNodeType"), t("createDeferredTextNode", ["t", false]), as(t("getNodeObject", [6]), "t1"), as(t("getNodeObject", [6]), "t2"),
  m("t1", "getNodeValue"), m("t2", "getNodeValue"), t("createDeferredElement", [null, "second"]), as(t("getNodeObject", [7]), "e2"), m("d", "getDocumentElement")]);
both("types: an attribute of no children, one and several", () => {
  const b = new Tree();
  const [none, one, two] = [b.attribute("none", null, "gone"), b.attribute("one", null, "gone"), b.attribute("two", null, "gone")];
  b.kids(one, b.text("only"));
  b.kids(two, b.text("a"), b.reference("g", null), b.text("b"), b.text("c"));
  return [...b.steps, ...[none, one, two].flatMap((k, i) => [as(t("getNodeObject", [k.at]), "a" + i), t("synchronizeChildren", [], "a" + i), ...state("a" + i), m("a" + i, "getValue"), m("a" + i, "getLength"), as(m("a" + i, "getFirstChild"), "t" + i), ...state("t" + i), as(m("a" + i, "getLastChild"), "n" + i), m("n" + i, "getNodeValue")])];
});

// doctype
const typeSteps = (y: string): Step[] => [...["getEntities", "getNotations", "getElements"].flatMap((g, i) => [as(m(y, g), y + "m" + i), m(y + "m" + i, "getLength"), m(y + "m" + i, "item", 0), m(y + "m" + i, "item", 1)]), m(y, "getLength"), ...state(y), m(y, "isReadOnly"), get(y, "internalSubset"), m(y, "getPublicId"), m(y, "getSystemId")];
for (const grammar of [false, true]) {
  scenario(`doctype: its children in their maps, grammar access ${grammar ? "on" : "off"}`, (() => {
    const b = new Tree();
    const d = b.document(), y = b.doctype("y", "p", "s");
    b.do("setInternalSubset", y.at, "subset");
    const g1 = b.element("g", "grammar"), g2 = b.element(null, "second");
    b.kids(g1, b.element(null, "inner"));
    b.kids(y, b.notation("n2", null, "s", null), g1, b.entity("e1", null, "s", null, null), b.comment("odd"), b.definition("q1"), b.notation("n1", "p", null, "b"), g2, b.entity("e2", "p", "s", "n1", "b"));
    b.kids(d, y, b.element(null, "root"));
    return [make(D, "(ZZ)V", [true, grammar], "d"), get("d", "allowGrammarAccess"), ...b.steps, as(m("d", "getDoctype"), "y"), ...typeSteps("y"), as(m("y", "getFirstChild"), "e1"), m("e1", "getNodeName"), as(m("e1", "getNextSibling"), "e2"), m("e2", "getNodeName")];
  })());
}
both("doctype: mutation events on, and the flag kept", () => {
  const b = new Tree();
  const d = b.document(), y = b.doctype("y", null, null), q = b.definition("q");
  b.kids(q, b.attribute("a", null, "v", false));
  b.kids(y, q, b.entity("g", null, "s", null, null));
  b.kids(d, y);
  return [...b.steps, as(m("d", "getDoctype"), "y"), m("d", "setMutationEvents", true), as(m("y", "getElements"), "m"), m("m", "getLength"), m("d", "getMutationEvents"), as(m("m", "item", 0), "q"), as(m("q", "getAttributes"), "mq"), m("mq", "getLength"), m("d", "getMutationEvents")];
});
both("doctype: defaults from a definition, for an element read before it", () => {
  const b = new Tree();
  const d = b.document(), y = b.doctype("e", null, null);
  const def = b.definition("e"), other = b.definition("f");
  b.kids(def, b.attribute("a", null, "da", false), b.attribute("b", null, "db", false), b.attribute("p:c", "u", "dc", false));
  b.kids(y, def, other);
  const e = b.element(null, "e"), f = b.element(null, "f");
  b.put(e, "b", null, "own");
  b.kids(e, f);
  b.kids(d, y, e);
  return [...b.steps, as(m("d", "getDocumentElement"), "e"), as(m("e", "getAttributes"), "m"), m("m", "getLength"), ...[0, 1, 2].flatMap((i) => [as(m("m", "item", i), "a" + i), m("a" + i, "getNodeName"), m("a" + i, "getValue"), m("a" + i, "getSpecified")]),
    as(m("e", "getFirstChild"), "e1"), as(m("e1", "getAttributes"), "m1"), m("m1", "getLength"), m("m", "removeNamedItem", "b"), as(m("m", "getNamedItem", "b"), "a9"), m("a9", "getValue"), as(m("d", "getDoctype"), "y"), as(m("y", "getElements"), "my"), as(m("my", "getNamedItem", "e"), "q"),
    m("q", "getNodeName"), as(m("q", "getAttributes"), "mq"), m("mq", "getLength"), m("d", "getMutationEvents")];
});
scenario("doctype: in an ordinary document, after its own is read", [doc(FULL, "d1"), el("e9", "host", "d1"), ...add("d1", "e9"), deferred(false), ...(() => { const b = new Tree(); sample(b); return b.steps; })(), as(m("d", "getDocumentElement"), "e"),
  as(m("d1", "importNode", "#e", true, false, null), "e8"), m("e8", "getNodeName"), m("e8", "getLength"), ...add("e9", "e8"), as(m("e8", "getFirstChild"), "t8"), m("t8", "getNodeValue"), as(m("d", "cloneNode", true), "d2"), as(m("d2", "getDocumentElement"), "e7"), m("e7", "getNodeName"), m("e7", "getLength"), m("d2", "getDoctype")]);

// A step with no arguments says so; the two sides need the list.
for (const s of scenarios) for (const st of s.steps) if ((st.new !== undefined || st.call !== undefined || st.static !== undefined) && st.args === undefined) st.args = [];

process.stdout.write(JSON.stringify(scenarios) + "\n");
