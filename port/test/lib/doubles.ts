/**
 * Test doubles a call scenario can hand the original and the translation alike (oracle/call-oracle.js
 * header, the double step; translation-conventions.md section 6, "Test doubles").
 *
 * The oracle makes each double with Nashorn's Java.extend over the Joda class (call-oracle.js DOUBLES),
 * implementing only the methods it lists. Java.extend's adapter throws UnsupportedOperationException from
 * every abstract method the script leaves out, and a script function overrides every overload of its name.
 * The doubles below do the same for every method the translated class declares: a listed name returns the
 * listed value from each of its overloads, and anything else throws UnsupportedOperationException, so
 * whatever the translated code calls on a double behaves as the adapter would.
 */
import { deref, JavaException, throwJava } from "../../src/java/runtime.ts";
import { System } from "../../src/java/system.ts";
import type { JavaAttributeList, JavaContentHandler, JavaDeclHandler, JavaDocumentHandler, JavaDTDHandler, JavaEntityResolver, JavaErrorHandler, JavaInputSource, JavaLexicalHandler, JavaSaxAttributes, JavaSaxLocator, JavaSAXParseException } from "../../src/java/sax.ts";
import { stringFromChars } from "../../src/java/chars.ts";
import type { AttributePSVI } from "../../src/org/apache/xerces/xni/psvi/AttributePSVI.ts";
import type { ElementPSVI } from "../../src/org/apache/xerces/xni/psvi/ElementPSVI.ts";
import type { XSSimpleType } from "../../src/org/apache/xerces/impl/dv/XSSimpleType.ts";
import type { StringList } from "../../src/org/apache/xerces/impl/xs/psvi/StringList.ts";
import type { XSAttributeDeclaration } from "../../src/org/apache/xerces/impl/xs/psvi/XSAttributeDeclaration.ts";
import type { XSElementDeclaration } from "../../src/org/apache/xerces/impl/xs/psvi/XSElementDeclaration.ts";
import type { XSModel } from "../../src/org/apache/xerces/impl/xs/psvi/XSModel.ts";
import type { XSNotationDeclaration } from "../../src/org/apache/xerces/impl/xs/psvi/XSNotationDeclaration.ts";
import type { XSSimpleTypeDefinition } from "../../src/org/apache/xerces/impl/xs/psvi/XSSimpleTypeDefinition.ts";
import type { XSTypeDefinition } from "../../src/org/apache/xerces/impl/xs/psvi/XSTypeDefinition.ts";
import type { JavaAvailableInputStream } from "../../src/java/InputStreamReader.ts";
import { JavaClassLoader, type JavaClassLoaderObject, type JavaClassObject } from "../../src/java/ClassLoader.ts";
import type { JavaInputStream } from "../../src/java/io.ts";
import { XNIException } from "../../src/org/apache/xerces/xni/XNIException.ts";
import type { XMLComponentManager } from "../../src/org/apache/xerces/xni/parser/XMLComponentManager.ts";
import { XMLConfigurationException } from "../../src/org/apache/xerces/xni/parser/XMLConfigurationException.ts";
import type { XMLEntityResolver } from "../../src/org/apache/xerces/xni/parser/XMLEntityResolver.ts";
import type { XMLDTDScanner } from "../../src/org/apache/xerces/xni/parser/XMLDTDScanner.ts";
import type { XMLInputSource } from "../../src/org/apache/xerces/xni/parser/XMLInputSource.ts";
import type { XMLResourceIdentifier } from "../../src/org/apache/xerces/xni/XMLResourceIdentifier.ts";
import type { XMLEntityHandler } from "../../src/org/apache/xerces/impl/XMLEntityHandler.ts";
import type { EntityState } from "../../src/org/apache/xerces/impl/validation/EntityState.ts";
import type { XMLErrorHandler } from "../../src/org/apache/xerces/xni/parser/XMLErrorHandler.ts";
import type { XMLParseException } from "../../src/org/apache/xerces/xni/parser/XMLParseException.ts";
import type { LmsLoggerInterface } from "../../src/org/adl/logging/LmsLoggerInterface.ts";
import type { LogMessage } from "../../src/org/adl/util/LogMessage.ts";
import { DateTimeField } from "../../src/org/joda/time/DateTimeField.ts";
import type { DateTimeFieldType } from "../../src/org/joda/time/DateTimeFieldType.ts";
import { DurationField } from "../../src/org/joda/time/DurationField.ts";
import type { DurationFieldType } from "../../src/org/joda/time/DurationFieldType.ts";
import type { W3CDOMBuilderFilter, W3CElement, W3CEvent, W3CEventListener, W3CNode } from "../../src/java/dom.ts";
import { CoreDocumentImpl$UserDataRecord } from "../../src/org/apache/xerces/dom/CoreDocumentImpl.ts";
import { DocumentImpl$LEntry } from "../../src/org/apache/xerces/dom/DocumentImpl.ts";
import type { EventImpl } from "../../src/org/apache/xerces/dom/events/EventImpl.ts";
import { MutationEventImpl } from "../../src/org/apache/xerces/dom/events/MutationEventImpl.ts";
import type { UserDataHandler } from "../../src/org/apache/xerces/dom3/UserDataHandler.ts";
import type { JavaVector } from "../../src/java/runtime.ts";
import { JSObject } from "../../src/java/JSObject.ts";
import { PackageChecker } from "../../src/org/adl/validator/packagechecker/PackageChecker.ts";
import type { Result } from "../../src/org/adl/validator/util/Result.ts";
import type { XMLLocator } from "../../src/org/apache/xerces/xni/XMLLocator.ts";
import type { Augmentations } from "../../src/org/apache/xerces/xni/Augmentations.ts";
import type { QName } from "../../src/org/apache/xerces/xni/QName.ts";
import type { XMLAttributes } from "../../src/org/apache/xerces/xni/XMLAttributes.ts";
import type { XMLDocumentHandler } from "../../src/org/apache/xerces/xni/XMLDocumentHandler.ts";
import type { XMLDTDContentModelHandler } from "../../src/org/apache/xerces/xni/XMLDTDContentModelHandler.ts";
import type { XMLDTDHandler } from "../../src/org/apache/xerces/xni/XMLDTDHandler.ts";
import type { XMLString } from "../../src/org/apache/xerces/xni/XMLString.ts";
import type { Grammar } from "../../src/org/apache/xerces/xni/grammars/Grammar.ts";
import type { XMLGrammarDescription } from "../../src/org/apache/xerces/xni/grammars/XMLGrammarDescription.ts";
import type { XMLGrammarPool } from "../../src/org/apache/xerces/xni/grammars/XMLGrammarPool.ts";
import type { XMLDocumentSource } from "../../src/org/apache/xerces/xni/parser/XMLDocumentSource.ts";
import type { XMLDTDDescription } from "../../src/org/apache/xerces/impl/dtd/XMLDTDDescription.ts";

function adapterUnsupported(): never {
  throw new JavaException("UnsupportedOperationException");
}

/** impreciseDurationField: { isPrecise: false }. */
class ImpreciseDurationFieldDouble extends DurationField {
  static override readonly $javaName: string = "org.joda.time.DurationField";
  override isPrecise(): boolean {
    return false;
  }
  override getType(): DurationFieldType | null {
    return adapterUnsupported();
  }
  override isSupported(): boolean {
    return adapterUnsupported();
  }
  override getUnitMillis(): bigint {
    return adapterUnsupported();
  }
  override add$JI(_instant: bigint, _value: number): bigint {
    return adapterUnsupported();
  }
  override add$JJ(_instant: bigint, _value: bigint): bigint {
    return adapterUnsupported();
  }
  override compareTo(_durationField: unknown): number {
    return adapterUnsupported();
  }
}

/** unitlessDateTimeField: { isSupported: true, getDurationField: null, getMinimumValue: 0, getMaximumValue: 99 }. */
class UnitlessDateTimeFieldDouble extends DateTimeField {
  static override readonly $javaName: string = "org.joda.time.DateTimeField";
  override isSupported(): boolean {
    return true;
  }
  override getDurationField(): DurationField | null {
    return null;
  }
  override getMinimumValue$(): number {
    return 0;
  }
  override getMaximumValue$(): number {
    return 99;
  }
  override getMaximumValue$J(_instant: bigint): number {
    return 99;
  }
  override getType(): DateTimeFieldType | null {
    return adapterUnsupported();
  }
  override get(_instant: bigint): number {
    return adapterUnsupported();
  }
  override add$JI(_instant: bigint, _value: number): bigint {
    return adapterUnsupported();
  }
  override set$JI(_instant: bigint, _value: number): bigint {
    return adapterUnsupported();
  }
  override set$JSO(_instant: bigint, _text: string | null, _locale: unknown): bigint {
    return adapterUnsupported();
  }
  override getRangeDurationField(): DurationField | null {
    return adapterUnsupported();
  }
  override isLeap(_instant: bigint): boolean {
    return adapterUnsupported();
  }
  override getLeapDurationField(): DurationField | null {
    return adapterUnsupported();
  }
  override roundFloor(_instant: bigint): bigint {
    return adapterUnsupported();
  }
  override remainder(_instant: bigint): bigint {
    return adapterUnsupported();
  }
}

