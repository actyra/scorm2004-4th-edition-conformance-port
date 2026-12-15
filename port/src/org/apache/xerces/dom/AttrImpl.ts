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
// Translated from port/decompiled/vineflower/xercesImpl/org/apache/xerces/dom/AttrImpl.java.
//
// Split (translation-conventions.md section 2): the members step 3 needs (scripts/sax-frontier.ts,
// domRequired). Still to come, with the steps that need them: the constructor(),
// setOwnerDocument(CoreDocumentImpl).
//
import { instanceTest, registerClass } from "../../../../java/classes.ts";
import { JavaStringBuffer } from "../../../../java/StringBuffer.ts";
import { DOMException, isW3CElement, isW3CNode, type W3CAttr, type W3CElement, type W3CNode, type W3CNodeList } from "../../../../java/dom.ts";
import { javaCheckCast } from "../../../../java/runtime.ts";
import type { ChildNode } from "./ChildNode.ts";
import type { CoreDocumentImpl } from "./CoreDocumentImpl.ts";
import { DOMMessageFormatter } from "./DOMMessageFormatter.ts";
import { NodeImpl } from "./NodeImpl.ts";
import type { TextImpl } from "./TextImpl.ts";

const isAttrImpl = instanceTest<AttrImpl>("org.apache.xerces.dom.AttrImpl");
const isChildNode = instanceTest<ChildNode>("org.apache.xerces.dom.ChildNode");
const isNodeImpl = instanceTest<NodeImpl>("org.apache.xerces.dom.NodeImpl");
const isTextImpl = instanceTest<TextImpl>("org.apache.xerces.dom.TextImpl");
const isString = (o: unknown): o is string => typeof o === "string";

export class AttrImpl extends NodeImpl implements W3CAttr {
  static override readonly $javaName: string = "org.apache.xerces.dom.AttrImpl";
  readonly $w3cAttr = true as const;

  // @port java:org.apache.xerces.dom.AttrImpl#value:Ljava/lang/Object;
  // Protected in Java, whose package access lets the deferred classes use it; TypeScript has none.
  value: unknown = null;
  // @port java:org.apache.xerces.dom.AttrImpl#name:Ljava/lang/String;
  protected name$$AttrImpl: string | null = null;
  // @port java:org.apache.xerces.dom.AttrImpl#textNode:Lorg/apache/xerces/dom/TextImpl;
  protected static textNode: TextImpl | null = null;

  // @port java:org.apache.xerces.dom.AttrImpl#<clinit>()V
  static $clinit(): void {
    AttrImpl.textNode = null;
  }

  // @port java:org.apache.xerces.dom.AttrImpl#<init>(Lorg/apache/xerces/dom/CoreDocumentImpl;Ljava/lang/String;)V
  protected init$OS(var1: CoreDocumentImpl | null, var2: string | null): void {
    super.init$O(var1);
    this.value = null;
    this.name$$AttrImpl = var2;
    this.isSpecified$Z(true);
    this.hasStringValue$Z(true);
  }
  static new$OS(var1: CoreDocumentImpl | null, var2: string | null): AttrImpl {
    const o = new AttrImpl();
    o.init$OS(var1, var2);
    return o;
  }

  // @port java:org.apache.xerces.dom.AttrImpl#makeChildNode()V
  protected makeChildNode(): void {
    if (this.hasStringValue$()) {
      if (this.value !== null) {
        const var1 = javaCheckCast(this.ownerDocument()!.createTextNode(javaCheckCast(this.value, isString, "java.lang.String")), isTextImpl, "org.apache.xerces.dom.TextImpl");
        this.value = var1;
        var1!.isFirstChild$Z(true);
        var1!.previousSibling$$ChildNode = var1;
        var1!.ownerNode = this;
        var1!.isOwned$Z(true);
      }
      this.hasStringValue$Z(false);
    }
  }

  // @port java:org.apache.xerces.dom.AttrImpl#setIdAttribute(Z)V
  setIdAttribute$Z(var1: boolean): void {
    this.isIdAttribute$Z(var1);
  }

  // @port java:org.apache.xerces.dom.AttrImpl#cloneNode(Z)Lorg/w3c/dom/Node;
  override cloneNode(var1: boolean): W3CNode | null {
    if (this.needsSyncChildren$()) {
      this.synchronizeChildren$();
    }
    const var2 = javaCheckCast(super.cloneNode(var1), isAttrImpl, "org.apache.xerces.dom.AttrImpl");
    if (!var2!.hasStringValue$()) {
      var2!.value = null;
      for (let var3: W3CNode | null = javaCheckCast(this.value, isW3CNode, "org.w3c.dom.Node"); var3 !== null; var3 = var3!.getNextSibling()) {
        var2!.appendChild(var3!.cloneNode(true));
      }
    }
    var2!.isSpecified$Z(true);
    return var2;
  }

