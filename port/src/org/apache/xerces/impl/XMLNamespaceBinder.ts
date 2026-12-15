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
// Translated from port/decompiled/vineflower/xercesImpl/org/apache/xerces/impl/XMLNamespaceBinder.java,
// checked against CFR's text and the bytecode (javap -c -p).
//
// @port java:org.apache.xerces.impl.XMLNamespaceBinder
//
// Whole: every member the slice reaches (ledger/xerces-slice.json), 30 methods and every field but the three
// String constants javac folds. Not in the slice, so not translated: getNamespaceContext, getDocumentHandler,
// getDocumentSource and the two accessors of fOnlyPassPrefixMappingEvents, which no reached code calls. The setter
// is public in the jar, so fOnlyPassPrefixMappingEvents can be true in the original; every "&& !
// fOnlyPassPrefixMappingEvents" arm is live (the call scenarios set the field).
//
// The filter that binds namespaces between the document scanner and the next handler: with the namespaces
// feature on, each start or empty element's xmlns and xmlns:p attributes declare prefixes in fNamespaceSupport
// (each passed to the handler as startPrefixMapping), the element's and the attributes' QNames get their URIs, and
// the namespace errors are reported as fatal (severity 2, the xml-names domain): an element prefixed xmlns, xmlns
// bound or the xmlns URI bound, xml bound to another URI or another prefix to xml's, an empty prefixed binding, an
// unbound element or attribute prefix, and two attributes with one local name and URI. Each end element ends the
// context's prefixes, last declared first. With the feature off, the element events pass through unchanged; the
// other events always do, to the handler when one is set.
//
// Kept as the original has them:
// - reset declares the constructor's NamespaceContext chain into fNamespaceSupport, the innermost context first,
//   and skips a prefix already bound (getURI not null), so an outer context's binding of it is never seen. It
//   reaches only the levels NamespaceSupport's getParentContext gives, which stop at context 1: a support never
//   reset keeps its first declarations in context 0, and they are not passed on (recorded).
// - The empty element's end is handleEndElement(..., true): its endPrefixMapping events go to the handler, but
//   not an endElement.
// - An xmlns attribute's value goes to fSymbolTable.addSymbol, so with no reset (a null symbol table) it ends in
//   NullPointerException, as do the error reports with no error reporter.
//
// Casts. reset's and setProperty's casts of the symbol table and error reporter are checked with javaCheckCast,
// so another class throws ClassCastException, as Java's checkcast does.
//
// Identity. handleStartElement compares prefixes, local parts and URIs with XMLSymbols' and NamespaceContext's
// interned constants and with each other by ==: the scanner passes symbols, and the bound URIs are symbols
// (ledger/xerces-identity.json), so === on content agrees. The call scenarios pass every name as {"intern": ...}.
import { registerClass } from "../../../../java/classes.ts";
import { caught, deref, javaCheckCast } from "../../../../java/runtime.ts";
import { XMLErrorReporter } from "./XMLErrorReporter.ts";
import { NamespaceSupport } from "../util/NamespaceSupport.ts";
import { SymbolTable } from "../util/SymbolTable.ts";
import { XMLSymbols } from "../util/XMLSymbols.ts";
import type { Augmentations } from "../xni/Augmentations.ts";
import { NamespaceContext } from "../xni/NamespaceContext.ts";
import { QName } from "../xni/QName.ts";
import type { XMLAttributes } from "../xni/XMLAttributes.ts";
import type { XMLDocumentHandler } from "../xni/XMLDocumentHandler.ts";
import type { XMLLocator } from "../xni/XMLLocator.ts";
import type { XMLResourceIdentifier } from "../xni/XMLResourceIdentifier.ts";
import type { XMLString } from "../xni/XMLString.ts";
import type { XMLComponent } from "../xni/parser/XMLComponent.ts";
import type { XMLComponentManager } from "../xni/parser/XMLComponentManager.ts";
import type { XMLDocumentFilter } from "../xni/parser/XMLDocumentFilter.ts";
import type { XMLDocumentSource } from "../xni/parser/XMLDocumentSource.ts";

const isSymbolTable = (o: unknown): o is SymbolTable => o instanceof SymbolTable;
const isXMLErrorReporter = (o: unknown): o is XMLErrorReporter => o instanceof XMLErrorReporter;

