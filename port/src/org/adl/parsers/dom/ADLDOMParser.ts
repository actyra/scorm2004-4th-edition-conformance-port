// @port java:org.adl.parsers.dom.ADLDOMParser
// Translated from port/decompiled/cfr/adlvalidator/org/adl/parsers/dom/ADLDOMParser.java (Vineflower agrees apart from
// local names and layout; the exception tables are the bytecode's). ADL's own use of Xerces's DOM parser: the Content
// Package test parses a manifest with parseForWellformedness, which also takes everything that is no part of the SCORM
// application profile out of the tree (pruneTree) and collects the schema locations the manifest names.
//
// Nothing in the suite calls parseForValidation or printNodeInfo. Two of parseForValidation's catches are held for
// step 7 (ledger/held-arms.json), with the schema validator they wait for.
//
// Kept as the original has them:
// - setupFileSource reads a file with no byte order mark in the machine's default charset, whatever encoding the
//   manifest declares; and one with a mark line by line, joined with nothing between, so that every error in it is on
//   line 1 and words on two lines can run together. A file of one byte or none gives a null source, and
//   parseForWellformedness then ends in a NullPointerException. The streams it opens to look for a mark stay open when
//   there is none.
// - pruneTree takes an element that is not of the profile out with everything in it, but collects its schema locations
//   first. After taking out an element's first child it looks at item(-1), which is the next child, or, when none is
//   left, a NullPointerException. The parser then calls the file well-formed and has no document.
// - pruneTree never ends when a DTD gives an extension attribute a default value: each removal puts the default back.
// - checkForSchemaLocations adds an element's namespace to the declared ones again for each of its attributes that has
//   no namespace. An attribute "schemaLocation" with no namespace is a NullPointerException.
// - addSchemaLocationToList takes the pairs whose namespace is not in the list yet, and always LOM's; a location of
//   fewer than six characters is a StringIndexOutOfBoundsException, unless it starts with "http:".
// - The state is never reset: a parser that has parsed one well-formed file calls the next one well-formed too when its
//   parse fails without an error being reported.
import { registerClass } from "../../../../java/classes.ts";
import { JavaArrayList } from "../../../../java/collections.ts";
import type { W3CAttr, W3CDocument, W3CNode } from "../../../../java/dom.ts";
import { JavaFile, JavaFileInputStream } from "../../../../java/io.ts";
import { JavaInputStreamReader } from "../../../../java/InputStreamReader.ts";
import { JavaReaderBufferedReader } from "../../../../java/BufferedReader.ts";
import { Logger, sourceOf } from "../../../../java/logging.ts";
import { JavaPushbackInputStream } from "../../../../java/PushbackInputStream.ts";
import { javaReplaceAll } from "../../../../java/regex.ts";
import { StringTokenizer, asJava, caught, deref, isJava, javaReplaceChar, javaSubstring, javaTrim } from "../../../../java/runtime.ts";
import { JavaInputSource, type JavaErrorHandler, type JavaSAXParseException } from "../../../../java/sax.ts";
import { JavaStringBuffer } from "../../../../java/StringBuffer.ts";
import { JavaStringReader } from "../../../../java/StringReader.ts";
import { JavaURL } from "../../../../java/URL.ts";
import { TextImpl } from "../../../apache/xerces/dom/TextImpl.ts";
import { DOMParser } from "../../../apache/xerces/parsers/DOMParser.ts";
import { DetailedLogMessageCollection } from "../../logging/DetailedLogMessageCollection.ts";
import { LogMessage } from "../../util/LogMessage.ts";
import { Messages } from "../../util/Messages.ts";
import { DOMTreeUtility } from "./DOMTreeUtility.ts";

const at = sourceOf("org.adl.parsers.dom.ADLDOMParser");

export class ADLDOMParser implements JavaErrorHandler {
  static readonly $javaName: string = "org.adl.parsers.dom.ADLDOMParser";

