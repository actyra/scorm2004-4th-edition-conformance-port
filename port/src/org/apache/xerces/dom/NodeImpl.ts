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
// Translated from port/decompiled/vineflower/xercesImpl/org/apache/xerces/dom/NodeImpl.java.
//
// Split (translation-conventions.md section 2): the members step 3 needs (scripts/sax-frontier.ts,
// domRequired). Still to come, with the steps that need them: the constructor(), getReadOnly(),
// setOwnerDocument(CoreDocumentImpl).
//
import { instanceTest, registerClass } from "../../../../java/classes.ts";
import { DOMException, isW3CDocument, type W3CDocument, type W3CEvent, type W3CAttributes, type W3CNode, type W3CNodeList } from "../../../../java/dom.ts";
import { caught, javaCheckCast, javaClone, javaStringValueOf, throwJava } from "../../../../java/runtime.ts";
import type { CoreDocumentImpl } from "./CoreDocumentImpl.ts";
import { DOMMessageFormatter } from "./DOMMessageFormatter.ts";

const isCoreDocumentImpl = instanceTest<CoreDocumentImpl>("org.apache.xerces.dom.CoreDocumentImpl");
const isNodeImpl = instanceTest<NodeImpl>("org.apache.xerces.dom.NodeImpl");

export abstract class NodeImpl implements W3CNode, W3CNodeList {
  static readonly $javaName: string = "org.apache.xerces.dom.NodeImpl";
  readonly $w3cNode = true as const;
  /** No DOM class overrides Object.hashCode or equals (java/Hashtable.ts). */
  readonly $identityHash = true as const;

  // @port java:org.apache.xerces.dom.NodeImpl#ownerNode:Lorg/apache/xerces/dom/NodeImpl;
  ownerNode: NodeImpl | null = null;
  // @port java:org.apache.xerces.dom.NodeImpl#flags:S
  protected flags: number = 0;

  // @port java:org.apache.xerces.dom.NodeImpl#<init>(Lorg/apache/xerces/dom/CoreDocumentImpl;)V
  protected init$O(var1: CoreDocumentImpl | null): void {
    // super(): java.lang.Object
    this.ownerNode = var1;
  }

  abstract getNodeType(): number;

  abstract getNodeName(): string | null;

  // @port java:org.apache.xerces.dom.NodeImpl#getNodeValue()Ljava/lang/String;
  getNodeValue(): string | null {
    return null;
  }

  // @port java:org.apache.xerces.dom.NodeImpl#setNodeValue(Ljava/lang/String;)V
  setNodeValue(var1: string | null): void {
  }

  // @port java:org.apache.xerces.dom.NodeImpl#appendChild(Lorg/w3c/dom/Node;)Lorg/w3c/dom/Node;
  appendChild(var1: W3CNode | null): W3CNode | null {
    return this.insertBefore(var1, null);
  }

  // @port java:org.apache.xerces.dom.NodeImpl#cloneNode(Z)Lorg/w3c/dom/Node;
  cloneNode(var1: boolean): W3CNode | null {
    if (this.needsSyncData$()) {
      this.synchronizeData();
    }
    let var2: NodeImpl | null;
    try {
      var2 = javaCheckCast(this.clone(), isNodeImpl, "org.apache.xerces.dom.NodeImpl");
      // Dead in the original: the class implements Cloneable, so Object.clone() never throws CloneNotSupportedException.
      /* node:coverage ignore next */
    } catch ($e) { const var4 = caught($e, "CloneNotSupportedException"); throwJava("RuntimeException", "**Internal Error**" + javaStringValueOf(var4)); }
    var2!.ownerNode = this.ownerDocument();
    var2!.isOwned$Z(false);
    var2!.isReadOnly$Z(false);
    this.ownerDocument()!.callUserDataHandlers(this, var2, 1);
    return var2;
  }

  /** Object.clone(), which cloneNode calls on this object: CoreDocumentImpl overrides it. */
  clone(): unknown {
    return javaClone(this);
  }

  // @port java:org.apache.xerces.dom.NodeImpl#getOwnerDocument()Lorg/w3c/dom/Document;
  getOwnerDocument(): W3CDocument | null {
    return this.isOwned$() ? this.ownerNode!.ownerDocument() : javaCheckCast(this.ownerNode, isW3CDocument, "org.w3c.dom.Document");
  }

  // @port java:org.apache.xerces.dom.NodeImpl#ownerDocument()Lorg/apache/xerces/dom/CoreDocumentImpl;
  ownerDocument(): CoreDocumentImpl | null {
    return this.isOwned$() ? this.ownerNode!.ownerDocument() : javaCheckCast(this.ownerNode, isCoreDocumentImpl, "org.apache.xerces.dom.CoreDocumentImpl");
  }

