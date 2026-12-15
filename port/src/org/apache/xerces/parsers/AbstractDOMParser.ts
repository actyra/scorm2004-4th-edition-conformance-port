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
// Translated from port/decompiled/vineflower/xercesImpl/org/apache/xerces/parsers/AbstractDOMParser.java.
//
// @port java:org.apache.xerces.parsers.AbstractDOMParser
//
// The parser's events as a document. With deferred nodes, as the suite leaves it, they fill the tables of a
// DeferredDocumentImpl, whose nodes are made when they are first asked for; without, each event makes its node. The
// document's class is DocumentImpl or one named by a property, and only DocumentImpl can be deferred. The first
// reference to an entity leaves a copy of its content under the entity's declaration.
//
// The casts to the schema validator's interfaces (AttributePSVI, ElementPSVI, XSSimpleType) are not checked: only
// Xerces's schema validator puts an item under those names, and it puts those types (translation-conventions.md
// section 4, C35). Nothing in the suite sets fDOMFilter, the filter of a DOM Level 3 builder, or makes a document
// that is no CoreDocumentImpl; those branches are translated and tested with the fields set directly.
//
// Kept as the original has them:
// - xmlDecl compares the standalone value with "true", where XML and the scanner say "yes", so a document never
//   says it is standalone.
// - The internal subset is written again from the declarations, not copied: each attribute gets an ATTLIST of its own,
//   comments and processing instructions lose their line ends, and a parameter entity's declarations are written
//   where it is referenced.
// - fDeferredEntityDecl starts at 0, the document's own place in the tables, and not at -1 as after each entity.
// - Of two declarations of one attribute, the document type's element definition keeps the first if the document is
//   deferred and the last if it is built at once. XML says the first.
// - A filter that rejects an element stops rejecting at the first end tag of that name, which may be a child's; and a
//   CDATA section it rejects stays the current one, so the next section's text is added to it and that section's end
//   is a NullPointerException.
//
import { instanceTest, registerClass } from "../../../../java/classes.ts";
import { JavaStringBuffer } from "../../../../java/StringBuffer.ts";
import { JavaClass, type JavaClassObject } from "../../../../java/Thread.ts";
import { readChar } from "../../../../java/chars.ts";
import { isW3CDocument, isW3CElement, isW3CText, type W3CAttr, type W3CCDATASection, type W3CDOMBuilderFilter, type W3CDocument, type W3CDocumentType, type W3CElement, type W3CNode } from "../../../../java/dom.ts";
import { JavaException, JavaStack, at, caught, deref, isJava, javaCheckCast, javaEquals, javaSubstring, throwJava } from "../../../../java/runtime.ts";
import type { AttrImpl } from "../dom/AttrImpl.ts";
import type { CoreDocumentImpl } from "../dom/CoreDocumentImpl.ts";
import { DeferredDocumentImpl } from "../dom/DeferredDocumentImpl.ts";
import { DocumentImpl } from "../dom/DocumentImpl.ts";
import type { DocumentTypeImpl } from "../dom/DocumentTypeImpl.ts";
import type { ElementDefinitionImpl } from "../dom/ElementDefinitionImpl.ts";
import type { ElementImpl } from "../dom/ElementImpl.ts";
import type { EntityImpl } from "../dom/EntityImpl.ts";
import type { EntityReferenceImpl } from "../dom/EntityReferenceImpl.ts";
import type { NodeImpl } from "../dom/NodeImpl.ts";
import type { NotationImpl } from "../dom/NotationImpl.ts";
import type { PSVIAttrNSImpl } from "../dom/PSVIAttrNSImpl.ts";
import type { PSVIElementNSImpl } from "../dom/PSVIElementNSImpl.ts";
import type { ProcessingInstructionImpl } from "../dom/ProcessingInstructionImpl.ts";
import type { TextImpl } from "../dom/TextImpl.ts";
import "../dom/PSVIDocumentImpl.ts";
import type { XSSimpleType } from "../impl/dv/XSSimpleType.ts";
import type { Augmentations } from "../xni/Augmentations.ts";
import { NamespaceContext } from "../xni/NamespaceContext.ts";
import { QName } from "../xni/QName.ts";
import type { XMLAttributes } from "../xni/XMLAttributes.ts";
import type { XMLLocator } from "../xni/XMLLocator.ts";
import type { XMLResourceIdentifier } from "../xni/XMLResourceIdentifier.ts";
import type { XMLString } from "../xni/XMLString.ts";
import type { XMLParserConfiguration } from "../xni/parser/XMLParserConfiguration.ts";
import type { AttributePSVI } from "../xni/psvi/AttributePSVI.ts";
import type { ElementPSVI } from "../xni/psvi/ElementPSVI.ts";
import { AbstractXMLDocumentParser } from "./AbstractXMLDocumentParser.ts";

const isAttrImpl = instanceTest<AttrImpl>("org.apache.xerces.dom.AttrImpl");
const isCoreDocumentImpl = instanceTest<CoreDocumentImpl>("org.apache.xerces.dom.CoreDocumentImpl");
const isDocumentTypeImpl = instanceTest<DocumentTypeImpl>("org.apache.xerces.dom.DocumentTypeImpl");
const isElementDefinitionImpl = instanceTest<ElementDefinitionImpl>("org.apache.xerces.dom.ElementDefinitionImpl");
const isElementImpl = instanceTest<ElementImpl>("org.apache.xerces.dom.ElementImpl");
const isEntityImpl = instanceTest<EntityImpl>("org.apache.xerces.dom.EntityImpl");
const isEntityReferenceImpl = instanceTest<EntityReferenceImpl>("org.apache.xerces.dom.EntityReferenceImpl");
const isNodeImpl = instanceTest<NodeImpl>("org.apache.xerces.dom.NodeImpl");
const isNotationImpl = instanceTest<NotationImpl>("org.apache.xerces.dom.NotationImpl");
const isPSVIAttrNSImpl = instanceTest<PSVIAttrNSImpl>("org.apache.xerces.dom.PSVIAttrNSImpl");
const isPSVIElementNSImpl = instanceTest<PSVIElementNSImpl>("org.apache.xerces.dom.PSVIElementNSImpl");
const isProcessingInstructionImpl = instanceTest<ProcessingInstructionImpl>("org.apache.xerces.dom.ProcessingInstructionImpl");
const isTextImpl = instanceTest<TextImpl>("org.apache.xerces.dom.TextImpl");
const isString = (o: unknown): o is string => typeof o === "string";

export class AbstractDOMParser extends AbstractXMLDocumentParser {
  static override readonly $javaName: string = "org.apache.xerces.parsers.AbstractDOMParser";

