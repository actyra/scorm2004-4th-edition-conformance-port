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
// Translated from port/decompiled/vineflower/xercesImpl/org/apache/xerces/dom/DeferredDocumentImpl.java.
//
// @port java:org.apache.xerces.dom.DeferredDocumentImpl
//
import { instanceTest, registerClass } from "../../../../java/classes.ts";
import { JavaHashtable } from "../../../../java/Hashtable.ts";
import { JavaStringBuffer } from "../../../../java/StringBuffer.ts";
import { isW3CElement, type W3CElement, type W3CNode } from "../../../../java/dom.ts";
import { JavaVector, arraycopy, aset, at, javaCheckCast, newArray, throwJava } from "../../../../java/runtime.ts";
import type { AttrImpl } from "./AttrImpl.ts";
import type { ChildNode } from "./ChildNode.ts";
import { DeferredAttrImpl } from "./DeferredAttrImpl.ts";
import { DeferredAttrNSImpl } from "./DeferredAttrNSImpl.ts";
import { DeferredCDATASectionImpl } from "./DeferredCDATASectionImpl.ts";
import { DeferredCommentImpl } from "./DeferredCommentImpl.ts";
import { DeferredDocumentTypeImpl } from "./DeferredDocumentTypeImpl.ts";
import { DeferredElementDefinitionImpl } from "./DeferredElementDefinitionImpl.ts";
import { DeferredElementImpl } from "./DeferredElementImpl.ts";
import { DeferredElementNSImpl } from "./DeferredElementNSImpl.ts";
import { DeferredEntityImpl } from "./DeferredEntityImpl.ts";
import { DeferredEntityReferenceImpl } from "./DeferredEntityReferenceImpl.ts";
import { isDeferredNode, type DeferredNode } from "./DeferredNode.ts";
import { DeferredNotationImpl } from "./DeferredNotationImpl.ts";
import { DeferredProcessingInstructionImpl } from "./DeferredProcessingInstructionImpl.ts";
import { DeferredTextImpl } from "./DeferredTextImpl.ts";
import { DocumentImpl } from "./DocumentImpl.ts";
import type { DocumentTypeImpl } from "./DocumentTypeImpl.ts";
import type { ElementImpl } from "./ElementImpl.ts";
import type { ParentNode } from "./ParentNode.ts";

const isChildNode = instanceTest<ChildNode>("org.apache.xerces.dom.ChildNode");
const isDeferredDocumentImpl$RefCount = instanceTest<DeferredDocumentImpl$RefCount>("org.apache.xerces.dom.DeferredDocumentImpl$RefCount");
const isDocumentTypeImpl = instanceTest<DocumentTypeImpl>("org.apache.xerces.dom.DocumentTypeImpl");
const isElementImpl = instanceTest<ElementImpl>("org.apache.xerces.dom.ElementImpl");
const isString = (o: unknown): o is string => typeof o === "string";