/** w3cNode: an org.w3c.dom.Node that implements nothing (MetadataData only stores it). */
class W3CNodeDouble implements Pick<W3CNode, "$w3cNode"> {
  readonly $w3cNode = true as const;
}

/** xmlLocator: a Xerces XMLLocator with a distinct value for each getter, as the oracle's (call-oracle.js DOUBLES). */
class XMLLocatorDouble implements XMLLocator {
  getPublicId(): string | null {
    return "-//ADL//PUBLIC";
  }
  getLiteralSystemId(): string | null {
    return "imsmanifest.xml";
  }
  getExpandedSystemId(): string | null {
    return "file:///C:/pkg/imsmanifest.xml";
  }
  getBaseSystemId(): string | null {
    return "file:///C:/pkg/";
  }
  getLineNumber(): number {
    return 7;
  }
  getColumnNumber(): number {
    return 13;
  }
}

/** xmlLocatorBare: an XMLLocator whose expanded id has no "/", its public and base ids null (call-oracle.js DOUBLES). */
class XMLLocatorBareDouble implements XMLLocator {
  getPublicId(): string | null {
    return null;
  }
  getLiteralSystemId(): string | null {
    return "bare.xml";
  }
  getExpandedSystemId(): string | null {
    return "bare.xml";
  }
  getBaseSystemId(): string | null {
    return null;
  }
  getLineNumber(): number {
    return 1;
  }
  getColumnNumber(): number {
    return 0;
  }
}

/** xmlErrorHandler: an XMLErrorHandler that prints each report to System.err and returns, as the oracle's (call-oracle.js DOUBLES). */
class XMLErrorHandlerDouble implements XMLErrorHandler {
  readonly $xmlErrorHandler = true as const;
  warning(domain: string | null, key: string | null, e: XMLParseException | null): void {
    System.err.println(`warning ${domain} ${key} ${deref(e).toString()}`);
  }
  error(domain: string | null, key: string | null, e: XMLParseException | null): void {
    System.err.println(`error ${domain} ${key} ${deref(e).toString()}`);
  }
  fatalError(domain: string | null, key: string | null, e: XMLParseException | null): void {
    System.err.println(`fatalError ${domain} ${key} ${deref(e).toString()}`);
  }
}

/**
 * saxErrorHandler: a SAX ErrorHandler, as the oracle's (call-oracle.js saxErrorHandlerDouble): each report printed
 * with its wrapped exception, then the method's exception thrown (read at the call), or a return.
 */
class SaxErrorHandlerDouble implements JavaErrorHandler {
  private readonly throwing: (method: string) => unknown;
  constructor(throwing: (method: string) => unknown) {
    this.throwing = throwing;
  }
  private report(method: string, e: JavaSAXParseException | null): void {
    const x = deref(e).getException();
    System.err.println(`${method} ${e!.toString()} | ${x === null ? "null" : x.toString()}`);
    const t = this.throwing(method);
    if (t !== undefined) throw t;
  }
  warning(e: JavaSAXParseException | null): void {
    this.report("warning", e);
  }
  error(e: JavaSAXParseException | null): void {
    this.report("error", e);
  }
  fatalError(e: JavaSAXParseException | null): void {
    this.report("fatalError", e);
  }
}

/** saxEntityResolver: a SAX EntityResolver, as the oracle's (call-oracle.js saxEntityResolverDouble). */
class SaxEntityResolverDouble implements JavaEntityResolver {
  private readonly answer: () => unknown;
  constructor(answer: () => unknown) {
    this.answer = answer;
  }
  resolveEntity(publicId: string | null, systemId: string | null): JavaInputSource | null {
    System.err.println(`resolveEntity ${publicId} ${systemId}`);
    return this.answer() as JavaInputSource | null;
  }
}

/** The text of a saxHandler double's arguments, as the oracle's (call-oracle.js saxHandlerDouble). */
const quoted = (v: string | null): string => (v === null ? "null" : `[${v}]`);
const charRange = (ch: Uint16Array | null, start: number, length: number): string => `${start} ${length} ${quoted(stringFromChars(ch, start, length))}`;

/** saxHandler: a SAX handler of one kind, as the oracle's: each call printed, then the method's exception thrown or a return. */
class SaxHandlerDouble {
  private readonly kind: string;
  private readonly throwing: (method: string) => unknown;
  constructor(kind: string, throwing: (method: string) => unknown) {
    this.kind = kind;
    this.throwing = throwing;
  }
  protected say(method: string, ...parts: string[]): void {
    System.err.println([`${this.kind}.${method}`, ...parts].join(" "));
    const t = this.throwing(method);
    if (t !== undefined) throw t;
  }
}

class SaxDocumentEventsDouble extends SaxHandlerDouble {
  private locator: JavaSaxLocator | null = null;
  protected where(): string {
    return "@" + (this.locator === null ? "none" : quoted(this.locator.getSystemId()));
  }
  setDocumentLocator(l: JavaSaxLocator | null): void {
    this.locator = l;
    this.say("setDocumentLocator", this.where());
  }
  startDocument(): void { this.say("startDocument"); }
  endDocument(): void { this.say("endDocument"); }
  characters(ch: Uint16Array | null, start: number, length: number): void { this.say("characters", charRange(ch, start, length)); }
  ignorableWhitespace(ch: Uint16Array | null, start: number, length: number): void { this.say("ignorableWhitespace", charRange(ch, start, length)); }
  processingInstruction(target: string | null, data: string | null): void { this.say("processingInstruction", quoted(target), quoted(data)); }
}

class SaxContentDouble extends SaxDocumentEventsDouble implements JavaContentHandler {
  startPrefixMapping(prefix: string | null, uri: string | null): void { this.say("startPrefixMapping", quoted(prefix), quoted(uri)); }
  endPrefixMapping(prefix: string | null): void { this.say("endPrefixMapping", quoted(prefix)); }
  startElement(uri: string | null, local: string | null, qName: string | null, atts: JavaSaxAttributes | null): void {
    const a = deref(atts);
    const n = a.getLength();
    const each: string[] = [];
    for (let i = 0; i < n; i++) each.push([a.getURI(i), a.getLocalName(i), a.getQName(i), a.getType(i), a.getValue(i), a.getValue$S(a.getQName(i))].map(quoted).join(""));
    this.say("startElement", quoted(uri), quoted(local), quoted(qName), String(n), ...each, this.where());
  }
  endElement(uri: string | null, local: string | null, qName: string | null): void { this.say("endElement", quoted(uri), quoted(local), quoted(qName)); }
}

class SaxDocumentDouble extends SaxDocumentEventsDouble implements JavaDocumentHandler {
  startElement(name: string | null, atts: JavaAttributeList | null): void {
    const a = deref(atts);
    const n = a.getLength();
    const each: string[] = [];
    for (let i = 0; i < n; i++) each.push([a.getType(i), a.getValue(i)].map(quoted).join(""));
    this.say("startElement", quoted(name), String(n), ...each, this.where());
  }
  endElement(name: string | null): void { this.say("endElement", quoted(name)); }
}

class SaxDTDDouble extends SaxHandlerDouble implements JavaDTDHandler {
  notationDecl(name: string | null, publicId: string | null, systemId: string | null): void { this.say("notationDecl", ...[name, publicId, systemId].map(quoted)); }
  unparsedEntityDecl(name: string | null, publicId: string | null, systemId: string | null, notation: string | null): void { this.say("unparsedEntityDecl", ...[name, publicId, systemId, notation].map(quoted)); }
}