  // @port java:org.apache.xerces.dom.NodeImpl#getParentNode()Lorg/w3c/dom/Node;
  getParentNode(): W3CNode | null {
    return null;
  }

  // @port java:org.apache.xerces.dom.NodeImpl#parentNode()Lorg/apache/xerces/dom/NodeImpl;
  parentNode(): NodeImpl | null {
    return null;
  }

  // @port java:org.apache.xerces.dom.NodeImpl#getNextSibling()Lorg/w3c/dom/Node;
  getNextSibling(): W3CNode | null {
    return null;
  }

  // @port java:org.apache.xerces.dom.NodeImpl#getPreviousSibling()Lorg/w3c/dom/Node;
  getPreviousSibling(): W3CNode | null {
    return null;
  }

  // @port java:org.apache.xerces.dom.NodeImpl#getAttributes()Lorg/w3c/dom/NamedNodeMap;
  getAttributes(): W3CAttributes | null {
    return null;
  }

  // @port java:org.apache.xerces.dom.NodeImpl#hasChildNodes()Z
  hasChildNodes(): boolean {
    return false;
  }

  // @port java:org.apache.xerces.dom.NodeImpl#getChildNodes()Lorg/w3c/dom/NodeList;
  getChildNodes(): W3CNodeList | null {
    return this;
  }

  // @port java:org.apache.xerces.dom.NodeImpl#getFirstChild()Lorg/w3c/dom/Node;
  getFirstChild(): W3CNode | null {
    return null;
  }

  // @port java:org.apache.xerces.dom.NodeImpl#getLastChild()Lorg/w3c/dom/Node;
  getLastChild(): W3CNode | null {
    return null;
  }

