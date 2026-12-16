/**
 * org.xml.sax, as far as ADL's SAX content handlers, Xerces's SAX wrappers and Xerces's SAX parser use the types
 * (the parser is the translated one): DefaultHandler, Attributes (read by index), SAXException and
 * its three subclasses, InputSource, LocatorImpl, and the interfaces a parser reports through: ErrorHandler,
 * EntityResolver, ContentHandler, DocumentHandler, DTDHandler, LexicalHandler and DeclHandler; and XMLReader.
 */
import { registerClass } from "./classes.ts";
import type { JavaInputStream, JavaReader } from "./io.ts";
import { JavaException, deref } from "./runtime.ts";

/**
 * org.xml.sax.Attributes, the methods translated code calls or implements: the names scripts/ts-names.ts gives the
 * JDK's overloads (by index the bare name, by qualified name $S). AbstractSAXParser$AttributesProxy has them all.
 */
export interface JavaSaxAttributes {
  getLength(): number;
  getURI(index: number): string | null;
  getLocalName(index: number): string | null;
  getQName(index: number): string | null;
  getType(index: number): string | null;
  getValue(index: number): string | null;
  getValue$S(qName: string | null): string | null;
}

/** org.xml.sax.AttributeList (SAX1), the methods AbstractSAXParser$AttributesProxy has translated: not getName. */
export interface JavaAttributeList {
  getLength(): number;
  getType(index: number): string | null;
  getValue(index: number): string | null;
  getValue$S(name: string | null): string | null;
}

/**
 * org.xml.sax.Attributes, as org.xml.sax.helpers.AttributesImpl holds them (what a parser hands
 * startElement is a parser's own class, but the three methods read the same way): getLength(), and
 * getQName(i), getLocalName(i), getURI(i) and getValue(i), null for an index outside 0..length-1. The harness's attributes step builds
 * one, as the oracle builds an AttributesImpl with addAttribute("", qName, qName, "CDATA", value).
 */
export class JavaAttributes {
  static readonly $javaName: string = "org.xml.sax.helpers.AttributesImpl";
  private readonly items: readonly (readonly [string | null, string | null])[];
  constructor(items: readonly (readonly [string | null, string | null])[]) {
    this.items = items;
  }
  getLength(): number {
    return this.items.length;
  }
  getQName(index: number): string | null {
    return index >= 0 && index < this.items.length ? this.items[index][0] : null;
  }
  /** The qualified name, which addAttribute was given for both. */
  getLocalName(index: number): string | null {
    return this.getQName(index);
  }
  getURI(index: number): string | null {
    return index >= 0 && index < this.items.length ? "" : null;
  }
  getValue(index: number): string | null {
    return index >= 0 && index < this.items.length ? this.items[index][1] : null;
  }
}

/**
 * org.xml.sax.SAXException, as Java 8 has it. Its four constructors: () and (String) with no wrapped
 * exception, (Exception) with no message of its own, (String, Exception). getMessage() is the message, or,
 * when there is none, the wrapped exception's getMessage(); getException() is the wrapped exception;
 * toString() is Throwable's (the class name, ": " and getMessage() when it is not null), then, when an
 * exception is wrapped, a newline and its toString() (replay xerces-sax-wrappers.test.ts, recorded on Java 8).
 */
export class JavaSAXException extends JavaException {
  static readonly $javaName: string = "org.xml.sax.SAXException";
  static readonly $jdkFactories: Readonly<Record<string, string>> = {
    "(Ljava/lang/String;)V": "new$S",
    "(Ljava/lang/Exception;)V": "new$O",
    "(Ljava/lang/String;Ljava/lang/Exception;)V": "new$SO",
  };
  static override readonly $jdkMethods: Readonly<Record<string, string>> = {
    "toString()Ljava/lang/String;": "toString",
    "getMessage()Ljava/lang/String;": "getMessage",
    "getException()Ljava/lang/Exception;": "getException",
  };
  private readonly exception: JavaException | null;
  /** super(message) for the class javaClass names (a subclass passes its own), then the wrapped exception. */
  protected constructor(javaClass: string, message: string | null, exception: JavaException | null) {
    super(javaClass, message);
    this.exception = exception;
  }
  static new$(): JavaSAXException {
    return new JavaSAXException("SAXException", null, null);
  }
  static new$S(message: string | null): JavaSAXException {
    return new JavaSAXException("SAXException", message, null);
  }
  static new$O(e: JavaException | null): JavaSAXException {
    return new JavaSAXException("SAXException", null, e);
  }
  static new$SO(message: string | null, e: JavaException | null): JavaSAXException {
    return new JavaSAXException("SAXException", message, e);
  }
  override getMessage(): string | null {
    const message = super.getMessage();
    return message === null && this.exception !== null ? this.exception.getMessage() : message;
  }
  getException(): JavaException | null {
    return this.exception;
  }
  override toString(): string {
    return this.exception !== null ? super.toString() + "\n" + this.exception.toString() : super.toString();
  }
}