class SaxLexicalDouble extends SaxHandlerDouble implements JavaLexicalHandler {
  readonly $lexicalHandler = true as const;
  startDTD(name: string | null, publicId: string | null, systemId: string | null): void { this.say("startDTD", ...[name, publicId, systemId].map(quoted)); }
  endDTD(): void { this.say("endDTD"); }
  startEntity(name: string | null): void { this.say("startEntity", quoted(name)); }
  endEntity(name: string | null): void { this.say("endEntity", quoted(name)); }
  startCDATA(): void { this.say("startCDATA"); }
  endCDATA(): void { this.say("endCDATA"); }
  comment(ch: Uint16Array | null, start: number, length: number): void { this.say("comment", charRange(ch, start, length)); }
}

class SaxDeclDouble extends SaxHandlerDouble implements JavaDeclHandler {
  readonly $declHandler = true as const;
  elementDecl(name: string | null, model: string | null): void { this.say("elementDecl", ...[name, model].map(quoted)); }
  attributeDecl(eName: string | null, aName: string | null, type: string | null, mode: string | null, value: string | null): void { this.say("attributeDecl", ...[eName, aName, type, mode, value].map(quoted)); }
  internalEntityDecl(name: string | null, value: string | null): void { this.say("internalEntityDecl", ...[name, value].map(quoted)); }
  externalEntityDecl(name: string | null, publicId: string | null, systemId: string | null): void { this.say("externalEntityDecl", ...[name, publicId, systemId].map(quoted)); }
}

const SAX_HANDLERS: Readonly<Record<string, { make: typeof SaxHandlerDouble; methods: readonly string[] }>> = {
  content: { make: SaxContentDouble, methods: ["setDocumentLocator", "startDocument", "endDocument", "startPrefixMapping", "endPrefixMapping", "startElement", "endElement", "characters", "ignorableWhitespace", "processingInstruction"] },
  document: { make: SaxDocumentDouble, methods: ["setDocumentLocator", "startDocument", "endDocument", "startElement", "endElement", "characters", "ignorableWhitespace", "processingInstruction"] },
  dtd: { make: SaxDTDDouble, methods: ["notationDecl", "unparsedEntityDecl"] },
  lexical: { make: SaxLexicalDouble, methods: ["startDTD", "endDTD", "startEntity", "endEntity", "startCDATA", "endCDATA", "comment"] },
  decl: { make: SaxDeclDouble, methods: ["elementDecl", "attributeDecl", "internalEntityDecl", "externalEntityDecl"] },
};

/** psvi: a Xerces ElementPSVI or AttributePSVI, as the oracle's (call-oracle.js psviDouble). */
const PSVI_GETTERS: Readonly<Record<string, readonly string[]>> = {
  element: ["getValidationContext", "getValidity", "getErrorCodes", "getTypeDefinition", "getMemberTypeDefinition", "getIsSchemaSpecified", "getElementDeclaration", "getNotation", "getSchemaInformation"],
  attribute: ["getValidationContext", "getValidity", "getErrorCodes", "getTypeDefinition", "getMemberTypeDefinition", "getIsSchemaSpecified", "getAttributeDeclaration"],
};
class PSVIDouble implements ElementPSVI, AttributePSVI {
  private readonly attempted: number;
  private readonly normalized: string | null;
  /** What returns gives for a getter, or undefined. */
  private readonly returned: (getter: string) => unknown;
  constructor(attempted: number, normalized: string | null, returned: (getter: string) => unknown) {
    this.attempted = attempted;
    this.normalized = normalized;
    this.returned = returned;
  }
  private object<T>(getter: string): T | null {
    return (this.returned(getter) ?? null) as T | null;
  }
  getValidationContext(): string | null { return this.object("getValidationContext"); }
  getValidity(): number { return (this.returned("getValidity") ?? 0) as number; }
  getErrorCodes(): StringList | null { return this.object("getErrorCodes"); }
  getTypeDefinition(): XSTypeDefinition | null { return this.object("getTypeDefinition"); }
  getMemberTypeDefinition(): XSSimpleTypeDefinition | null { return this.object("getMemberTypeDefinition"); }
  getIsSchemaSpecified(): boolean { return (this.returned("getIsSchemaSpecified") ?? false) as boolean; }
  getElementDeclaration(): XSElementDeclaration | null { return this.object("getElementDeclaration"); }
  getNotation(): XSNotationDeclaration | null { return this.object("getNotation"); }
  getSchemaInformation(): XSModel | null { return this.object("getSchemaInformation"); }
  getAttributeDeclaration(): XSAttributeDeclaration | null { return this.object("getAttributeDeclaration"); }
  getValidationAttempted(): number { return this.attempted; }
  getSchemaNormalizedValue(): string | null { return this.normalized; }
}

/** xsItem: an object of a schema interface, as the oracle's (call-oracle.js xsItemDouble). */
const XS_ITEMS: readonly string[] = ["XSAttributeDeclaration", "XSElementDeclaration", "XSNotationDeclaration", "XSModel", "StringList", "XSTypeDefinition", "XSSimpleTypeDefinition", "XSSimpleType"];
class XSItemDouble implements XSAttributeDeclaration, XSSimpleType {
  private readonly id: boolean;
  private readonly of: () => XSSimpleTypeDefinition | null;
  constructor(id: boolean, of: () => XSSimpleTypeDefinition | null) {
    this.id = id;
    this.of = of;
  }
  isIDType(): boolean { return this.id; }
  getTypeDefinition(): XSSimpleTypeDefinition | null { return this.of(); }
}

/** domBuilderFilter: prints each node it is asked about and answers by its name, as the oracle's (call-oracle.js builderFilterDouble). */
class BuilderFilterDouble implements W3CDOMBuilderFilter {
  private readonly show: number;
  private readonly starts: Readonly<Record<string, number>>;
  private readonly accepts: Readonly<Record<string, number>>;
  constructor(show: number, starts: Readonly<Record<string, number>>, accepts: Readonly<Record<string, number>>) {
    this.show = show;
    this.starts = starts;
    this.accepts = accepts;
  }
  private answer(kind: string, map: Readonly<Record<string, number>>, node: W3CNode | null): number {
    const n = deref(node);
    System.err.println(`${kind} ${n.getNodeType()} ${n.getNodeName()} ${n.getNodeValue()}`);
    const name = String(n.getNodeName());
    return Object.hasOwn(map, name) ? map[name] : 1;
  }
  getWhatToShow(): number { return this.show; }
  startElement(n: W3CElement | null): number { return this.answer("startElement", this.starts, n); }
  acceptNode(n: W3CNode | null): number { return this.answer("acceptNode", this.accepts, n); }
}

/**
 * classLoader: a java.lang.ClassLoader, as the oracle's (call-oracle.js classLoaderDouble): each call printed,
 * getResourceAsStream answering the name's ref or null, loadClass throwing the name's ref or asking the
 * scenario's loader, which in the port is JavaClassLoader.APP.
 */
class ClassLoaderDouble implements JavaClassLoaderObject {
  private readonly resource: (name: string) => unknown;
  private readonly throwing: (name: string) => unknown;
  constructor(resource: (name: string) => unknown, throwing: (name: string) => unknown) {
    this.resource = resource;
    this.throwing = throwing;
  }
  loadClass(name: string | null): JavaClassObject {
    System.err.println(`loadClass ${name}`);
    const t = name === null ? undefined : this.throwing(name);
    if (t !== undefined) throw t;
    return JavaClassLoader.APP.loadClass(name);
  }
  getResourceAsStream(name: string): JavaInputStream | null {
    System.err.println(`getResourceAsStream ${name}`);
    return this.resource(name) as JavaInputStream | null;
  }
}

/**
 * xmlComponentManager: an XMLComponentManager with the step's answers, as the oracle's (call-oracle.js
 * componentManagerDouble): a name features or properties lists gets its own answer, "xce" throwing
 * XMLConfigurationException(NOT_RECOGNIZED, name); any other name gets feature or property, and one left out
 * throws an XNIException.
 */
class XMLComponentManagerDouble implements XMLComponentManager {
  private readonly feature: boolean | undefined;
  private readonly property: (() => unknown) | undefined;
  private readonly features: ReadonlyMap<string, boolean | "xce">;
  private readonly properties: ReadonlyMap<string, (() => unknown) | "xce">;
  constructor(feature: boolean | undefined, property: (() => unknown) | undefined, features: ReadonlyMap<string, boolean | "xce">, properties: ReadonlyMap<string, (() => unknown) | "xce">) {
    this.feature = feature;
    this.property = property;
    this.features = features;
    this.properties = properties;
  }
  getFeature(name: string | null): boolean {
    System.err.println("getFeature " + name);
    const own = name === null ? undefined : this.features.get(name);
    if (own === "xce") throw XMLConfigurationException.new$HS(0, name);
    if (own !== undefined) return own;
    if (this.feature === undefined) throw XNIException.new$S("unknown " + name);
    return this.feature;
  }
  getProperty(name: string | null): unknown {
    System.err.println("getProperty " + name);
    const own = name === null ? undefined : this.properties.get(name);
    if (own === "xce") throw XMLConfigurationException.new$HS(0, name);
    if (own !== undefined) return own();
    if (this.property === undefined) throw XNIException.new$S("unknown " + name);
    return this.property();
  }
}