  // @port java:org.adl.parsers.dom.ADLDOMParser#mParser:Lorg/apache/xerces/parsers/DOMParser;
  private mParser: DOMParser | null = null;
  // @port java:org.adl.parsers.dom.ADLDOMParser#mDocument:Lorg/w3c/dom/Document;
  private mDocument: W3CDocument | null = null;
  // @port java:org.adl.parsers.dom.ADLDOMParser#mIsXMLWellformed:Z
  private mIsXMLWellformed: boolean = false;
  // @port java:org.adl.parsers.dom.ADLDOMParser#mExtensionsFound:Z
  private mExtensionsFound: boolean = false;
  // @port java:org.adl.parsers.dom.ADLDOMParser#mIsXMLValidToSchema:Z
  private mIsXMLValidToSchema: boolean = false;
  // @port java:org.adl.parsers.dom.ADLDOMParser#mValidFlag:Z
  private mValidFlag: boolean = true;
  // @port java:org.adl.parsers.dom.ADLDOMParser#mSchemaLocation:Ljava/lang/String;
  private mSchemaLocation: string | null = null;
  // @port java:org.adl.parsers.dom.ADLDOMParser#mFirstTimeSchemaLocationFound:Z
  private mFirstTimeSchemaLocationFound: boolean = true;
  // @port java:org.adl.parsers.dom.ADLDOMParser#mStateIsValidating:Z
  private mStateIsValidating: boolean = false;
  // @port java:org.adl.parsers.dom.ADLDOMParser#mLogger:Ljava/util/logging/Logger;
  private mLogger: Logger = Logger.getLogger("org.adl.util.debug.validator");
  // @port java:org.adl.parsers.dom.ADLDOMParser#mSchemaLocExists:Z
  private mSchemaLocExists: boolean = false;
  // @port java:org.adl.parsers.dom.ADLDOMParser#mDeclaredNamespaces:Ljava/util/List;
  private mDeclaredNamespaces: JavaArrayList<string | null> = JavaArrayList.new$<string | null>();

  // @port java:org.adl.parsers.dom.ADLDOMParser#<init>()V
  protected init$(): void {
    // super(): java.lang.Object, then the field initializers above
  }
  static new$(): ADLDOMParser {
    const o = new ADLDOMParser();
    o.init$();
    return o;
  }

  // @port java:org.adl.parsers.dom.ADLDOMParser#setSchemaLocation(Ljava/lang/String;)V
  setSchemaLocation(string: string | null): void {
    this.mSchemaLocation = string;
  }

  // @port java:org.adl.parsers.dom.ADLDOMParser#getDocument()Lorg/w3c/dom/Document;
  getDocument(): W3CDocument | null {
    return this.mDocument;
  }

  // @port java:org.adl.parsers.dom.ADLDOMParser#getSchemaLocExists()Z
  getSchemaLocExists(): boolean {
    return this.mSchemaLocExists;
  }

  // @port java:org.adl.parsers.dom.ADLDOMParser#getSchemaLocation()Ljava/lang/String;
  getSchemaLocation(): string | null {
    return this.mSchemaLocation;
  }

  // @port java:org.adl.parsers.dom.ADLDOMParser#getDeclaredNamespaces()Ljava/util/List;
  getDeclaredNamespaces(): JavaArrayList<string | null> {
    return this.mDeclaredNamespaces;
  }

  // @port java:org.adl.parsers.dom.ADLDOMParser#getIsWellformed()Z
  getIsWellformed(): boolean {
    return this.mIsXMLWellformed;
  }

  // @port java:org.adl.parsers.dom.ADLDOMParser#getIsValidToSchema()Z
  getIsValidToSchema(): boolean {
    return this.mIsXMLValidToSchema;
  }

  // @port java:org.adl.parsers.dom.ADLDOMParser#isExtensionsFound()Z
  isExtensionsFound(): boolean {
    return this.mExtensionsFound;
  }

