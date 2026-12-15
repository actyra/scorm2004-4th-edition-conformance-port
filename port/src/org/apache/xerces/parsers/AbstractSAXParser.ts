/*
 * The Apache Software License, Version 1.1
 *
 *
 * Copyright (c) 1999-2002 The Apache Software Foundation.  All rights 
 * reserved.
 *
 * Redistribution and use in source and binary forms, with or without
 * modification, are permitted provided that the following conditions
 * are met:
 *
 * 1. Redistributions of source code must retain the above copyright
 *    notice, this list of conditions and the following disclaimer. 
 *
 * 2. Redistributions in binary form must reproduce the above copyright
 *    notice, this list of conditions and the following disclaimer in
 *    the documentation and/or other materials provided with the
 *    distribution.
 *
 * 3. The end-user documentation included with the redistribution,
 *    if any, must include the following acknowledgment:  
 *       "This product includes software developed by the
 *        Apache Software Foundation (http://www.apache.org/)."
 *    Alternately, this acknowledgment may appear in the software itself,
 *    if and wherever such third-party acknowledgments normally appear.
 *
 * 4. The names "Xerces" and "Apache Software Foundation" must
 *    not be used to endorse or promote products derived from this
 *    software without prior written permission. For written 
 *    permission, please contact apache@apache.org.
 *
 * 5. Products derived from this software may not be called "Apache",
 *    nor may "Apache" appear in their name, without prior written
 *    permission of the Apache Software Foundation.
 *
 * THIS SOFTWARE IS PROVIDED ``AS IS'' AND ANY EXPRESSED OR IMPLIED
 * WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES
 * OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
 * DISCLAIMED.  IN NO EVENT SHALL THE APACHE SOFTWARE FOUNDATION OR
 * ITS CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL,
 * SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT
 * LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF
 * USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND
 * ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
 * OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT
 * OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF
 * SUCH DAMAGE.
 * ====================================================================
 *
 * This software consists of voluntary contributions made by many
 * individuals on behalf of the Apache Software Foundation and was
 * originally based on software copyright (c) 1999, International
 * Business Machines, Inc., http://www.ibm.com.  For more
 * information on the Apache Software Foundation, please see
 * <http://www.apache.org/>.
 */
// Derived from Apache Xerces-J 2.1.0, under the license above: translated to TypeScript, so changed from
// the original. License: third-party/xerces-j-2.1.0/LICENSE; see NOTICE.
// Translated from port/decompiled/vineflower/xercesImpl/org/apache/xerces/parsers/AbstractSAXParser.java and its two
// nested classes, checked against CFR's text and the bytecode (javap -c -p).
//
// @port java:org.apache.xerces.parsers.AbstractSAXParser
//
// The 54 members the slice reaches (ledger/xerces-slice.json), with the 10 of AttributesProxy and the 3 of
// LocatorProxy. Not in the slice, so not translated: parse(String), setLocale, setDocumentHandler, getProperty,
// the getters of the handlers, and the three PSVIProvider methods; of AttributesProxy getName, getType and getValue
// by the other lists and getIndex; of LocatorProxy the public id, line and column.
//
// The parser's events as SAX: each XNI callback calls the SAX1 DocumentHandler, then the SAX2 ContentHandler (or the
// DTDHandler, LexicalHandler or DeclHandler), where one is set. A SAXException a handler throws goes through the
// parser wrapped in an XNIException, and parse(InputSource) unwraps it.
//
// The casts of setProperty are checked (translation-conventions.md section 4, "Casts"), since the original catches
// their ClassCastException; the handlers' marks stand for the two interfaces (src/java/sax.ts). The casts of
// startElement and characters to the PSVI interfaces are not: only Xerces's schema validator puts an item under
// those names, and it puts those types.
//
// Kept as the original has them:
// - comment passes the handler offset 0, not the string's own offset (javap: iconst_0 at offset 15), so a comment
//   that does not start its buffer is reported as the buffer's first characters.
// - startElement takes an xmlns attribute out of the attributes the scanner holds unless namespace-prefixes is on,
//   after a DocumentHandler has seen it; with that and namespaces on, its name is left without uri and local name.
// - setFeature and setProperty test the prefix http://xml.org/sax/..., so any other name goes to the configuration.
// - fParseInProgress is never set (the jar's one putfield is the constructor's), so a handler may be changed during
//   a parse though the message says not.
import { getChars } from "../../../../java/chars.ts";
import { registerClass } from "../../../../java/classes.ts";
import { caught, deref, isJava, javaCheckCast, type JavaException, javaStringValueOf, javaSubstring, throwJava } from "../../../../java/runtime.ts";
import {
  isDeclHandler,
  isLexicalHandler,
  type JavaAttributeList,
  type JavaContentHandler,
  type JavaDeclHandler,
  type JavaDocumentHandler,
  type JavaDTDHandler,
  type JavaEntityResolver,
  type JavaErrorHandler,
  type JavaInputSource,
  type JavaLexicalHandler,
  JavaLocatorImpl,
  type JavaSaxAttributes,
  JavaSAXException,
  type JavaSaxLocator,
  JavaSAXNotRecognizedException,
  JavaSAXNotSupportedException,
  JavaSAXParseException,
} from "../../../../java/sax.ts";
import { EntityResolverWrapper } from "../util/EntityResolverWrapper.ts";
import { ErrorHandlerWrapper } from "../util/ErrorHandlerWrapper.ts";
import type { Augmentations } from "../xni/Augmentations.ts";
import { QName } from "../xni/QName.ts";
import type { XMLAttributes } from "../xni/XMLAttributes.ts";
import type { XMLLocator } from "../xni/XMLLocator.ts";
import type { XMLResourceIdentifier } from "../xni/XMLResourceIdentifier.ts";
import type { XMLString } from "../xni/XMLString.ts";
import { XNIException } from "../xni/XNIException.ts";
import type { XMLConfigurationException } from "../xni/parser/XMLConfigurationException.ts";
import { XMLInputSource } from "../xni/parser/XMLInputSource.ts";
import type { XMLParseException } from "../xni/parser/XMLParseException.ts";
import type { XMLParserConfiguration } from "../xni/parser/XMLParserConfiguration.ts";
import type { AttributePSVI } from "../xni/psvi/AttributePSVI.ts";
import type { ElementPSVI } from "../xni/psvi/ElementPSVI.ts";
import { AbstractXMLDocumentParser } from "./AbstractXMLDocumentParser.ts";