  // @port java:org.apache.xerces.parsers.AbstractDOMParser#RECOGNIZED_FEATURES:[Ljava/lang/String;
  private static RECOGNIZED_FEATURES: (string | null)[] | null = null;
  // @port java:org.apache.xerces.parsers.AbstractDOMParser#RECOGNIZED_PROPERTIES:[Ljava/lang/String;
  // Private in Java, where each class of the line has its own; TypeScript refuses that of a private static.
  protected static override RECOGNIZED_PROPERTIES: (string | null)[] | null = null;
  // @port java:org.apache.xerces.parsers.AbstractDOMParser#fInDTD:Z
  protected fInDTD$$AbstractDOMParser: boolean = false;
  // @port java:org.apache.xerces.parsers.AbstractDOMParser#fCreateEntityRefNodes:Z
  protected fCreateEntityRefNodes: boolean = false;
  // @port java:org.apache.xerces.parsers.AbstractDOMParser#fIncludeIgnorableWhitespace:Z
  protected fIncludeIgnorableWhitespace: boolean = false;
  // @port java:org.apache.xerces.parsers.AbstractDOMParser#fIncludeComments:Z
  protected fIncludeComments: boolean = false;
  // @port java:org.apache.xerces.parsers.AbstractDOMParser#fCreateCDATANodes:Z
  protected fCreateCDATANodes: boolean = false;
  // @port java:org.apache.xerces.parsers.AbstractDOMParser#fNormalizeData:Z
  protected fNormalizeData$$AbstractDOMParser: boolean = false;
  // @port java:org.apache.xerces.parsers.AbstractDOMParser#fDocument:Lorg/w3c/dom/Document;
  protected fDocument: W3CDocument | null = null;
  // @port java:org.apache.xerces.parsers.AbstractDOMParser#fDocumentImpl:Lorg/apache/xerces/dom/CoreDocumentImpl;
  protected fDocumentImpl$$AbstractDOMParser: CoreDocumentImpl | null = null;
  // @port java:org.apache.xerces.parsers.AbstractDOMParser#fStorePSVI:Z
  protected fStorePSVI: boolean = false;
  // @port java:org.apache.xerces.parsers.AbstractDOMParser#fDocumentClassName:Ljava/lang/String;
  protected fDocumentClassName: string | null = null;
  // @port java:org.apache.xerces.parsers.AbstractDOMParser#fDocumentType:Lorg/w3c/dom/DocumentType;
  protected fDocumentType: W3CDocumentType | null = null;
  // @port java:org.apache.xerces.parsers.AbstractDOMParser#fCurrentNode:Lorg/w3c/dom/Node;
  protected fCurrentNode: W3CNode | null = null;
  // @port java:org.apache.xerces.parsers.AbstractDOMParser#fCurrentCDATASection:Lorg/w3c/dom/CDATASection;
  protected fCurrentCDATASection: W3CCDATASection | null = null;
  // @port java:org.apache.xerces.parsers.AbstractDOMParser#fCurrentEntityDecl:Lorg/apache/xerces/dom/EntityImpl;
  protected fCurrentEntityDecl: EntityImpl | null = null;
  // @port java:org.apache.xerces.parsers.AbstractDOMParser#fDeferredEntityDecl:I
  protected fDeferredEntityDecl: number = 0;
  // @port java:org.apache.xerces.parsers.AbstractDOMParser#fStringBuffer:Ljava/lang/StringBuffer;
  protected fStringBuffer$$AbstractDOMParser: JavaStringBuffer | null = null;
  // @port java:org.apache.xerces.parsers.AbstractDOMParser#fInternalSubset:Ljava/lang/StringBuffer;
  protected fInternalSubset: JavaStringBuffer | null = null;
  // @port java:org.apache.xerces.parsers.AbstractDOMParser#fDeferNodeExpansion:Z
  protected fDeferNodeExpansion: boolean = false;
  // @port java:org.apache.xerces.parsers.AbstractDOMParser#fNamespaceAware:Z
  protected fNamespaceAware: boolean = false;
  // @port java:org.apache.xerces.parsers.AbstractDOMParser#fDeferredDocumentImpl:Lorg/apache/xerces/dom/DeferredDocumentImpl;
  protected fDeferredDocumentImpl: DeferredDocumentImpl | null = null;
  // @port java:org.apache.xerces.parsers.AbstractDOMParser#fDocumentIndex:I
  protected fDocumentIndex: number = 0;
  // @port java:org.apache.xerces.parsers.AbstractDOMParser#fDocumentTypeIndex:I
  protected fDocumentTypeIndex: number = 0;
  // @port java:org.apache.xerces.parsers.AbstractDOMParser#fCurrentNodeIndex:I
  protected fCurrentNodeIndex: number = 0;
  // @port java:org.apache.xerces.parsers.AbstractDOMParser#fCurrentCDATASectionIndex:I
  protected fCurrentCDATASectionIndex: number = 0;
  // @port java:org.apache.xerces.parsers.AbstractDOMParser#fInDTDExternalSubset:Z
  protected fInDTDExternalSubset: boolean = false;
  // @port java:org.apache.xerces.parsers.AbstractDOMParser#fInDocument:Z
  protected fInDocument: boolean = false;
  // @port java:org.apache.xerces.parsers.AbstractDOMParser#fInCDATASection:Z
  protected fInCDATASection$$AbstractDOMParser: boolean = false;
  // @port java:org.apache.xerces.parsers.AbstractDOMParser#fFirstChunk:Z
  protected fFirstChunk$$AbstractDOMParser: boolean = false;
  // @port java:org.apache.xerces.parsers.AbstractDOMParser#fFilterReject:Z
  protected fFilterReject: boolean = false;
  // @port java:org.apache.xerces.parsers.AbstractDOMParser#fBaseURIStack:Ljava/util/Stack;
  protected fBaseURIStack: JavaStack<unknown> | null = null;
  // @port java:org.apache.xerces.parsers.AbstractDOMParser#fRejectedElement:Lorg/apache/xerces/xni/QName;
  protected fRejectedElement: QName | null = null;
  // @port java:org.apache.xerces.parsers.AbstractDOMParser#fSkippedElemStack:Ljava/util/Stack;
  protected fSkippedElemStack: JavaStack<unknown> | null = null;
  // @port java:org.apache.xerces.parsers.AbstractDOMParser#fAttrQName:Lorg/apache/xerces/xni/QName;
  private fAttrQName: QName | null = null;
  // @port java:org.apache.xerces.parsers.AbstractDOMParser#fDOMFilter:Lorg/w3c/dom/ls/DOMBuilderFilter;
  protected fDOMFilter: W3CDOMBuilderFilter | null = null;
  // @port java:org.apache.xerces.parsers.AbstractDOMParser#class$org$w3c$dom$Document:Ljava/lang/Class;
  static class$org$w3c$dom$Document: JavaClassObject | null = null;

  // @port java:org.apache.xerces.parsers.AbstractDOMParser#<clinit>()V
  static override $clinit(): void {
    AbstractDOMParser.RECOGNIZED_FEATURES = ["http://xml.org/sax/features/namespaces", "http://apache.org/xml/features/dom/create-entity-ref-nodes", "http://apache.org/xml/features/include-comments", "http://apache.org/xml/features/create-cdata-nodes", "http://apache.org/xml/features/dom/include-ignorable-whitespace", "http://apache.org/xml/features/dom/defer-node-expansion", "http://apache.org/xml/features/validation/schema/normalized-value"];
    AbstractDOMParser.RECOGNIZED_PROPERTIES = ["http://apache.org/xml/properties/dom/document-class-name", "http://apache.org/xml/properties/dom/current-element-node"];
  }

  // @port java:org.apache.xerces.parsers.AbstractDOMParser#<init>(Lorg/apache/xerces/xni/parser/XMLParserConfiguration;)V
  protected override init$O(var1: XMLParserConfiguration | null): void {
    super.init$O(var1);
    this.fNormalizeData$$AbstractDOMParser = true;
    this.fStringBuffer$$AbstractDOMParser = JavaStringBuffer.new$I(50);
    this.fFirstChunk$$AbstractDOMParser = false;
    this.fFilterReject = false;
    this.fBaseURIStack = JavaStack.new$();
    this.fRejectedElement = QName.new$();
    this.fSkippedElemStack = null;
    this.fAttrQName = QName.new$();
    this.fDOMFilter = null;
    this.fConfiguration!.addRecognizedFeatures(AbstractDOMParser.RECOGNIZED_FEATURES);
    this.fConfiguration!.setFeature("http://apache.org/xml/features/dom/create-entity-ref-nodes", true);
    this.fConfiguration!.setFeature("http://apache.org/xml/features/dom/include-ignorable-whitespace", true);
    this.fConfiguration!.setFeature("http://apache.org/xml/features/dom/defer-node-expansion", true);
    this.fConfiguration!.setFeature("http://apache.org/xml/features/include-comments", true);
    this.fConfiguration!.setFeature("http://apache.org/xml/features/create-cdata-nodes", true);
    this.fConfiguration!.addRecognizedProperties(AbstractDOMParser.RECOGNIZED_PROPERTIES);
    this.fConfiguration!.setProperty("http://apache.org/xml/properties/dom/document-class-name", "org.apache.xerces.dom.DocumentImpl");
  }
  static new$O(var1: XMLParserConfiguration | null): AbstractDOMParser {
    const o = new AbstractDOMParser();
    o.init$O(var1);
    return o;
  }

  // @port java:org.apache.xerces.parsers.AbstractDOMParser#class$(Ljava/lang/String;)Ljava/lang/Class;
  static class$(var0: string): JavaClassObject {
    try {
      return JavaClass.forName(var0);
      // Dead in the original: javac passes org.w3c.dom.Document, which is always there.
      /* node:coverage ignore next */
    } catch ($e) { const var2 = caught($e, "ClassNotFoundException"); throw new JavaException("NoClassDefFoundError", var2.getMessage()); }
  }

  // @port java:org.apache.xerces.parsers.AbstractDOMParser#setDocumentClassName(Ljava/lang/String;)V
  protected setDocumentClassName(var1: string | null): void {
    if (var1 === null) {
      var1 = "org.apache.xerces.dom.DocumentImpl";
    }
    try {
      const var2 = JavaClass.forName(var1);
      if (!(AbstractDOMParser.class$org$w3c$dom$Document === null ? (AbstractDOMParser.class$org$w3c$dom$Document = AbstractDOMParser.class$("org.w3c.dom.Document")) : AbstractDOMParser.class$org$w3c$dom$Document).isAssignableFrom(var2)) {
        throwJava("IllegalArgumentException", "PAR002 Class, \"" + var1 + "\", is not of type org.w3c.dom.Document.\n" + var1);
      }
    } catch ($e) {
      caught($e, "ClassNotFoundException");
      throwJava("IllegalArgumentException", "PAR003 Class, \"" + var1 + "\", not found.\n" + var1);
    }
    this.fDocumentClassName = var1;
    if (!(deref(var1) === "org.apache.xerces.dom.DocumentImpl")) {
      this.fDeferNodeExpansion = false;
    }
  }

  // @port java:org.apache.xerces.parsers.AbstractDOMParser#getDocument()Lorg/w3c/dom/Document;
  getDocument(): W3CDocument | null {
    return this.fDocument;
  }

  // @port java:org.apache.xerces.parsers.AbstractDOMParser#reset()V
  override reset$(): void {
    super.reset$();
    this.fCreateEntityRefNodes = this.fConfiguration!.getFeature("http://apache.org/xml/features/dom/create-entity-ref-nodes");
    this.fIncludeIgnorableWhitespace = this.fConfiguration!.getFeature("http://apache.org/xml/features/dom/include-ignorable-whitespace");
    this.fDeferNodeExpansion = this.fConfiguration!.getFeature("http://apache.org/xml/features/dom/defer-node-expansion");
    this.fNamespaceAware = this.fConfiguration!.getFeature("http://xml.org/sax/features/namespaces");
    this.fIncludeComments = this.fConfiguration!.getFeature("http://apache.org/xml/features/include-comments");
    this.fCreateCDATANodes = this.fConfiguration!.getFeature("http://apache.org/xml/features/create-cdata-nodes");
    try {
      this.fNormalizeData$$AbstractDOMParser = this.fConfiguration!.getFeature("http://apache.org/xml/features/validation/schema/normalized-value");
      // Dead in the original: the constructor makes the feature recognized, so getFeature never refuses it.
      /* node:coverage ignore next */
    } catch ($e) { caught($e, "XMLConfigurationException"); this.fNormalizeData$$AbstractDOMParser = false; }
    this.setDocumentClassName(javaCheckCast(this.fConfiguration!.getProperty("http://apache.org/xml/properties/dom/document-class-name"), isString, "java.lang.String"));
    this.fDocument = null;
    this.fDocumentImpl$$AbstractDOMParser = null;
    this.fStorePSVI = false;
    this.fDocumentType = null;
    this.fDocumentTypeIndex = -1;
    this.fDeferredDocumentImpl = null;
    this.fCurrentNode = null;
    this.fStringBuffer$$AbstractDOMParser!.setLength(0);
    this.fInDocument = false;
    this.fInDTD$$AbstractDOMParser = false;
    this.fInDTDExternalSubset = false;
    this.fInCDATASection$$AbstractDOMParser = false;
    this.fFirstChunk$$AbstractDOMParser = false;
    this.fCurrentCDATASection = null;
    this.fCurrentCDATASectionIndex = -1;
    this.fBaseURIStack!.removeAllElements();
  }

