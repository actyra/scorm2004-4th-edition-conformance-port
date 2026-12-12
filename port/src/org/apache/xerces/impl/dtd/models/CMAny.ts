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
// Translated from port/decompiled/cfr/xercesImpl/org/apache/xerces/impl/dtd/models/CMAny.java (Vineflower's
// text is the same).
//
// @port java:org.apache.xerces.impl.dtd.models.CMAny
//
// Whole: every member of the slice (getType and setPosition are not members: nothing calls them). The class
// keeps its own fType besides CMNode's, both set to the constructor's type (javap: two putfields, one per
// class), hence the $$ names (scripts/ts-names.ts). toString appends the URI as Java appends a String, so a
// null URI is "null", and the position through Integer.toString.
import { registerClass } from "../../../../../../java/classes.ts";
import { deref } from "../../../../../../java/runtime.ts";
import { CMNode } from "./CMNode.ts";
import type { CMStateSet } from "./CMStateSet.ts";

export class CMAny extends CMNode {
  static override readonly $javaName: string = "org.apache.xerces.impl.dtd.models.CMAny";

  // @port java:org.apache.xerces.impl.dtd.models.CMAny#fType:I
  private fType$$CMAny: number = 0;
  // @port java:org.apache.xerces.impl.dtd.models.CMAny#fURI:Ljava/lang/String;
  private fURI: string | null = null;
  // @port java:org.apache.xerces.impl.dtd.models.CMAny#fPosition:I
  private fPosition$$CMAny: number = 0;

  // @port java:org.apache.xerces.impl.dtd.models.CMAny#<init>(ILjava/lang/String;I)V
  protected init$ISI(n: number, string: string | null, n2: number): void {
    super.init$I(n);
    this.fPosition$$CMAny = -1;
    this.fType$$CMAny = n;
    this.fURI = string;
    this.fPosition$$CMAny = n2;
  }
  static new$ISI(n: number, string: string | null, n2: number): CMAny {
    const o = new CMAny();
    o.init$ISI(n, string, n2);
    return o;
  }

  // @port java:org.apache.xerces.impl.dtd.models.CMAny#getURI()Ljava/lang/String;
  getURI(): string | null {
    return this.fURI;
  }

  // @port java:org.apache.xerces.impl.dtd.models.CMAny#getPosition()I
  getPosition(): number {
    return this.fPosition$$CMAny;
  }

  // @port java:org.apache.xerces.impl.dtd.models.CMAny#isNullable()Z
  isNullable(): boolean {
    return this.fPosition$$CMAny === -1;
  }

  // @port java:org.apache.xerces.impl.dtd.models.CMAny#toString()Ljava/lang/String;
  override toString(): string {
    let stringBuffer = "";
    stringBuffer += "(";
    stringBuffer += "##any:uri=";
    stringBuffer += String(this.fURI);
    stringBuffer += ")";
    if (this.fPosition$$CMAny >= 0) {
      stringBuffer += " (Pos:" + String(this.fPosition$$CMAny) + ")";
    }
    return stringBuffer;
  }

  // @port java:org.apache.xerces.impl.dtd.models.CMAny#calcFirstPos(Lorg/apache/xerces/impl/dtd/models/CMStateSet;)V
  protected calcFirstPos(cMStateSet: CMStateSet | null): void {
    if (this.fPosition$$CMAny === -1) {
      deref(cMStateSet).zeroBits();
    } else {
      deref(cMStateSet).setBit(this.fPosition$$CMAny);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.models.CMAny#calcLastPos(Lorg/apache/xerces/impl/dtd/models/CMStateSet;)V
  protected calcLastPos(cMStateSet: CMStateSet | null): void {
    if (this.fPosition$$CMAny === -1) {
      deref(cMStateSet).zeroBits();
    } else {
      deref(cMStateSet).setBit(this.fPosition$$CMAny);
    }
  }
}

registerClass(CMAny);
