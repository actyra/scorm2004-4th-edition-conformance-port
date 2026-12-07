/**
 * org.xml.sax, as far as ADL's SAX content handlers use the interface types (no parser is modeled here):
 * DefaultHandler as a superclass, Attributes (read by index), and SAXParseException (handed to the error
 * callbacks, and printed by them).
 */
import { registerClass } from "./classes.ts";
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
 * org.xml.sax.SAXParseException, from its (String, Locator) constructor with a null Locator (no public or
 * system id, line and column -1) and its (String, String, String, int, int) constructor. toString() is Java
 * 8's (SAXParseException overrides it since Java 7): the class name, then "publicId: " and the id when there
 * is one (with no separator before it), "; systemId: ", "; lineNumber: " and "; columnNumber: " for those
 * that are set (not null, not -1), and "; " and the message when there is one. printStackTrace prints that
 * line on System.err (JavaException.printStackTrace), which the oracle does not record.
 */
export class JavaSAXParseException extends JavaException {
  static readonly $javaName: string = "org.xml.sax.SAXParseException";
  static readonly $jdkFactories: Readonly<Record<string, string>> = {
    "(Ljava/lang/String;Lorg/xml/sax/Locator;)V": "new$SO",
    "(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;II)V": "new$SSSII",
  };
  private readonly publicId: string | null;
  private readonly systemId: string | null;
  private readonly lineNumber: number;
  private readonly columnNumber: number;
  private constructor(message: string | null, publicId: string | null, systemId: string | null, lineNumber: number, columnNumber: number) {
    super("SAXParseException", message);
    this.publicId = publicId;
    this.systemId = systemId;
    this.lineNumber = lineNumber;
    this.columnNumber = columnNumber;
  }
  /** SAXParseException(String, Locator), for a null Locator only: no ids, line and column -1. */
  static new$SO(message: string | null, locator: null): JavaSAXParseException {
    if (locator !== null) throw new Error("SAXParseException(String, Locator) with a Locator is not supported by the port");
    return new JavaSAXParseException(message, null, null, -1, -1);
  }
  /** SAXParseException(String message, String publicId, String systemId, int lineNumber, int columnNumber). */
  static new$SSSII(message: string | null, publicId: string | null, systemId: string | null, lineNumber: number, columnNumber: number): JavaSAXParseException {
    return new JavaSAXParseException(message, publicId, systemId, lineNumber, columnNumber);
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

registerClass(JavaSAXParseException);
registerClass(JavaAttributes);
