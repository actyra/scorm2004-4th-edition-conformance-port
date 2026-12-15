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
// Translated from port/decompiled/vineflower/xercesImpl/org/apache/xerces/dom/PSVIDocumentImpl.java.
//
// @port java:org.apache.xerces.dom.PSVIDocumentImpl
//
// The 5 members the slice reaches (ledger/xerces-slice.json); the (DocumentType) constructor is not in it. A document
// whose namespace-aware elements and attributes keep what schema validation found for them. AbstractDOMParser makes it
// when the document class name property names it, which nothing in the suite does; its members are in the slice because
// the parser asks for the class by name.
import { registerClass } from "../../../../java/classes.ts";
import type { W3CAttr, W3CElement } from "../../../../java/dom.ts";
import { DocumentImpl } from "./DocumentImpl.ts";
import { PSVIAttrNSImpl } from "./PSVIAttrNSImpl.ts";
import { PSVIElementNSImpl } from "./PSVIElementNSImpl.ts";

export class PSVIDocumentImpl extends DocumentImpl {
  static override readonly $javaName: string = "org.apache.xerces.dom.PSVIDocumentImpl";

  // @port java:org.apache.xerces.dom.PSVIDocumentImpl#<init>()V
  protected override init$(): void {
    super.init$();
  }
  static override new$(): PSVIDocumentImpl {
    const o = new PSVIDocumentImpl();
    o.init$();
    return o;
  }

  // @port java:org.apache.xerces.dom.PSVIDocumentImpl#createElementNS(Ljava/lang/String;Ljava/lang/String;)Lorg/w3c/dom/Element;
  override createElementNS(var1: string | null, var2: string | null): W3CElement | null {
    return PSVIElementNSImpl.new$OSS(this, var1, var2);
  }

  // @port java:org.apache.xerces.dom.PSVIDocumentImpl#createElementNS(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)Lorg/w3c/dom/Element;
  override createElementNS$SSS(var1: string | null, var2: string | null, var3: string | null): W3CElement | null {
    return PSVIElementNSImpl.new$OSSS(this, var1, var2, var3);
  }

  // @port java:org.apache.xerces.dom.PSVIDocumentImpl#createAttributeNS(Ljava/lang/String;Ljava/lang/String;)Lorg/w3c/dom/Attr;
  override createAttributeNS(var1: string | null, var2: string | null): W3CAttr | null {
    return PSVIAttrNSImpl.new$OSS(this, var1, var2);
  }

  // @port java:org.apache.xerces.dom.PSVIDocumentImpl#createAttributeNS(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)Lorg/w3c/dom/Attr;
  override createAttributeNS$SSS(var1: string | null, var2: string | null, var3: string | null): W3CAttr | null {
    return PSVIAttrNSImpl.new$OSSS(this, var1, var2, var3);
  }
}

registerClass(PSVIDocumentImpl);
