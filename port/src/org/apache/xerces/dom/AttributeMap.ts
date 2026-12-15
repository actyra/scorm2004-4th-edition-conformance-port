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
// Translated from port/decompiled/vineflower/xercesImpl/org/apache/xerces/dom/AttributeMap.java.
//
// @port java:org.apache.xerces.dom.AttributeMap
//
import { instanceTest, registerClass } from "../../../../java/classes.ts";
import { DOMException, type W3CNode } from "../../../../java/dom.ts";
import { JavaVector, javaCheckCast } from "../../../../java/runtime.ts";
import type { AttrImpl } from "./AttrImpl.ts";
import type { AttrNSImpl } from "./AttrNSImpl.ts";
import { DOMMessageFormatter } from "./DOMMessageFormatter.ts";
import type { ElementImpl } from "./ElementImpl.ts";
import { NamedNodeMapImpl } from "./NamedNodeMapImpl.ts";
import type { NodeImpl } from "./NodeImpl.ts";

const isAttrImpl = instanceTest<AttrImpl>("org.apache.xerces.dom.AttrImpl");
const isAttrNSImpl = instanceTest<AttrNSImpl>("org.apache.xerces.dom.AttrNSImpl");
const isElementImpl = instanceTest<ElementImpl>("org.apache.xerces.dom.ElementImpl");
const isNodeImpl = instanceTest<NodeImpl>("org.apache.xerces.dom.NodeImpl");

export class AttributeMap extends NamedNodeMapImpl {
  static override readonly $javaName: string = "org.apache.xerces.dom.AttributeMap";

  // @port java:org.apache.xerces.dom.AttributeMap#<init>(Lorg/apache/xerces/dom/ElementImpl;Lorg/apache/xerces/dom/NamedNodeMapImpl;)V
  protected init$OO(var1: ElementImpl | null, var2: NamedNodeMapImpl | null): void {
    super.init$O(var1);
    if (var2 !== null) {
      this.cloneContent(var2);
      if (this.nodes !== null) {
        this.hasDefaults$Z(true);
      }
    }
  }
  static new$OO(var1: ElementImpl | null, var2: NamedNodeMapImpl | null): AttributeMap {
    const o = new AttributeMap();
    o.init$OO(var1, var2);
    return o;
  }