export class XMLNamespaceBinder implements XMLComponent, XMLDocumentFilter {
  static readonly $javaName: string = "org.apache.xerces.impl.XMLNamespaceBinder";
  readonly $xmlComponent = true as const;

  protected static readonly NAMESPACES: string = "http://xml.org/sax/features/namespaces";
  protected static readonly SYMBOL_TABLE: string = "http://apache.org/xml/properties/internal/symbol-table";
  protected static readonly ERROR_REPORTER: string = "http://apache.org/xml/properties/internal/error-reporter";
  // @port java:org.apache.xerces.impl.XMLNamespaceBinder#RECOGNIZED_FEATURES:[Ljava/lang/String;
  private static RECOGNIZED_FEATURES: string[] | null = null;
  // @port java:org.apache.xerces.impl.XMLNamespaceBinder#RECOGNIZED_PROPERTIES:[Ljava/lang/String;
  private static RECOGNIZED_PROPERTIES: string[] | null = null;

  // @port java:org.apache.xerces.impl.XMLNamespaceBinder#fNamespaces:Z
  protected fNamespaces$$XMLNamespaceBinder: boolean = false;
  // @port java:org.apache.xerces.impl.XMLNamespaceBinder#fSymbolTable:Lorg/apache/xerces/util/SymbolTable;
  protected fSymbolTable$$XMLNamespaceBinder: SymbolTable | null = null;
  // @port java:org.apache.xerces.impl.XMLNamespaceBinder#fErrorReporter:Lorg/apache/xerces/impl/XMLErrorReporter;
  protected fErrorReporter$$XMLNamespaceBinder: XMLErrorReporter | null = null;
  // @port java:org.apache.xerces.impl.XMLNamespaceBinder#fDocumentHandler:Lorg/apache/xerces/xni/XMLDocumentHandler;
  protected fDocumentHandler$$XMLNamespaceBinder: XMLDocumentHandler | null = null;
  // @port java:org.apache.xerces.impl.XMLNamespaceBinder#fDocumentSource:Lorg/apache/xerces/xni/parser/XMLDocumentSource;
  protected fDocumentSource$$XMLNamespaceBinder: XMLDocumentSource | null = null;
  // @port java:org.apache.xerces.impl.XMLNamespaceBinder#fNamespaceSupport:Lorg/apache/xerces/util/NamespaceSupport;
  protected fNamespaceSupport$$XMLNamespaceBinder: NamespaceSupport | null = null;
  // @port java:org.apache.xerces.impl.XMLNamespaceBinder#fOnlyPassPrefixMappingEvents:Z
  protected fOnlyPassPrefixMappingEvents: boolean = false;
  // @port java:org.apache.xerces.impl.XMLNamespaceBinder#fNamespaceContext:Lorg/apache/xerces/xni/NamespaceContext;
  private fNamespaceContext: NamespaceContext | null = null;
  // @port java:org.apache.xerces.impl.XMLNamespaceBinder#fAttributeQName:Lorg/apache/xerces/xni/QName;
  private fAttributeQName$$XMLNamespaceBinder: QName | null = null;

  // @port java:org.apache.xerces.impl.XMLNamespaceBinder#<clinit>()V
  static $clinit(): void {
    XMLNamespaceBinder.RECOGNIZED_FEATURES = ["http://xml.org/sax/features/namespaces"];
    XMLNamespaceBinder.RECOGNIZED_PROPERTIES = ["http://apache.org/xml/properties/internal/symbol-table", "http://apache.org/xml/properties/internal/error-reporter"];
  }

  // @port java:org.apache.xerces.impl.XMLNamespaceBinder#<init>()V
  protected init$(): void {
    this.init$O(null);
  }
  static new$(): XMLNamespaceBinder {
    const o = new XMLNamespaceBinder();
    o.init$();
    return o;
  }

