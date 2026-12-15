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
// Translated from port/decompiled/vineflower/xercesImpl/org/apache/xerces/dom/CoreDOMImplementationImpl.java.
//
// @port java:org.apache.xerces.dom.CoreDOMImplementationImpl
//
import { registerClass } from "../../../../java/classes.ts";
import { javaEqualsIgnoreCase } from "../../../../java/casing.ts";
import type { W3CDOMImplementation } from "../../../../java/dom.ts";
import { deref } from "../../../../java/runtime.ts";

export class CoreDOMImplementationImpl implements W3CDOMImplementation {
  static readonly $javaName: string = "org.apache.xerces.dom.CoreDOMImplementationImpl";

  // @port java:org.apache.xerces.dom.CoreDOMImplementationImpl#fDOMRevalidator:Lorg/apache/xerces/impl/RevalidationHandler;
  fDOMRevalidator: unknown = null;
  // @port java:org.apache.xerces.dom.CoreDOMImplementationImpl#free:Z
  free: boolean = false;
  // @port java:org.apache.xerces.dom.CoreDOMImplementationImpl#singleton:Lorg/apache/xerces/dom/CoreDOMImplementationImpl;
  static singleton: CoreDOMImplementationImpl | null = null;

  // @port java:org.apache.xerces.dom.CoreDOMImplementationImpl#<clinit>()V
  static $clinit(): void {
    CoreDOMImplementationImpl.singleton = CoreDOMImplementationImpl.new$();
  }

  // @port java:org.apache.xerces.dom.CoreDOMImplementationImpl#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
    this.fDOMRevalidator = null;
    this.free = true;
  }
  static new$(): CoreDOMImplementationImpl {
    const o = new CoreDOMImplementationImpl();
    o.init$();
    return o;
  }

  // @port java:org.apache.xerces.dom.CoreDOMImplementationImpl#getDOMImplementation()Lorg/w3c/dom/DOMImplementation;
  static getDOMImplementation(): W3CDOMImplementation | null {
    return CoreDOMImplementationImpl.singleton;
  }

  // @port java:org.apache.xerces.dom.CoreDOMImplementationImpl#hasFeature(Ljava/lang/String;Ljava/lang/String;)Z
  hasFeature(var1: string | null, var2: string | null): boolean {
    const var3 = var2 === null || var2!.length === 0;
    return javaEqualsIgnoreCase(var1!, "Core") && (var3 || deref(var2) === "1.0" || deref(var2) === "2.0") || javaEqualsIgnoreCase(var1!, "XML") && (var3 || deref(var2) === "1.0" || deref(var2) === "2.0") || javaEqualsIgnoreCase(var1!, "LS-Load") && (var3 || deref(var2) === "3.0");
  }
}

registerClass(CoreDOMImplementationImpl);
