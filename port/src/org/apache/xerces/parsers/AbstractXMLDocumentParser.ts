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
// Translated from port/decompiled/cfr/xercesImpl/org/apache/xerces/parsers/AbstractXMLDocumentParser.java, checked
// against Vineflower's text and the bytecode (javap -c -p).
//
// @port java:org.apache.xerces.parsers.AbstractXMLDocumentParser
//
// The 22 members the slice reaches (ledger/xerces-slice.json), of 51. Every other callback is overridden by
// AbstractSAXParser, which never calls super's, so no reached code runs this class's: they are abstract here,
// where the original has empty bodies (endDTD's clears fInDTD). A parser that needs one of those bodies translates it
// (the DOM parser, step 3). Not in the slice either: fDocumentSource with its getter and setter, which no
// configuration calls on the parser.
//
// The base of the parsers that take a document's events: the constructor makes the parser its configuration's
// document, DTD and content model handler. The events that mean nothing to SAX end here, in empty methods.
import { registerClass } from "../../../../java/classes.ts";
import { deref } from "../../../../java/runtime.ts";
import type { Augmentations } from "../xni/Augmentations.ts";
import type { QName } from "../xni/QName.ts";
import type { XMLAttributes } from "../xni/XMLAttributes.ts";
import type { XMLDocumentHandler } from "../xni/XMLDocumentHandler.ts";
import type { XMLDTDContentModelHandler } from "../xni/XMLDTDContentModelHandler.ts";
import type { XMLDTDHandler } from "../xni/XMLDTDHandler.ts";
import type { XMLLocator } from "../xni/XMLLocator.ts";
import type { XMLResourceIdentifier } from "../xni/XMLResourceIdentifier.ts";
import type { XMLString } from "../xni/XMLString.ts";
import type { XMLParserConfiguration } from "../xni/parser/XMLParserConfiguration.ts";
import { XMLParser } from "./XMLParser.ts";

export abstract class AbstractXMLDocumentParser extends XMLParser implements XMLDocumentHandler, XMLDTDHandler, XMLDTDContentModelHandler {
  static override readonly $javaName: string = "org.apache.xerces.parsers.AbstractXMLDocumentParser";

  // @port java:org.apache.xerces.parsers.AbstractXMLDocumentParser#fInDTD:Z
  protected fInDTD$$AbstractXMLDocumentParser: boolean = false;

  // @port java:org.apache.xerces.parsers.AbstractXMLDocumentParser#<init>(Lorg/apache/xerces/xni/parser/XMLParserConfiguration;)V
  protected override init$O(xMLParserConfiguration: XMLParserConfiguration | null): void {
    super.init$O(xMLParserConfiguration);
    xMLParserConfiguration!.setDocumentHandler(this);
    xMLParserConfiguration!.setDTDHandler(this);
    xMLParserConfiguration!.setDTDContentModelHandler(this);
  }

  // The callbacks AbstractSAXParser overrides (header).
  abstract startDocument(xMLLocator: XMLLocator | null, string: string | null, augmentations: Augmentations | null): void;
  abstract doctypeDecl(string: string | null, string2: string | null, string3: string | null, augmentations: Augmentations | null): void;
  abstract startPrefixMapping(string: string | null, string2: string | null, augmentations: Augmentations | null): void;
  abstract startElement(qName: QName | null, xMLAttributes: XMLAttributes | null, augmentations: Augmentations | null): void;
  abstract characters(xMLString: XMLString | null, augmentations: Augmentations | null): void;
  abstract ignorableWhitespace(xMLString: XMLString | null, augmentations: Augmentations | null): void;
  abstract endElement(qName: QName | null, augmentations: Augmentations | null): void;
  abstract endPrefixMapping(string: string | null, augmentations: Augmentations | null): void;
  abstract startCDATA(augmentations: Augmentations | null): void;
  abstract endCDATA(augmentations: Augmentations | null): void;
  abstract endDocument(augmentations: Augmentations | null): void;
  abstract startGeneralEntity(string: string | null, xMLResourceIdentifier: XMLResourceIdentifier | null, string2: string | null, augmentations: Augmentations | null): void;
  abstract endGeneralEntity(string: string | null, augmentations: Augmentations | null): void;
  abstract comment(xMLString: XMLString | null, augmentations: Augmentations | null): void;
  abstract processingInstruction(string: string | null, xMLString: XMLString | null, augmentations: Augmentations | null): void;
  abstract startExternalSubset(xMLResourceIdentifier: XMLResourceIdentifier | null, augmentations: Augmentations | null): void;
  abstract endExternalSubset(augmentations: Augmentations | null): void;
  abstract startParameterEntity(string: string | null, xMLResourceIdentifier: XMLResourceIdentifier | null, string2: string | null, augmentations: Augmentations | null): void;
  abstract endParameterEntity(string: string | null, augmentations: Augmentations | null): void;
  abstract elementDecl(string: string | null, string2: string | null, augmentations: Augmentations | null): void;
  abstract attributeDecl(
    string: string | null,
    string2: string | null,
    string3: string | null,
    stringArray: readonly (string | null)[] | null,
    string4: string | null,
    xMLString: XMLString | null,
    xMLString2: XMLString | null,
    augmentations: Augmentations | null,
  ): void;
  abstract internalEntityDecl(string: string | null, xMLString: XMLString | null, xMLString2: XMLString | null, augmentations: Augmentations | null): void;
  abstract externalEntityDecl(string: string | null, xMLResourceIdentifier: XMLResourceIdentifier | null, augmentations: Augmentations | null): void;
  abstract unparsedEntityDecl(string: string | null, xMLResourceIdentifier: XMLResourceIdentifier | null, string2: string | null, augmentations: Augmentations | null): void;
  abstract notationDecl(string: string | null, xMLResourceIdentifier: XMLResourceIdentifier | null, augmentations: Augmentations | null): void;
  abstract endDTD(augmentations: Augmentations | null): void;

