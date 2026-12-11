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
// Translated from port/decompiled/cfr/xercesImpl/org/apache/xerces/util/XMLResourceIdentifierImpl.java.
//
// @port java:org.apache.xerces.util.XMLResourceIdentifierImpl
//
// Every member the slice reaches. The SAX parse runs the two constructors, setValues, clear and three of the
// getters (oracle/sax-touched.json). setPublicId(String) is not in the slice: no reached code calls it.
import { registerClass } from "../../../../java/classes.ts";
import { stringHashCode } from "../../../../java/Hashtable.ts";
import type { XMLResourceIdentifier } from "../xni/XMLResourceIdentifier.ts";

export class XMLResourceIdentifierImpl implements XMLResourceIdentifier {
  static readonly $javaName: string = "org.apache.xerces.util.XMLResourceIdentifierImpl";

  // @port java:org.apache.xerces.util.XMLResourceIdentifierImpl#fPublicId:Ljava/lang/String;
  protected fPublicId: string | null = null;
  // @port java:org.apache.xerces.util.XMLResourceIdentifierImpl#fLiteralSystemId:Ljava/lang/String;
  protected fLiteralSystemId: string | null = null;
  // @port java:org.apache.xerces.util.XMLResourceIdentifierImpl#fBaseSystemId:Ljava/lang/String;
  protected fBaseSystemId: string | null = null;
  // @port java:org.apache.xerces.util.XMLResourceIdentifierImpl#fExpandedSystemId:Ljava/lang/String;
  protected fExpandedSystemId: string | null = null;

  // @port java:org.apache.xerces.util.XMLResourceIdentifierImpl#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
  }
  static new$(): XMLResourceIdentifierImpl {
    const o = new XMLResourceIdentifierImpl();
    o.init$();
    return o;
  }

  // @port java:org.apache.xerces.util.XMLResourceIdentifierImpl#<init>(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)V
  protected init$SSSS(string: string | null, string2: string | null, string3: string | null, string4: string | null): void {
    // super(): java.lang.Object
    this.setValues$SSSS(string, string2, string3, string4);
  }
  static new$SSSS(string: string | null, string2: string | null, string3: string | null, string4: string | null): XMLResourceIdentifierImpl {
    const o = new XMLResourceIdentifierImpl();
    o.init$SSSS(string, string2, string3, string4);
    return o;
  }

  // @port java:org.apache.xerces.util.XMLResourceIdentifierImpl#setValues(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)V
  setValues$SSSS(string: string | null, string2: string | null, string3: string | null, string4: string | null): void {
    this.fPublicId = string;
    this.fLiteralSystemId = string2;
    this.fBaseSystemId = string3;
    this.fExpandedSystemId = string4;
  }

  // @port java:org.apache.xerces.util.XMLResourceIdentifierImpl#clear()V
  clear(): void {
    this.fPublicId = null;
    this.fLiteralSystemId = null;
    this.fBaseSystemId = null;
    this.fExpandedSystemId = null;
  }

  // @port java:org.apache.xerces.util.XMLResourceIdentifierImpl#setLiteralSystemId(Ljava/lang/String;)V
  setLiteralSystemId(string: string | null): void {
    this.fLiteralSystemId = string;
  }

  // @port java:org.apache.xerces.util.XMLResourceIdentifierImpl#setBaseSystemId(Ljava/lang/String;)V
  setBaseSystemId(string: string | null): void {
    this.fBaseSystemId = string;
  }

  // @port java:org.apache.xerces.util.XMLResourceIdentifierImpl#setExpandedSystemId(Ljava/lang/String;)V
  setExpandedSystemId(string: string | null): void {
    this.fExpandedSystemId = string;
  }

  // @port java:org.apache.xerces.util.XMLResourceIdentifierImpl#getPublicId()Ljava/lang/String;
  getPublicId(): string | null {
    return this.fPublicId;
  }

  // @port java:org.apache.xerces.util.XMLResourceIdentifierImpl#getLiteralSystemId()Ljava/lang/String;
  getLiteralSystemId(): string | null {
    return this.fLiteralSystemId;
  }

  // @port java:org.apache.xerces.util.XMLResourceIdentifierImpl#getBaseSystemId()Ljava/lang/String;
  getBaseSystemId(): string | null {
    return this.fBaseSystemId;
  }

  // @port java:org.apache.xerces.util.XMLResourceIdentifierImpl#getExpandedSystemId()Ljava/lang/String;
  getExpandedSystemId(): string | null {
    return this.fExpandedSystemId;
  }

  // @port java:org.apache.xerces.util.XMLResourceIdentifierImpl#hashCode()I
  hashCode(): number {
    let n = 0;
    if (this.fPublicId !== null) {
      n = (n + stringHashCode(this.fPublicId)) | 0;
    }
    if (this.fLiteralSystemId !== null) {
      n = (n + stringHashCode(this.fLiteralSystemId)) | 0;
    }
    if (this.fBaseSystemId !== null) {
      n = (n + stringHashCode(this.fBaseSystemId)) | 0;
    }
    if (this.fExpandedSystemId !== null) {
      n = (n + stringHashCode(this.fExpandedSystemId)) | 0;
    }
    return n;
  }

  // @port java:org.apache.xerces.util.XMLResourceIdentifierImpl#toString()Ljava/lang/String;
  toString(): string {
    let stringBuffer = "";
    if (this.fPublicId !== null) {
      stringBuffer += this.fPublicId;
    }
    stringBuffer += ":";
    if (this.fLiteralSystemId !== null) {
      stringBuffer += this.fLiteralSystemId;
    }
    stringBuffer += ":";
    if (this.fBaseSystemId !== null) {
      stringBuffer += this.fBaseSystemId;
    }
    stringBuffer += ":";
    if (this.fExpandedSystemId !== null) {
      stringBuffer += this.fExpandedSystemId;
    }
    return stringBuffer;
  }
}
registerClass(XMLResourceIdentifierImpl);
