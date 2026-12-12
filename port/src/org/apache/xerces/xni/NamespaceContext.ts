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
// Translated from port/decompiled/cfr/xercesImpl/org/apache/xerces/xni/NamespaceContext.java (Vineflower's text is
// the same).
//
// A Java interface with a static initializer: its two URIs are "...".intern(), not constants javac folds, so
// code reads them with getstatic and the interface has a <clinit> (javap). The first such interface in the
// port (#118), so it is two declarations of one name, merged by TypeScript: an interface for the four abstract
// methods its implementers (NamespaceSupport and NamespaceSupport$Context) declare, and a class with no
// instances that holds the two fields, runs <clinit> when registered, and carries the Java name, so call
// sites read NamespaceContext.XML_URI as Java's do and the call harness finds the fields by that name.
// String.intern is dropped (ledger/jdk-shims.json): Xerces compares the URIs by reference only with other
// interned strings (ledger/xerces-identity.json).
import { registerClass } from "../../../../java/classes.ts";

export interface NamespaceContext {
  getURI(string: string | null): string | null;
  getDeclaredPrefixCount(): number;
  getDeclaredPrefixAt(n: number): string | null;
  getParentContext(): NamespaceContext | null;
}

// @port java:org.apache.xerces.xni.NamespaceContext
export abstract class NamespaceContext {
  static readonly $javaName: string = "org.apache.xerces.xni.NamespaceContext";

  // @port java:org.apache.xerces.xni.NamespaceContext#XML_URI:Ljava/lang/String;
  static XML_URI: string | null = null;
  // @port java:org.apache.xerces.xni.NamespaceContext#XMLNS_URI:Ljava/lang/String;
  static XMLNS_URI: string | null = null;

  // @port java:org.apache.xerces.xni.NamespaceContext#<clinit>()V
  static $clinit(): void {
    NamespaceContext.XML_URI = "http://www.w3.org/XML/1998/namespace";
    NamespaceContext.XMLNS_URI = "http://www.w3.org/2000/xmlns/";
  }
}

registerClass(NamespaceContext);