/** packageChecker: a PackageChecker whose check() returns null (PackageChecker declares no other method). */
class PackageCheckerDouble extends PackageChecker {
  override check(): Result | null {
    return null;
  }
}

/**
 * lmsLogger: an org.adl.logging.LmsLoggerInterface whose addMessage prints the log name, the message's
 * type and its text to System.out, as the oracle's does (call-oracle.js DOUBLES), so the step's captured
 * output compares every message. viewCurrentLog and retry throw UnsupportedOperationException.
 */
class LmsLoggerDouble implements LmsLoggerInterface {
  addMessage$SO(log: string | null, message: LogMessage | null): void {
    System.out.println("addMessage " + log + " " + deref(message).getMessageType() + " " + deref(message).getMessageText());
  }
  viewCurrentLog(): string | null {
    return adapterUnsupported();
  }
  retry(): boolean {
    return adapterUnsupported();
  }
}

type Text = string | null;
const isText = (v: unknown): v is Text => v === null || typeof v === "string";

/**
 * jsobject: a netscape.javascript.JSObject that answers from the step's table, as the oracle's does
 * (call-oracle.js jsObjectDouble): call(method, args) copies args, logs ["call", method, args] and takes the
 * answer listed for the method and those args, or the step's otherwise; getMember(name) logs ["get", name]
 * and returns the last answer; eval(s) logs ["eval", s] and answers null. Every other method throws
 * UnsupportedOperationException, as the adapter's.
 */
class JSObjectDouble extends JSObject {
  readonly log: unknown[] = [];
  private last: Text;
  private readonly answers: ReadonlyMap<string, Text>;
  private readonly otherwise: Text;
  constructor(answers: ReadonlyMap<string, Text>, otherwise: Text) {
    super();
    this.answers = answers;
    this.otherwise = otherwise;
    this.last = otherwise;
  }
  override call(methodName: string | null, args: unknown[] | null): unknown {
    const copy = args === null ? null : args.map((a) => (a === null ? null : String(a)));
    this.log.push(["call", methodName, copy]);
    const key = JSON.stringify([methodName, ...(copy ?? [])]);
    this.last = this.answers.has(key) ? this.answers.get(key)! : this.otherwise;
    return null;
  }
  override getMember(name: string | null): unknown {
    this.log.push(["get", name]);
    return this.last;
  }
  // JSObject.eval, the abstract page method, not the global eval: it evaluates nothing, logs ["eval", s] and
  // answers null, as the oracle's double does (oracle/call-oracle.js jsObjectDouble); getMember's last answer
  // is left as it was.
  override eval(s: string | null): unknown {
    this.log.push(["eval", s]);
    return null;
  }
  override setMember(): void {
    adapterUnsupported();
  }
  override removeMember(): void {
    adapterUnsupported();
  }
  override getSlot(): unknown {
    return adapterUnsupported();
  }
  override setSlot(): void {
    adapterUnsupported();
  }
}

function makeJSObject(step: { answers?: unknown; otherwise?: unknown }): JSObjectDouble {
  const { answers, otherwise } = step;
  if (!Array.isArray(answers) || !isText(otherwise)) throw new Error("replay: jsobject double: answers must be a list and otherwise a string or null");
  const table = new Map<string, Text>();
  for (const a of answers as unknown[]) {
    if (!Array.isArray(a) || a.length !== 3 || typeof a[0] !== "string" || !Array.isArray(a[1]) || !(a[1] as unknown[]).every(isText) || !isText(a[2])) {
      throw new Error("replay: jsobject double: each answer is [method, [args: strings or null], value: string or null]");
    }
    table.set(JSON.stringify([a[0], ...(a[1] as Text[])]), a[2]);
  }
  return new JSObjectDouble(table, otherwise);
}

/** The calls step: the log of the jsobject double a ref holds, as JSON text, emptied. */
export function jsObjectLog(d: unknown, ref: string): string {
  if (!(d instanceof JSObjectDouble)) throw new Error(`replay: calls step: ref ${ref} is not a jsobject double`);
  const text = JSON.stringify(d.log);
  d.log.length = 0;
  return text;
}

/**
 * inputStream: a java.io.InputStream over the step's bytes, as the oracle's (call-oracle.js inputStreamDouble):
 * read() gives the next byte or -1; read(byte[], int, int) gives -1 once the bytes are all read, otherwise at
 * most the next number in reads, or len once reads is used up. close() throws IOException "close" when the step
 * gives closes "ioe". Every call prints to System.err.
 */
class InputStreamDouble implements JavaAvailableInputStream {
  private pos = 0;
  private k = 0;
  private a = 0;
  private readonly data: Uint8Array;
  private readonly reads: readonly number[];
  private readonly avails: readonly (number | "ioe" | "rte")[];
  private readonly closesIoe: boolean;
  constructor(data: Uint8Array, reads: readonly number[], avails: readonly (number | "ioe" | "rte")[], closesIoe = false) {
    this.data = data;
    this.reads = reads;
    this.avails = avails;
    this.closesIoe = closesIoe;
  }
  available(): number {
    System.err.println("available");
    const v = this.a < this.avails.length ? this.avails[this.a++] : 0;
    if (v === "ioe") throwJava("IOException", "available");
    if (v === "rte") throwJava("RuntimeException", "available");
    return v;
  }
  read(): number {
    System.err.println("read");
    return this.pos < this.data.length ? this.data[this.pos++] : -1;
  }
  read$BII(b: Uint8Array | Int8Array, off: number, len: number): number {
    System.err.println("read " + off + " " + len);
    if (this.pos >= this.data.length) return -1;
    const most = this.k < this.reads.length ? this.reads[this.k++] : len;
    if (most < 0) return -1;
    const n = Math.min(most, len, this.data.length - this.pos);
    for (let j = 0; j < n; j++) b[off + j] = this.data[this.pos + j];
    this.pos += n;
    return n;
  }
  close(): void {
    System.err.println("close");
    if (this.closesIoe) throwJava("IOException", "close");
  }
}

/** A Xerces XMLResourceIdentifier's four ids, as the entity doubles print them (call-oracle.js resourceIds); null is refused. */
function resourceIds(id: XMLResourceIdentifier | null): string {
  if (id === null) throw new Error("replay: entity double: a null resource identifier");
  return `${id.getPublicId()} ${id.getLiteralSystemId()} ${id.getBaseSystemId()} ${id.getExpandedSystemId()}`;
}

/** xmlEntityHandler: an XMLEntityHandler printing each call to System.err, as the oracle's (call-oracle.js DOUBLES). */
class XMLEntityHandlerDouble implements XMLEntityHandler {
  // A call step may call it as the oracle calls the adapter: the interface's name, and its methods by descriptor.
  static readonly $javaName: string = "org.apache.xerces.impl.XMLEntityHandler";
  static readonly $jdkMethods: Readonly<Record<string, string>> = {
    "startEntity(Ljava/lang/String;Lorg/apache/xerces/xni/XMLResourceIdentifier;Ljava/lang/String;)V": "startEntity$SOS",
    "endEntity(Ljava/lang/String;)V": "endEntity$S",
  };
  startEntity$SOS(name: string | null, id: XMLResourceIdentifier | null, encoding: string | null): void {
    System.err.println(`startEntity ${name} ${resourceIds(id)} ${encoding}`);
  }
  endEntity$S(name: string | null): void {
    System.err.println(`endEntity ${name}`);
  }
}

/**
 * entityState: an EntityState printing each name isEntityUnparsed is asked about to System.err and answering
 * true for "logo" and "chart", false otherwise, as the oracle's (call-oracle.js DOUBLES).
 */
class EntityStateDouble implements EntityState {
  // A call step may call it as the oracle calls the adapter: the interface's name, and its method by descriptor.
  static readonly $javaName: string = "org.apache.xerces.impl.validation.EntityState";
  static readonly $jdkMethods: Readonly<Record<string, string>> = { "isEntityUnparsed(Ljava/lang/String;)Z": "isEntityUnparsed" };
  isEntityUnparsed(name: string | null): boolean {
    System.err.println(`isEntityUnparsed ${name}`);
    return name === "logo" || name === "chart";
  }
}