  // @port java:org.apache.xerces.dom.NodeImpl#insertBefore(Lorg/w3c/dom/Node;Lorg/w3c/dom/Node;)Lorg/w3c/dom/Node;
  insertBefore(var1: W3CNode | null, var2: W3CNode | null): W3CNode | null {
    throw DOMException.new$HS(3, DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "HIERARCHY_REQUEST_ERR", null));
  }

  // @port java:org.apache.xerces.dom.NodeImpl#removeChild(Lorg/w3c/dom/Node;)Lorg/w3c/dom/Node;
  removeChild(var1: W3CNode | null): W3CNode | null {
    throw DOMException.new$HS(8, DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "NOT_FOUND_ERR", null));
  }

  // @port java:org.apache.xerces.dom.NodeImpl#getLength()I
  getLength(): number {
    return 0;
  }

  // @port java:org.apache.xerces.dom.NodeImpl#item(I)Lorg/w3c/dom/Node;
  item(var1: number): W3CNode | null {
    return null;
  }

  // @port java:org.apache.xerces.dom.NodeImpl#getNamespaceURI()Ljava/lang/String;
  getNamespaceURI(): string | null {
    return null;
  }

  // @port java:org.apache.xerces.dom.NodeImpl#getLocalName()Ljava/lang/String;
  getLocalName(): string | null {
    return null;
  }

  // @port java:org.apache.xerces.dom.NodeImpl#dispatchEvent(Lorg/w3c/dom/events/Event;)Z
  dispatchEvent(var1: W3CEvent | null): boolean {
    return this.ownerDocument()!.dispatchEvent$OO(this, var1);
  }

  // @port java:org.apache.xerces.dom.NodeImpl#setReadOnly(ZZ)V
  setReadOnly$ZZ(var1: boolean, var2: boolean): void {
    if (this.needsSyncData$()) {
      this.synchronizeData();
    }
    this.isReadOnly$Z(var1);
  }

  // @port java:org.apache.xerces.dom.NodeImpl#changed()V
  protected changed(): void {
    this.ownerDocument()!.changed();
  }

  // @port java:org.apache.xerces.dom.NodeImpl#synchronizeData()V
  protected synchronizeData(): void {
    this.needsSyncData$Z(false);
  }

  // @port java:org.apache.xerces.dom.NodeImpl#isReadOnly()Z
  isReadOnly$(): boolean {
    return (this.flags & 1) !== 0;
  }

  // @port java:org.apache.xerces.dom.NodeImpl#isReadOnly(Z)V
  isReadOnly$Z(var1: boolean): void {
    this.flags = var1 ? ((this.flags | 1) << 16) >> 16 : ((this.flags & -2) << 16) >> 16;
  }

  // @port java:org.apache.xerces.dom.NodeImpl#needsSyncData()Z
  needsSyncData$(): boolean {
    return (this.flags & 2) !== 0;
  }

  // @port java:org.apache.xerces.dom.NodeImpl#needsSyncData(Z)V
  needsSyncData$Z(var1: boolean): void {
    this.flags = var1 ? ((this.flags | 2) << 16) >> 16 : ((this.flags & -3) << 16) >> 16;
  }

  // @port java:org.apache.xerces.dom.NodeImpl#needsSyncChildren()Z
  needsSyncChildren$(): boolean {
    return (this.flags & 4) !== 0;
  }

  // @port java:org.apache.xerces.dom.NodeImpl#needsSyncChildren(Z)V
  needsSyncChildren$Z(var1: boolean): void {
    this.flags = var1 ? ((this.flags | 4) << 16) >> 16 : ((this.flags & -5) << 16) >> 16;
  }

  // @port java:org.apache.xerces.dom.NodeImpl#isOwned()Z
  isOwned$(): boolean {
    return (this.flags & 8) !== 0;
  }

  // @port java:org.apache.xerces.dom.NodeImpl#isOwned(Z)V
  isOwned$Z(var1: boolean): void {
    this.flags = var1 ? ((this.flags | 8) << 16) >> 16 : ((this.flags & -9) << 16) >> 16;
  }

  // @port java:org.apache.xerces.dom.NodeImpl#isFirstChild()Z
  isFirstChild$(): boolean {
    return (this.flags & 16) !== 0;
  }

  // @port java:org.apache.xerces.dom.NodeImpl#isFirstChild(Z)V
  isFirstChild$Z(var1: boolean): void {
    this.flags = var1 ? ((this.flags | 16) << 16) >> 16 : ((this.flags & -17) << 16) >> 16;
  }

  // @port java:org.apache.xerces.dom.NodeImpl#isSpecified()Z
  isSpecified$(): boolean {
    return (this.flags & 32) !== 0;
  }

  // @port java:org.apache.xerces.dom.NodeImpl#isSpecified(Z)V
  isSpecified$Z(var1: boolean): void {
    this.flags = var1 ? ((this.flags | 32) << 16) >> 16 : ((this.flags & -33) << 16) >> 16;
  }

  // @port java:org.apache.xerces.dom.NodeImpl#internalIsIgnorableWhitespace()Z
  internalIsIgnorableWhitespace(): boolean {
    return (this.flags & 64) !== 0;
  }

  // @port java:org.apache.xerces.dom.NodeImpl#isIgnorableWhitespace(Z)V
  isIgnorableWhitespace$Z(var1: boolean): void {
    this.flags = var1 ? ((this.flags | 64) << 16) >> 16 : ((this.flags & -65) << 16) >> 16;
  }

  // @port java:org.apache.xerces.dom.NodeImpl#hasStringValue()Z
  hasStringValue$(): boolean {
    return (this.flags & 128) !== 0;
  }

  // @port java:org.apache.xerces.dom.NodeImpl#hasStringValue(Z)V
  hasStringValue$Z(var1: boolean): void {
    this.flags = var1 ? ((this.flags | 128) << 16) >> 16 : ((this.flags & -129) << 16) >> 16;
  }

  // @port java:org.apache.xerces.dom.NodeImpl#isNormalized()Z
  isNormalized$(): boolean {
    return (this.flags & 256) === 0;
  }

  // @port java:org.apache.xerces.dom.NodeImpl#isNormalized(Z)V
  isNormalized$Z(var1: boolean): void {
    if (!var1 && this.isNormalized$() && this.ownerNode !== null) {
      this.ownerNode!.isNormalized$Z(false);
    }
    this.flags = var1 ? ((this.flags & -257) << 16) >> 16 : ((this.flags | 256) << 16) >> 16;
  }

  // @port java:org.apache.xerces.dom.NodeImpl#isIdAttribute()Z
  isIdAttribute$(): boolean {
    return (this.flags & 512) !== 0;
  }

  // @port java:org.apache.xerces.dom.NodeImpl#isIdAttribute(Z)V
  isIdAttribute$Z(var1: boolean): void {
    this.flags = var1 ? ((this.flags | 512) << 16) >> 16 : ((this.flags & -513) << 16) >> 16;
  }

  // @port java:org.apache.xerces.dom.NodeImpl#toString()Ljava/lang/String;
  toString(): string {
    return "[" + this.getNodeName() + ": " + this.getNodeValue() + "]";
  }
}

registerClass(NodeImpl);
