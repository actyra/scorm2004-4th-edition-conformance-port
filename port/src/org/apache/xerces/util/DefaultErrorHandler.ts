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
// Translated from port/decompiled/cfr/xercesImpl/org/apache/xerces/util/DefaultErrorHandler.java (Vineflower's text is the same).
//
// @port java:org.apache.xerces.util.DefaultErrorHandler
//
// Every member the slice reaches: both constructors, warning, error, fatalError, printError and fOut. The SAX
// parse runs none of them (oracle/sax-touched.json): the parse sets an error handler, and XMLErrorReporter
// falls back to this class only when none is set. That fallback is in the original, and the record of the
// whole CP test loads the class (oracle/xerces-loaded.json), so it is translated with XMLErrorReporter's
// branch rather than exempted (translation-conventions.md section 2, the members translated early).
//
// It prints to System.err through a PrintWriter (src/java/PrintWriter.ts), which the call oracle records
// for a scenario with "err": true (oracle/call-oracle.js header). The PrintWriter is made once, by the
// constructor, over the System.err of that moment. <init>(PrintWriter) is reached only through this(...), so
// it has init$O and no new$O factory.
import { System } from "../../../../java/system.ts";
import { JavaPrintWriter } from "../../../../java/PrintWriter.ts";
import { javaSubstring } from "../../../../java/runtime.ts";
import { registerClass } from "../../../../java/classes.ts";
import type { XMLErrorHandler } from "../xni/parser/XMLErrorHandler.ts";
import type { XMLParseException } from "../xni/parser/XMLParseException.ts";

export class DefaultErrorHandler implements XMLErrorHandler {
  static readonly $javaName: string = "org.apache.xerces.util.DefaultErrorHandler";
  readonly $xmlErrorHandler = true as const;

  // @port java:org.apache.xerces.util.DefaultErrorHandler#fOut:Ljava/io/PrintWriter;
  protected fOut$$DefaultErrorHandler: JavaPrintWriter | null = null;

  // @port java:org.apache.xerces.util.DefaultErrorHandler#<init>()V
  protected init$(): void {
    this.init$O(JavaPrintWriter.new$OutputStream(System.err));
  }
  static new$(): DefaultErrorHandler {
    const o = new DefaultErrorHandler();
    o.init$();
    return o;
  }

  // @port java:org.apache.xerces.util.DefaultErrorHandler#<init>(Ljava/io/PrintWriter;)V
  protected init$O(printWriter: JavaPrintWriter | null): void {
    // super(): java.lang.Object
    this.fOut$$DefaultErrorHandler = printWriter;
  }

  // @port java:org.apache.xerces.util.DefaultErrorHandler#warning(Ljava/lang/String;Ljava/lang/String;Lorg/apache/xerces/xni/parser/XMLParseException;)V
  warning(_string: string | null, _string2: string | null, xMLParseException: XMLParseException | null): void {
    this.printError$SO("Warning", xMLParseException);
  }

  // @port java:org.apache.xerces.util.DefaultErrorHandler#error(Ljava/lang/String;Ljava/lang/String;Lorg/apache/xerces/xni/parser/XMLParseException;)V
  error(_string: string | null, _string2: string | null, xMLParseException: XMLParseException | null): void {
    this.printError$SO("Error", xMLParseException);
  }

  // @port java:org.apache.xerces.util.DefaultErrorHandler#fatalError(Ljava/lang/String;Ljava/lang/String;Lorg/apache/xerces/xni/parser/XMLParseException;)V
  fatalError(_string: string | null, _string2: string | null, xMLParseException: XMLParseException | null): void {
    this.printError$SO("Fatal Error", xMLParseException);
    // printError has read the exception, so it is not null here.
    throw xMLParseException!;
  }

  // @port java:org.apache.xerces.util.DefaultErrorHandler#printError(Ljava/lang/String;Lorg/apache/xerces/xni/parser/XMLParseException;)V
  private printError$SO(string: string | null, xMLParseException: XMLParseException | null): void {
    this.fOut$$DefaultErrorHandler!.print$S("[");
    this.fOut$$DefaultErrorHandler!.print$S(string);
    this.fOut$$DefaultErrorHandler!.print$S("] ");
    let string2 = xMLParseException!.getExpandedSystemId();
    if (string2 !== null) {
      const n = string2.lastIndexOf("/");
      if (n !== -1) {
        string2 = javaSubstring(string2, n + 1);
      }
      this.fOut$$DefaultErrorHandler!.print$S(string2);
    }
    this.fOut$$DefaultErrorHandler!.print$C(":".charCodeAt(0));
    this.fOut$$DefaultErrorHandler!.print$I(xMLParseException!.getLineNumber());
    this.fOut$$DefaultErrorHandler!.print$C(":".charCodeAt(0));
    this.fOut$$DefaultErrorHandler!.print$I(xMLParseException!.getColumnNumber());
    this.fOut$$DefaultErrorHandler!.print$S(": ");
    this.fOut$$DefaultErrorHandler!.print$S(xMLParseException!.getMessage());
    this.fOut$$DefaultErrorHandler!.println();
    this.fOut$$DefaultErrorHandler!.flush();
  }
}
registerClass(DefaultErrorHandler);
