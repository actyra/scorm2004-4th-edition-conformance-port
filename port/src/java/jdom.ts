/*-- 

 $Id: LICENSE.txt,v 1.11 2004/02/06 09:32:57 jhunter Exp $

 Copyright (C) 2000-2004 Jason Hunter & Brett McLaughlin.
 All rights reserved.
 
 Redistribution and use in source and binary forms, with or without
 modification, are permitted provided that the following conditions
 are met:
 
 1. Redistributions of source code must retain the above copyright
    notice, this list of conditions, and the following disclaimer.
 
 2. Redistributions in binary form must reproduce the above copyright
    notice, this list of conditions, and the disclaimer that follows 
    these conditions in the documentation and/or other materials 
    provided with the distribution.

 3. The name "JDOM" must not be used to endorse or promote products
    derived from this software without prior written permission.  For
    written permission, please contact <request_AT_jdom_DOT_org>.
 
 4. Products derived from this software may not be called "JDOM", nor
    may "JDOM" appear in their name, without prior written permission
    from the JDOM Project Management <request_AT_jdom_DOT_org>.
 
 In addition, we request (but do not require) that you include in the 
 end-user documentation provided with the redistribution and/or in the 
 software itself an acknowledgement equivalent to the following:
     "This product includes software developed by the
      JDOM Project (http://www.jdom.org/)."
 Alternatively, the acknowledgment may be graphical using the logos 
 available at http://www.jdom.org/images/logos.

 THIS SOFTWARE IS PROVIDED ``AS IS'' AND ANY EXPRESSED OR IMPLIED
 WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES
 OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
 DISCLAIMED.  IN NO EVENT SHALL THE JDOM AUTHORS OR THE PROJECT
 CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL,
 SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT
 LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF
 USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND
 ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
 OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT
 OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF
 SUCH DAMAGE.

 This software consists of voluntary contributions made by many 
 individuals on behalf of the JDOM Project and was originally 
 created by Jason Hunter <jhunter_AT_jdom_DOT_org> and
 Brett McLaughlin <brett_AT_jdom_DOT_org>.  For more information
 on the JDOM Project, please see <http://www.jdom.org/>. 

 */

// Derived from JDOM 1.1 (http://www.jdom.org/), under the license above: rewritten in TypeScript as far as the
// port needs it, so changed from the original. License: third-party/jdom-1.1/LICENSE.txt; see NOTICE.
// JDOM 1.1 (lib/jdom.jar), as far as ADL's checkers use it to read a file: SAXBuilder.build(InputStream) and the tree it
// makes. A shim (docs/design/cp-xml.md section 4): what SAXHandler, DefaultJDOMFactory, the node classes and Verifier do
// between them for a parse is here in one place, over the translated Xerces.
//
// JDOM checks what it is given again, and refuses some documents that Xerces accepts. Those exceptions are
// IllegalArgumentExceptions, which a caller that catches JDOMException does not catch:
// - a namespace address that starts with a digit (any Unicode digit), "$" or "-", or is only white space;
// - a prefix that starts with a digit, "-", ".", or "xml" in any case;
// - a local name after a prefix that is empty or starts with a character no name may start with, and the attribute name
//   "xmlns" after a prefix;
// - a processing instruction's target with a colon;
// - a CDATA section's text with "]]>" in it: "]]" at the end of one section and ">" at the start of the next.
// Its other checks are not here, because no parse can fail them: Xerces accepts the same characters in names, text and
// public IDs (oracle/cp-jdom.golden.json "chars", all 65,536), and gives no collision of prefixes, no attribute twice,
// no second root and no "--" in a comment. JDOM also skips attributes that declare a namespace, but is
// given none: its parser comes from JAXP, namespace-aware, so SAXParserImpl turns namespace-prefixes off, and JDOM turns
// it on only in a parser made another way (SAXBuilder.createParser: setFeaturesAndProperties(parser, false)).
//
// JDOM makes a JDOMParseException of any SAXException, "Error in building: ..." when it is no SAXParseException. Only the
// SAXParseException is here, as a parse by Xerces ends in no other. AbstractSAXParser.parse makes a SAXException of an
// XNIException that is no XMLParseException, and those come from:
// - a SAXException the handlers or an entity resolver throw: SAXHandler throws one for a second root and for an end tag
//   with no start, which Xerces refuses first; the error handler throws a SAXParseException; there is no resolver;
// - the DTD dispatcher in a state it does not know: it is entered in 17 or 18 and sets 18, 19, or 5 as it leaves, and the
//   one other state, 16, is set by startEntity, which hears nothing then: the DTD scanner is the entity handler;
// - a parse within a parse, or a feature not known: each build has its own parser, and sets one known property.
//
// Kept as the original has them:
// - A CDATA section with no characters makes the text before it CDATA, or the sections beside it one.
// - A processing instruction in the DTD is the document's, after the DocType. A comment there is dropped.
// - The internal subset has only the notations and unparsed entities, the external subset's too.
// - An entity that is not declared, in a document with an external DTD, leaves nothing: Xerces gives a SAX handler no
//   event for it. So there is no EntityRef.
// - A stream has no system ID, so relative ones lead to the working folder (user.dir), not to the file's.
//
// Not here: reusing the parser (ADL always turns it off), the exception's partial document, pseudo-attributes of a
// processing instruction, and changes to the tree other than Element.removeChildren and Attribute.setValue.
import { XMLChar } from "../org/apache/xerces/util/XMLChar.ts";
import { javaToLowerCase } from "./casing.ts";
import { stringFromChars } from "./chars.ts";
import type { JavaInputStream } from "./io.ts";
import { JavaSAXParserFactory } from "./jaxp.ts";
import { JavaException, javaDigit, javaTrim } from "./runtime.ts";
import { DefaultHandler, JavaInputSource, JavaSAXParseException, type JavaErrorHandler, type JavaLexicalHandler, type JavaSaxAttributes, type JavaXMLReader } from "./sax.ts";

