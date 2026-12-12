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
// Translated from port/decompiled/cfr/xercesImpl/org/apache/xerces/impl/dtd/models/CMNode.java (Vineflower's
// text is the same).
//
// @port java:org.apache.xerces.impl.dtd.models.CMNode
//
// Whole: every member of the slice (setFollowPos is not one: nothing calls it). An abstract class, so no
// new$ factory; its subclasses' constructors call init$I. firstPos and lastPos build their state set on the
// first call, sized by fMaxStates, which is -1 until setMaxStates: a CMStateSet of -1 bits throws
// (RuntimeException "ImplementationMessages.VAL_CMSI"), as the original's does.
import { registerClass } from "../../../../../../java/classes.ts";
import { CMStateSet } from "./CMStateSet.ts";

export abstract class CMNode {
  static readonly $javaName: string = "org.apache.xerces.impl.dtd.models.CMNode";

  // @port java:org.apache.xerces.impl.dtd.models.CMNode#fType:I
  private fType$$CMNode: number = 0;
  // @port java:org.apache.xerces.impl.dtd.models.CMNode#fFirstPos:Lorg/apache/xerces/impl/dtd/models/CMStateSet;
  private fFirstPos: CMStateSet | null = null;
  // @port java:org.apache.xerces.impl.dtd.models.CMNode#fFollowPos:Lorg/apache/xerces/impl/dtd/models/CMStateSet;
  private fFollowPos: CMStateSet | null = null;
  // @port java:org.apache.xerces.impl.dtd.models.CMNode#fLastPos:Lorg/apache/xerces/impl/dtd/models/CMStateSet;
  private fLastPos: CMStateSet | null = null;
  // @port java:org.apache.xerces.impl.dtd.models.CMNode#fMaxStates:I
  private fMaxStates: number = 0;

  // @port java:org.apache.xerces.impl.dtd.models.CMNode#<init>(I)V
  protected init$I(n: number): void {
    // super(): java.lang.Object; then the field initializers, then the body.
    this.fFirstPos = null;
    this.fFollowPos = null;
    this.fLastPos = null;
    this.fMaxStates = -1;
    this.fType$$CMNode = n;
  }

  abstract isNullable(): boolean;

  // @port java:org.apache.xerces.impl.dtd.models.CMNode#type()I
  type(): number {
    return this.fType$$CMNode;
  }

  // @port java:org.apache.xerces.impl.dtd.models.CMNode#firstPos()Lorg/apache/xerces/impl/dtd/models/CMStateSet;
  firstPos(): CMStateSet {
    if (this.fFirstPos === null) {
      this.fFirstPos = CMStateSet.new$I(this.fMaxStates);
      this.calcFirstPos(this.fFirstPos);
    }
    return this.fFirstPos;
  }

  // @port java:org.apache.xerces.impl.dtd.models.CMNode#lastPos()Lorg/apache/xerces/impl/dtd/models/CMStateSet;
  lastPos(): CMStateSet {
    if (this.fLastPos === null) {
      this.fLastPos = CMStateSet.new$I(this.fMaxStates);
      this.calcLastPos(this.fLastPos);
    }
    return this.fLastPos;
  }

  // @port java:org.apache.xerces.impl.dtd.models.CMNode#setMaxStates(I)V
  setMaxStates(n: number): void {
    this.fMaxStates = n;
  }

  protected abstract calcFirstPos(cMStateSet: CMStateSet | null): void;
  protected abstract calcLastPos(cMStateSet: CMStateSet | null): void;
}

registerClass(CMNode);
