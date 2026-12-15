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
// Translated from port/decompiled/vineflower/xercesImpl/org/apache/xerces/dom/DOMMessageFormatter.java.
//
// @port java:org.apache.xerces.dom.DOMMessageFormatter
//
import { registerClass } from "../../../../java/classes.ts";
import { messageFormat } from "../../../../java/MessageFormat.ts";
import { getBundle, type PropertyResourceBundle } from "../../../../java/properties.ts";
import { caught, deref, throwJava } from "../../../../java/runtime.ts";
import "../../../../resources/bundles.ts";

export class DOMMessageFormatter {
  static readonly $javaName: string = "org.apache.xerces.dom.DOMMessageFormatter";

  // @port java:org.apache.xerces.dom.DOMMessageFormatter#formatMessage(Ljava/lang/String;Ljava/lang/String;[Ljava/lang/Object;)Ljava/lang/String;
  static formatMessage(var0: string | null, var1: string | null, var2: unknown[] | null): string | null {
    let var3: PropertyResourceBundle | null = null;
    if (deref(var0) === "http://www.w3.org/dom/DOMTR") {
      var3 = getBundle("org.apache.xerces.impl.msg.DOMMessages");
    } else {
      if (!(deref(var0) === "http://apache.org/xml/serializer")) {
        throwJava("MissingResourceException", "Unknown domain" + var0); // and the class name null and the key var1, which nothing reads
      }
      var3 = getBundle("org.apache.xerces.impl.msg.XMLSerializerMessages");
    }
    // Dead in the original: ResourceBundle.getBundle throws instead of returning null.
    /* node:coverage ignore next */
    if (var3 === null) { throwJava("MissingResourceException", "Property file not found!"); } else {
      let var4: string | null = var1 + ": " + var3!.getString(var1);
      if (var2 !== null) {
        try {
          var4 = messageFormat(var4, var2);
        } catch ($e) {
          caught($e, "Exception");
          var4 = var3!.getString("FormatFailed");
          var4 = var4 + " " + var3!.getString(var1);
        }
      }
      // Dead in the original: a concatenation, or MessageFormat.format's result, is never null.
      /* node:coverage ignore next */
      if (var4 === null) { throwJava("MissingResourceException", var3!.getString("BadMessageKey")); } else {
        return var4;
      }
    }
  }
}

registerClass(DOMMessageFormatter);
