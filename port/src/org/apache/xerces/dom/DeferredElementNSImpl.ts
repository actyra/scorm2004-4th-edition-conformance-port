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
// Translated from port/decompiled/vineflower/xercesImpl/org/apache/xerces/dom/DeferredElementNSImpl.java.
//
// @port java:org.apache.xerces.dom.DeferredElementNSImpl
//
import { instanceTest, registerClass } from "../../../../java/classes.ts";
import { javaCheckCast, javaSubstring } from "../../../../java/runtime.ts";
import type { DeferredDocumentImpl } from "./DeferredDocumentImpl.ts";
import type { DeferredNode } from "./DeferredNode.ts";
import { ElementNSImpl } from "./ElementNSImpl.ts";
import type { NodeImpl } from "./NodeImpl.ts";

const isDeferredDocumentImpl = instanceTest<DeferredDocumentImpl>("org.apache.xerces.dom.DeferredDocumentImpl");
const isNodeImpl = instanceTest<NodeImpl>("org.apache.xerces.dom.NodeImpl");

export class DeferredElementNSImpl extends ElementNSImpl implements DeferredNode {
  static override readonly $javaName: string = "org.apache.xerces.dom.DeferredElementNSImpl";
  readonly $deferredNode = true as const;

  // @port java:org.apache.xerces.dom.DeferredElementNSImpl#fNodeIndex:I
  protected fNodeIndex$$DeferredElementNSImpl: number = 0;

  // @port java:org.apache.xerces.dom.DeferredElementNSImpl#<init>(Lorg/apache/xerces/dom/DeferredDocumentImpl;I)V
  protected init$OI(var1: DeferredDocumentImpl | null, var2: number): void {
    super.init$OS(var1, null);
    this.fNodeIndex$$DeferredElementNSImpl = var2;
    this.needsSyncChildren$Z(true);
  }
  static new$OI(var1: DeferredDocumentImpl | null, var2: number): DeferredElementNSImpl {
    const o = new DeferredElementNSImpl();
    o.init$OI(var1, var2);
    return o;
  }

  // @port java:org.apache.xerces.dom.DeferredElementNSImpl#getNodeIndex()I
  getNodeIndex(): number {
    return this.fNodeIndex$$DeferredElementNSImpl;
  }

  // @port java:org.apache.xerces.dom.DeferredElementNSImpl#synchronizeData()V
  protected override synchronizeData(): void {
    this.needsSyncData$Z(false);
    const var1 = javaCheckCast(this.ownerDocument$$ParentNode, isDeferredDocumentImpl, "org.apache.xerces.dom.DeferredDocumentImpl");
    const var2 = var1!.mutationEvents;
    var1!.mutationEvents = false;
    this.name$$ElementImpl = var1!.getNodeName$I(this.fNodeIndex$$DeferredElementNSImpl);
    const var3 = this.name$$ElementImpl!.indexOf(":");
    if (var3 < 0) {
      this.localName$$ElementNSImpl = this.name$$ElementImpl;
    } else {
      this.localName$$ElementNSImpl = javaSubstring(this.name$$ElementImpl!, var3 + 1);
    }
    this.namespaceURI$$ElementNSImpl = var1!.getNodeURI$I(this.fNodeIndex$$DeferredElementNSImpl);
    if (this.namespaceURI$$ElementNSImpl !== null && this.namespaceURI$$ElementNSImpl!.length === 0) {
      this.namespaceURI$$ElementNSImpl = null;
    }
    this.setupDefaultAttributes();
    let var4: number = var1!.getNodeExtra$I(this.fNodeIndex$$DeferredElementNSImpl);
    if (var4 !== -1) {
      const var5 = this.getAttributes();
      do {
        const var6 = javaCheckCast(var1!.getNodeObject(var4), isNodeImpl, "org.apache.xerces.dom.NodeImpl");
        var5!.setNamedItem(var6);
        var4 = var1!.getPrevSibling$I(var4);
      } while (var4 !== -1);
    }
    var1!.mutationEvents = var2;
  }

  // @port java:org.apache.xerces.dom.DeferredElementNSImpl#synchronizeChildren()V
  protected override synchronizeChildren$(): void {
    const var1 = javaCheckCast(this.ownerDocument(), isDeferredDocumentImpl, "org.apache.xerces.dom.DeferredDocumentImpl");
    var1!.synchronizeChildren$ParentNodeI(this, this.fNodeIndex$$DeferredElementNSImpl);
  }
}

registerClass(DeferredElementNSImpl);
