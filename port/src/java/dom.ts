/**
 * org.w3c.dom as far as the translated classes use it: the node interfaces Xerces's classes implement, and
 * DOMException. A Document here is always Xerces's (org.apache.xerces.dom), so the interfaces declare only what
 * ADL's and Xerces's reached code calls through them (ledger/jdk-surface.json, ledger/dom-jdk-todo.json); the node
 * classes hold everything else they implement under its own name.
 *
 * Each node interface has a marker property, by which a cast or an instanceof tests an object
 * (docs/design/translation-conventions.md, interfaces): the class that implements it in Java sets it.
 */
import { registerClass } from "./classes.ts";
import { JavaException } from "./runtime.ts";

export interface W3CNodeList {
  getLength(): number;
  item(index: number): W3CNode | null;
}

export interface W3CNamedNodeMap {
  getLength(): number;
  item(index: number): W3CNode | null;
  getNamedItem(name: string | null): W3CNode | null;
  setNamedItem(arg: W3CNode | null): W3CNode | null;
  setNamedItemNS(arg: W3CNode | null): W3CNode | null;
}
/**
 * The NamedNodeMap getAttributes() gives, the one ADL removes from. Java declares removeNamedItem on NamedNodeMap
 * itself; Xerces's NamedNodeMapImpl, the map of a document type's entities and notations, has both methods too, but
 * no reached code calls them there, so its translation lacks them, and a call would not compile.
 */
export interface W3CAttributes extends W3CNamedNodeMap {
  removeNamedItem(name: string | null): W3CNode | null;
  removeNamedItemNS(namespaceURI: string | null, localName: string | null): W3CNode | null;
}

export interface W3CNode {
  readonly $w3cNode: true;
  getNodeName(): string | null;
  getNodeValue(): string | null;
  setNodeValue(nodeValue: string | null): void;
  getNodeType(): number;
  getParentNode(): W3CNode | null;
  getChildNodes(): W3CNodeList | null;
  getFirstChild(): W3CNode | null;
  getLastChild(): W3CNode | null;
  getPreviousSibling(): W3CNode | null;
  getNextSibling(): W3CNode | null;
  getAttributes(): W3CAttributes | null;
  getOwnerDocument(): W3CDocument | null;
  insertBefore(newChild: W3CNode | null, refChild: W3CNode | null): W3CNode | null;
  removeChild(oldChild: W3CNode | null): W3CNode | null;
  appendChild(newChild: W3CNode | null): W3CNode | null;
  hasChildNodes(): boolean;
  cloneNode(deep: boolean): W3CNode | null;
  getNamespaceURI(): string | null;
  getLocalName(): string | null;
}

export interface W3CAttr extends W3CNode {
  readonly $w3cAttr: true;
  getSpecified(): boolean;
  getValue(): string | null;
  setValue(value: string | null): void;
  getOwnerElement(): W3CElement | null;
  getValue(): string | null;
  setValue(value: string | null): void;
  getOwnerElement(): W3CElement | null;
}

export interface W3CCharacterData extends W3CNode {
  getData(): string | null;
  setData(data: string | null): void;
  appendData(arg: string | null): void;
}
export interface W3CText extends W3CCharacterData {
  readonly $w3cText: true;
}
export interface W3CCDATASection extends W3CText {
  readonly $w3cCDATASection: true;
}
export interface W3CComment extends W3CCharacterData {
  readonly $w3cComment: true;
}
export interface W3CProcessingInstruction extends W3CNode {
  readonly $w3cProcessingInstruction: true;
}
export interface W3CDocumentFragment extends W3CNode {
  readonly $w3cDocumentFragment: true;
}
export interface W3CEntityReference extends W3CNode {
  readonly $w3cEntityReference: true;
}

export interface W3CElement extends W3CNode {
  readonly $w3cElement: true;
  setAttribute(name: string | null, value: string | null): void;
  setAttributeNS(namespaceURI: string | null, qualifiedName: string | null, value: string | null): void;
  getAttributeNode(name: string | null): W3CAttr | null;
  getAttributeNodeNS(namespaceURI: string | null, localName: string | null): W3CAttr | null;
  setAttributeNode(newAttr: W3CAttr | null): W3CAttr | null;
  setAttributeNodeNS(newAttr: W3CAttr | null): W3CAttr | null;
}

export interface W3CEntity extends W3CNode {
  readonly $w3cEntity: true;
  getPublicId(): string | null;
  getSystemId(): string | null;
  getNotationName(): string | null;
}
export interface W3CNotation extends W3CNode {
  readonly $w3cNotation: true;
  getPublicId(): string | null;
  getSystemId(): string | null;
}

