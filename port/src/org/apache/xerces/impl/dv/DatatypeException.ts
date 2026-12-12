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
// Translated from port/decompiled/cfr/xercesImpl/org/apache/xerces/impl/dv/DatatypeException.java (Vineflower's
// text is the same).
//
// @port java:org.apache.xerces.impl.dv.DatatypeException
//
// Whole: every member of the slice. The class extends java.lang.Exception, so it is a JavaException
// (runtime.ts; superclass Exception, package org.apache.xerces.impl.dv). The key is also the Throwable
// message (super(key)), but getMessage is overridden: it looks the key up in XMLSchemaMessages and formats it
// with the arguments, so Throwable.toString, which prints getMessage() (runtime.ts), prints the formatted
// message, and throws what getMessage throws. None of the DTD validators' keys (EmptyList, ENTITYNotUnparsed,
// IDInvalid, IDNotUnique, IDREFInvalid, NMTOKENInvalid) is in that bundle, so for theirs getMessage throws
// MissingResourceException, as on Java 8; XMLDTDValidator reads only getKey and getArgs.
//
// Two arms of the original are dead and exempted where they stand: ResourceBundle.getBundle never returns
// null (it returns the bundle or throws MissingResourceException), and getString never returns null (it
// returns the value or throws). The FormatFailed arm is live: MessageFormat.format throws what an
// argument's toString throws (call it with an argument whose toString throws, oracle/scenarios/xerces-dtd-dv.ts).
import { registerClass } from "../../../../../java/classes.ts";
import "../../../../../resources/bundles.ts";
import { messageFormat } from "../../../../../java/MessageFormat.ts";
import { getBundle } from "../../../../../java/properties.ts";
import { caught, JavaException, throwJava } from "../../../../../java/runtime.ts";

export class DatatypeException extends JavaException {
  static readonly $javaName: string = "org.apache.xerces.impl.dv.DatatypeException";

  // @port java:org.apache.xerces.impl.dv.DatatypeException#key:Ljava/lang/String;
  protected key: string | null = null;
  // @port java:org.apache.xerces.impl.dv.DatatypeException#args:[Ljava/lang/Object;
  protected args: unknown[] | null = null;

  /** super(message): Exception(String), for the class javaClass names. */
  protected constructor(javaClass: string, message: string | null) {
    super(javaClass, message);
  }

  // @port java:org.apache.xerces.impl.dv.DatatypeException#<init>(Ljava/lang/String;[Ljava/lang/Object;)V
  protected init$SAO(string: string | null, objectArray: unknown[] | null): void {
    // super(string) ran in the constructor, through new$SAO (or a subclass's new$).
    this.key = string;
    this.args = objectArray;
  }
  static new$SAO(string: string | null, objectArray: unknown[] | null): DatatypeException {
    const o = new DatatypeException("DatatypeException", string);
    o.init$SAO(string, objectArray);
    return o;
  }

  // @port java:org.apache.xerces.impl.dv.DatatypeException#getKey()Ljava/lang/String;
  getKey(): string | null {
    return this.key;
  }

  // @port java:org.apache.xerces.impl.dv.DatatypeException#getArgs()[Ljava/lang/Object;
  getArgs(): unknown[] | null {
    return this.args;
  }

  // @port java:org.apache.xerces.impl.dv.DatatypeException#getMessage()Ljava/lang/String;
  override getMessage(): string | null {
    const resourceBundle = getBundle("org.apache.xerces.impl.msg.XMLSchemaMessages");
    // Dead in the original: getBundle returns the bundle or throws MissingResourceException, never null.
    /* node:coverage ignore next */
    if (resourceBundle === null) { throwJava("MissingResourceException", "Property file not found!"); }
    let string = resourceBundle.getString(this.key);
    // Dead in the original: getString returns the value or throws MissingResourceException, never null.
    /* node:coverage ignore next */
    if (string === null) { string = resourceBundle.getString("BadMessageKey"); throwJava("MissingResourceException", string); }
    if (this.args !== null) {
      try {
        string = messageFormat(string, this.args);
      } catch ($e) {
        caught($e, "Exception");
        string = resourceBundle.getString("FormatFailed");
        string = string + " " + resourceBundle.getString(this.key);
      }
    }
    return string;
  }
}
registerClass(DatatypeException);
