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
// Translated from port/decompiled/cfr/xercesImpl/org/apache/xerces/xni/parser/XMLConfigurationException.java (Vineflower's text is the same).
//
// @port java:org.apache.xerces.xni.parser.XMLConfigurationException
//
// Every member the slice reaches (ledger/xerces-slice.json): the (short, String) constructor, getType() and the
// two fields. The SAX parse runs none of them (oracle/sax-touched.json); XMLEntityManager.reset catches the
// class, so its catches are live once a component manager throws one, and the call oracle's xmlComponentManager
// double does for an answer given as "xce". The (short, String, String) constructor and getIdentifier() are not
// in the slice.
//
// Its superclass is XNIException (runtime.ts: superclass XNIException, package org.apache.xerces.xni.parser), so
// a catch of XNIException takes it, as XMLErrorReporter.reset's does.
import { registerClass } from "../../../../../java/classes.ts";
import { XNIException } from "../XNIException.ts";

export class XMLConfigurationException extends XNIException {
  static override readonly $javaName: string = "org.apache.xerces.xni.parser.XMLConfigurationException";

  // NOT_RECOGNIZED (0) and NOT_SUPPORTED (1) are compile-time constants: javac copies their values into each
  // use, so they are not slice members and the translation writes the values, as the original's bytecode does.

  // @port java:org.apache.xerces.xni.parser.XMLConfigurationException#fType:S
  protected fType: number = 0;
  // @port java:org.apache.xerces.xni.parser.XMLConfigurationException#fIdentifier:Ljava/lang/String;
  protected fIdentifier: string | null = null;

  /** super(message), for the class javaClass names. */
  protected constructor(javaClass: string, message: string | null) {
    super(javaClass, message);
  }

  // @port java:org.apache.xerces.xni.parser.XMLConfigurationException#<init>(SLjava/lang/String;)V
  protected init$HS(s: number, string: string | null): void {
    this.init$S(string);
    this.fType = s;
    this.fIdentifier = string;
  }
  static new$HS(s: number, string: string | null): XMLConfigurationException {
    const o = new XMLConfigurationException("XMLConfigurationException", string);
    o.init$HS(s, string);
    return o;
  }

  // @port java:org.apache.xerces.xni.parser.XMLConfigurationException#getType()S
  getType(): number {
    return this.fType;
  }
}
registerClass(XMLConfigurationException);
