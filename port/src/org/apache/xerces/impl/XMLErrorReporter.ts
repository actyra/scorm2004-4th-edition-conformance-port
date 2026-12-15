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
// Translated from port/decompiled/cfr/xercesImpl/org/apache/xerces/impl/XMLErrorReporter.java (Vineflower's text is the same
// but for its locals: CFR folds the StringBuffer and the XMLParseException into one Serializable).
//
// The members the SAX parse runs (oracle/sax-touched.json), with the fields they read, and getLocale(), which
// the parse does not run: XMLEntityManager.createReader calls it on the branches that make a byte reader, so it
// came with the entity manager's leaves (#113). Still to come, with a method record of the whole CP test
// (translation-conventions.md section 2): getErrorHandler(), which the slice reaches and the parse does not run.
// removeMessageFormatter() and getFeature() are not in the slice.
//
// A domain with no formatter gives the message "<domain>#<key>?<argument>&<argument>". A handler's own
// exception passes through; a fatal error throws after the handler returns, unless continue-after-fatal-error
// is set. The casts of reset's and setProperty's value to XMLErrorHandler can fail (translation-conventions.md
// section 4, "Casts", C27); getMessageFormatter's cannot (C28).
import { registerClass } from "../../../../java/classes.ts";
import { JavaHashtable } from "../../../../java/Hashtable.ts";
import type { JavaLocale } from "../../../../java/Locale.ts";
import { caught, deref, javaCheckCast, javaStringValueOf, javaSubstring } from "../../../../java/runtime.ts";
import { DefaultErrorHandler } from "../util/DefaultErrorHandler.ts";
import type { MessageFormatter } from "../util/MessageFormatter.ts";
import type { XMLLocator } from "../xni/XMLLocator.ts";
import type { XMLComponent } from "../xni/parser/XMLComponent.ts";
import type { XMLComponentManager } from "../xni/parser/XMLComponentManager.ts";
import type { XMLErrorHandler } from "../xni/parser/XMLErrorHandler.ts";
import { XMLParseException } from "../xni/parser/XMLParseException.ts";

/** o instanceof XMLErrorHandler, by the interface's marker. */
const isXMLErrorHandler = (o: unknown): o is XMLErrorHandler => (o as Partial<XMLErrorHandler>).$xmlErrorHandler === true;

export class XMLErrorReporter implements XMLComponent {
  static readonly $javaName: string = "org.apache.xerces.impl.XMLErrorReporter";
  readonly $xmlComponent = true as const;

  // Compile-time constants: other classes inline them, so they are not members the slice reaches.
  static readonly SEVERITY_WARNING: number = 0;
  static readonly SEVERITY_ERROR: number = 1;
  static readonly SEVERITY_FATAL_ERROR: number = 2;
  protected static readonly CONTINUE_AFTER_FATAL_ERROR: string = "http://apache.org/xml/features/continue-after-fatal-error";
  protected static readonly ERROR_HANDLER: string = "http://apache.org/xml/properties/internal/error-handler";

  // @port java:org.apache.xerces.impl.XMLErrorReporter#RECOGNIZED_FEATURES:[Ljava/lang/String;
  private static RECOGNIZED_FEATURES: string[] | null = null;
  // @port java:org.apache.xerces.impl.XMLErrorReporter#RECOGNIZED_PROPERTIES:[Ljava/lang/String;
  private static RECOGNIZED_PROPERTIES: string[] | null = null;