/** xmlEntityResolver: prints its four ids, then answers the step's ref, read at the call, or null, or by the literal system id from byId (call-oracle.js entityResolverDouble). */
class XMLEntityResolverDouble implements XMLEntityResolver {
  // A call step may call it as the oracle calls the adapter: the interface's name, and its method by descriptor.
  static readonly $javaName: string = "org.apache.xerces.xni.parser.XMLEntityResolver";
  static readonly $jdkMethods: Readonly<Record<string, string>> = {
    "resolveEntity(Lorg/apache/xerces/xni/XMLResourceIdentifier;)Lorg/apache/xerces/xni/parser/XMLInputSource;": "resolveEntity",
  };
  readonly $xmlEntityResolver = true as const;
  private readonly answer: (id: XMLResourceIdentifier | null) => unknown;
  constructor(answer: (id: XMLResourceIdentifier | null) => unknown) {
    this.answer = answer;
  }
  resolveEntity(id: XMLResourceIdentifier | null): XMLInputSource | null {
    System.err.println(`resolveEntity ${resourceIds(id)}`);
    return this.answer(id) as XMLInputSource | null;
  }
}

/** xmlDTDScanner: prints each call and answers from the step's lists, as the oracle's (call-oracle.js dtdScannerDouble). */
class XMLDTDScannerDouble implements XMLDTDScanner {
  // A call step may call it as the oracle calls the adapter: the interface's name, and its methods by descriptor.
  static readonly $javaName: string = "org.apache.xerces.xni.parser.XMLDTDScanner";
  static readonly $jdkMethods: Readonly<Record<string, string>> = {
    "setInputSource(Lorg/apache/xerces/xni/parser/XMLInputSource;)V": "setInputSource",
    "scanDTDInternalSubset(ZZZ)Z": "scanDTDInternalSubset",
    "scanDTDExternalSubset(Z)Z": "scanDTDExternalSubset",
  };
  readonly $xmlDTDScanner = true as const;
  private readonly internal: (boolean | "eof")[];
  private readonly external: (boolean | "eof")[];
  constructor(internal: (boolean | "eof")[], external: (boolean | "eof")[]) {
    this.internal = internal;
    this.external = external;
  }
  private static answer(l: (boolean | "eof")[]): boolean {
    const v = l.length === 0 ? false : l.shift()!;
    if (v === "eof") throwJava("EOFException");
    return v;
  }
  setInputSource(i: XMLInputSource | null): void {
    System.err.println("setInputSource " + (i === null ? "null" : `${i.getPublicId()} ${i.getSystemId()} ${i.getBaseSystemId()}`));
  }
  scanDTDInternalSubset(c: boolean, sa: boolean, ext: boolean): boolean {
    System.err.println(`scanDTDInternalSubset ${c} ${sa} ${ext}`);
    return XMLDTDScannerDouble.answer(this.internal);
  }
  scanDTDExternalSubset(c: boolean): boolean {
    System.err.println(`scanDTDExternalSubset ${c}`);
    return XMLDTDScannerDouble.answer(this.external);
  }
  setDTDHandler$XMLDTDHandler(): void {
    throw new Error("replay: xmlDTDScanner double: setDTDHandler is not answered");
  }
  setDTDContentModelHandler(): void {
    throw new Error("replay: xmlDTDScanner double: setDTDContentModelHandler is not answered");
  }
}

/**
 * The xniSink double's text, as the oracle's xniPrint: the method's name and each argument, a space between. A
 * QName is its four parts in braces; an XMLAttributes its length and each attribute's qname=value/non-normalized
 * value/specified in brackets; an XMLString its text in brackets; a resource identifier or locator its four ids;
 * a String[] its elements in brackets; Augmentations "aug". Null is "null" for each.
 */
function xniPrint(method: string, parts: readonly (string | null)[]): void {
  System.err.println(method + " " + parts.map((p) => (p === null ? "null" : p)).join(" "));
}
const xniQName = (q: QName | null): string | null => (q === null ? null : `{${q.prefix},${q.localpart},${q.rawname},${q.uri}}`);
function xniAttrs(at: XMLAttributes | null): string | null {
  if (at === null) return null;
  const n = at.getLength();
  const each: string[] = [];
  for (let i = 0; i < n; i++) each.push(`${at.getQName(i)}=${at.getValue$I(i)}/${at.getNonNormalizedValue(i)}/${at.isSpecified(i)}`);
  return `${n}[${each.join(" ")}]`;
}
const xniStr = (t: XMLString | null): string | null => (t === null ? null : `[${t.toString()}]`);
const xniIds = (id: XMLResourceIdentifier | null): string | null => (id === null ? null : resourceIds(id));
const xniArr = (a: readonly (string | null)[] | null): string | null => (a === null ? null : `[${a.map((x) => String(x)).join(",")}]`);
const xniAug = (a: Augmentations | null): string | null => (a === null ? null : "aug");

/** xniSink: an XMLDocumentHandler, XMLDTDHandler and XMLDTDContentModelHandler in one, printing each call, as the oracle's (call-oracle.js DOUBLES). */
class XniSinkDouble implements XMLDocumentHandler, XMLDTDHandler, XMLDTDContentModelHandler {
  static readonly $javaName: string = "org.apache.xerces.xni.XMLDocumentHandler";
  startDocument(l: XMLLocator | null, enc: string | null, a: Augmentations | null): void { xniPrint("startDocument", [xniIds(l), enc, xniAug(a)]); }
  xmlDecl(v: string | null, enc: string | null, sa: string | null, a: Augmentations | null): void { xniPrint("xmlDecl", [v, enc, sa, xniAug(a)]); }
  doctypeDecl(root: string | null, pub: string | null, sys: string | null, a: Augmentations | null): void { xniPrint("doctypeDecl", [root, pub, sys, xniAug(a)]); }
  comment(t: XMLString | null, a: Augmentations | null): void { xniPrint("comment", [xniStr(t), xniAug(a)]); }
  processingInstruction(target: string | null, d: XMLString | null, a: Augmentations | null): void { xniPrint("processingInstruction", [target, xniStr(d), xniAug(a)]); }
  startPrefixMapping(p: string | null, u: string | null, a: Augmentations | null): void { xniPrint("startPrefixMapping", [p, u, xniAug(a)]); }
  startElement(q: QName | null, at: XMLAttributes | null, a: Augmentations | null): void { xniPrint("startElement", [xniQName(q), xniAttrs(at), xniAug(a)]); }
  emptyElement(q: QName | null, at: XMLAttributes | null, a: Augmentations | null): void { xniPrint("emptyElement", [xniQName(q), xniAttrs(at), xniAug(a)]); }
  startGeneralEntity(n: string | null, id: XMLResourceIdentifier | null, enc: string | null, a: Augmentations | null): void { xniPrint("startGeneralEntity", [n, xniIds(id), enc, xniAug(a)]); }
  textDecl$SSO(v: string | null, enc: string | null, a: Augmentations | null): void { xniPrint("textDecl", [v, enc, xniAug(a)]); }
  endGeneralEntity(n: string | null, a: Augmentations | null): void { xniPrint("endGeneralEntity", [n, xniAug(a)]); }
  characters(t: XMLString | null, a: Augmentations | null): void { xniPrint("characters", [xniStr(t), xniAug(a)]); }
  ignorableWhitespace(t: XMLString | null, a: Augmentations | null): void { xniPrint("ignorableWhitespace", [xniStr(t), xniAug(a)]); }
  endElement(q: QName | null, a: Augmentations | null): void { xniPrint("endElement", [xniQName(q), xniAug(a)]); }
  endPrefixMapping(p: string | null, a: Augmentations | null): void { xniPrint("endPrefixMapping", [p, xniAug(a)]); }
  startCDATA(a: Augmentations | null): void { xniPrint("startCDATA", [xniAug(a)]); }
  endCDATA(a: Augmentations | null): void { xniPrint("endCDATA", [xniAug(a)]); }
  endDocument(a: Augmentations | null): void { xniPrint("endDocument", [xniAug(a)]); }
  setDocumentSource(src: XMLDocumentSource | null): void { xniPrint("setDocumentSource", [src === null ? null : "source"]); }
  startDTD(l: XMLLocator | null, a: Augmentations | null): void { xniPrint("startDTD", [xniIds(l), xniAug(a)]); }
  startParameterEntity(n: string | null, id: XMLResourceIdentifier | null, enc: string | null, a: Augmentations | null): void { xniPrint("startParameterEntity", [n, xniIds(id), enc, xniAug(a)]); }
  endParameterEntity(n: string | null, a: Augmentations | null): void { xniPrint("endParameterEntity", [n, xniAug(a)]); }
  startExternalSubset(id: XMLResourceIdentifier | null, a: Augmentations | null): void { xniPrint("startExternalSubset", [xniIds(id), xniAug(a)]); }
  endExternalSubset(a: Augmentations | null): void { xniPrint("endExternalSubset", [xniAug(a)]); }
  elementDecl(n: string | null, m: string | null, a: Augmentations | null): void { xniPrint("elementDecl", [n, m, xniAug(a)]); }
  startAttlist(n: string | null, a: Augmentations | null): void { xniPrint("startAttlist", [n, xniAug(a)]); }
  attributeDecl(el: string | null, at: string | null, type: string | null, en: readonly (string | null)[] | null, dt: string | null, dv: XMLString | null, ndv: XMLString | null, a: Augmentations | null): void {
    xniPrint("attributeDecl", [el, at, type, xniArr(en), dt, xniStr(dv), xniStr(ndv), xniAug(a)]);
  }
  endAttlist(a: Augmentations | null): void { xniPrint("endAttlist", [xniAug(a)]); }
  internalEntityDecl(n: string | null, t: XMLString | null, nt: XMLString | null, a: Augmentations | null): void { xniPrint("internalEntityDecl", [n, xniStr(t), xniStr(nt), xniAug(a)]); }
  externalEntityDecl(n: string | null, id: XMLResourceIdentifier | null, a: Augmentations | null): void { xniPrint("externalEntityDecl", [n, xniIds(id), xniAug(a)]); }
  unparsedEntityDecl(n: string | null, id: XMLResourceIdentifier | null, no: string | null, a: Augmentations | null): void { xniPrint("unparsedEntityDecl", [n, xniIds(id), no, xniAug(a)]); }
  notationDecl(n: string | null, id: XMLResourceIdentifier | null, a: Augmentations | null): void { xniPrint("notationDecl", [n, xniIds(id), xniAug(a)]); }
  startConditional(t: number, a: Augmentations | null): void { xniPrint("startConditional", [String(t), xniAug(a)]); }
  ignoredCharacters(t: XMLString | null, a: Augmentations | null): void { xniPrint("ignoredCharacters", [xniStr(t), xniAug(a)]); }
  endConditional(a: Augmentations | null): void { xniPrint("endConditional", [xniAug(a)]); }
  endDTD(a: Augmentations | null): void { xniPrint("endDTD", [xniAug(a)]); }
  startContentModel$SO(n: string | null, a: Augmentations | null): void { xniPrint("startContentModel", [n, xniAug(a)]); }
  any(a: Augmentations | null): void { xniPrint("any", [xniAug(a)]); }
  empty(a: Augmentations | null): void { xniPrint("empty", [xniAug(a)]); }
  startGroup(a: Augmentations | null): void { xniPrint("startGroup", [xniAug(a)]); }
  pcdata(a: Augmentations | null): void { xniPrint("pcdata", [xniAug(a)]); }
  element(n: string | null, a: Augmentations | null): void { xniPrint("element", [n, xniAug(a)]); }
  separator(t: number, a: Augmentations | null): void { xniPrint("separator", [String(t), xniAug(a)]); }
  occurrence(t: number, a: Augmentations | null): void { xniPrint("occurrence", [String(t), xniAug(a)]); }
  endGroup(a: Augmentations | null): void { xniPrint("endGroup", [xniAug(a)]); }
  endContentModel$O(a: Augmentations | null): void { xniPrint("endContentModel", [xniAug(a)]); }
}

