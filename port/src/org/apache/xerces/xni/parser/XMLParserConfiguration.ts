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
// Translated from port/decompiled/vineflower/xercesImpl/org/apache/xerces/xni/parser/XMLParserConfiguration.java,
// checked against CFR's text and the bytecode (javap -c -p).
//
// @port java:org.apache.xerces.xni.parser.XMLParserConfiguration
//
// A Java interface (javap: 19 public abstract methods), so a TypeScript interface with no run-time form. The slice
// lists no member of its own (ledger/xerces-slice.json): the unit tag accounts for the unit, and the signatures
// type its implementer, BasicParserConfiguration. Left out, since the implementer's copies are outside the slice
// and nothing would implement them: getDocumentHandler, getDTDHandler, getDTDContentModelHandler, getLocale, and
// the get and set methods of the entity resolver and the error handler. $xmlParserConfiguration marks an implementer,
// for SAXParser's cast of what ObjectFactory made: an interface has no run-time form to test.
import type { JavaLocale } from "../../../../../java/Locale.ts";
import type { XMLDocumentHandler } from "../XMLDocumentHandler.ts";
import type { XMLDTDContentModelHandler } from "../XMLDTDContentModelHandler.ts";
import type { XMLDTDHandler } from "../XMLDTDHandler.ts";
import type { XMLComponentManager } from "./XMLComponentManager.ts";
import type { XMLInputSource } from "./XMLInputSource.ts";

export interface XMLParserConfiguration extends XMLComponentManager {
  readonly $xmlParserConfiguration: true;
  parse$O(xMLInputSource: XMLInputSource | null): void;
  addRecognizedFeatures(stringArray: (string | null)[] | null): void;
  setFeature(string: string | null, bl: boolean): void;
  addRecognizedProperties(stringArray: (string | null)[] | null): void;
  setProperty(string: string | null, object: unknown): void;
  setDocumentHandler(xMLDocumentHandler: XMLDocumentHandler | null): void;
  setDTDHandler(xMLDTDHandler: XMLDTDHandler | null): void;
  setDTDContentModelHandler(xMLDTDContentModelHandler: XMLDTDContentModelHandler | null): void;
  setLocale(locale: JavaLocale | null): void;
}

export const isXMLParserConfiguration = (o: unknown): o is XMLParserConfiguration => typeof o === "object" && o !== null && (o as Partial<XMLParserConfiguration>).$xmlParserConfiguration === true;
