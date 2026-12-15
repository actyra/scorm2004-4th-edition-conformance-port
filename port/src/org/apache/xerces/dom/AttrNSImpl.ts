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
// Translated from port/decompiled/vineflower/xercesImpl/org/apache/xerces/dom/AttrNSImpl.java.
//
// Split (translation-conventions.md section 2): the members step 3 needs (scripts/sax-frontier.ts,
// domRequired). Still to come, with the steps that need them: the constructor(), setValues(CoreDocumentImpl,
// String, String, String).
//
import { registerClass } from "../../../../java/classes.ts";
import { DOMException } from "../../../../java/dom.ts";
import { deref, javaSubstring } from "../../../../java/runtime.ts";
import { AttrImpl } from "./AttrImpl.ts";
import type { CoreDocumentImpl } from "./CoreDocumentImpl.ts";
import { DOMMessageFormatter } from "./DOMMessageFormatter.ts";

export class AttrNSImpl extends AttrImpl {
  static override readonly $javaName: string = "org.apache.xerces.dom.AttrNSImpl";

  // @port java:org.apache.xerces.dom.AttrNSImpl#namespaceURI:Ljava/lang/String;
  namespaceURI$$AttrNSImpl: string | null = null;
  // @port java:org.apache.xerces.dom.AttrNSImpl#localName:Ljava/lang/String;
  protected localName$$AttrNSImpl: string | null = null;

  // @port java:org.apache.xerces.dom.AttrNSImpl#<init>(Lorg/apache/xerces/dom/CoreDocumentImpl;Ljava/lang/String;Ljava/lang/String;)V
  protected init$OSS(var1: CoreDocumentImpl | null, var2: string | null, var3: string | null): void {
    super.init$OS(var1, var3);
    this.setName$SS$$AttrNSImpl(var2, var3);
  }
  static new$OSS(var1: CoreDocumentImpl | null, var2: string | null, var3: string | null): AttrNSImpl {
    const o = new AttrNSImpl();
    o.init$OSS(var1, var2, var3);
    return o;
  }

  // @port java:org.apache.xerces.dom.AttrNSImpl#setName(Ljava/lang/String;Ljava/lang/String;)V
  private setName$SS$$AttrNSImpl(var1: string | null, var2: string | null): void {
    const var3 = var2!.indexOf(":");
    this.namespaceURI$$AttrNSImpl = var1 !== null && var1!.length === 0 ? null : var1;
    if (var3 < 0) {
      const var4: unknown = null;
      this.localName$$AttrNSImpl = var2;
      if (this.ownerDocument()!.errorChecking && (deref(var2) === "xmlns" && (var1 === null || !(deref(var1) === "http://www.w3.org/2000/xmlns/")) || var1 !== null && deref(var1) === "http://www.w3.org/2000/xmlns/" && !(deref(var2) === "xmlns"))) {
        const var5 = DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "NAMESPACE_ERR", null);
        throw DOMException.new$HS(14, var5);
      }
    } else {
      const var6 = javaSubstring(var2!, 0, var3);
      this.localName$$AttrNSImpl = javaSubstring(var2!, var3 + 1);
      if (this.ownerDocument()!.errorChecking) {
        if (this.namespaceURI$$AttrNSImpl === null || this.localName$$AttrNSImpl!.length === 0 || this.localName$$AttrNSImpl!.indexOf(":") >= 0) {
          const var10 = DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "NAMESPACE_ERR", null);
          throw DOMException.new$HS(14, var10);
        }
        if (deref(var6) === "xml") {
          if (!(deref(var1) === "http://www.w3.org/XML/1998/namespace")) {
            const var7 = DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "NAMESPACE_ERR", null);
            throw DOMException.new$HS(14, var7);
          }
        } else {
          if (deref(var6) === "xmlns" && !(deref(var1) === "http://www.w3.org/2000/xmlns/") || !(deref(var6) === "xmlns") && var1 !== null && deref(var1) === "http://www.w3.org/2000/xmlns/") {
            const var9 = DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "NAMESPACE_ERR", null);
            throw DOMException.new$HS(14, var9);
          }
          if (var3 === 0) {
            const var8 = DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "NAMESPACE_ERR", null);
            throw DOMException.new$HS(14, var8);
          }
        }
      }
    }
  }

  // @port java:org.apache.xerces.dom.AttrNSImpl#<init>(Lorg/apache/xerces/dom/CoreDocumentImpl;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)V
  protected init$OSSS(var1: CoreDocumentImpl | null, var2: string | null, var3: string | null, var4: string | null): void {
    super.init$OS(var1, var3);
    this.localName$$AttrNSImpl = var4;
    this.namespaceURI$$AttrNSImpl = var2;
  }
  static new$OSSS(var1: CoreDocumentImpl | null, var2: string | null, var3: string | null, var4: string | null): AttrNSImpl {
    const o = new AttrNSImpl();
    o.init$OSSS(var1, var2, var3, var4);
    return o;
  }

  // @port java:org.apache.xerces.dom.AttrNSImpl#<init>(Lorg/apache/xerces/dom/CoreDocumentImpl;Ljava/lang/String;)V
  protected override init$OS(var1: CoreDocumentImpl | null, var2: string | null): void {
    super.init$OS(var1, var2);
  }
  static override new$OS(var1: CoreDocumentImpl | null, var2: string | null): AttrNSImpl {
    const o = new AttrNSImpl();
    o.init$OS(var1, var2);
    return o;
  }

  // @port java:org.apache.xerces.dom.AttrNSImpl#getNamespaceURI()Ljava/lang/String;
  override getNamespaceURI(): string | null {
    if (this.needsSyncData$()) {
      this.synchronizeData();
    }
    return this.namespaceURI$$AttrNSImpl;
  }

  // @port java:org.apache.xerces.dom.AttrNSImpl#getLocalName()Ljava/lang/String;
  override getLocalName(): string | null {
    if (this.needsSyncData$()) {
      this.synchronizeData();
    }
    return this.localName$$AttrNSImpl;
  }
}

registerClass(AttrNSImpl);