  // @port java:org.apache.xerces.impl.XMLErrorReporter#fLocale:Ljava/util/Locale;
  protected fLocale$$XMLErrorReporter: JavaLocale | null = null;
  // @port java:org.apache.xerces.impl.XMLErrorReporter#fMessageFormatters:Ljava/util/Hashtable;
  protected fMessageFormatters: JavaHashtable<string | null, MessageFormatter | null> | null = null;
  // @port java:org.apache.xerces.impl.XMLErrorReporter#fErrorHandler:Lorg/apache/xerces/xni/parser/XMLErrorHandler;
  protected fErrorHandler$$XMLErrorReporter: XMLErrorHandler | null = null;
  // @port java:org.apache.xerces.impl.XMLErrorReporter#fLocator:Lorg/apache/xerces/xni/XMLLocator;
  protected fLocator$$XMLErrorReporter: XMLLocator | null = null;
  // @port java:org.apache.xerces.impl.XMLErrorReporter#fContinueAfterFatalError:Z
  protected fContinueAfterFatalError: boolean = false;
  // @port java:org.apache.xerces.impl.XMLErrorReporter#fDefaultErrorHandler:Lorg/apache/xerces/xni/parser/XMLErrorHandler;
  protected fDefaultErrorHandler: XMLErrorHandler | null = null;

  // @port java:org.apache.xerces.impl.XMLErrorReporter#<clinit>()V
  static $clinit(): void {
    XMLErrorReporter.RECOGNIZED_FEATURES = ["http://apache.org/xml/features/continue-after-fatal-error"];
    XMLErrorReporter.RECOGNIZED_PROPERTIES = ["http://apache.org/xml/properties/internal/error-handler"];
  }

