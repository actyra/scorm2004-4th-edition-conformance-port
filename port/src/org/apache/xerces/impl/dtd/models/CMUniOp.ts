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
// Translated from port/decompiled/cfr/xercesImpl/org/apache/xerces/impl/dtd/models/CMUniOp.java (Vineflower's
// text is the same).
//
// @port java:org.apache.xerces.impl.dtd.models.CMUniOp
//
// Whole: every member of the slice. Zero or one (type 1), zero or more (2), one or more (3); the constructor
// refuses any other type after super() has stored it, with RuntimeException "ImplementationMessages.VAL_UST".
// A call's arguments run before the null test of its receiver, so the child's state set is built before a
// null argument throws.
import { registerClass } from "../../../../../../java/classes.ts";
import { deref, throwJava } from "../../../../../../java/runtime.ts";
import { CMNode } from "./CMNode.ts";
import type { CMStateSet } from "./CMStateSet.ts";

export class CMUniOp extends CMNode {
  static override readonly $javaName: string = "org.apache.xerces.impl.dtd.models.CMUniOp";

  // @port java:org.apache.xerces.impl.dtd.models.CMUniOp#fChild:Lorg/apache/xerces/impl/dtd/models/CMNode;
  private fChild$$CMUniOp: CMNode | null = null;

  // @port java:org.apache.xerces.impl.dtd.models.CMUniOp#<init>(ILorg/apache/xerces/impl/dtd/models/CMNode;)V
  protected init$IO(n: number, cMNode: CMNode | null): void {
    super.init$I(n);
    if (this.type() !== 1 && this.type() !== 2 && this.type() !== 3) {
      throwJava("RuntimeException", "ImplementationMessages.VAL_UST");
    }
    this.fChild$$CMUniOp = cMNode;
  }
  static new$IO(n: number, cMNode: CMNode | null): CMUniOp {
    const o = new CMUniOp();
    o.init$IO(n, cMNode);
    return o;
  }

  // @port java:org.apache.xerces.impl.dtd.models.CMUniOp#getChild()Lorg/apache/xerces/impl/dtd/models/CMNode;
  getChild(): CMNode | null {
    return this.fChild$$CMUniOp;
  }

  // @port java:org.apache.xerces.impl.dtd.models.CMUniOp#isNullable()Z
  isNullable(): boolean {
    if (this.type() === 3) {
      return deref(this.fChild$$CMUniOp).isNullable();
    }
    return true;
  }

  // @port java:org.apache.xerces.impl.dtd.models.CMUniOp#calcFirstPos(Lorg/apache/xerces/impl/dtd/models/CMStateSet;)V
  protected calcFirstPos(cMStateSet: CMStateSet | null): void {
    const first = deref(this.fChild$$CMUniOp).firstPos();
    deref(cMStateSet).setTo(first);
  }

  // @port java:org.apache.xerces.impl.dtd.models.CMUniOp#calcLastPos(Lorg/apache/xerces/impl/dtd/models/CMStateSet;)V
  protected calcLastPos(cMStateSet: CMStateSet | null): void {
    const last = deref(this.fChild$$CMUniOp).lastPos();
    deref(cMStateSet).setTo(last);
  }
}

registerClass(CMUniOp);