/**
 * org.jdom.input.JDOMParseException: getMessage() is its own message, then that of the exception it was made for. The
 * original's goes on through a SAXException's own exception; a SAXParseException of Xerces has none.
 */
export class JdomParseException extends JavaException {
  private readonly cause$: JavaSAXParseException;
  constructor(message: string, cause: JavaSAXParseException) {
    super("JDOMParseException", message);
    this.cause$ = cause;
  }
  getCause(): JavaSAXParseException {
    return this.cause$;
  }
  override getMessage(): string {
    return `${super.getMessage()}: ${this.cause$.getMessage()}`;
  }
}

/** org.jdom.JDOMException, made for another exception: getMessage() is its own message, then the other's. */
export class JdomException extends JavaException {
  private readonly cause$: JavaException;
  constructor(message: string, cause: JavaException) {
    super("JDOMException", message);
    this.cause$ = cause;
  }
  getCause(): JavaException {
    return this.cause$;
  }
  override getMessage(): string {
    return `${super.getMessage()}: ${this.cause$.getMessage()}`;
  }
}

const refuse = (javaClass: string, message: string): never => {
  throw new JavaException(javaClass, message);
};

/** Verifier.checkNamespaceURI, checkNamespacePrefix and checkXMLName: why not, or null. */
function refusedAddress(uri: string): string | null {
  if (uri === "") return null;
  if (javaDigit(uri[0]) !== -1) return "Namespace URIs cannot begin with a number";
  if (uri[0] === "$") return "Namespace URIs cannot begin with a dollar sign ($)";
  if (uri[0] === "-") return "Namespace URIs cannot begin with a hyphen (-)";
  return null;
}
/** The digits of XML 1.0, appendix B: the first of each ten (Tamil has nine). */
const XML_DIGITS = [0x30, 0x660, 0x6f0, 0x966, 0x9e6, 0xa66, 0xae6, 0xb66, 0xbe6, 0xc66, 0xce6, 0xd66, 0xe50, 0xed0, 0xf20];
export function isXMLDigit(c: number): boolean {
  return c !== 0xbe6 && XML_DIGITS.some((d) => c >= d && c <= d + 9);
}
function refusedPrefix(prefix: string): string | null {
  if (isXMLDigit(prefix.charCodeAt(0))) return "Namespace prefixes cannot begin with a number";
  if (prefix[0] === "-") return "Namespace prefixes cannot begin with a hyphen (-)";
  if (prefix[0] === ".") return "Namespace prefixes cannot begin with a period (.)";
  if (javaToLowerCase(prefix).startsWith("xml")) return 'Namespace prefixes cannot begin with "xml" in any combination of case';
  return null;
}
function refusedName(name: string): string | null {
  if (name === "") return "XML names cannot be null or empty";
  return XMLChar.isNameStart(name.charCodeAt(0)) ? null : `XML names cannot begin with the character "${name[0]}"`;
}
const illegalName = (name: string, construct: string, reason: string): never => refuse("IllegalNameException", `The name "${name}" is not legal for JDOM/XML ${construct}s: ${reason}.`);