/** xmlDocumentSource: prints the handler XMLDTDValidator gives it, as the oracle's (call-oracle.js DOUBLES). */
class XMLDocumentSourceDouble implements XMLDocumentSource {
  static readonly $javaName: string = "org.apache.xerces.xni.parser.XMLDocumentSource";
  setDocumentHandler$XMLDocumentHandler(h: XMLDocumentHandler | null): void {
    xniPrint("setDocumentHandler", [h === null ? null : "handler"]);
  }
}

/**
 * xmlGrammarPool: prints each call, answers retrieveInitialGrammarSet with the initial refs (null: no array) and
 * retrieveGrammar with the retrieves ref or null, both read at the call, as the oracle's (call-oracle.js
 * grammarPoolDouble). lockPool, unlockPool and clear are the adapter's unimplemented methods, which no reached
 * code calls.
 */
class XMLGrammarPoolDouble implements XMLGrammarPool {
  static readonly $javaName: string = "org.apache.xerces.xni.grammars.XMLGrammarPool";
  readonly $xmlGrammarPool = true as const;
  private readonly initial: (() => (Grammar | null)[]) | null;
  private readonly retrieves: () => Grammar | null;
  constructor(initial: (() => (Grammar | null)[]) | null, retrieves: () => Grammar | null) {
    this.initial = initial;
    this.retrieves = retrieves;
  }
  retrieveInitialGrammarSet(type: string | null): (Grammar | null)[] | null {
    xniPrint("retrieveInitialGrammarSet", [type]);
    return this.initial === null ? null : this.initial();
  }
  retrieveGrammar(d: XMLGrammarDescription | null): Grammar | null {
    xniPrint("retrieveGrammar", [d === null ? null : resourceIds(d) + " " + String((d as unknown as XMLDTDDescription).getRootName())]);
    return this.retrieves();
  }
  cacheGrammars(type: string | null, gs: (Grammar | null)[] | null): void {
    xniPrint("cacheGrammars", [type, gs === null ? null : `[${gs.map((g) => (g === null ? "null" : String((deref(g.getGrammarDescription()) as unknown as XMLDTDDescription).getRootName()))).join(",")}]`]);
  }
  lockPool(): void {
    throw new Error("replay: xmlGrammarPool double: lockPool is not implemented");
  }
  unlockPool(): void {
    throw new Error("replay: xmlGrammarPool double: unlockPool is not implemented");
  }
  clear(): void {
    throw new Error("replay: xmlGrammarPool double: clear is not implemented");
  }
}

/** The refs of a scenario with "nodes": true (call-oracle.js NODE_REFS), or null. */
let nodeRefs: Readonly<Record<string, unknown>> | null = null;
export function setNodeRefs(refs: Readonly<Record<string, unknown>> | null): void {
  nodeRefs = refs;
}
/** How a Xerces object is recorded: with the first ref that names it when the scenario asks (call-oracle.js nodeName). */
export function nodeName(v: unknown): string {
  for (const k of Object.keys(nodeRefs ?? {})) if (nodeRefs![k] === v) return `<xerces ${k}>`;
  return "<xerces>";
}

/** domListenerEntry's listener (call-oracle.js listenerEntryDouble). */
class EventListenerDouble implements W3CEventListener {
  private readonly clears: JavaVector<unknown> | null;
  private readonly does: "stop" | "prevent" | undefined;
  private readonly throws: unknown;
  constructor(clears: JavaVector<unknown> | null, does: "stop" | "prevent" | undefined, throws: unknown) {
    this.clears = clears;
    this.does = does;
    this.throws = throws;
  }
  handleEvent(event: W3CEvent | null): void {
    const e = event as EventImpl;
    const name = (n: unknown): string | null => (n === null ? null : nodeName(n));
    const parts = [e.type, String(e.eventPhase), name(e.target), name(e.currentTarget)];
    if (e instanceof MutationEventImpl) parts.push(name(e.relatedNode), e.prevValue, e.newValue, e.attrName, String(e.attrChange));
    xniPrint("handleEvent", parts);
    if (this.clears !== null) this.clears.removeAllElements();
    // stopPropagation() and preventDefault() only set these flags (EventImpl.java); neither is in the slice.
    if (this.does === "stop") e.stopPropagation$$EventImpl = true;
    if (this.does === "prevent") e.preventDefault$$EventImpl = true;
    if (this.throws !== undefined) throw this.throws;
  }
}

/** userDataRecord's handler (call-oracle.js userDataRecordDouble). */
class UserDataHandlerDouble implements UserDataHandler {
  handle(op: number, key: string | null, data: unknown, src: W3CNode | null, dst: W3CNode | null): void {
    xniPrint("handle", [String(op), key, data as string, nodeName(src), nodeName(dst)]);
  }
}

/** Every double makeDouble made, with its name, so a step that returns one records it by name. */
const madeDoubles = new WeakMap<object, string>();

/** The name of the double o is, or undefined when o is not one. */
export function doubleNameOf(o: object): string | undefined {
  return madeDoubles.get(o);
}

