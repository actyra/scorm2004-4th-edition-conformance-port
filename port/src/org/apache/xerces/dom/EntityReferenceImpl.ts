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
// Translated from port/decompiled/vineflower/xercesImpl/org/apache/xerces/dom/EntityReferenceImpl.java.
//
// @port java:org.apache.xerces.dom.EntityReferenceImpl
//
import { instanceTest, registerClass } from "../../../../java/classes.ts";
import type { W3CDocumentType, W3CEntityReference, W3CNamedNodeMap, W3CNode } from "../../../../java/dom.ts";
import { javaCheckCast } from "../../../../java/runtime.ts";
import type { ChildNode } from "./ChildNode.ts";
import type { CoreDocumentImpl } from "./CoreDocumentImpl.ts";
import type { EntityImpl } from "./EntityImpl.ts";
import { ParentNode } from "./ParentNode.ts";

const isEntityImpl = instanceTest<EntityImpl>("org.apache.xerces.dom.EntityImpl");
const isEntityReferenceImpl = instanceTest<EntityReferenceImpl>("org.apache.xerces.dom.EntityReferenceImpl");

export class EntityReferenceImpl extends ParentNode implements W3CEntityReference {
  static override readonly $javaName: string = "org.apache.xerces.dom.EntityReferenceImpl";
  readonly $w3cEntityReference = true as const;

  // @port java:org.apache.xerces.dom.EntityReferenceImpl#name:Ljava/lang/String;
  protected name$$EntityReferenceImpl: string | null = null;
  // @port java:org.apache.xerces.dom.EntityReferenceImpl#baseURI:Ljava/lang/String;
  protected baseURI$$EntityReferenceImpl: string | null = null;

  // @port java:org.apache.xerces.dom.EntityReferenceImpl#<init>(Lorg/apache/xerces/dom/CoreDocumentImpl;Ljava/lang/String;)V
  protected init$OS(var1: CoreDocumentImpl | null, var2: string | null): void {
    super.init$O(var1);
    this.name$$EntityReferenceImpl = var2;
    this.isReadOnly$Z(true);
    this.needsSyncChildren$Z(true);
  }
  static new$OS(var1: CoreDocumentImpl | null, var2: string | null): EntityReferenceImpl {
    const o = new EntityReferenceImpl();
    o.init$OS(var1, var2);
    return o;
  }

  // @port java:org.apache.xerces.dom.EntityReferenceImpl#getNodeType()S
  getNodeType(): number {
    return 5;
  }

  // @port java:org.apache.xerces.dom.EntityReferenceImpl#getNodeName()Ljava/lang/String;
  getNodeName(): string | null {
    if (this.needsSyncData$()) {
      this.synchronizeData();
    }
    return this.name$$EntityReferenceImpl;
  }

  // @port java:org.apache.xerces.dom.EntityReferenceImpl#cloneNode(Z)Lorg/w3c/dom/Node;
  override cloneNode(var1: boolean): W3CNode | null {
    const var2 = javaCheckCast(super.cloneNode(var1), isEntityReferenceImpl, "org.apache.xerces.dom.EntityReferenceImpl");
    var2!.setReadOnly$ZZ(true, var1);
    return var2;
  }

  // @port java:org.apache.xerces.dom.EntityReferenceImpl#getBaseURI()Ljava/lang/String;
  getBaseURI(): string | null {
    if (this.needsSyncData$()) {
      this.synchronizeData();
    }
    let var1: W3CDocumentType | null;
    let var2: W3CNamedNodeMap | null;
    if (this.baseURI$$EntityReferenceImpl === null && null !== (var1 = this.getOwnerDocument()!.getDoctype()) && null !== (var2 = var1!.getEntities())) {
      const var3 = javaCheckCast(var2!.getNamedItem(this.getNodeName()), isEntityImpl, "org.apache.xerces.dom.EntityImpl");
      if (var3 !== null) {
        return var3!.getBaseURI();
      }
    }
    return this.baseURI$$EntityReferenceImpl;
  }

  // @port java:org.apache.xerces.dom.EntityReferenceImpl#setBaseURI(Ljava/lang/String;)V
  setBaseURI(var1: string | null): void {
    if (this.needsSyncData$()) {
      this.synchronizeData();
    }
    this.baseURI$$EntityReferenceImpl = var1;
  }

  // @port java:org.apache.xerces.dom.EntityReferenceImpl#synchronizeChildren()V
  protected override synchronizeChildren$(): void {
    this.needsSyncChildren$Z(false);
    let var1: W3CDocumentType | null;
    let var2: W3CNamedNodeMap | null;
    if (null !== (var1 = this.getOwnerDocument()!.getDoctype()) && null !== (var2 = var1!.getEntities())) {
      const var3 = javaCheckCast(var2!.getNamedItem(this.getNodeName()), isEntityImpl, "org.apache.xerces.dom.EntityImpl");
      if (var3 === null) {
        return;
      }
      this.isReadOnly$Z(false);
      for (let var4: W3CNode | null = var3!.getFirstChild(); var4 !== null; var4 = var4!.getNextSibling()) {
        const var5 = var4!.cloneNode(true);
        this.insertBefore(var5, null);
      }
      this.setReadOnly$ZZ(true, true);
    }
  }

  // @port java:org.apache.xerces.dom.EntityReferenceImpl#setReadOnly(ZZ)V
  override setReadOnly$ZZ(var1: boolean, var2: boolean): void {
    if (this.needsSyncData$()) {
      this.synchronizeData();
    }
    if (var2) {
      if (this.needsSyncChildren$()) {
        this.synchronizeChildren$();
      }
      for (let var3: ChildNode | null = this.firstChild; var3 !== null; var3 = var3!.nextSibling) {
        var3!.setReadOnly$ZZ(var1, true);
      }
    }
    this.isReadOnly$Z(var1);
  }
}

registerClass(EntityReferenceImpl);
