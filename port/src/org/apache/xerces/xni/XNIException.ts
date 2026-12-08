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
// Translated from port/decompiled/cfr/xercesImpl/org/apache/xerces/xni/XNIException.java (Vineflower's text is the same).
//
// @port java:org.apache.xerces.xni.XNIException
//
// Every member the slice reaches: the three constructors, getException() and the field. The SAX parse runs
// only XNIException(String) and getException() (oracle/sax-touched.json); the (Exception) and (String,
// Exception) constructors came early, with XMLParseException's toString(), whose branch for a null message
// reads the exception they set (translation-conventions.md section 2, the members translated early).
//
// The class extends java.lang.RuntimeException, so it is a JavaException (runtime.ts) whose simple name the
// runtime's exception tables know (superclass RuntimeException, package org.apache.xerces.xni), as
// translation-conventions.md has it for a library exception class. Java passes the message to super(...)
// before the body runs, so the TypeScript constructor takes it, and the class name of the object being
// built, so that a subclass's instance prints and is caught as that subclass.
import { registerClass } from "../../../../java/classes.ts";
import { deref, JavaException } from "../../../../java/runtime.ts";

export class XNIException extends JavaException {
  static readonly $javaName: string = "org.apache.xerces.xni.XNIException";

  // @port java:org.apache.xerces.xni.XNIException#fException:Ljava/lang/Exception;
  private fException: JavaException | null = null;

  /** super(message): RuntimeException(String), for the class javaClass names. */
  protected constructor(javaClass: string, message: string | null) {
    super(javaClass, message);
  }

  // @port java:org.apache.xerces.xni.XNIException#<init>(Ljava/lang/String;)V
  protected init$S(_string: string | null): void {
    // super(string) ran in the constructor, through new$S (or a subclass's new$).
  }
  static new$S(string: string | null): XNIException {
    const o = new XNIException("XNIException", string);
    o.init$S(string);
    return o;
  }

  // @port java:org.apache.xerces.xni.XNIException#<init>(Ljava/lang/Exception;)V
  protected init$O(exception: JavaException | null): void {
    // super(exception.getMessage()) ran in the constructor, through new$O.
    this.fException = exception;
  }
  static new$O(exception: JavaException | null): XNIException {
    // The argument to super(...) is evaluated first: a null exception is a NullPointerException there.
    const o = new XNIException("XNIException", deref(exception).getMessage());
    o.init$O(exception);
    return o;
  }

  // @port java:org.apache.xerces.xni.XNIException#<init>(Ljava/lang/String;Ljava/lang/Exception;)V
  protected init$SO(_string: string | null, exception: JavaException | null): void {
    // super(string) ran in the constructor, through new$SO (or a subclass's new$).
    this.fException = exception;
  }
  static new$SO(string: string | null, exception: JavaException | null): XNIException {
    const o = new XNIException("XNIException", string);
    o.init$SO(string, exception);
    return o;
  }

  // @port java:org.apache.xerces.xni.XNIException#getException()Ljava/lang/Exception;
  getException(): JavaException | null {
    return this.fException;
  }
}
registerClass(XNIException);
