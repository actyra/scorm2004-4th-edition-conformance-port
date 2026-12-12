/**
 * org.xml.sax, as far as ADL's SAX content handlers and Xerces's SAX wrappers use the types (no parser is
 * modeled here): DefaultHandler as a superclass, Attributes (read by index), SAXException and
 * SAXParseException (handed to the error callbacks, printed by them, thrown back through the wrappers),
 * InputSource (an entity resolver's answer), and the ErrorHandler and EntityResolver interfaces.
 */
import { registerClass } from "./classes.ts";
import type { JavaInputStream, JavaReader } from "./io.ts";
import { JavaException } from "./runtime.ts";

/**
 * org.xml.sax.helpers.DefaultHandler, as a superclass: its constructor does nothing, and the callbacks a
 * subclass does not override are no-ops in the JDK. Only the callbacks ADL's handlers override are called
 * here, so none of the no-ops is ported.
 */
export class DefaultHandler {
  static readonly $javaName: string = "org.xml.sax.helpers.DefaultHandler";
}

/**
 * org.xml.sax.Attributes, as org.xml.sax.helpers.AttributesImpl holds them (what a parser hands
 * startElement is a parser's own class, but the three methods read the same way): getLength(), and
 * getQName(i) and getValue(i), null for an index outside 0..length-1. The harness's attributes step builds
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

/**
 * org.xml.sax.SAXParseException, a SAXException, from its (String, Locator) constructor with a null Locator (no public or
 * system id, line and column -1), its (String, String, String, int, int) constructor and the same with a wrapped
 * Exception, which Xerces's ErrorHandlerWrapper makes. getMessage() is SAXException's. toString() is Java
 * 8's (SAXParseException overrides it since Java 7): the class name, then "publicId: " and the id when there
 * is one (with no separator before it), "; systemId: ", "; lineNumber: " and "; columnNumber: " for those
 * that are set (not null, not -1), and "; " and the message when there is one. printStackTrace prints that
 * line on System.err (JavaException.printStackTrace), which the oracle does not record.
 */
export class JavaSAXParseException extends JavaSAXException {
  static override readonly $javaName: string = "org.xml.sax.SAXParseException";
  static override readonly $jdkFactories: Readonly<Record<string, string>> = {
    "(Ljava/lang/String;Lorg/xml/sax/Locator;)V": "new$SO",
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
  /** SAXParseException(String, Locator), for a null Locator only: no ids, line and column -1. */
  static override new$SO(message: string | null, locator: null): JavaSAXParseException {
    if (locator !== null) throw new Error("SAXParseException(String, Locator) with a Locator is not supported by the port");
    return new JavaSAXParseException(message, null, null, -1, -1, null);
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
  static readonly $jdkFactories: Readonly<Record<string, string>> = { "(Ljava/lang/String;)V": "new$S" };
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

registerClass(JavaSAXException);
registerClass(JavaSAXParseException);
registerClass(JavaInputSource);
registerClass(JavaAttributes);
