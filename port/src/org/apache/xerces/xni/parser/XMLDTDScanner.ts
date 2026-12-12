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
// Translated from port/decompiled/cfr/xercesImpl/org/apache/xerces/xni/parser/XMLDTDScanner.java (Vineflower's text
// is the same).
//
// @port java:org.apache.xerces.xni.parser.XMLDTDScanner
//
// A Java interface (javap: three public abstract methods, and those of XMLDTDSource and XMLDTDContentModelSource),
// so a TypeScript interface with no run-time form. The slice lists no member of its own (ledger/xerces-slice.json):
// the unit tag accounts for the unit, and the signatures type XMLDocumentScannerImpl, which reads its DTD scanner
// from the dtd-scanner property and hands it the internal and external subsets, and the DTD scanner (part (d)
// entry 10). $xmlDTDScanner marks an implementer, for that property's cast, which can fail: an interface has no
// run-time form to test.
import type { XMLDTDContentModelSource } from "./XMLDTDContentModelSource.ts";
import type { XMLDTDSource } from "./XMLDTDSource.ts";
import type { XMLInputSource } from "./XMLInputSource.ts";

export interface XMLDTDScanner extends XMLDTDSource, XMLDTDContentModelSource {
  readonly $xmlDTDScanner: true;
  setInputSource(xMLInputSource: XMLInputSource | null): void;
  scanDTDInternalSubset(bl: boolean, bl2: boolean, bl3: boolean): boolean;
  scanDTDExternalSubset(bl: boolean): boolean;
}

export const isXMLDTDScanner = (o: unknown): o is XMLDTDScanner => typeof o === "object" && o !== null && (o as Partial<XMLDTDScanner>).$xmlDTDScanner === true;