  // @port java:org.apache.xerces.impl.XMLNamespaceBinder#<init>(Lorg/apache/xerces/xni/NamespaceContext;)V
  protected init$O(namespaceContext: NamespaceContext | null): void {
    // super(): java.lang.Object; then the field initializers.
    this.fNamespaceSupport$$XMLNamespaceBinder = NamespaceSupport.new$();
    this.fAttributeQName$$XMLNamespaceBinder = QName.new$();
    this.fNamespaceContext = namespaceContext;
  }
  static new$O(namespaceContext: NamespaceContext | null): XMLNamespaceBinder {
    const o = new XMLNamespaceBinder();
    o.init$O(namespaceContext);
    return o;
  }

  // @port java:org.apache.xerces.impl.XMLNamespaceBinder#reset(Lorg/apache/xerces/xni/parser/XMLComponentManager;)V
  reset$O(xMLComponentManager: XMLComponentManager | null): void {
    try {
      this.fNamespaces$$XMLNamespaceBinder = deref(xMLComponentManager).getFeature("http://xml.org/sax/features/namespaces");
    } catch (e) {
      caught(e, "XMLConfigurationException");
      this.fNamespaces$$XMLNamespaceBinder = true;
    }
    this.fSymbolTable$$XMLNamespaceBinder = javaCheckCast(xMLComponentManager!.getProperty("http://apache.org/xml/properties/internal/symbol-table"), isSymbolTable, "org.apache.xerces.util.SymbolTable");
    this.fErrorReporter$$XMLNamespaceBinder = javaCheckCast(xMLComponentManager!.getProperty("http://apache.org/xml/properties/internal/error-reporter"), isXMLErrorReporter, "org.apache.xerces.impl.XMLErrorReporter");
    deref(this.fNamespaceSupport$$XMLNamespaceBinder).reset();
    for (let namespaceContext = this.fNamespaceContext; namespaceContext !== null; namespaceContext = namespaceContext.getParentContext()) {
      const n = namespaceContext.getDeclaredPrefixCount();
      for (let i = 0; i < n; i++) {
        const string = namespaceContext.getDeclaredPrefixAt(i);
        if (this.fNamespaceSupport$$XMLNamespaceBinder!.getURI(string) === null) {
          const string2 = namespaceContext.getURI(string);
          this.fNamespaceSupport$$XMLNamespaceBinder!.declarePrefix(string, string2);
        }
      }
    }
  }

  // @port java:org.apache.xerces.impl.XMLNamespaceBinder#getRecognizedFeatures()[Ljava/lang/String;
  getRecognizedFeatures(): string[] | null {
    return XMLNamespaceBinder.RECOGNIZED_FEATURES!.slice();
  }

  // @port java:org.apache.xerces.impl.XMLNamespaceBinder#setFeature(Ljava/lang/String;Z)V
  setFeature(_string: string | null, _bl: boolean): void {}

  // @port java:org.apache.xerces.impl.XMLNamespaceBinder#getRecognizedProperties()[Ljava/lang/String;
  getRecognizedProperties(): string[] | null {
    return XMLNamespaceBinder.RECOGNIZED_PROPERTIES!.slice();
  }

  // @port java:org.apache.xerces.impl.XMLNamespaceBinder#setProperty(Ljava/lang/String;Ljava/lang/Object;)V
  setProperty(string: string | null, object: unknown): void {
    if (deref(string).startsWith("http://apache.org/xml/properties/")) {
      const string2 = string!.substring("http://apache.org/xml/properties/".length);
      if (string2 === "internal/symbol-table") {
        this.fSymbolTable$$XMLNamespaceBinder = javaCheckCast(object, isSymbolTable, "org.apache.xerces.util.SymbolTable");
      } else if (string2 === "internal/error-reporter") {
        this.fErrorReporter$$XMLNamespaceBinder = javaCheckCast(object, isXMLErrorReporter, "org.apache.xerces.impl.XMLErrorReporter");
      }
    }
  }

  // @port java:org.apache.xerces.impl.XMLNamespaceBinder#setDocumentHandler(Lorg/apache/xerces/xni/XMLDocumentHandler;)V
  setDocumentHandler$XMLDocumentHandler(xMLDocumentHandler: XMLDocumentHandler | null): void {
    this.fDocumentHandler$$XMLNamespaceBinder = xMLDocumentHandler;
  }

  // @port java:org.apache.xerces.impl.XMLNamespaceBinder#setDocumentSource(Lorg/apache/xerces/xni/parser/XMLDocumentSource;)V
  setDocumentSource(xMLDocumentSource: XMLDocumentSource | null): void {
    this.fDocumentSource$$XMLNamespaceBinder = xMLDocumentSource;
  }