  // @port java:org.apache.xerces.dom.AttrImpl#getNodeType()S
  getNodeType(): number {
    return 2;
  }

  // @port java:org.apache.xerces.dom.AttrImpl#getNodeName()Ljava/lang/String;
  getNodeName(): string | null {
    if (this.needsSyncData$()) {
      this.synchronizeData();
    }
    return this.name$$AttrImpl;
  }

  // @port java:org.apache.xerces.dom.AttrImpl#setNodeValue(Ljava/lang/String;)V
  override setNodeValue(var1: string | null): void {
    this.setValue(var1);
  }

  // @port java:org.apache.xerces.dom.AttrImpl#getNodeValue()Ljava/lang/String;
  override getNodeValue(): string | null {
    return this.getValue();
  }

  // @port java:org.apache.xerces.dom.AttrImpl#getName()Ljava/lang/String;
  getName(): string | null {
    if (this.needsSyncData$()) {
      this.synchronizeData();
    }
    return this.name$$AttrImpl;
  }

  // @port java:org.apache.xerces.dom.AttrImpl#setValue(Ljava/lang/String;)V
  setValue(var1: string | null): void {
    if (this.isReadOnly$()) {
      const var6 = DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "NO_MODIFICATION_ALLOWED_ERR", null);
      throw DOMException.new$HS(7, var6);
    } else {
      const var2 = this.ownerDocument();
      const var3 = this.getOwnerElement();
      let var4: string | null = "";
      if (this.needsSyncData$()) {
        this.synchronizeData();
      }
      if (this.needsSyncChildren$()) {
        this.synchronizeChildren$();
      }
      if (this.value !== null) {
        if (var2!.getMutationEvents()) {
          if (this.hasStringValue$()) {
            var4 = javaCheckCast(this.value, isString, "java.lang.String");
            if (AttrImpl.textNode === null) {
              AttrImpl.textNode = javaCheckCast(var2!.createTextNode(javaCheckCast(this.value, isString, "java.lang.String")), isTextImpl, "org.apache.xerces.dom.TextImpl");
            } else {
              AttrImpl.textNode!.data = javaCheckCast(this.value, isString, "java.lang.String");
            }
            this.value = AttrImpl.textNode;
            AttrImpl.textNode!.isFirstChild$Z(true);
            AttrImpl.textNode!.previousSibling$$ChildNode = AttrImpl.textNode;
            AttrImpl.textNode!.ownerNode = this;
            AttrImpl.textNode!.isOwned$Z(true);
            this.hasStringValue$Z(false);
            this.internalRemoveChild(AttrImpl.textNode, true);
          } else {
            var4 = this.getValue();
            while (this.value !== null) {
              this.internalRemoveChild(javaCheckCast(this.value, isW3CNode, "org.w3c.dom.Node"), true);
            }
          }
        } else {
          if (this.hasStringValue$()) {
            var4 = javaCheckCast(this.value, isString, "java.lang.String");
          } else {
            var4 = this.getValue();
            const var5 = javaCheckCast(this.value, isChildNode, "org.apache.xerces.dom.ChildNode");
            var5!.previousSibling$$ChildNode = null;
            var5!.isFirstChild$Z(false);
            var5!.ownerNode = var2;
          }
          this.value = null;
          this.needsSyncChildren$Z(false);
        }
        if (this.isIdAttribute$() && var3 !== null) {
          var2!.removeIdentifier(var4);
        }
      }
      this.isSpecified$Z(true);
      if (var2!.getMutationEvents()) {
        this.internalInsertBefore(var2!.createTextNode(var1), null, true);
        this.hasStringValue$Z(false);
        var2!.modifiedAttrValue(this, var4);
      } else {
        this.value = var1;
        this.hasStringValue$Z(true);
        this.changed();
      }
      if (this.isIdAttribute$() && var3 !== null) {
        var2!.putIdentifier$SO(var1, var3);
      }
    }
  }

  // @port java:org.apache.xerces.dom.AttrImpl#getValue()Ljava/lang/String;
  getValue(): string | null {
    if (this.needsSyncData$()) {
      this.synchronizeData();
    }
    if (this.needsSyncChildren$()) {
      this.synchronizeChildren$();
    }
    if (this.value === null) {
      return "";
    } else if (this.hasStringValue$()) {
      return javaCheckCast(this.value, isString, "java.lang.String");
    } else {
      const var1 = javaCheckCast(this.value, isChildNode, "org.apache.xerces.dom.ChildNode");
      let var2: ChildNode | null = var1!.nextSibling;
      if (var2 === null) {
        return var1!.getNodeValue();
      } else {
        let var3: JavaStringBuffer | null;
        for (var3 = JavaStringBuffer.new$S(var1!.getNodeValue()); var2 !== null; var2 = var2!.nextSibling) {
          var3!.append(var2!.getNodeValue());
        }
        return var3!.toString();
      }
    }
  }

  // @port java:org.apache.xerces.dom.AttrImpl#getSpecified()Z
  getSpecified(): boolean {
    if (this.needsSyncData$()) {
      this.synchronizeData();
    }
    return this.isSpecified$();
  }

  // @port java:org.apache.xerces.dom.AttrImpl#getOwnerElement()Lorg/w3c/dom/Element;
  getOwnerElement(): W3CElement | null {
    return javaCheckCast(this.isOwned$() ? this.ownerNode : null, isW3CElement, "org.w3c.dom.Element");
  }

  // @port java:org.apache.xerces.dom.AttrImpl#setSpecified(Z)V
  setSpecified(var1: boolean): void {
    if (this.needsSyncData$()) {
      this.synchronizeData();
    }
    this.isSpecified$Z(var1);
  }

  // @port java:org.apache.xerces.dom.AttrImpl#toString()Ljava/lang/String;
  override toString(): string {
    return this.getName() + "=\"" + this.getValue() + "\"";
  }

  // @port java:org.apache.xerces.dom.AttrImpl#hasChildNodes()Z
  override hasChildNodes(): boolean {
    if (this.needsSyncChildren$()) {
      this.synchronizeChildren$();
    }
    return this.value !== null;
  }

  // @port java:org.apache.xerces.dom.AttrImpl#getChildNodes()Lorg/w3c/dom/NodeList;
  override getChildNodes(): W3CNodeList | null {
    if (this.needsSyncChildren$()) {
      this.synchronizeChildren$();
    }
    return this;
  }

  // @port java:org.apache.xerces.dom.AttrImpl#getFirstChild()Lorg/w3c/dom/Node;
  override getFirstChild(): W3CNode | null {
    if (this.needsSyncChildren$()) {
      this.synchronizeChildren$();
    }
    this.makeChildNode();
    return javaCheckCast(this.value, isW3CNode, "org.w3c.dom.Node");
  }

  // @port java:org.apache.xerces.dom.AttrImpl#getLastChild()Lorg/w3c/dom/Node;
  override getLastChild(): W3CNode | null {
    if (this.needsSyncChildren$()) {
      this.synchronizeChildren$();
    }
    return this.lastChild$();
  }

  // @port java:org.apache.xerces.dom.AttrImpl#lastChild()Lorg/apache/xerces/dom/ChildNode;
  lastChild$(): ChildNode | null {
    this.makeChildNode();
    return this.value !== null ? javaCheckCast(this.value, isChildNode, "org.apache.xerces.dom.ChildNode")!.previousSibling$$ChildNode : null;
  }

  // @port java:org.apache.xerces.dom.AttrImpl#lastChild(Lorg/apache/xerces/dom/ChildNode;)V
  lastChild$O(var1: ChildNode | null): void {
    if (this.value !== null) {
      javaCheckCast(this.value, isChildNode, "org.apache.xerces.dom.ChildNode")!.previousSibling$$ChildNode = var1;
    }
  }

  // @port java:org.apache.xerces.dom.AttrImpl#insertBefore(Lorg/w3c/dom/Node;Lorg/w3c/dom/Node;)Lorg/w3c/dom/Node;
  override insertBefore(var1: W3CNode | null, var2: W3CNode | null): W3CNode | null {
    return this.internalInsertBefore(var1, var2, false);
  }

  // @port java:org.apache.xerces.dom.AttrImpl#internalInsertBefore(Lorg/w3c/dom/Node;Lorg/w3c/dom/Node;Z)Lorg/w3c/dom/Node;
  internalInsertBefore(var1: W3CNode | null, var2: W3CNode | null, var3: boolean): W3CNode | null {
    const var4 = this.ownerDocument();
    const var5 = var4!.errorChecking;
    if (var1!.getNodeType() === 11) {
      if (var5) {
        for (let var17: W3CNode | null = var1!.getFirstChild(); var17 !== null; var17 = var17!.getNextSibling()) {
          if (!var4!.isKidOK(this, var17)) {
            const var19 = DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "HIERARCHY_REQUEST_ERR", null);
            throw DOMException.new$HS(3, var19);
          }
        }
      }
      while (var1!.hasChildNodes()) {
        this.insertBefore(var1!.getFirstChild(), var2);
      }
      return var1;
    } else if (var1 === var2) {
      var2 = var2!.getNextSibling();
      this.removeChild(var1);
      this.insertBefore(var1, var2);
      return var1;
    } else {
      if (this.needsSyncChildren$()) {
        this.synchronizeChildren$();
      }
      if (var5) {
        if (this.isReadOnly$()) {
          const var16 = DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "NO_MODIFICATION_ALLOWED_ERR", null);
          throw DOMException.new$HS(7, var16);
        }
        if (var1!.getOwnerDocument() !== var4) {
          const var15 = DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "WRONG_DOCUMENT_ERR", null);
          throw DOMException.new$HS(4, var15);
        }
        if (!var4!.isKidOK(this, var1)) {
          const var14 = DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "HIERARCHY_REQUEST_ERR", null);
          throw DOMException.new$HS(3, var14);
        }
        if (var2 !== null && var2!.getParentNode() !== this) {
          const var13 = DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "NOT_FOUND_ERR", null);
          throw DOMException.new$HS(8, var13);
        }
        let var6: boolean = true;
        for (let var7: unknown = this; var6 && var7 !== null; var7 = javaCheckCast(var7, isNodeImpl, "org.apache.xerces.dom.NodeImpl")!.parentNode()) {
          var6 = var1 !== var7;
        }
        // Dead in the original: an attribute has no parent, so only the attribute itself could be found, and isKidOK has refused that.
        /* node:coverage ignore next */
        if (!var6) throw DOMException.new$HS(3, DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "HIERARCHY_REQUEST_ERR", null));
      }
      this.makeChildNode();
      var4!.insertingNode(this, var3);
      const var12 = javaCheckCast(var1, isChildNode, "org.apache.xerces.dom.ChildNode");
      const var18 = var12!.parentNode();
      if (var18 !== null) {
        var18!.removeChild(var12);
      }
      const var8 = javaCheckCast(var2, isChildNode, "org.apache.xerces.dom.ChildNode");
      var12!.ownerNode = this;
      var12!.isOwned$Z(true);
      const var9 = javaCheckCast(this.value, isChildNode, "org.apache.xerces.dom.ChildNode");
      if (var9 === null) {
        this.value = var12;
        var12!.isFirstChild$Z(true);
        var12!.previousSibling$$ChildNode = var12;
      } else if (var8 === null) {
        const var10 = var9!.previousSibling$$ChildNode;
        var10!.nextSibling = var12;
        var12!.previousSibling$$ChildNode = var10;
        var9!.previousSibling$$ChildNode = var12;
      } else if (var2 === var9) {
        var9!.isFirstChild$Z(false);
        var12!.nextSibling = var9;
        var12!.previousSibling$$ChildNode = var9!.previousSibling$$ChildNode;
        var9!.previousSibling$$ChildNode = var12;
        this.value = var12;
        var12!.isFirstChild$Z(true);
      } else {
        const var21 = var8!.previousSibling$$ChildNode;
        var12!.nextSibling = var8;
        var21!.nextSibling = var12;
        var8!.previousSibling$$ChildNode = var12;
        var12!.previousSibling$$ChildNode = var21;
      }
      this.changed();
      var4!.insertedNode(this, var12, var3);
      this.checkNormalizationAfterInsert(var12);
      return var1;
    }
  }

  // @port java:org.apache.xerces.dom.AttrImpl#removeChild(Lorg/w3c/dom/Node;)Lorg/w3c/dom/Node;
  override removeChild(var1: W3CNode | null): W3CNode | null {
    if (this.hasStringValue$()) {
      throw DOMException.new$HS(8, "DOM008 Not found");
    } else {
      return this.internalRemoveChild(var1, false);
    }
  }

  // @port java:org.apache.xerces.dom.AttrImpl#internalRemoveChild(Lorg/w3c/dom/Node;Z)Lorg/w3c/dom/Node;
  internalRemoveChild(var1: W3CNode | null, var2: boolean): W3CNode | null {
    const var3 = this.ownerDocument();
    if (var3!.errorChecking) {
      if (this.isReadOnly$()) {
        const var9 = DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "NO_MODIFICATION_ALLOWED_ERR", null);
        throw DOMException.new$HS(7, var9);
      }
      if (var1 !== null && var1!.getParentNode() !== this) {
        const var8 = DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "NOT_FOUND_ERR", null);
        throw DOMException.new$HS(8, var8);
      }
    }
    const var4 = javaCheckCast(var1, isChildNode, "org.apache.xerces.dom.ChildNode");
    var3!.removingNode(this, var4, var2);
    if (var4 === this.value) {
      var4!.isFirstChild$Z(false);
      this.value = var4!.nextSibling;
      const var5 = javaCheckCast(this.value, isChildNode, "org.apache.xerces.dom.ChildNode");
      if (var5 !== null) {
        var5!.isFirstChild$Z(true);
        var5!.previousSibling$$ChildNode = var4!.previousSibling$$ChildNode;
      }
    } else {
      const var10 = var4!.previousSibling$$ChildNode;
      const var6 = var4!.nextSibling;
      var10!.nextSibling = var6;
      if (var6 === null) {
        const var7 = javaCheckCast(this.value, isChildNode, "org.apache.xerces.dom.ChildNode");
        var7!.previousSibling$$ChildNode = var10;
      } else {
        var6!.previousSibling$$ChildNode = var10;
      }
    }
    const var11 = var4!.previousSibling();
    var4!.ownerNode = var3;
    var4!.isOwned$Z(false);
    var4!.nextSibling = null;
    var4!.previousSibling$$ChildNode = null;
    this.changed();
    var3!.removedNode(this, var2);
    this.checkNormalizationAfterRemove(var11);
    return var4;
  }

  // @port java:org.apache.xerces.dom.AttrImpl#getLength()I
  override getLength(): number {
    if (this.hasStringValue$()) {
      return 1;
    } else {
      let var1: ChildNode | null = javaCheckCast(this.value, isChildNode, "org.apache.xerces.dom.ChildNode");
      let var2: number;
      for (var2 = 0; var1 !== null; var1 = var1!.nextSibling) {
        var2++;
      }
      return var2;
    }
  }

  // @port java:org.apache.xerces.dom.AttrImpl#item(I)Lorg/w3c/dom/Node;
  override item(var1: number): W3CNode | null {
    if (this.hasStringValue$()) {
      if (var1 === 0 && this.value !== null) {
        this.makeChildNode();
        return javaCheckCast(this.value, isW3CNode, "org.w3c.dom.Node");
      } else {
        return null;
      }
    } else {
      let var2: ChildNode | null = javaCheckCast(this.value, isChildNode, "org.apache.xerces.dom.ChildNode");
      for (let var3: number = 0; var3 < var1 && var2 !== null; var3++) {
        var2 = var2!.nextSibling;
      }
      return var2;
    }
  }

  // @port java:org.apache.xerces.dom.AttrImpl#setReadOnly(ZZ)V
  override setReadOnly$ZZ(var1: boolean, var2: boolean): void {
    super.setReadOnly$ZZ(var1, var2);
    if (var2) {
      if (this.needsSyncChildren$()) {
        this.synchronizeChildren$();
      }
      if (this.hasStringValue$()) {
        return;
      }
      for (let var3: ChildNode | null = javaCheckCast(this.value, isChildNode, "org.apache.xerces.dom.ChildNode"); var3 !== null; var3 = var3!.nextSibling) {
        if (var3!.getNodeType() !== 5) {
          var3!.setReadOnly$ZZ(var1, true);
        }
      }
    }
  }

  // @port java:org.apache.xerces.dom.AttrImpl#synchronizeChildren()V
  protected synchronizeChildren$(): void {
    this.needsSyncChildren$Z(false);
  }

  // @port java:org.apache.xerces.dom.AttrImpl#checkNormalizationAfterInsert(Lorg/apache/xerces/dom/ChildNode;)V
  checkNormalizationAfterInsert(var1: ChildNode | null): void {
    if (var1!.getNodeType() === 3) {
      const var2 = var1!.previousSibling();
      const var3 = var1!.nextSibling;
      if (var2 !== null && var2!.getNodeType() === 3 || var3 !== null && var3!.getNodeType() === 3) {
        this.isNormalized$Z(false);
      }
    } else if (!var1!.isNormalized$()) {
      this.isNormalized$Z(false);
    }
  }

  // @port java:org.apache.xerces.dom.AttrImpl#checkNormalizationAfterRemove(Lorg/apache/xerces/dom/ChildNode;)V
  checkNormalizationAfterRemove(var1: ChildNode | null): void {
    if (var1 !== null && var1!.getNodeType() === 3) {
      const var2 = var1!.nextSibling;
      if (var2 !== null && var2!.getNodeType() === 3) {
        this.isNormalized$Z(false);
      }
    }
  }
}

registerClass(AttrImpl);
