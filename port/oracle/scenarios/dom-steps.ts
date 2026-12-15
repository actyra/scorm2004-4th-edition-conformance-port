/**
 * The steps the DOM's scenario files share (xerces-dom.ts, xerces-deferred.ts): the descriptors of the methods they
 * call, a step for each kind of call, and the fields that make up a node's place in the tree.
 */
import type { Step } from "./messages.ts";

export const S = "Ljava/lang/String;";
export const P = "org.apache.xerces.dom.";
export const CORE = P + "CoreDocumentImpl";
export const FULL = P + "DocumentImpl";
/** "S!" a String, "@X" org.w3c.dom.X, "%X" org.apache.xerces.dom.X, "~X" java.util.X; ";" ends a name a letter follows. */
export const expand = (d: string): string => d.replace(/@([A-Za-z/]+);?/g, "Lorg/w3c/dom/$1;").replace(/%([A-Za-z$]+);?/g, "Lorg/apache/xerces/dom/$1;").replace(/~([A-Za-z]+);?/g, "Ljava/util/$1;").replace(/S!/g, S);

/** The methods called, by a name of this file's own where Java overloads one. */
export const DESC: Record<string, string> = {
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
export const javaName = (name: string): string => name.replace(/^.*\./, "").replace(/[=/].*$/, "");

/** An argument naming a ref: "#d". Any other string is that string. */
export const arg = (a: unknown): unknown => (typeof a === "string" && a.startsWith("#") ? { ref: a.slice(1) } : a);
export const m = (ref: string, name: string, ...args: unknown[]): Step => {
  if (DESC[name] === undefined) throw new Error("no descriptor for " + name);
  return { call: ref, method: javaName(name), desc: expand(DESC[name]), args: args.map(arg) };
};
export const as = (step: Step, ref: string): Step => ({ ...step, as: ref });
export const get = (ref: string, field: string): Step => ({ get: ref, field });
export const set = (ref: string, field: string, value: unknown): Step => ({ set: ref, field, value: arg(value) });
export const make = (cls: string, desc: string, args: unknown[], ref: string): Step => ({ new: cls, desc: expand(desc), args: args.map(arg), as: ref });
/** A step that should throw a DOMException, and its code, which the exception's toString leaves out. */
export const fails = (step: Step): Step[] => [{ ...step, thrownAs: "x" }, get("x", "code")];
/** A getter or setter run with its node's data, or children, marked as still to come from a deferred tree. */
export const synced = (what: "Data" | "Children", step: Step): Step[] => [m(step.call!, `needsSync${what}=`, true), step, get(step.call!, "flags")];
export const doc = (cls: string, ref = "d"): Step => make(cls, "()V", [], ref);

export type Kind = "leaf" | "parent" | "attr" | "node";
export const FIELDS: Record<Kind, string[]> = {
  node: ["flags", "ownerNode"],
  leaf: ["flags", "ownerNode", "previousSibling", "nextSibling"],
  parent: ["flags", "ownerNode", "previousSibling", "nextSibling", "firstChild"],
  attr: ["flags", "ownerNode", "value"],
};
/** The fields that make up each node's place in the tree. A ref's first letter gives its kind. */
export const kindOf = (ref: string): Kind => ({ e: "parent", f: "parent", d: "parent", r: "parent", y: "parent", n: "parent", q: "parent", t: "leaf", c: "leaf", p: "leaf", a: "attr", o: "node" })[ref[0]] as Kind;
export const state = (...refs: string[]): Step[] => refs.flatMap((ref) => FIELDS[kindOf(ref)].map((f) => get(ref, f)));

export const el = (ref: string, name = ref, d = "d"): Step => as(m(d, "createElement", name), ref);
export const text = (ref: string, value: string | null = ref, d = "d"): Step => as(m(d, "createTextNode", value), ref);
export const attr = (ref: string, name = ref, d = "d"): Step => as(m(d, "createAttribute", name), ref);
export const attrNS = (ref: string, uri: string | null, name: string, d = "d"): Step => as(m(d, "createAttributeNS", uri, name), ref);
export const frag = (ref: string, d = "d"): Step => as(m(d, "createDocumentFragment"), ref);
export const add = (parent: string, ...kids: string[]): Step[] => kids.map((k) => m(parent, "appendChild", "#" + k));