  // @port java:org.apache.xerces.impl.XMLNamespaceBinder#startGeneralEntity(Ljava/lang/String;Lorg/apache/xerces/xni/XMLResourceIdentifier;Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  startGeneralEntity(string: string | null, xMLResourceIdentifier: XMLResourceIdentifier | null, string2: string | null, augmentations: Augmentations | null): void {
    if (this.fDocumentHandler$$XMLNamespaceBinder !== null && !this.fOnlyPassPrefixMappingEvents) {
      this.fDocumentHandler$$XMLNamespaceBinder.startGeneralEntity(string, xMLResourceIdentifier, string2, augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.XMLNamespaceBinder#textDecl(Ljava/lang/String;Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  textDecl$SSO(string: string | null, string2: string | null, augmentations: Augmentations | null): void {
    if (this.fDocumentHandler$$XMLNamespaceBinder !== null && !this.fOnlyPassPrefixMappingEvents) {
      this.fDocumentHandler$$XMLNamespaceBinder.textDecl$SSO(string, string2, augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.XMLNamespaceBinder#startDocument(Lorg/apache/xerces/xni/XMLLocator;Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  startDocument(xMLLocator: XMLLocator | null, string: string | null, augmentations: Augmentations | null): void {
    if (this.fDocumentHandler$$XMLNamespaceBinder !== null && !this.fOnlyPassPrefixMappingEvents) {
      this.fDocumentHandler$$XMLNamespaceBinder.startDocument(xMLLocator, string, augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.XMLNamespaceBinder#xmlDecl(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  xmlDecl(string: string | null, string2: string | null, string3: string | null, augmentations: Augmentations | null): void {
    if (this.fDocumentHandler$$XMLNamespaceBinder !== null && !this.fOnlyPassPrefixMappingEvents) {
      this.fDocumentHandler$$XMLNamespaceBinder.xmlDecl(string, string2, string3, augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.XMLNamespaceBinder#doctypeDecl(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  doctypeDecl(string: string | null, string2: string | null, string3: string | null, augmentations: Augmentations | null): void {
    if (this.fDocumentHandler$$XMLNamespaceBinder !== null && !this.fOnlyPassPrefixMappingEvents) {
      this.fDocumentHandler$$XMLNamespaceBinder.doctypeDecl(string, string2, string3, augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.XMLNamespaceBinder#comment(Lorg/apache/xerces/xni/XMLString;Lorg/apache/xerces/xni/Augmentations;)V
  comment(xMLString: XMLString | null, augmentations: Augmentations | null): void {
    if (this.fDocumentHandler$$XMLNamespaceBinder !== null && !this.fOnlyPassPrefixMappingEvents) {
      this.fDocumentHandler$$XMLNamespaceBinder.comment(xMLString, augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.XMLNamespaceBinder#processingInstruction(Ljava/lang/String;Lorg/apache/xerces/xni/XMLString;Lorg/apache/xerces/xni/Augmentations;)V
  processingInstruction(string: string | null, xMLString: XMLString | null, augmentations: Augmentations | null): void {
    if (this.fDocumentHandler$$XMLNamespaceBinder !== null && !this.fOnlyPassPrefixMappingEvents) {
      this.fDocumentHandler$$XMLNamespaceBinder.processingInstruction(string, xMLString, augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.XMLNamespaceBinder#startPrefixMapping(Ljava/lang/String;Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  startPrefixMapping(string: string | null, string2: string | null, augmentations: Augmentations | null): void {
    if (this.fDocumentHandler$$XMLNamespaceBinder !== null) {
      this.fDocumentHandler$$XMLNamespaceBinder.startPrefixMapping(string, string2, augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.XMLNamespaceBinder#startElement(Lorg/apache/xerces/xni/QName;Lorg/apache/xerces/xni/XMLAttributes;Lorg/apache/xerces/xni/Augmentations;)V
  startElement(qName: QName | null, xMLAttributes: XMLAttributes | null, augmentations: Augmentations | null): void {
    if (this.fNamespaces$$XMLNamespaceBinder) {
      this.handleStartElement$OOOZ(qName, xMLAttributes, augmentations, false);
    } else if (this.fDocumentHandler$$XMLNamespaceBinder !== null) {
      this.fDocumentHandler$$XMLNamespaceBinder.startElement(qName, xMLAttributes, augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.XMLNamespaceBinder#emptyElement(Lorg/apache/xerces/xni/QName;Lorg/apache/xerces/xni/XMLAttributes;Lorg/apache/xerces/xni/Augmentations;)V
  emptyElement(qName: QName | null, xMLAttributes: XMLAttributes | null, augmentations: Augmentations | null): void {
    if (this.fNamespaces$$XMLNamespaceBinder) {
      this.handleStartElement$OOOZ(qName, xMLAttributes, augmentations, true);
      this.handleEndElement$OOZ(qName, augmentations, true);
    } else if (this.fDocumentHandler$$XMLNamespaceBinder !== null) {
      this.fDocumentHandler$$XMLNamespaceBinder.emptyElement(qName, xMLAttributes, augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.XMLNamespaceBinder#characters(Lorg/apache/xerces/xni/XMLString;Lorg/apache/xerces/xni/Augmentations;)V
  characters(xMLString: XMLString | null, augmentations: Augmentations | null): void {
    if (this.fDocumentHandler$$XMLNamespaceBinder !== null && !this.fOnlyPassPrefixMappingEvents) {
      this.fDocumentHandler$$XMLNamespaceBinder.characters(xMLString, augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.XMLNamespaceBinder#ignorableWhitespace(Lorg/apache/xerces/xni/XMLString;Lorg/apache/xerces/xni/Augmentations;)V
  ignorableWhitespace(xMLString: XMLString | null, augmentations: Augmentations | null): void {
    if (this.fDocumentHandler$$XMLNamespaceBinder !== null && !this.fOnlyPassPrefixMappingEvents) {
      this.fDocumentHandler$$XMLNamespaceBinder.ignorableWhitespace(xMLString, augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.XMLNamespaceBinder#endElement(Lorg/apache/xerces/xni/QName;Lorg/apache/xerces/xni/Augmentations;)V
  endElement(qName: QName | null, augmentations: Augmentations | null): void {
    if (this.fNamespaces$$XMLNamespaceBinder) {
      this.handleEndElement$OOZ(qName, augmentations, false);
    } else if (this.fDocumentHandler$$XMLNamespaceBinder !== null) {
      this.fDocumentHandler$$XMLNamespaceBinder.endElement(qName, augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.XMLNamespaceBinder#endPrefixMapping(Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  endPrefixMapping(string: string | null, augmentations: Augmentations | null): void {
    if (this.fDocumentHandler$$XMLNamespaceBinder !== null) {
      this.fDocumentHandler$$XMLNamespaceBinder.endPrefixMapping(string, augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.XMLNamespaceBinder#startCDATA(Lorg/apache/xerces/xni/Augmentations;)V
  startCDATA(augmentations: Augmentations | null): void {
    if (this.fDocumentHandler$$XMLNamespaceBinder !== null && !this.fOnlyPassPrefixMappingEvents) {
      this.fDocumentHandler$$XMLNamespaceBinder.startCDATA(augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.XMLNamespaceBinder#endCDATA(Lorg/apache/xerces/xni/Augmentations;)V
  endCDATA(augmentations: Augmentations | null): void {
    if (this.fDocumentHandler$$XMLNamespaceBinder !== null && !this.fOnlyPassPrefixMappingEvents) {
      this.fDocumentHandler$$XMLNamespaceBinder.endCDATA(augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.XMLNamespaceBinder#endDocument(Lorg/apache/xerces/xni/Augmentations;)V
  endDocument(augmentations: Augmentations | null): void {
    if (this.fDocumentHandler$$XMLNamespaceBinder !== null && !this.fOnlyPassPrefixMappingEvents) {
      this.fDocumentHandler$$XMLNamespaceBinder.endDocument(augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.XMLNamespaceBinder#endGeneralEntity(Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  endGeneralEntity(string: string | null, augmentations: Augmentations | null): void {
    if (this.fDocumentHandler$$XMLNamespaceBinder !== null && !this.fOnlyPassPrefixMappingEvents) {
      this.fDocumentHandler$$XMLNamespaceBinder.endGeneralEntity(string, augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.XMLNamespaceBinder#handleStartElement(Lorg/apache/xerces/xni/QName;Lorg/apache/xerces/xni/XMLAttributes;Lorg/apache/xerces/xni/Augmentations;Z)V
  protected handleStartElement$OOOZ(qName: QName | null, xMLAttributes: XMLAttributes | null, augmentations: Augmentations | null, bl: boolean): void {
    deref(this.fNamespaceSupport$$XMLNamespaceBinder).pushContext();
    if (deref(qName).prefix === XMLSymbols.PREFIX_XMLNS) {
      deref(this.fErrorReporter$$XMLNamespaceBinder).reportError$SSAOH("http://www.w3.org/TR/1999/REC-xml-names-19990114", "ElementXMLNSPrefix", [qName!.rawname], 2);
    }
    const n = deref(xMLAttributes).getLength();
    for (let i = 0; i < n; i++) {
      const string = xMLAttributes!.getLocalName(i);
      let string2 = xMLAttributes!.getPrefix(i);
      if (string2 === XMLSymbols.PREFIX_XMLNS || (string2 === XMLSymbols.EMPTY_STRING && string === XMLSymbols.PREFIX_XMLNS)) {
        const string3 = deref(this.fSymbolTable$$XMLNamespaceBinder).addSymbol$S(xMLAttributes!.getValue$I(i));
        if (string2 === XMLSymbols.PREFIX_XMLNS && string === XMLSymbols.PREFIX_XMLNS) {
          deref(this.fErrorReporter$$XMLNamespaceBinder).reportError$SSAOH("http://www.w3.org/TR/1999/REC-xml-names-19990114", "CantBindXMLNS", [xMLAttributes!.getQName(i)], 2);
        }
        if (string3 === NamespaceContext.XMLNS_URI) {
          deref(this.fErrorReporter$$XMLNamespaceBinder).reportError$SSAOH("http://www.w3.org/TR/1999/REC-xml-names-19990114", "CantBindXMLNS", [xMLAttributes!.getQName(i)], 2);
        }
        if (string === XMLSymbols.PREFIX_XML) {
          if (string3 !== NamespaceContext.XML_URI) {
            deref(this.fErrorReporter$$XMLNamespaceBinder).reportError$SSAOH("http://www.w3.org/TR/1999/REC-xml-names-19990114", "CantBindXML", [xMLAttributes!.getQName(i)], 2);
          }
        } else if (string3 === NamespaceContext.XML_URI) {
          deref(this.fErrorReporter$$XMLNamespaceBinder).reportError$SSAOH("http://www.w3.org/TR/1999/REC-xml-names-19990114", "CantBindXML", [xMLAttributes!.getQName(i)], 2);
        }
        string2 = string !== XMLSymbols.PREFIX_XMLNS ? string : XMLSymbols.EMPTY_STRING;
        if (string3 === XMLSymbols.EMPTY_STRING && string !== XMLSymbols.PREFIX_XMLNS) {
          deref(this.fErrorReporter$$XMLNamespaceBinder).reportError$SSAOH("http://www.w3.org/TR/1999/REC-xml-names-19990114", "EmptyPrefixedAttName", [xMLAttributes!.getQName(i)], 2);
        } else {
          this.fNamespaceSupport$$XMLNamespaceBinder!.declarePrefix(string2, deref(string3).length !== 0 ? string3 : null);
          if (this.fDocumentHandler$$XMLNamespaceBinder !== null) {
            this.fDocumentHandler$$XMLNamespaceBinder.startPrefixMapping(string2, string3, augmentations);
          }
        }
      }
    }
    const string4 = qName!.prefix !== null ? qName!.prefix : XMLSymbols.EMPTY_STRING;
    qName!.uri = this.fNamespaceSupport$$XMLNamespaceBinder!.getURI(string4);
    if (qName!.prefix === null && qName!.uri !== null) {
      qName!.prefix = XMLSymbols.EMPTY_STRING;
    }
    if (qName!.prefix !== null && qName!.uri === null) {
      deref(this.fErrorReporter$$XMLNamespaceBinder).reportError$SSAOH("http://www.w3.org/TR/1999/REC-xml-names-19990114", "ElementPrefixUnbound", [qName!.prefix, qName!.rawname], 2);
    }
    for (let i = 0; i < n; i++) {
      xMLAttributes!.getName$IO(i, this.fAttributeQName$$XMLNamespaceBinder);
      const string5 = deref(this.fAttributeQName$$XMLNamespaceBinder).prefix !== null ? this.fAttributeQName$$XMLNamespaceBinder!.prefix : XMLSymbols.EMPTY_STRING;
      const string6 = this.fAttributeQName$$XMLNamespaceBinder!.rawname;
      if (string6 === XMLSymbols.PREFIX_XMLNS) {
        this.fAttributeQName$$XMLNamespaceBinder!.uri = this.fNamespaceSupport$$XMLNamespaceBinder!.getURI(XMLSymbols.PREFIX_XMLNS);
        xMLAttributes!.setName(i, this.fAttributeQName$$XMLNamespaceBinder);
      } else if (string5 !== XMLSymbols.EMPTY_STRING) {
        this.fAttributeQName$$XMLNamespaceBinder!.uri = this.fNamespaceSupport$$XMLNamespaceBinder!.getURI(string5);
        if (this.fAttributeQName$$XMLNamespaceBinder!.uri === null) {
          deref(this.fErrorReporter$$XMLNamespaceBinder).reportError$SSAOH("http://www.w3.org/TR/1999/REC-xml-names-19990114", "AttributePrefixUnbound", [string5, string6], 2);
        }
        xMLAttributes!.setName(i, this.fAttributeQName$$XMLNamespaceBinder);
      }
    }
    const n2 = xMLAttributes!.getLength();
    for (let i = 0; i < n2 - 1; i++) {
      const string7 = xMLAttributes!.getLocalName(i);
      const string8 = xMLAttributes!.getURI(i);
      for (let j = i + 1; j < n2; j++) {
        const string9 = xMLAttributes!.getLocalName(j);
        const string10 = xMLAttributes!.getURI(j);
        if (string7 === string9 && string8 === string10) {
          deref(this.fErrorReporter$$XMLNamespaceBinder).reportError$SSAOH("http://www.w3.org/TR/1999/REC-xml-names-19990114", "AttributeNSNotUnique", [qName!.rawname, string7, string8], 2);
        }
      }
    }
    if (this.fDocumentHandler$$XMLNamespaceBinder !== null && !this.fOnlyPassPrefixMappingEvents) {
      if (bl) {
        this.fDocumentHandler$$XMLNamespaceBinder.emptyElement(qName, xMLAttributes, augmentations);
      } else {
        this.fDocumentHandler$$XMLNamespaceBinder.startElement(qName, xMLAttributes, augmentations);
      }
    }
  }

  // @port java:org.apache.xerces.impl.XMLNamespaceBinder#handleEndElement(Lorg/apache/xerces/xni/QName;Lorg/apache/xerces/xni/Augmentations;Z)V
  protected handleEndElement$OOZ(qName: QName | null, augmentations: Augmentations | null, bl: boolean): void {
    const string = deref(qName).prefix !== null ? qName!.prefix : XMLSymbols.EMPTY_STRING;
    qName!.uri = deref(this.fNamespaceSupport$$XMLNamespaceBinder).getURI(string);
    if (qName!.uri !== null) {
      qName!.prefix = string;
    }
    if (this.fDocumentHandler$$XMLNamespaceBinder !== null && !this.fOnlyPassPrefixMappingEvents && !bl) {
      this.fDocumentHandler$$XMLNamespaceBinder.endElement(qName, augmentations);
    }
    if (this.fDocumentHandler$$XMLNamespaceBinder !== null) {
      const n = this.fNamespaceSupport$$XMLNamespaceBinder!.getDeclaredPrefixCount();
      for (let i = n - 1; i >= 0; i--) {
        const string2 = this.fNamespaceSupport$$XMLNamespaceBinder!.getDeclaredPrefixAt(i);
        this.fDocumentHandler$$XMLNamespaceBinder.endPrefixMapping(string2, augmentations);
      }
    }
    this.fNamespaceSupport$$XMLNamespaceBinder!.popContext();
  }
}

registerClass(XMLNamespaceBinder);
