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
// Translated from port/decompiled/vineflower/xercesImpl/org/apache/xerces/dom/ElementImpl.java.
//
// Split (translation-conventions.md section 2): the members step 3 needs (scripts/sax-frontier.ts,
// domRequired). Still to come, with the steps that need them: the constructor(), getAttribute(String),
// setOwnerDocument(CoreDocumentImpl).
//
import { instanceTest, registerClass } from "../../../../java/classes.ts";
import { DOMException, isW3CAttr, type W3CAttr, type W3CElement, type W3CAttributes, type W3CNode } from "../../../../java/dom.ts";
import { javaCheckCast, javaSubstring } from "../../../../java/runtime.ts";
import type { AttrImpl } from "./AttrImpl.ts";
import { AttributeMap } from "./AttributeMap.ts";
import type { CoreDocumentImpl } from "./CoreDocumentImpl.ts";
import { DOMMessageFormatter } from "./DOMMessageFormatter.ts";
import type { DocumentTypeImpl } from "./DocumentTypeImpl.ts";
import type { ElementDefinitionImpl } from "./ElementDefinitionImpl.ts";
import type { NamedNodeMapImpl } from "./NamedNodeMapImpl.ts";
import { ParentNode } from "./ParentNode.ts";

const isAttrImpl = instanceTest<AttrImpl>("org.apache.xerces.dom.AttrImpl");
const isAttributeMap = instanceTest<AttributeMap>("org.apache.xerces.dom.AttributeMap");
const isDocumentTypeImpl = instanceTest<DocumentTypeImpl>("org.apache.xerces.dom.DocumentTypeImpl");
const isElementDefinitionImpl = instanceTest<ElementDefinitionImpl>("org.apache.xerces.dom.ElementDefinitionImpl");
const isElementImpl = instanceTest<ElementImpl>("org.apache.xerces.dom.ElementImpl");
const isNamedNodeMapImpl = instanceTest<NamedNodeMapImpl>("org.apache.xerces.dom.NamedNodeMapImpl");

export class ElementImpl extends ParentNode implements W3CElement {
  static override readonly $javaName: string = "org.apache.xerces.dom.ElementImpl";
  readonly $w3cElement = true as const;

  // @port java:org.apache.xerces.dom.ElementImpl#name:Ljava/lang/String;
  protected name$$ElementImpl: string | null = null;
  // @port java:org.apache.xerces.dom.ElementImpl#attributes:Lorg/apache/xerces/dom/AttributeMap;
  protected attributes$$ElementImpl: AttributeMap | null = null;

  // @port java:org.apache.xerces.dom.ElementImpl#<init>(Lorg/apache/xerces/dom/CoreDocumentImpl;Ljava/lang/String;)V
  protected init$OS(var1: CoreDocumentImpl | null, var2: string | null): void {
    super.init$O(var1);
    this.name$$ElementImpl = var2;
    this.needsSyncData$Z(true);
  }
  static new$OS(var1: CoreDocumentImpl | null, var2: string | null): ElementImpl {
    const o = new ElementImpl();
    o.init$OS(var1, var2);
    return o;
  }

  // @port java:org.apache.xerces.dom.ElementImpl#getNodeType()S
  getNodeType(): number {
    return 1;
  }

  // @port java:org.apache.xerces.dom.ElementImpl#getNodeName()Ljava/lang/String;
  getNodeName(): string | null {
    if (this.needsSyncData$()) {
      this.synchronizeData();
    }
    return this.name$$ElementImpl;
  }

  // @port java:org.apache.xerces.dom.ElementImpl#getAttributes()Lorg/w3c/dom/NamedNodeMap;
  override getAttributes(): W3CAttributes | null {
    if (this.needsSyncData$()) {
      this.synchronizeData();
    }
    if (this.attributes$$ElementImpl === null) {
      this.attributes$$ElementImpl = AttributeMap.new$OO(this, null);
    }
    return this.attributes$$ElementImpl;
  }

  // @port java:org.apache.xerces.dom.ElementImpl#cloneNode(Z)Lorg/w3c/dom/Node;
  override cloneNode(var1: boolean): W3CNode | null {
    const var2 = javaCheckCast(super.cloneNode(var1), isElementImpl, "org.apache.xerces.dom.ElementImpl");
    if (this.attributes$$ElementImpl !== null) {
      var2!.attributes$$ElementImpl = javaCheckCast(this.attributes$$ElementImpl!.cloneMap$NodeImpl(var2), isAttributeMap, "org.apache.xerces.dom.AttributeMap");
    }
    return var2;
  }

