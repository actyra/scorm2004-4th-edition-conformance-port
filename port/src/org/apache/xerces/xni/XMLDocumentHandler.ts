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
// Translated from port/decompiled/cfr/xercesImpl/org/apache/xerces/xni/XMLDocumentHandler.java (Vineflower's
// text is the same).
//
// @port java:org.apache.xerces.xni.XMLDocumentHandler
//
// A Java interface (javap: twenty public abstract methods), so a TypeScript interface with no run-time form.
// The slice lists no member of its own (ledger/xerces-slice.json): the unit tag accounts for the unit, and the
// signatures type its implementers and callers. getDocumentSource() is left out: no reached code calls it, and
// its implementers' copies are outside the slice (XMLDTDValidator's among them), so nothing would implement
// it. setDocumentSource is left out too: the configurations call it only on the validators and the namespace
// binder, through those classes' types, and AbstractXMLDocumentParser's copy is outside the slice. textDecl is textDecl$SSO, as in XMLDTDHandler (ledger/ts-names.json), so one class can implement both.
import type { Augmentations } from "./Augmentations.ts";
import type { QName } from "./QName.ts";
import type { XMLAttributes } from "./XMLAttributes.ts";
import type { XMLLocator } from "./XMLLocator.ts";
import type { XMLResourceIdentifier } from "./XMLResourceIdentifier.ts";
import type { XMLString } from "./XMLString.ts";

export interface XMLDocumentHandler {
  startDocument(xMLLocator: XMLLocator | null, string: string | null, augmentations: Augmentations | null): void;
  xmlDecl(string: string | null, string2: string | null, string3: string | null, augmentations: Augmentations | null): void;
  doctypeDecl(string: string | null, string2: string | null, string3: string | null, augmentations: Augmentations | null): void;
  comment(xMLString: XMLString | null, augmentations: Augmentations | null): void;
  processingInstruction(string: string | null, xMLString: XMLString | null, augmentations: Augmentations | null): void;
  startPrefixMapping(string: string | null, string2: string | null, augmentations: Augmentations | null): void;
  startElement(qName: QName | null, xMLAttributes: XMLAttributes | null, augmentations: Augmentations | null): void;
  emptyElement(qName: QName | null, xMLAttributes: XMLAttributes | null, augmentations: Augmentations | null): void;
  startGeneralEntity(string: string | null, xMLResourceIdentifier: XMLResourceIdentifier | null, string2: string | null, augmentations: Augmentations | null): void;
  textDecl$SSO(string: string | null, string2: string | null, augmentations: Augmentations | null): void;
  endGeneralEntity(string: string | null, augmentations: Augmentations | null): void;
  characters(xMLString: XMLString | null, augmentations: Augmentations | null): void;
  ignorableWhitespace(xMLString: XMLString | null, augmentations: Augmentations | null): void;
  endElement(qName: QName | null, augmentations: Augmentations | null): void;
  endPrefixMapping(string: string | null, augmentations: Augmentations | null): void;
  startCDATA(augmentations: Augmentations | null): void;
  endCDATA(augmentations: Augmentations | null): void;
  endDocument(augmentations: Augmentations | null): void;
}
