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
// Translated from port/decompiled/cfr/xercesImpl/org/apache/xerces/util/XMLSymbols.java (Vineflower's text is the
// same).
//
// Whole (#118): the static initializer and its 17 fields. Each is "...".intern(), so code reads them with
// getstatic, and Xerces compares names against them by reference; String.intern is dropped
// (ledger/jdk-shims.json, ledger/xerces-identity.json).
import { registerClass } from "../../../../java/classes.ts";

// @port java:org.apache.xerces.util.XMLSymbols
export class XMLSymbols {
  static readonly $javaName: string = "org.apache.xerces.util.XMLSymbols";

  // @port java:org.apache.xerces.util.XMLSymbols#EMPTY_STRING:Ljava/lang/String;
  static EMPTY_STRING: string | null = null;
  // @port java:org.apache.xerces.util.XMLSymbols#PREFIX_XML:Ljava/lang/String;
  static PREFIX_XML: string | null = null;
  // @port java:org.apache.xerces.util.XMLSymbols#PREFIX_XMLNS:Ljava/lang/String;
  static PREFIX_XMLNS: string | null = null;
  // @port java:org.apache.xerces.util.XMLSymbols#fANYSymbol:Ljava/lang/String;
  static fANYSymbol: string | null = null;
  // @port java:org.apache.xerces.util.XMLSymbols#fCDATASymbol:Ljava/lang/String;
  static fCDATASymbol: string | null = null;
  // @port java:org.apache.xerces.util.XMLSymbols#fIDSymbol:Ljava/lang/String;
  static fIDSymbol: string | null = null;
  // @port java:org.apache.xerces.util.XMLSymbols#fIDREFSymbol:Ljava/lang/String;
  static fIDREFSymbol: string | null = null;
  // @port java:org.apache.xerces.util.XMLSymbols#fIDREFSSymbol:Ljava/lang/String;
  static fIDREFSSymbol: string | null = null;
  // @port java:org.apache.xerces.util.XMLSymbols#fENTITYSymbol:Ljava/lang/String;
  static fENTITYSymbol: string | null = null;
  // @port java:org.apache.xerces.util.XMLSymbols#fENTITIESSymbol:Ljava/lang/String;
  static fENTITIESSymbol: string | null = null;
  // @port java:org.apache.xerces.util.XMLSymbols#fNMTOKENSymbol:Ljava/lang/String;
  static fNMTOKENSymbol: string | null = null;
  // @port java:org.apache.xerces.util.XMLSymbols#fNMTOKENSSymbol:Ljava/lang/String;
  static fNMTOKENSSymbol: string | null = null;
  // @port java:org.apache.xerces.util.XMLSymbols#fNOTATIONSymbol:Ljava/lang/String;
  static fNOTATIONSymbol: string | null = null;
  // @port java:org.apache.xerces.util.XMLSymbols#fENUMERATIONSymbol:Ljava/lang/String;
  static fENUMERATIONSymbol: string | null = null;
  // @port java:org.apache.xerces.util.XMLSymbols#fIMPLIEDSymbol:Ljava/lang/String;
  static fIMPLIEDSymbol: string | null = null;
  // @port java:org.apache.xerces.util.XMLSymbols#fREQUIREDSymbol:Ljava/lang/String;
  static fREQUIREDSymbol: string | null = null;
  // @port java:org.apache.xerces.util.XMLSymbols#fFIXEDSymbol:Ljava/lang/String;
  static fFIXEDSymbol: string | null = null;

  // @port java:org.apache.xerces.util.XMLSymbols#<clinit>()V
  static $clinit(): void {
    XMLSymbols.EMPTY_STRING = "";
    XMLSymbols.PREFIX_XML = "xml";
    XMLSymbols.PREFIX_XMLNS = "xmlns";
    XMLSymbols.fANYSymbol = "ANY";
    XMLSymbols.fCDATASymbol = "CDATA";
    XMLSymbols.fIDSymbol = "ID";
    XMLSymbols.fIDREFSymbol = "IDREF";
    XMLSymbols.fIDREFSSymbol = "IDREFS";
    XMLSymbols.fENTITYSymbol = "ENTITY";
    XMLSymbols.fENTITIESSymbol = "ENTITIES";
    XMLSymbols.fNMTOKENSymbol = "NMTOKEN";
    XMLSymbols.fNMTOKENSSymbol = "NMTOKENS";
    XMLSymbols.fNOTATIONSymbol = "NOTATION";
    XMLSymbols.fENUMERATIONSymbol = "ENUMERATION";
    XMLSymbols.fIMPLIEDSymbol = "#IMPLIED";
    XMLSymbols.fREQUIREDSymbol = "#REQUIRED";
    XMLSymbols.fFIXEDSymbol = "#FIXED";
  }
}

registerClass(XMLSymbols);