  // @port java:org.adl.parsers.dom.ADLDOMParser#warning(Lorg/xml/sax/SAXParseException;)V
  warning(sAXParseException: JavaSAXParseException | null): void {
    this.mLogger.entering("ADLDOMParser", "warning()");
    if (this.mStateIsValidating) {
      this.mValidFlag = false;
    } else {
      this.mIsXMLWellformed = false;
    }
    const string = deref(sAXParseException).getMessage() + " line: " + sAXParseException!.getLineNumber() + ", col: " + sAXParseException!.getColumnNumber();
    this.mLogger.info("FAILED: " + string, at("warning"));
    DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(3, string));
    this.mLogger.exiting("ADLDOMParser", "warning(SAXParseException)");
  }

  // @port java:org.adl.parsers.dom.ADLDOMParser#error(Lorg/xml/sax/SAXParseException;)V
  error(sAXParseException: JavaSAXParseException | null): void {
    this.mLogger.entering("ADLDOMParser", "error()");
    if (this.mStateIsValidating) {
      this.mValidFlag = false;
    } else {
      this.mIsXMLWellformed = false;
    }
    const string = deref(sAXParseException).getMessage() + " line: " + sAXParseException!.getLineNumber() + ", col: " + sAXParseException!.getColumnNumber();
    this.mLogger.info("FAILED: " + string, at("error"));
    DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(3, string));
    this.mLogger.exiting("ADLDOMParser", "error()");
  }

  // @port java:org.adl.parsers.dom.ADLDOMParser#fatalError(Lorg/xml/sax/SAXParseException;)V
  fatalError(sAXParseException: JavaSAXParseException | null): void {
    this.mLogger.entering("ADLDOMParser", "fatalError()");
    if (this.mStateIsValidating) {
      this.mValidFlag = false;
    } else {
      this.mIsXMLWellformed = false;
    }
    const string = deref(sAXParseException).getMessage() + " line: " + sAXParseException!.getLineNumber() + ", col: " + sAXParseException!.getColumnNumber();
    this.mLogger.info("FAILED: " + string, at("fatalError"));
    DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(3, string));
    this.mLogger.exiting("ADLDOMParser", "fatalError()");
  }

  // @port java:org.adl.parsers.dom.ADLDOMParser#configureParser()V
  private configureParser(): void {
    this.mLogger.entering("ADLDOMParser", "configureParser()");
    this.mParser = DOMParser.new$();
    if (this.mParser !== null) {
      if (this.mStateIsValidating) {
        if (this.mSchemaLocation !== null) {
          try {
            this.mParser.setFeature("http://xml.org/sax/features/validation", true);
            this.mParser.setFeature("http://apache.org/xml/features/validation/schema", true);
            this.mParser.setFeature("http://xml.org/sax/features/namespaces", true);
            this.mParser.setFeature("http://apache.org/xml/features/continue-after-fatal-error", false);
            this.mLogger.finest("setting schemas to - " + this.mSchemaLocation, at("configureParser"));
            this.mParser.setProperty("http://apache.org/xml/properties/schema/external-schemaLocation", this.mSchemaLocation);
            this.mParser.setErrorHandler(this);
          // Dead in the original: the parser's configuration recognizes the four features and the property.
          /* node:coverage ignore next */
          } catch ($e) { caught($e, "SAXException"); const string = Messages.getString$S("ADLDOMParser.30"); this.mLogger.severe(string, at("configureParser")); DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(4, string)); }
        } else {
          const string = "Schema Location(s) not set";
          this.mLogger.severe("SEVERE: " + string, at("configureParser"));
          this.mValidFlag = false;
        }
      } else {
        try {
          this.mParser.setFeature("http://xml.org/sax/features/validation", false);
          this.mParser.setFeature("http://xml.org/sax/features/namespaces", true);
          this.mParser.setFeature("http://apache.org/xml/features/continue-after-fatal-error", false);
          this.mParser.setErrorHandler(this);
        // Dead in the original: the parser's configuration recognizes the three features.
        /* node:coverage ignore next */
        } catch ($e) { caught($e, "SAXException"); const string = Messages.getString$S("ADLDOMParser.30"); this.mLogger.severe("TERMINATE: " + string, at("configureParser")); DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(4, string)); }
      }
    // Dead in the original: new never gives null.
    /* node:coverage ignore next */
    } else { const string = Messages.getString$S("ADLDOMParser.38"); this.mLogger.severe("TERMINATE: " + string, at("configureParser")); DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(4, string)); }
    this.mLogger.exiting("ADLDOMParser", "configureParser()");
  }

  // @port java:org.adl.parsers.dom.ADLDOMParser#parseForWellformedness(Ljava/lang/String;ZZ)V
  parseForWellformedness$SZZ(string: string | null, bl: boolean, bl2: boolean): void {
    this.mLogger.entering("ADLDOMParser", "parseForWellformedness()");
    this.mLogger.finest("   iXMLFileName coming in is " + string, at("parseForWellformedness"));
    this.mLogger.finest("   iLogRelated coming in is " + bl, at("parseForWellformedness"));
    this.configureParser();
    let document: W3CDocument | null = null;
    const string2 = this.searchFile(string, "xml");
    // The original also makes the folder's file: URL here, and does not use it.
    if (!(string2 === "") && this.mParser !== null) {
      try {
        this.mParser.parse(this.setUpInputSource(string2));
        document = this.mParser.getDocument();
        // Dead in the original: the parser has a document once a parse has ended without an exception.
        /* node:coverage ignore next */
        if (document === null) { /* not well-formed */ } else { this.mIsXMLWellformed = true; }
      } catch ($e) {
        if (isJava($e, "SAXException")) {
          const string4 = "SAXException thrown during non-validating parse";
          this.mLogger.severe(string4, at("parseForWellformedness"));
        } else {
          caught($e, "IOException");
          const string5 = "IOException thrown during non-validating parse";
          this.mLogger.severe(string5, at("parseForWellformedness"));
        }
      }
    }
    this.setDocumentAttribute(document, bl, string, bl2);
    this.mLogger.finest("FINAL SCHEMA LOCATION:  " + this.mSchemaLocation, at("parseForWellformedness"));
    this.mLogger.finest("wellformed = " + this.getIsWellformed(), at("parseForWellformedness"));
    this.mLogger.exiting("ADLDOMParser", "parseForWellformedness()");
  }

  // @port java:org.adl.parsers.dom.ADLDOMParser#parseForWellformedness(Ljava/net/URL;ZZ)V
  parseForWellformedness$OZZ(uRL: JavaURL | null, bl: boolean, bl2: boolean): void {
    this.mLogger.entering("ADLDOMParser", "parseForWellformedness()");
    this.mLogger.finest("   iXMLFileName coming in is " + uRL, at("parseForWellformedness"));
    this.mLogger.finest("   iLogRelated coming in is " + bl, at("parseForWellformedness"));
    this.configureParser();
    let document: W3CDocument | null = null;
    if (this.mParser !== null) {
      try {
        this.mParser.parse(JavaInputSource.new$InputStream(deref(uRL).openStream()));
        document = this.mParser.getDocument();
        // Dead in the original: the parser has a document once a parse has ended without an exception.
        /* node:coverage ignore next */
        if (document === null) { /* not well-formed */ } else { this.mIsXMLWellformed = true; }
      } catch ($e) {
        if (isJava($e, "SAXException")) {
          const string = "SAXException thrown during non-validating parse";
          this.mLogger.severe(string, at("parseForWellformedness"));
        } else {
          caught($e, "IOException");
          const string = "IOException thrown during non-validating parse";
          this.mLogger.severe(string, at("parseForWellformedness"));
        }
      }
    }
    this.setDocumentAttribute(document, bl, deref(uRL).toString(), bl2);
    this.mLogger.finest("wellformed = " + this.getIsWellformed(), at("parseForWellformedness"));
    this.mLogger.exiting("ADLDOMParser", "parseForWellformedness()");
  }

  // @port java:org.adl.parsers.dom.ADLDOMParser#parseForValidation(Ljava/lang/String;)V
  parseForValidation(string: string | null): void {
    let string2: string;
    this.mLogger.entering("ADLDOMParser", "parseForValidation()");
    this.mLogger.finest("   iXMLFileName coming in is " + string, at("parseForValidation"));
    this.configureParser();
    let document: W3CDocument | null = null;
    const string3 = this.searchFile(string, "xml");
    if (!(string3 === "")) {
      if (this.mParser !== null) {
        try {
          string2 = "Parsing for Well-Formedness first to obtain document";
          this.mLogger.info(string2, at("parseForValidation"));
          this.mParser.parse(this.setUpInputSource(string3));
          document = this.mParser.getDocument();
          // Dead in the original: the parser has a document once a parse has ended without an exception.
          /* node:coverage ignore next */
          if (document === null) { /* not well-formed */ } else { this.mIsXMLWellformed = true; }
        } catch ($e) {
          if (isJava($e, "SAXException")) {
            string2 = "SAXException thrown during non-validating parse";
            this.mLogger.severe(string2, at("parseForValidation"));
          } else if (isJava($e, "IOException")) {
            string2 = "IOException thrown during non-validating parse";
            this.mLogger.severe(string2, at("parseForValidation"));
          } else {
            caught($e, "NullPointerException");
            string2 = "NullPointerException thrown during non-validating parse";
            this.mLogger.severe(string2, at("parseForValidation"));
          }
        }
        if (this.mIsXMLWellformed) {
          this.mStateIsValidating = true;
          this.configureParser();
          if (this.mParser !== null) {
            string2 = Messages.getString$S("ADLDOMParser.81");
            this.mLogger.info(string2, at("parseForValidation"));
            DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(0, string2));
            if (this.mSchemaLocation === null) {
              this.mValidFlag = false;
            } else {
              try {
                this.mParser.parse(this.setUpInputSource(string3));
              } catch ($e) {
                if (isJava($e, "SAXException") || isJava($e, "IOException")) throw new Error("held for step 7 (cp-xml.md section 6): ADLDOMParser.parseForValidation's SAXException and IOException handlers around the validating parse need XMLSchemaValidator");
                caught($e, "NullPointerException");
                string2 = "NullPointerException thrown during non-validating parse";
                this.mLogger.severe(string2, at("parseForValidation"));
              }
            }
          // Dead in the original: configureParser has just set mParser.
          /* node:coverage ignore next */
          } else { this.mValidFlag = false; }
        } else {
          string2 = "The XML is not wellformed, cannot continue with validation against the Controlling Documents";
          this.mLogger.finest(string2, at("parseForValidation"));
          this.mValidFlag = false;
        }
      // Dead in the original: configureParser has just set mParser.
      /* node:coverage ignore next */
      } else { this.mValidFlag = false; }
    } else {
      this.mValidFlag = false;
    }
    this.setValidXMLToSchemaAttribute();
    this.mLogger.finest("valid = " + this.getIsValidToSchema(), at("parseForValidation"));
    if (this.getIsValidToSchema()) {
      string2 = Messages.getString$S("ADLDOMParser.91");
      this.mLogger.info(string2, at("parseForValidation"));
      DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(2, string2));
    }
    this.mLogger.exiting("ADLDOMParser", "parseForValidation()");
  }

  // @port java:org.adl.parsers.dom.ADLDOMParser#pruneTree(Lorg/w3c/dom/Node;Ljava/lang/String;)V
  private pruneTree(node: W3CNode | null, string: string | null): void {
    if (node === null) {
      return;
    }
    switch (node.getNodeType()) {
      case 9: {
        this.pruneTree((node as W3CDocument).getDocumentElement(), string);
        break;
      }
      case 1: {
        this.mLogger.finest("Processing Element Node: [" + node.getLocalName() + "]", at("pruneTree"));
        this.mLogger.finest("************************************************", at("pruneTree"));
        this.mLogger.finest("Processing Element Node: [" + node.getLocalName() + "]", at("pruneTree"));
        this.checkForSchemaLocations(node, string);
        const namedNodeMap = node.getAttributes()!;
        this.mLogger.finest("Processing " + namedNodeMap.getLength() + " attributes", at("pruneTree"));
        for (let i = 0; i < namedNodeMap.getLength(); ++i) {
          const attr = namedNodeMap.item(i) as W3CAttr;
          if (!DOMTreeUtility.isSCORMAppProfileNode(attr, node)) {
            this.mLogger.finest("Extension attribute, removing: [" + attr.getNamespaceURI() + "] " + attr.getLocalName() + " from the its parent node [" + node.getNamespaceURI() + "] " + node.getLocalName(), at("pruneTree"));
            namedNodeMap.removeNamedItemNS(attr.getNamespaceURI(), attr.getLocalName());
            --i;
            this.mExtensionsFound = true;
            continue;
          }
          this.mLogger.finest("Valid SCORM attribute, keeping attribute: [" + attr.getNamespaceURI() + "] " + attr.getLocalName(), at("pruneTree"));
        }
        this.mLogger.finest("Done processing attributes for node: [" + node.getNamespaceURI() + "] " + node.getLocalName(), at("pruneTree"));
        this.mLogger.finest("************************************************", at("pruneTree"));
        this.mLogger.finest("", at("pruneTree"));
        this.mLogger.finest("************************************************", at("pruneTree"));
        this.mLogger.finest("Processing direct-descendances for node: [" + node.getNamespaceURI() + "] " + node.getLocalName(), at("pruneTree"));
        const nodeList = node.getChildNodes();
        if (nodeList !== null) {
          this.mLogger.finest("Processing " + nodeList.getLength() + " elements", at("pruneTree"));
          for (let i = 0; i < nodeList.getLength(); ++i) {
            const node2 = nodeList.item(i)!;
            if (node2.getNodeType() === 1) {
              this.mLogger.finest("Processing element: [" + node2 + "]", at("pruneTree"));
              this.mLogger.finest("Elements Namespace: [" + node2.getNamespaceURI() + "]", at("pruneTree"));
              this.mLogger.finest("Elements Parent Node: [" + node.getLocalName() + "]", at("pruneTree"));
              this.mLogger.finest("Parent Nodes Namespace: [" + node.getNamespaceURI() + "]", at("pruneTree"));
              if (!DOMTreeUtility.isSCORMAppProfileNode(nodeList.item(i), nodeList.item(i)!.getParentNode())) {
                this.checkForSchemaLocations(node2, string);
                this.mLogger.finest("Extension Element Found, removing from DOM Tree ", at("pruneTree"));
                nodeList.item(i)!.getParentNode()!.removeChild(nodeList.item(i));
                --i;
                this.mExtensionsFound = true;
              } else {
                this.mLogger.finest("ADL SCORM Element Found, leaving element in DOM Tree", at("pruneTree"));
                this.pruneTree(nodeList.item(i), string);
              }
            }
            if (node2 instanceof TextImpl) {
              const string2 = javaTrim(nodeList.item(i)!.getNodeValue()!);
              if ((nodeList.item(i) as unknown as TextImpl).isIgnorableWhitespace$()) {
                node.removeChild(nodeList.item(i));
                --i;
                continue;
              }
              if (string2.length !== 0) continue;
              node.removeChild(nodeList.item(i));
              --i;
              continue;
            }
            if (deref(nodeList.item(i)).getNodeType() !== 8) continue;
            node.removeChild(nodeList.item(i));
            --i;
          }
        }
        this.mLogger.finest("Done processing direct-descendants for node: [" + node.getNamespaceURI() + "] " + node.getLocalName(), at("pruneTree"));
        this.mLogger.finest("**************************************************", at("pruneTree"));
        break;
      }
      case 5: {
        const nodeList = node.getChildNodes();
        if (nodeList === null) break;
        const n = nodeList.getLength();
        for (let i = 0; i < n; ++i) {
          this.pruneTree(nodeList.item(i), string);
        }
        break;
      }
      // Cases 3, 4, 7 and 8 do nothing in the original, as any other type.
    }
  }

  // @port java:org.adl.parsers.dom.ADLDOMParser#addSchemaLocationToList(Ljava/lang/String;Ljava/lang/String;)V
  addSchemaLocationToList(string: string | null, string2: string | null): void {
    this.mLogger.entering("ADLDOMParser", "addSchemaLocationToList()");
    this.mLogger.finest("Schema Location: " + string, at("addSchemaLocationToList"));
    const string3 = this.searchFile(string2, "xml");
    const file = new JavaFile(string3);
    let string4 = "file:///" + file.getParent() + "/";
    string4 = javaReplaceAll(string4, " ", "%20");
    string4 = javaReplaceChar(string4, "\\", "/");
    let string5 = "";
    const stringTokenizer = new StringTokenizer(string, " ");
    while (stringTokenizer.hasMoreTokens()) {
      const string6 = stringTokenizer.nextToken();
      if (!this.isSchemaLocationPresent(string6) || string6 === "http://ltsc.ieee.org/xsd/LOM") {
        string5 = string5 + string6 + " ";
        if (!stringTokenizer.hasMoreTokens()) continue;
        const string7 = stringTokenizer.nextToken();
        if (javaSubstring(string7, 0, 5) === "http:" || javaSubstring(string7, 0, 6) === "https:" || javaSubstring(string7, 0, 4) === "ftp:" || javaSubstring(string7, 0, 5) === "ftps:") {
          string5 = string5 + string7 + " ";
          continue;
        }
        string5 = string5 + string4 + string7 + " ";
        continue;
      }
      stringTokenizer.nextToken();
    }
    this.mSchemaLocation = this.mSchemaLocation === null ? string5 : this.mSchemaLocation + string5;
  }

  // @port java:org.adl.parsers.dom.ADLDOMParser#printNodeInfo(Ljava/lang/String;Lorg/w3c/dom/Node;)V
  protected printNodeInfo(string: string | null, node: W3CNode | null): void {
    let stringBuffer = "(null)";
    let stringBuffer2 = "(null)";
    let stringBuffer3 = "(null)";
    let stringBuffer4 = "(null)";
    const string2 = " -- ";
    if (node !== null) {
      if (string !== null) {
        stringBuffer = string;
      }
      stringBuffer2 = String(node.getNodeType());
      if (node.getNodeName() !== null) {
        stringBuffer3 = node.getNodeName()!;
      }
      if (node.getNodeValue() !== null) {
        stringBuffer4 = node.getNodeValue()!;
      }
    }
    while (stringBuffer.length < 42) {
      stringBuffer += " ";
    }
    while (stringBuffer3.length < 15) {
      stringBuffer3 += " ";
    }
    while (stringBuffer4.length < 10) {
      stringBuffer4 += " ";
    }
    this.mLogger.finest(stringBuffer + string2 + stringBuffer2 + string2 + stringBuffer3 + string2 + stringBuffer4, at("printNodeInfo"));
  }

  // @port java:org.adl.parsers.dom.ADLDOMParser#setDocumentAttribute(Lorg/w3c/dom/Document;ZLjava/lang/String;Z)V
  private setDocumentAttribute(document: W3CDocument | null, bl: boolean, string: string | null, bl2: boolean): void {
    this.mLogger.entering("ADLDOMParser", "setDocumentAttribute()");
    if (this.mIsXMLWellformed) {
      if (bl || bl2) {
        this.pruneTree(document, string);
      }
      this.mDocument = document;
    }
    this.mLogger.exiting("ADLDOMParser", "setDocumentAttribute()");
  }

  // @port java:org.adl.parsers.dom.ADLDOMParser#setValidXMLToSchemaAttribute()V
  private setValidXMLToSchemaAttribute(): void {
    this.mLogger.entering("ADLDOMParser", "setValidXMLSchemaAttribute()");
    this.mIsXMLValidToSchema = this.mValidFlag;
    this.mLogger.exiting("ADLDOMParser", "setValidXMLSchemaAttribute()");
  }

  // @port java:org.adl.parsers.dom.ADLDOMParser#setUpInputSource(Ljava/lang/String;)Lorg/xml/sax/InputSource;
  private setUpInputSource(string: string | null): JavaInputSource | null {
    this.mLogger.entering("ADLDOMParser", "setUpInputSource()");
    // The original also makes an empty InputSource first, and does not use it.
    const inputSource = this.setupFileSource(string);
    this.mLogger.exiting("ADLDOMParser", "setUpInputSource()");
    return inputSource;
  }

  // @port java:org.adl.parsers.dom.ADLDOMParser#setupFileSource(Ljava/lang/String;)Lorg/xml/sax/InputSource;
  private setupFileSource(string: string | null): JavaInputSource | null {
    this.mLogger.entering("ADLDOMParser", "setupFileSource()");
    let bl = true;
    let string2: string | null = null;
    try {
      const file = new JavaFile(string);
      this.mLogger.info(file.getAbsolutePath(), at("setupFileSource"));
      if (file.isFile()) {
        let inputSource: JavaInputSource | null = null;
        bl = true;
        if (file.length() > 1n) {
          let n: number;
          const fileInputStream = JavaFileInputStream.new$File(file);
          const pushbackInputStream = JavaPushbackInputStream.new$OI(fileInputStream, 4);
          const byArray = new Int8Array(4);
          const n2 = pushbackInputStream.read$BII(byArray, 0, byArray.length);
          if (byArray[0] === -17 && byArray[1] === -69 && byArray[2] === -65) {
            string2 = "UTF-8";
            bl = false;
            n = n2 - 3;
          } else if (byArray[0] === -2 && byArray[1] === -1) {
            string2 = "UTF-16BE";
            bl = false;
            n = n2 - 2;
          } else if (byArray[0] === -1 && byArray[1] === -2) {
            string2 = "UTF-16LE";
            bl = false;
            n = n2 - 2;
          } else {
            n = n2;
          }
          if (n > 0) {
            pushbackInputStream.unread$BII(byArray, n2 - n, n);
          }
          if (bl) {
            const fileReader = JavaInputStreamReader.newFileReader$File(file);
            inputSource = JavaInputSource.new$Reader(fileReader);
          } else {
            const bufferedReader = new JavaReaderBufferedReader(JavaInputStreamReader.new$OS(pushbackInputStream, string2));
            const stringBuffer = JavaStringBuffer.new$();
            let string3: string | null = "";
            while ((string3 = bufferedReader.readLine()) !== null) {
              stringBuffer.append(string3);
            }
            bufferedReader.close();
            pushbackInputStream.close();
            fileInputStream.close();
            inputSource = JavaInputSource.new$Reader(JavaStringReader.new$S(stringBuffer.toString()));
            inputSource.setEncoding(string2);
          }
        }
        return inputSource;
      }
      if (string!.length > 6 && (javaSubstring(string!, 0, 5) === "http:" || javaSubstring(string!, 0, 6) === "https:")) {
        return JavaInputSource.new$InputStream(JavaURL.new$S(string).openStream());
      }
      const string4 = "XML File: " + string + " is not a file or URL";
      this.mLogger.severe(string4, at("setupFileSource"));
    } catch ($e) {
      if (isJava($e, "NullPointerException")) {
        const string5 = "Null pointer exception" + asJava($e);
        this.mLogger.severe(string5, at("setupFileSource"));
      // Dead in the original: the Test Suite runs with full permissions, so no security manager refuses it a file.
      /* node:coverage ignore next */
      } else if (isJava($e, "SecurityException")) { const string6 = "Security Exception" + asJava($e); this.mLogger.severe(string6, at("setupFileSource")); } else if (isJava($e, "FileNotFoundException")) {
        const string7 = "File Not Found Exception" + asJava($e);
        this.mLogger.severe(string7, at("setupFileSource"));
      } else {
        const exception = caught($e, "Exception");
        const string8 = "General Exception" + exception;
        this.mLogger.severe(string8, at("setupFileSource"));
      }
    }
    this.mLogger.exiting("ADLDOMParser", "setUpFileSource()");
    return JavaInputSource.new$();
  }

  // @port java:org.adl.parsers.dom.ADLDOMParser#searchFile(Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;
  private searchFile(string: string | null, string2: string | null): string {
    this.mLogger.entering("ADLDOMParser", "searchFile()");
    this.mLogger.finest("   iFileName coming in is: " + string, at("searchFile"));
    this.mLogger.finest("   iFileType coming in is: " + string2, at("searchFile"));
    let string3 = "";
    try {
      if (deref(string).length > 6 && (javaSubstring(string!, 0, 5) === "http:" || javaSubstring(string!, 0, 6) === "https:")) {
        string3 = string!;
      } else {
        const file = new JavaFile(string);
        if (file.isFile()) {
          string3 = file.getAbsolutePath();
        } else {
          const string4 = "File Not A Normal File";
          this.mLogger.severe(string4, at("searchFile"));
        }
      }
    } catch ($e) {
      if (isJava($e, "NullPointerException")) {
        const string5 = "File is Empty";
        this.mLogger.severe(string5, at("searchFile"));
      // Dead in the original: the Test Suite runs with full permissions, so no security manager refuses it a file.
      /* node:coverage ignore next */
      } else { caught($e, "SecurityException"); const string6 = "File Not Accessible"; this.mLogger.severe(string6, at("searchFile")); }
    }
    this.mLogger.exiting("ADLDOMParser", "searchFile()");
    return string3;
  }

  // @port java:org.adl.parsers.dom.ADLDOMParser#checkForSchemaLocations(Lorg/w3c/dom/Node;Ljava/lang/String;)V
  private checkForSchemaLocations(node: W3CNode, string: string | null): void {
    this.mLogger.entering("ADLDOMParser", "checkForSchemaLocations()");
    this.mLogger.finest("Processing Node: [" + node.getLocalName() + "]", at("checkForSchemaLocations"));
    this.mLogger.finest("Processing Nodes Namespace: [" + node.getNamespaceURI() + "]", at("checkForSchemaLocations"));
    const namedNodeMap = node.getAttributes()!;
    this.mLogger.finest("Processing " + namedNodeMap.getLength() + " attributes", at("checkForSchemaLocations"));
    for (let i = 0; i < namedNodeMap.getLength(); ++i) {
      const attr = namedNodeMap.item(i) as W3CAttr;
      const string2 = node.getNamespaceURI();
      const string3 = attr.getNamespaceURI();
      this.mLogger.finest("Processing attribute [" + i + "]: [" + attr.getLocalName() + "]", at("checkForSchemaLocations"));
      this.mLogger.finest("Attributes Namespace [" + i + "]: [" + string3 + "]", at("checkForSchemaLocations"));
      if (!this.mDeclaredNamespaces.contains(string3) && string3 !== null) {
        this.mDeclaredNamespaces.add(string3);
      }
      this.mLogger.finest("Attributes Parent Node [" + i + "]: [" + node.getLocalName() + "]", at("checkForSchemaLocations"));
      this.mLogger.finest("Parent Nodes Namespace [" + i + "]: [" + string2 + "]", at("checkForSchemaLocations"));
      if (!this.mDeclaredNamespaces.contains(string3) && string2 !== null) {
        this.mDeclaredNamespaces.add(string2);
      }
      if (!(deref(attr.getLocalName()) === "schemaLocation") || !(deref(attr.getNamespaceURI()) === "http://www.w3.org/2001/XMLSchema-instance")) continue;
      if (this.mFirstTimeSchemaLocationFound) {
        this.mSchemaLocation = null;
        this.mFirstTimeSchemaLocationFound = false;
        this.mSchemaLocExists = true;
      }
      this.addSchemaLocationToList(attr.getValue(), string);
    }
    this.mLogger.exiting("ADLDOMParser", "checkForSchemaLocations()");
  }

  // @port java:org.adl.parsers.dom.ADLDOMParser#isSchemaLocationPresent(Ljava/lang/String;)Z
  private isSchemaLocationPresent(string: string | null): boolean {
    let bl = false;
    if (this.mSchemaLocation !== null) {
      const stringTokenizer = new StringTokenizer(this.mSchemaLocation, " ");
      while (stringTokenizer.hasMoreTokens()) {
        const string2 = stringTokenizer.nextToken();
        if (!(string2 === string)) continue;
        bl = true;
        break;
      }
    }
    return bl;
  }
}

registerClass(ADLDOMParser);
