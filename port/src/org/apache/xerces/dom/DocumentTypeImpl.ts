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
// Translated from port/decompiled/vineflower/xercesImpl/org/apache/xerces/dom/DocumentTypeImpl.java.
//
// Split (translation-conventions.md section 2): the members step 3 needs (scripts/sax-frontier.ts,
// domRequired). Still to come, with the steps that need them: setOwnerDocument(CoreDocumentImpl).
//
import { instanceTest, registerClass } from "../../../../java/classes.ts";
import type { W3CDocumentType, W3CNamedNodeMap, W3CNode } from "../../../../java/dom.ts";
import { javaCheckCast } from "../../../../java/runtime.ts";
import type { CoreDocumentImpl } from "./CoreDocumentImpl.ts";
import { NamedNodeMapImpl } from "./NamedNodeMapImpl.ts";
import { ParentNode } from "./ParentNode.ts";

const isDocumentTypeImpl = instanceTest<DocumentTypeImpl>("org.apache.xerces.dom.DocumentTypeImpl");

export class DocumentTypeImpl extends ParentNode implements W3CDocumentType {
  static override readonly $javaName: string = "org.apache.xerces.dom.DocumentTypeImpl";
  readonly $w3cDocumentType = true as const;

  // @port java:org.apache.xerces.dom.DocumentTypeImpl#name:Ljava/lang/String;
  protected name$$DocumentTypeImpl: string | null = null;
  // @port java:org.apache.xerces.dom.DocumentTypeImpl#entities:Lorg/apache/xerces/dom/NamedNodeMapImpl;
  protected entities: NamedNodeMapImpl | null = null;
  // @port java:org.apache.xerces.dom.DocumentTypeImpl#notations:Lorg/apache/xerces/dom/NamedNodeMapImpl;
  protected notations: NamedNodeMapImpl | null = null;
  // @port java:org.apache.xerces.dom.DocumentTypeImpl#elements:Lorg/apache/xerces/dom/NamedNodeMapImpl;
  protected elements: NamedNodeMapImpl | null = null;
  // @port java:org.apache.xerces.dom.DocumentTypeImpl#publicID:Ljava/lang/String;
  protected publicID: string | null = null;
  // @port java:org.apache.xerces.dom.DocumentTypeImpl#systemID:Ljava/lang/String;
  protected systemID: string | null = null;
  // @port java:org.apache.xerces.dom.DocumentTypeImpl#internalSubset:Ljava/lang/String;
  protected internalSubset: string | null = null;

  // @port java:org.apache.xerces.dom.DocumentTypeImpl#<init>(Lorg/apache/xerces/dom/CoreDocumentImpl;Ljava/lang/String;)V
  protected init$OS(var1: CoreDocumentImpl | null, var2: string | null): void {
    super.init$O(var1);
    this.name$$DocumentTypeImpl = var2;
    this.entities = NamedNodeMapImpl.new$O(this);
    this.notations = NamedNodeMapImpl.new$O(this);
    this.elements = NamedNodeMapImpl.new$O(this);
  }
  static new$OS(var1: CoreDocumentImpl | null, var2: string | null): DocumentTypeImpl {
    const o = new DocumentTypeImpl();
    o.init$OS(var1, var2);
    return o;
  }

  // @port java:org.apache.xerces.dom.DocumentTypeImpl#<init>(Lorg/apache/xerces/dom/CoreDocumentImpl;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)V
  protected init$OSSS(var1: CoreDocumentImpl | null, var2: string | null, var3: string | null, var4: string | null): void {
    this.init$OS(var1, var2);
    this.publicID = var3;
    this.systemID = var4;
  }
  static new$OSSS(var1: CoreDocumentImpl | null, var2: string | null, var3: string | null, var4: string | null): DocumentTypeImpl {
    const o = new DocumentTypeImpl();
    o.init$OSSS(var1, var2, var3, var4);
    return o;
  }

  // @port java:org.apache.xerces.dom.DocumentTypeImpl#getPublicId()Ljava/lang/String;
  getPublicId(): string | null {
    if (this.needsSyncData$()) {
      this.synchronizeData();
    }
    return this.publicID;
  }

  // @port java:org.apache.xerces.dom.DocumentTypeImpl#getSystemId()Ljava/lang/String;
  getSystemId(): string | null {
    if (this.needsSyncData$()) {
      this.synchronizeData();
    }
    return this.systemID;
  }

  // @port java:org.apache.xerces.dom.DocumentTypeImpl#setInternalSubset(Ljava/lang/String;)V
  setInternalSubset$S(var1: string | null): void {
    if (this.needsSyncData$()) {
      this.synchronizeData();
    }
    this.internalSubset = var1;
  }

  // @port java:org.apache.xerces.dom.DocumentTypeImpl#getNodeType()S
  getNodeType(): number {
    return 10;
  }

  // @port java:org.apache.xerces.dom.DocumentTypeImpl#getNodeName()Ljava/lang/String;
  getNodeName(): string | null {
    if (this.needsSyncData$()) {
      this.synchronizeData();
    }
    return this.name$$DocumentTypeImpl;
  }

  // @port java:org.apache.xerces.dom.DocumentTypeImpl#cloneNode(Z)Lorg/w3c/dom/Node;
  override cloneNode(var1: boolean): W3CNode | null {
    const var2 = javaCheckCast(super.cloneNode(var1), isDocumentTypeImpl, "org.apache.xerces.dom.DocumentTypeImpl");
    var2!.entities = this.entities!.cloneMap$NodeImpl(var2);
    var2!.notations = this.notations!.cloneMap$NodeImpl(var2);
    var2!.elements = this.elements!.cloneMap$NodeImpl(var2);
    return var2;
  }

  // @port java:org.apache.xerces.dom.DocumentTypeImpl#getEntities()Lorg/w3c/dom/NamedNodeMap;
  getEntities(): W3CNamedNodeMap | null {
    if (this.needsSyncChildren$()) {
      this.synchronizeChildren$();
    }
    return this.entities;
  }

  // @port java:org.apache.xerces.dom.DocumentTypeImpl#getNotations()Lorg/w3c/dom/NamedNodeMap;
  getNotations(): W3CNamedNodeMap | null {
    if (this.needsSyncChildren$()) {
      this.synchronizeChildren$();
    }
    return this.notations;
  }

  // @port java:org.apache.xerces.dom.DocumentTypeImpl#setReadOnly(ZZ)V
  override setReadOnly$ZZ(var1: boolean, var2: boolean): void {
    if (this.needsSyncChildren$()) {
      this.synchronizeChildren$();
    }
    super.setReadOnly$ZZ(var1, var2);
    this.elements!.setReadOnly(var1, true);
    this.entities!.setReadOnly(var1, true);
    this.notations!.setReadOnly(var1, true);
  }

  // @port java:org.apache.xerces.dom.DocumentTypeImpl#getElements()Lorg/w3c/dom/NamedNodeMap;
  getElements(): W3CNamedNodeMap | null {
    if (this.needsSyncChildren$()) {
      this.synchronizeChildren$();
    }
    return this.elements;
  }
}

registerClass(DocumentTypeImpl);
