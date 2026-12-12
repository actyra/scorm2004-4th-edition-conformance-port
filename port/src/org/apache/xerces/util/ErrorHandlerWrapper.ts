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
// Translated from port/decompiled/vineflower/xercesImpl/org/apache/xerces/util/ErrorHandlerWrapper.java and
// ErrorHandlerWrapper$1.java, checked against CFR's text and the bytecode (javap -c -p).
//
// @port java:org.apache.xerces.util.ErrorHandlerWrapper
//
// Whole: every member the slice reaches (ledger/xerces-slice.json), the (ErrorHandler) constructor,
// setErrorHandler, the three reports, the three static conversions and fErrorHandler. Not in the slice, so not
// translated: the no-argument constructor and getErrorHandler, which no reached code calls.
//
// The XNI error handler that hands each report to a SAX ErrorHandler: the XMLParseException becomes a
// SAXParseException with the same message, public id, expanded system id, line, column and wrapped exception.
// What the SAX handler throws comes back as XNI: a SAXParseException as an XMLParseException over a locator of
// its ids and position (ErrorHandlerWrapper$1), any other SAXException as an XNIException of its message and
// wrapped exception. The try of each report covers the read of fErrorHandler too, but a null handler's
// NullPointerException is neither, so it passes through (recorded). Each catch is the exception table's two
// entries in order, SAXParseException then SAXException.
//
// Kept as the original has them: ErrorHandlerWrapper$1 has no literal or base system id (null), so the
// XMLParseException made from a SAXParseException has only its expanded system id.
import { registerClass } from "../../../../java/classes.ts";
import { caught, deref, isJava } from "../../../../java/runtime.ts";
import { JavaSAXParseException, type JavaErrorHandler, type JavaSAXException } from "../../../../java/sax.ts";
import { XNIException } from "../xni/XNIException.ts";
import type { XMLLocator } from "../xni/XMLLocator.ts";
import type { XMLErrorHandler } from "../xni/parser/XMLErrorHandler.ts";
import { XMLParseException } from "../xni/parser/XMLParseException.ts";

export class ErrorHandlerWrapper implements XMLErrorHandler {
  static readonly $javaName: string = "org.apache.xerces.util.ErrorHandlerWrapper";
  readonly $xmlErrorHandler = true as const;

  // @port java:org.apache.xerces.util.ErrorHandlerWrapper#fErrorHandler:Lorg/xml/sax/ErrorHandler;
  protected fErrorHandler: JavaErrorHandler | null = null;

  // @port java:org.apache.xerces.util.ErrorHandlerWrapper#<init>(Lorg/xml/sax/ErrorHandler;)V
  protected init$O(errorHandler: JavaErrorHandler | null): void {
    // super(): java.lang.Object
    this.setErrorHandler$ErrorHandler(errorHandler);
  }
  static new$O(errorHandler: JavaErrorHandler | null): ErrorHandlerWrapper {
    const o = new ErrorHandlerWrapper();
    o.init$O(errorHandler);
    return o;
  }

  // @port java:org.apache.xerces.util.ErrorHandlerWrapper#setErrorHandler(Lorg/xml/sax/ErrorHandler;)V
  setErrorHandler$ErrorHandler(errorHandler: JavaErrorHandler | null): void {
    this.fErrorHandler = errorHandler;
  }

  // @port java:org.apache.xerces.util.ErrorHandlerWrapper#warning(Ljava/lang/String;Ljava/lang/String;Lorg/apache/xerces/xni/parser/XMLParseException;)V
  warning(_string: string | null, _string2: string | null, xMLParseException: XMLParseException | null): void {
    const sAXParseException = ErrorHandlerWrapper.createSAXParseException(xMLParseException);
    try {
      deref(this.fErrorHandler).warning(sAXParseException);
    } catch (e) {
      if (isJava(e, "SAXParseException")) throw ErrorHandlerWrapper.createXMLParseException(e as JavaSAXParseException);
      const sAXException = caught(e, "SAXException");
      throw ErrorHandlerWrapper.createXNIException(sAXException as JavaSAXException);
    }
  }

  // @port java:org.apache.xerces.util.ErrorHandlerWrapper#error(Ljava/lang/String;Ljava/lang/String;Lorg/apache/xerces/xni/parser/XMLParseException;)V
  error(_string: string | null, _string2: string | null, xMLParseException: XMLParseException | null): void {
    const sAXParseException = ErrorHandlerWrapper.createSAXParseException(xMLParseException);
    try {
      deref(this.fErrorHandler).error(sAXParseException);
    } catch (e) {
      if (isJava(e, "SAXParseException")) throw ErrorHandlerWrapper.createXMLParseException(e as JavaSAXParseException);
      const sAXException = caught(e, "SAXException");
      throw ErrorHandlerWrapper.createXNIException(sAXException as JavaSAXException);
    }
  }

