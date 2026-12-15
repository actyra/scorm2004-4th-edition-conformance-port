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
// Translated from port/decompiled/vineflower/xercesImpl/org/apache/xerces/dom/CoreDocumentImpl.java.
//
// @port java:org.apache.xerces.dom.CoreDocumentImpl
//
import { instanceTest, registerClass } from "../../../../java/classes.ts";
import { JavaHashtable, isJavaHashtable } from "../../../../java/Hashtable.ts";
import { DOMException, isW3CAttr, isW3CDocumentType, isW3CEntity, isW3CNotation, type W3CAttr, type W3CCDATASection, type W3CComment, type W3CDOMImplementation, type W3CDocument, type W3CDocumentFragment, type W3CDocumentType, type W3CElement, type W3CEntity, type W3CEntityReference, type W3CEvent, type W3CNamedNodeMap, type W3CNode, type W3CNotation, type W3CProcessingInstruction, type W3CText } from "../../../../java/dom.ts";
import { aset, at, javaCheckCast, newArray } from "../../../../java/runtime.ts";
import type { UserDataHandler } from "../dom3/UserDataHandler.ts";
import { DOMErrorHandlerWrapper } from "../util/DOMErrorHandlerWrapper.ts";
import { XMLChar } from "../util/XMLChar.ts";
import type { Grammar } from "../xni/grammars/Grammar.ts";
import type { XMLEntityResolver } from "../xni/parser/XMLEntityResolver.ts";
import { AttrImpl } from "./AttrImpl.ts";
import { AttrNSImpl } from "./AttrNSImpl.ts";
import { CDATASectionImpl } from "./CDATASectionImpl.ts";
import type { ChildNode } from "./ChildNode.ts";
import { CommentImpl } from "./CommentImpl.ts";
import { CoreDOMImplementationImpl } from "./CoreDOMImplementationImpl.ts";
import { DOMMessageFormatter } from "./DOMMessageFormatter.ts";
import { DocumentFragmentImpl } from "./DocumentFragmentImpl.ts";
import { DocumentTypeImpl } from "./DocumentTypeImpl.ts";
import { ElementDefinitionImpl } from "./ElementDefinitionImpl.ts";
import { ElementImpl } from "./ElementImpl.ts";
import { ElementNSImpl } from "./ElementNSImpl.ts";
import { EntityImpl } from "./EntityImpl.ts";
import { EntityReferenceImpl } from "./EntityReferenceImpl.ts";
import type { NodeImpl } from "./NodeImpl.ts";
import { NodeListCache } from "./NodeListCache.ts";
import { NotationImpl } from "./NotationImpl.ts";
import { ParentNode } from "./ParentNode.ts";
import { ProcessingInstructionImpl } from "./ProcessingInstructionImpl.ts";
import { TextImpl } from "./TextImpl.ts";

const isAttrImpl = instanceTest<AttrImpl>("org.apache.xerces.dom.AttrImpl");
const isCoreDocumentImpl = instanceTest<CoreDocumentImpl>("org.apache.xerces.dom.CoreDocumentImpl");
const isCoreDocumentImpl$UserDataRecord = instanceTest<CoreDocumentImpl$UserDataRecord>("org.apache.xerces.dom.CoreDocumentImpl$UserDataRecord");
const isDocumentTypeImpl = instanceTest<DocumentTypeImpl>("org.apache.xerces.dom.DocumentTypeImpl");
const isElementImpl = instanceTest<ElementImpl>("org.apache.xerces.dom.ElementImpl");
const isEntityImpl = instanceTest<EntityImpl>("org.apache.xerces.dom.EntityImpl");
const isNodeImpl = instanceTest<NodeImpl>("org.apache.xerces.dom.NodeImpl");
const isNotationImpl = instanceTest<NotationImpl>("org.apache.xerces.dom.NotationImpl");
const isString = (o: unknown): o is string => typeof o === "string";

