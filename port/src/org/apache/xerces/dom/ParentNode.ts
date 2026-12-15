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
// Translated from port/decompiled/vineflower/xercesImpl/org/apache/xerces/dom/ParentNode.java.
//
// Split (translation-conventions.md section 2): the members step 3 needs (scripts/sax-frontier.ts,
// domRequired). Still to come, with the steps that need them: the constructor(),
// setOwnerDocument(CoreDocumentImpl).
//
import { instanceTest, registerClass } from "../../../../java/classes.ts";
import { DOMException, type W3CDocument, type W3CNode, type W3CNodeList } from "../../../../java/dom.ts";
import { javaCheckCast } from "../../../../java/runtime.ts";
import { ChildNode } from "./ChildNode.ts";
import type { CoreDocumentImpl } from "./CoreDocumentImpl.ts";
import { DOMMessageFormatter } from "./DOMMessageFormatter.ts";
import type { NodeImpl } from "./NodeImpl.ts";
import type { NodeListCache } from "./NodeListCache.ts";

const isChildNode = instanceTest<ChildNode>("org.apache.xerces.dom.ChildNode");
const isNodeImpl = instanceTest<NodeImpl>("org.apache.xerces.dom.NodeImpl");
const isParentNode = instanceTest<ParentNode>("org.apache.xerces.dom.ParentNode");

export abstract class ParentNode extends ChildNode {
  static override readonly $javaName: string = "org.apache.xerces.dom.ParentNode";

  // @port java:org.apache.xerces.dom.ParentNode#ownerDocument:Lorg/apache/xerces/dom/CoreDocumentImpl;
  ownerDocument$$ParentNode: CoreDocumentImpl | null = null;
  // @port java:org.apache.xerces.dom.ParentNode#firstChild:Lorg/apache/xerces/dom/ChildNode;
  // Protected in Java, whose package access lets the deferred classes use it; TypeScript has none.
  firstChild: ChildNode | null = null;
  // @port java:org.apache.xerces.dom.ParentNode#fNodeListCache:Lorg/apache/xerces/dom/NodeListCache;
  fNodeListCache: NodeListCache | null = null;

  // @port java:org.apache.xerces.dom.ParentNode#<init>(Lorg/apache/xerces/dom/CoreDocumentImpl;)V
  protected override init$O(var1: CoreDocumentImpl | null): void {
    super.init$O(var1);
    this.firstChild = null;
    this.fNodeListCache = null;
    this.ownerDocument$$ParentNode = var1;
  }

  // @port java:org.apache.xerces.dom.ParentNode#cloneNode(Z)Lorg/w3c/dom/Node;
  override cloneNode(var1: boolean): W3CNode | null {
    if (this.needsSyncChildren$()) {
      this.synchronizeChildren$();
    }
    const var2 = javaCheckCast(super.cloneNode(var1), isParentNode, "org.apache.xerces.dom.ParentNode");
    var2!.ownerDocument$$ParentNode = this.ownerDocument$$ParentNode;
    var2!.firstChild = null;
    var2!.fNodeListCache = null;
    if (var1) {
      for (let var3: ChildNode | null = this.firstChild; var3 !== null; var3 = var3!.nextSibling) {
        var2!.appendChild(var3!.cloneNode(true));
      }
    }
    return var2;
  }

  // @port java:org.apache.xerces.dom.ParentNode#getOwnerDocument()Lorg/w3c/dom/Document;
  override getOwnerDocument(): W3CDocument | null {
    return this.ownerDocument$$ParentNode;
  }

  // @port java:org.apache.xerces.dom.ParentNode#ownerDocument()Lorg/apache/xerces/dom/CoreDocumentImpl;
  override ownerDocument(): CoreDocumentImpl | null {
    return this.ownerDocument$$ParentNode;
  }

  // @port java:org.apache.xerces.dom.ParentNode#hasChildNodes()Z
  override hasChildNodes(): boolean {
    if (this.needsSyncChildren$()) {
      this.synchronizeChildren$();
    }
    return this.firstChild !== null;
  }

  // @port java:org.apache.xerces.dom.ParentNode#getChildNodes()Lorg/w3c/dom/NodeList;
  override getChildNodes(): W3CNodeList | null {
    if (this.needsSyncChildren$()) {
      this.synchronizeChildren$();
    }
    return this;
  }

