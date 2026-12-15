// @port java:org.adl.validator.packagechecker.parsers.ValidatorSaxParser
// Translated from port/decompiled/cfr/adlvalidator/org/adl/validator/packagechecker/parsers/ValidatorSaxParser.java
// (Vineflower agrees apart from local names and layout; the exception tables are the bytecode's). The base of the
// validator's SAX parsers: a parse of one file by JAXP's parser, with its errors kept as messages for the user.
//
// Kept as the original has them:
// - The flag mParseSuccess is never set back: a parser whose parse has failed once fails every later one.
// - performParse parses the name URIHandler.decode gives, and uses the one it writes with "%20" and "\\" for nothing. A
//   null name is a NullPointerException there.
// - A source that could not be opened adds one message, whatever went wrong, and is still parsed: the empty InputSource
//   ends in a SAXException or an IOException of the parser's, which fails the parse and may add the second message.
// - A file of one byte or none has no source: IllegalArgumentException "InputSource cannot be null", which is not caught.
// - After a fatal error the parser stops with a SAXException, which adds no second message.
import { registerClass } from "../../../../../java/classes.ts";
import { JavaArrayList } from "../../../../../java/collections.ts";
import { JavaFile } from "../../../../../java/io.ts";
import { JavaSAXParserFactory, type JavaSAXParser } from "../../../../../java/jaxp.ts";
import { javaReplaceAll } from "../../../../../java/regex.ts";
import { caught, deref, isJava } from "../../../../../java/runtime.ts";
import { DefaultHandler, type JavaInputSource, type JavaSAXParseException } from "../../../../../java/sax.ts";
// The class SAXParserFactory.newInstance() makes by name (src/java/jaxp.ts) must be loaded by then.
import "../../../../apache/xerces/jaxp/SAXParserFactoryImpl.ts";
import { ValidatorMessage } from "../../util/ValidatorMessage.ts";
import { FileHandler } from "../../util/processor/FileHandler.ts";
import { URIHandler } from "../../util/processor/URIHandler.ts";

export abstract class ValidatorSaxParser extends DefaultHandler {
  static override readonly $javaName: string = "org.adl.validator.packagechecker.parsers.ValidatorSaxParser";