/** org.jdom.Namespace: one object for each prefix and address, so that === compares them. */
export class JdomNamespace {
  static readonly NO_NAMESPACE = new JdomNamespace("", "");
  private static readonly made = new Map<string, JdomNamespace>([
    ["|", JdomNamespace.NO_NAMESPACE],
    ["xml|http://www.w3.org/XML/1998/namespace", new JdomNamespace("xml", "http://www.w3.org/XML/1998/namespace")],
  ]);
  private readonly prefix: string;
  private readonly uri: string;
  private constructor(prefix: string, uri: string) {
    this.prefix = prefix;
    this.uri = uri;
  }
  /** An address of white space is none. Only what it has not made before is checked. */
  static getNamespace(prefix: string, address: string | null): JdomNamespace {
    const uri = address === null || javaTrim(address) === "" ? "" : address;
    // No prefix has the separator in it.
    const key = `${prefix}|${uri}`;
    let ns = JdomNamespace.made.get(key);
    if (ns !== undefined) return ns;
    let reason = refusedPrefix(prefix);
    if (reason !== null) illegalName(prefix, "Namespace prefix", reason);
    reason = refusedAddress(uri);
    if (reason !== null) illegalName(uri, "Namespace URI", reason);
    if (uri === "") illegalName("", "namespace", "Namespace URIs must be non-null and non-empty Strings");
    ns = new JdomNamespace(prefix, uri);
    JdomNamespace.made.set(key, ns);
    return ns;
  }
  /** getNamespace(String): without a prefix. */
  static getNamespace$S(uri: string): JdomNamespace {
    return JdomNamespace.getNamespace("", uri);
  }
  getPrefix(): string {
    return this.prefix;
  }
  getURI(): string {
    return this.uri;
  }
}

/** org.jdom.Text, and CDATA, its subclass. */
export class JdomText {
  readonly text: string;
  constructor(text: string) {
    this.text = text;
  }
}
export class JdomCDATA extends JdomText {
  constructor(text: string) {
    if (text.includes("]]>")) refuse("IllegalDataException", `The data "${text}" is not legal for a JDOM CDATA section: CDATA cannot internally contain a CDATA ending delimiter (]]>).`);
    super(text);
  }
}
export class JdomComment {
  readonly text: string;
  constructor(text: string) {
    this.text = text;
  }
}
export class JdomProcessingInstruction {
  readonly target: string;
  readonly data: string;
  constructor(target: string, data: string) {
    if (target.includes(":")) refuse("IllegalTargetException", `The target "${target}" is not legal for JDOM/XML Processing Instructions: Processing instruction targets cannot contain colons.`);
    this.target = target;
    this.data = data;
  }
}
export class JdomDocType {
  readonly elementName: string;
  readonly publicID: string | null;
  readonly systemID: string | null;
  internalSubset = "";
  constructor(elementName: string, publicID: string | null, systemID: string | null) {
    this.elementName = elementName;
    this.publicID = publicID;
    this.systemID = systemID;
  }
  /** As XMLOutputter writes it, a subset on lines of its own. */
  toString(): string {
    const ids = (this.publicID !== null ? ` PUBLIC "${this.publicID}"` : "") + (this.systemID !== null ? `${this.publicID === null ? " SYSTEM" : ""} "${this.systemID}"` : "");
    const subset = this.internalSubset !== "" ? ` [\r\n${this.internalSubset}]` : "";
    return `[DocType: <!DOCTYPE ${this.elementName}${ids}${subset}>]`;
  }
}
/** org.jdom.Attribute; the type is one of its constants, 0 to 10. */
export class JdomAttribute {
  readonly name: string;
  value: string;
  readonly type: number;
  readonly namespace: JdomNamespace;
  constructor(name: string, value: string, type: number, namespace: JdomNamespace) {
    const reason = refusedName(name) ?? (name === "xmlns" ? 'An Attribute name may not be "xmlns"; use the Namespace class to manage namespaces' : null);
    if (reason !== null) illegalName(name, "attribute", reason);
    this.name = name;
    this.value = value;
    this.type = type;
    this.namespace = namespace;
  }
  getName(): string {
    return this.name;
  }
  getNamespace(): JdomNamespace {
    return this.namespace;
  }
  getValue(): string {
    return this.value;
  }
  /** ADL gives the address of a file, or null when the file could not be written. No other value is checked here. */
  setValue(value: string | null): JdomAttribute {
    if (value === null) return refuse("IllegalDataException", 'The data "null" is not legal for a JDOM attribute: A null is not a legal XML value.');
    this.value = value;
    return this;
  }
}