  // @port java:org.apache.xerces.dom.ElementImpl#getAttributeNode(Ljava/lang/String;)Lorg/w3c/dom/Attr;
  getAttributeNode(var1: string | null): W3CAttr | null {
    if (this.needsSyncData$()) {
      this.synchronizeData();
    }
    return this.attributes$$ElementImpl === null ? null : javaCheckCast(this.attributes$$ElementImpl!.getNamedItem(var1), isW3CAttr, "org.w3c.dom.Attr");
  }

  // @port java:org.apache.xerces.dom.ElementImpl#setAttribute(Ljava/lang/String;Ljava/lang/String;)V
  setAttribute(var1: string | null, var2: string | null): void {
    if (this.ownerDocument$$ParentNode!.errorChecking && this.isReadOnly$()) {
      const var5 = DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "NO_MODIFICATION_ALLOWED_ERR", null);
      throw DOMException.new$HS(7, var5);
    } else {
      if (this.needsSyncData$()) {
        this.synchronizeData();
      }
      let var3: W3CAttr | null = this.getAttributeNode(var1);
      if (var3 === null) {
        var3 = this.getOwnerDocument()!.createAttribute(var1);
        if (this.attributes$$ElementImpl === null) {
          this.attributes$$ElementImpl = AttributeMap.new$OO(this, null);
        }
        var3!.setNodeValue(var2);
        this.attributes$$ElementImpl!.setNamedItem(var3);
      } else {
        var3!.setNodeValue(var2);
      }
    }
  }

  // @port java:org.apache.xerces.dom.ElementImpl#setAttributeNode(Lorg/w3c/dom/Attr;)Lorg/w3c/dom/Attr;
  setAttributeNode(var1: W3CAttr | null): W3CAttr | null {
    if (this.needsSyncData$()) {
      this.synchronizeData();
    }
    if (this.ownerDocument$$ParentNode!.errorChecking) {
      if (this.isReadOnly$()) {
        const var3 = DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "NO_MODIFICATION_ALLOWED_ERR", null);
        throw DOMException.new$HS(7, var3);
      }
      if (var1!.getOwnerDocument() !== this.ownerDocument$$ParentNode) {
        const var2 = DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "WRONG_DOCUMENT_ERR", null);
        throw DOMException.new$HS(4, var2);
      }
    }
    if (this.attributes$$ElementImpl === null) {
      this.attributes$$ElementImpl = AttributeMap.new$OO(this, null);
    }
    return javaCheckCast(this.attributes$$ElementImpl!.setNamedItem(var1), isW3CAttr, "org.w3c.dom.Attr");
  }

  // @port java:org.apache.xerces.dom.ElementImpl#setAttributeNS(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)V
  setAttributeNS(var1: string | null, var2: string | null, var3: string | null): void {
    if (this.ownerDocument$$ParentNode!.errorChecking && this.isReadOnly$()) {
      const var8 = DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "NO_MODIFICATION_ALLOWED_ERR", null);
      throw DOMException.new$HS(7, var8);
    } else {
      if (this.needsSyncData$()) {
        this.synchronizeData();
      }
      const var4 = var2!.indexOf(":");
      let var6: string | null;
      if (var4 < 0) {
        const var5: unknown = null;
        var6 = var2;
      } else {
        const var9 = javaSubstring(var2!, 0, var4);
        var6 = javaSubstring(var2!, var4 + 1);
      }
      let var7: W3CAttr | null = this.getAttributeNodeNS(var1, var6);
      if (var7 === null) {
        var7 = this.getOwnerDocument()!.createAttributeNS(var1, var2);
        if (this.attributes$$ElementImpl === null) {
          this.attributes$$ElementImpl = AttributeMap.new$OO(this, null);
        }
        var7!.setNodeValue(var3);
        this.attributes$$ElementImpl!.setNamedItemNS(var7);
      } else {
        var7!.setNodeValue(var3);
      }
    }
  }

  // @port java:org.apache.xerces.dom.ElementImpl#getAttributeNodeNS(Ljava/lang/String;Ljava/lang/String;)Lorg/w3c/dom/Attr;
  getAttributeNodeNS(var1: string | null, var2: string | null): W3CAttr | null {
    if (this.needsSyncData$()) {
      this.synchronizeData();
    }
    return this.attributes$$ElementImpl === null ? null : javaCheckCast(this.attributes$$ElementImpl!.getNamedItemNS(var1, var2), isW3CAttr, "org.w3c.dom.Attr");
  }

  // @port java:org.apache.xerces.dom.ElementImpl#setAttributeNodeNS(Lorg/w3c/dom/Attr;)Lorg/w3c/dom/Attr;
  setAttributeNodeNS(var1: W3CAttr | null): W3CAttr | null {
    if (this.needsSyncData$()) {
      this.synchronizeData();
    }
    if (this.ownerDocument$$ParentNode!.errorChecking) {
      if (this.isReadOnly$()) {
        const var3 = DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "NO_MODIFICATION_ALLOWED_ERR", null);
        throw DOMException.new$HS(7, var3);
      }
      if (var1!.getOwnerDocument() !== this.ownerDocument$$ParentNode) {
        const var2 = DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "WRONG_DOCUMENT_ERR", null);
        throw DOMException.new$HS(4, var2);
      }
    }
    if (this.attributes$$ElementImpl === null) {
      this.attributes$$ElementImpl = AttributeMap.new$OO(this, null);
    }
    return javaCheckCast(this.attributes$$ElementImpl!.setNamedItemNS(var1), isW3CAttr, "org.w3c.dom.Attr");
  }

  // @port java:org.apache.xerces.dom.ElementImpl#setReadOnly(ZZ)V
  override setReadOnly$ZZ(var1: boolean, var2: boolean): void {
    super.setReadOnly$ZZ(var1, var2);
    if (this.attributes$$ElementImpl !== null) {
      this.attributes$$ElementImpl!.setReadOnly(var1, true);
    }
  }

  // @port java:org.apache.xerces.dom.ElementImpl#setIdAttributeNode(Lorg/w3c/dom/Attr;)V
  setIdAttributeNode$O(var1: W3CAttr | null): void {
    if (this.needsSyncData$()) {
      this.synchronizeData();
    }
    if (this.ownerDocument$$ParentNode!.errorChecking) {
      if (this.isReadOnly$()) {
        const var3 = DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "NO_MODIFICATION_ALLOWED_ERR", null);
        throw DOMException.new$HS(7, var3);
      }
      if (var1!.getOwnerElement() !== this) {
        const var2 = DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "NOT_FOUND_ERR", null);
        throw DOMException.new$HS(8, var2);
      }
    }
    javaCheckCast(var1, isAttrImpl, "org.apache.xerces.dom.AttrImpl")!.isIdAttribute$Z(true);
    this.ownerDocument$$ParentNode!.putIdentifier$SO(var1!.getValue(), this);
  }

  // @port java:org.apache.xerces.dom.ElementImpl#synchronizeData()V
  protected override synchronizeData(): void {
    this.needsSyncData$Z(false);
    const var1 = this.ownerDocument$$ParentNode!.getMutationEvents();
    this.ownerDocument$$ParentNode!.setMutationEvents(false);
    this.setupDefaultAttributes();
    this.ownerDocument$$ParentNode!.setMutationEvents(var1);
  }

  // @port java:org.apache.xerces.dom.ElementImpl#setupDefaultAttributes()V
  protected setupDefaultAttributes(): void {
    const var1 = this.getDefaultAttributes();
    if (var1 !== null) {
      this.attributes$$ElementImpl = AttributeMap.new$OO(this, var1);
    }
  }

  // @port java:org.apache.xerces.dom.ElementImpl#getDefaultAttributes()Lorg/apache/xerces/dom/NamedNodeMapImpl;
  getDefaultAttributes(): NamedNodeMapImpl | null {
    const var1 = javaCheckCast(this.ownerDocument$$ParentNode!.getDoctype(), isDocumentTypeImpl, "org.apache.xerces.dom.DocumentTypeImpl");
    if (var1 === null) {
      return null;
    } else {
      const var2 = javaCheckCast(var1!.getElements()!.getNamedItem(this.getNodeName()), isElementDefinitionImpl, "org.apache.xerces.dom.ElementDefinitionImpl");
      return var2 === null ? null : javaCheckCast(var2!.getAttributes(), isNamedNodeMapImpl, "org.apache.xerces.dom.NamedNodeMapImpl");
    }
  }
}

registerClass(ElementImpl);
