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
// Translated from port/decompiled/cfr/xercesImpl/org/apache/xerces/impl/dtd/models/CMLeaf.java (Vineflower's
// text is the same).
//
// @port java:org.apache.xerces.impl.dtd.models.CMLeaf
//
// Whole: every member of the slice (getPosition is not one: only dumpTree, outside it, calls it). A leaf is
// type 0; it copies the QName it is given (setValues), so a null
// QName throws NullPointerException after super() and the field initializers. toString starts from the
// QName's own toString, then appends its uri and localpart as Java appends a String (null is "null").
import { registerClass } from "../../../../../../java/classes.ts";
import { deref } from "../../../../../../java/runtime.ts";
import { QName } from "../../../xni/QName.ts";
import { CMNode } from "./CMNode.ts";
import type { CMStateSet } from "./CMStateSet.ts";

export class CMLeaf extends CMNode {
  static override readonly $javaName: string = "org.apache.xerces.impl.dtd.models.CMLeaf";

  // @port java:org.apache.xerces.impl.dtd.models.CMLeaf#fElement:Lorg/apache/xerces/xni/QName;
  private fElement: QName | null = null;
  // @port java:org.apache.xerces.impl.dtd.models.CMLeaf#fPosition:I
  private fPosition$$CMLeaf: number = 0;

  // @port java:org.apache.xerces.impl.dtd.models.CMLeaf#<init>(Lorg/apache/xerces/xni/QName;I)V
  protected init$OI(qName: QName | null, n: number): void {
    super.init$I(0);
    this.fElement = QName.new$();
    this.fPosition$$CMLeaf = -1;
    this.fElement.setValues$O(qName);
    this.fPosition$$CMLeaf = n;
  }
  static new$OI(qName: QName | null, n: number): CMLeaf {
    const o = new CMLeaf();
    o.init$OI(qName, n);
    return o;
  }

  // @port java:org.apache.xerces.impl.dtd.models.CMLeaf#<init>(Lorg/apache/xerces/xni/QName;)V
  protected init$O(qName: QName | null): void {
    super.init$I(0);
    this.fElement = QName.new$();
    this.fPosition$$CMLeaf = -1;
    this.fElement.setValues$O(qName);
  }
  static new$O(qName: QName | null): CMLeaf {
    const o = new CMLeaf();
    o.init$O(qName);
    return o;
  }

  // @port java:org.apache.xerces.impl.dtd.models.CMLeaf#getElement()Lorg/apache/xerces/xni/QName;
  getElement(): QName | null {
    return this.fElement;
  }

  // @port java:org.apache.xerces.impl.dtd.models.CMLeaf#setPosition(I)V
  setPosition(n: number): void {
    this.fPosition$$CMLeaf = n;
  }

  // @port java:org.apache.xerces.impl.dtd.models.CMLeaf#isNullable()Z
  isNullable(): boolean {
    return this.fPosition$$CMLeaf === -1;
  }

  // @port java:org.apache.xerces.impl.dtd.models.CMLeaf#toString()Ljava/lang/String;
  override toString(): string {
    let stringBuffer = deref(this.fElement).toString();
    stringBuffer += " (";
    stringBuffer += String(this.fElement!.uri);
    stringBuffer += ",";
    stringBuffer += String(this.fElement!.localpart);
    stringBuffer += ")";
    if (this.fPosition$$CMLeaf >= 0) {
      stringBuffer += " (Pos:" + String(this.fPosition$$CMLeaf) + ")";
    }
    return stringBuffer;
  }

  // @port java:org.apache.xerces.impl.dtd.models.CMLeaf#calcFirstPos(Lorg/apache/xerces/impl/dtd/models/CMStateSet;)V
  protected calcFirstPos(cMStateSet: CMStateSet | null): void {
    if (this.fPosition$$CMLeaf === -1) {
      deref(cMStateSet).zeroBits();
    } else {
      deref(cMStateSet).setBit(this.fPosition$$CMLeaf);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.models.CMLeaf#calcLastPos(Lorg/apache/xerces/impl/dtd/models/CMStateSet;)V
  protected calcLastPos(cMStateSet: CMStateSet | null): void {
    if (this.fPosition$$CMLeaf === -1) {
      deref(cMStateSet).zeroBits();
    } else {
      deref(cMStateSet).setBit(this.fPosition$$CMLeaf);
    }
  }
}

registerClass(CMLeaf);