  // @port java:org.apache.xerces.dom.ParentNode#getFirstChild()Lorg/w3c/dom/Node;
  override getFirstChild(): W3CNode | null {
    if (this.needsSyncChildren$()) {
      this.synchronizeChildren$();
    }
    return this.firstChild;
  }

  // @port java:org.apache.xerces.dom.ParentNode#getLastChild()Lorg/w3c/dom/Node;
  override getLastChild(): W3CNode | null {
    if (this.needsSyncChildren$()) {
      this.synchronizeChildren$();
    }
    return this.lastChild$();
  }

  // @port java:org.apache.xerces.dom.ParentNode#lastChild()Lorg/apache/xerces/dom/ChildNode;
  lastChild$(): ChildNode | null {
    return this.firstChild !== null ? this.firstChild!.previousSibling$$ChildNode : null;
  }

  // @port java:org.apache.xerces.dom.ParentNode#lastChild(Lorg/apache/xerces/dom/ChildNode;)V
  lastChild$O(var1: ChildNode | null): void {
    if (this.firstChild !== null) {
      this.firstChild!.previousSibling$$ChildNode = var1;
    }
  }

  // @port java:org.apache.xerces.dom.ParentNode#insertBefore(Lorg/w3c/dom/Node;Lorg/w3c/dom/Node;)Lorg/w3c/dom/Node;
  override insertBefore(var1: W3CNode | null, var2: W3CNode | null): W3CNode | null {
    return this.internalInsertBefore(var1, var2, false);
  }