  // @port java:org.apache.xerces.dom.AttributeMap#setNamedItem(Lorg/w3c/dom/Node;)Lorg/w3c/dom/Node;
  override setNamedItem(var1: W3CNode | null): W3CNode | null {
    if (this.isReadOnly$()) {
      const var7 = DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "NO_MODIFICATION_ALLOWED_ERR", null);
      throw DOMException.new$HS(7, var7);
    } else if (var1!.getOwnerDocument() !== this.ownerNode!.ownerDocument()) {
      const var6 = DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "WRONG_DOCUMENT_ERR", null);
      throw DOMException.new$HS(4, var6);
    } else if (var1!.getNodeType() !== 2) {
      const var5 = DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "HIERARCHY_REQUEST_ERR", null);
      throw DOMException.new$HS(3, var5);
    } else {
      const var2 = javaCheckCast(var1, isAttrImpl, "org.apache.xerces.dom.AttrImpl");
      if (var2!.isOwned$()) {
        if (var2!.getOwnerElement() !== this.ownerNode) {
          const var9 = DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "INUSE_ATTRIBUTE_ERR", null);
          throw DOMException.new$HS(10, var9);
        } else {
          return var1;
        }
      } else {
        var2!.ownerNode = this.ownerNode;
        var2!.isOwned$Z(true);
        let var3: number = this.findNamePoint$SI(var1!.getNodeName(), 0);
        let var4: AttrImpl | null = null;
        if (var3 >= 0) {
          var4 = javaCheckCast(this.nodes!.elementAt(var3), isAttrImpl, "org.apache.xerces.dom.AttrImpl");
          this.nodes!.setElementAt(var1, var3);
          var4!.ownerNode = this.ownerNode!.ownerDocument();
          var4!.isOwned$Z(false);
          var4!.isSpecified$Z(true);
        } else {
          var3 = -1 - var3;
          if (null === this.nodes) {
            this.nodes = JavaVector.new$II(5, 10);
          }
          this.nodes!.insertElementAt(var1, var3);
        }
        this.ownerNode!.ownerDocument()!.setAttrNode(var2, var4);
        if (!var2!.isNormalized$()) {
          this.ownerNode!.isNormalized$Z(false);
        }
        return var4;
      }
    }
  }

  // @port java:org.apache.xerces.dom.AttributeMap#setNamedItemNS(Lorg/w3c/dom/Node;)Lorg/w3c/dom/Node;
  override setNamedItemNS(var1: W3CNode | null): W3CNode | null {
    if (this.isReadOnly$()) {
      const var7 = DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "NO_MODIFICATION_ALLOWED_ERR", null);
      throw DOMException.new$HS(7, var7);
    } else if (var1!.getOwnerDocument() !== this.ownerNode!.ownerDocument()) {
      const var6 = DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "WRONG_DOCUMENT_ERR", null);
      throw DOMException.new$HS(4, var6);
    } else if (var1!.getNodeType() !== 2) {
      const var5 = DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "HIERARCHY_REQUEST_ERR", null);
      throw DOMException.new$HS(3, var5);
    } else {
      const var2 = javaCheckCast(var1, isAttrImpl, "org.apache.xerces.dom.AttrImpl");
      if (var2!.isOwned$()) {
        if (var2!.getOwnerElement() !== this.ownerNode) {
          const var10 = DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "INUSE_ATTRIBUTE_ERR", null);
          throw DOMException.new$HS(10, var10);
        } else {
          return var1;
        }
      } else {
        var2!.ownerNode = this.ownerNode;
        var2!.isOwned$Z(true);
        let var3: number = this.findNamePoint$SS(var2!.getNamespaceURI(), var2!.getLocalName());
        let var4: AttrImpl | null = null;
        if (var3 >= 0) {
          var4 = javaCheckCast(this.nodes!.elementAt(var3), isAttrImpl, "org.apache.xerces.dom.AttrImpl");
          this.nodes!.setElementAt(var1, var3);
          var4!.ownerNode = this.ownerNode!.ownerDocument();
          var4!.isOwned$Z(false);
          var4!.isSpecified$Z(true);
        } else {
          var3 = this.findNamePoint$SI(var1!.getNodeName(), 0);
          if (var3 >= 0) {
            var4 = javaCheckCast(this.nodes!.elementAt(var3), isAttrImpl, "org.apache.xerces.dom.AttrImpl");
            this.nodes!.insertElementAt(var1, var3);
          } else {
            var3 = -1 - var3;
            if (null === this.nodes) {
              this.nodes = JavaVector.new$II(5, 10);
            }
            this.nodes!.insertElementAt(var1, var3);
          }
        }
        this.ownerNode!.ownerDocument()!.setAttrNode(var2, var4);
        if (!var2!.isNormalized$()) {
          this.ownerNode!.isNormalized$Z(false);
        }
        return var4;
      }
    }
  }

  // @port java:org.apache.xerces.dom.AttributeMap#removeNamedItem(Ljava/lang/String;)Lorg/w3c/dom/Node;
  removeNamedItem(var1: string | null): W3CNode | null {
    return this.internalRemoveNamedItem(var1, true);
  }

  // @port java:org.apache.xerces.dom.AttributeMap#internalRemoveNamedItem(Ljava/lang/String;Z)Lorg/w3c/dom/Node;
  protected internalRemoveNamedItem(var1: string | null, var2: boolean): W3CNode | null {
    if (this.isReadOnly$()) {
      const var5 = DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "NO_MODIFICATION_ALLOWED_ERR", null);
      throw DOMException.new$HS(7, var5);
    } else {
      const var3 = this.findNamePoint$SI(var1, 0);
      if (var3 < 0) {
        if (var2) {
          const var4 = DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "NOT_FOUND_ERR", null);
          throw DOMException.new$HS(8, var4);
        } else {
          return null;
        }
      } else {
        return this.remove(javaCheckCast(this.nodes!.elementAt(var3), isAttrImpl, "org.apache.xerces.dom.AttrImpl"), var3, true);
      }
    }
  }

  // @port java:org.apache.xerces.dom.AttributeMap#remove(Lorg/apache/xerces/dom/AttrImpl;IZ)Lorg/w3c/dom/Node;
  private remove(var1: AttrImpl | null, var2: number, var3: boolean): W3CNode | null {
    const var4 = this.ownerNode!.ownerDocument();
    const var5 = var1!.getNodeName();
    if (var1!.isIdAttribute$()) {
      var4!.removeIdentifier(var1!.getValue());
    }
    if (this.hasDefaults$() && var3) {
      const var6 = javaCheckCast(this.ownerNode, isElementImpl, "org.apache.xerces.dom.ElementImpl")!.getDefaultAttributes();
      let var7: W3CNode | null;
      if (var6 !== null && (var7 = var6!.getNamedItem(var5)) !== null && this.findNamePoint$SI(var5, var2 + 1) < 0) {
        const var8 = javaCheckCast(var7!.cloneNode(true), isNodeImpl, "org.apache.xerces.dom.NodeImpl");
        var8!.ownerNode = this.ownerNode;
        var8!.isOwned$Z(true);
        var8!.isSpecified$Z(false);
        this.nodes!.setElementAt(var8, var2);
        if (var1!.isIdAttribute$()) {
          var4!.putIdentifier$SO(var8!.getNodeValue(), javaCheckCast(this.ownerNode, isElementImpl, "org.apache.xerces.dom.ElementImpl"));
        }
      } else {
        this.nodes!.removeElementAt(var2);
      }
    } else {
      this.nodes!.removeElementAt(var2);
    }
    var1!.ownerNode = var4;
    var1!.isOwned$Z(false);
    var1!.isSpecified$Z(true);
    var1!.isIdAttribute$Z(false);
    var4!.removedAttrNode(var1, this.ownerNode, var5);
    return var1;
  }

  // @port java:org.apache.xerces.dom.AttributeMap#removeNamedItemNS(Ljava/lang/String;Ljava/lang/String;)Lorg/w3c/dom/Node;
  removeNamedItemNS(var1: string | null, var2: string | null): W3CNode | null {
    return this.internalRemoveNamedItemNS(var1, var2, true);
  }

  // @port java:org.apache.xerces.dom.AttributeMap#internalRemoveNamedItemNS(Ljava/lang/String;Ljava/lang/String;Z)Lorg/w3c/dom/Node;
  protected internalRemoveNamedItemNS(var1: string | null, var2: string | null, var3: boolean): W3CNode | null {
    if (this.isReadOnly$()) {
      const var12 = DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "NO_MODIFICATION_ALLOWED_ERR", null);
      throw DOMException.new$HS(7, var12);
    } else {
      const var4 = this.findNamePoint$SS(var1, var2);
      if (var4 < 0) {
        if (var3) {
          const var13 = DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "NOT_FOUND_ERR", null);
          throw DOMException.new$HS(8, var13);
        } else {
          return null;
        }
      } else {
        const var5 = javaCheckCast(this.nodes!.elementAt(var4), isAttrImpl, "org.apache.xerces.dom.AttrImpl");
        const var6 = this.ownerNode!.ownerDocument();
        if (var5!.isIdAttribute$()) {
          var6!.removeIdentifier(var5!.getValue());
        }
        const var7 = var5!.getNodeName();
        if (this.hasDefaults$()) {
          const var8 = javaCheckCast(this.ownerNode, isElementImpl, "org.apache.xerces.dom.ElementImpl")!.getDefaultAttributes();
          let var9: W3CNode | null;
          if (var8 !== null && (var9 = var8!.getNamedItem(var7)) !== null) {
            const var10 = this.findNamePoint$SI(var7, 0);
            if (var10 >= 0 && this.findNamePoint$SI(var7, var10 + 1) < 0) {
              const var11 = javaCheckCast(var9!.cloneNode(true), isNodeImpl, "org.apache.xerces.dom.NodeImpl");
              var11!.ownerNode = this.ownerNode;
              if (isAttrNSImpl(var11)) {
                javaCheckCast(var11, isAttrNSImpl, "org.apache.xerces.dom.AttrNSImpl")!.namespaceURI$$AttrNSImpl = var1;
              }
              var11!.isOwned$Z(true);
              var11!.isSpecified$Z(false);
              this.nodes!.setElementAt(var11, var4);
              if (var11!.isIdAttribute$()) {
                var6!.putIdentifier$SO(var11!.getNodeValue(), javaCheckCast(this.ownerNode, isElementImpl, "org.apache.xerces.dom.ElementImpl"));
              }
            } else {
              this.nodes!.removeElementAt(var4);
            }
          } else {
            this.nodes!.removeElementAt(var4);
          }
        } else {
          this.nodes!.removeElementAt(var4);
        }
        var5!.ownerNode = var6;
        var5!.isOwned$Z(false);
        var5!.isSpecified$Z(true);
        var5!.isIdAttribute$Z(false);
        var6!.removedAttrNode(var5, this.ownerNode, var2);
        return var5;
      }
    }
  }

  // @port java:org.apache.xerces.dom.AttributeMap#cloneMap(Lorg/apache/xerces/dom/NodeImpl;)Lorg/apache/xerces/dom/NamedNodeMapImpl;
  override cloneMap$NodeImpl(var1: NodeImpl | null): NamedNodeMapImpl | null {
    const var2 = AttributeMap.new$OO(javaCheckCast(var1, isElementImpl, "org.apache.xerces.dom.ElementImpl"), null);
    var2!.hasDefaults$Z(this.hasDefaults$());
    var2!.cloneContent(this);
    return var2;
  }

  // @port java:org.apache.xerces.dom.AttributeMap#cloneContent(Lorg/apache/xerces/dom/NamedNodeMapImpl;)V
  protected override cloneContent(var1: NamedNodeMapImpl | null): void {
    if (var1!.nodes !== null) {
      if (this.nodes === null) {
        this.nodes = JavaVector.new$I(var1!.nodes!.size());
      } else {
        this.nodes!.ensureCapacity(var1!.nodes!.size());
      }
      for (let var2: number = 0; var2 < var1!.nodes!.size(); var2++) {
        const var3 = javaCheckCast(var1!.nodes!.elementAt(var2), isNodeImpl, "org.apache.xerces.dom.NodeImpl");
        const var4 = javaCheckCast(var3!.cloneNode(true), isNodeImpl, "org.apache.xerces.dom.NodeImpl");
        var4!.isSpecified$Z(var3!.isSpecified$());
        this.nodes!.insertElementAt(var4, var2);
        var4!.ownerNode = this.ownerNode;
        var4!.isOwned$Z(true);
      }
    }
  }
}

registerClass(AttributeMap);