/** org.xml.sax.SAXNotRecognizedException, from its (String) constructor: a SAXException with no wrapped exception. */
export class JavaSAXNotRecognizedException extends JavaSAXException {
  static override readonly $javaName: string = "org.xml.sax.SAXNotRecognizedException";
  static override readonly $jdkFactories: Readonly<Record<string, string>> = { "(Ljava/lang/String;)V": "new$S" };
  static override new$S(message: string | null): JavaSAXNotRecognizedException {
    return new JavaSAXNotRecognizedException("SAXNotRecognizedException", message, null);
  }
}

/** org.xml.sax.SAXNotSupportedException, from its (String) constructor: a SAXException with no wrapped exception. */
export class JavaSAXNotSupportedException extends JavaSAXException {
  static override readonly $javaName: string = "org.xml.sax.SAXNotSupportedException";
  static override readonly $jdkFactories: Readonly<Record<string, string>> = { "(Ljava/lang/String;)V": "new$S" };
  static override new$S(message: string | null): JavaSAXNotSupportedException {
    return new JavaSAXNotSupportedException("SAXNotSupportedException", message, null);
  }
}

/**
 * org.xml.sax.Locator. LocatorProxy has translated only getSystemId, the one method reached code calls on it, so the
 * parser hands its handlers a JavaSaxLocator; SAXParseException reads all four, of a LocatorImpl.
 */
export interface JavaSaxLocator {
  getSystemId(): string | null;
}
export interface JavaFullSaxLocator extends JavaSaxLocator {
  getPublicId(): string | null;
  getLineNumber(): number;
  getColumnNumber(): number;
}

/** org.xml.sax.helpers.LocatorImpl: a bean of the two ids (null) and the line and column (0), as Java 8 has it. */
export class JavaLocatorImpl implements JavaFullSaxLocator {
  static readonly $javaName: string = "org.xml.sax.helpers.LocatorImpl";
  static readonly $jdkFactories: Readonly<Record<string, string>> = { "()V": "new$" };
  static readonly $jdkMethods: Readonly<Record<string, string>> = {
    "setPublicId(Ljava/lang/String;)V": "setPublicId",
    "getPublicId()Ljava/lang/String;": "getPublicId",
    "setSystemId(Ljava/lang/String;)V": "setSystemId",
    "getSystemId()Ljava/lang/String;": "getSystemId",
    "setLineNumber(I)V": "setLineNumber",
    "getLineNumber()I": "getLineNumber",
    "setColumnNumber(I)V": "setColumnNumber",
    "getColumnNumber()I": "getColumnNumber",
  };
  private publicId: string | null = null;
  private systemId: string | null = null;
  private lineNumber = 0;
  private columnNumber = 0;
  static new$(): JavaLocatorImpl {
    return new JavaLocatorImpl();
  }
  setPublicId(publicId: string | null): void {
    this.publicId = publicId;
  }
  getPublicId(): string | null {
    return this.publicId;
  }
  setSystemId(systemId: string | null): void {
    this.systemId = systemId;
  }
  getSystemId(): string | null {
    return this.systemId;
  }
  setLineNumber(lineNumber: number): void {
    this.lineNumber = lineNumber;
  }
  getLineNumber(): number {
    return this.lineNumber;
  }
  setColumnNumber(columnNumber: number): void {
    this.columnNumber = columnNumber;
  }
  getColumnNumber(): number {
    return this.columnNumber;
  }
}

/**
 * org.xml.sax.SAXParseException, a SAXException, from its (String, Locator) constructor (the Locator's ids, line and
 * column; for a null Locator no ids and line and column -1), its (String, String, String, int, int) constructor and the same with a wrapped
 * Exception, which Xerces's ErrorHandlerWrapper makes. getMessage() is SAXException's. toString() is Java
 * 8's (SAXParseException overrides it since Java 7): the class name, then "publicId: " and the id when there
 * is one (with no separator before it), "; systemId: ", "; lineNumber: " and "; columnNumber: " for those
 * that are set (not null, not -1), and "; " and the message when there is one. printStackTrace prints that
 * line on System.err (JavaException.printStackTrace), which the oracle does not record.
 */