  // @port java:org.apache.xerces.dom.ParentNode#internalInsertBefore(Lorg/w3c/dom/Node;Lorg/w3c/dom/Node;Z)Lorg/w3c/dom/Node;
  internalInsertBefore(var1: W3CNode | null, var2: W3CNode | null, var3: boolean): W3CNode | null {
    const var4 = this.ownerDocument$$ParentNode!.errorChecking;
    if (var1!.getNodeType() === 11) {
      if (var4) {
        for (let var11: W3CNode | null = var1!.getFirstChild(); var11 !== null; var11 = var11!.getNextSibling()) {
          if (!this.ownerDocument$$ParentNode!.isKidOK(this, var11)) {
            throw DOMException.new$HS(3, DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "HIERARCHY_REQUEST_ERR", null));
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
      if (var4) {
        if (this.isReadOnly$()) {
          throw DOMException.new$HS(7, DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "NO_MODIFICATION_ALLOWED_ERR", null));
        }
        if (var1!.getOwnerDocument() !== this.ownerDocument$$ParentNode) {
          throw DOMException.new$HS(4, DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "WRONG_DOCUMENT_ERR", null));
        }
        if (!this.ownerDocument$$ParentNode!.isKidOK(this, var1)) {
          throw DOMException.new$HS(3, DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "HIERARCHY_REQUEST_ERR", null));
        }
        if (var2 !== null && var2!.getParentNode() !== this) {
          throw DOMException.new$HS(8, DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "NOT_FOUND_ERR", null));
        }
        let var5: boolean = true;
        for (let var6: unknown = this; var5 && var6 !== null; var6 = javaCheckCast(var6, isNodeImpl, "org.apache.xerces.dom.NodeImpl")!.parentNode()) {
          var5 = var1 !== var6;
        }
        if (!var5) {
          throw DOMException.new$HS(3, DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "HIERARCHY_REQUEST_ERR", null));
        }
      }
      this.ownerDocument$$ParentNode!.insertingNode(this, var3);
      const var10 = javaCheckCast(var1, isChildNode, "org.apache.xerces.dom.ChildNode");
      const var12 = var10!.parentNode();
      if (var12 !== null) {
        var12!.removeChild(var10);
      }
      const var7 = javaCheckCast(var2, isChildNode, "org.apache.xerces.dom.ChildNode");
      var10!.ownerNode = this;
      var10!.isOwned$Z(true);
      if (this.firstChild === null) {
        this.firstChild = var10;
        var10!.isFirstChild$Z(true);
        var10!.previousSibling$$ChildNode = var10;
      } else if (var7 === null) {
        const var8 = this.firstChild!.previousSibling$$ChildNode;
        var8!.nextSibling = var10;
        var10!.previousSibling$$ChildNode = var8;
        this.firstChild!.previousSibling$$ChildNode = var10;
      } else if (var2 === this.firstChild) {
        this.firstChild!.isFirstChild$Z(false);
        var10!.nextSibling = this.firstChild;
        var10!.previousSibling$$ChildNode = this.firstChild!.previousSibling$$ChildNode;
        this.firstChild!.previousSibling$$ChildNode = var10;
        this.firstChild = var10;
        var10!.isFirstChild$Z(true);
      } else {
        const var13 = var7!.previousSibling$$ChildNode;
        var10!.nextSibling = var7;
        var13!.nextSibling = var10;
        var7!.previousSibling$$ChildNode = var10;
        var10!.previousSibling$$ChildNode = var13;
      }
      this.changed();
      if (this.fNodeListCache !== null) {
        if (this.fNodeListCache!.fLength !== -1) {
          this.fNodeListCache!.fLength++;
        }
        if (this.fNodeListCache!.fChildIndex !== -1) {
          if (this.fNodeListCache!.fChild === var7) {
            this.fNodeListCache!.fChild = var10;
          } else {
            this.fNodeListCache!.fChildIndex = -1;
          }
        }
      }
      this.ownerDocument$$ParentNode!.insertedNode(this, var10, var3);
      this.checkNormalizationAfterInsert(var10);
      return var1;
    }
  }

  // @port java:org.apache.xerces.dom.ParentNode#removeChild(Lorg/w3c/dom/Node;)Lorg/w3c/dom/Node;
  override removeChild(var1: W3CNode | null): W3CNode | null {
    return this.internalRemoveChild(var1, false);
  }

  // @port java:org.apache.xerces.dom.ParentNode#internalRemoveChild(Lorg/w3c/dom/Node;Z)Lorg/w3c/dom/Node;
  internalRemoveChild(var1: W3CNode | null, var2: boolean): W3CNode | null {
    const var3 = this.ownerDocument();
    if (var3!.errorChecking) {
      if (this.isReadOnly$()) {
        throw DOMException.new$HS(7, DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "NO_MODIFICATION_ALLOWED_ERR", null));
      }
      if (var1 !== null && var1!.getParentNode() !== this) {
        throw DOMException.new$HS(8, DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "NOT_FOUND_ERR", null));
      }
    }
    const var4 = javaCheckCast(var1, isChildNode, "org.apache.xerces.dom.ChildNode");
    var3!.removingNode(this, var4, var2);
    if (this.fNodeListCache !== null) {
      if (this.fNodeListCache!.fLength !== -1) {
        this.fNodeListCache!.fLength--;
      }
      if (this.fNodeListCache!.fChildIndex !== -1) {
        if (this.fNodeListCache!.fChild === var4) {
          this.fNodeListCache!.fChildIndex--;
          this.fNodeListCache!.fChild = var4!.previousSibling();
        } else {
          this.fNodeListCache!.fChildIndex = -1;
        }
      }
    }
    if (var4 === this.firstChild) {
      var4!.isFirstChild$Z(false);
      this.firstChild = var4!.nextSibling;
      if (this.firstChild !== null) {
        this.firstChild!.isFirstChild$Z(true);
        this.firstChild!.previousSibling$$ChildNode = var4!.previousSibling$$ChildNode;
      }
    } else {
      const var5 = var4!.previousSibling$$ChildNode;
      const var6 = var4!.nextSibling;
      var5!.nextSibling = var6;
      if (var6 === null) {
        this.firstChild!.previousSibling$$ChildNode = var5;
      } else {
        var6!.previousSibling$$ChildNode = var5;
      }
    }
    const var7 = var4!.previousSibling();
    var4!.ownerNode = var3;
    var4!.isOwned$Z(false);
    var4!.nextSibling = null;
    var4!.previousSibling$$ChildNode = null;
    this.changed();
    var3!.removedNode(this, var2);
    this.checkNormalizationAfterRemove(var7);
    return var4;
  }

  // @port java:org.apache.xerces.dom.ParentNode#nodeListGetLength()I
  private nodeListGetLength(): number {
    if (this.fNodeListCache === null) {
      if (this.firstChild === null) {
        return 0;
      }
      if (this.firstChild === this.lastChild$()) {
        return 1;
      }
      this.fNodeListCache = this.ownerDocument$$ParentNode!.getNodeListCache(this);
    }
    if (this.fNodeListCache!.fLength === -1) {
      let var1: number;
      let var2: ChildNode | null;
      if (this.fNodeListCache!.fChildIndex !== -1 && this.fNodeListCache!.fChild !== null) {
        var1 = this.fNodeListCache!.fChildIndex;
        var2 = this.fNodeListCache!.fChild;
      } else {
        var2 = this.firstChild;
        var1 = 0;
      }
      while (var2 !== null) {
        var1++;
        var2 = var2!.nextSibling;
      }
      this.fNodeListCache!.fLength = var1;
    }
    return this.fNodeListCache!.fLength;
  }

  // @port java:org.apache.xerces.dom.ParentNode#getLength()I
  override getLength(): number {
    return this.nodeListGetLength();
  }

  // @port java:org.apache.xerces.dom.ParentNode#nodeListItem(I)Lorg/w3c/dom/Node;
  private nodeListItem(var1: number): W3CNode | null {
    if (this.fNodeListCache === null) {
      if (this.firstChild === this.lastChild$()) {
        return var1 === 0 ? this.firstChild : null;
      }
      this.fNodeListCache = this.ownerDocument$$ParentNode!.getNodeListCache(this);
    }
    let var2: number = this.fNodeListCache!.fChildIndex;
    let var3: ChildNode | null = this.fNodeListCache!.fChild;
    let var4: boolean = true;
    if (var2 !== -1 && var3 !== null) {
      var4 = false;
      if (var2 < var1) {
        while (var2 < var1 && var3 !== null) {
          var2++;
          var3 = var3!.nextSibling;
        }
      } else if (var2 > var1) {
        while (var2 > var1 && var3 !== null) {
          var2--;
          var3 = var3!.previousSibling();
        }
      }
    } else {
      var3 = this.firstChild;
      for (var2 = 0; var2 < var1 && var3 !== null; var2++) {
        var3 = var3!.nextSibling;
      }
    }
    if (var4 || var3 !== this.firstChild && var3 !== this.lastChild$()) {
      this.fNodeListCache!.fChildIndex = var2;
      this.fNodeListCache!.fChild = var3;
    } else {
      this.fNodeListCache!.fChildIndex = -1;
      this.fNodeListCache!.fChild = null;
      this.ownerDocument$$ParentNode!.freeNodeListCache(this.fNodeListCache);
    }
    return var3;
  }

  // @port java:org.apache.xerces.dom.ParentNode#item(I)Lorg/w3c/dom/Node;
  override item(var1: number): W3CNode | null {
    return this.nodeListItem(var1);
  }

  // @port java:org.apache.xerces.dom.ParentNode#setReadOnly(ZZ)V
  override setReadOnly$ZZ(var1: boolean, var2: boolean): void {
    super.setReadOnly$ZZ(var1, var2);
    if (var2) {
      if (this.needsSyncChildren$()) {
        this.synchronizeChildren$();
      }
      for (let var3: ChildNode | null = this.firstChild; var3 !== null; var3 = var3!.nextSibling) {
        if (var3!.getNodeType() !== 5) {
          var3!.setReadOnly$ZZ(var1, true);
        }
      }
    }
  }

  // @port java:org.apache.xerces.dom.ParentNode#synchronizeChildren()V
  protected synchronizeChildren$(): void {
    this.needsSyncChildren$Z(false);
  }

  // @port java:org.apache.xerces.dom.ParentNode#checkNormalizationAfterInsert(Lorg/apache/xerces/dom/ChildNode;)V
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

  // @port java:org.apache.xerces.dom.ParentNode#checkNormalizationAfterRemove(Lorg/apache/xerces/dom/ChildNode;)V
  checkNormalizationAfterRemove(var1: ChildNode | null): void {
    if (var1 !== null && var1!.getNodeType() === 3) {
      const var2 = var1!.nextSibling;
      if (var2 !== null && var2!.getNodeType() === 3) {
        this.isNormalized$Z(false);
      }
    }
  }
}

registerClass(ParentNode);
