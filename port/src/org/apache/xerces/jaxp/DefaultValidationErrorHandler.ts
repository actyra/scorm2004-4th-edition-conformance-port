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
// Translated from port/decompiled/cfr/xercesImpl/org/apache/xerces/jaxp/DefaultValidationErrorHandler.java, checked
// against Vineflower's text and the bytecode (javap -c -p).
//
// @port java:org.apache.xerces.jaxp.DefaultValidationErrorHandler
//
// Whole: every member of the class. The ErrorHandler of a validating SAX parser until its user sets one: it prints
// the first 10 errors to System.err, after a notice, and drops the rest. A fatal error is DefaultHandler's, thrown;
// a warning is DefaultHandler's, dropped. The suite's SAX parses do not validate, so none makes one.
import { registerClass } from "../../../../java/classes.ts";
import { deref } from "../../../../java/runtime.ts";
import { DefaultHandler, type JavaSAXParseException } from "../../../../java/sax.ts";
import { System } from "../../../../java/system.ts";

export class DefaultValidationErrorHandler extends DefaultHandler {
  static override readonly $javaName: string = "org.apache.xerces.jaxp.DefaultValidationErrorHandler";

  // @port java:org.apache.xerces.jaxp.DefaultValidationErrorHandler#ERROR_COUNT_LIMIT:I
  private static ERROR_COUNT_LIMIT = 0;
  // @port java:org.apache.xerces.jaxp.DefaultValidationErrorHandler#errorCount:I
  private errorCount = 0;

  // @port java:org.apache.xerces.jaxp.DefaultValidationErrorHandler#<init>()V
  private init$(): void {
    // super(): org.xml.sax.helpers.DefaultHandler
    this.errorCount = 0;
  }
  static override new$(): DefaultValidationErrorHandler {
    const o = new DefaultValidationErrorHandler();
    o.init$();
    return o;
  }

  // @port java:org.apache.xerces.jaxp.DefaultValidationErrorHandler#error(Lorg/xml/sax/SAXParseException;)V
  override error(sAXParseException: JavaSAXParseException | null): void {
    if (this.errorCount >= DefaultValidationErrorHandler.ERROR_COUNT_LIMIT) {
      return;
    }
    if (this.errorCount === 0) {
      System.err.println("Warning: validation was turned on but an org.xml.sax.ErrorHandler was not");
      System.err.println("set, which is probably not what is desired.  Parser will use a default");
      System.err.println("ErrorHandler to print the first " + DefaultValidationErrorHandler.ERROR_COUNT_LIMIT + " errors.  Please call");
      System.err.println("the 'setErrorHandler' method to fix this.");
    }
    let string = deref(sAXParseException).getSystemId();
    if (string === null) {
      string = "null";
    }
    const string2 = "Error: URI=" + string + " Line=" + sAXParseException!.getLineNumber() + ": " + sAXParseException!.getMessage();
    System.err.println(string2);
    ++this.errorCount;
  }

  // @port java:org.apache.xerces.jaxp.DefaultValidationErrorHandler#<clinit>()V
  static $clinit(): void {
    DefaultValidationErrorHandler.ERROR_COUNT_LIMIT = 10;
  }
  static {
    DefaultValidationErrorHandler.$clinit();
  }
}

registerClass(DefaultValidationErrorHandler);
