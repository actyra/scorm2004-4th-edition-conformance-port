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
// Translated from port/decompiled/vineflower/xercesImpl/org/apache/xerces/util/DOMErrorHandlerWrapper.java.
//
// @port java:org.apache.xerces.util.DOMErrorHandlerWrapper
//
import { registerClass } from "../../../../java/classes.ts";
import { JavaPrintWriter } from "../../../../java/PrintWriter.ts";
import type { W3CNode } from "../../../../java/dom.ts";
import { javaSubstring } from "../../../../java/runtime.ts";
import { System } from "../../../../java/system.ts";
import { DOMErrorImpl } from "../dom/DOMErrorImpl.ts";
import type { DOMError } from "../dom3/DOMError.ts";
import type { DOMErrorHandler } from "../dom3/DOMErrorHandler.ts";
import type { XMLErrorHandler } from "../xni/parser/XMLErrorHandler.ts";
import type { XMLParseException } from "../xni/parser/XMLParseException.ts";

export class DOMErrorHandlerWrapper implements XMLErrorHandler, DOMErrorHandler {
  static readonly $javaName: string = "org.apache.xerces.util.DOMErrorHandlerWrapper";
  readonly $xmlErrorHandler = true as const;

  // @port java:org.apache.xerces.util.DOMErrorHandlerWrapper#fDomErrorHandler:Lorg/apache/xerces/dom3/DOMErrorHandler;
  protected fDomErrorHandler: DOMErrorHandler | null = null;
  // @port java:org.apache.xerces.util.DOMErrorHandlerWrapper#eStatus:Z
  eStatus: boolean = false;
  // @port java:org.apache.xerces.util.DOMErrorHandlerWrapper#fOut:Ljava/io/PrintWriter;
  protected fOut$$DOMErrorHandlerWrapper: JavaPrintWriter | null = null;
  // @port java:org.apache.xerces.util.DOMErrorHandlerWrapper#fCurrentNode:Lorg/w3c/dom/Node;
  fCurrentNode: W3CNode | null = null;
  // @port java:org.apache.xerces.util.DOMErrorHandlerWrapper#fDOMError:Lorg/apache/xerces/dom/DOMErrorImpl;
  protected fDOMError: DOMErrorImpl | null = null;