export class CoreDocumentImpl extends ParentNode implements W3CDocument {
  static override readonly $javaName: string = "org.apache.xerces.dom.CoreDocumentImpl";
  readonly $w3cDocument = true as const;
  /** What Class.isAssignableFrom reads (src/java/ClassLoader.ts). */
  static readonly $interfaces: readonly string[] = ["org.w3c.dom.Document"];

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#docType:Lorg/apache/xerces/dom/DocumentTypeImpl;
  protected docType: DocumentTypeImpl | null = null;
  // @port java:org.apache.xerces.dom.CoreDocumentImpl#docElement:Lorg/apache/xerces/dom/ElementImpl;
  protected docElement: ElementImpl | null = null;
  // @port java:org.apache.xerces.dom.CoreDocumentImpl#fFreeNLCache:Lorg/apache/xerces/dom/NodeListCache;
  fFreeNLCache: NodeListCache | null = null;
  // @port java:org.apache.xerces.dom.CoreDocumentImpl#encoding:Ljava/lang/String;
  protected encoding$$CoreDocumentImpl: string | null = null;
  // @port java:org.apache.xerces.dom.CoreDocumentImpl#actualEncoding:Ljava/lang/String;
  protected actualEncoding$$CoreDocumentImpl: string | null = null;
  // @port java:org.apache.xerces.dom.CoreDocumentImpl#version:Ljava/lang/String;
  protected version$$CoreDocumentImpl: string | null = null;
  // @port java:org.apache.xerces.dom.CoreDocumentImpl#standalone:Z
  protected standalone: boolean = false;
  // @port java:org.apache.xerces.dom.CoreDocumentImpl#fDocumentURI:Ljava/lang/String;
  protected fDocumentURI: string | null = null;
  // @port java:org.apache.xerces.dom.CoreDocumentImpl#fErrorHandlerWrapper:Lorg/apache/xerces/util/DOMErrorHandlerWrapper;
  protected fErrorHandlerWrapper: DOMErrorHandlerWrapper | null = null;
  // @port java:org.apache.xerces.dom.CoreDocumentImpl#userData:Ljava/util/Hashtable;
  protected userData: JavaHashtable<unknown, unknown> | null = null;
  // @port java:org.apache.xerces.dom.CoreDocumentImpl#identifiers:Ljava/util/Hashtable;
  protected identifiers: JavaHashtable<unknown, unknown> | null = null;
  // @port java:org.apache.xerces.dom.CoreDocumentImpl#features:S
  protected features: number = 0;
  // @port java:org.apache.xerces.dom.CoreDocumentImpl#domNormalizer:Lorg/apache/xerces/dom/DOMNormalizer;
  protected domNormalizer: unknown = null;
  // @port java:org.apache.xerces.dom.CoreDocumentImpl#fConfiguration:Lorg/apache/xerces/dom/DOMValidationConfiguration;
  protected fConfiguration: unknown = null;
  // @port java:org.apache.xerces.dom.CoreDocumentImpl#fSymbolTable:Lorg/apache/xerces/util/ShadowedSymbolTable;
  protected fSymbolTable: unknown = null;
  // @port java:org.apache.xerces.dom.CoreDocumentImpl#fEntityResolver:Lorg/apache/xerces/xni/parser/XMLEntityResolver;
  protected fEntityResolver: XMLEntityResolver | null = null;
  // @port java:org.apache.xerces.dom.CoreDocumentImpl#fGrammar:Lorg/apache/xerces/xni/grammars/Grammar;
  protected fGrammar: Grammar | null = null;
  // @port java:org.apache.xerces.dom.CoreDocumentImpl#kidOK:[I
  private static kidOK: number[] | null = null;
  // @port java:org.apache.xerces.dom.CoreDocumentImpl#changes:I
  protected changes$$CoreDocumentImpl: number = 0;
  // @port java:org.apache.xerces.dom.CoreDocumentImpl#allowGrammarAccess:Z
  // Protected in Java, whose package access lets the deferred classes use it; TypeScript has none.
  allowGrammarAccess: boolean = false;
  // @port java:org.apache.xerces.dom.CoreDocumentImpl#errorChecking:Z
  errorChecking: boolean = false;

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#<clinit>()V
  static $clinit(): void {
    CoreDocumentImpl.kidOK = newArray<number>(13, 0);
    aset(CoreDocumentImpl.kidOK, 9, 1410);
    aset(CoreDocumentImpl.kidOK, 1, 442);
    aset(CoreDocumentImpl.kidOK, 5, 442);
    aset(CoreDocumentImpl.kidOK, 6, 442);
    aset(CoreDocumentImpl.kidOK, 11, 442);
    aset(CoreDocumentImpl.kidOK, 2, 40);
    aset(CoreDocumentImpl.kidOK, 12, 0);
    aset(CoreDocumentImpl.kidOK, 4, 0);
    aset(CoreDocumentImpl.kidOK, 3, 0);
    aset(CoreDocumentImpl.kidOK, 8, 0);
    aset(CoreDocumentImpl.kidOK, 7, 0);
    aset(CoreDocumentImpl.kidOK, 10, 0);
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#<init>()V
  protected init$(): void {
    this.init$Z(false);
  }
  static new$(): CoreDocumentImpl {
    const o = new CoreDocumentImpl();
    o.init$();
    return o;
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#<init>(Z)V
  protected init$Z(var1: boolean): void {
    super.init$O(null);
    this.fErrorHandlerWrapper = DOMErrorHandlerWrapper.new$();
    this.features = 0;
    this.domNormalizer = null;
    this.fConfiguration = null;
    this.fSymbolTable = null;
    this.fEntityResolver = null;
    this.fGrammar = null;
    this.changes$$CoreDocumentImpl = 0;
    this.errorChecking = true;
    this.ownerDocument$$ParentNode = this;
    this.allowGrammarAccess = var1;
    this.features = ((this.features | 1) << 16) >> 16;
    this.features = ((this.features | 4) << 16) >> 16;
    this.features = ((this.features | 64) << 16) >> 16;
    this.features = ((this.features | 2) << 16) >> 16;
    this.features = ((this.features | 8) << 16) >> 16;
    this.features = ((this.features | 16) << 16) >> 16;
    this.features = ((this.features | 32) << 16) >> 16;
  }
  static new$Z(var1: boolean): CoreDocumentImpl {
    const o = new CoreDocumentImpl();
    o.init$Z(var1);
    return o;
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#getOwnerDocument()Lorg/w3c/dom/Document;
  override getOwnerDocument(): W3CDocument | null {
    return null;
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#getNodeType()S
  getNodeType(): number {
    return 9;
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#getNodeName()Ljava/lang/String;
  getNodeName(): string | null {
    return "#document";
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#cloneNode(Z)Lorg/w3c/dom/Node;
  override cloneNode(var1: boolean): W3CNode | null {
    const var2 = CoreDocumentImpl.new$();
    this.callUserDataHandlers(this, var2, 1);
    this.cloneNode$OZ(var2, var1);
    return var2;
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#cloneNode(Lorg/apache/xerces/dom/CoreDocumentImpl;Z)V
  protected cloneNode$OZ(var1: CoreDocumentImpl | null, var2: boolean): void {
    if (this.needsSyncChildren$()) {
      this.synchronizeChildren$();
    }
    if (var2) {
      let var3: JavaHashtable<unknown, unknown> | null = null;
      if (this.identifiers !== null) {
        var3 = new JavaHashtable<unknown, unknown>();
        const var4 = this.identifiers!.keys();
        while (var4!.hasMoreElements()) {
          const var5 = var4!.nextElement();
          var3!.put(this.identifiers!.get(var5), var5);
        }
      }
      for (let var6: ChildNode | null = this.firstChild; var6 !== null; var6 = var6!.nextSibling) {
        var1!.appendChild(var1!.importNode$OZZO(var6, true, true, var3));
      }
    }
    var1!.allowGrammarAccess = this.allowGrammarAccess;
    var1!.errorChecking = this.errorChecking;
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#insertBefore(Lorg/w3c/dom/Node;Lorg/w3c/dom/Node;)Lorg/w3c/dom/Node;
  override insertBefore(var1: W3CNode | null, var2: W3CNode | null): W3CNode | null {
    const var3 = var1!.getNodeType();
    if (!this.errorChecking || (var3 !== 1 || this.docElement === null) && (var3 !== 10 || this.docType === null)) {
      if (var1!.getOwnerDocument() === null && isDocumentTypeImpl(var1)) {
        javaCheckCast(var1, isDocumentTypeImpl, "org.apache.xerces.dom.DocumentTypeImpl")!.ownerDocument$$ParentNode = this;
      }
      super.insertBefore(var1, var2);
      if (var3 === 1) {
        this.docElement = javaCheckCast(var1, isElementImpl, "org.apache.xerces.dom.ElementImpl");
      } else if (var3 === 10) {
        this.docType = javaCheckCast(var1, isDocumentTypeImpl, "org.apache.xerces.dom.DocumentTypeImpl");
      }
      return var1;
    } else {
      const var4 = DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "HIERARCHY_REQUEST_ERR", null);
      throw DOMException.new$HS(3, var4);
    }
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#removeChild(Lorg/w3c/dom/Node;)Lorg/w3c/dom/Node;
  override removeChild(var1: W3CNode | null): W3CNode | null {
    super.removeChild(var1);
    const var2 = var1!.getNodeType();
    if (var2 === 1) {
      this.docElement = null;
    } else if (var2 === 10) {
      this.docType = null;
    }
    return var1;
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#createAttribute(Ljava/lang/String;)Lorg/w3c/dom/Attr;
  createAttribute(var1: string | null): W3CAttr | null {
    if (this.errorChecking && !CoreDocumentImpl.isXMLName(var1)) {
      throw DOMException.new$HS(5, "DOM002 Illegal character");
    } else {
      return AttrImpl.new$OS(this, var1);
    }
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#createCDATASection(Ljava/lang/String;)Lorg/w3c/dom/CDATASection;
  createCDATASection(var1: string | null): W3CCDATASection | null {
    return CDATASectionImpl.new$OS(this, var1);
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#createComment(Ljava/lang/String;)Lorg/w3c/dom/Comment;
  createComment(var1: string | null): W3CComment | null {
    return CommentImpl.new$OS(this, var1);
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#createDocumentFragment()Lorg/w3c/dom/DocumentFragment;
  createDocumentFragment(): W3CDocumentFragment | null {
    return DocumentFragmentImpl.new$O(this);
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#createElement(Ljava/lang/String;)Lorg/w3c/dom/Element;
  createElement(var1: string | null): W3CElement | null {
    if (this.errorChecking && !CoreDocumentImpl.isXMLName(var1)) {
      const var2 = DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "INVALID_CHARACTER_ERR", null);
      throw DOMException.new$HS(5, var2);
    } else {
      return ElementImpl.new$OS(this, var1);
    }
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#createEntityReference(Ljava/lang/String;)Lorg/w3c/dom/EntityReference;
  createEntityReference(var1: string | null): W3CEntityReference | null {
    if (this.errorChecking && !CoreDocumentImpl.isXMLName(var1)) {
      const var2 = DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "INVALID_CHARACTER_ERR", null);
      throw DOMException.new$HS(5, var2);
    } else {
      return EntityReferenceImpl.new$OS(this, var1);
    }
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#createProcessingInstruction(Ljava/lang/String;Ljava/lang/String;)Lorg/w3c/dom/ProcessingInstruction;
  createProcessingInstruction(var1: string | null, var2: string | null): W3CProcessingInstruction | null {
    if (this.errorChecking && !CoreDocumentImpl.isXMLName(var1)) {
      const var3 = DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "INVALID_CHARACTER_ERR", null);
      throw DOMException.new$HS(5, var3);
    } else {
      return ProcessingInstructionImpl.new$OSS(this, var1, var2);
    }
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#createTextNode(Ljava/lang/String;)Lorg/w3c/dom/Text;
  createTextNode(var1: string | null): W3CText | null {
    return TextImpl.new$OS(this, var1);
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#getDoctype()Lorg/w3c/dom/DocumentType;
  getDoctype(): W3CDocumentType | null {
    if (this.needsSyncChildren$()) {
      this.synchronizeChildren$();
    }
    return this.docType;
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#getDocumentElement()Lorg/w3c/dom/Element;
  getDocumentElement(): W3CElement | null {
    if (this.needsSyncChildren$()) {
      this.synchronizeChildren$();
    }
    return this.docElement;
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#getImplementation()Lorg/w3c/dom/DOMImplementation;
  getImplementation(): W3CDOMImplementation | null {
    return CoreDOMImplementationImpl.getDOMImplementation();
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#setStrictErrorChecking(Z)V
  setStrictErrorChecking(var1: boolean): void {
    this.errorChecking = var1;
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#setActualEncoding(Ljava/lang/String;)V
  setActualEncoding$S(var1: string | null): void {
    this.actualEncoding$$CoreDocumentImpl = var1;
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#setEncoding(Ljava/lang/String;)V
  setEncoding(var1: string | null): void {
    this.encoding$$CoreDocumentImpl = var1;
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#setVersion(Ljava/lang/String;)V
  setVersion(var1: string | null): void {
    this.version$$CoreDocumentImpl = var1;
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#setStandalone(Z)V
  setStandalone(var1: boolean): void {
    this.standalone = var1;
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#getDocumentURI()Ljava/lang/String;
  getDocumentURI(): string | null {
    return this.fDocumentURI;
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#getBaseURI()Ljava/lang/String;
  getBaseURI(): string | null {
    return this.fDocumentURI;
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#setDocumentURI(Ljava/lang/String;)V
  setDocumentURI(var1: string | null): void {
    this.fDocumentURI = var1;
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#setMutationEvents(Z)V
  setMutationEvents(var1: boolean): void {
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#getMutationEvents()Z
  getMutationEvents(): boolean {
    return false;
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#createDocumentType(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)Lorg/w3c/dom/DocumentType;
  createDocumentType(var1: string | null, var2: string | null, var3: string | null): W3CDocumentType | null {
    if (this.errorChecking && !CoreDocumentImpl.isXMLName(var1)) {
      const var4 = DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "INVALID_CHARACTER_ERR", null);
      throw DOMException.new$HS(5, var4);
    } else {
      return DocumentTypeImpl.new$OSSS(this, var1, var2, var3);
    }
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#createEntity(Ljava/lang/String;)Lorg/w3c/dom/Entity;
  createEntity(var1: string | null): W3CEntity | null {
    if (this.errorChecking && !CoreDocumentImpl.isXMLName(var1)) {
      const var2 = DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "INVALID_CHARACTER_ERR", null);
      throw DOMException.new$HS(5, var2);
    } else {
      return EntityImpl.new$OS(this, var1);
    }
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#createNotation(Ljava/lang/String;)Lorg/w3c/dom/Notation;
  createNotation(var1: string | null): W3CNotation | null {
    if (this.errorChecking && !CoreDocumentImpl.isXMLName(var1)) {
      const var2 = DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "INVALID_CHARACTER_ERR", null);
      throw DOMException.new$HS(5, var2);
    } else {
      return NotationImpl.new$OS(this, var1);
    }
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#createElementDefinition(Ljava/lang/String;)Lorg/apache/xerces/dom/ElementDefinitionImpl;
  createElementDefinition(var1: string | null): ElementDefinitionImpl | null {
    if (this.errorChecking && !CoreDocumentImpl.isXMLName(var1)) {
      const var2 = DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "INVALID_CHARACTER_ERR", null);
      throw DOMException.new$HS(5, var2);
    } else {
      return ElementDefinitionImpl.new$OS(this, var1);
    }
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#importNode(Lorg/w3c/dom/Node;ZZLjava/util/Hashtable;)Lorg/w3c/dom/Node;
  private importNode$OZZO(var1: W3CNode | null, var2: boolean, var3: boolean, var4: JavaHashtable<unknown, unknown> | null): W3CNode | null {
    let var5: W3CNode | null = null;
    const var6 = var1!.getNodeType();
    switch (var6) {
      case 1:
        const var25 = var1!.getOwnerDocument()!.getImplementation()!.hasFeature("XML", "2.0");
        let var20: W3CElement | null;
        if (var25 && var1!.getLocalName() !== null) {
          var20 = this.createElementNS(var1!.getNamespaceURI(), var1!.getNodeName());
        } else {
          var20 = this.createElement(var1!.getNodeName());
        }
        const var27 = var1!.getAttributes();
        if (var27 !== null) {
          const var29 = var27!.getLength();
          for (let var32: number = 0; var32 < var29; var32++) {
            const var12 = javaCheckCast(var27!.item(var32), isW3CAttr, "org.w3c.dom.Attr");
            if (var12!.getSpecified()) {
              const var13 = javaCheckCast(this.importNode$OZZO(var12, true, false, var4), isW3CAttr, "org.w3c.dom.Attr");
              if (var25 && var12!.getLocalName() !== null) {
                var20!.setAttributeNodeNS(var13);
              } else {
                var20!.setAttributeNode(var13);
              }
            }
          }
        }
        if (var4 !== null) {
          const var30 = var4!.get(var1);
          if (var30 !== null) {
            if (this.identifiers === null) {
              this.identifiers = new JavaHashtable<unknown, unknown>();
            }
            this.identifiers!.put(var30, var20);
          }
        }
        var5 = var20;
        break;
      case 2:
        if (var1!.getOwnerDocument()!.getImplementation()!.hasFeature("XML", "2.0")) {
          if (var1!.getLocalName() === null) {
            var5 = this.createAttribute(var1!.getNodeName());
          } else {
            var5 = this.createAttributeNS(var1!.getNamespaceURI(), var1!.getNodeName());
          }
          // Dead in the original: every document is Xerces's, whose two implementations both have "XML" "2.0".
          /* node:coverage ignore next */
        } else { var5 = this.createAttribute(var1!.getNodeName()); }
        if (isAttrImpl(var1)) {
          const var19 = javaCheckCast(var1, isAttrImpl, "org.apache.xerces.dom.AttrImpl");
          if (var19!.hasStringValue$()) {
            const var24 = javaCheckCast(var5, isAttrImpl, "org.apache.xerces.dom.AttrImpl");
            var24!.setValue(var19!.getValue());
            var2 = false;
          } else {
            var2 = true;
          }
          // Dead in the original: every Attr of the suite is an AttrImpl.
          /* node:coverage ignore next */
        } else if (var1!.getFirstChild() === null) { var5!.setNodeValue(var1!.getNodeValue()); var2 = false; } else { var2 = true; }
        break;
      case 3:
        var5 = this.createTextNode(var1!.getNodeValue());
        break;
      case 4:
        var5 = this.createCDATASection(var1!.getNodeValue());
        break;
      case 5:
        var5 = this.createEntityReference(var1!.getNodeName());
        var2 = false;
        break;
      case 6:
        const var18 = javaCheckCast(var1, isW3CEntity, "org.w3c.dom.Entity");
        const var23 = javaCheckCast(this.createEntity(var1!.getNodeName()), isEntityImpl, "org.apache.xerces.dom.EntityImpl");
        var23!.setPublicId(var18!.getPublicId());
        var23!.setSystemId(var18!.getSystemId());
        var23!.setNotationName(var18!.getNotationName());
        var23!.isReadOnly$Z(false);
        var5 = var23;
        break;
      case 7:
        var5 = this.createProcessingInstruction(var1!.getNodeName(), var1!.getNodeValue());
        break;
      case 8:
        var5 = this.createComment(var1!.getNodeValue());
        break;
      case 9:
      default:
        const var17 = DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "NOT_SUPPORTED_ERR", null);
        throw DOMException.new$HS(9, var17);
      case 10:
        if (!var3) {
          const var16 = DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "NOT_SUPPORTED_ERR", null);
          throw DOMException.new$HS(9, var16);
        }
        const var15 = javaCheckCast(var1, isW3CDocumentType, "org.w3c.dom.DocumentType");
        const var22 = javaCheckCast(this.createDocumentType(var15!.getNodeName(), var15!.getPublicId(), var15!.getSystemId()), isDocumentTypeImpl, "org.apache.xerces.dom.DocumentTypeImpl");
        let var9: W3CNamedNodeMap | null = var15!.getEntities();
        let var10: W3CNamedNodeMap | null = var22!.getEntities();
        if (var9 !== null) {
          for (let var11: number = 0; var11 < var9!.getLength(); var11++) {
            var10!.setNamedItem(this.importNode$OZZO(var9!.item(var11), true, false, var4));
          }
        }
        var9 = var15!.getNotations();
        var10 = var22!.getNotations();
        if (var9 !== null) {
          for (let var31: number = 0; var31 < var9!.getLength(); var31++) {
            var10!.setNamedItem(this.importNode$OZZO(var9!.item(var31), true, false, var4));
          }
        }
        var5 = var22;
        break;
      case 11:
        var5 = this.createDocumentFragment();
        break;
      case 12:
        const var7 = javaCheckCast(var1, isW3CNotation, "org.w3c.dom.Notation");
        const var8 = javaCheckCast(this.createNotation(var1!.getNodeName()), isNotationImpl, "org.apache.xerces.dom.NotationImpl");
        var8!.setPublicId(var7!.getPublicId());
        var8!.setSystemId(var7!.getSystemId());
        var5 = var8;
    }
    this.callUserDataHandlers(var1, var5, 2);
    if (var2) {
      for (let var21: W3CNode | null = var1!.getFirstChild(); var21 !== null; var21 = var21!.getNextSibling()) {
        var5!.appendChild(this.importNode$OZZO(var21, true, false, var4));
      }
    }
    if (var5!.getNodeType() === 6) {
      javaCheckCast(var5, isNodeImpl, "org.apache.xerces.dom.NodeImpl")!.setReadOnly$ZZ(true, true);
    }
    return var5;
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#putIdentifier(Ljava/lang/String;Lorg/w3c/dom/Element;)V
  putIdentifier$SO(var1: string | null, var2: W3CElement | null): void {
    if (var2 === null) {
      this.removeIdentifier(var1);
    } else {
      if (this.needsSyncData$()) {
        this.synchronizeData();
      }
      if (this.identifiers === null) {
        this.identifiers = new JavaHashtable<unknown, unknown>();
      }
      this.identifiers!.put(var1, var2);
    }
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#removeIdentifier(Ljava/lang/String;)V
  removeIdentifier(var1: string | null): void {
    if (this.needsSyncData$()) {
      this.synchronizeData();
    }
    if (this.identifiers !== null) {
      this.identifiers!.remove(var1);
    }
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#createElementNS(Ljava/lang/String;Ljava/lang/String;)Lorg/w3c/dom/Element;
  createElementNS(var1: string | null, var2: string | null): W3CElement | null {
    if (this.errorChecking && !CoreDocumentImpl.isXMLName(var2)) {
      const var3 = DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "INVALID_CHARACTER_ERR", null);
      throw DOMException.new$HS(5, var3);
    } else {
      return ElementNSImpl.new$OSS(this, var1, var2);
    }
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#createElementNS(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)Lorg/w3c/dom/Element;
  createElementNS$SSS(var1: string | null, var2: string | null, var3: string | null): W3CElement | null {
    return ElementNSImpl.new$OSSS(this, var1, var2, var3);
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#createAttributeNS(Ljava/lang/String;Ljava/lang/String;)Lorg/w3c/dom/Attr;
  createAttributeNS(var1: string | null, var2: string | null): W3CAttr | null {
    if (this.errorChecking && !CoreDocumentImpl.isXMLName(var2)) {
      const var3 = DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "INVALID_CHARACTER_ERR", null);
      throw DOMException.new$HS(5, var3);
    } else {
      return AttrNSImpl.new$OSS(this, var1, var2);
    }
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#createAttributeNS(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)Lorg/w3c/dom/Attr;
  createAttributeNS$SSS(var1: string | null, var2: string | null, var3: string | null): W3CAttr | null {
    return AttrNSImpl.new$OSSS(this, var1, var2, var3);
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#clone()Ljava/lang/Object;
  override clone(): unknown {
    const var1 = javaCheckCast(super.clone(), isCoreDocumentImpl, "org.apache.xerces.dom.CoreDocumentImpl");
    var1!.docType = null;
    var1!.docElement = null;
    return var1;
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#isXMLName(Ljava/lang/String;)Z
  static isXMLName(var0: string | null): boolean {
    return var0 === null ? false : XMLChar.isValidName(var0);
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#isKidOK(Lorg/w3c/dom/Node;Lorg/w3c/dom/Node;)Z
  isKidOK(var1: W3CNode | null, var2: W3CNode | null): boolean {
    return this.allowGrammarAccess && var1!.getNodeType() === 10 ? var2!.getNodeType() === 1 : 0 !== (at(CoreDocumentImpl.kidOK, var1!.getNodeType()) & 1 << var2!.getNodeType());
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#changed()V
  override changed(): void {
    this.changes$$CoreDocumentImpl++;
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#getNodeListCache(Lorg/apache/xerces/dom/ParentNode;)Lorg/apache/xerces/dom/NodeListCache;
  getNodeListCache(var1: ParentNode | null): NodeListCache | null {
    if (this.fFreeNLCache === null) {
      return NodeListCache.new$O(var1);
    } else {
      const var2 = this.fFreeNLCache;
      this.fFreeNLCache = this.fFreeNLCache!.next;
      var2!.fChild = null;
      var2!.fChildIndex = -1;
      var2!.fLength = -1;
      if (var2!.fOwner !== null) {
        var2!.fOwner!.fNodeListCache = null;
      }
      var2!.fOwner = var1;
      return var2;
    }
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#freeNodeListCache(Lorg/apache/xerces/dom/NodeListCache;)V
  freeNodeListCache(var1: NodeListCache | null): void {
    var1!.next = this.fFreeNLCache;
    this.fFreeNLCache = var1;
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#callUserDataHandlers(Lorg/w3c/dom/Node;Lorg/w3c/dom/Node;S)V
  callUserDataHandlers(var1: W3CNode | null, var2: W3CNode | null, var3: number): void {
    if (this.userData !== null) {
      const var4 = javaCheckCast(this.userData!.get(var1), isJavaHashtable, "java.util.Hashtable");
      if (var4 !== null && !var4!.isEmpty()) {
        const var5 = var4!.keys();
        while (var5!.hasMoreElements()) {
          const var6 = javaCheckCast(var5!.nextElement(), isString, "java.lang.String");
          const var7 = javaCheckCast(var4!.get(var6), isCoreDocumentImpl$UserDataRecord, "org.apache.xerces.dom.CoreDocumentImpl$UserDataRecord");
          if (var7!.fHandler !== null) {
            var7!.fHandler!.handle(var3, var6, var7!.fData, var1, var2);
          }
        }
      }
    }
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#dispatchEvent(Lorg/apache/xerces/dom/NodeImpl;Lorg/w3c/dom/events/Event;)Z
  dispatchEvent$OO(var1: NodeImpl | null, var2: W3CEvent | null): boolean {
    return false;
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#replacedText(Lorg/apache/xerces/dom/NodeImpl;)V
  replacedText(var1: NodeImpl | null): void {
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#modifyingCharacterData(Lorg/apache/xerces/dom/NodeImpl;)V
  modifyingCharacterData(var1: NodeImpl | null): void {
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#modifiedCharacterData(Lorg/apache/xerces/dom/NodeImpl;Ljava/lang/String;Ljava/lang/String;)V
  modifiedCharacterData(var1: NodeImpl | null, var2: string | null, var3: string | null): void {
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#insertingNode(Lorg/apache/xerces/dom/NodeImpl;Z)V
  insertingNode(var1: NodeImpl | null, var2: boolean): void {
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#insertedNode(Lorg/apache/xerces/dom/NodeImpl;Lorg/apache/xerces/dom/NodeImpl;Z)V
  insertedNode(var1: NodeImpl | null, var2: NodeImpl | null, var3: boolean): void {
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#removingNode(Lorg/apache/xerces/dom/NodeImpl;Lorg/apache/xerces/dom/NodeImpl;Z)V
  removingNode(var1: NodeImpl | null, var2: NodeImpl | null, var3: boolean): void {
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#removedNode(Lorg/apache/xerces/dom/NodeImpl;Z)V
  removedNode(var1: NodeImpl | null, var2: boolean): void {
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#modifiedAttrValue(Lorg/apache/xerces/dom/AttrImpl;Ljava/lang/String;)V
  modifiedAttrValue(var1: AttrImpl | null, var2: string | null): void {
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#setAttrNode(Lorg/apache/xerces/dom/AttrImpl;Lorg/apache/xerces/dom/AttrImpl;)V
  setAttrNode(var1: AttrImpl | null, var2: AttrImpl | null): void {
  }

  // @port java:org.apache.xerces.dom.CoreDocumentImpl#removedAttrNode(Lorg/apache/xerces/dom/AttrImpl;Lorg/apache/xerces/dom/NodeImpl;Ljava/lang/String;)V
  removedAttrNode(var1: AttrImpl | null, var2: NodeImpl | null, var3: string | null): void {
  }
}

// @port java:org.apache.xerces.dom.CoreDocumentImpl$UserDataRecord
export class CoreDocumentImpl$UserDataRecord {
  static readonly $javaName: string = "org.apache.xerces.dom.CoreDocumentImpl$UserDataRecord";

  // @port java:org.apache.xerces.dom.CoreDocumentImpl$UserDataRecord#fData:Ljava/lang/Object;
  fData: unknown = null;
  // @port java:org.apache.xerces.dom.CoreDocumentImpl$UserDataRecord#fHandler:Lorg/apache/xerces/dom3/UserDataHandler;
  fHandler: UserDataHandler | null = null;
}

registerClass(CoreDocumentImpl);
registerClass(CoreDocumentImpl$UserDataRecord);
