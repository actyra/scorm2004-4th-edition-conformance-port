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
// Translated from port/decompiled/vineflower/xercesImpl/org/apache/xerces/dom/NamedNodeMapImpl.java.
//
// Split (translation-conventions.md section 2): the members step 3 needs (scripts/sax-frontier.ts,
// domRequired). Still to come, with the steps that need them: removeNamedItem(String),
// removeNamedItemNS(String, String), setOwnerDocument(CoreDocumentImpl).
//
import { instanceTest, registerClass } from "../../../../java/classes.ts";
import { DOMException, isW3CNode, type W3CNamedNodeMap, type W3CNode } from "../../../../java/dom.ts";
import { JavaVector, deref, javaCheckCast, javaStringCompare } from "../../../../java/runtime.ts";
import { DOMMessageFormatter } from "./DOMMessageFormatter.ts";
import type { NodeImpl } from "./NodeImpl.ts";

const isNodeImpl = instanceTest<NodeImpl>("org.apache.xerces.dom.NodeImpl");

export class NamedNodeMapImpl implements W3CNamedNodeMap {
  static readonly $javaName: string = "org.apache.xerces.dom.NamedNodeMapImpl";

  // @port java:org.apache.xerces.dom.NamedNodeMapImpl#flags:S
  protected flags: number = 0;
  // @port java:org.apache.xerces.dom.NamedNodeMapImpl#nodes:Ljava/util/Vector;
  nodes: JavaVector<unknown> | null = null;
  // @port java:org.apache.xerces.dom.NamedNodeMapImpl#ownerNode:Lorg/apache/xerces/dom/NodeImpl;
  protected ownerNode: NodeImpl | null = null;

  // @port java:org.apache.xerces.dom.NamedNodeMapImpl#<init>(Lorg/apache/xerces/dom/NodeImpl;)V
  protected init$O(var1: NodeImpl | null): void {
    // super(): java.lang.Object
    this.ownerNode = var1;
  }
  static new$O(var1: NodeImpl | null): NamedNodeMapImpl {
    const o = new NamedNodeMapImpl();
    o.init$O(var1);
    return o;
  }

  // @port java:org.apache.xerces.dom.NamedNodeMapImpl#getLength()I
  getLength(): number {
    return this.nodes !== null ? this.nodes!.size() : 0;
  }

  // @port java:org.apache.xerces.dom.NamedNodeMapImpl#item(I)Lorg/w3c/dom/Node;
  item(var1: number): W3CNode | null {
    return this.nodes !== null && var1 < this.nodes!.size() ? javaCheckCast(this.nodes!.elementAt(var1), isW3CNode, "org.w3c.dom.Node") : null;
  }

  // @port java:org.apache.xerces.dom.NamedNodeMapImpl#getNamedItem(Ljava/lang/String;)Lorg/w3c/dom/Node;
  getNamedItem(var1: string | null): W3CNode | null {
    const var2 = this.findNamePoint$SI(var1, 0);
    return var2 < 0 ? null : javaCheckCast(this.nodes!.elementAt(var2), isW3CNode, "org.w3c.dom.Node");
  }

  // @port java:org.apache.xerces.dom.NamedNodeMapImpl#getNamedItemNS(Ljava/lang/String;Ljava/lang/String;)Lorg/w3c/dom/Node;
  getNamedItemNS(var1: string | null, var2: string | null): W3CNode | null {
    const var3 = this.findNamePoint$SS(var1, var2);
    return var3 < 0 ? null : javaCheckCast(this.nodes!.elementAt(var3), isW3CNode, "org.w3c.dom.Node");
  }