  // @port java:org.apache.xerces.util.DOMErrorHandlerWrapper#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
    this.eStatus = true;
    this.fDOMError = DOMErrorImpl.new$();
    this.fOut$$DOMErrorHandlerWrapper = JavaPrintWriter.new$OutputStream(System.err);
  }
  static new$(): DOMErrorHandlerWrapper {
    const o = new DOMErrorHandlerWrapper();
    o.init$();
    return o;
  }

  // @port java:org.apache.xerces.util.DOMErrorHandlerWrapper#warning(Ljava/lang/String;Ljava/lang/String;Lorg/apache/xerces/xni/parser/XMLParseException;)V
  warning(var1: string | null, var2: string | null, var3: XMLParseException | null): void {
    this.fDOMError!.fSeverity = 0;
    this.fDOMError!.fException = var3;
    this.fDOMError!.fMessage = var3!.getMessage();
    const var4 = this.fDOMError!.fLocator;
    if (var4 !== null) {
      var4!.fColumnNumber = var3!.getColumnNumber();
      var4!.fLineNumber = var3!.getLineNumber();
      var4!.fUri = var3!.getExpandedSystemId();
      var4!.fErrorNode = this.fCurrentNode;
    }
    this.fDomErrorHandler!.handleError(this.fDOMError);
  }

  // @port java:org.apache.xerces.util.DOMErrorHandlerWrapper#error(Ljava/lang/String;Ljava/lang/String;Lorg/apache/xerces/xni/parser/XMLParseException;)V
  error(var1: string | null, var2: string | null, var3: XMLParseException | null): void {
    this.fDOMError!.fSeverity = 1;
    this.fDOMError!.fException = var3;
    this.fDOMError!.fMessage = var3!.getMessage();
    const var4 = this.fDOMError!.fLocator;
    if (var4 !== null) {
      var4!.fColumnNumber = var3!.getColumnNumber();
      var4!.fLineNumber = var3!.getLineNumber();
      var4!.fUri = var3!.getExpandedSystemId();
      var4!.fErrorNode = this.fCurrentNode;
    }
    this.fDomErrorHandler!.handleError(this.fDOMError);
  }

  // @port java:org.apache.xerces.util.DOMErrorHandlerWrapper#fatalError(Ljava/lang/String;Ljava/lang/String;Lorg/apache/xerces/xni/parser/XMLParseException;)V
  fatalError(var1: string | null, var2: string | null, var3: XMLParseException | null): void {
    this.fDOMError!.fSeverity = 2;
    this.fDOMError!.fException = var3;
    this.fDOMError!.fMessage = var3!.getMessage();
    const var4 = this.fDOMError!.fLocator;
    if (var4 !== null) {
      var4!.fColumnNumber = var3!.getColumnNumber();
      var4!.fLineNumber = var3!.getLineNumber();
      var4!.fUri = var3!.getExpandedSystemId();
      var4!.fErrorNode = this.fCurrentNode;
    }
    this.fDomErrorHandler!.handleError(this.fDOMError);
  }

  // @port java:org.apache.xerces.util.DOMErrorHandlerWrapper#handleError(Lorg/apache/xerces/dom3/DOMError;)Z
  handleError(var1: DOMError | null): boolean {
    this.printError$O(var1);
    return this.eStatus;
  }

  // @port java:org.apache.xerces.util.DOMErrorHandlerWrapper#printError(Lorg/apache/xerces/dom3/DOMError;)V
  private printError$O(var1: DOMError | null): void {
    const var2 = var1!.getSeverity();
    this.fOut$$DOMErrorHandlerWrapper!.print$S("[");
    if (var2 === 0) {
      this.fOut$$DOMErrorHandlerWrapper!.print$S("Warning");
    } else if (var2 === 1) {
      this.fOut$$DOMErrorHandlerWrapper!.print$S("Error");
    } else {
      this.fOut$$DOMErrorHandlerWrapper!.print$S("FatalError");
      this.eStatus = false;
    }
    this.fOut$$DOMErrorHandlerWrapper!.print$S("] ");
    const var3 = var1!.getLocation();
    if (var3 !== null) {
      this.fOut$$DOMErrorHandlerWrapper!.print$I(var3!.getLineNumber());
      this.fOut$$DOMErrorHandlerWrapper!.print$S(":");
      this.fOut$$DOMErrorHandlerWrapper!.print$I(var3!.getColumnNumber());
      this.fOut$$DOMErrorHandlerWrapper!.print$S(":");
      this.fOut$$DOMErrorHandlerWrapper!.print$I(var3!.getOffset());
      const var4 = var3!.getErrorNode();
      if (var4 !== null) {
        this.fOut$$DOMErrorHandlerWrapper!.print$S("[");
        this.fOut$$DOMErrorHandlerWrapper!.print$S(var4!.getNodeName());
        this.fOut$$DOMErrorHandlerWrapper!.print$S("]");
      }
      let var5: string | null = var3!.getUri();
      if (var5 !== null) {
        const var6 = var5!.lastIndexOf("/");
        if (var6 !== -1) {
          var5 = javaSubstring(var5!, var6 + 1);
        }
        this.fOut$$DOMErrorHandlerWrapper!.print$S(": ");
        this.fOut$$DOMErrorHandlerWrapper!.print$S(var5);
      }
    }
    this.fOut$$DOMErrorHandlerWrapper!.print$S(":");
    this.fOut$$DOMErrorHandlerWrapper!.print$S(var1!.getMessage());
    this.fOut$$DOMErrorHandlerWrapper!.println();
    this.fOut$$DOMErrorHandlerWrapper!.flush();
  }
}

registerClass(DOMErrorHandlerWrapper);
