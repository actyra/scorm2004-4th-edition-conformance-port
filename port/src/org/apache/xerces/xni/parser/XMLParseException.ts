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
// Translated from port/decompiled/cfr/xercesImpl/org/apache/xerces/xni/parser/XMLParseException.java (Vineflower's text is the same).
//
// Split (translation-conventions.md section 2): the members the SAX parse runs (oracle/sax-touched.json),
// XMLParseException(XMLLocator, String), getPublicId(), getExpandedSystemId(), getLineNumber() and
// getColumnNumber(), with the six fields the constructor writes. Still to come, with a record of the whole CP
// test: the (XMLLocator, String, Exception) constructor, getLiteralSystemId(), getBaseSystemId() and
// toString().
//
// Its superclass is XNIException (runtime.ts: superclass XNIException, package org.apache.xerces.xni.parser).
// toString() is overridden in the original, so the inherited JavaException.toString() would print another
// text: until it is translated, toString() refuses with a plain Error instead of answering with that text.
import { registerClass } from "../../../../../java/classes.ts";
import { XNIException } from "../XNIException.ts";
import type { XMLLocator } from "../XMLLocator.ts";

export class XMLParseException extends XNIException {
  static override readonly $javaName: string = "org.apache.xerces.xni.parser.XMLParseException";

  // @port java:org.apache.xerces.xni.parser.XMLParseException#fPublicId:Ljava/lang/String;
  protected fPublicId: string | null = null;
  // @port java:org.apache.xerces.xni.parser.XMLParseException#fLiteralSystemId:Ljava/lang/String;
  protected fLiteralSystemId: string | null = null;
  // @port java:org.apache.xerces.xni.parser.XMLParseException#fExpandedSystemId:Ljava/lang/String;
  protected fExpandedSystemId: string | null = null;
  // @port java:org.apache.xerces.xni.parser.XMLParseException#fBaseSystemId:Ljava/lang/String;
  protected fBaseSystemId: string | null = null;
  // @port java:org.apache.xerces.xni.parser.XMLParseException#fLineNumber:I
  protected fLineNumber: number = -1;
  // @port java:org.apache.xerces.xni.parser.XMLParseException#fColumnNumber:I
  protected fColumnNumber: number = -1;

  /** super(message), for the class javaClass names. */
  protected constructor(javaClass: string, message: string | null) {
    super(javaClass, message);
  }

  // @port java:org.apache.xerces.xni.parser.XMLParseException#<init>(Lorg/apache/xerces/xni/XMLLocator;Ljava/lang/String;)V
  protected init$OS(xMLLocator: XMLLocator | null, string: string | null): void {
    this.init$S(string);
    // fLineNumber = -1 and fColumnNumber = -1 ran as the field initializers above.
    if (xMLLocator !== null) {
      this.fPublicId = xMLLocator.getPublicId();
      this.fLiteralSystemId = xMLLocator.getLiteralSystemId();
      this.fExpandedSystemId = xMLLocator.getExpandedSystemId();
      this.fBaseSystemId = xMLLocator.getBaseSystemId();
      this.fLineNumber = xMLLocator.getLineNumber();
      this.fColumnNumber = xMLLocator.getColumnNumber();
    }
  }
  static new$OS(xMLLocator: XMLLocator | null, string: string | null): XMLParseException {
    const o = new XMLParseException("XMLParseException", string);
    o.init$OS(xMLLocator, string);
    return o;
  }

  // @port java:org.apache.xerces.xni.parser.XMLParseException#getPublicId()Ljava/lang/String;
  getPublicId(): string | null {
    return this.fPublicId;
  }

  // @port java:org.apache.xerces.xni.parser.XMLParseException#getExpandedSystemId()Ljava/lang/String;
  getExpandedSystemId(): string | null {
    return this.fExpandedSystemId;
  }

  // @port java:org.apache.xerces.xni.parser.XMLParseException#getLineNumber()I
  getLineNumber(): number {
    return this.fLineNumber;
  }

  // @port java:org.apache.xerces.xni.parser.XMLParseException#getColumnNumber()I
  getColumnNumber(): number {
    return this.fColumnNumber;
  }

  /** Not translated yet (above): refused, so no caller gets Throwable's text in place of the override's. */
  override toString(): string {
    throw new Error("XMLParseException.toString() is not translated yet (a split class: docs/design/cp-xml.md)");
  }
}
registerClass(XMLParseException);