export interface W3CDocumentType extends W3CNode {
  readonly $w3cDocumentType: true;
  getEntities(): W3CNamedNodeMap | null;
  getNotations(): W3CNamedNodeMap | null;
  getPublicId(): string | null;
  getSystemId(): string | null;
}

export interface W3CDOMImplementation {
  hasFeature(feature: string | null, version: string | null): boolean;
}

export interface W3CDocument extends W3CNode {
  readonly $w3cDocument: true;
  getDoctype(): W3CDocumentType | null;
  getImplementation(): W3CDOMImplementation | null;
  getDocumentElement(): W3CElement | null;
  createElement(tagName: string | null): W3CElement | null;
  createElementNS(namespaceURI: string | null, qualifiedName: string | null): W3CElement | null;
  createTextNode(data: string | null): W3CText | null;
  createComment(data: string | null): W3CComment | null;
  createCDATASection(data: string | null): W3CCDATASection | null;
  createProcessingInstruction(target: string | null, data: string | null): W3CProcessingInstruction | null;
  createAttribute(name: string | null): W3CAttr | null;
  createAttributeNS(namespaceURI: string | null, qualifiedName: string | null): W3CAttr | null;
  createEntityReference(name: string | null): W3CEntityReference | null;
}

/**
 * org.w3c.dom.ls.DOMBuilderFilter: what AbstractDOMParser calls on the filter of a DOM Level 3 builder. Nothing in the
 * suite sets one, so the field that would hold it stays null.
 */
export interface W3CDOMBuilderFilter {
  startElement(elt: W3CElement | null): number;
  acceptNode(enode: W3CNode | null): number;
  getWhatToShow(): number;
}

/**
 * org.w3c.dom.events. Every event is Xerces's EventImpl or MutationEventImpl, whose fields the reached code uses; a
 * target is a node.
 */
export interface W3CEvent {
  getType(): string | null;
}
export type W3CMutationEvent = W3CEvent;
export interface W3CEventTarget {
  dispatchEvent(event: W3CEvent | null): boolean;
}
export interface W3CEventListener {
  handleEvent(event: W3CEvent | null): void;
}

const marked = (o: unknown, marker: string): boolean => typeof o === "object" && o !== null && (o as Record<string, unknown>)[marker] === true;
export const isW3CNode = (o: unknown): o is W3CNode => marked(o, "$w3cNode");
export const isW3CAttr = (o: unknown): o is W3CAttr => marked(o, "$w3cAttr");
export const isW3CElement = (o: unknown): o is W3CElement => marked(o, "$w3cElement");
export const isW3CEntity = (o: unknown): o is W3CEntity => marked(o, "$w3cEntity");
export const isW3CNotation = (o: unknown): o is W3CNotation => marked(o, "$w3cNotation");
export const isW3CDocument = (o: unknown): o is W3CDocument => marked(o, "$w3cDocument");
export const isW3CDocumentType = (o: unknown): o is W3CDocumentType => marked(o, "$w3cDocumentType");
export const isW3CText = (o: unknown): o is W3CText => marked(o, "$w3cText");

/**
 * org.w3c.dom.DOMException: a RuntimeException with a message and the public field `code`, one of the interface's
 * constants (3 HIERARCHY_REQUEST_ERR, 4 WRONG_DOCUMENT_ERR, 7 NO_MODIFICATION_ALLOWED_ERR, 8 NOT_FOUND_ERR, ...).
 */
export class DOMException extends JavaException {
  static readonly $javaName: string = "org.w3c.dom.DOMException";
  /** The fields a call scenario may read: this class has no ledger unit (test/lib/call-replay.ts). */
  static readonly $jdkFields: Readonly<Record<string, string>> = { code: "S" };
  code: number = 0;
  static new$HS(code: number, message: string | null): DOMException {
    const o = new DOMException("DOMException", message);
    o.code = code;
    return o;
  }
}

/** org.w3c.dom.events.EventException: a RuntimeException with the public field `code` (0 UNSPECIFIED_EVENT_TYPE_ERR). */
export class W3CEventException extends JavaException {
  static readonly $javaName: string = "org.w3c.dom.events.EventException";
  /** The fields a call scenario may read: this class has no ledger unit (test/lib/call-replay.ts). */
  static readonly $jdkFields: Readonly<Record<string, string>> = { code: "S" };
  code: number = 0;
  static new$HS(code: number, message: string | null): W3CEventException {
    const o = new W3CEventException("EventException", message);
    o.code = code;
    return o;
  }
}

registerClass(DOMException);
registerClass(W3CEventException);