// @port java:org.apache.xerces.parsers.AbstractSAXParser$AttributesProxy
// The attributes a handler is given: a view of the scanner's, the same object for every element.
export class AbstractSAXParser$AttributesProxy implements JavaAttributeList, JavaSaxAttributes {
  static readonly $javaName: string = "org.apache.xerces.parsers.AbstractSAXParser$AttributesProxy";

  // @port java:org.apache.xerces.parsers.AbstractSAXParser$AttributesProxy#fAttributes:Lorg/apache/xerces/xni/XMLAttributes;
  protected fAttributes: XMLAttributes | null = null;

  // @port java:org.apache.xerces.parsers.AbstractSAXParser$AttributesProxy#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
  }
  static new$(): AbstractSAXParser$AttributesProxy {
    const o = new AbstractSAXParser$AttributesProxy();
    o.init$();
    return o;
  }

  // @port java:org.apache.xerces.parsers.AbstractSAXParser$AttributesProxy#setAttributes(Lorg/apache/xerces/xni/XMLAttributes;)V
  setAttributes(xMLAttributes: XMLAttributes | null): void {
    this.fAttributes = xMLAttributes;
  }

  // @port java:org.apache.xerces.parsers.AbstractSAXParser$AttributesProxy#getLength()I
  getLength(): number {
    return deref(this.fAttributes).getLength();
  }

  // @port java:org.apache.xerces.parsers.AbstractSAXParser$AttributesProxy#getQName(I)Ljava/lang/String;
  getQName(n: number): string | null {
    return deref(this.fAttributes).getQName(n);
  }

  // @port java:org.apache.xerces.parsers.AbstractSAXParser$AttributesProxy#getURI(I)Ljava/lang/String;
  getURI(n: number): string | null {
    const string = deref(this.fAttributes).getURI(n);
    return string !== null ? string : "";
  }

  // @port java:org.apache.xerces.parsers.AbstractSAXParser$AttributesProxy#getLocalName(I)Ljava/lang/String;
  getLocalName(n: number): string | null {
    return deref(this.fAttributes).getLocalName(n);
  }

  // @port java:org.apache.xerces.parsers.AbstractSAXParser$AttributesProxy#getType(I)Ljava/lang/String;
  getType(n: number): string | null {
    return deref(this.fAttributes).getType$I(n);
  }

  // @port java:org.apache.xerces.parsers.AbstractSAXParser$AttributesProxy#getValue(I)Ljava/lang/String;
  getValue(n: number): string | null {
    return deref(this.fAttributes).getValue$I(n);
  }

  // @port java:org.apache.xerces.parsers.AbstractSAXParser$AttributesProxy#getValue(Ljava/lang/String;)Ljava/lang/String;
  getValue$S(string: string | null): string | null {
    return deref(this.fAttributes).getValue$S(string);
  }
}

// @port java:org.apache.xerces.parsers.AbstractSAXParser$LocatorProxy
// The locator a handler is given: a live view of the scanner's.
export class AbstractSAXParser$LocatorProxy implements JavaSaxLocator {
  static readonly $javaName: string = "org.apache.xerces.parsers.AbstractSAXParser$LocatorProxy";

  // @port java:org.apache.xerces.parsers.AbstractSAXParser$LocatorProxy#fLocator:Lorg/apache/xerces/xni/XMLLocator;
  protected fLocator: XMLLocator | null = null;

  // @port java:org.apache.xerces.parsers.AbstractSAXParser$LocatorProxy#<init>(Lorg/apache/xerces/xni/XMLLocator;)V
  protected init$O(xMLLocator: XMLLocator | null): void {
    // super(): java.lang.Object
    this.fLocator = xMLLocator;
  }
  static new$O(xMLLocator: XMLLocator | null): AbstractSAXParser$LocatorProxy {
    const o = new AbstractSAXParser$LocatorProxy();
    o.init$O(xMLLocator);
    return o;
  }

  // @port java:org.apache.xerces.parsers.AbstractSAXParser$LocatorProxy#getSystemId()Ljava/lang/String;
  getSystemId(): string | null {
    return deref(this.fLocator).getExpandedSystemId();
  }
}

export abstract class AbstractSAXParser extends AbstractXMLDocumentParser {
  static override readonly $javaName: string = "org.apache.xerces.parsers.AbstractSAXParser";

  protected static readonly NAMESPACES: string = "http://xml.org/sax/features/namespaces";
  protected static readonly NAMESPACE_PREFIXES: string = "http://xml.org/sax/features/namespace-prefixes";
  protected static readonly NORMALIZE_DATA: string = "http://apache.org/xml/features/validation/schema/normalized-value";
  protected static readonly STRING_INTERNING: string = "http://xml.org/sax/features/string-interning";
  protected static readonly LEXICAL_HANDLER: string = "http://xml.org/sax/properties/lexical-handler";
  protected static readonly DECLARATION_HANDLER: string = "http://xml.org/sax/properties/declaration-handler";
  protected static readonly DOM_NODE: string = "http://xml.org/sax/properties/dom-node";

