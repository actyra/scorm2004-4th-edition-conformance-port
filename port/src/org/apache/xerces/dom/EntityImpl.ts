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
// Translated from port/decompiled/vineflower/xercesImpl/org/apache/xerces/dom/EntityImpl.java.
//
// @port java:org.apache.xerces.dom.EntityImpl
//
import { instanceTest, registerClass } from "../../../../java/classes.ts";
import type { W3CEntity, W3CNode } from "../../../../java/dom.ts";
import { javaCheckCast } from "../../../../java/runtime.ts";
import type { CoreDocumentImpl } from "./CoreDocumentImpl.ts";
import { ParentNode } from "./ParentNode.ts";

const isCoreDocumentImpl = instanceTest<CoreDocumentImpl>("org.apache.xerces.dom.CoreDocumentImpl");
const isEntityImpl = instanceTest<EntityImpl>("org.apache.xerces.dom.EntityImpl");

export class EntityImpl extends ParentNode implements W3CEntity {
  static override readonly $javaName: string = "org.apache.xerces.dom.EntityImpl";
  readonly $w3cEntity = true as const;

  // @port java:org.apache.xerces.dom.EntityImpl#name:Ljava/lang/String;
  protected name$$EntityImpl: string | null = null;
  // @port java:org.apache.xerces.dom.EntityImpl#publicId:Ljava/lang/String;
  protected publicId$$EntityImpl: string | null = null;
  // @port java:org.apache.xerces.dom.EntityImpl#systemId:Ljava/lang/String;
  protected systemId$$EntityImpl: string | null = null;
  // @port java:org.apache.xerces.dom.EntityImpl#encoding:Ljava/lang/String;
  protected encoding$$EntityImpl: string | null = null;
  // @port java:org.apache.xerces.dom.EntityImpl#actualEncoding:Ljava/lang/String;
  protected actualEncoding$$EntityImpl: string | null = null;
  // @port java:org.apache.xerces.dom.EntityImpl#version:Ljava/lang/String;
  protected version$$EntityImpl: string | null = null;
  // @port java:org.apache.xerces.dom.EntityImpl#notationName:Ljava/lang/String;
  protected notationName: string | null = null;
  // @port java:org.apache.xerces.dom.EntityImpl#baseURI:Ljava/lang/String;
  protected baseURI$$EntityImpl: string | null = null;

  // @port java:org.apache.xerces.dom.EntityImpl#<init>(Lorg/apache/xerces/dom/CoreDocumentImpl;Ljava/lang/String;)V
  protected init$OS(var1: CoreDocumentImpl | null, var2: string | null): void {
    super.init$O(var1);
    this.name$$EntityImpl = var2;
    this.isReadOnly$Z(true);
  }
  static new$OS(var1: CoreDocumentImpl | null, var2: string | null): EntityImpl {
    const o = new EntityImpl();
    o.init$OS(var1, var2);
    return o;
  }

  // @port java:org.apache.xerces.dom.EntityImpl#getNodeType()S
  getNodeType(): number {
    return 6;
  }

  // @port java:org.apache.xerces.dom.EntityImpl#getNodeName()Ljava/lang/String;
  getNodeName(): string | null {
    if (this.needsSyncData$()) {
      this.synchronizeData();
    }
    return this.name$$EntityImpl;
  }

  // @port java:org.apache.xerces.dom.EntityImpl#cloneNode(Z)Lorg/w3c/dom/Node;
  override cloneNode(var1: boolean): W3CNode | null {
    const var2 = javaCheckCast(super.cloneNode(var1), isEntityImpl, "org.apache.xerces.dom.EntityImpl");
    var2!.setReadOnly$ZZ(true, var1);
    return var2;
  }

  // @port java:org.apache.xerces.dom.EntityImpl#getPublicId()Ljava/lang/String;
  getPublicId(): string | null {
    if (this.needsSyncData$()) {
      this.synchronizeData();
    }
    return this.publicId$$EntityImpl;
  }

  // @port java:org.apache.xerces.dom.EntityImpl#getSystemId()Ljava/lang/String;
  getSystemId(): string | null {
    if (this.needsSyncData$()) {
      this.synchronizeData();
    }
    return this.systemId$$EntityImpl;
  }

  // @port java:org.apache.xerces.dom.EntityImpl#getNotationName()Ljava/lang/String;
  getNotationName(): string | null {
    if (this.needsSyncData$()) {
      this.synchronizeData();
    }
    return this.notationName;
  }

  // @port java:org.apache.xerces.dom.EntityImpl#setPublicId(Ljava/lang/String;)V
  setPublicId(var1: string | null): void {
    if (this.needsSyncData$()) {
      this.synchronizeData();
    }
    this.publicId$$EntityImpl = var1;
  }

  // @port java:org.apache.xerces.dom.EntityImpl#setEncoding(Ljava/lang/String;)V
  setEncoding(var1: string | null): void {
    if (this.needsSyncData$()) {
      this.synchronizeData();
    }
    this.encoding$$EntityImpl = var1;
  }

  // @port java:org.apache.xerces.dom.EntityImpl#setActualEncoding(Ljava/lang/String;)V
  setActualEncoding$S(var1: string | null): void {
    if (this.needsSyncData$()) {
      this.synchronizeData();
    }
    this.actualEncoding$$EntityImpl = var1;
  }

  // @port java:org.apache.xerces.dom.EntityImpl#setVersion(Ljava/lang/String;)V
  setVersion(var1: string | null): void {
    if (this.needsSyncData$()) {
      this.synchronizeData();
    }
    this.version$$EntityImpl = var1;
  }

  // @port java:org.apache.xerces.dom.EntityImpl#setSystemId(Ljava/lang/String;)V
  setSystemId(var1: string | null): void {
    if (this.needsSyncData$()) {
      this.synchronizeData();
    }
    this.systemId$$EntityImpl = var1;
  }

  // @port java:org.apache.xerces.dom.EntityImpl#setNotationName(Ljava/lang/String;)V
  setNotationName(var1: string | null): void {
    if (this.needsSyncData$()) {
      this.synchronizeData();
    }
    this.notationName = var1;
  }

  // @port java:org.apache.xerces.dom.EntityImpl#getBaseURI()Ljava/lang/String;
  getBaseURI(): string | null {
    if (this.needsSyncData$()) {
      this.synchronizeData();
    }
    return this.baseURI$$EntityImpl !== null ? this.baseURI$$EntityImpl : javaCheckCast(this.getOwnerDocument(), isCoreDocumentImpl, "org.apache.xerces.dom.CoreDocumentImpl")!.getBaseURI();
  }

  // @port java:org.apache.xerces.dom.EntityImpl#setBaseURI(Ljava/lang/String;)V
  setBaseURI(var1: string | null): void {
    if (this.needsSyncData$()) {
      this.synchronizeData();
    }
    this.baseURI$$EntityImpl = var1;
  }
}

registerClass(EntityImpl);
