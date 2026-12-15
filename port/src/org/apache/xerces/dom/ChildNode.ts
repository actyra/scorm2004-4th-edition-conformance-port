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
// Translated from port/decompiled/vineflower/xercesImpl/org/apache/xerces/dom/ChildNode.java.
//
// Split (translation-conventions.md section 2): the members step 3 needs (scripts/sax-frontier.ts,
// domRequired). Still to come, with the steps that need them: the constructor().
//
import { instanceTest, registerClass } from "../../../../java/classes.ts";
import type { W3CNode } from "../../../../java/dom.ts";
import { javaCheckCast } from "../../../../java/runtime.ts";
import type { CoreDocumentImpl } from "./CoreDocumentImpl.ts";
import { NodeImpl } from "./NodeImpl.ts";

const isChildNode = instanceTest<ChildNode>("org.apache.xerces.dom.ChildNode");

export abstract class ChildNode extends NodeImpl {
  static override readonly $javaName: string = "org.apache.xerces.dom.ChildNode";

  // @port java:org.apache.xerces.dom.ChildNode#previousSibling:Lorg/apache/xerces/dom/ChildNode;
  previousSibling$$ChildNode: ChildNode | null = null;
  // @port java:org.apache.xerces.dom.ChildNode#nextSibling:Lorg/apache/xerces/dom/ChildNode;
  nextSibling: ChildNode | null = null;

  // @port java:org.apache.xerces.dom.ChildNode#<init>(Lorg/apache/xerces/dom/CoreDocumentImpl;)V
  protected override init$O(var1: CoreDocumentImpl | null): void {
    super.init$O(var1);
  }

  // @port java:org.apache.xerces.dom.ChildNode#cloneNode(Z)Lorg/w3c/dom/Node;
  override cloneNode(var1: boolean): W3CNode | null {
    const var2 = javaCheckCast(super.cloneNode(var1), isChildNode, "org.apache.xerces.dom.ChildNode");
    var2!.previousSibling$$ChildNode = null;
    var2!.nextSibling = null;
    var2!.isFirstChild$Z(false);
    return var2;
  }

  // @port java:org.apache.xerces.dom.ChildNode#getParentNode()Lorg/w3c/dom/Node;
  override getParentNode(): W3CNode | null {
    return this.isOwned$() ? this.ownerNode : null;
  }

  // @port java:org.apache.xerces.dom.ChildNode#parentNode()Lorg/apache/xerces/dom/NodeImpl;
  override parentNode(): NodeImpl | null {
    return this.isOwned$() ? this.ownerNode : null;
  }

  // @port java:org.apache.xerces.dom.ChildNode#getNextSibling()Lorg/w3c/dom/Node;
  override getNextSibling(): W3CNode | null {
    return this.nextSibling;
  }

  // @port java:org.apache.xerces.dom.ChildNode#getPreviousSibling()Lorg/w3c/dom/Node;
  override getPreviousSibling(): W3CNode | null {
    return this.isFirstChild$() ? null : this.previousSibling$$ChildNode;
  }

  // @port java:org.apache.xerces.dom.ChildNode#previousSibling()Lorg/apache/xerces/dom/ChildNode;
  previousSibling(): ChildNode | null {
    return this.isFirstChild$() ? null : this.previousSibling$$ChildNode;
  }
}

registerClass(ChildNode);