  // @port java:org.apache.xerces.parsers.AbstractDOMParser#startGeneralEntity(Ljava/lang/String;Lorg/apache/xerces/xni/XMLResourceIdentifier;Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  startGeneralEntity(var1: string | null, var2: XMLResourceIdentifier | null, var3: string | null, var4: Augmentations | null): void {
    if (!this.fDeferNodeExpansion) {
      if (this.fFilterReject) {
        return;
      }
      this.setCharacterData(true);
      const var5 = this.fDocument!.createEntityReference(var1);
      if (this.fDocumentImpl$$AbstractDOMParser !== null) {
        const var6 = javaCheckCast(var5, isEntityReferenceImpl, "org.apache.xerces.dom.EntityReferenceImpl");
        var6!.setBaseURI(var2!.getExpandedSystemId());
        if (this.fDocumentType !== null) {
          const var7 = this.fDocumentType!.getEntities();
          this.fCurrentEntityDecl = javaCheckCast(var7!.getNamedItem(var1), isEntityImpl, "org.apache.xerces.dom.EntityImpl");
          if (this.fCurrentEntityDecl !== null) {
            this.fCurrentEntityDecl!.setActualEncoding$S(var3);
          }
        }
        var6!.needsSyncChildren$Z(false);
      }
      this.fCurrentNode!.appendChild(var5);
      this.fCurrentNode = var5;
    } else {
      const var9 = this.fDeferredDocumentImpl!.createDeferredEntityReference(var1, var2!.getExpandedSystemId());
      if (this.fDocumentTypeIndex !== -1) {
        for (let var10: number = this.fDeferredDocumentImpl!.getLastChild$IZ(this.fDocumentTypeIndex, false); var10 !== -1; var10 = this.fDeferredDocumentImpl!.getRealPrevSibling$IZ(var10, false)) {
          const var11 = this.fDeferredDocumentImpl!.getNodeType$IZ(var10, false);
          if (var11 === 6) {
            const var8 = this.fDeferredDocumentImpl!.getNodeName$IZ(var10, false);
            if (deref(var8) === var1) {
              this.fDeferredEntityDecl = var10;
              this.fDeferredDocumentImpl!.setActualEncoding$IS(var10, var3);
              break;
            }
          }
        }
      }
      this.fDeferredDocumentImpl!.appendChild$II(this.fCurrentNodeIndex, var9);
      this.fCurrentNodeIndex = var9;
    }
  }

  // @port java:org.apache.xerces.parsers.AbstractDOMParser#textDecl(Ljava/lang/String;Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  override textDecl$SSO(var1: string | null, var2: string | null, var3: Augmentations | null): void {
    if (!this.fDeferNodeExpansion) {
      if (this.fCurrentEntityDecl !== null && !this.fFilterReject) {
        this.fCurrentEntityDecl!.setEncoding(var2);
        this.fCurrentEntityDecl!.setVersion(var1);
      }
    } else if (this.fDeferredEntityDecl !== -1) {
      this.fDeferredDocumentImpl!.setEntityInfo(this.fDeferredEntityDecl, var1, var2);
    }
  }

  // @port java:org.apache.xerces.parsers.AbstractDOMParser#comment(Lorg/apache/xerces/xni/XMLString;Lorg/apache/xerces/xni/Augmentations;)V
  comment(var1: XMLString | null, var2: Augmentations | null): void {
    if (this.fInDTD$$AbstractDOMParser) {
      if (this.fInternalSubset !== null && !this.fInDTDExternalSubset) {
        this.fInternalSubset!.append("<!-- ");
        this.fInternalSubset!.append(var1!.toString());
        this.fInternalSubset!.append(" -->");
      }
    } else if (this.fIncludeComments && !this.fFilterReject) {
      if (!this.fDeferNodeExpansion) {
        const var3 = this.fDocument!.createComment(var1!.toString());
        this.setCharacterData(false);
        this.fCurrentNode!.appendChild(var3);
        if (this.fDOMFilter !== null && (this.fDOMFilter!.getWhatToShow() & 128) !== 0) {
          const var4 = this.fDOMFilter!.acceptNode(var3);
          switch (var4) {
            case 2:
            case 3:
              this.fCurrentNode!.removeChild(var3);
              this.fFirstChunk$$AbstractDOMParser = true;
              return;
            case 4:
              throwJava("RuntimeException", "The normal processing of the document was interrupted.");
          }
        }
      } else {
        const var5 = this.fDeferredDocumentImpl!.createDeferredComment(var1!.toString());
        this.fDeferredDocumentImpl!.appendChild$II(this.fCurrentNodeIndex, var5);
      }
    }
  }

  // @port java:org.apache.xerces.parsers.AbstractDOMParser#processingInstruction(Ljava/lang/String;Lorg/apache/xerces/xni/XMLString;Lorg/apache/xerces/xni/Augmentations;)V
  processingInstruction(var1: string | null, var2: XMLString | null, var3: Augmentations | null): void {
    if (this.fInDTD$$AbstractDOMParser) {
      if (this.fInternalSubset !== null && !this.fInDTDExternalSubset) {
        this.fInternalSubset!.append("<?");
        this.fInternalSubset!.append(deref(var1));
        this.fInternalSubset!.appendChar(0x20);
        this.fInternalSubset!.append(var2!.toString());
        this.fInternalSubset!.append("?>");
      }
    } else {
      if (!this.fDeferNodeExpansion) {
        if (this.fFilterReject) {
          return;
        }
        const var4 = this.fDocument!.createProcessingInstruction(var1, var2!.toString());
        this.setCharacterData(false);
        this.fCurrentNode!.appendChild(var4);
        if (this.fDOMFilter !== null && (this.fDOMFilter!.getWhatToShow() & 64) !== 0) {
          const var5 = this.fDOMFilter!.acceptNode(var4);
          switch (var5) {
            case 2:
            case 3:
              this.fCurrentNode!.removeChild(var4);
              this.fFirstChunk$$AbstractDOMParser = true;
              return;
            case 4:
              throwJava("RuntimeException", "The normal processing of the document was interrupted.");
          }
        }
      } else {
        const var6 = this.fDeferredDocumentImpl!.createDeferredProcessingInstruction(var1, var2!.toString());
        this.fDeferredDocumentImpl!.appendChild$II(this.fCurrentNodeIndex, var6);
      }
    }
  }

  // @port java:org.apache.xerces.parsers.AbstractDOMParser#startDocument(Lorg/apache/xerces/xni/XMLLocator;Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  startDocument(var1: XMLLocator | null, var2: string | null, var3: Augmentations | null): void {
    this.fInDocument = true;
    if (!this.fDeferNodeExpansion) {
      if (deref(this.fDocumentClassName) === "org.apache.xerces.dom.DocumentImpl") {
        this.fDocument = DocumentImpl.new$();
        this.fDocumentImpl$$AbstractDOMParser = javaCheckCast(this.fDocument, isCoreDocumentImpl, "org.apache.xerces.dom.CoreDocumentImpl");
        this.fDocumentImpl$$AbstractDOMParser!.setStrictErrorChecking(false);
        this.fDocumentImpl$$AbstractDOMParser!.setActualEncoding$S(var2);
        this.fDocumentImpl$$AbstractDOMParser!.setDocumentURI(var1!.getExpandedSystemId());
      } else {
        try {
          const var4 = JavaClass.forName(this.fDocumentClassName);
          this.fDocument = javaCheckCast(var4.newInstance(), isW3CDocument, "org.w3c.dom.Document");
          const var5 = JavaClass.forName("org.apache.xerces.dom.CoreDocumentImpl");
          if (var5.isAssignableFrom(var4)) {
            this.fDocumentImpl$$AbstractDOMParser = javaCheckCast(this.fDocument, isCoreDocumentImpl, "org.apache.xerces.dom.CoreDocumentImpl");
            const var6 = JavaClass.forName("org.apache.xerces.dom.PSVIDocumentImpl");
            if (var6.isAssignableFrom(var4)) {
              this.fStorePSVI = true;
            }
            this.fDocumentImpl$$AbstractDOMParser!.setStrictErrorChecking(false);
            this.fDocumentImpl$$AbstractDOMParser!.setActualEncoding$S(var2);
            if (var1 !== null) {
              this.fDocumentImpl$$AbstractDOMParser!.setDocumentURI(var1!.getExpandedSystemId());
            }
          }
        } catch ($e) {
          if (!isJava($e, "ClassNotFoundException")) {
            caught($e, "Exception");
            throwJava("RuntimeException", "Failed to create document object of class: " + this.fDocumentClassName);
          }
        }
      }
      this.fCurrentNode = this.fDocument;
    } else {
      this.fDeferredDocumentImpl = DeferredDocumentImpl.new$Z(this.fNamespaceAware);
      this.fDocument = this.fDeferredDocumentImpl;
      this.fDocumentIndex = this.fDeferredDocumentImpl!.createDeferredDocument();
      this.fDeferredDocumentImpl!.setActualEncoding$S(var2);
      this.fDeferredDocumentImpl!.setDocumentURI(var1!.getExpandedSystemId());
      this.fCurrentNodeIndex = this.fDocumentIndex;
    }
  }

  // @port java:org.apache.xerces.parsers.AbstractDOMParser#xmlDecl(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  override xmlDecl(var1: string | null, var2: string | null, var3: string | null, var4: Augmentations | null): void {
    if (!this.fDeferNodeExpansion) {
      if (this.fDocumentImpl$$AbstractDOMParser !== null) {
        this.fDocumentImpl$$AbstractDOMParser!.setVersion(var1);
        this.fDocumentImpl$$AbstractDOMParser!.setEncoding(var2);
        this.fDocumentImpl$$AbstractDOMParser!.setStandalone("true" === var3);
      }
    } else {
      this.fDeferredDocumentImpl!.setVersion(var1);
      this.fDeferredDocumentImpl!.setEncoding(var2);
      this.fDeferredDocumentImpl!.setStandalone("true" === var3);
    }
  }

  // @port java:org.apache.xerces.parsers.AbstractDOMParser#doctypeDecl(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  doctypeDecl(var1: string | null, var2: string | null, var3: string | null, var4: Augmentations | null): void {
    if (!this.fDeferNodeExpansion) {
      if (this.fDocumentImpl$$AbstractDOMParser !== null) {
        this.fDocumentType = this.fDocumentImpl$$AbstractDOMParser!.createDocumentType(var1, var2, var3);
        this.fCurrentNode!.appendChild(this.fDocumentType);
      }
    } else {
      this.fDocumentTypeIndex = this.fDeferredDocumentImpl!.createDeferredDocumentType(var1, var2, var3);
      this.fDeferredDocumentImpl!.appendChild$II(this.fCurrentNodeIndex, this.fDocumentTypeIndex);
    }
  }

  // @port java:org.apache.xerces.parsers.AbstractDOMParser#startPrefixMapping(Ljava/lang/String;Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  startPrefixMapping(var1: string | null, var2: string | null, var3: Augmentations | null): void {
  }

  // @port java:org.apache.xerces.parsers.AbstractDOMParser#endPrefixMapping(Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  endPrefixMapping(var1: string | null, var2: Augmentations | null): void {
  }

  // @port java:org.apache.xerces.parsers.AbstractDOMParser#startElement(Lorg/apache/xerces/xni/QName;Lorg/apache/xerces/xni/XMLAttributes;Lorg/apache/xerces/xni/Augmentations;)V
  startElement(var1: QName | null, var2: XMLAttributes | null, var3: Augmentations | null): void {
    if (!this.fDeferNodeExpansion) {
      if (this.fFilterReject) {
        return;
      }
      const var4 = this.createElementNode(var1);
      const var5 = var2!.getLength();
      for (let var6: number = 0; var6 < var5; var6++) {
        var2!.getName$IO(var6, this.fAttrQName);
        const var7 = this.createAttrNode(this.fAttrQName);
        let var8: string | null = var2!.getValue$I(var6);
        const var9 = var2!.getAugmentations$I(var6)!.getItem("ATTRIBUTE_PSVI") as AttributePSVI | null;
        if (this.fStorePSVI && var9 !== null) {
          javaCheckCast(var7, isPSVIAttrNSImpl, "org.apache.xerces.dom.PSVIAttrNSImpl")!.setPSVI$AttributePSVI(var9);
        }
        if (this.fNormalizeData$$AbstractDOMParser && var9 !== null && var9!.getValidationAttempted() === 2) {
          var8 = var9!.getSchemaNormalizedValue();
        }
        var7!.setValue(var8);
        var4!.setAttributeNode(var7);
        if (this.fDocumentImpl$$AbstractDOMParser !== null) {
          const var10 = javaCheckCast(var7, isAttrImpl, "org.apache.xerces.dom.AttrImpl");
          const var11 = var2!.isSpecified(var6);
          var10!.setSpecified(var11);
          const var12 = var9 !== null ? var9!.getAttributeDeclaration() : null;
          if (deref(var2!.getType$I(var6)) === "ID" || var12 !== null && (var12!.getTypeDefinition() as XSSimpleType | null)!.isIDType()) {
            javaCheckCast(var4, isElementImpl, "org.apache.xerces.dom.ElementImpl")!.setIdAttributeNode$O(var7);
          }
        }
      }
      this.setCharacterData(false);
      if (this.fDOMFilter !== null) {
        const var16 = this.fDOMFilter!.startElement(var4);
        switch (var16) {
          case 2:
            this.fFilterReject = true;
            this.fRejectedElement!.setValues$O(var1);
            return;
          case 3:
            this.fSkippedElemStack!.push(var1);
            return;
          case 4:
            throwJava("RuntimeException", "The normal processing of the document was interrupted.");
        }
      }
      this.fCurrentNode!.appendChild(var4);
      this.fCurrentNode = var4;
    } else {
      const var13 = this.fDeferredDocumentImpl!.createDeferredElement$SS(this.fNamespaceAware ? var1!.uri : null, var1!.rawname);
      const var14 = var2!.getLength();
      for (let var15: number = 0; var15 < var14; var15++) {
        let var17: string | null = var2!.getValue$I(var15);
        const var18 = var2!.getAugmentations$I(var15)!.getItem("ATTRIBUTE_PSVI") as AttributePSVI | null;
        if (this.fNormalizeData$$AbstractDOMParser && var18 !== null && var18!.getValidationAttempted() === 2) {
          var17 = var18!.getSchemaNormalizedValue();
        }
        const var19 = this.fDeferredDocumentImpl!.setDeferredAttribute(var13, var2!.getQName(var15), var2!.getURI(var15), var17, var2!.isSpecified(var15));
        const var20 = var18 !== null ? var18!.getAttributeDeclaration() : null;
        if (deref(var2!.getType$I(var15)) === "ID" || var20 !== null && (var20!.getTypeDefinition() as XSSimpleType | null)!.isIDType()) {
          this.fDeferredDocumentImpl!.setIdAttributeNode$II(var13, var19);
        }
      }
      this.fDeferredDocumentImpl!.appendChild$II(this.fCurrentNodeIndex, var13);
      this.fCurrentNodeIndex = var13;
    }
  }

  // @port java:org.apache.xerces.parsers.AbstractDOMParser#emptyElement(Lorg/apache/xerces/xni/QName;Lorg/apache/xerces/xni/XMLAttributes;Lorg/apache/xerces/xni/Augmentations;)V
  override emptyElement(var1: QName | null, var2: XMLAttributes | null, var3: Augmentations | null): void {
    this.startElement(var1, var2, var3);
    this.endElement(var1, var3);
  }

  // @port java:org.apache.xerces.parsers.AbstractDOMParser#characters(Lorg/apache/xerces/xni/XMLString;Lorg/apache/xerces/xni/Augmentations;)V
  characters(var1: XMLString | null, var2: Augmentations | null): void {
    if (!this.fDeferNodeExpansion) {
      if (this.fFilterReject) {
        return;
      }
      if (this.fInCDATASection$$AbstractDOMParser && this.fCreateCDATANodes) {
        if (this.fCurrentCDATASection === null) {
          this.fCurrentCDATASection = this.fDocument!.createCDATASection(var1!.toString());
          this.fCurrentNode!.appendChild(this.fCurrentCDATASection);
          this.fCurrentNode = this.fCurrentCDATASection;
        } else {
          this.fCurrentCDATASection!.appendData(var1!.toString());
        }
      } else if (!this.fInDTD$$AbstractDOMParser) {
        if (var1!.length === 0) {
          return;
        }
        let var3: string | null = null;
        if (this.fNormalizeData$$AbstractDOMParser && var2 !== null) {
          const var4 = var2!.getItem("ELEMENT_PSVI") as ElementPSVI | null;
          if (var4 !== null) {
            var3 = var4!.getSchemaNormalizedValue();
          }
        }
        if (var3 === null) {
          var3 = var1!.toString();
        }
        const var9 = this.fCurrentNode!.getLastChild();
        if (var9 !== null && var9!.getNodeType() === 3) {
          if (this.fFirstChunk$$AbstractDOMParser) {
            if (this.fDocumentImpl$$AbstractDOMParser !== null) {
              this.fStringBuffer$$AbstractDOMParser!.append(javaCheckCast(var9, isTextImpl, "org.apache.xerces.dom.TextImpl")!.removeData());
            } else {
              this.fStringBuffer$$AbstractDOMParser!.append(javaCheckCast(var9, isW3CText, "org.w3c.dom.Text")!.getData());
              javaCheckCast(var9, isW3CText, "org.w3c.dom.Text")!.setNodeValue(null);
            }
            this.fFirstChunk$$AbstractDOMParser = false;
          }
          this.fStringBuffer$$AbstractDOMParser!.append(var3);
        } else {
          this.fFirstChunk$$AbstractDOMParser = true;
          const var5 = this.fDocument!.createTextNode(var3);
          this.fCurrentNode!.appendChild(var5);
        }
      }
    } else if (this.fInCDATASection$$AbstractDOMParser && this.fCreateCDATANodes) {
      if (this.fCurrentCDATASectionIndex === -1) {
        const var7 = this.fDeferredDocumentImpl!.createDeferredCDATASection(var1!.toString());
        this.fDeferredDocumentImpl!.appendChild$II(this.fCurrentNodeIndex, var7);
        this.fCurrentCDATASectionIndex = var7;
        this.fCurrentNodeIndex = var7;
      } else {
        const var8 = this.fDeferredDocumentImpl!.createDeferredTextNode(var1!.toString(), false);
        this.fDeferredDocumentImpl!.appendChild$II(this.fCurrentNodeIndex, var8);
      }
    } else if (!this.fInDTD$$AbstractDOMParser) {
      if (var1!.length === 0) {
        return;
      }
      let var6: string | null = null;
      if (this.fNormalizeData$$AbstractDOMParser && var2 !== null) {
        const var10 = var2!.getItem("ELEMENT_PSVI") as ElementPSVI | null;
        if (var10 !== null) {
          var6 = var10!.getSchemaNormalizedValue();
        }
      }
      if (var6 === null) {
        var6 = var1!.toString();
      }
      const var11 = this.fDeferredDocumentImpl!.createDeferredTextNode(var6, false);
      this.fDeferredDocumentImpl!.appendChild$II(this.fCurrentNodeIndex, var11);
    }
  }

  // @port java:org.apache.xerces.parsers.AbstractDOMParser#ignorableWhitespace(Lorg/apache/xerces/xni/XMLString;Lorg/apache/xerces/xni/Augmentations;)V
  ignorableWhitespace(var1: XMLString | null, var2: Augmentations | null): void {
    if (this.fIncludeIgnorableWhitespace && !this.fFilterReject) {
      if (!this.fDeferNodeExpansion) {
        const var3 = this.fCurrentNode!.getLastChild();
        if (var3 !== null && var3!.getNodeType() === 3) {
          const var7 = javaCheckCast(var3, isW3CText, "org.w3c.dom.Text");
          var7!.appendData(var1!.toString());
        } else {
          const var4 = this.fDocument!.createTextNode(var1!.toString());
          if (this.fDocumentImpl$$AbstractDOMParser !== null) {
            const var5 = javaCheckCast(var4, isTextImpl, "org.apache.xerces.dom.TextImpl");
            var5!.setIgnorableWhitespace(true);
          }
          this.fCurrentNode!.appendChild(var4);
        }
      } else {
        const var6 = this.fDeferredDocumentImpl!.createDeferredTextNode(var1!.toString(), true);
        this.fDeferredDocumentImpl!.appendChild$II(this.fCurrentNodeIndex, var6);
      }
    }
  }

  // @port java:org.apache.xerces.parsers.AbstractDOMParser#endElement(Lorg/apache/xerces/xni/QName;Lorg/apache/xerces/xni/Augmentations;)V
  endElement(var1: QName | null, var2: Augmentations | null): void {
    if (!this.fDeferNodeExpansion) {
      if (this.fStorePSVI && var2 !== null) {
        const var3 = var2!.getItem("ELEMENT_PSVI") as ElementPSVI | null;
        if (var3 !== null) {
          javaCheckCast(this.fCurrentNode, isPSVIElementNSImpl, "org.apache.xerces.dom.PSVIElementNSImpl")!.setPSVI$ElementPSVI(var3);
        }
      }
      if (this.fDOMFilter !== null) {
        if (this.fFilterReject) {
          if (var1!.equals(this.fRejectedElement)) {
            this.fFilterReject = false;
          }
          return;
        }
        if (!this.fSkippedElemStack!.isEmpty() && javaEquals(deref(this.fSkippedElemStack!.peek()), var1)) {
          this.fSkippedElemStack!.pop();
          return;
        }
        this.setCharacterData(false);
        if ((this.fDOMFilter!.getWhatToShow() & 1) !== 0) {
          const var8 = this.fDOMFilter!.acceptNode(this.fCurrentNode);
          switch (var8) {
            case 2:
              const var9 = this.fCurrentNode!.getParentNode();
              var9!.removeChild(this.fCurrentNode);
              this.fCurrentNode = var9;
              return;
            case 3:
              this.fFirstChunk$$AbstractDOMParser = true;
              const var4 = this.fCurrentNode!.getParentNode();
              const var5 = this.fCurrentNode!.getChildNodes();
              const var6 = var5!.getLength();
              for (let var7: number = 0; var7 < var6; var7++) {
                var4!.appendChild(var5!.item(0));
              }
              var4!.removeChild(this.fCurrentNode);
              this.fCurrentNode = var4;
              return;
            case 4:
              throwJava("RuntimeException", "The normal processing of the document was interrupted.");
          }
        }
        this.fCurrentNode = this.fCurrentNode!.getParentNode();
      } else {
        this.setCharacterData(false);
        this.fCurrentNode = this.fCurrentNode!.getParentNode();
      }
    } else {
      this.fCurrentNodeIndex = this.fDeferredDocumentImpl!.getParentNode$IZ(this.fCurrentNodeIndex, false);
    }
  }

  // @port java:org.apache.xerces.parsers.AbstractDOMParser#startCDATA(Lorg/apache/xerces/xni/Augmentations;)V
  startCDATA(var1: Augmentations | null): void {
    this.fInCDATASection$$AbstractDOMParser = true;
    if (!this.fDeferNodeExpansion) {
      if (this.fFilterReject) {
        return;
      }
      this.setCharacterData(false);
    }
  }

  // @port java:org.apache.xerces.parsers.AbstractDOMParser#endCDATA(Lorg/apache/xerces/xni/Augmentations;)V
  endCDATA(var1: Augmentations | null): void {
    this.fInCDATASection$$AbstractDOMParser = false;
    if (!this.fDeferNodeExpansion) {
      if (this.fFilterReject) {
        return;
      }
      if (this.fCurrentCDATASection !== null) {
        if (this.fDOMFilter !== null && (this.fDOMFilter!.getWhatToShow() & 8) !== 0) {
          const var2 = this.fDOMFilter!.acceptNode(this.fCurrentCDATASection);
          switch (var2) {
            case 2:
            case 3:
              const var3 = this.fCurrentNode!.getParentNode();
              var3!.removeChild(this.fCurrentCDATASection);
              this.fCurrentNode = var3;
              return;
            case 4:
              throwJava("RuntimeException", "The normal processing of the document was interrupted.");
          }
        }
        this.fCurrentNode = this.fCurrentNode!.getParentNode();
        this.fCurrentCDATASection = null;
      }
    } else if (this.fCurrentCDATASectionIndex !== -1) {
      this.fCurrentNodeIndex = this.fDeferredDocumentImpl!.getParentNode$IZ(this.fCurrentNodeIndex, false);
      this.fCurrentCDATASectionIndex = -1;
    }
  }

  // @port java:org.apache.xerces.parsers.AbstractDOMParser#endDocument(Lorg/apache/xerces/xni/Augmentations;)V
  endDocument(var1: Augmentations | null): void {
    this.fInDocument = false;
    if (!this.fDeferNodeExpansion) {
      if (this.fDocumentImpl$$AbstractDOMParser !== null) {
        this.fDocumentImpl$$AbstractDOMParser!.setStrictErrorChecking(true);
      }
      this.fCurrentNode = null;
    } else {
      this.fCurrentNodeIndex = -1;
    }
  }

  // @port java:org.apache.xerces.parsers.AbstractDOMParser#endGeneralEntity(Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  endGeneralEntity(var1: string | null, var2: Augmentations | null): void {
    if (!this.fDeferNodeExpansion) {
      if (this.fFilterReject) {
        return;
      }
      this.setCharacterData(true);
      if (this.fDocumentType !== null) {
        const var3 = this.fDocumentType!.getEntities();
        this.fCurrentEntityDecl = javaCheckCast(var3!.getNamedItem(var1), isEntityImpl, "org.apache.xerces.dom.EntityImpl");
        if (this.fCurrentEntityDecl !== null) {
          if (this.fCurrentEntityDecl !== null && this.fCurrentEntityDecl!.getFirstChild() === null) {
            this.fCurrentEntityDecl!.setReadOnly$ZZ(false, true);
            for (let var4: W3CNode | null = this.fCurrentNode!.getFirstChild(); var4 !== null; var4 = var4!.getNextSibling()) {
              const var5 = var4!.cloneNode(true);
              this.fCurrentEntityDecl!.appendChild(var5);
            }
            this.fCurrentEntityDecl!.setReadOnly$ZZ(true, true);
          }
          this.fCurrentEntityDecl = null;
        }
      }
      let var10: boolean = false;
      if (this.fCreateEntityRefNodes) {
        if (this.fDocumentImpl$$AbstractDOMParser !== null) {
          javaCheckCast(this.fCurrentNode, isNodeImpl, "org.apache.xerces.dom.NodeImpl")!.setReadOnly$ZZ(true, true);
        }
        if (this.fDOMFilter !== null && (this.fDOMFilter!.getWhatToShow() & 16) !== 0) {
          const var14 = this.fDOMFilter!.acceptNode(this.fCurrentNode);
          switch (var14) {
            case 2:
              const var20 = this.fCurrentNode!.getParentNode();
              var20!.removeChild(this.fCurrentNode);
              this.fCurrentNode = var20;
              return;
            case 3:
              this.fFirstChunk$$AbstractDOMParser = true;
              var10 = true;
              break;
            case 4:
              throwJava("RuntimeException", "The normal processing of the document was interrupted.");
            default:
              this.fCurrentNode = this.fCurrentNode!.getParentNode();
          }
        } else {
          this.fCurrentNode = this.fCurrentNode!.getParentNode();
        }
      }
      if (!this.fCreateEntityRefNodes || var10) {
        const var15 = this.fCurrentNode!.getChildNodes();
        const var19 = this.fCurrentNode!.getParentNode();
        const var6 = var15!.getLength();
        if (var6 > 0) {
          let var7: W3CNode | null = this.fCurrentNode!.getPreviousSibling();
          const var8 = var15!.item(0);
          if (var7 !== null && var7!.getNodeType() === 3 && var8!.getNodeType() === 3) {
            javaCheckCast(var7, isW3CText, "org.w3c.dom.Text")!.appendData(var8!.getNodeValue());
            this.fCurrentNode!.removeChild(var8);
          } else {
            var7 = var19!.insertBefore(var8, this.fCurrentNode);
            this.handleBaseURI$O(var7);
          }
          for (let var9: number = 1; var9 < var6; var9++) {
            var7 = var19!.insertBefore(var15!.item(0), this.fCurrentNode);
            this.handleBaseURI$O(var7);
          }
        }
        var19!.removeChild(this.fCurrentNode);
        this.fCurrentNode = var19;
      }
    } else {
      if (this.fDocumentTypeIndex !== -1) {
        for (let var11: number = this.fDeferredDocumentImpl!.getLastChild$IZ(this.fDocumentTypeIndex, false); var11 !== -1; var11 = this.fDeferredDocumentImpl!.getRealPrevSibling$IZ(var11, false)) {
          const var16 = this.fDeferredDocumentImpl!.getNodeType$IZ(var11, false);
          if (var16 === 6) {
            const var21 = this.fDeferredDocumentImpl!.getNodeName$IZ(var11, false);
            if (deref(var21) === var1) {
              this.fDeferredEntityDecl = var11;
              break;
            }
          }
        }
      }
      if (this.fDeferredEntityDecl !== -1) {
        let var12: number = -1;
        for (let var17: number = this.fDeferredDocumentImpl!.getLastChild$IZ(this.fCurrentNodeIndex, false); var17 !== -1; var17 = this.fDeferredDocumentImpl!.getRealPrevSibling$IZ(var17, false)) {
          const var22 = this.fDeferredDocumentImpl!.cloneNode$IZ(var17, true);
          this.fDeferredDocumentImpl!.insertBefore$III(this.fDeferredEntityDecl, var22, var12);
          var12 = var22;
        }
      }
      if (this.fCreateEntityRefNodes) {
        this.fCurrentNodeIndex = this.fDeferredDocumentImpl!.getParentNode$IZ(this.fCurrentNodeIndex, false);
      } else {
        let var13: number = this.fDeferredDocumentImpl!.getLastChild$IZ(this.fCurrentNodeIndex, false);
        const var18 = this.fDeferredDocumentImpl!.getParentNode$IZ(this.fCurrentNodeIndex, false);
        let var23: number = this.fCurrentNodeIndex;
        const var24 = var13;
        let var27: number = -1;
        while (var13 !== -1) {
          this.handleBaseURI$I(var13);
          var27 = this.fDeferredDocumentImpl!.getRealPrevSibling$IZ(var13, false);
          this.fDeferredDocumentImpl!.insertBefore$III(var18, var13, var23);
          var23 = var13;
          var13 = var27;
        }
        this.fDeferredDocumentImpl!.setAsLastChild(var18, var24);
        this.fCurrentNodeIndex = var18;
      }
      this.fDeferredEntityDecl = -1;
    }
  }

  // @port java:org.apache.xerces.parsers.AbstractDOMParser#handleBaseURI(Lorg/w3c/dom/Node;)V
  protected handleBaseURI$O(var1: W3CNode | null): void {
    if (this.fDocumentImpl$$AbstractDOMParser !== null) {
      let var2: unknown = null;
      const var3 = var1!.getNodeType();
      if (var3 === 1) {
        if (this.fNamespaceAware && javaCheckCast(var1, isW3CElement, "org.w3c.dom.Element")!.getAttributeNodeNS("http://www.w3.org/XML/1998/namespace", "base") !== null) {
          return;
        }
        if (javaCheckCast(var1, isW3CElement, "org.w3c.dom.Element")!.getAttributeNode("xml:base") !== null) {
          return;
        }
        var2 = javaCheckCast(this.fCurrentNode, isEntityReferenceImpl, "org.apache.xerces.dom.EntityReferenceImpl")!.getBaseURI();
        if (var2 !== null && !javaEquals(deref(var2), this.fDocumentImpl$$AbstractDOMParser!.getDocumentURI())) {
          if (this.fNamespaceAware) {
            javaCheckCast(var1, isW3CElement, "org.w3c.dom.Element")!.setAttributeNS("http://www.w3.org/XML/1998/namespace", "base", javaCheckCast(var2, isString, "java.lang.String"));
          } else {
            javaCheckCast(var1, isW3CElement, "org.w3c.dom.Element")!.setAttribute("xml:base", javaCheckCast(var2, isString, "java.lang.String"));
          }
        }
      } else if (var3 === 7) {
        var2 = javaCheckCast(this.fCurrentNode, isEntityReferenceImpl, "org.apache.xerces.dom.EntityReferenceImpl")!.getBaseURI();
        javaCheckCast(var1, isProcessingInstructionImpl, "org.apache.xerces.dom.ProcessingInstructionImpl")!.setBaseURI(javaCheckCast(var2, isString, "java.lang.String"));
      }
    }
  }

  // @port java:org.apache.xerces.parsers.AbstractDOMParser#handleBaseURI(I)V
  protected handleBaseURI$I(var1: number): void {
    const var2 = this.fDeferredDocumentImpl!.getNodeType$IZ(var1, false);
    if (var2 === 1) {
      let var3: string | null = this.fDeferredDocumentImpl!.getNodeValueString$IZ(this.fCurrentNodeIndex, false);
      if (var3 === null) {
        var3 = this.fDeferredDocumentImpl!.getDeferredEntityBaseURI(this.fDeferredEntityDecl);
      }
      if (var3 !== null && !(deref(var3) === this.fDeferredDocumentImpl!.getDocumentURI())) {
        this.fDeferredDocumentImpl!.setDeferredAttribute(var1, "xml:base", "http://www.w3.org/XML/1998/namespace", var3, true);
      }
    } else if (var2 === 7) {
      let var4: string | null = this.fDeferredDocumentImpl!.getNodeValueString$IZ(this.fCurrentNodeIndex, false);
      if (var4 === null) {
        var4 = this.fDeferredDocumentImpl!.getDeferredEntityBaseURI(this.fDeferredEntityDecl);
      }
      this.fDeferredDocumentImpl!.setDeferredPIBaseURI(var1, var4);
    }
  }

  // @port java:org.apache.xerces.parsers.AbstractDOMParser#startDTD(Lorg/apache/xerces/xni/XMLLocator;Lorg/apache/xerces/xni/Augmentations;)V
  override startDTD(var1: XMLLocator | null, var2: Augmentations | null): void {
    this.fInDTD$$AbstractDOMParser = true;
    if (var1 !== null) {
      this.fBaseURIStack!.push(var1!.getBaseSystemId());
    }
    if (this.fDeferNodeExpansion || this.fDocumentImpl$$AbstractDOMParser !== null) {
      this.fInternalSubset = JavaStringBuffer.new$I(1024);
    }
  }

  // @port java:org.apache.xerces.parsers.AbstractDOMParser#endDTD(Lorg/apache/xerces/xni/Augmentations;)V
  endDTD(var1: Augmentations | null): void {
    this.fInDTD$$AbstractDOMParser = false;
    if (!this.fBaseURIStack!.isEmpty()) {
      this.fBaseURIStack!.pop();
    }
    const var2 = this.fInternalSubset !== null && this.fInternalSubset!.length() > 0 ? this.fInternalSubset!.toString() : null;
    if (this.fDeferNodeExpansion) {
      if (var2 !== null) {
        this.fDeferredDocumentImpl!.setInternalSubset$IS(this.fDocumentTypeIndex, var2);
      }
    } else if (this.fDocumentImpl$$AbstractDOMParser !== null && var2 !== null) {
      javaCheckCast(this.fDocumentType, isDocumentTypeImpl, "org.apache.xerces.dom.DocumentTypeImpl")!.setInternalSubset$S(var2);
    }
  }

  // @port java:org.apache.xerces.parsers.AbstractDOMParser#startConditional(SLorg/apache/xerces/xni/Augmentations;)V
  override startConditional(var1: number, var2: Augmentations | null): void {
  }

  // @port java:org.apache.xerces.parsers.AbstractDOMParser#endConditional(Lorg/apache/xerces/xni/Augmentations;)V
  override endConditional(var1: Augmentations | null): void {
  }

  // @port java:org.apache.xerces.parsers.AbstractDOMParser#startExternalSubset(Lorg/apache/xerces/xni/XMLResourceIdentifier;Lorg/apache/xerces/xni/Augmentations;)V
  startExternalSubset(var1: XMLResourceIdentifier | null, var2: Augmentations | null): void {
    this.fBaseURIStack!.push(var1!.getBaseSystemId());
    this.fInDTDExternalSubset = true;
  }

  // @port java:org.apache.xerces.parsers.AbstractDOMParser#endExternalSubset(Lorg/apache/xerces/xni/Augmentations;)V
  endExternalSubset(var1: Augmentations | null): void {
    this.fInDTDExternalSubset = false;
    this.fBaseURIStack!.pop();
  }

  // @port java:org.apache.xerces.parsers.AbstractDOMParser#internalEntityDecl(Ljava/lang/String;Lorg/apache/xerces/xni/XMLString;Lorg/apache/xerces/xni/XMLString;Lorg/apache/xerces/xni/Augmentations;)V
  internalEntityDecl(var1: string | null, var2: XMLString | null, var3: XMLString | null, var4: Augmentations | null): void {
    if (this.fInternalSubset !== null && !this.fInDTDExternalSubset) {
      this.fInternalSubset!.append("<!ENTITY ");
      if (var1!.startsWith("%")) {
        this.fInternalSubset!.append("% ");
        this.fInternalSubset!.append(javaSubstring(var1!, 1));
      } else {
        this.fInternalSubset!.append(var1);
      }
      this.fInternalSubset!.appendChar(0x20);
      const var5 = var3!.toString();
      const var6 = var5!.indexOf("'") === -1;
      this.fInternalSubset!.appendChar(var6 ? 0x27 /* ' */ : 0x22 /* " */);
      this.fInternalSubset!.append(var5);
      this.fInternalSubset!.appendChar(var6 ? 0x27 /* ' */ : 0x22 /* " */);
      this.fInternalSubset!.append(">\n");
    }
    if (!var1!.startsWith("%")) {
      if (this.fDocumentType !== null) {
        const var9 = this.fDocumentType!.getEntities();
        let var11: EntityImpl | null = javaCheckCast(var9!.getNamedItem(var1), isEntityImpl, "org.apache.xerces.dom.EntityImpl");
        if (var11 === null) {
          var11 = javaCheckCast(this.fDocumentImpl$$AbstractDOMParser!.createEntity(var1), isEntityImpl, "org.apache.xerces.dom.EntityImpl");
          var11!.setBaseURI(javaCheckCast(this.fBaseURIStack!.peek(), isString, "java.lang.String"));
          var9!.setNamedItem(var11);
        }
      }
      if (this.fDocumentTypeIndex !== -1) {
        let var10: boolean = false;
        for (let var13: number = this.fDeferredDocumentImpl!.getLastChild$IZ(this.fDocumentTypeIndex, false); var13 !== -1; var13 = this.fDeferredDocumentImpl!.getRealPrevSibling$IZ(var13, false)) {
          const var7 = this.fDeferredDocumentImpl!.getNodeType$IZ(var13, false);
          if (var7 === 6) {
            const var8 = this.fDeferredDocumentImpl!.getNodeName$IZ(var13, false);
            if (deref(var8) === var1) {
              var10 = true;
              break;
            }
          }
        }
        if (!var10) {
          const var14 = this.fDeferredDocumentImpl!.createDeferredEntity(var1, null, null, null, javaCheckCast(this.fBaseURIStack!.peek(), isString, "java.lang.String"));
          this.fDeferredDocumentImpl!.appendChild$II(this.fDocumentTypeIndex, var14);
        }
      }
    }
  }

  // @port java:org.apache.xerces.parsers.AbstractDOMParser#externalEntityDecl(Ljava/lang/String;Lorg/apache/xerces/xni/XMLResourceIdentifier;Lorg/apache/xerces/xni/Augmentations;)V
  externalEntityDecl(var1: string | null, var2: XMLResourceIdentifier | null, var3: Augmentations | null): void {
    const var4 = var2!.getPublicId();
    const var5 = var2!.getLiteralSystemId();
    if (this.fInternalSubset !== null && !this.fInDTDExternalSubset) {
      this.fInternalSubset!.append("<!ENTITY ");
      if (var1!.startsWith("%")) {
        this.fInternalSubset!.append("% ");
        this.fInternalSubset!.append(javaSubstring(var1!, 1));
      } else {
        this.fInternalSubset!.append(var1);
      }
      this.fInternalSubset!.appendChar(0x20);
      if (var4 !== null) {
        this.fInternalSubset!.append("PUBLIC '");
        this.fInternalSubset!.append(var4);
        this.fInternalSubset!.append("' '");
      } else {
        this.fInternalSubset!.append("SYSTEM '");
      }
      this.fInternalSubset!.append(var5);
      this.fInternalSubset!.append("'>\n");
    }
    if (!var1!.startsWith("%")) {
      if (this.fDocumentType !== null) {
        const var6 = this.fDocumentType!.getEntities();
        let var7: EntityImpl | null = javaCheckCast(var6!.getNamedItem(var1), isEntityImpl, "org.apache.xerces.dom.EntityImpl");
        if (var7 === null) {
          var7 = javaCheckCast(this.fDocumentImpl$$AbstractDOMParser!.createEntity(var1), isEntityImpl, "org.apache.xerces.dom.EntityImpl");
          var7!.setPublicId(var4);
          var7!.setSystemId(var5);
          var7!.setBaseURI(var2!.getBaseSystemId());
          var6!.setNamedItem(var7);
        }
      }
      if (this.fDocumentTypeIndex !== -1) {
        let var10: boolean = false;
        for (let var12: number = this.fDeferredDocumentImpl!.getLastChild$IZ(this.fDocumentTypeIndex, false); var12 !== -1; var12 = this.fDeferredDocumentImpl!.getRealPrevSibling$IZ(var12, false)) {
          const var8 = this.fDeferredDocumentImpl!.getNodeType$IZ(var12, false);
          if (var8 === 6) {
            const var9 = this.fDeferredDocumentImpl!.getNodeName$IZ(var12, false);
            if (deref(var9) === var1) {
              var10 = true;
              break;
            }
          }
        }
        if (!var10) {
          const var13 = this.fDeferredDocumentImpl!.createDeferredEntity(var1, var4, var5, null, var2!.getBaseSystemId());
          this.fDeferredDocumentImpl!.appendChild$II(this.fDocumentTypeIndex, var13);
        }
      }
    }
  }

  // @port java:org.apache.xerces.parsers.AbstractDOMParser#startParameterEntity(Ljava/lang/String;Lorg/apache/xerces/xni/XMLResourceIdentifier;Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  startParameterEntity(var1: string | null, var2: XMLResourceIdentifier | null, var3: string | null, var4: Augmentations | null): void {
    this.fBaseURIStack!.push(var2!.getExpandedSystemId());
  }

  // @port java:org.apache.xerces.parsers.AbstractDOMParser#endParameterEntity(Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  endParameterEntity(var1: string | null, var2: Augmentations | null): void {
    this.fBaseURIStack!.pop();
  }

  // @port java:org.apache.xerces.parsers.AbstractDOMParser#unparsedEntityDecl(Ljava/lang/String;Lorg/apache/xerces/xni/XMLResourceIdentifier;Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  unparsedEntityDecl(var1: string | null, var2: XMLResourceIdentifier | null, var3: string | null, var4: Augmentations | null): void {
    const var5 = var2!.getPublicId();
    const var6 = var2!.getLiteralSystemId();
    if (this.fInternalSubset !== null && !this.fInDTDExternalSubset) {
      this.fInternalSubset!.append("<!ENTITY ");
      this.fInternalSubset!.append(var1);
      this.fInternalSubset!.appendChar(0x20);
      if (var5 !== null) {
        this.fInternalSubset!.append("PUBLIC '");
        this.fInternalSubset!.append(var5);
        if (var6 !== null) {
          this.fInternalSubset!.append("' '");
          this.fInternalSubset!.append(var6);
        }
      } else {
        this.fInternalSubset!.append("SYSTEM '");
        this.fInternalSubset!.append(var6);
      }
      this.fInternalSubset!.append("' NDATA ");
      this.fInternalSubset!.append(var3);
      this.fInternalSubset!.append(">\n");
    }
    if (this.fDocumentType !== null) {
      const var7 = this.fDocumentType!.getEntities();
      let var8: EntityImpl | null = javaCheckCast(var7!.getNamedItem(var1), isEntityImpl, "org.apache.xerces.dom.EntityImpl");
      if (var8 === null) {
        var8 = javaCheckCast(this.fDocumentImpl$$AbstractDOMParser!.createEntity(var1), isEntityImpl, "org.apache.xerces.dom.EntityImpl");
        var8!.setPublicId(var5);
        var8!.setSystemId(var6);
        var8!.setNotationName(var3);
        var8!.setBaseURI(var2!.getBaseSystemId());
        var7!.setNamedItem(var8);
      }
    }
    if (this.fDocumentTypeIndex !== -1) {
      let var11: boolean = false;
      for (let var13: number = this.fDeferredDocumentImpl!.getLastChild$IZ(this.fDocumentTypeIndex, false); var13 !== -1; var13 = this.fDeferredDocumentImpl!.getRealPrevSibling$IZ(var13, false)) {
        const var9 = this.fDeferredDocumentImpl!.getNodeType$IZ(var13, false);
        if (var9 === 6) {
          const var10 = this.fDeferredDocumentImpl!.getNodeName$IZ(var13, false);
          if (deref(var10) === var1) {
            var11 = true;
            break;
          }
        }
      }
      if (!var11) {
        const var14 = this.fDeferredDocumentImpl!.createDeferredEntity(var1, var5, var6, var3, var2!.getBaseSystemId());
        this.fDeferredDocumentImpl!.appendChild$II(this.fDocumentTypeIndex, var14);
      }
    }
  }

  // @port java:org.apache.xerces.parsers.AbstractDOMParser#notationDecl(Ljava/lang/String;Lorg/apache/xerces/xni/XMLResourceIdentifier;Lorg/apache/xerces/xni/Augmentations;)V
  notationDecl(var1: string | null, var2: XMLResourceIdentifier | null, var3: Augmentations | null): void {
    const var4 = var2!.getPublicId();
    const var5 = var2!.getLiteralSystemId();
    if (this.fInternalSubset !== null && !this.fInDTDExternalSubset) {
      this.fInternalSubset!.append("<!NOTATION ");
      this.fInternalSubset!.append(var1);
      if (var4 !== null) {
        this.fInternalSubset!.append(" PUBLIC '");
        this.fInternalSubset!.append(var4);
        if (var5 !== null) {
          this.fInternalSubset!.append("' '");
          this.fInternalSubset!.append(var5);
        }
      } else {
        this.fInternalSubset!.append(" SYSTEM '");
        this.fInternalSubset!.append(var5);
      }
      this.fInternalSubset!.append("'>\n");
    }
    if (this.fDocumentImpl$$AbstractDOMParser !== null && this.fDocumentType !== null) {
      const var6 = this.fDocumentType!.getNotations();
      if (var6!.getNamedItem(var1) === null) {
        const var7 = javaCheckCast(this.fDocumentImpl$$AbstractDOMParser!.createNotation(var1), isNotationImpl, "org.apache.xerces.dom.NotationImpl");
        var7!.setPublicId(var4);
        var7!.setSystemId(var5);
        var7!.setBaseURI(var2!.getBaseSystemId());
        var6!.setNamedItem(var7);
      }
    }
    if (this.fDocumentTypeIndex !== -1) {
      let var10: boolean = false;
      for (let var11: number = this.fDeferredDocumentImpl!.getLastChild$IZ(this.fDocumentTypeIndex, false); var11 !== -1; var11 = this.fDeferredDocumentImpl!.getPrevSibling$IZ(var11, false)) {
        const var8 = this.fDeferredDocumentImpl!.getNodeType$IZ(var11, false);
        if (var8 === 12) {
          const var9 = this.fDeferredDocumentImpl!.getNodeName$IZ(var11, false);
          if (deref(var9) === var1) {
            var10 = true;
            break;
          }
        }
      }
      if (!var10) {
        const var12 = this.fDeferredDocumentImpl!.createDeferredNotation(var1, var4, var5, var2!.getBaseSystemId());
        this.fDeferredDocumentImpl!.appendChild$II(this.fDocumentTypeIndex, var12);
      }
    }
  }

  // @port java:org.apache.xerces.parsers.AbstractDOMParser#ignoredCharacters(Lorg/apache/xerces/xni/XMLString;Lorg/apache/xerces/xni/Augmentations;)V
  override ignoredCharacters(var1: XMLString | null, var2: Augmentations | null): void {
  }

  // @port java:org.apache.xerces.parsers.AbstractDOMParser#elementDecl(Ljava/lang/String;Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  elementDecl(var1: string | null, var2: string | null, var3: Augmentations | null): void {
    if (this.fInternalSubset !== null && !this.fInDTDExternalSubset) {
      this.fInternalSubset!.append("<!ELEMENT ");
      this.fInternalSubset!.append(var1);
      this.fInternalSubset!.appendChar(0x20);
      this.fInternalSubset!.append(var2);
      this.fInternalSubset!.append(">\n");
    }
  }

  // @port java:org.apache.xerces.parsers.AbstractDOMParser#attributeDecl(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;[Ljava/lang/String;Ljava/lang/String;Lorg/apache/xerces/xni/XMLString;Lorg/apache/xerces/xni/XMLString;Lorg/apache/xerces/xni/Augmentations;)V
  attributeDecl(var1: string | null, var2: string | null, var3: string | null, var4: (string | null)[] | null, var5: string | null, var6: XMLString | null, var7: XMLString | null, var8: Augmentations | null): void {
    if (this.fInternalSubset !== null && !this.fInDTDExternalSubset) {
      this.fInternalSubset!.append("<!ATTLIST ");
      this.fInternalSubset!.append(var1);
      this.fInternalSubset!.appendChar(0x20);
      this.fInternalSubset!.append(var2);
      this.fInternalSubset!.appendChar(0x20);
      if (!(deref(var3) === "ENUMERATION")) {
        this.fInternalSubset!.append(var3);
      } else {
        this.fInternalSubset!.appendChar(0x28 /* ( */);
        for (let var9: number = 0; var9 < var4!.length; var9++) {
          if (var9 > 0) {
            this.fInternalSubset!.appendChar(0x7c /* | */);
          }
          this.fInternalSubset!.append(at(var4, var9));
        }
        this.fInternalSubset!.appendChar(0x29 /* ) */);
      }
      if (var5 !== null) {
        this.fInternalSubset!.appendChar(0x20);
        this.fInternalSubset!.append(var5);
      }
      if (var6 !== null) {
        this.fInternalSubset!.append(" '");
        for (let var14: number = 0; var14 < var6!.length; var14++) {
          const var10 = readChar(var6!.ch, var6!.offset + var14);
          if (var10 === 0x27 /* ' */) {
            this.fInternalSubset!.append("&apos;");
          } else {
            this.fInternalSubset!.appendChar(var10);
          }
        }
        this.fInternalSubset!.appendChar(0x27 /* ' */);
      }
      this.fInternalSubset!.append(">\n");
    }
    if (this.fDeferredDocumentImpl !== null) {
      if (var6 !== null) {
        let var15: number = this.fDeferredDocumentImpl!.lookupElementDefinition(var1);
        if (var15 === -1) {
          var15 = this.fDeferredDocumentImpl!.createDeferredElementDefinition(var1);
          this.fDeferredDocumentImpl!.appendChild$II(this.fDocumentTypeIndex, var15);
        }
        const var17 = this.fDeferredDocumentImpl!.createDeferredAttribute$SSZ(var2, var6!.toString(), false);
        if (deref(var3) === "ID") {
          this.fDeferredDocumentImpl!.setIdAttribute$I(var17);
        }
        this.fDeferredDocumentImpl!.appendChild$II(var15, var17);
      }
    } else if (this.fDocumentImpl$$AbstractDOMParser !== null && var6 !== null) {
      const var16 = javaCheckCast(this.fDocumentType, isDocumentTypeImpl, "org.apache.xerces.dom.DocumentTypeImpl")!.getElements();
      let var18: ElementDefinitionImpl | null = javaCheckCast(var16!.getNamedItem(var1), isElementDefinitionImpl, "org.apache.xerces.dom.ElementDefinitionImpl");
      if (var18 === null) {
        var18 = this.fDocumentImpl$$AbstractDOMParser!.createElementDefinition(var1);
        javaCheckCast(this.fDocumentType, isDocumentTypeImpl, "org.apache.xerces.dom.DocumentTypeImpl")!.getElements()!.setNamedItem(var18);
      }
      const var11 = this.fNamespaceAware;
      let var12: AttrImpl | null;
      if (!var11) {
        var12 = javaCheckCast(this.fDocumentImpl$$AbstractDOMParser!.createAttribute(var2), isAttrImpl, "org.apache.xerces.dom.AttrImpl");
      } else {
        let var13: string | null = null;
        if (var2!.startsWith("xmlns:") || deref(var2) === "xmlns") {
          var13 = NamespaceContext.XMLNS_URI;
        }
        var12 = javaCheckCast(this.fDocumentImpl$$AbstractDOMParser!.createAttributeNS(var13, var2), isAttrImpl, "org.apache.xerces.dom.AttrImpl");
      }
      var12!.setValue(var6!.toString());
      var12!.setSpecified(false);
      var12!.setIdAttribute$Z(deref(var3) === "ID");
      if (var11) {
        var18!.getAttributes()!.setNamedItemNS(var12);
      } else {
        var18!.getAttributes()!.setNamedItem(var12);
      }
    }
  }

  // @port java:org.apache.xerces.parsers.AbstractDOMParser#startAttlist(Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  override startAttlist(var1: string | null, var2: Augmentations | null): void {
  }

  // @port java:org.apache.xerces.parsers.AbstractDOMParser#endAttlist(Lorg/apache/xerces/xni/Augmentations;)V
  override endAttlist(var1: Augmentations | null): void {
  }

  // @port java:org.apache.xerces.parsers.AbstractDOMParser#createElementNode(Lorg/apache/xerces/xni/QName;)Lorg/w3c/dom/Element;
  protected createElementNode(var1: QName | null): W3CElement | null {
    let var2: W3CElement | null = null;
    if (this.fNamespaceAware) {
      if (this.fDocumentImpl$$AbstractDOMParser !== null) {
        var2 = this.fDocumentImpl$$AbstractDOMParser!.createElementNS$SSS(var1!.uri, var1!.rawname, var1!.localpart);
      } else {
        var2 = this.fDocument!.createElementNS(var1!.uri, var1!.rawname);
      }
    } else {
      var2 = this.fDocument!.createElement(var1!.rawname);
    }
    return var2;
  }

  // @port java:org.apache.xerces.parsers.AbstractDOMParser#createAttrNode(Lorg/apache/xerces/xni/QName;)Lorg/w3c/dom/Attr;
  protected createAttrNode(var1: QName | null): W3CAttr | null {
    let var2: W3CAttr | null = null;
    if (this.fNamespaceAware) {
      if (this.fDocumentImpl$$AbstractDOMParser !== null) {
        var2 = this.fDocumentImpl$$AbstractDOMParser!.createAttributeNS$SSS(var1!.uri, var1!.rawname, var1!.localpart);
      } else {
        var2 = this.fDocument!.createAttributeNS(var1!.uri, var1!.rawname);
      }
    } else {
      var2 = this.fDocument!.createAttribute(var1!.rawname);
    }
    return var2;
  }

  // @port java:org.apache.xerces.parsers.AbstractDOMParser#setCharacterData(Z)V
  protected setCharacterData(var1: boolean): void {
    this.fFirstChunk$$AbstractDOMParser = var1;
    const var2 = this.fCurrentNode!.getLastChild();
    if (var2 !== null) {
      if (this.fStringBuffer$$AbstractDOMParser!.length() > 0) {
        if (var2!.getNodeType() === 3) {
          if (this.fDocumentImpl$$AbstractDOMParser !== null) {
            javaCheckCast(var2, isTextImpl, "org.apache.xerces.dom.TextImpl")!.replaceData$S(this.fStringBuffer$$AbstractDOMParser!.toString());
          } else {
            javaCheckCast(var2, isW3CText, "org.w3c.dom.Text")!.setData(this.fStringBuffer$$AbstractDOMParser!.toString());
          }
        }
        this.fStringBuffer$$AbstractDOMParser!.setLength(0);
      }
      if (this.fDOMFilter !== null && (this.fDOMFilter!.getWhatToShow() & 4) !== 0) {
        const var3 = this.fDOMFilter!.acceptNode(var2);
        switch (var3) {
          case 2:
          case 3:
            this.fCurrentNode!.removeChild(var2);
            return;
          case 4:
            throwJava("RuntimeException", "The normal processing of the document was interrupted.");
        }
      }
    }
  }
}

registerClass(AbstractDOMParser);