export class JavaSAXParseException extends JavaSAXException {
  static override readonly $javaName: string = "org.xml.sax.SAXParseException";
  static override readonly $jdkFactories: Readonly<Record<string, string>> = {
    "(Ljava/lang/String;Lorg/xml/sax/Locator;)V": "new$SLocator",
    "(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;II)V": "new$SSSII",
    "(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;IILjava/lang/Exception;)V": "new$SSSIIO",
  };
  static override readonly $jdkMethods: Readonly<Record<string, string>> = {
    ...JavaSAXException.$jdkMethods,
    "getPublicId()Ljava/lang/String;": "getPublicId",
    "getSystemId()Ljava/lang/String;": "getSystemId",
    "getLineNumber()I": "getLineNumber",
    "getColumnNumber()I": "getColumnNumber",
  };
  private readonly publicId: string | null;
  private readonly systemId: string | null;
  private readonly lineNumber: number;
  private readonly columnNumber: number;
  private constructor(message: string | null, publicId: string | null, systemId: string | null, lineNumber: number, columnNumber: number, e: JavaException | null) {
    super("SAXParseException", message, e);
    this.publicId = publicId;
    this.systemId = systemId;
    this.lineNumber = lineNumber;
    this.columnNumber = columnNumber;
  }
  /** SAXParseException(String, Locator): the Locator's ids and position, or no ids and -1 for a null one. */
  static new$SLocator(message: string | null, locator: JavaFullSaxLocator | null): JavaSAXParseException {
    if (locator === null) return new JavaSAXParseException(message, null, null, -1, -1, null);
    return new JavaSAXParseException(message, locator.getPublicId(), locator.getSystemId(), locator.getLineNumber(), locator.getColumnNumber(), null);
  }
  /** SAXParseException(String message, String publicId, String systemId, int lineNumber, int columnNumber). */
  static new$SSSII(message: string | null, publicId: string | null, systemId: string | null, lineNumber: number, columnNumber: number): JavaSAXParseException {
    return new JavaSAXParseException(message, publicId, systemId, lineNumber, columnNumber, null);
  }
  /** SAXParseException(String message, String publicId, String systemId, int lineNumber, int columnNumber, Exception e). */
  static new$SSSIIO(message: string | null, publicId: string | null, systemId: string | null, lineNumber: number, columnNumber: number, e: JavaException | null): JavaSAXParseException {
    return new JavaSAXParseException(message, publicId, systemId, lineNumber, columnNumber, e);
  }
  getPublicId(): string | null {
    return this.publicId;
  }
  getSystemId(): string | null {
    return this.systemId;
  }
  getLineNumber(): number {
    return this.lineNumber;
  }
  getColumnNumber(): number {
    return this.columnNumber;
  }
  override toString(): string {
    let buf = "org.xml.sax.SAXParseException";
    const message = this.getMessage();
    if (this.publicId !== null) buf += "publicId: " + this.publicId;
    if (this.systemId !== null) buf += "; systemId: " + this.systemId;
    if (this.lineNumber !== -1) buf += "; lineNumber: " + this.lineNumber;
    if (this.columnNumber !== -1) buf += "; columnNumber: " + this.columnNumber;
    if (message !== null) buf += "; " + message;
    return buf;
  }
}

/**
 * org.xml.sax.InputSource: a bean of the public id, system id, byte stream, character stream and encoding,
 * each null until set. Its constructors () and (String systemId); the getters and setters as Java 8 has them.
 */