  // @port java:org.apache.xerces.parsers.AbstractSAXParser#RECOGNIZED_FEATURES:[Ljava/lang/String;
  protected static RECOGNIZED_FEATURES: (string | null)[] | null = null;
  // @port java:org.apache.xerces.parsers.AbstractSAXParser#RECOGNIZED_PROPERTIES:[Ljava/lang/String;
  protected static override RECOGNIZED_PROPERTIES: (string | null)[] | null = null;

  // @port java:org.apache.xerces.parsers.AbstractSAXParser#fNamespaces:Z
  protected fNamespaces$$AbstractSAXParser: boolean = false;
  // @port java:org.apache.xerces.parsers.AbstractSAXParser#fNamespacePrefixes:Z
  protected fNamespacePrefixes: boolean = false;
  // @port java:org.apache.xerces.parsers.AbstractSAXParser#fNormalizeData:Z
  protected fNormalizeData$$AbstractSAXParser: boolean = false;
  // @port java:org.apache.xerces.parsers.AbstractSAXParser#fContentHandler:Lorg/xml/sax/ContentHandler;
  protected fContentHandler: JavaContentHandler | null = null;
  // @port java:org.apache.xerces.parsers.AbstractSAXParser#fDocumentHandler:Lorg/xml/sax/DocumentHandler;
  protected fDocumentHandler$$AbstractSAXParser: JavaDocumentHandler | null = null;
  // @port java:org.apache.xerces.parsers.AbstractSAXParser#fDTDHandler:Lorg/xml/sax/DTDHandler;
  protected fDTDHandler$$AbstractSAXParser: JavaDTDHandler | null = null;
  // @port java:org.apache.xerces.parsers.AbstractSAXParser#fDeclHandler:Lorg/xml/sax/ext/DeclHandler;
  protected fDeclHandler: JavaDeclHandler | null = null;
  // @port java:org.apache.xerces.parsers.AbstractSAXParser#fLexicalHandler:Lorg/xml/sax/ext/LexicalHandler;
  protected fLexicalHandler: JavaLexicalHandler | null = null;
  // @port java:org.apache.xerces.parsers.AbstractSAXParser#fQName:Lorg/apache/xerces/xni/QName;
  protected fQName$$AbstractSAXParser: QName | null = null;
  // @port java:org.apache.xerces.parsers.AbstractSAXParser#fParseInProgress:Z
  protected fParseInProgress: boolean = false;
  // @port java:org.apache.xerces.parsers.AbstractSAXParser#fAttributesProxy:Lorg/apache/xerces/parsers/AbstractSAXParser$AttributesProxy;
  private fAttributesProxy: AbstractSAXParser$AttributesProxy | null = null;
  // @port java:org.apache.xerces.parsers.AbstractSAXParser#fAugmentations:Lorg/apache/xerces/xni/Augmentations;
  private fAugmentations$$AbstractSAXParser: Augmentations | null = null;
  // @port java:org.apache.xerces.parsers.AbstractSAXParser#fCharBuffer:[C
  private fCharBuffer$$AbstractSAXParser: Uint16Array | null = null;

  // @port java:org.apache.xerces.parsers.AbstractSAXParser#<init>(Lorg/apache/xerces/xni/parser/XMLParserConfiguration;)V
  protected override init$O(xMLParserConfiguration: XMLParserConfiguration | null): void {
    super.init$O(xMLParserConfiguration);
    this.fNamespacePrefixes = false;
    this.fNormalizeData$$AbstractSAXParser = true;
    this.fQName$$AbstractSAXParser = QName.new$();
    this.fParseInProgress = false;
    this.fAttributesProxy = AbstractSAXParser$AttributesProxy.new$();
    this.fAugmentations$$AbstractSAXParser = null;
    this.fCharBuffer$$AbstractSAXParser = new Uint16Array(20);
    xMLParserConfiguration!.addRecognizedFeatures(AbstractSAXParser.RECOGNIZED_FEATURES);
    xMLParserConfiguration!.addRecognizedProperties(AbstractSAXParser.RECOGNIZED_PROPERTIES);
  }

