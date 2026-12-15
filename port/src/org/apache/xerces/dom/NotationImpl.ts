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
// Translated from port/decompiled/vineflower/xercesImpl/org/apache/xerces/dom/NotationImpl.java.
//
// @port java:org.apache.xerces.dom.NotationImpl
//
import { registerClass } from "../../../../java/classes.ts";
import { DOMException, type W3CNotation } from "../../../../java/dom.ts";
import type { CoreDocumentImpl } from "./CoreDocumentImpl.ts";
import { DOMMessageFormatter } from "./DOMMessageFormatter.ts";
import { NodeImpl } from "./NodeImpl.ts";

export class NotationImpl extends NodeImpl implements W3CNotation {
  static override readonly $javaName: string = "org.apache.xerces.dom.NotationImpl";
  readonly $w3cNotation = true as const;

  // @port java:org.apache.xerces.dom.NotationImpl#name:Ljava/lang/String;
  protected name$$NotationImpl: string | null = null;
  // @port java:org.apache.xerces.dom.NotationImpl#publicId:Ljava/lang/String;
  protected publicId$$NotationImpl: string | null = null;
  // @port java:org.apache.xerces.dom.NotationImpl#systemId:Ljava/lang/String;
  protected systemId$$NotationImpl: string | null = null;
  // @port java:org.apache.xerces.dom.NotationImpl#baseURI:Ljava/lang/String;
  protected baseURI$$NotationImpl: string | null = null;

  // @port java:org.apache.xerces.dom.NotationImpl#<init>(Lorg/apache/xerces/dom/CoreDocumentImpl;Ljava/lang/String;)V
  protected init$OS(var1: CoreDocumentImpl | null, var2: string | null): void {
    super.init$O(var1);
    this.name$$NotationImpl = var2;
  }
  static new$OS(var1: CoreDocumentImpl | null, var2: string | null): NotationImpl {
    const o = new NotationImpl();
    o.init$OS(var1, var2);
    return o;
  }

  // @port java:org.apache.xerces.dom.NotationImpl#getNodeType()S
  getNodeType(): number {
    return 12;
  }

  // @port java:org.apache.xerces.dom.NotationImpl#getNodeName()Ljava/lang/String;
  getNodeName(): string | null {
    if (this.needsSyncData$()) {
      this.synchronizeData();
    }
    return this.name$$NotationImpl;
  }

  // @port java:org.apache.xerces.dom.NotationImpl#getPublicId()Ljava/lang/String;
  getPublicId(): string | null {
    if (this.needsSyncData$()) {
      this.synchronizeData();
    }
    return this.publicId$$NotationImpl;
  }

  // @port java:org.apache.xerces.dom.NotationImpl#getSystemId()Ljava/lang/String;
  getSystemId(): string | null {
    if (this.needsSyncData$()) {
      this.synchronizeData();
    }
    return this.systemId$$NotationImpl;
  }

  // @port java:org.apache.xerces.dom.NotationImpl#setPublicId(Ljava/lang/String;)V
  setPublicId(var1: string | null): void {
    if (this.isReadOnly$()) {
      throw DOMException.new$HS(7, DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "NO_MODIFICATION_ALLOWED_ERR", null));
    } else {
      if (this.needsSyncData$()) {
        this.synchronizeData();
      }
      this.publicId$$NotationImpl = var1;
    }
  }

  // @port java:org.apache.xerces.dom.NotationImpl#setSystemId(Ljava/lang/String;)V
  setSystemId(var1: string | null): void {
    if (this.isReadOnly$()) {
      throw DOMException.new$HS(7, DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "NO_MODIFICATION_ALLOWED_ERR", null));
    } else {
      if (this.needsSyncData$()) {
        this.synchronizeData();
      }
      this.systemId$$NotationImpl = var1;
    }
  }

  // @port java:org.apache.xerces.dom.NotationImpl#setBaseURI(Ljava/lang/String;)V
  setBaseURI(var1: string | null): void {
    if (this.needsSyncData$()) {
      this.synchronizeData();
    }
    this.baseURI$$NotationImpl = var1;
  }
}

registerClass(NotationImpl);