export class JavaInputSource {
  static readonly $javaName: string = "org.xml.sax.InputSource";
  static readonly $jdkFactories: Readonly<Record<string, string>> = { "(Ljava/lang/String;)V": "new$S", "(Ljava/io/InputStream;)V": "new$InputStream", "(Ljava/io/Reader;)V": "new$Reader" };
  static readonly $jdkMethods: Readonly<Record<string, string>> = {
    "setPublicId(Ljava/lang/String;)V": "setPublicId",
    "getPublicId()Ljava/lang/String;": "getPublicId",
    "setSystemId(Ljava/lang/String;)V": "setSystemId",
    "getSystemId()Ljava/lang/String;": "getSystemId",
    "setByteStream(Ljava/io/InputStream;)V": "setByteStream",
    "getByteStream()Ljava/io/InputStream;": "getByteStream",
    "setCharacterStream(Ljava/io/Reader;)V": "setCharacterStream",
    "getCharacterStream()Ljava/io/Reader;": "getCharacterStream",
    "setEncoding(Ljava/lang/String;)V": "setEncoding",
    "getEncoding()Ljava/lang/String;": "getEncoding",
  };
  private publicId: string | null = null;
  private systemId: string | null = null;
  private byteStream: JavaInputStream | null = null;
  private characterStream: JavaReader | null = null;
  private encoding: string | null = null;
  static new$(): JavaInputSource {
    return new JavaInputSource();
  }
  static new$S(systemId: string | null): JavaInputSource {
    const o = new JavaInputSource();
    o.setSystemId(systemId);
    return o;
  }
  static new$InputStream(byteStream: JavaInputStream | null): JavaInputSource {
    const o = new JavaInputSource();
    o.setByteStream(byteStream);
    return o;
  }
  static new$Reader(characterStream: JavaReader | null): JavaInputSource {
    const o = new JavaInputSource();
    o.setCharacterStream(characterStream);
    return o;
  }
  setPublicId(publicId: string | null): void {
    this.publicId = publicId;
  }
  getPublicId(): string | null {
    return this.publicId;
  }
  setSystemId(systemId: string | null): void {
    this.systemId = systemId;
  }
  getSystemId(): string | null {
    return this.systemId;
  }
  setByteStream(byteStream: JavaInputStream | null): void {
    this.byteStream = byteStream;
  }
  getByteStream(): JavaInputStream | null {
    return this.byteStream;
  }
  setCharacterStream(characterStream: JavaReader | null): void {
    this.characterStream = characterStream;
  }
  getCharacterStream(): JavaReader | null {
    return this.characterStream;
  }
  setEncoding(encoding: string | null): void {
    this.encoding = encoding;
  }
  getEncoding(): string | null {
    return this.encoding;
  }
}

/** org.xml.sax.ErrorHandler: the three callbacks a parser reports through, each of which may throw. */
export interface JavaErrorHandler {
  warning(exception: JavaSAXParseException | null): void;
  error(exception: JavaSAXParseException | null): void;
  fatalError(exception: JavaSAXParseException | null): void;
}

/** org.xml.sax.EntityResolver: an InputSource for an external entity, or null to let the parser open it. */
export interface JavaEntityResolver {
  resolveEntity(publicId: string | null, systemId: string | null): JavaInputSource | null;
}

/** org.xml.sax.ContentHandler, the callbacks AbstractSAXParser makes (all but skippedEntity); each may throw a SAXException. */
export interface JavaContentHandler {
  setDocumentLocator(locator: JavaSaxLocator | null): void;
  startDocument(): void;
  endDocument(): void;
  startPrefixMapping(prefix: string | null, uri: string | null): void;
  endPrefixMapping(prefix: string | null): void;
  startElement(uri: string | null, localName: string | null, qName: string | null, atts: JavaSaxAttributes | null): void;
  endElement(uri: string | null, localName: string | null, qName: string | null): void;
  characters(ch: Uint16Array | null, start: number, length: number): void;
  ignorableWhitespace(ch: Uint16Array | null, start: number, length: number): void;
  processingInstruction(target: string | null, data: string | null): void;
}

/** org.xml.sax.DocumentHandler (SAX1). */
export interface JavaDocumentHandler {
  setDocumentLocator(locator: JavaSaxLocator | null): void;
  startDocument(): void;
  endDocument(): void;
  startElement(name: string | null, atts: JavaAttributeList | null): void;
  endElement(name: string | null): void;
  characters(ch: Uint16Array | null, start: number, length: number): void;
  ignorableWhitespace(ch: Uint16Array | null, start: number, length: number): void;
  processingInstruction(target: string | null, data: string | null): void;
}

/** org.xml.sax.DTDHandler. */
export interface JavaDTDHandler {
  notationDecl(name: string | null, publicId: string | null, systemId: string | null): void;
  unparsedEntityDecl(name: string | null, publicId: string | null, systemId: string | null, notationName: string | null): void;
}

/**
 * org.xml.sax.ext.LexicalHandler. Its mark stands for the type at run time, where Java casts to it
 * (AbstractSAXParser.setProperty); DeclHandler's the same.
 */
