/**
 * javax.xml.parsers, as Java 8's rt.jar has it, for the SAX parse ADL's ValidatorSaxParser makes: SAXParserFactory,
 * SAXParser and ParserConfigurationException. The jars the suite ships have their own copies of these classes
 * (xml-apis.jar, xmlParserAPIs.jar), but the bootstrap loader's come first. Evidence: replay xerces-jaxp.test.ts,
 * recorded on Java 8, and the bytecode (javap -c -p over rt.jar).
 *
 * SAXParserFactory.newInstance() is FactoryFinder.find(SAXParserFactory.class, fallback). It looks, in order, at:
 *  1. the system property javax.xml.parsers.SAXParserFactory. Nothing in the suite sets it, so the port refuses a
 *     value with a plain Error instead of loading the class it names;
 *  2. <java.home>/lib/jaxp.properties. The JRE ships none, so the port does not look;
 *  3. ServiceLoader.load(SAXParserFactory.class): the first META-INF/services/javax.xml.parsers.SAXParserFactory
 *     entry on the context class loader's path. xercesImpl.jar has the only one of the suite's jars, and it names
 *     org.apache.xerces.jaxp.SAXParserFactoryImpl;
 *  4. the JDK's own parser, never reached here.
 * So newInstance() makes SERVICE, by name from the application class loader, as ServiceLoader does. Its module must
 * be loaded by then: this file cannot import it, since that class extends this file's.
 */
import { JavaClassLoader } from "./ClassLoader.ts";
import { registerClass } from "./classes.ts";
import { JavaException, throwJava } from "./runtime.ts";
import type { DefaultHandler, JavaInputSource, JavaXMLReader } from "./sax.ts";
import { System } from "./system.ts";

/** What xercesImpl.jar's META-INF/services/javax.xml.parsers.SAXParserFactory names. */
const SERVICE = "org.apache.xerces.jaxp.SAXParserFactoryImpl";

/** javax.xml.parsers.ParserConfigurationException, from its (String) constructor. */
export class JavaParserConfigurationException extends JavaException {
  static readonly $javaName: string = "javax.xml.parsers.ParserConfigurationException";
  static readonly $jdkFactories: Readonly<Record<string, string>> = { "(Ljava/lang/String;)V": "new$S" };
  static new$S(message: string | null): JavaParserConfigurationException {
    return new JavaParserConfigurationException("ParserConfigurationException", message);
  }
}

/** javax.xml.parsers.SAXParser, as a superclass: the one parse method ADL calls. */
export abstract class JavaSAXParser {
  static readonly $javaName: string = "javax.xml.parsers.SAXParser";
  static readonly $jdkMethods: Readonly<Record<string, string>> = { "parse(Lorg/xml/sax/InputSource;Lorg/xml/sax/helpers/DefaultHandler;)V": "parse" };

  abstract getXMLReader(): JavaXMLReader | null;

  /**
   * parse(InputSource, DefaultHandler): a null source is IllegalArgumentException; a handler, when there is one, is
   * set as the reader's ContentHandler, EntityResolver, ErrorHandler and DTDHandler, in that order; then the parse.
   */
  parse(is: JavaInputSource | null, dh: DefaultHandler | null): void {
    if (is === null) throwJava("IllegalArgumentException", "InputSource cannot be null");
    const reader = this.getXMLReader()!;
    if (dh !== null) {
      reader.setContentHandler(dh);
      reader.setEntityResolver(dh);
      reader.setErrorHandler(dh);
      reader.setDTDHandler(dh);
    }
    reader.parse(is);
  }
}

/** javax.xml.parsers.SAXParserFactory: two flags, both false at first, and newInstance() (header). */
export abstract class JavaSAXParserFactory {
  static readonly $javaName: string = "javax.xml.parsers.SAXParserFactory";
  static readonly $jdkStatics: Readonly<Record<string, string>> = { "newInstance()Ljavax/xml/parsers/SAXParserFactory;": "newInstance" };
  static readonly $jdkMethods: Readonly<Record<string, string>> = {
    "setNamespaceAware(Z)V": "setNamespaceAware",
    "isNamespaceAware()Z": "isNamespaceAware",
    "setValidating(Z)V": "setValidating",
    "isValidating()Z": "isValidating",
  };
  private validating = false;
  private namespaceAware = false;

  static newInstance(): JavaSAXParserFactory {
    if (System.getProperty("javax.xml.parsers.SAXParserFactory") !== null) {
      throw new Error("SAXParserFactory.newInstance: the system property javax.xml.parsers.SAXParserFactory is not supported by the port");
    }
    return JavaClassLoader.APP.loadClass(SERVICE).newInstance() as JavaSAXParserFactory;
  }

  abstract newSAXParser(): JavaSAXParser;

  setNamespaceAware(awareness: boolean): void {
    this.namespaceAware = awareness;
  }
  isNamespaceAware(): boolean {
    return this.namespaceAware;
  }
  setValidating(validating: boolean): void {
    this.validating = validating;
  }
  isValidating(): boolean {
    return this.validating;
  }
}

registerClass(JavaSAXParserFactory);