  // @port java:org.adl.validator.packagechecker.parsers.ValidatorSaxParser#BASE_ONE:I
  protected static readonly BASE_ONE: number = 0;
  // @port java:org.adl.validator.packagechecker.parsers.ValidatorSaxParser#BASE_TWO:I
  protected static readonly BASE_TWO: number = 1;
  // @port java:org.adl.validator.packagechecker.parsers.ValidatorSaxParser#BASE_THREE:I
  protected static readonly BASE_THREE: number = 2;
  // @port java:org.adl.validator.packagechecker.parsers.ValidatorSaxParser#BASE_SIZE:I
  protected static readonly BASE_SIZE: number = 3;
  // @port java:org.adl.validator.packagechecker.parsers.ValidatorSaxParser#MANIFEST:Ljava/lang/String;
  protected static MANIFEST: string | null = null;
  // @port java:org.adl.validator.packagechecker.parsers.ValidatorSaxParser#RESOURCES:Ljava/lang/String;
  protected static RESOURCES: string | null = null;
  // @port java:org.adl.validator.packagechecker.parsers.ValidatorSaxParser#RESOURCE:Ljava/lang/String;
  protected static RESOURCE: string | null = null;
  // @port java:org.adl.validator.packagechecker.parsers.ValidatorSaxParser#LOCATION:Ljava/lang/String;
  protected static LOCATION: string | null = null;
  // @port java:org.adl.validator.packagechecker.parsers.ValidatorSaxParser#FILE:Ljava/lang/String;
  protected static FILE: string | null = null;
  // @port java:org.adl.validator.packagechecker.parsers.ValidatorSaxParser#HREF:Ljava/lang/String;
  protected static HREF: string | null = null;
  // @port java:org.adl.validator.packagechecker.parsers.ValidatorSaxParser#IMSCP:Ljava/lang/String;
  protected static IMSCP: string | null = null;
  // @port java:org.adl.validator.packagechecker.parsers.ValidatorSaxParser#ADLCP:Ljava/lang/String;
  protected static ADLCP: string | null = null;
  // @port java:org.adl.validator.packagechecker.parsers.ValidatorSaxParser#ADLSEQ:Ljava/lang/String;
  protected static ADLSEQ: string | null = null;
  // @port java:org.adl.validator.packagechecker.parsers.ValidatorSaxParser#IMSSS:Ljava/lang/String;
  protected static IMSSS: string | null = null;
  // @port java:org.adl.validator.packagechecker.parsers.ValidatorSaxParser#ADLNAV:Ljava/lang/String;
  protected static ADLNAV: string | null = null;
  // @port java:org.adl.validator.packagechecker.parsers.ValidatorSaxParser#XML:Ljava/lang/String;
  protected static XML: string | null = null;
  // @port java:org.adl.validator.packagechecker.parsers.ValidatorSaxParser#XSI:Ljava/lang/String;
  protected static XSI: string | null = null;
  // @port java:org.adl.validator.packagechecker.parsers.ValidatorSaxParser#mXMLFile:Ljava/lang/String;
  protected mXMLFile: string | null = null;
  // @port java:org.adl.validator.packagechecker.parsers.ValidatorSaxParser#mFileName:Ljava/lang/String;
  protected mFileName: string | null = null;
  // @port java:org.adl.validator.packagechecker.parsers.ValidatorSaxParser#mParseMessages:Ljava/util/List;
  protected mParseMessages: JavaArrayList<ValidatorMessage | null> | null = null;
  // @port java:org.adl.validator.packagechecker.parsers.ValidatorSaxParser#mParseSuccess:Z
  protected mParseSuccess: boolean = true;
  // @port java:org.adl.validator.packagechecker.parsers.ValidatorSaxParser#mParserFactory:Ljavax/xml/parsers/SAXParserFactory;
  protected mParserFactory: JavaSAXParserFactory | null = null;
  // @port java:org.adl.validator.packagechecker.parsers.ValidatorSaxParser#mParser:Ljavax/xml/parsers/SAXParser;
  protected mParser: JavaSAXParser | null = null;

  // @port java:org.adl.validator.packagechecker.parsers.ValidatorSaxParser#<clinit>()V
  static $clinit(): void {
    ValidatorSaxParser.MANIFEST = "manifest";
    ValidatorSaxParser.RESOURCES = "resources";
    ValidatorSaxParser.RESOURCE = "resource";
    ValidatorSaxParser.LOCATION = "location";
    ValidatorSaxParser.FILE = "file";
    ValidatorSaxParser.HREF = "href";
    ValidatorSaxParser.IMSCP = "http://www.imsglobal.org/xsd/imscp_v1p1";
    ValidatorSaxParser.ADLCP = "http://www.adlnet.org/xsd/adlcp_v1p3";
    ValidatorSaxParser.ADLSEQ = "http://www.adlnet.org/xsd/adlseq_v1p3";
    ValidatorSaxParser.IMSSS = "http://www.imsglobal.org/xsd/imsss";
    ValidatorSaxParser.ADLNAV = "http://www.adlnet.org/xsd/adlnav_v1p3";
    ValidatorSaxParser.XML = "http://www.w3.org/XML/1998/namespace";
    ValidatorSaxParser.XSI = "http://www.w3.org/2001/XMLSchema-instance";
  }

  // @port java:org.adl.validator.packagechecker.parsers.ValidatorSaxParser#<init>()V
  protected init$(): void {
    // super(): org.xml.sax.helpers.DefaultHandler, then the field initializers above
  }