export type JdomContent = JdomElement | JdomText | JdomComment | JdomProcessingInstruction | JdomDocType;

export class JdomElement {
  static readonly $javaName: string = "org.jdom.Element";
  static readonly $jdkMethods: Readonly<Record<string, string>> = { "getName()Ljava/lang/String;": "getName", "getNamespaceURI()Ljava/lang/String;": "getNamespaceURI" };
  private readonly name: string;
  private readonly namespace: JdomNamespace;
  parent: JdomElement | JdomDocument | null = null;
  /** The namespaces declared here besides the element's own, in their order. */
  readonly additionalNamespaces: JdomNamespace[] = [];
  readonly attributes: JdomAttribute[] = [];
  readonly content: JdomContent[] = [];
  constructor(name: string, namespace: JdomNamespace) {
    const reason = refusedName(name);
    if (reason !== null) illegalName(name, "element", reason);
    this.name = name;
    this.namespace = namespace;
  }
  getName(): string {
    return this.name;
  }
  getNamespace(): JdomNamespace {
    return this.namespace;
  }
  getNamespaceURI(): string {
    return this.namespace.getURI();
  }
  /** getNamespace(String), for any prefix but "xml": the namespace it has here, declared on this element or one above. */
  getNamespace$S(prefix: string): JdomNamespace | null {
    if (prefix === this.namespace.getPrefix()) return this.namespace;
    const declared = this.additionalNamespaces.find((ns) => ns.getPrefix() === prefix);
    return declared ?? this.getParentElement()?.getNamespace$S(prefix) ?? null;
  }
  /** getAttribute(String) and (String, Namespace): the address is compared, not the prefix. */
  getAttribute(name: string, ns: JdomNamespace = JdomNamespace.NO_NAMESPACE): JdomAttribute | null {
    return this.attributes.find((a) => a.name === name && a.namespace.getURI() === ns.getURI()) ?? null;
  }
  getAttributeValue(name: string, ns: JdomNamespace = JdomNamespace.NO_NAMESPACE): string | null {
    return this.getAttribute(name, ns)?.getValue() ?? null;
  }
  /** Null for the root element, whose parent is the document. */
  getParentElement(): JdomElement | null {
    return this.parent instanceof JdomElement ? this.parent : null;
  }
  /** removeChildren(String, Namespace): whether there was one. */
  removeChildren(name: string, ns: JdomNamespace): boolean {
    const left = this.content.filter((c) => !(c instanceof JdomElement && c.name === name && c.namespace.getURI() === ns.getURI()));
    const removed = left.length < this.content.length;
    this.content.splice(0, this.content.length, ...left);
    return removed;
  }
  toString(): string {
    const prefix = this.namespace.getPrefix();
    const uri = this.namespace.getURI();
    return `[Element: <${prefix === "" ? "" : prefix + ":"}${this.name}${uri === "" ? "" : ` [Namespace: ${uri}]`}/>]`;
  }
}