export interface JavaLexicalHandler {
  readonly $lexicalHandler: true;
  startDTD(name: string | null, publicId: string | null, systemId: string | null): void;
  endDTD(): void;
  startEntity(name: string | null): void;
  endEntity(name: string | null): void;
  startCDATA(): void;
  endCDATA(): void;
  comment(ch: Uint16Array | null, start: number, length: number): void;
}
export const isLexicalHandler = (o: unknown): o is JavaLexicalHandler => typeof o === "object" && o !== null && (o as Partial<JavaLexicalHandler>).$lexicalHandler === true;

/** org.xml.sax.ext.DeclHandler. */
export interface JavaDeclHandler {
  readonly $declHandler: true;
  elementDecl(name: string | null, model: string | null): void;
  attributeDecl(eName: string | null, aName: string | null, type: string | null, mode: string | null, value: string | null): void;
  internalEntityDecl(name: string | null, value: string | null): void;
  externalEntityDecl(name: string | null, publicId: string | null, systemId: string | null): void;
}
export const isDeclHandler = (o: unknown): o is JavaDeclHandler => typeof o === "object" && o !== null && (o as Partial<JavaDeclHandler>).$declHandler === true;

registerClass(JavaSAXException);
registerClass(JavaSAXNotRecognizedException);
registerClass(JavaSAXNotSupportedException);
registerClass(JavaLocatorImpl);
registerClass(JavaSAXParseException);
registerClass(JavaInputSource);
registerClass(JavaAttributes);

/** org.xml.sax.XMLReader, the methods the JAXP classes call on the parser. */
export interface JavaXMLReader {
  setFeature(name: string | null, value: boolean): void;
  setProperty(name: string | null, value: unknown): void;
  setEntityResolver(resolver: JavaEntityResolver | null): void;
  setDTDHandler(handler: JavaDTDHandler | null): void;
  setContentHandler(handler: JavaContentHandler | null): void;
  setErrorHandler(handler: JavaErrorHandler | null): void;
  parse(input: JavaInputSource | null): void;
}

/**
 * org.xml.sax.helpers.DefaultHandler: every callback of EntityResolver, DTDHandler, ContentHandler and ErrorHandler a
 * no-op, but that resolveEntity gives null and fatalError throws its argument (a null one: NullPointerException, as
 * athrow). skippedEntity is left out, since the translated parser never calls it.
 */
export class DefaultHandler implements JavaEntityResolver, JavaDTDHandler, JavaContentHandler, JavaErrorHandler {
  static readonly $javaName: string = "org.xml.sax.helpers.DefaultHandler";
  static readonly $jdkMethods: Readonly<Record<string, string>> = {
    "warning(Lorg/xml/sax/SAXParseException;)V": "warning",
    "error(Lorg/xml/sax/SAXParseException;)V": "error",
    "fatalError(Lorg/xml/sax/SAXParseException;)V": "fatalError",
    "resolveEntity(Ljava/lang/String;Ljava/lang/String;)Lorg/xml/sax/InputSource;": "resolveEntity",
  };
  static new$(): DefaultHandler {
    return new DefaultHandler();
  }
  resolveEntity(_publicId: string | null, _systemId: string | null): JavaInputSource | null {
    return null;
  }
  notationDecl(_name: string | null, _publicId: string | null, _systemId: string | null): void {}
  unparsedEntityDecl(_name: string | null, _publicId: string | null, _systemId: string | null, _notationName: string | null): void {}
  setDocumentLocator(_locator: JavaSaxLocator | null): void {}
  startDocument(): void {}
  endDocument(): void {}
  startPrefixMapping(_prefix: string | null, _uri: string | null): void {}
  endPrefixMapping(_prefix: string | null): void {}
  startElement(_uri: string | null, _localName: string | null, _qName: string | null, _atts: JavaSaxAttributes | null): void {}
  endElement(_uri: string | null, _localName: string | null, _qName: string | null): void {}
  characters(_ch: Uint16Array | null, _start: number, _length: number): void {}
  ignorableWhitespace(_ch: Uint16Array | null, _start: number, _length: number): void {}
  processingInstruction(_target: string | null, _data: string | null): void {}
  warning(_e: JavaSAXParseException | null): void {}
  error(_e: JavaSAXParseException | null): void {}
  fatalError(e: JavaSAXParseException | null): void {
    throw deref(e);
  }
}

registerClass(DefaultHandler);