  // @port java:org.adl.validator.packagechecker.parsers.ValidatorSaxParser#configureParser()V
  protected configureParser(): void {
    this.mParseMessages = JavaArrayList.new$<ValidatorMessage | null>();
    try {
      this.mParserFactory = JavaSAXParserFactory.newInstance();
      this.mParserFactory.setNamespaceAware(true);
      this.mParser = this.mParserFactory.newSAXParser();
      // Dead in the original: Xerces's factory has no feature set on it, so making its parser cannot fail.
      /* node:coverage ignore next */
    } catch ($e) { if (isJava($e, "ParserConfigurationException")) { this.mParseSuccess = false; } else { caught($e, "SAXException"); this.mParseSuccess = false; } }
  }

  // @port java:org.adl.validator.packagechecker.parsers.ValidatorSaxParser#performParse(Ljava/lang/String;)Z
  performParse(string: string | null): boolean {
    this.mFileName = string;
    let string2 = javaReplaceAll(deref(string), " ", "%20");
    string2 = javaReplaceAll(string2, "/", JavaFile.separator + JavaFile.separator);
    try {
      const string3 = URIHandler.decode(string, "UTF-16");
      deref(this.mParser).parse(this.setUpInputSource(string3), this);
    } catch ($e) {
      if (isJava($e, "SAXException")) {
        this.mParseSuccess = false;
      } else {
        caught($e, "IOException");
        this.mParseSuccess = false;
        deref(this.mParseMessages).add(ValidatorMessage.new$IS(3, "The parser could not locate the XML instance."));
      }
    }
    return this.mParseSuccess;
  }

  // @port java:org.adl.validator.packagechecker.parsers.ValidatorSaxParser#getParseMessages()Ljava/util/List;
  getParseMessages(): JavaArrayList<ValidatorMessage | null> | null {
    return this.mParseMessages;
  }

  // @port java:org.adl.validator.packagechecker.parsers.ValidatorSaxParser#warning(Lorg/xml/sax/SAXParseException;)V
  override warning(sAXParseException: JavaSAXParseException | null): void {
    deref(this.mParseMessages).add(ValidatorMessage.new$IS(1, this.getErrorString(sAXParseException)));
    this.mParseSuccess = false;
  }

  // @port java:org.adl.validator.packagechecker.parsers.ValidatorSaxParser#error(Lorg/xml/sax/SAXParseException;)V
  override error(sAXParseException: JavaSAXParseException | null): void {
    deref(this.mParseMessages).add(ValidatorMessage.new$IS(3, this.getErrorString(sAXParseException)));
    this.mParseSuccess = false;
  }

  // @port java:org.adl.validator.packagechecker.parsers.ValidatorSaxParser#fatalError(Lorg/xml/sax/SAXParseException;)V
  override fatalError(sAXParseException: JavaSAXParseException | null): void {
    deref(this.mParseMessages).add(ValidatorMessage.new$IS(3, this.getErrorString(sAXParseException)));
    this.mParseSuccess = false;
  }

  // @port java:org.adl.validator.packagechecker.parsers.ValidatorSaxParser#getErrorString(Lorg/xml/sax/SAXParseException;)Ljava/lang/String;
  private getErrorString(sAXParseException: JavaSAXParseException | null): string {
    let string = "";
    string = deref(sAXParseException).getMessage() + " line: " + sAXParseException!.getLineNumber() + ", col: " + sAXParseException!.getColumnNumber();
    return string;
  }

  // @port java:org.adl.validator.packagechecker.parsers.ValidatorSaxParser#setUpInputSource(Ljava/lang/String;)Lorg/xml/sax/InputSource;
  private setUpInputSource(string: string | null): JavaInputSource | null {
    // The original also makes an empty InputSource first, and does not use it.
    const fileHandler = FileHandler.new$();
    const inputSource = fileHandler.setupFileSource(string);
    if (fileHandler.getErrorMessages().size() > 0) {
      deref(this.mParseMessages).add(ValidatorMessage.new$IS(3, "An error occurred during the processing of the XML instance"));
    }
    return inputSource;
  }
}

registerClass(ValidatorSaxParser);
