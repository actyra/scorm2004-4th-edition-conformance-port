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
// Translated from port/decompiled/cfr/xercesImpl/org/apache/xerces/impl/dtd/models/CMBinOp.java (Vineflower's
// text is the same).
//
// @port java:org.apache.xerces.impl.dtd.models.CMBinOp
//
// Whole: every member of the slice. A choice (type 4) or a sequence (type 5); the constructor refuses any
// other type after super() has stored it, with RuntimeException "ImplementationMessages.VAL_BST". The
// methods test the type again and throw the same for any other, which only a node whose type was changed
// after construction could reach: CMNode's fType is private and set only by its constructor, so those
// three throws are dead in the original and exempted where they stand.
import { registerClass } from "../../../../../../java/classes.ts";
import { deref, throwJava } from "../../../../../../java/runtime.ts";
import { CMNode } from "./CMNode.ts";
import type { CMStateSet } from "./CMStateSet.ts";

export class CMBinOp extends CMNode {
  static override readonly $javaName: string = "org.apache.xerces.impl.dtd.models.CMBinOp";

  // @port java:org.apache.xerces.impl.dtd.models.CMBinOp#fLeftChild:Lorg/apache/xerces/impl/dtd/models/CMNode;
  private fLeftChild$$CMBinOp: CMNode | null = null;
  // @port java:org.apache.xerces.impl.dtd.models.CMBinOp#fRightChild:Lorg/apache/xerces/impl/dtd/models/CMNode;
  private fRightChild$$CMBinOp: CMNode | null = null;

  // @port java:org.apache.xerces.impl.dtd.models.CMBinOp#<init>(ILorg/apache/xerces/impl/dtd/models/CMNode;Lorg/apache/xerces/impl/dtd/models/CMNode;)V
  protected init$IOO(n: number, cMNode: CMNode | null, cMNode2: CMNode | null): void {
    super.init$I(n);
    if (this.type() !== 4 && this.type() !== 5) {
      throwJava("RuntimeException", "ImplementationMessages.VAL_BST");
    }
    this.fLeftChild$$CMBinOp = cMNode;
    this.fRightChild$$CMBinOp = cMNode2;
  }
  static new$IOO(n: number, cMNode: CMNode | null, cMNode2: CMNode | null): CMBinOp {
    const o = new CMBinOp();
    o.init$IOO(n, cMNode, cMNode2);
    return o;
  }

  // @port java:org.apache.xerces.impl.dtd.models.CMBinOp#getLeft()Lorg/apache/xerces/impl/dtd/models/CMNode;
  getLeft(): CMNode | null {
    return this.fLeftChild$$CMBinOp;
  }

  // @port java:org.apache.xerces.impl.dtd.models.CMBinOp#getRight()Lorg/apache/xerces/impl/dtd/models/CMNode;
  getRight(): CMNode | null {
    return this.fRightChild$$CMBinOp;
  }

  // @port java:org.apache.xerces.impl.dtd.models.CMBinOp#isNullable()Z
  isNullable(): boolean {
    if (this.type() === 4) {
      return deref(this.fLeftChild$$CMBinOp).isNullable() || deref(this.fRightChild$$CMBinOp).isNullable();
    }
    // Dead in the original: the constructor refuses every type but 4 and 5, and nothing sets CMNode's private fType again.
    /* node:coverage ignore next */
    if (this.type() !== 5) { throwJava("RuntimeException", "ImplementationMessages.VAL_BST"); }
    return deref(this.fLeftChild$$CMBinOp).isNullable() && deref(this.fRightChild$$CMBinOp).isNullable();
  }

  // @port java:org.apache.xerces.impl.dtd.models.CMBinOp#calcFirstPos(Lorg/apache/xerces/impl/dtd/models/CMStateSet;)V
  protected calcFirstPos(cMStateSet: CMStateSet | null): void {
    if (this.type() === 4) {
      // A call's arguments run before the null test of its receiver (javap: invokevirtual after them).
      const first = deref(this.fLeftChild$$CMBinOp).firstPos();
      deref(cMStateSet).setTo(first);
      const second = deref(this.fRightChild$$CMBinOp).firstPos();
      cMStateSet!.union(second);
    } else {
      // Dead in the original: as in isNullable, the constructor refuses every type but 4 and 5.
      /* node:coverage ignore next */
      if (this.type() !== 5) { throwJava("RuntimeException", "ImplementationMessages.VAL_BST"); }
      const first = deref(this.fLeftChild$$CMBinOp).firstPos();
      deref(cMStateSet).setTo(first);
      if (this.fLeftChild$$CMBinOp!.isNullable()) {
        cMStateSet!.union(deref(this.fRightChild$$CMBinOp).firstPos());
      }
    }
  }

  // @port java:org.apache.xerces.impl.dtd.models.CMBinOp#calcLastPos(Lorg/apache/xerces/impl/dtd/models/CMStateSet;)V
  protected calcLastPos(cMStateSet: CMStateSet | null): void {
    if (this.type() === 4) {
      const first = deref(this.fLeftChild$$CMBinOp).lastPos();
      deref(cMStateSet).setTo(first);
      const second = deref(this.fRightChild$$CMBinOp).lastPos();
      cMStateSet!.union(second);
    } else {
      // Dead in the original: as in isNullable, the constructor refuses every type but 4 and 5.
      /* node:coverage ignore next */
      if (this.type() !== 5) { throwJava("RuntimeException", "ImplementationMessages.VAL_BST"); }
      const first = deref(this.fRightChild$$CMBinOp).lastPos();
      deref(cMStateSet).setTo(first);
      if (this.fRightChild$$CMBinOp!.isNullable()) {
        cMStateSet!.union(deref(this.fLeftChild$$CMBinOp).lastPos());
      }
    }
  }
}

registerClass(CMBinOp);