export class JdomDocument {
  static readonly $javaName: string = "org.jdom.Document";
  static readonly $jdkMethods: Readonly<Record<string, string>> = { "getRootElement()Lorg/jdom/Element;": "getRootElement" };
  /** Of the stream, which has no system ID. */
  readonly baseURI: string | null = null;
  readonly content: JdomContent[] = [];
  /** The root element. A parse that ends well always gives one, so there is no IllegalStateException here. */
  getRootElement(): JdomElement {
    const root = this.content.find((c) => c instanceof JdomElement);
    if (root === undefined) throw new Error("Document.getRootElement: no root element, which no parse gives");
    return root;
  }
  toString(): string {
    const docType = this.content.find((c) => c instanceof JdomDocType);
    return `[Document: ${docType !== undefined ? `${docType}, ` : " No DOCTYPE declaration, "}Root is ${this.getRootElement()}]`;
  }
}

const ATTRIBUTE_TYPES = ["CDATA", "ID", "IDREF", "IDREFS", "ENTITY", "ENTITIES", "NMTOKEN", "NMTOKENS", "NOTATION"];

/** org.jdom.input.SAXHandler, entities expanded and white space kept, as a SAXBuilder makes it. */
class JdomSAXHandler extends DefaultHandler implements JavaLexicalHandler {
  readonly $lexicalHandler = true;
  readonly document = new JdomDocument();
  private currentElement: JdomElement | null = null;
  private atRoot = true;
  private inDTD = false;
  private previousCDATA = false;
  private inCDATA = false;
  private declaredNamespaces: JdomNamespace[] = [];
  private internalSubset = "";
  private text = "";

  private add(child: JdomContent): void {
    (this.atRoot ? this.document : this.currentElement!).content.push(child);
  }
  override processingInstruction(target: string | null, data: string | null): void {
    this.flushCharacters();
    this.add(new JdomProcessingInstruction(target!, data!));
  }
  override startPrefixMapping(prefix: string | null, uri: string | null): void {
    this.declaredNamespaces.push(JdomNamespace.getNamespace(prefix!, uri));
  }
  override startElement(namespaceURI: string | null, localName: string | null, qName: string | null, atts: JavaSaxAttributes | null): void {
    const prefixOf = (name: string): string => name.slice(0, Math.max(name.indexOf(":"), 0));
    const element = new JdomElement(localName!, JdomNamespace.getNamespace(prefixOf(qName!), namespaceURI));
    for (const ns of this.declaredNamespaces) if (ns !== element.getNamespace()) element.additionalNamespaces.push(ns);
    this.declaredNamespaces = [];
    for (let i = 0; i < atts!.getLength(); i++) {
      const name = atts!.getQName(i)!;
      const local = atts!.getLocalName(i)!;
      // An enumerated type comes as NMTOKEN from Xerces 2.1.0, so JDOM's own ENUMERATED_TYPE is never given.
      const type = ATTRIBUTE_TYPES.indexOf(atts!.getType(i)!) + 1;
      element.attributes.push(new JdomAttribute(local, atts!.getValue(i)!, type, name === local ? JdomNamespace.NO_NAMESPACE : JdomNamespace.getNamespace(prefixOf(name), atts!.getURI(i))));
    }
    this.flushCharacters();
    element.parent = this.atRoot ? this.document : this.currentElement;
    this.add(element);
    this.atRoot = false;
    this.currentElement = element;
  }
  override characters(ch: Uint16Array | null, start: number, length: number): void {
    if (length === 0) return;
    if (this.previousCDATA !== this.inCDATA) this.flushCharacters();
    this.text += stringFromChars(ch, start, length);
  }
  override ignorableWhitespace(ch: Uint16Array | null, start: number, length: number): void {
    this.characters(ch, start, length);
  }
  private flushCharacters(): void {
    if (this.text !== "") this.add(this.previousCDATA ? new JdomCDATA(this.text) : new JdomText(this.text));
    this.previousCDATA = this.inCDATA;
    this.text = "";
  }
  override endElement(): void {
    this.flushCharacters();
    const p = this.currentElement!.parent;
    if (p instanceof JdomDocument) this.atRoot = true;
    else this.currentElement = p;
  }
  startDTD(name: string | null, publicID: string | null, systemID: string | null): void {
    this.add(new JdomDocType(name!, publicID, systemID));
    this.inDTD = true;
  }
  endDTD(): void {
    (this.document.content.find((c) => c instanceof JdomDocType) as JdomDocType).internalSubset = this.internalSubset;
    this.inDTD = false;
  }
  startEntity(): void {}
  endEntity(): void {}
  startCDATA(): void {
    this.inCDATA = true;
  }
  endCDATA(): void {
    this.previousCDATA = true;
    this.inCDATA = false;
  }
  comment(ch: Uint16Array | null, start: number, length: number): void {
    this.flushCharacters();
    const text = stringFromChars(ch, start, length);
    if (!this.inDTD && text !== "") this.add(new JdomComment(text));
  }
  private static externalId(publicID: string | null, systemID: string | null): string {
    return (publicID !== null ? ` PUBLIC "${publicID}"` : "") + (systemID !== null ? `${publicID === null ? " SYSTEM " : " "}"${systemID}"` : "");
  }
  override notationDecl(name: string | null, publicID: string | null, systemID: string | null): void {
    this.internalSubset += `  <!NOTATION ${name}${JdomSAXHandler.externalId(publicID, systemID)}>\n`;
  }
  override unparsedEntityDecl(name: string | null, publicID: string | null, systemID: string | null, notationName: string | null): void {
    this.internalSubset += `  <!ENTITY ${name}${JdomSAXHandler.externalId(publicID, systemID)} NDATA ${notationName}>\n`;
  }
}