export class DeferredDocumentImpl extends DocumentImpl implements DeferredNode {
  static override readonly $javaName: string = "org.apache.xerces.dom.DeferredDocumentImpl";
  readonly $deferredNode = true as const;

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#fNodeCount:I
  protected fNodeCount: number = 0;
  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#fNodeType:[[I
  protected fNodeType: (number[] | null)[] | null = null;
  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#fNodeName:[[Ljava/lang/Object;
  protected fNodeName: (unknown[] | null)[] | null = null;
  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#fNodeValue:[[Ljava/lang/Object;
  protected fNodeValue: (unknown[] | null)[] | null = null;
  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#fNodeParent:[[I
  protected fNodeParent: (number[] | null)[] | null = null;
  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#fNodeLastChild:[[I
  protected fNodeLastChild: (number[] | null)[] | null = null;
  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#fNodePrevSib:[[I
  protected fNodePrevSib: (number[] | null)[] | null = null;
  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#fNodeURI:[[Ljava/lang/Object;
  protected fNodeURI: (unknown[] | null)[] | null = null;
  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#fNodeExtra:[[I
  protected fNodeExtra: (number[] | null)[] | null = null;
  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#fIdCount:I
  protected fIdCount: number = 0;
  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#fIdName:[Ljava/lang/String;
  protected fIdName: (string | null)[] | null = null;
  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#fIdElement:[I
  protected fIdElement: number[] | null = null;
  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#fNamespacesEnabled:Z
  protected fNamespacesEnabled: boolean = false;
  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#fBufferStr:Ljava/lang/StringBuffer;
  private fBufferStr: JavaStringBuffer | null = null;
  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#fStrChunks:Ljava/util/Vector;
  private fStrChunks: JavaVector<unknown> | null = null;

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#<init>(Z)V
  protected override init$Z(var1: boolean): void {
    this.init$ZZ(var1, false);
  }
  static override new$Z(var1: boolean): DeferredDocumentImpl {
    const o = new DeferredDocumentImpl();
    o.init$Z(var1);
    return o;
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#<init>(ZZ)V
  protected init$ZZ(var1: boolean, var2: boolean): void {
    super.init$Z(var2);
    this.fNodeCount = 0;
    this.fNamespacesEnabled = false;
    this.fBufferStr = JavaStringBuffer.new$();
    this.fStrChunks = JavaVector.new$();
    this.needsSyncData$Z(true);
    this.needsSyncChildren$Z(true);
    this.fNamespacesEnabled = var1;
  }
  static new$ZZ(var1: boolean, var2: boolean): DeferredDocumentImpl {
    const o = new DeferredDocumentImpl();
    o.init$ZZ(var1, var2);
    return o;
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#createDeferredDocument()I
  createDeferredDocument(): number {
    return this.createNode(9);
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#createDeferredDocumentType(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)I
  createDeferredDocumentType(var1: string | null, var2: string | null, var3: string | null): number {
    const var4 = this.createNode(10);
    const var5 = var4 >> 11;
    const var6 = var4 & 2047;
    const var7 = this.createNode(0);
    const var8 = var7 >> 11;
    const var9 = var7 & 2047;
    this.setChunkValue(this.fNodeName, var1, var5, var6);
    this.setChunkValue(this.fNodeValue, var2, var5, var6);
    this.setChunkValue(this.fNodeURI, var3, var5, var6);
    this.setChunkIndex(this.fNodeExtra, var7, var5, var6);
    return var4;
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#setInternalSubset(ILjava/lang/String;)V
  setInternalSubset$IS(var1: number, var2: string | null): void {
    const var3 = var1 >> 11;
    const var4 = var1 & 2047;
    const var5 = at(at(this.fNodeExtra, var3), var4);
    const var6 = var5 >> 11;
    const var7 = var5 & 2047;
    this.setChunkValue(this.fNodeValue, var2, var6, var7);
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#createDeferredNotation(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)I
  createDeferredNotation(var1: string | null, var2: string | null, var3: string | null, var4: string | null): number {
    const var5 = this.createNode(12);
    const var6 = var5 >> 11;
    const var7 = var5 & 2047;
    const var8 = this.createNode(12);
    const var9 = var8 >> 11;
    const var10 = var8 & 2047;
    this.setChunkValue(this.fNodeName, var1, var6, var7);
    this.setChunkValue(this.fNodeValue, var2, var6, var7);
    this.setChunkValue(this.fNodeURI, var3, var6, var7);
    this.setChunkIndex(this.fNodeExtra, var8, var6, var7);
    this.setChunkValue(this.fNodeName, var4, var9, var10);
    return var5;
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#createDeferredEntity(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)I
  createDeferredEntity(var1: string | null, var2: string | null, var3: string | null, var4: string | null, var5: string | null): number {
    const var6 = this.createNode(6);
    const var7 = var6 >> 11;
    const var8 = var6 & 2047;
    const var9 = this.createNode(6);
    const var10 = var9 >> 11;
    const var11 = var9 & 2047;
    this.setChunkValue(this.fNodeName, var1, var7, var8);
    this.setChunkValue(this.fNodeValue, var2, var7, var8);
    this.setChunkValue(this.fNodeURI, var3, var7, var8);
    this.setChunkIndex(this.fNodeExtra, var9, var7, var8);
    this.setChunkValue(this.fNodeName, var4, var10, var11);
    this.setChunkValue(this.fNodeValue, null, var10, var11);
    this.setChunkValue(this.fNodeURI, null, var10, var11);
    const var12 = this.createNode(6);
    const var13 = var12 >> 11;
    const var14 = var12 & 2047;
    this.setChunkIndex(this.fNodeExtra, var12, var10, var11);
    this.setChunkValue(this.fNodeName, var5, var13, var14);
    return var6;
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#getDeferredEntityBaseURI(I)Ljava/lang/String;
  getDeferredEntityBaseURI(var1: number): string | null {
    if (var1 !== -1) {
      let var2: number = this.getNodeExtra$IZ(var1, false);
      var2 = this.getNodeExtra$IZ(var2, false);
      return this.getNodeName$IZ(var2, false);
    } else {
      return null;
    }
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#setEntityInfo(ILjava/lang/String;Ljava/lang/String;)V
  setEntityInfo(var1: number, var2: string | null, var3: string | null): void {
    const var4 = this.getNodeExtra$IZ(var1, false);
    if (var4 !== -1) {
      const var5 = var4 >> 11;
      const var6 = var4 & 2047;
      this.setChunkValue(this.fNodeValue, var2, var5, var6);
      this.setChunkValue(this.fNodeURI, var3, var5, var6);
    }
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#setActualEncoding(ILjava/lang/String;)V
  setActualEncoding$IS(var1: number, var2: string | null): void {
    const var3 = this.getNodeExtra$IZ(var1, false);
    const var4 = this.getNodeExtra$IZ(var3, false);
    const var5 = var4 >> 11;
    const var6 = var4 & 2047;
    this.setChunkValue(this.fNodeValue, var2, var5, var6);
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#createDeferredEntityReference(Ljava/lang/String;Ljava/lang/String;)I
  createDeferredEntityReference(var1: string | null, var2: string | null): number {
    const var3 = this.createNode(5);
    const var4 = var3 >> 11;
    const var5 = var3 & 2047;
    this.setChunkValue(this.fNodeName, var1, var4, var5);
    this.setChunkValue(this.fNodeValue, var2, var4, var5);
    return var3;
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#createDeferredElement(Ljava/lang/String;Ljava/lang/String;)I
  createDeferredElement$SS(var1: string | null, var2: string | null): number {
    const var3 = this.createNode(1);
    const var4 = var3 >> 11;
    const var5 = var3 & 2047;
    this.setChunkValue(this.fNodeName, var2, var4, var5);
    this.setChunkValue(this.fNodeURI, var1, var4, var5);
    return var3;
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#setDeferredAttribute(ILjava/lang/String;Ljava/lang/String;Ljava/lang/String;Z)I
  setDeferredAttribute(var1: number, var2: string | null, var3: string | null, var4: string | null, var5: boolean): number {
    const var6 = this.createDeferredAttribute$SSSZ(var2, var3, var4, var5);
    const var7 = var6 >> 11;
    const var8 = var6 & 2047;
    this.setChunkIndex(this.fNodeParent, var1, var7, var8);
    const var9 = var1 >> 11;
    const var10 = var1 & 2047;
    const var11 = this.getChunkIndex(this.fNodeExtra, var9, var10);
    if (var11 !== 0) {
      const var12 = var11 >> 11;
      const var13 = var11 & 2047;
      this.setChunkIndex(this.fNodePrevSib, var11, var7, var8);
    }
    this.setChunkIndex(this.fNodeExtra, var6, var9, var10);
    return var6;
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#createDeferredAttribute(Ljava/lang/String;Ljava/lang/String;Z)I
  createDeferredAttribute$SSZ(var1: string | null, var2: string | null, var3: boolean): number {
    return this.createDeferredAttribute$SSSZ(var1, null, var2, var3);
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#createDeferredAttribute(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Z)I
  createDeferredAttribute$SSSZ(var1: string | null, var2: string | null, var3: string | null, var4: boolean): number {
    const var5 = this.createNode(2);
    const var6 = var5 >> 11;
    const var7 = var5 & 2047;
    this.setChunkValue(this.fNodeName, var1, var6, var7);
    this.setChunkValue(this.fNodeURI, var2, var6, var7);
    this.setChunkValue(this.fNodeValue, var3, var6, var7);
    const var8 = var4 ? 32 : 0;
    this.setChunkIndex(this.fNodeExtra, var8, var6, var7);
    return var5;
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#createDeferredElementDefinition(Ljava/lang/String;)I
  createDeferredElementDefinition(var1: string | null): number {
    const var2 = this.createNode(-1);
    const var3 = var2 >> 11;
    const var4 = var2 & 2047;
    this.setChunkValue(this.fNodeName, var1, var3, var4);
    return var2;
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#createDeferredTextNode(Ljava/lang/String;Z)I
  createDeferredTextNode(var1: string | null, var2: boolean): number {
    const var3 = this.createNode(3);
    const var4 = var3 >> 11;
    const var5 = var3 & 2047;
    this.setChunkValue(this.fNodeValue, var1, var4, var5);
    this.setChunkIndex(this.fNodeExtra, var2 ? 1 : 0, var4, var5);
    return var3;
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#createDeferredCDATASection(Ljava/lang/String;)I
  createDeferredCDATASection(var1: string | null): number {
    const var2 = this.createNode(4);
    const var3 = var2 >> 11;
    const var4 = var2 & 2047;
    this.setChunkValue(this.fNodeValue, var1, var3, var4);
    return var2;
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#createDeferredProcessingInstruction(Ljava/lang/String;Ljava/lang/String;)I
  createDeferredProcessingInstruction(var1: string | null, var2: string | null): number {
    const var3 = this.createNode(7);
    const var4 = var3 >> 11;
    const var5 = var3 & 2047;
    this.setChunkValue(this.fNodeName, var1, var4, var5);
    this.setChunkValue(this.fNodeValue, var2, var4, var5);
    return var3;
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#setDeferredPIBaseURI(ILjava/lang/String;)I
  setDeferredPIBaseURI(var1: number, var2: string | null): number {
    const var3 = var1 >> 11;
    const var4 = var1 & 2047;
    this.setChunkValue(this.fNodeURI, var2, var3, var4);
    return var1;
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#createDeferredComment(Ljava/lang/String;)I
  createDeferredComment(var1: string | null): number {
    const var2 = this.createNode(8);
    const var3 = var2 >> 11;
    const var4 = var2 & 2047;
    this.setChunkValue(this.fNodeValue, var1, var3, var4);
    return var2;
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#cloneNode(IZ)I
  cloneNode$IZ(var1: number, var2: boolean): number {
    const var3 = var1 >> 11;
    const var4 = var1 & 2047;
    const var5 = at(at(this.fNodeType, var3), var4);
    const var6 = this.createNode(((var5) << 16) >> 16);
    const var7 = var6 >> 11;
    const var8 = var6 & 2047;
    this.setChunkValue(this.fNodeName, at(at(this.fNodeName, var3), var4), var7, var8);
    this.setChunkValue(this.fNodeValue, at(at(this.fNodeValue, var3), var4), var7, var8);
    this.setChunkValue(this.fNodeURI, at(at(this.fNodeURI, var3), var4), var7, var8);
    let var9: number = at(at(this.fNodeExtra, var3), var4);
    if (var9 !== -1) {
      if (var5 !== 2 && var5 !== 3) {
        var9 = this.cloneNode$IZ(var9, false);
      }
      this.setChunkIndex(this.fNodeExtra, var9, var7, var8);
    }
    if (var2) {
      let var10: number = -1;
      for (let var11: number = this.getLastChild$IZ(var1, false); var11 !== -1; var11 = this.getRealPrevSibling$IZ(var11, false)) {
        const var12 = this.cloneNode$IZ(var11, var2);
        this.insertBefore$III(var6, var12, var10);
        var10 = var12;
      }
    }
    return var6;
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#appendChild(II)V
  appendChild$II(var1: number, var2: number): void {
    const var3 = var1 >> 11;
    const var4 = var1 & 2047;
    const var5 = var2 >> 11;
    const var6 = var2 & 2047;
    this.setChunkIndex(this.fNodeParent, var1, var5, var6);
    const var7 = this.getChunkIndex(this.fNodeLastChild, var3, var4);
    this.setChunkIndex(this.fNodePrevSib, var7, var5, var6);
    this.setChunkIndex(this.fNodeLastChild, var2, var3, var4);
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#setIdAttributeNode(II)V
  setIdAttributeNode$II(var1: number, var2: number): void {
    const var3 = var2 >> 11;
    const var4 = var2 & 2047;
    let var5: number = this.getChunkIndex(this.fNodeExtra, var3, var4);
    var5 |= 512;
    this.setChunkIndex(this.fNodeExtra, var5, var3, var4);
    const var6 = this.getChunkValue(this.fNodeValue, var3, var4);
    this.putIdentifier$SI(var6, var1);
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#setIdAttribute(I)V
  setIdAttribute$I(var1: number): void {
    const var2 = var1 >> 11;
    const var3 = var1 & 2047;
    let var4: number = this.getChunkIndex(this.fNodeExtra, var2, var3);
    var4 |= 512;
    this.setChunkIndex(this.fNodeExtra, var4, var2, var3);
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#insertBefore(III)I
  insertBefore$III(var1: number, var2: number, var3: number): number {
    if (var3 === -1) {
      this.appendChild$II(var1, var2);
      return var2;
    } else {
      const var4 = var2 >> 11;
      const var5 = var2 & 2047;
      const var6 = var3 >> 11;
      const var7 = var3 & 2047;
      const var8 = this.getChunkIndex(this.fNodePrevSib, var6, var7);
      this.setChunkIndex(this.fNodePrevSib, var2, var6, var7);
      this.setChunkIndex(this.fNodePrevSib, var8, var4, var5);
      return var2;
    }
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#setAsLastChild(II)V
  setAsLastChild(var1: number, var2: number): void {
    const var3 = var1 >> 11;
    const var4 = var1 & 2047;
    const var5 = var2 >> 11;
    const var6 = var2 & 2047;
    this.setChunkIndex(this.fNodeLastChild, var2, var3, var4);
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#getParentNode(IZ)I
  getParentNode$IZ(var1: number, var2: boolean): number {
    if (var1 === -1) {
      return -1;
    } else {
      const var3 = var1 >> 11;
      const var4 = var1 & 2047;
      return var2 ? this.clearChunkIndex(this.fNodeParent, var3, var4) : this.getChunkIndex(this.fNodeParent, var3, var4);
    }
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#getLastChild(I)I
  getLastChild$I(var1: number): number {
    return this.getLastChild$IZ(var1, true);
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#getLastChild(IZ)I
  getLastChild$IZ(var1: number, var2: boolean): number {
    if (var1 === -1) {
      return -1;
    } else {
      const var3 = var1 >> 11;
      const var4 = var1 & 2047;
      return var2 ? this.clearChunkIndex(this.fNodeLastChild, var3, var4) : this.getChunkIndex(this.fNodeLastChild, var3, var4);
    }
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#getPrevSibling(I)I
  getPrevSibling$I(var1: number): number {
    return this.getPrevSibling$IZ(var1, true);
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#getPrevSibling(IZ)I
  getPrevSibling$IZ(var1: number, var2: boolean): number {
    if (var1 === -1) {
      return -1;
    } else {
      let var3: number = var1 >> 11;
      let var4: number = var1 & 2047;
      let var5: number = this.getChunkIndex(this.fNodeType, var3, var4);
      if (var5 === 3) {
        do {
          var1 = this.getChunkIndex(this.fNodePrevSib, var3, var4);
          if (var1 === -1) {
            break;
          }
          var3 = var1 >> 11;
          var4 = var1 & 2047;
          var5 = this.getChunkIndex(this.fNodeType, var3, var4);
        } while (var5 === 3);
      } else {
        var1 = this.getChunkIndex(this.fNodePrevSib, var3, var4);
      }
      return var1;
    }
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#getRealPrevSibling(I)I
  getRealPrevSibling$I(var1: number): number {
    return this.getRealPrevSibling$IZ(var1, true);
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#getRealPrevSibling(IZ)I
  getRealPrevSibling$IZ(var1: number, var2: boolean): number {
    if (var1 === -1) {
      return -1;
    } else {
      const var3 = var1 >> 11;
      const var4 = var1 & 2047;
      return var2 ? this.clearChunkIndex(this.fNodePrevSib, var3, var4) : this.getChunkIndex(this.fNodePrevSib, var3, var4);
    }
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#lookupElementDefinition(Ljava/lang/String;)I
  lookupElementDefinition(var1: string | null): number {
    if (this.fNodeCount > 1) {
      let var2: number = -1;
      let var3: number = 0;
      let var4: number = 0;
      let var5: number = this.getChunkIndex(this.fNodeLastChild, var3, var4);
      while (var5 !== -1) {
        var3 = var5 >> 11;
        var4 = var5 & 2047;
        if (this.getChunkIndex(this.fNodeType, var3, var4) === 10) {
          var2 = var5;
          break;
        }
        var5 = this.getChunkIndex(this.fNodePrevSib, var3, var4);
      }
      if (var2 === -1) {
        return -1;
      }
      var3 = var2 >> 11;
      var4 = var2 & 2047;
      let var6: number = this.getChunkIndex(this.fNodeLastChild, var3, var4);
      while (var6 !== -1) {
        var3 = var6 >> 11;
        var4 = var6 & 2047;
        if (this.getChunkIndex(this.fNodeType, var3, var4) === -1 && this.getChunkValue(this.fNodeName, var3, var4) === var1) {
          return var6;
        }
        var6 = this.getChunkIndex(this.fNodePrevSib, var3, var4);
      }
    }
    return -1;
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#getNodeObject(I)Lorg/apache/xerces/dom/DeferredNode;
  getNodeObject(var1: number): DeferredNode | null {
    if (var1 === -1) {
      return null;
    } else {
      const var2 = var1 >> 11;
      const var3 = var1 & 2047;
      const var4 = this.getChunkIndex(this.fNodeType, var2, var3);
      if (var4 !== 3 && var4 !== 4) {
        this.clearChunkIndex(this.fNodeType, var2, var3);
      }
      let var5: unknown = null;
      switch (var4) {
        case -1:
          var5 = DeferredElementDefinitionImpl.new$OI(this, var1);
          break;
        case 0:
        case 11:
        default:
          throwJava("IllegalArgumentException", "type: " + var4);
        case 1:
          if (this.fNamespacesEnabled) {
            var5 = DeferredElementNSImpl.new$OI(this, var1);
          } else {
            var5 = DeferredElementImpl.new$OI(this, var1);
          }
          if (this.docElement === null) {
            this.docElement = javaCheckCast(var5, isElementImpl, "org.apache.xerces.dom.ElementImpl");
          }
          if (this.fIdElement !== null) {
            let var6: number = DeferredDocumentImpl.binarySearch(this.fIdElement, 0, this.fIdCount - 1, var1);
            while (var6 !== -1) {
              const var7 = at(this.fIdName, var6);
              if (var7 !== null) {
                this.putIdentifier0(var7, javaCheckCast(var5, isW3CElement, "org.w3c.dom.Element"));
                aset(this.fIdName, var6, null);
              }
              if (var6 + 1 < this.fIdCount && at(this.fIdElement, var6 + 1) === var1) {
                var6++;
              } else {
                var6 = -1;
              }
            }
          }
          break;
        case 2:
          if (this.fNamespacesEnabled) {
            var5 = DeferredAttrNSImpl.new$OI(this, var1);
          } else {
            var5 = DeferredAttrImpl.new$OI(this, var1);
          }
          break;
        case 3:
          var5 = DeferredTextImpl.new$OI(this, var1);
          break;
        case 4:
          var5 = DeferredCDATASectionImpl.new$OI(this, var1);
          break;
        case 5:
          var5 = DeferredEntityReferenceImpl.new$OI(this, var1);
          break;
        case 6:
          var5 = DeferredEntityImpl.new$OI(this, var1);
          break;
        case 7:
          var5 = DeferredProcessingInstructionImpl.new$OI(this, var1);
          break;
        case 8:
          var5 = DeferredCommentImpl.new$OI(this, var1);
          break;
        case 9:
          var5 = this;
          break;
        case 10:
          var5 = DeferredDocumentTypeImpl.new$OI(this, var1);
          this.docType = javaCheckCast(var5, isDocumentTypeImpl, "org.apache.xerces.dom.DocumentTypeImpl");
          break;
        case 12:
          var5 = DeferredNotationImpl.new$OI(this, var1);
      }
      if (var5 !== null) {
        return javaCheckCast(var5, isDeferredNode, "org.apache.xerces.dom.DeferredNode");
      // Dead in the original: every case that does not throw has set the node.
      /* node:coverage ignore next */
      } else { throwJava("IllegalArgumentException"); }
    }
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#getNodeName(I)Ljava/lang/String;
  getNodeName$I(var1: number): string | null {
    return this.getNodeName$IZ(var1, true);
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#getNodeName(IZ)Ljava/lang/String;
  getNodeName$IZ(var1: number, var2: boolean): string | null {
    if (var1 === -1) {
      return null;
    } else {
      const var3 = var1 >> 11;
      const var4 = var1 & 2047;
      return var2 ? this.clearChunkValue(this.fNodeName, var3, var4) : this.getChunkValue(this.fNodeName, var3, var4);
    }
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#getNodeValueString(I)Ljava/lang/String;
  getNodeValueString$I(var1: number): string | null {
    return this.getNodeValueString$IZ(var1, true);
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#getNodeValueString(IZ)Ljava/lang/String;
  getNodeValueString$IZ(var1: number, var2: boolean): string | null {
    if (var1 === -1) {
      return null;
    } else {
      let var3: number = var1 >> 11;
      let var4: number = var1 & 2047;
      let var5: string | null = var2 ? this.clearChunkValue(this.fNodeValue, var3, var4) : this.getChunkValue(this.fNodeValue, var3, var4);
      if (var5 === null) {
        return null;
      } else {
        const var6 = this.getChunkIndex(this.fNodeType, var3, var4);
        if (var6 === 3) {
          let var7: number = this.getRealPrevSibling$I(var1);
          if (var7 !== -1 && this.getNodeType$IZ(var7, false) === 3) {
            this.fStrChunks!.addElement(var5);
            do {
              var3 = var7 >> 11;
              var4 = var7 & 2047;
              var5 = this.getChunkValue(this.fNodeValue, var3, var4);
              this.fStrChunks!.addElement(var5);
              var7 = this.getChunkIndex(this.fNodePrevSib, var3, var4);
            } while (var7 !== -1 && this.getNodeType$IZ(var7, false) === 3);
            const var8 = this.fStrChunks!.size();
            for (let var9: number = var8 - 1; var9 >= 0; var9--) {
              this.fBufferStr!.append(javaCheckCast(this.fStrChunks!.elementAt(var9), isString, "java.lang.String"));
            }
            var5 = this.fBufferStr!.toString();
            this.fStrChunks!.removeAllElements();
            this.fBufferStr!.setLength(0);
            return var5;
          }
        } else if (var6 === 4) {
          let var18: number = this.getLastChild$IZ(var1, false);
          if (var18 !== -1) {
            this.fBufferStr!.append(var5);
            while (var18 !== -1) {
              var3 = var18 >> 11;
              var4 = var18 & 2047;
              var5 = this.getChunkValue(this.fNodeValue, var3, var4);
              this.fStrChunks!.addElement(var5);
              var18 = this.getChunkIndex(this.fNodePrevSib, var3, var4);
            }
            for (let var19: number = this.fStrChunks!.size() - 1; var19 >= 0; var19--) {
              this.fBufferStr!.append(javaCheckCast(this.fStrChunks!.elementAt(var19), isString, "java.lang.String"));
            }
            var5 = this.fBufferStr!.toString();
            this.fStrChunks!.setSize(0);
            this.fBufferStr!.setLength(0);
            return var5;
          }
        }
        return var5;
      }
    }
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#getNodeValue(I)Ljava/lang/String;
  getNodeValue$I(var1: number): string | null {
    return this.getNodeValue$IZ(var1, true);
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#getNodeValue(IZ)Ljava/lang/String;
  getNodeValue$IZ(var1: number, var2: boolean): string | null {
    if (var1 === -1) {
      return null;
    } else {
      const var3 = var1 >> 11;
      const var4 = var1 & 2047;
      return var2 ? this.clearChunkValue(this.fNodeValue, var3, var4) : this.getChunkValue(this.fNodeValue, var3, var4);
    }
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#getNodeExtra(I)I
  getNodeExtra$I(var1: number): number {
    return this.getNodeExtra$IZ(var1, true);
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#getNodeExtra(IZ)I
  getNodeExtra$IZ(var1: number, var2: boolean): number {
    if (var1 === -1) {
      return -1;
    } else {
      const var3 = var1 >> 11;
      const var4 = var1 & 2047;
      return var2 ? this.clearChunkIndex(this.fNodeExtra, var3, var4) : this.getChunkIndex(this.fNodeExtra, var3, var4);
    }
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#getNodeType(I)S
  getNodeType$I(var1: number): number {
    return this.getNodeType$IZ(var1, true);
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#getNodeType(IZ)S
  getNodeType$IZ(var1: number, var2: boolean): number {
    if (var1 === -1) {
      return -1;
    } else {
      const var3 = var1 >> 11;
      const var4 = var1 & 2047;
      return var2 ? ((this.clearChunkIndex(this.fNodeType, var3, var4)) << 16) >> 16 : ((this.getChunkIndex(this.fNodeType, var3, var4)) << 16) >> 16;
    }
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#getNodeURI(I)Ljava/lang/String;
  getNodeURI$I(var1: number): string | null {
    return this.getNodeURI$IZ(var1, true);
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#getNodeURI(IZ)Ljava/lang/String;
  getNodeURI$IZ(var1: number, var2: boolean): string | null {
    if (var1 === -1) {
      return null;
    } else {
      const var3 = var1 >> 11;
      const var4 = var1 & 2047;
      return var2 ? this.clearChunkValue(this.fNodeURI, var3, var4) : this.getChunkValue(this.fNodeURI, var3, var4);
    }
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#putIdentifier(Ljava/lang/String;I)V
  putIdentifier$SI(var1: string | null, var2: number): void {
    if (this.fIdName === null) {
      this.fIdName = newArray<string | null>(64, null);
      this.fIdElement = newArray<number>(64, 0);
    }
    if (this.fIdCount === this.fIdName!.length) {
      const var3 = newArray<string | null>(Math.imul(this.fIdCount, 2), null);
      arraycopy(this.fIdName, 0, var3, 0, this.fIdCount);
      this.fIdName = var3;
      const var4 = newArray<number>(var3!.length, 0);
      arraycopy(this.fIdElement, 0, var4, 0, this.fIdCount);
      this.fIdElement = var4;
    }
    aset(this.fIdName, this.fIdCount, var1);
    aset(this.fIdElement, this.fIdCount, var2);
    this.fIdCount++;
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#getNodeIndex()I
  getNodeIndex(): number {
    return 0;
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#synchronizeData()V
  protected override synchronizeData(): void {
    this.needsSyncData$Z(false);
    if (this.fIdElement !== null) {
      const var1 = DeferredDocumentImpl$IntVector.new$();
      for (let var2: number = 0; var2 < this.fIdCount; var2++) {
        const var3 = at(this.fIdElement, var2);
        let var4: string | null = at(this.fIdName, var2);
        if (var4 !== null) {
          var1!.removeAllElements();
          let var5: number = var3;
          do {
            var1!.addElement(var5);
            const var6 = var5 >> 11;
            const var7 = var5 & 2047;
            var5 = this.getChunkIndex(this.fNodeParent, var6, var7);
          } while (var5 !== -1);
          let var12: W3CNode | null = this;
          for (let var13: number = var1!.size() - 2; var13 >= 0; var13--) {
            var5 = var1!.elementAt(var13);
            for (let var8: W3CNode | null = var12!.getLastChild(); var8 !== null; var8 = var8!.getPreviousSibling()) {
              if (isDeferredNode(var8)) {
                const var9 = var8.getNodeIndex();
                if (var9 === var5) {
                  var12 = var8;
                  break;
                }
              }
            }
          }
          const var14 = javaCheckCast(var12, isW3CElement, "org.w3c.dom.Element");
          this.putIdentifier0(var4, var14);
          aset(this.fIdName, var2, null);
          while (var2 + 1 < this.fIdCount && at(this.fIdElement, var2 + 1) === var3) {
            var4 = at(this.fIdName, ++var2);
            if (var4 !== null) {
              this.putIdentifier0(var4, var14);
            }
          }
        }
      }
    }
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#synchronizeChildren()V
  protected override synchronizeChildren$(): void {
    if (this.needsSyncData$()) {
      this.synchronizeData();
      if (!this.needsSyncChildren$()) {
        return;
      }
    }
    const var1 = this.mutationEvents;
    this.mutationEvents = false;
    this.needsSyncChildren$Z(false);
    this.getNodeType$I(0);
    let var2: ChildNode | null = null;
    let var3: ChildNode | null = null;
    for (let var4: number = this.getLastChild$I(0); var4 !== -1; var4 = this.getPrevSibling$I(var4)) {
      const var5 = javaCheckCast(this.getNodeObject(var4), isChildNode, "org.apache.xerces.dom.ChildNode");
      if (var3 === null) {
        var3 = var5;
      } else {
        var2!.previousSibling$$ChildNode = var5;
      }
      var5!.ownerNode = this;
      var5!.isOwned$Z(true);
      var5!.nextSibling = var2;
      var2 = var5;
      const var6 = var5!.getNodeType();
      if (var6 === 1) {
        this.docElement = javaCheckCast(var5, isElementImpl, "org.apache.xerces.dom.ElementImpl");
      } else if (var6 === 10) {
        this.docType = javaCheckCast(var5, isDocumentTypeImpl, "org.apache.xerces.dom.DocumentTypeImpl");
      }
    }
    if (var2 !== null) {
      this.firstChild = var2;
      var2!.isFirstChild$Z(true);
      this.lastChild$O(var3);
    }
    this.mutationEvents = var1;
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#synchronizeChildren(Lorg/apache/xerces/dom/AttrImpl;I)V
  synchronizeChildren$AttrImplI(var1: AttrImpl | null, var2: number): void {
    const var3 = this.getMutationEvents();
    this.setMutationEvents(false);
    var1!.needsSyncChildren$Z(false);
    const var4 = this.getLastChild$I(var2);
    const var5 = this.getPrevSibling$I(var4);
    if (var5 === -1) {
      var1!.value = this.getNodeValueString$I(var2);
      var1!.hasStringValue$Z(true);
    } else {
      let var6: ChildNode | null = null;
      let var7: ChildNode | null = null;
      for (let var8: number = var4; var8 !== -1; var8 = this.getPrevSibling$I(var8)) {
        const var9 = javaCheckCast(this.getNodeObject(var8), isChildNode, "org.apache.xerces.dom.ChildNode");
        if (var7 === null) {
          var7 = var9;
        } else {
          var6!.previousSibling$$ChildNode = var9;
        }
        var9!.ownerNode = var1;
        var9!.isOwned$Z(true);
        var9!.nextSibling = var6;
        var6 = var9;
      }
      if (var7 !== null) {
        var1!.value = var6;
        var6!.isFirstChild$Z(true);
        var1!.lastChild$O(var7);
      }
      var1!.hasStringValue$Z(false);
    }
    this.setMutationEvents(var3);
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#synchronizeChildren(Lorg/apache/xerces/dom/ParentNode;I)V
  synchronizeChildren$ParentNodeI(var1: ParentNode | null, var2: number): void {
    const var3 = this.getMutationEvents();
    this.setMutationEvents(false);
    var1!.needsSyncChildren$Z(false);
    let var4: ChildNode | null = null;
    let var5: ChildNode | null = null;
    for (let var6: number = this.getLastChild$I(var2); var6 !== -1; var6 = this.getPrevSibling$I(var6)) {
      const var7 = javaCheckCast(this.getNodeObject(var6), isChildNode, "org.apache.xerces.dom.ChildNode");
      if (var5 === null) {
        var5 = var7;
      } else {
        var4!.previousSibling$$ChildNode = var7;
      }
      var7!.ownerNode = var1;
      var7!.isOwned$Z(true);
      var7!.nextSibling = var4;
      var4 = var7;
    }
    if (var5 !== null) {
      var1!.firstChild = var4;
      var4!.isFirstChild$Z(true);
      var1!.lastChild$O(var5);
    }
    this.setMutationEvents(var3);
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#ensureCapacity(I)V
  protected ensureCapacity(var1: number): void {
    if (this.fNodeType === null) {
      this.fNodeType = newArray<number[] | null>(32, null);
      this.fNodeName = newArray<unknown[] | null>(32, null);
      this.fNodeValue = newArray<unknown[] | null>(32, null);
      this.fNodeParent = newArray<number[] | null>(32, null);
      this.fNodeLastChild = newArray<number[] | null>(32, null);
      this.fNodePrevSib = newArray<number[] | null>(32, null);
      this.fNodeURI = newArray<unknown[] | null>(32, null);
      this.fNodeExtra = newArray<number[] | null>(32, null);
    } else if (this.fNodeType!.length <= var1) {
      const var2 = Math.imul(var1, 2);
      let var3: (number[] | null)[] | null = newArray<number[] | null>(var2, null);
      arraycopy(this.fNodeType, 0, var3, 0, var1);
      this.fNodeType = var3;
      let var4: (unknown[] | null)[] | null = newArray<unknown[] | null>(var2, null);
      arraycopy(this.fNodeName, 0, var4, 0, var1);
      this.fNodeName = var4;
      var4 = newArray<unknown[] | null>(var2, null);
      arraycopy(this.fNodeValue, 0, var4, 0, var1);
      this.fNodeValue = var4;
      var3 = newArray<number[] | null>(var2, null);
      arraycopy(this.fNodeParent, 0, var3, 0, var1);
      this.fNodeParent = var3;
      var3 = newArray<number[] | null>(var2, null);
      arraycopy(this.fNodeLastChild, 0, var3, 0, var1);
      this.fNodeLastChild = var3;
      var3 = newArray<number[] | null>(var2, null);
      arraycopy(this.fNodePrevSib, 0, var3, 0, var1);
      this.fNodePrevSib = var3;
      var4 = newArray<unknown[] | null>(var2, null);
      arraycopy(this.fNodeURI, 0, var4, 0, var1);
      this.fNodeURI = var4;
      var3 = newArray<number[] | null>(var2, null);
      arraycopy(this.fNodeExtra, 0, var3, 0, var1);
      this.fNodeExtra = var3;
    } else if (at(this.fNodeType, var1) !== null) {
      return;
    }
    this.createChunk$AAII(this.fNodeType, var1);
    this.createChunk$AAOI(this.fNodeName, var1);
    this.createChunk$AAOI(this.fNodeValue, var1);
    this.createChunk$AAII(this.fNodeParent, var1);
    this.createChunk$AAII(this.fNodeLastChild, var1);
    this.createChunk$AAII(this.fNodePrevSib, var1);
    this.createChunk$AAOI(this.fNodeURI, var1);
    this.createChunk$AAII(this.fNodeExtra, var1);
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#createNode(S)I
  protected createNode(var1: number): number {
    const var2 = this.fNodeCount >> 11;
    const var3 = this.fNodeCount & 2047;
    this.ensureCapacity(var2);
    this.setChunkIndex(this.fNodeType, var1, var2, var3);
    return this.fNodeCount++;
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#binarySearch([IIII)I
  protected static binarySearch(var0: number[] | null, var1: number, var2: number, var3: number): number {
    while (var1 <= var2) {
      let var4: number = (var1 + var2) / 2 | 0;
      const var5 = at(var0, var4);
      if (var5 === var3) {
        while (var4 > 0 && at(var0, var4 - 1) === var3) {
          var4--;
        }
        return var4;
      }
      if (var5 > var3) {
        var2 = var4 - 1;
      } else {
        var1 = var4 + 1;
      }
    }
    return -1;
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#createChunk([[II)V
  private createChunk$AAII(var1: (number[] | null)[] | null, var2: number): void {
    aset(var1, var2, newArray<number>(2049, 0));
    for (let var3: number = 0; var3 < 2048; var3++) {
      aset(at(var1, var2), var3, -1);
    }
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#createChunk([[Ljava/lang/Object;I)V
  private createChunk$AAOI(var1: (unknown[] | null)[] | null, var2: number): void {
    aset(var1, var2, newArray<unknown>(2049, null));
    aset(at(var1, var2), 2048, DeferredDocumentImpl$RefCount.new$O(this));
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#setChunkIndex([[IIII)I
  private setChunkIndex(var1: (number[] | null)[] | null, var2: number, var3: number, var4: number): number {
    if (var2 === -1) {
      return this.clearChunkIndex(var1, var3, var4);
    } else {
      const var5 = at(at(var1, var3), var4);
      if (var5 === -1) {
        aset(at(var1, var3), 2048, at(at(var1, var3), 2048) + 1);
      }
      aset(at(var1, var3), var4, var2);
      return var5;
    }
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#setChunkValue([[Ljava/lang/Object;Ljava/lang/Object;II)Ljava/lang/String;
  private setChunkValue(var1: (unknown[] | null)[] | null, var2: unknown, var3: number, var4: number): string | null {
    if (var2 === null) {
      return this.clearChunkValue(var1, var3, var4);
    } else {
      const var5 = javaCheckCast(at(at(var1, var3), var4), isString, "java.lang.String");
      if (var5 === null) {
        const var6 = javaCheckCast(at(at(var1, var3), 2048), isDeferredDocumentImpl$RefCount, "org.apache.xerces.dom.DeferredDocumentImpl$RefCount");
        var6!.fCount++;
      }
      aset(at(var1, var3), var4, var2);
      return var5;
    }
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#getChunkIndex([[III)I
  private getChunkIndex(var1: (number[] | null)[] | null, var2: number, var3: number): number {
    return at(var1, var2) !== null ? at(at(var1, var2), var3) : -1;
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#getChunkValue([[Ljava/lang/Object;II)Ljava/lang/String;
  private getChunkValue(var1: (unknown[] | null)[] | null, var2: number, var3: number): string | null {
    return at(var1, var2) !== null ? javaCheckCast(at(at(var1, var2), var3), isString, "java.lang.String") : null;
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#clearChunkIndex([[III)I
  private clearChunkIndex(var1: (number[] | null)[] | null, var2: number, var3: number): number {
    const var4 = at(var1, var2) !== null ? at(at(var1, var2), var3) : -1;
    if (var4 !== -1) {
      aset(at(var1, var2), 2048, at(at(var1, var2), 2048) - 1);
      aset(at(var1, var2), var3, -1);
      if (at(at(var1, var2), 2048) === 0) {
        aset(var1, var2, null);
      }
    }
    return var4;
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#clearChunkValue([[Ljava/lang/Object;II)Ljava/lang/String;
  private clearChunkValue(var1: (unknown[] | null)[] | null, var2: number, var3: number): string | null {
    const var4 = at(var1, var2) !== null ? javaCheckCast(at(at(var1, var2), var3), isString, "java.lang.String") : null;
    if (var4 !== null) {
      aset(at(var1, var2), var3, null);
      const var5 = javaCheckCast(at(at(var1, var2), 2048), isDeferredDocumentImpl$RefCount, "org.apache.xerces.dom.DeferredDocumentImpl$RefCount");
      var5!.fCount--;
      if (var5!.fCount === 0) {
        aset(var1, var2, null);
      }
    }
    return var4;
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl#putIdentifier0(Ljava/lang/String;Lorg/w3c/dom/Element;)V
  private putIdentifier0(var1: string | null, var2: W3CElement | null): void {
    if (this.identifiers === null) {
      this.identifiers = new JavaHashtable<unknown, unknown>();
    }
    this.identifiers!.put(var1, var2);
  }
}

// @port java:org.apache.xerces.dom.DeferredDocumentImpl$IntVector
export class DeferredDocumentImpl$IntVector {
  static readonly $javaName: string = "org.apache.xerces.dom.DeferredDocumentImpl$IntVector";

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl$IntVector#data:[I
  private data: number[] | null = null;
  // @port java:org.apache.xerces.dom.DeferredDocumentImpl$IntVector#size:I
  private size$$DeferredDocumentImpl$IntVector: number = 0;

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl$IntVector#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
  }
  static new$(): DeferredDocumentImpl$IntVector {
    const o = new DeferredDocumentImpl$IntVector();
    o.init$();
    return o;
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl$IntVector#size()I
  size(): number {
    return this.size$$DeferredDocumentImpl$IntVector;
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl$IntVector#elementAt(I)I
  elementAt(var1: number): number {
    return at(this.data, var1);
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl$IntVector#addElement(I)V
  addElement(var1: number): void {
    this.ensureCapacity(this.size$$DeferredDocumentImpl$IntVector + 1);
    aset(this.data, this.size$$DeferredDocumentImpl$IntVector++, var1);
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl$IntVector#removeAllElements()V
  removeAllElements(): void {
    this.size$$DeferredDocumentImpl$IntVector = 0;
  }

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl$IntVector#ensureCapacity(I)V
  private ensureCapacity(var1: number): void {
    if (this.data === null) {
      this.data = newArray<number>(var1 + 15, 0);
    } else if (var1 > this.data!.length) {
      const var2 = newArray<number>(var1 + 15, 0);
      arraycopy(this.data, 0, var2, 0, this.data!.length);
      this.data = var2;
    }
  }
}

// @port java:org.apache.xerces.dom.DeferredDocumentImpl$RefCount
export class DeferredDocumentImpl$RefCount {
  static readonly $javaName: string = "org.apache.xerces.dom.DeferredDocumentImpl$RefCount";

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl$RefCount#fCount:I
  fCount: number = 0;
  // @port java:org.apache.xerces.dom.DeferredDocumentImpl$RefCount#this$0:Lorg/apache/xerces/dom/DeferredDocumentImpl;
  this$0: DeferredDocumentImpl | null = null;

  // @port java:org.apache.xerces.dom.DeferredDocumentImpl$RefCount#<init>(Lorg/apache/xerces/dom/DeferredDocumentImpl;)V
  protected init$O(this$0: DeferredDocumentImpl | null): void {
    this.this$0 = this$0;
    // super(): java.lang.Object
  }

  static new$O(this$0: DeferredDocumentImpl | null): DeferredDocumentImpl$RefCount {
    const o = new DeferredDocumentImpl$RefCount();
    o.init$O(this$0);
    return o;
  }
}

registerClass(DeferredDocumentImpl);
registerClass(DeferredDocumentImpl$IntVector);
registerClass(DeferredDocumentImpl$RefCount);