/** The double a double step names; an unknown name is a harness error, as in the oracle. */
export function makeDouble(name: string, step: { answers?: unknown; otherwise?: unknown; feature?: unknown; property?: unknown; features?: unknown; properties?: unknown; resolves?: unknown; byId?: unknown; throws?: unknown; kind?: unknown; item?: unknown; attempted?: unknown; normalized?: unknown; source?: unknown; resources?: unknown; loadThrows?: unknown; internal?: unknown; external?: unknown; initial?: unknown; retrieves?: unknown; bytes?: unknown; reads?: unknown; avails?: unknown; closes?: unknown; document?: unknown; type?: unknown; capture?: unknown; does?: unknown; clears?: unknown; data?: unknown; handles?: unknown; returns?: unknown; is?: unknown; id?: unknown; of?: unknown; show?: unknown; starts?: unknown; accepts?: unknown } = {}, refs: Readonly<Record<string, unknown>> = {}): object {
  // A {ref} naming a ref the scenario has made, as the oracle's isRef.
  const refOf = (v: unknown): string | undefined => {
    if (v === null || typeof v !== "object" || Array.isArray(v) || Object.keys(v).join() !== "ref") return undefined;
    const r = (v as { ref: unknown }).ref;
    return typeof r === "string" && Object.hasOwn(refs, r) ? r : undefined;
  };
  const isMap = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === "object" && !Array.isArray(v);
  // Before every double, as the oracle: the classLoader double's keys on any other double are refused (#128).
  if (name !== "classLoader" && (step.resources !== undefined || step.loadThrows !== undefined)) throw new Error("replay: double step: resources and loadThrows belong to the classLoader double only");
  if (name === "inputStream") {
    const { bytes, reads = [], avails = [], closes } = step;
    if (typeof bytes !== "string" || !/^([0-9a-f]{2})*$/.test(bytes)) throw new Error("replay: inputStream double: bytes must be lowercase hex, two digits a byte");
    if (!Array.isArray(reads) || !reads.every((n) => Number.isInteger(n) && n >= -1)) throw new Error("replay: inputStream double: reads must be a list of counts, or -1");
    if (closes !== undefined && closes !== "ioe") throw new Error('replay: inputStream double: closes must be "ioe" when given');
    if (!Array.isArray(avails) || !avails.every((n) => n === "ioe" || n === "rte" || Number.isInteger(n))) throw new Error('replay: inputStream double: avails must be a list of ints, "ioe" or "rte"');
    const d = new InputStreamDouble(Uint8Array.from(bytes.match(/../g) ?? [], (h) => parseInt(h, 16)), reads as number[], avails as (number | "ioe" | "rte")[], closes === "ioe");
    madeDoubles.set(d, name);
    return d;
  }
  if (name === "xmlEntityResolver") {
    const { resolves, byId } = step;
    if (byId !== undefined) {
      if (resolves !== undefined || !isMap(byId) || !Object.values(byId).every((v) => v === null || refOf(v) !== undefined)) throw new Error("replay: xmlEntityResolver double: byId must map system ids to a ref or null, without resolves");
      const er = new XMLEntityResolverDouble((id) => {
        const k = String(deref(id).getLiteralSystemId());
        if (!Object.hasOwn(byId, k)) throw new Error(`replay: xmlEntityResolver double: no answer for the system id ${k}`);
        const v = byId[k];
        return v === null ? null : refs[refOf(v)!];
      });
      madeDoubles.set(er, name);
      return er;
    }
    const r = refOf(resolves);
    if (resolves !== null && r === undefined) throw new Error("replay: xmlEntityResolver double: resolves must be a ref or null");
    const er = new XMLEntityResolverDouble(() => (r === undefined ? null : refs[r]));
    madeDoubles.set(er, name);
    return er;
  }
  if (step.resolves !== undefined || step.byId !== undefined) throw new Error("replay: double step: resolves and byId belong to the xmlEntityResolver double only");
  if (name === "saxErrorHandler") {
    const t = step.throws === undefined ? {} : step.throws;
    if (!isMap(t) || !Object.entries(t).every(([k, v]) => (k === "warning" || k === "error" || k === "fatalError") && refOf(v) !== undefined)) throw new Error("replay: saxErrorHandler double: throws must map warning, error and fatalError to a ref");
    if (step.source !== undefined) throw new Error("replay: double step: source belongs to the saxEntityResolver double only");
    const h = new SaxErrorHandlerDouble((method) => (Object.hasOwn(t, method) ? refs[refOf(t[method])!] : undefined));
    madeDoubles.set(h, name);
    return h;
  }
  if (name === "saxEntityResolver") {
    const { source, throws } = step;
    const hasSource = source !== undefined;
    const hasThrows = throws !== undefined;
    if (hasSource === hasThrows || (hasSource && source !== null && refOf(source) === undefined) || (hasThrows && refOf(throws) === undefined)) throw new Error("replay: saxEntityResolver double: give exactly one of source, a ref or null, and throws, a ref");
    const r = new SaxEntityResolverDouble(() => {
      if (hasThrows) throw refs[refOf(throws)!];
      return source === null ? null : refs[refOf(source)!];
    });
    madeDoubles.set(r, name);
    return r;
  }
  if (name === "saxHandler") {
    const { kind, source } = step;
    const k = typeof kind === "string" && Object.hasOwn(SAX_HANDLERS, kind) ? SAX_HANDLERS[kind] : undefined;
    if (k === undefined) throw new Error("replay: saxHandler double: kind must be content, document, dtd, lexical or decl");
    const t = step.throws === undefined ? {} : step.throws;
    if (!isMap(t) || !Object.entries(t).every(([m, v]) => k.methods.includes(m) && refOf(v) !== undefined)) throw new Error("replay: saxHandler double: throws must map the kind's methods to a ref");
    if (source !== undefined) throw new Error("replay: double step: source belongs to the saxEntityResolver double only");
    const h = new k.make(kind as string, (method) => (Object.hasOwn(t, method) ? refs[refOf(t[method])!] : undefined));
    madeDoubles.set(h, name);
    return h;
  }
  if (name === "domListenerEntry") {
    const { document, type, capture, does, clears, throws } = step;
    if (refOf(document) === undefined || typeof type !== "string" || typeof capture !== "boolean") throw new Error("replay: domListenerEntry double: document must be a ref, type a string and capture a boolean");
    if (does !== undefined && does !== "stop" && does !== "prevent") throw new Error("replay: domListenerEntry double: does must be stop or prevent");
    if ((clears !== undefined && refOf(clears) === undefined) || (throws !== undefined && refOf(throws) === undefined)) throw new Error("replay: domListenerEntry double: clears and throws must be refs");
    // LEntry's and UserDataRecord's constructors are outside the slice, so the fields they set are set here.
    const l = new DocumentImpl$LEntry();
    l.type = type;
    l.listener = new EventListenerDouble(clears === undefined ? null : (refs[refOf(clears)!] as JavaVector<unknown>), does, throws === undefined ? undefined : refs[refOf(throws)!]);
    l.useCapture = capture;
    madeDoubles.set(l, name);
    return l;
  }
  if (name === "userDataRecord") {
    const { document, data, handles } = step;
    if (refOf(document) === undefined || typeof data !== "string" || typeof handles !== "boolean") throw new Error("replay: userDataRecord double: document must be a ref, data a string and handles a boolean");
    const u = new CoreDocumentImpl$UserDataRecord();
    u.fData = data;
    u.fHandler = handles ? new UserDataHandlerDouble() : null;
    madeDoubles.set(u, name);
    return u;
  }
  if (step.kind !== undefined) throw new Error("replay: double step: kind belongs to the saxHandler double only");
  if (step.throws !== undefined) throw new Error("replay: double step: throws belongs to the saxErrorHandler, saxEntityResolver and saxHandler doubles only");
  if (name === "psvi") {
    const { item, attempted, normalized } = step;
    if (item !== "element" && item !== "attribute") throw new Error("replay: psvi double: item must be element or attribute");
    if (!Number.isInteger(attempted)) throw new Error("replay: psvi double: attempted must be an int");
    if (normalized !== null && typeof normalized !== "string") throw new Error("replay: psvi double: normalized must be a string or null");
    const returns = step.returns === undefined ? {} : step.returns;
    if (!isMap(returns) || !Object.keys(returns).every((k) => PSVI_GETTERS[item].includes(k))) throw new Error("replay: psvi double: returns must map the item's getters to values");
    const p = new PSVIDouble(attempted as number, normalized, (k) => {
      const v = Object.hasOwn(returns, k) ? returns[k] : undefined;
      return isMap(v) ? refs[refOf(v)!] : v;
    });
    madeDoubles.set(p, name);
    return p;
  }
  if (step.item !== undefined || step.attempted !== undefined || step.normalized !== undefined) throw new Error("replay: double step: item, attempted and normalized belong to the psvi double only");
  if (step.returns !== undefined) throw new Error("replay: double step: returns belongs to the psvi double only");
  if (name === "xsItem") {
    const { is, id, of } = step;
    if (typeof is !== "string" || !XS_ITEMS.includes(is)) throw new Error("replay: xsItem double: is must name a schema interface");
    if ((id !== undefined) !== (is === "XSSimpleType") || (id !== undefined && typeof id !== "boolean")) throw new Error("replay: xsItem double: id is a boolean, for an XSSimpleType alone");
    if ((of !== undefined) !== (is === "XSAttributeDeclaration") || (of !== undefined && of !== null && refOf(of) === undefined)) throw new Error("replay: xsItem double: of is a ref or null, for an XSAttributeDeclaration alone");
    const x = new XSItemDouble(id === true, () => (of === null ? null : (refs[refOf(of)!] as XSSimpleTypeDefinition)));
    madeDoubles.set(x, name);
    return x;
  }
  if (step.is !== undefined || step.id !== undefined || step.of !== undefined) throw new Error("replay: double step: is, id and of belong to the xsItem double only");
  if (name === "domBuilderFilter") {
    const { show, starts = {}, accepts = {} } = step;
    if (!Number.isInteger(show) || !isMap(starts) || !isMap(accepts)) throw new Error("replay: domBuilderFilter double: show must be an int, starts and accepts maps");
    const f = new BuilderFilterDouble(show as number, starts as Record<string, number>, accepts as Record<string, number>);
    madeDoubles.set(f, name);
    return f;
  }
  if (step.show !== undefined || step.starts !== undefined || step.accepts !== undefined) throw new Error("replay: double step: show, starts and accepts belong to the domBuilderFilter double only");
  if (step.source !== undefined) throw new Error("replay: double step: source belongs to the saxEntityResolver double only");
  if (name === "classLoader") {
    const res = step.resources === undefined ? {} : step.resources;
    const lt = step.loadThrows === undefined ? {} : step.loadThrows;
    if (!isMap(res) || !Object.keys(res).every((k) => res[k] === null || refOf(res[k]) !== undefined)) throw new Error("replay: classLoader double: resources must map names to a ref or null");
    if (!isMap(lt) || !Object.keys(lt).every((k) => refOf(lt[k]) !== undefined)) throw new Error("replay: classLoader double: loadThrows must map class names to a ref");
    const l = new ClassLoaderDouble(
      (n) => (Object.hasOwn(res, n) && res[n] !== null ? refs[refOf(res[n])!] : null),
      (n) => (Object.hasOwn(lt, n) ? refs[refOf(lt[n])!] : undefined),
    );
    madeDoubles.set(l, name);
    return l;
  }
  if (name === "xmlDTDScanner") {
    const ok = (l: unknown): l is (boolean | "eof")[] | undefined => l === undefined || (Array.isArray(l) && l.every((v) => v === true || v === false || v === "eof"));
    const { internal, external } = step;
    if (!ok(internal) || !ok(external)) throw new Error('replay: xmlDTDScanner double: internal and external must be lists of true, false and "eof"');
    const ds = new XMLDTDScannerDouble(internal === undefined ? [] : internal.slice(), external === undefined ? [] : external.slice());
    madeDoubles.set(ds, name);
    return ds;
  }
  if (step.internal !== undefined || step.external !== undefined) throw new Error("replay: double step: internal and external belong to the xmlDTDScanner double only");
  if (name === "xmlGrammarPool") {
    const { initial, retrieves } = step;
    if (initial !== null && !(Array.isArray(initial) && initial.every((v) => v === null || refOf(v) !== undefined))) throw new Error("replay: xmlGrammarPool double: initial must be a list of refs and nulls, or null");
    const rr = refOf(retrieves);
    if (retrieves !== null && rr === undefined) throw new Error("replay: xmlGrammarPool double: retrieves must be a ref or null");
    const list = initial as unknown[] | null;
    const gp = new XMLGrammarPoolDouble(list === null ? null : () => list.map((v) => (v === null ? null : (refs[refOf(v)!] as Grammar))), () => (rr === undefined ? null : (refs[rr] as Grammar)));
    madeDoubles.set(gp, name);
    return gp;
  }
  if (step.initial !== undefined || step.retrieves !== undefined) throw new Error("replay: double step: initial and retrieves belong to the xmlGrammarPool double only");
  if (step.bytes !== undefined || step.reads !== undefined || step.avails !== undefined || step.closes !== undefined) throw new Error("replay: double step: bytes, reads, avails and closes belong to the inputStream double only");
  if (name === "jsobject") {
    const j = makeJSObject(step);
    madeDoubles.set(j, name);
    return j;
  }
  if (name === "xmlComponentManager") {
    const { feature, property, features = {}, properties = {} } = step;
    if (feature !== undefined && typeof feature !== "boolean") throw new Error("replay: xmlComponentManager double: feature must be a boolean");
    const ref = refOf(property);
    if (property !== undefined && property !== null && ref === undefined) throw new Error("replay: xmlComponentManager double: property must be a ref or null");
    if (!isMap(features) || !Object.values(features).every((v) => typeof v === "boolean" || v === "xce")) throw new Error('replay: xmlComponentManager double: features must map names to a boolean or "xce"');
    if (!isMap(properties) || !Object.values(properties).every((v) => v === null || v === "xce" || refOf(v) !== undefined)) throw new Error('replay: xmlComponentManager double: properties must map names to a ref, null or "xce"');
    const fm = new Map(Object.entries(features as Record<string, boolean | "xce">));
    const pm = new Map<string, (() => unknown) | "xce">(Object.entries(properties).map(([k, v]) => {
      if (v === "xce") return [k, "xce"];
      const pr = refOf(v);
      return [k, () => (pr === undefined ? null : refs[pr])];
    }));
    const m = new XMLComponentManagerDouble(feature, property === undefined ? undefined : () => (ref === undefined ? null : refs[ref]), fm, pm);
    madeDoubles.set(m, name);
    return m;
  }
  if (step.feature !== undefined || step.property !== undefined || step.features !== undefined || step.properties !== undefined) throw new Error("replay: double step: feature, property, features and properties belong to the xmlComponentManager double only");
  if (step.answers !== undefined || step.otherwise !== undefined) throw new Error("replay: double step: answers and otherwise belong to the jsobject double only");
  if (name === "lmsLogger") {
    const l = new LmsLoggerDouble();
    madeDoubles.set(l, name);
    return l;
  }
  if (name === "xmlLocator") {
    const x = new XMLLocatorDouble();
    madeDoubles.set(x, name);
    return x;
  }
  if (name === "xmlLocatorBare") {
    const x = new XMLLocatorBareDouble();
    madeDoubles.set(x, name);
    return x;
  }
  if (name === "xmlErrorHandler") {
    const h = new XMLErrorHandlerDouble();
    madeDoubles.set(h, name);
    return h;
  }
  if (name === "entityState") {
    const es = new EntityStateDouble();
    madeDoubles.set(es, name);
    return es;
  }
  if (name === "xmlEntityHandler") {
    const eh = new XMLEntityHandlerDouble();
    madeDoubles.set(eh, name);
    return eh;
  }
  if (name === "xniSink") {
    const k = new XniSinkDouble();
    madeDoubles.set(k, name);
    return k;
  }
  if (name === "xmlDocumentSource") {
    const ds = new XMLDocumentSourceDouble();
    madeDoubles.set(ds, name);
    return ds;
  }
  if (name === "w3cNode") {
    const n = new W3CNodeDouble();
    madeDoubles.set(n, name);
    return n;
  }
  let d: { init$(): void };
  if (name === "impreciseDurationField") d = new ImpreciseDurationFieldDouble() as unknown as { init$(): void };
  else if (name === "unitlessDateTimeField") d = new UnitlessDateTimeFieldDouble() as unknown as { init$(): void };
  else if (name === "packageChecker") d = new PackageCheckerDouble() as unknown as { init$(): void };
  else throw new Error(`replay: double step: unknown double ${name}`);
  // The superclass's constructor, as the adapter's super() runs it.
  d.init$();
  madeDoubles.set(d, name);
  return d;
}