  // @port java:org.apache.xerces.parsers.AbstractSAXParser#startDocument(Lorg/apache/xerces/xni/XMLLocator;Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  startDocument(xMLLocator: XMLLocator | null, _string: string | null, _augmentations: Augmentations | null): void {
    try {
      if (this.fDocumentHandler$$AbstractSAXParser !== null) {
        if (xMLLocator !== null) {
          this.fDocumentHandler$$AbstractSAXParser.setDocumentLocator(AbstractSAXParser$LocatorProxy.new$O(xMLLocator));
        }
        this.fDocumentHandler$$AbstractSAXParser.startDocument();
      }
      if (this.fContentHandler !== null) {
        if (xMLLocator !== null) {
          this.fContentHandler.setDocumentLocator(AbstractSAXParser$LocatorProxy.new$O(xMLLocator));
        }
        this.fContentHandler.startDocument();
      }
    } catch ($e) {
      throw XNIException.new$O(caught($e, "SAXException"));
    }
  }

  // @port java:org.apache.xerces.parsers.AbstractSAXParser#doctypeDecl(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  doctypeDecl(string: string | null, string2: string | null, string3: string | null, _augmentations: Augmentations | null): void {
    this.fInDTD$$AbstractXMLDocumentParser = true;
    try {
      if (this.fLexicalHandler !== null) {
        this.fLexicalHandler.startDTD(string, string2, string3);
      }
    } catch ($e) {
      throw XNIException.new$O(caught($e, "SAXException"));
    }
  }

  // @port java:org.apache.xerces.parsers.AbstractSAXParser#startGeneralEntity(Ljava/lang/String;Lorg/apache/xerces/xni/XMLResourceIdentifier;Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  startGeneralEntity(string: string | null, xMLResourceIdentifier: XMLResourceIdentifier | null, string2: string | null, augmentations: Augmentations | null): void {
    this.startParameterEntity(string, xMLResourceIdentifier, string2, augmentations);
  }

  // @port java:org.apache.xerces.parsers.AbstractSAXParser#endGeneralEntity(Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  endGeneralEntity(string: string | null, augmentations: Augmentations | null): void {
    this.endParameterEntity(string, augmentations);
  }

  // @port java:org.apache.xerces.parsers.AbstractSAXParser#startPrefixMapping(Ljava/lang/String;Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  startPrefixMapping(string: string | null, string2: string | null, _augmentations: Augmentations | null): void {
    try {
      if (this.fContentHandler !== null) {
        this.fContentHandler.startPrefixMapping(string, string2);
      }
    } catch ($e) {
      throw XNIException.new$O(caught($e, "SAXException"));
    }
  }

  // @port java:org.apache.xerces.parsers.AbstractSAXParser#startElement(Lorg/apache/xerces/xni/QName;Lorg/apache/xerces/xni/XMLAttributes;Lorg/apache/xerces/xni/Augmentations;)V
  startElement(qName: QName | null, xMLAttributes: XMLAttributes | null, augmentations: Augmentations | null): void {
    try {
      if (this.fDocumentHandler$$AbstractSAXParser !== null) {
        this.fAttributesProxy!.setAttributes(xMLAttributes);
        this.fDocumentHandler$$AbstractSAXParser.startElement(deref(qName).rawname, this.fAttributesProxy);
      }
      if (this.fContentHandler !== null) {
        this.fAugmentations$$AbstractSAXParser = augmentations;
        const fQName = this.fQName$$AbstractSAXParser!;
        const n = deref(xMLAttributes).getLength();
        for (let n2 = n - 1; n2 >= 0; n2--) {
          xMLAttributes!.getName$IO(n2, fQName);
          if (this.fNormalizeData$$AbstractSAXParser) {
            const attributePSVI = deref(xMLAttributes!.getAugmentations$I(n2)).getItem("ATTRIBUTE_PSVI") as AttributePSVI | null;
            if (attributePSVI !== null && attributePSVI.getValidationAttempted() === 2) {
              xMLAttributes!.setValue(n2, attributePSVI.getSchemaNormalizedValue());
            }
          }
          if ((fQName.prefix !== null && fQName.prefix === "xmlns") || deref(fQName.rawname) === "xmlns") {
            if (!this.fNamespacePrefixes) {
              xMLAttributes!.removeAttributeAt(n2);
            }
            if (this.fNamespaces$$AbstractSAXParser && this.fNamespacePrefixes) {
              fQName.prefix = "";
              fQName.uri = "";
              fQName.localpart = "";
              xMLAttributes!.setName(n2, fQName);
            }
          }
        }
        const string = deref(qName).uri !== null ? qName!.uri : "";
        const string2 = this.fNamespaces$$AbstractSAXParser ? qName!.localpart : "";
        this.fAttributesProxy!.setAttributes(xMLAttributes);
        this.fContentHandler.startElement(string, string2, qName!.rawname, this.fAttributesProxy);
      }
    } catch ($e) {
      throw XNIException.new$O(caught($e, "SAXException"));
    }
  }

  // @port java:org.apache.xerces.parsers.AbstractSAXParser#characters(Lorg/apache/xerces/xni/XMLString;Lorg/apache/xerces/xni/Augmentations;)V
  characters(xMLString: XMLString | null, augmentations: Augmentations | null): void {
    if (deref(xMLString).length === 0) {
      return;
    }
    try {
      if (this.fDocumentHandler$$AbstractSAXParser !== null) {
        this.fDocumentHandler$$AbstractSAXParser.characters(xMLString!.ch, xMLString!.offset, xMLString!.length);
      }
      if (this.fContentHandler !== null) {
        let string: string | null = null;
        if (this.fNormalizeData$$AbstractSAXParser && augmentations !== null) {
          const elementPSVI = augmentations.getItem("ELEMENT_PSVI") as ElementPSVI | null;
          if (elementPSVI !== null) {
            string = elementPSVI.getSchemaNormalizedValue();
          }
        }
        let n = 0;
        if (string !== null) {
          n = string.length;
          if (n >= 20) {
            this.fCharBuffer$$AbstractSAXParser = new Uint16Array(n * 2);
          }
          getChars(string, 0, n, this.fCharBuffer$$AbstractSAXParser, 0);
        }
        if (string === null) {
          this.fContentHandler.characters(xMLString!.ch, xMLString!.offset, xMLString!.length);
        } else {
          this.fContentHandler.characters(this.fCharBuffer$$AbstractSAXParser, 0, n);
        }
      }
    } catch ($e) {
      throw XNIException.new$O(caught($e, "SAXException"));
    }
  }

  // @port java:org.apache.xerces.parsers.AbstractSAXParser#ignorableWhitespace(Lorg/apache/xerces/xni/XMLString;Lorg/apache/xerces/xni/Augmentations;)V
  ignorableWhitespace(xMLString: XMLString | null, _augmentations: Augmentations | null): void {
    try {
      if (this.fDocumentHandler$$AbstractSAXParser !== null) {
        this.fDocumentHandler$$AbstractSAXParser.ignorableWhitespace(deref(xMLString).ch, xMLString!.offset, xMLString!.length);
      }
      if (this.fContentHandler !== null) {
        this.fContentHandler.ignorableWhitespace(deref(xMLString).ch, xMLString!.offset, xMLString!.length);
      }
    } catch ($e) {
      throw XNIException.new$O(caught($e, "SAXException"));
    }
  }

  // @port java:org.apache.xerces.parsers.AbstractSAXParser#endElement(Lorg/apache/xerces/xni/QName;Lorg/apache/xerces/xni/Augmentations;)V
  endElement(qName: QName | null, augmentations: Augmentations | null): void {
    try {
      if (this.fDocumentHandler$$AbstractSAXParser !== null) {
        this.fDocumentHandler$$AbstractSAXParser.endElement(deref(qName).rawname);
      }
      if (this.fContentHandler !== null) {
        this.fAugmentations$$AbstractSAXParser = augmentations;
        const string = deref(qName).uri !== null ? qName!.uri : "";
        const string2 = this.fNamespaces$$AbstractSAXParser ? qName!.localpart : "";
        this.fContentHandler.endElement(string, string2, qName!.rawname);
      }
    } catch ($e) {
      throw XNIException.new$O(caught($e, "SAXException"));
    }
  }

  // @port java:org.apache.xerces.parsers.AbstractSAXParser#endPrefixMapping(Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  endPrefixMapping(string: string | null, _augmentations: Augmentations | null): void {
    try {
      if (this.fContentHandler !== null) {
        this.fContentHandler.endPrefixMapping(string);
      }
    } catch ($e) {
      throw XNIException.new$O(caught($e, "SAXException"));
    }
  }

  // @port java:org.apache.xerces.parsers.AbstractSAXParser#startCDATA(Lorg/apache/xerces/xni/Augmentations;)V
  startCDATA(_augmentations: Augmentations | null): void {
    try {
      if (this.fLexicalHandler !== null) {
        this.fLexicalHandler.startCDATA();
      }
    } catch ($e) {
      throw XNIException.new$O(caught($e, "SAXException"));
    }
  }

  // @port java:org.apache.xerces.parsers.AbstractSAXParser#endCDATA(Lorg/apache/xerces/xni/Augmentations;)V
  endCDATA(_augmentations: Augmentations | null): void {
    try {
      if (this.fLexicalHandler !== null) {
        this.fLexicalHandler.endCDATA();
      }
    } catch ($e) {
      throw XNIException.new$O(caught($e, "SAXException"));
    }
  }

  // @port java:org.apache.xerces.parsers.AbstractSAXParser#comment(Lorg/apache/xerces/xni/XMLString;Lorg/apache/xerces/xni/Augmentations;)V
  comment(xMLString: XMLString | null, _augmentations: Augmentations | null): void {
    try {
      if (this.fLexicalHandler !== null) {
        this.fLexicalHandler.comment(deref(xMLString).ch, 0, xMLString!.length);
      }
    } catch ($e) {
      throw XNIException.new$O(caught($e, "SAXException"));
    }
  }

  // @port java:org.apache.xerces.parsers.AbstractSAXParser#processingInstruction(Ljava/lang/String;Lorg/apache/xerces/xni/XMLString;Lorg/apache/xerces/xni/Augmentations;)V
  processingInstruction(string: string | null, xMLString: XMLString | null, _augmentations: Augmentations | null): void {
    try {
      if (this.fDocumentHandler$$AbstractSAXParser !== null) {
        this.fDocumentHandler$$AbstractSAXParser.processingInstruction(string, deref(xMLString).toString());
      }
      if (this.fContentHandler !== null) {
        this.fContentHandler.processingInstruction(string, deref(xMLString).toString());
      }
    } catch ($e) {
      throw XNIException.new$O(caught($e, "SAXException"));
    }
  }

  // @port java:org.apache.xerces.parsers.AbstractSAXParser#endDocument(Lorg/apache/xerces/xni/Augmentations;)V
  endDocument(_augmentations: Augmentations | null): void {
    try {
      if (this.fDocumentHandler$$AbstractSAXParser !== null) {
        this.fDocumentHandler$$AbstractSAXParser.endDocument();
      }
      if (this.fContentHandler !== null) {
        this.fContentHandler.endDocument();
      }
    } catch ($e) {
      throw XNIException.new$O(caught($e, "SAXException"));
    }
  }

  // @port java:org.apache.xerces.parsers.AbstractSAXParser#startExternalSubset(Lorg/apache/xerces/xni/XMLResourceIdentifier;Lorg/apache/xerces/xni/Augmentations;)V
  startExternalSubset(_xMLResourceIdentifier: XMLResourceIdentifier | null, augmentations: Augmentations | null): void {
    this.startParameterEntity("[dtd]", null, null, augmentations);
  }

  // @port java:org.apache.xerces.parsers.AbstractSAXParser#endExternalSubset(Lorg/apache/xerces/xni/Augmentations;)V
  endExternalSubset(augmentations: Augmentations | null): void {
    this.endParameterEntity("[dtd]", augmentations);
  }

  // @port java:org.apache.xerces.parsers.AbstractSAXParser#startParameterEntity(Ljava/lang/String;Lorg/apache/xerces/xni/XMLResourceIdentifier;Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  startParameterEntity(string: string | null, _xMLResourceIdentifier: XMLResourceIdentifier | null, _string2: string | null, _augmentations: Augmentations | null): void {
    try {
      if (this.fLexicalHandler !== null) {
        this.fLexicalHandler.startEntity(string);
      }
    } catch ($e) {
      throw XNIException.new$O(caught($e, "SAXException"));
    }
  }

  // @port java:org.apache.xerces.parsers.AbstractSAXParser#endParameterEntity(Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  endParameterEntity(string: string | null, _augmentations: Augmentations | null): void {
    try {
      if (this.fLexicalHandler !== null) {
        this.fLexicalHandler.endEntity(string);
      }
    } catch ($e) {
      throw XNIException.new$O(caught($e, "SAXException"));
    }
  }

  // @port java:org.apache.xerces.parsers.AbstractSAXParser#elementDecl(Ljava/lang/String;Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  elementDecl(string: string | null, string2: string | null, _augmentations: Augmentations | null): void {
    try {
      if (this.fDeclHandler !== null) {
        this.fDeclHandler.elementDecl(string, string2);
      }
    } catch ($e) {
      throw XNIException.new$O(caught($e, "SAXException"));
    }
  }

  // @port java:org.apache.xerces.parsers.AbstractSAXParser#attributeDecl(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;[Ljava/lang/String;Ljava/lang/String;Lorg/apache/xerces/xni/XMLString;Lorg/apache/xerces/xni/XMLString;Lorg/apache/xerces/xni/Augmentations;)V
  attributeDecl(
    string: string | null,
    string2: string | null,
    string3: string | null,
    stringArray: readonly (string | null)[] | null,
    string4: string | null,
    xMLString: XMLString | null,
    _xMLString2: XMLString | null,
    _augmentations: Augmentations | null,
  ): void {
    try {
      if (this.fDeclHandler !== null) {
        if (deref(string3) === "NOTATION" || string3 === "ENUMERATION") {
          let stringBuffer = "";
          if (string3 === "NOTATION") {
            stringBuffer += string3;
            stringBuffer += " (";
          } else {
            stringBuffer += "(";
          }
          for (let n = 0; n < deref(stringArray).length; n++) {
            stringBuffer += String(stringArray![n]);
            if (n < stringArray!.length - 1) {
              stringBuffer += "|";
            }
          }
          stringBuffer += ")";
          string3 = stringBuffer;
        }
        const string5 = xMLString === null ? null : xMLString.toString();
        this.fDeclHandler.attributeDecl(string, string2, string3, string4, string5);
      }
    } catch ($e) {
      throw XNIException.new$O(caught($e, "SAXException"));
    }
  }

  // @port java:org.apache.xerces.parsers.AbstractSAXParser#internalEntityDecl(Ljava/lang/String;Lorg/apache/xerces/xni/XMLString;Lorg/apache/xerces/xni/XMLString;Lorg/apache/xerces/xni/Augmentations;)V
  internalEntityDecl(string: string | null, xMLString: XMLString | null, _xMLString2: XMLString | null, _augmentations: Augmentations | null): void {
    try {
      if (this.fDeclHandler !== null) {
        this.fDeclHandler.internalEntityDecl(string, deref(xMLString).toString());
      }
    } catch ($e) {
      throw XNIException.new$O(caught($e, "SAXException"));
    }
  }

  // @port java:org.apache.xerces.parsers.AbstractSAXParser#externalEntityDecl(Ljava/lang/String;Lorg/apache/xerces/xni/XMLResourceIdentifier;Lorg/apache/xerces/xni/Augmentations;)V
  externalEntityDecl(string: string | null, xMLResourceIdentifier: XMLResourceIdentifier | null, _augmentations: Augmentations | null): void {
    const string2 = deref(xMLResourceIdentifier).getPublicId();
    const string3 = xMLResourceIdentifier!.getLiteralSystemId();
    try {
      if (this.fDeclHandler !== null) {
        this.fDeclHandler.externalEntityDecl(string, string2, string3);
      }
    } catch ($e) {
      throw XNIException.new$O(caught($e, "SAXException"));
    }
  }

  // @port java:org.apache.xerces.parsers.AbstractSAXParser#unparsedEntityDecl(Ljava/lang/String;Lorg/apache/xerces/xni/XMLResourceIdentifier;Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  unparsedEntityDecl(string: string | null, xMLResourceIdentifier: XMLResourceIdentifier | null, string2: string | null, _augmentations: Augmentations | null): void {
    const string3 = deref(xMLResourceIdentifier).getPublicId();
    const string4 = xMLResourceIdentifier!.getExpandedSystemId();
    try {
      if (this.fDTDHandler$$AbstractSAXParser !== null) {
        this.fDTDHandler$$AbstractSAXParser.unparsedEntityDecl(string, string3, string4, string2);
      }
    } catch ($e) {
      throw XNIException.new$O(caught($e, "SAXException"));
    }
  }

  // @port java:org.apache.xerces.parsers.AbstractSAXParser#notationDecl(Ljava/lang/String;Lorg/apache/xerces/xni/XMLResourceIdentifier;Lorg/apache/xerces/xni/Augmentations;)V
  notationDecl(string: string | null, xMLResourceIdentifier: XMLResourceIdentifier | null, _augmentations: Augmentations | null): void {
    const string2 = deref(xMLResourceIdentifier).getPublicId();
    const string3 = xMLResourceIdentifier!.getExpandedSystemId();
    try {
      if (this.fDTDHandler$$AbstractSAXParser !== null) {
        this.fDTDHandler$$AbstractSAXParser.notationDecl(string, string2, string3);
      }
    } catch ($e) {
      throw XNIException.new$O(caught($e, "SAXException"));
    }
  }

  // @port java:org.apache.xerces.parsers.AbstractSAXParser#endDTD(Lorg/apache/xerces/xni/Augmentations;)V
  endDTD(_augmentations: Augmentations | null): void {
    this.fInDTD$$AbstractXMLDocumentParser = false;
    try {
      if (this.fLexicalHandler !== null) {
        this.fLexicalHandler.endDTD();
      }
    } catch ($e) {
      throw XNIException.new$O(caught($e, "SAXException"));
    }
  }

  // @port java:org.apache.xerces.parsers.AbstractSAXParser#parse(Lorg/xml/sax/InputSource;)V
  parse(inputSource: JavaInputSource | null): void {
    try {
      const xMLInputSource = XMLInputSource.new$SSS(deref(inputSource).getPublicId(), inputSource!.getSystemId(), null);
      xMLInputSource.setByteStream(inputSource!.getByteStream());
      xMLInputSource.setCharacterStream(inputSource!.getCharacterStream());
      xMLInputSource.setEncoding(inputSource!.getEncoding());
      this.parse$XMLInputSource(xMLInputSource);
    } catch ($e) {
      if (isJava($e, "XMLParseException")) {
        const xMLParseException = $e as XMLParseException;
        const exception: JavaException | null = xMLParseException.getException();
        if (exception === null) {
          const locatorImpl = JavaLocatorImpl.new$();
          locatorImpl.setPublicId(xMLParseException.getPublicId());
          locatorImpl.setSystemId(xMLParseException.getExpandedSystemId());
          locatorImpl.setLineNumber(xMLParseException.getLineNumber());
          locatorImpl.setColumnNumber(xMLParseException.getColumnNumber());
          throw JavaSAXParseException.new$SLocator(xMLParseException.getMessage(), locatorImpl);
        }
        if (exception.isA("SAXException")) {
          throw exception;
        }
        if (exception.isA("IOException")) {
          throw exception;
        }
        throw JavaSAXException.new$O(exception);
      }
      const xNIException = caught($e, "XNIException") as XNIException;
      const exception: JavaException | null = xNIException.getException();
      if (exception === null) {
        throw JavaSAXException.new$S(xNIException.getMessage());
      }
      if (exception.isA("SAXException")) {
        throw exception;
      }
      if (exception.isA("IOException")) {
        throw exception;
      }
      throw JavaSAXException.new$O(exception);
    }
  }

  // @port java:org.apache.xerces.parsers.AbstractSAXParser#setEntityResolver(Lorg/xml/sax/EntityResolver;)V
  setEntityResolver(entityResolver: JavaEntityResolver | null): void {
    try {
      this.fConfiguration!.setProperty("http://apache.org/xml/properties/internal/entity-resolver", EntityResolverWrapper.new$O(entityResolver));
      // Dead in the original: BasicParserConfiguration's constructor and XMLParser's both make the property recognized, so setProperty never refuses it.
      /* node:coverage ignore next */
    } catch ($e) { caught($e, "XMLConfigurationException"); }
  }

  // @port java:org.apache.xerces.parsers.AbstractSAXParser#setErrorHandler(Lorg/xml/sax/ErrorHandler;)V
  setErrorHandler(errorHandler: JavaErrorHandler | null): void {
    try {
      this.fConfiguration!.setProperty("http://apache.org/xml/properties/internal/error-handler", ErrorHandlerWrapper.new$O(errorHandler));
      // Dead in the original: BasicParserConfiguration's constructor and XMLParser's both make the property recognized, so setProperty never refuses it.
      /* node:coverage ignore next */
    } catch ($e) { caught($e, "XMLConfigurationException"); }
  }

  // @port java:org.apache.xerces.parsers.AbstractSAXParser#setDTDHandler(Lorg/xml/sax/DTDHandler;)V
  setDTDHandler(dTDHandler: JavaDTDHandler | null): void {
    if (dTDHandler === null) {
      throwJava("NullPointerException");
    }
    this.fDTDHandler$$AbstractSAXParser = dTDHandler;
  }

  // @port java:org.apache.xerces.parsers.AbstractSAXParser#setContentHandler(Lorg/xml/sax/ContentHandler;)V
  setContentHandler(contentHandler: JavaContentHandler | null): void {
    this.fContentHandler = contentHandler;
  }

  // @port java:org.apache.xerces.parsers.AbstractSAXParser#setFeature(Ljava/lang/String;Z)V
  setFeature(string: string | null, bl: boolean): void {
    try {
      if (deref(string).startsWith("http://xml.org/sax/features/")) {
        const string2 = javaSubstring(string!, "http://xml.org/sax/features/".length);
        if (string2 === "namespaces") {
          this.fConfiguration!.setFeature(string, bl);
          this.fNamespaces$$AbstractSAXParser = bl;
          return;
        }
        if (string2 === "namespace-prefixes") {
          this.fConfiguration!.setFeature(string, bl);
          this.fNamespacePrefixes = bl;
          return;
        }
        if (string2 === "string-interning") {
          if (!bl) {
            throw JavaSAXNotSupportedException.new$S("PAR018 " + bl + ' state for feature "' + string + '" is not supported.\n' + bl + "\t" + string);
          }
          return;
        }
      }
      this.fConfiguration!.setFeature(string, bl);
    } catch ($e) {
      const xMLConfigurationException = caught($e, "XMLConfigurationException") as XMLConfigurationException;
      const string3 = xMLConfigurationException.getMessage();
      if (xMLConfigurationException.getType() === 0) {
        throw JavaSAXNotRecognizedException.new$S(string3);
      }
      throw JavaSAXNotSupportedException.new$S(string3);
    }
  }

  // @port java:org.apache.xerces.parsers.AbstractSAXParser#getFeature(Ljava/lang/String;)Z
  getFeature(string: string | null): boolean {
    try {
      if (deref(string).startsWith("http://xml.org/sax/features/")) {
        const string2 = javaSubstring(string!, "http://xml.org/sax/features/".length);
        if (string2 === "namespace-prefixes") {
          const bl = this.fConfiguration!.getFeature(string);
          return bl;
        }
        if (string2 === "string-interning") {
          return true;
        }
      }
      return this.fConfiguration!.getFeature(string);
    } catch ($e) {
      const xMLConfigurationException = caught($e, "XMLConfigurationException") as XMLConfigurationException;
      const string3 = xMLConfigurationException.getMessage();
      if (xMLConfigurationException.getType() === 0) {
        throw JavaSAXNotRecognizedException.new$S(string3);
      }
      throw JavaSAXNotSupportedException.new$S(string3);
    }
  }

  // @port java:org.apache.xerces.parsers.AbstractSAXParser#setProperty(Ljava/lang/String;Ljava/lang/Object;)V
  setProperty(string: string | null, object: unknown): void {
    try {
      if (deref(string).startsWith("http://xml.org/sax/properties/")) {
        const string2 = javaSubstring(string!, "http://xml.org/sax/properties/".length);
        if (string2 === "lexical-handler") {
          try {
            this.setLexicalHandler(javaCheckCast(object, isLexicalHandler, "org.xml.sax.ext.LexicalHandler"));
          } catch ($e) {
            caught($e, "ClassCastException");
            throw JavaSAXNotSupportedException.new$S('PAR012 For propertyID "' + string + '", the value "' + javaStringValueOf(object) + '" cannot be cast to LexicalHandler.' + "\n" + string + "\t" + javaStringValueOf(object) + "\tLexicalHandler");
          }
          return;
        }
        if (string2 === "declaration-handler") {
          try {
            this.setDeclHandler(javaCheckCast(object, isDeclHandler, "org.xml.sax.ext.DeclHandler"));
          } catch ($e) {
            caught($e, "ClassCastException");
            throw JavaSAXNotSupportedException.new$S('PAR012 For propertyID "' + string + '", the value "' + javaStringValueOf(object) + '" cannot be cast to DeclHandler.' + "\n" + string + "\t" + javaStringValueOf(object) + "\tDeclHandler");
          }
          return;
        }
        if (string2 === "dom-node") {
          throw JavaSAXNotSupportedException.new$S('PAR013 Property "' + string + '" is read only.' + "\n" + string);
        }
      }
      this.fConfiguration!.setProperty(string, object);
    } catch ($e) {
      const xMLConfigurationException = caught($e, "XMLConfigurationException") as XMLConfigurationException;
      const string3 = xMLConfigurationException.getMessage();
      if (xMLConfigurationException.getType() === 0) {
        throw JavaSAXNotRecognizedException.new$S(string3);
      }
      throw JavaSAXNotSupportedException.new$S(string3);
    }
  }

  // @port java:org.apache.xerces.parsers.AbstractSAXParser#setDeclHandler(Lorg/xml/sax/ext/DeclHandler;)V
  protected setDeclHandler(declHandler: JavaDeclHandler | null): void {
    if (this.fParseInProgress) {
      throw JavaSAXNotSupportedException.new$S("PAR011 Feature: http://xml.org/sax/properties/declaration-handler is not supported during parse.\nhttp://xml.org/sax/properties/declaration-handler");
    }
    this.fDeclHandler = declHandler;
  }

  // @port java:org.apache.xerces.parsers.AbstractSAXParser#setLexicalHandler(Lorg/xml/sax/ext/LexicalHandler;)V
  protected setLexicalHandler(lexicalHandler: JavaLexicalHandler | null): void {
    if (this.fParseInProgress) {
      throw JavaSAXNotSupportedException.new$S("PAR011 Feature: http://xml.org/sax/properties/lexical-handler is not supported during parse.\nhttp://xml.org/sax/properties/lexical-handler");
    }
    this.fLexicalHandler = lexicalHandler;
  }

  // @port java:org.apache.xerces.parsers.AbstractSAXParser#reset()V
  override reset$(): void {
    super.reset$();
    this.fInDTD$$AbstractXMLDocumentParser = false;
    this.fNamespaces$$AbstractSAXParser = this.fConfiguration!.getFeature("http://xml.org/sax/features/namespaces");
    this.fNamespacePrefixes = this.fConfiguration!.getFeature("http://xml.org/sax/features/namespace-prefixes");
    this.fAugmentations$$AbstractSAXParser = null;
    try {
      this.fNormalizeData$$AbstractSAXParser = this.fConfiguration!.getFeature("http://apache.org/xml/features/validation/schema/normalized-value");
      // Dead in the original: the constructor makes the feature recognized, so getFeature never refuses it.
      /* node:coverage ignore next */
    } catch ($e) { caught($e, "XMLConfigurationException"); this.fNormalizeData$$AbstractSAXParser = false; }
  }

  // @port java:org.apache.xerces.parsers.AbstractSAXParser#<clinit>()V
  static override $clinit(): void {
    AbstractSAXParser.RECOGNIZED_FEATURES = [
      "http://xml.org/sax/features/namespaces",
      "http://xml.org/sax/features/namespace-prefixes",
      "http://apache.org/xml/features/validation/schema/normalized-value",
      "http://xml.org/sax/features/string-interning",
    ];
    AbstractSAXParser.RECOGNIZED_PROPERTIES = [
      "http://xml.org/sax/properties/lexical-handler",
      "http://xml.org/sax/properties/declaration-handler",
      "http://xml.org/sax/properties/dom-node",
    ];
  }
  static {
    AbstractSAXParser.$clinit();
  }
}

registerClass(AbstractSAXParser$AttributesProxy);
registerClass(AbstractSAXParser$LocatorProxy);
registerClass(AbstractSAXParser);