/** org.jdom.input.BuilderErrorHandler: an error is an exception, a warning nothing. */
class JdomBuilderErrorHandler implements JavaErrorHandler {
  warning(): void {}
  error(exception: JavaSAXParseException | null): void {
    throw exception!;
  }
  fatalError(exception: JavaSAXParseException | null): void {
    throw exception!;
  }
}

/** org.jdom.input.SAXBuilder, from its () constructor. */
export class JdomSAXBuilder {
  static readonly $javaName: string = "org.jdom.input.SAXBuilder";
  private reuseParser = true;
  static new$(): JdomSAXBuilder {
    return new JdomSAXBuilder();
  }
  setReuseParser(reuseParser: boolean): void {
    this.reuseParser = reuseParser;
  }

  /**
   * build(InputStream): the document, or a JDOMParseException for a SAXParseException, the one SAXException a parse by
   * Xerces ends in (see the head). An IOException and a RuntimeException go to the caller.
   */
  build(stream: JavaInputStream | null): JdomDocument {
    if (this.reuseParser) throw new Error("SAXBuilder.build: reusing the parser is not in the port (ADL turns it off)");
    const handler = new JdomSAXHandler();
    try {
      const parser = JdomSAXBuilder.createParser();
      parser.setContentHandler(handler);
      parser.setDTDHandler(handler);
      parser.setErrorHandler(new JdomBuilderErrorHandler());
      // JDOM tries http://xml.org/sax/handlers/LexicalHandler first, which Xerces does not recognize.
      parser.setProperty("http://xml.org/sax/properties/lexical-handler", handler);
      parser.parse(JavaInputSource.new$InputStream(stream));
      return handler.document;
    } catch (e) {
      if (e instanceof JavaSAXParseException) {
        const systemId = e.getSystemId();
        throw new JdomParseException(`Error on line ${e.getLineNumber()}${systemId !== null ? ` of document ${systemId}` : ""}`, e);
      }
      throw e;
    }
  }

  /**
   * JAXPParserFactory.createParser(false, no features, no properties), which JDOM calls by reflection. It then turns on
   * external-general-entities when it is off; in Xerces it is on.
   */
  private static createParser(): JavaXMLReader {
    const factory = JavaSAXParserFactory.newInstance();
    factory.setNamespaceAware(true);
    return factory.newSAXParser().getXMLReader()!;
  }
}
