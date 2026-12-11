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
// Translated from port/decompiled/cfr/xercesImpl/org/apache/xerces/impl/msg/XMLMessageFormatter.java
// (Vineflower's text is the same).
//
// Every member the slice reaches: the constructor and formatMessage, with the two fields. The class
// implements org.apache.xerces.util.MessageFormatter, the type XMLErrorReporter holds formatters by.
//
// fLocale is compared by reference (`locale != this.fLocale`), as Java's Locale is an object: an equal but
// distinct Locale reloads the bundle (oracle/scenarios/xerces-message-formatter.ts, ledger/xerces-identity.json).
import { registerClass } from "../../../../../java/classes.ts";
import "../../../../../resources/bundles.ts";
import type { JavaLocale } from "../../../../../java/Locale.ts";
import { messageFormat } from "../../../../../java/MessageFormat.ts";
import { getBundle, getBundleForLocale, type PropertyResourceBundle } from "../../../../../java/properties.ts";
import { caught, deref, javaStringValueOf, throwJava } from "../../../../../java/runtime.ts";
import type { MessageFormatter } from "../../util/MessageFormatter.ts";

export class XMLMessageFormatter implements MessageFormatter {
  static readonly $javaName: string = "org.apache.xerces.impl.msg.XMLMessageFormatter";

  // Compile-time constants: other classes inline them, so they are not members the slice reaches.
  static readonly XML_DOMAIN: string = "http://www.w3.org/TR/1998/REC-xml-19980210";
  static readonly XMLNS_DOMAIN: string = "http://www.w3.org/TR/1999/REC-xml-names-19990114";

  // @port java:org.apache.xerces.impl.msg.XMLMessageFormatter#fLocale:Ljava/util/Locale;
  private fLocale$$XMLMessageFormatter: JavaLocale | null = null;
  // @port java:org.apache.xerces.impl.msg.XMLMessageFormatter#fResourceBundle:Ljava/util/ResourceBundle;
  private fResourceBundle$$XMLMessageFormatter: PropertyResourceBundle | null = null;

  // @port java:org.apache.xerces.impl.msg.XMLMessageFormatter#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
    this.fLocale$$XMLMessageFormatter = null;
    this.fResourceBundle$$XMLMessageFormatter = null;
  }
  static new$(): XMLMessageFormatter {
    const o = new XMLMessageFormatter();
    o.init$();
    return o;
  }

  // @port java:org.apache.xerces.impl.msg.XMLMessageFormatter#formatMessage(Ljava/util/Locale;Ljava/lang/String;[Ljava/lang/Object;)Ljava/lang/String;
  formatMessage(locale: JavaLocale | null, string: string | null, objectArray: readonly unknown[] | null): string | null {
    let string2: string | null;
    if (this.fResourceBundle$$XMLMessageFormatter === null || locale !== this.fLocale$$XMLMessageFormatter) {
      if (locale !== null) {
        this.fResourceBundle$$XMLMessageFormatter = getBundleForLocale("org.apache.xerces.impl.msg.XMLMessages", locale);
        this.fLocale$$XMLMessageFormatter = locale;
      }
      if (this.fResourceBundle$$XMLMessageFormatter === null) {
        this.fResourceBundle$$XMLMessageFormatter = getBundle("org.apache.xerces.impl.msg.XMLMessages");
      }
    }
    try {
      string2 = deref(this.fResourceBundle$$XMLMessageFormatter).getString(string);
      if (objectArray !== null) {
        try {
          string2 = messageFormat(string2, objectArray);
          // Dead in the original: every pattern of XMLMessages.properties formats without throwing on Java 8 (jdk-oracle case messageFormat, all 213 values with five arguments and with none), and a pattern's parse does not depend on the arguments; what Xerces passes formats without throwing too: Strings, nulls, a StringBuffer, and in the slice's 1381 Object[] literals no box but XMLEntityManager's encoding results (not messages) and XSDHandler's two Integers (schema messages, another formatter). So MessageFormat.format never throws here.
          /* node:coverage ignore next */
        } catch (e) { caught(e, "Exception"); string2 = deref(this.fResourceBundle$$XMLMessageFormatter).getString("FormatFailed"); string2 = string2 + " " + deref(this.fResourceBundle$$XMLMessageFormatter).getString(string); }
      }
    } catch (e) {
      caught(e, "MissingResourceException");
      const string3 = deref(this.fResourceBundle$$XMLMessageFormatter).getString("BadMessageKey");
      // new MissingResourceException(string, string3, string): the message is the key. string3 (the class
      // name) and the key are not kept: no class of the slice calls getClassName() or getKey()
      // (ledger/xerces-slice.json jdkRefs).
      void string3;
      throwJava("MissingResourceException", string);
    }
    // Dead in the original: string2 is getString's result, never null (a missing key throws), or MessageFormat.format's, never null. The original's StringBuffer is also never assigned back to string2.
    /* node:coverage ignore next */
    if (string2 === null) { string2 = string; if (deref(objectArray).length > 0) { let stringBuffer = deref(string2); stringBuffer += "?"; let n = 0; while (n < objectArray!.length) { if (n > 0) { stringBuffer += "&"; } stringBuffer += javaStringValueOf(objectArray![n]); ++n; } } }
    return string2;
  }
}
registerClass(XMLMessageFormatter);