  // @port java:org.apache.xerces.dom.NamedNodeMapImpl#setNamedItem(Lorg/w3c/dom/Node;)Lorg/w3c/dom/Node;
  setNamedItem(var1: W3CNode | null): W3CNode | null {
    if (this.isReadOnly$()) {
      const var6 = DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "NO_MODIFICATION_ALLOWED_ERR", null);
      throw DOMException.new$HS(7, var6);
    } else if (var1!.getOwnerDocument() !== this.ownerNode!.ownerDocument()) {
      const var5 = DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "WRONG_DOCUMENT_ERR", null);
      throw DOMException.new$HS(4, var5);
    } else {
      let var2: number = this.findNamePoint$SI(var1!.getNodeName(), 0);
      let var3: NodeImpl | null = null;
      if (var2 >= 0) {
        var3 = javaCheckCast(this.nodes!.elementAt(var2), isNodeImpl, "org.apache.xerces.dom.NodeImpl");
        this.nodes!.setElementAt(var1, var2);
      } else {
        var2 = -1 - var2;
        if (null === this.nodes) {
          this.nodes = JavaVector.new$II(5, 10);
        }
        this.nodes!.insertElementAt(var1, var2);
      }
      return var3;
    }
  }

  // @port java:org.apache.xerces.dom.NamedNodeMapImpl#setNamedItemNS(Lorg/w3c/dom/Node;)Lorg/w3c/dom/Node;
  setNamedItemNS(var1: W3CNode | null): W3CNode | null {
    if (this.isReadOnly$()) {
      const var7 = DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "NO_MODIFICATION_ALLOWED_ERR", null);
      throw DOMException.new$HS(7, var7);
    } else if (var1!.getOwnerDocument() !== this.ownerNode!.ownerDocument()) {
      const var6 = DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "WRONG_DOCUMENT_ERR", null);
      throw DOMException.new$HS(4, var6);
    } else {
      let var2: number = this.findNamePoint$SS(var1!.getNamespaceURI(), var1!.getLocalName());
      let var3: NodeImpl | null = null;
      if (var2 >= 0) {
        var3 = javaCheckCast(this.nodes!.elementAt(var2), isNodeImpl, "org.apache.xerces.dom.NodeImpl");
        this.nodes!.setElementAt(var1, var2);
      } else {
        var2 = this.findNamePoint$SI(var1!.getNodeName(), 0);
        if (var2 >= 0) {
          var3 = javaCheckCast(this.nodes!.elementAt(var2), isNodeImpl, "org.apache.xerces.dom.NodeImpl");
          this.nodes!.insertElementAt(var1, var2);
        } else {
          var2 = -1 - var2;
          if (null === this.nodes) {
            this.nodes = JavaVector.new$II(5, 10);
          }
          this.nodes!.insertElementAt(var1, var2);
        }
      }
      return var3;
    }
  }

  // @port java:org.apache.xerces.dom.NamedNodeMapImpl#cloneMap(Lorg/apache/xerces/dom/NodeImpl;)Lorg/apache/xerces/dom/NamedNodeMapImpl;
  cloneMap$NodeImpl(var1: NodeImpl | null): NamedNodeMapImpl | null {
    const var2 = NamedNodeMapImpl.new$O(var1);
    var2!.cloneContent(this);
    return var2;
  }

  // @port java:org.apache.xerces.dom.NamedNodeMapImpl#cloneContent(Lorg/apache/xerces/dom/NamedNodeMapImpl;)V
  protected cloneContent(var1: NamedNodeMapImpl | null): void {
    if (var1!.nodes !== null) {
      this.nodes = JavaVector.new$I(var1!.nodes!.size());
      for (let var2: number = 0; var2 < var1!.nodes!.size(); var2++) {
        const var3 = javaCheckCast(var1!.nodes!.elementAt(var2), isNodeImpl, "org.apache.xerces.dom.NodeImpl");
        const var4 = javaCheckCast(var3!.cloneNode(true), isNodeImpl, "org.apache.xerces.dom.NodeImpl");
        var4!.isSpecified$Z(var3!.isSpecified$());
        this.nodes!.insertElementAt(var4, var2);
      }
    }
  }

  // @port java:org.apache.xerces.dom.NamedNodeMapImpl#setReadOnly(ZZ)V
  setReadOnly(var1: boolean, var2: boolean): void {
    this.isReadOnly$Z(var1);
    if (var2 && this.nodes !== null) {
      for (let var3: number = this.nodes!.size() - 1; var3 >= 0; var3--) {
        javaCheckCast(this.nodes!.elementAt(var3), isNodeImpl, "org.apache.xerces.dom.NodeImpl")!.setReadOnly$ZZ(var1, var2);
      }
    }
  }

  // @port java:org.apache.xerces.dom.NamedNodeMapImpl#isReadOnly()Z
  isReadOnly$(): boolean {
    return (this.flags & 1) !== 0;
  }

  // @port java:org.apache.xerces.dom.NamedNodeMapImpl#isReadOnly(Z)V
  isReadOnly$Z(var1: boolean): void {
    this.flags = var1 ? ((this.flags | 1) << 16) >> 16 : ((this.flags & -2) << 16) >> 16;
  }

  // @port java:org.apache.xerces.dom.NamedNodeMapImpl#hasDefaults()Z
  hasDefaults$(): boolean {
    return (this.flags & 4) !== 0;
  }

  // @port java:org.apache.xerces.dom.NamedNodeMapImpl#hasDefaults(Z)V
  hasDefaults$Z(var1: boolean): void {
    this.flags = var1 ? ((this.flags | 4) << 16) >> 16 : ((this.flags & -5) << 16) >> 16;
  }

  // @port java:org.apache.xerces.dom.NamedNodeMapImpl#findNamePoint(Ljava/lang/String;I)I
  protected findNamePoint$SI(var1: string | null, var2: number): number {
    let var3: number = 0;
    if (this.nodes !== null) {
      let var4: number = var2;
      let var5: number = this.nodes!.size() - 1;
      while (var4 <= var5) {
        var3 = (var4 + var5) / 2 | 0;
        const var6 = javaStringCompare(var1!, javaCheckCast(this.nodes!.elementAt(var3), isW3CNode, "org.w3c.dom.Node")!.getNodeName()!);
        if (var6 === 0) {
          return var3;
        }
        if (var6 < 0) {
          var5 = var3 - 1;
        } else {
          var4 = var3 + 1;
        }
      }
      if (var4 > var3) {
        var3 = var4;
      }
    }
    return -1 - var3;
  }

  // @port java:org.apache.xerces.dom.NamedNodeMapImpl#findNamePoint(Ljava/lang/String;Ljava/lang/String;)I
  protected findNamePoint$SS(var1: string | null, var2: string | null): number {
    if (this.nodes === null) {
      return -1;
    } else if (var2 === null) {
      return -1;
    } else {
      for (let var3: number = 0; var3 < this.nodes!.size(); var3++) {
        const var4 = javaCheckCast(this.nodes!.elementAt(var3), isNodeImpl, "org.apache.xerces.dom.NodeImpl");
        const var5 = var4!.getNamespaceURI();
        const var6 = var4!.getLocalName();
        if (var1 === null) {
          if (var5 === null && (deref(var2) === var6 || var6 === null && deref(var2) === var4!.getNodeName())) {
            return var3;
          }
        } else if (deref(var1) === var5 && deref(var2) === var6) {
          return var3;
        }
      }
      return -1;
    }
  }
}

registerClass(NamedNodeMapImpl);
