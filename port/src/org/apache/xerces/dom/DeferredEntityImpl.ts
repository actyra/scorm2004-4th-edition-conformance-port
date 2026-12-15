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
// Translated from port/decompiled/vineflower/xercesImpl/org/apache/xerces/dom/DeferredEntityImpl.java.
//
// @port java:org.apache.xerces.dom.DeferredEntityImpl
//
import { instanceTest, registerClass } from "../../../../java/classes.ts";
import { javaCheckCast } from "../../../../java/runtime.ts";
import type { DeferredDocumentImpl } from "./DeferredDocumentImpl.ts";
import type { DeferredNode } from "./DeferredNode.ts";
import { EntityImpl } from "./EntityImpl.ts";

const isDeferredDocumentImpl = instanceTest<DeferredDocumentImpl>("org.apache.xerces.dom.DeferredDocumentImpl");

export class DeferredEntityImpl extends EntityImpl implements DeferredNode {
  static override readonly $javaName: string = "org.apache.xerces.dom.DeferredEntityImpl";
  readonly $deferredNode = true as const;

  // @port java:org.apache.xerces.dom.DeferredEntityImpl#fNodeIndex:I
  protected fNodeIndex$$DeferredEntityImpl: number = 0;

  // @port java:org.apache.xerces.dom.DeferredEntityImpl#<init>(Lorg/apache/xerces/dom/DeferredDocumentImpl;I)V
  protected init$OI(var1: DeferredDocumentImpl | null, var2: number): void {
    super.init$OS(var1, null);
    this.fNodeIndex$$DeferredEntityImpl = var2;
    this.needsSyncData$Z(true);
    this.needsSyncChildren$Z(true);
  }
  static new$OI(var1: DeferredDocumentImpl | null, var2: number): DeferredEntityImpl {
    const o = new DeferredEntityImpl();
    o.init$OI(var1, var2);
    return o;
  }

  // @port java:org.apache.xerces.dom.DeferredEntityImpl#getNodeIndex()I
  getNodeIndex(): number {
    return this.fNodeIndex$$DeferredEntityImpl;
  }

  // @port java:org.apache.xerces.dom.DeferredEntityImpl#synchronizeData()V
  protected override synchronizeData(): void {
    this.needsSyncData$Z(false);
    const var1 = javaCheckCast(this.ownerDocument$$ParentNode, isDeferredDocumentImpl, "org.apache.xerces.dom.DeferredDocumentImpl");
    this.name$$EntityImpl = var1!.getNodeName$I(this.fNodeIndex$$DeferredEntityImpl);
    this.publicId$$EntityImpl = var1!.getNodeValue$I(this.fNodeIndex$$DeferredEntityImpl);
    this.systemId$$EntityImpl = var1!.getNodeURI$I(this.fNodeIndex$$DeferredEntityImpl);
    const var2 = var1!.getNodeExtra$I(this.fNodeIndex$$DeferredEntityImpl);
    var1!.getNodeType$I(var2);
    this.notationName = var1!.getNodeName$I(var2);
    this.version$$EntityImpl = var1!.getNodeValue$I(var2);
    this.encoding$$EntityImpl = var1!.getNodeURI$I(var2);
    const var3 = var1!.getNodeExtra$I(var2);
    this.baseURI$$EntityImpl = var1!.getNodeName$I(var3);
    this.actualEncoding$$EntityImpl = var1!.getNodeValue$I(var3);
  }

  // @port java:org.apache.xerces.dom.DeferredEntityImpl#synchronizeChildren()V
  protected override synchronizeChildren$(): void {
    this.needsSyncChildren$Z(false);
    this.isReadOnly$Z(false);
    const var1 = javaCheckCast(this.ownerDocument(), isDeferredDocumentImpl, "org.apache.xerces.dom.DeferredDocumentImpl");
    var1!.synchronizeChildren$ParentNodeI(this, this.fNodeIndex$$DeferredEntityImpl);
    this.setReadOnly$ZZ(true, true);
  }
}

registerClass(DeferredEntityImpl);