  // @port java:org.apache.xerces.util.ErrorHandlerWrapper#fatalError(Ljava/lang/String;Ljava/lang/String;Lorg/apache/xerces/xni/parser/XMLParseException;)V
  fatalError(_string: string | null, _string2: string | null, xMLParseException: XMLParseException | null): void {
    const sAXParseException = ErrorHandlerWrapper.createSAXParseException(xMLParseException);
    try {
      deref(this.fErrorHandler).fatalError(sAXParseException);
    } catch (e) {
      if (isJava(e, "SAXParseException")) throw ErrorHandlerWrapper.createXMLParseException(e as JavaSAXParseException);
      const sAXException = caught(e, "SAXException");
      throw ErrorHandlerWrapper.createXNIException(sAXException as JavaSAXException);
    }
  }

  // @port java:org.apache.xerces.util.ErrorHandlerWrapper#createSAXParseException(Lorg/apache/xerces/xni/parser/XMLParseException;)Lorg/xml/sax/SAXParseException;
  protected static createSAXParseException(xMLParseException: XMLParseException | null): JavaSAXParseException {
    return JavaSAXParseException.new$SSSIIO(
      deref(xMLParseException).getMessage(),
      xMLParseException!.getPublicId(),
      xMLParseException!.getExpandedSystemId(),
      xMLParseException!.getLineNumber(),
      xMLParseException!.getColumnNumber(),
      xMLParseException!.getException(),
    );
  }

  // @port java:org.apache.xerces.util.ErrorHandlerWrapper#createXMLParseException(Lorg/xml/sax/SAXParseException;)Lorg/apache/xerces/xni/parser/XMLParseException;
  protected static createXMLParseException(sAXParseException: JavaSAXParseException | null): XMLParseException {
    const string = deref(sAXParseException).getPublicId();
    const string2 = sAXParseException!.getSystemId();
    const n = sAXParseException!.getLineNumber();
    const n2 = sAXParseException!.getColumnNumber();
    const errorHandlerWrapper$1 = ErrorHandlerWrapper$1.new$SSII(string, string2, n2, n);
    return XMLParseException.new$OSO(errorHandlerWrapper$1, sAXParseException!.getMessage(), sAXParseException!.getException());
  }

  // @port java:org.apache.xerces.util.ErrorHandlerWrapper#createXNIException(Lorg/xml/sax/SAXException;)Lorg/apache/xerces/xni/XNIException;
  protected static createXNIException(sAXException: JavaSAXException | null): XNIException {
    return XNIException.new$SO(deref(sAXException).getMessage(), sAXException!.getException());
  }
}

// @port java:org.apache.xerces.util.ErrorHandlerWrapper$1
// The anonymous XMLLocator createXMLParseException makes: the SAXParseException's public id, system id (as
// the expanded one), column and line, captured as final fields; no literal or base system id.
export class ErrorHandlerWrapper$1 implements XMLLocator {
  static readonly $javaName: string = "org.apache.xerces.util.ErrorHandlerWrapper$1";

  // @port java:org.apache.xerces.util.ErrorHandlerWrapper$1#val$fPublicId:Ljava/lang/String;
  private val$fPublicId: string | null = null;
  // @port java:org.apache.xerces.util.ErrorHandlerWrapper$1#val$fExpandedSystemId:Ljava/lang/String;
  private val$fExpandedSystemId: string | null = null;
  // @port java:org.apache.xerces.util.ErrorHandlerWrapper$1#val$fColumnNumber:I
  private val$fColumnNumber: number = 0;
  // @port java:org.apache.xerces.util.ErrorHandlerWrapper$1#val$fLineNumber:I
  private val$fLineNumber: number = 0;

  // @port java:org.apache.xerces.util.ErrorHandlerWrapper$1#<init>(Ljava/lang/String;Ljava/lang/String;II)V
  protected init$SSII(string: string | null, string2: string | null, n: number, n2: number): void {
    this.val$fPublicId = string;
    this.val$fExpandedSystemId = string2;
    this.val$fColumnNumber = n;
    this.val$fLineNumber = n2;
    // super(): java.lang.Object
  }
  static new$SSII(string: string | null, string2: string | null, n: number, n2: number): ErrorHandlerWrapper$1 {
    const o = new ErrorHandlerWrapper$1();
    o.init$SSII(string, string2, n, n2);
    return o;
  }

  // @port java:org.apache.xerces.util.ErrorHandlerWrapper$1#getPublicId()Ljava/lang/String;
  getPublicId(): string | null {
    return this.val$fPublicId;
  }

  // @port java:org.apache.xerces.util.ErrorHandlerWrapper$1#getExpandedSystemId()Ljava/lang/String;
  getExpandedSystemId(): string | null {
    return this.val$fExpandedSystemId;
  }

  // @port java:org.apache.xerces.util.ErrorHandlerWrapper$1#getBaseSystemId()Ljava/lang/String;
  getBaseSystemId(): string | null {
    return null;
  }

  // @port java:org.apache.xerces.util.ErrorHandlerWrapper$1#getLiteralSystemId()Ljava/lang/String;
  getLiteralSystemId(): string | null {
    return null;
  }

  // @port java:org.apache.xerces.util.ErrorHandlerWrapper$1#getColumnNumber()I
  getColumnNumber(): number {
    return this.val$fColumnNumber;
  }

  // @port java:org.apache.xerces.util.ErrorHandlerWrapper$1#getLineNumber()I
  getLineNumber(): number {
    return this.val$fLineNumber;
  }
}

registerClass(ErrorHandlerWrapper);
registerClass(ErrorHandlerWrapper$1);