  // @port java:org.apache.xerces.parsers.AbstractXMLDocumentParser#xmlDecl(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  xmlDecl(_string: string | null, _string2: string | null, _string3: string | null, _augmentations: Augmentations | null): void {}

  // @port java:org.apache.xerces.parsers.AbstractXMLDocumentParser#emptyElement(Lorg/apache/xerces/xni/QName;Lorg/apache/xerces/xni/XMLAttributes;Lorg/apache/xerces/xni/Augmentations;)V
  emptyElement(qName: QName | null, xMLAttributes: XMLAttributes | null, augmentations: Augmentations | null): void {
    this.startElement(qName, xMLAttributes, augmentations);
    this.endElement(qName, augmentations);
  }

  // @port java:org.apache.xerces.parsers.AbstractXMLDocumentParser#textDecl(Ljava/lang/String;Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  textDecl$SSO(_string: string | null, _string2: string | null, _augmentations: Augmentations | null): void {}

  // @port java:org.apache.xerces.parsers.AbstractXMLDocumentParser#startDTD(Lorg/apache/xerces/xni/XMLLocator;Lorg/apache/xerces/xni/Augmentations;)V
  startDTD(_xMLLocator: XMLLocator | null, _augmentations: Augmentations | null): void {
    this.fInDTD$$AbstractXMLDocumentParser = true;
  }

  // @port java:org.apache.xerces.parsers.AbstractXMLDocumentParser#ignoredCharacters(Lorg/apache/xerces/xni/XMLString;Lorg/apache/xerces/xni/Augmentations;)V
  ignoredCharacters(_xMLString: XMLString | null, _augmentations: Augmentations | null): void {}

  // @port java:org.apache.xerces.parsers.AbstractXMLDocumentParser#startAttlist(Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  startAttlist(_string: string | null, _augmentations: Augmentations | null): void {}

  // @port java:org.apache.xerces.parsers.AbstractXMLDocumentParser#endAttlist(Lorg/apache/xerces/xni/Augmentations;)V
  endAttlist(_augmentations: Augmentations | null): void {}

  // @port java:org.apache.xerces.parsers.AbstractXMLDocumentParser#startConditional(SLorg/apache/xerces/xni/Augmentations;)V
  startConditional(_s: number, _augmentations: Augmentations | null): void {}

  // @port java:org.apache.xerces.parsers.AbstractXMLDocumentParser#endConditional(Lorg/apache/xerces/xni/Augmentations;)V
  endConditional(_augmentations: Augmentations | null): void {}

  // @port java:org.apache.xerces.parsers.AbstractXMLDocumentParser#startContentModel(Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  startContentModel$SO(_string: string | null, _augmentations: Augmentations | null): void {}

  // @port java:org.apache.xerces.parsers.AbstractXMLDocumentParser#any(Lorg/apache/xerces/xni/Augmentations;)V
  any(_augmentations: Augmentations | null): void {}

  // @port java:org.apache.xerces.parsers.AbstractXMLDocumentParser#empty(Lorg/apache/xerces/xni/Augmentations;)V
  empty(_augmentations: Augmentations | null): void {}

  // @port java:org.apache.xerces.parsers.AbstractXMLDocumentParser#startGroup(Lorg/apache/xerces/xni/Augmentations;)V
  startGroup(_augmentations: Augmentations | null): void {}

  // @port java:org.apache.xerces.parsers.AbstractXMLDocumentParser#pcdata(Lorg/apache/xerces/xni/Augmentations;)V
  pcdata(_augmentations: Augmentations | null): void {}

  // @port java:org.apache.xerces.parsers.AbstractXMLDocumentParser#element(Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  element(_string: string | null, _augmentations: Augmentations | null): void {}

  // @port java:org.apache.xerces.parsers.AbstractXMLDocumentParser#separator(SLorg/apache/xerces/xni/Augmentations;)V
  separator(_s: number, _augmentations: Augmentations | null): void {}

  // @port java:org.apache.xerces.parsers.AbstractXMLDocumentParser#occurrence(SLorg/apache/xerces/xni/Augmentations;)V
  occurrence(_s: number, _augmentations: Augmentations | null): void {}

  // @port java:org.apache.xerces.parsers.AbstractXMLDocumentParser#endGroup(Lorg/apache/xerces/xni/Augmentations;)V
  endGroup(_augmentations: Augmentations | null): void {}

  // @port java:org.apache.xerces.parsers.AbstractXMLDocumentParser#endContentModel(Lorg/apache/xerces/xni/Augmentations;)V
  endContentModel$O(_augmentations: Augmentations | null): void {}

  // @port java:org.apache.xerces.parsers.AbstractXMLDocumentParser#reset()V
  protected override reset$(): void {
    super.reset$();
    this.fInDTD$$AbstractXMLDocumentParser = false;
  }
}

registerClass(AbstractXMLDocumentParser);