  // @port java:org.apache.xerces.impl.XMLErrorReporter#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
    this.fMessageFormatters = new JavaHashtable();
  }
  static new$(): XMLErrorReporter {
    const o = new XMLErrorReporter();
    o.init$();
    return o;
  }

  // @port java:org.apache.xerces.impl.XMLErrorReporter#setLocale(Ljava/util/Locale;)V
  setLocale(locale: JavaLocale | null): void {
    this.fLocale$$XMLErrorReporter = locale;
  }

  // @port java:org.apache.xerces.impl.XMLErrorReporter#getLocale()Ljava/util/Locale;
  getLocale(): JavaLocale | null {
    return this.fLocale$$XMLErrorReporter;
  }

  // @port java:org.apache.xerces.impl.XMLErrorReporter#setDocumentLocator(Lorg/apache/xerces/xni/XMLLocator;)V
  setDocumentLocator(xMLLocator: XMLLocator | null): void {
    this.fLocator$$XMLErrorReporter = xMLLocator;
  }

  // @port java:org.apache.xerces.impl.XMLErrorReporter#putMessageFormatter(Ljava/lang/String;Lorg/apache/xerces/util/MessageFormatter;)V
  putMessageFormatter(string: string | null, messageFormatter: MessageFormatter | null): void {
    this.fMessageFormatters!.put(string, messageFormatter);
  }

  // @port java:org.apache.xerces.impl.XMLErrorReporter#getMessageFormatter(Ljava/lang/String;)Lorg/apache/xerces/util/MessageFormatter;
  getMessageFormatter(string: string | null): MessageFormatter | null {
    return this.fMessageFormatters!.get(string);
  }

  // @port java:org.apache.xerces.impl.XMLErrorReporter#reportError(Ljava/lang/String;Ljava/lang/String;[Ljava/lang/Object;S)V
  reportError$SSAOH(string: string | null, string2: string | null, objectArray: readonly unknown[] | null, s: number): void {
    this.reportError$OSSAOH(this.fLocator$$XMLErrorReporter, string, string2, objectArray, s);
  }

  // @port java:org.apache.xerces.impl.XMLErrorReporter#reportError(Lorg/apache/xerces/xni/XMLLocator;Ljava/lang/String;Ljava/lang/String;[Ljava/lang/Object;S)V
  reportError$OSSAOH(xMLLocator: XMLLocator | null, string: string | null, string2: string | null, objectArray: readonly unknown[] | null, s: number): void {
    let string3: string | null;
    const messageFormatter = this.getMessageFormatter(string);
    if (messageFormatter !== null) {
      string3 = messageFormatter.formatMessage(this.fLocale$$XMLErrorReporter, string2, objectArray);
    } else {
      let stringBuffer = "";
      stringBuffer += javaStringValueOf(string);
      stringBuffer += "#";
      stringBuffer += javaStringValueOf(string2);
      const n = objectArray !== null ? objectArray.length : 0;
      if (n > 0) {
        stringBuffer += "?";
        let n3 = 0;
        while (n3 < n) {
          stringBuffer += javaStringValueOf(objectArray![n3]);
          if (n3 < n - 1) {
            stringBuffer += "&";
          }
          ++n3;
        }
      }
      string3 = stringBuffer;
    }
    const xMLParseException = XMLParseException.new$OS(xMLLocator, string3);
    let xMLErrorHandler = this.fErrorHandler$$XMLErrorReporter;
    if (xMLErrorHandler === null) {
      if (this.fDefaultErrorHandler === null) {
        this.fDefaultErrorHandler = DefaultErrorHandler.new$();
      }
      xMLErrorHandler = this.fDefaultErrorHandler;
    }
    switch (s) {
      case 0: {
        xMLErrorHandler.warning(string, string2, xMLParseException);
        break;
      }
      case 1: {
        xMLErrorHandler.error(string, string2, xMLParseException);
        break;
      }
      case 2: {
        xMLErrorHandler.fatalError(string, string2, xMLParseException);
        if (this.fContinueAfterFatalError) break;
        throw xMLParseException;
      }
    }
  }

  // @port java:org.apache.xerces.impl.XMLErrorReporter#reset(Lorg/apache/xerces/xni/parser/XMLComponentManager;)V
  reset$O(xMLComponentManager: XMLComponentManager | null): void {
    try {
      this.fContinueAfterFatalError = deref(xMLComponentManager).getFeature("http://apache.org/xml/features/continue-after-fatal-error");
    } catch (e) {
      caught(e, "XNIException");
      this.fContinueAfterFatalError = false;
    }
    this.fErrorHandler$$XMLErrorReporter = javaCheckCast(deref(xMLComponentManager).getProperty("http://apache.org/xml/properties/internal/error-handler"), isXMLErrorHandler, "org.apache.xerces.xni.parser.XMLErrorHandler");
  }

  // @port java:org.apache.xerces.impl.XMLErrorReporter#getRecognizedFeatures()[Ljava/lang/String;
  getRecognizedFeatures(): string[] | null {
    return XMLErrorReporter.RECOGNIZED_FEATURES!.slice();
  }

  // @port java:org.apache.xerces.impl.XMLErrorReporter#setFeature(Ljava/lang/String;Z)V
  setFeature(string: string | null, bl: boolean): void {
    if (deref(string).startsWith("http://apache.org/xml/features/")) {
      const string2 = javaSubstring(string!, "http://apache.org/xml/features/".length);
      if (string2 === "continue-after-fatal-error") {
        this.fContinueAfterFatalError = bl;
      }
    }
  }

  // @port java:org.apache.xerces.impl.XMLErrorReporter#getRecognizedProperties()[Ljava/lang/String;
  getRecognizedProperties(): string[] | null {
    return XMLErrorReporter.RECOGNIZED_PROPERTIES!.slice();
  }

  // @port java:org.apache.xerces.impl.XMLErrorReporter#setProperty(Ljava/lang/String;Ljava/lang/Object;)V
  setProperty(string: string | null, object: unknown): void {
    if (deref(string).startsWith("http://apache.org/xml/properties/")) {
      const string2 = javaSubstring(string!, "http://apache.org/xml/properties/".length);
      if (string2 === "internal/error-handler") {
        this.fErrorHandler$$XMLErrorReporter = javaCheckCast(object, isXMLErrorHandler, "org.apache.xerces.xni.parser.XMLErrorHandler");
      }
    }
  }
}
registerClass(XMLErrorReporter);
