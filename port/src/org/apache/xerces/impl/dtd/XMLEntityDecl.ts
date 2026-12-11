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
// Translated from port/decompiled/cfr/xercesImpl/org/apache/xerces/impl/dtd/XMLEntityDecl.java.
//
// @port java:org.apache.xerces.impl.dtd.XMLEntityDecl
//
// Every member the slice reaches, which the SAX parse runs (oracle/sax-touched.json). The seven-argument
// setValues and clear() are not in the slice: no reached code calls them.
import { registerClass } from "../../../../../java/classes.ts";

export class XMLEntityDecl {
  static readonly $javaName: string = "org.apache.xerces.impl.dtd.XMLEntityDecl";

  // @port java:org.apache.xerces.impl.dtd.XMLEntityDecl#name:Ljava/lang/String;
  name: string | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLEntityDecl#publicId:Ljava/lang/String;
  publicId: string | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLEntityDecl#systemId:Ljava/lang/String;
  systemId: string | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLEntityDecl#baseSystemId:Ljava/lang/String;
  baseSystemId: string | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLEntityDecl#notation:Ljava/lang/String;
  notation: string | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLEntityDecl#isPE:Z
  isPE: boolean = false;
  // @port java:org.apache.xerces.impl.dtd.XMLEntityDecl#inExternal:Z
  inExternal: boolean = false;
  // @port java:org.apache.xerces.impl.dtd.XMLEntityDecl#value:Ljava/lang/String;
  value: string | null = null;

  // @port java:org.apache.xerces.impl.dtd.XMLEntityDecl#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
  }
  static new$(): XMLEntityDecl {
    const o = new XMLEntityDecl();
    o.init$();
    return o;
  }

  // @port java:org.apache.xerces.impl.dtd.XMLEntityDecl#setValues(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;ZZ)V
  setValues$SSSSSSZZ(
    string: string | null,
    string2: string | null,
    string3: string | null,
    string4: string | null,
    string5: string | null,
    string6: string | null,
    bl: boolean,
    bl2: boolean,
  ): void {
    this.name = string;
    this.publicId = string2;
    this.systemId = string3;
    this.baseSystemId = string4;
    this.notation = string5;
    this.value = string6;
    this.isPE = bl;
    this.inExternal = bl2;
  }
}
registerClass(XMLEntityDecl);
