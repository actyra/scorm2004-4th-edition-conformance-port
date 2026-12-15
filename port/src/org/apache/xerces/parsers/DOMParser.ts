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
// Translated from port/decompiled/vineflower/xercesImpl/org/apache/xerces/parsers/DOMParser.java.
//
// Split (translation-conventions.md section 2): the members step 3 needs (scripts/sax-frontier.ts,
// domRequired). Still to come, with the steps that need them: the constructor(XMLParserConfiguration),
// getFeature(String), getProperty(String).
//
// The parser ADL calls: AbstractDOMParser on the configuration the class lookup finds, with SAX's face. parse(InputSource)
// takes the XNI exceptions apart: the SAXException or IOException inside one is thrown as it is, any other exception
// inside a SAXException, and one with nothing inside becomes a SAXException, with its place if it is a parse error.
//
import { registerClass } from "../../../../java/classes.ts";
import { caught, deref, isJava, javaCheckCast } from "../../../../java/runtime.ts";
import { type JavaErrorHandler, type JavaInputSource, JavaLocatorImpl, JavaSAXException, JavaSAXNotRecognizedException, JavaSAXNotSupportedException, JavaSAXParseException } from "../../../../java/sax.ts";
import { ErrorHandlerWrapper } from "../util/ErrorHandlerWrapper.ts";
import { ObjectFactory } from "../util/ObjectFactory.ts";
import type { SymbolTable } from "../util/SymbolTable.ts";
import type { XMLGrammarPool } from "../xni/grammars/XMLGrammarPool.ts";
import { XNIException } from "../xni/XNIException.ts";
import type { XMLConfigurationException } from "../xni/parser/XMLConfigurationException.ts";
import type { XMLParseException } from "../xni/parser/XMLParseException.ts";
import { XMLInputSource } from "../xni/parser/XMLInputSource.ts";
import { isXMLParserConfiguration } from "../xni/parser/XMLParserConfiguration.ts";
import "./StandardParserConfiguration.ts";
import { AbstractDOMParser } from "./AbstractDOMParser.ts";

export class DOMParser extends AbstractDOMParser {
  static override readonly $javaName: string = "org.apache.xerces.parsers.DOMParser";

  // @port java:org.apache.xerces.parsers.DOMParser#RECOGNIZED_PROPERTIES:[Ljava/lang/String;
  // Private in Java, where each class of the line has its own; TypeScript refuses that of a private static.
  protected static override RECOGNIZED_PROPERTIES: (string | null)[] | null = null;

  // @port java:org.apache.xerces.parsers.DOMParser#<clinit>()V
  static override $clinit(): void {
    DOMParser.RECOGNIZED_PROPERTIES = ["http://apache.org/xml/properties/internal/symbol-table", "http://apache.org/xml/properties/internal/grammar-pool"];
  }

  // @port java:org.apache.xerces.parsers.DOMParser#<init>()V
  protected init$(): void {
    this.init$SymbolTableXMLGrammarPool(null, null);
  }
  static new$(): DOMParser {
    const o = new DOMParser();
    o.init$();
    return o;
  }

  // @port java:org.apache.xerces.parsers.DOMParser#<init>(Lorg/apache/xerces/util/SymbolTable;Lorg/apache/xerces/xni/grammars/XMLGrammarPool;)V
  protected init$SymbolTableXMLGrammarPool(var1: SymbolTable | null, var2: XMLGrammarPool | null): void {
    super.init$O(javaCheckCast(ObjectFactory.createObject$SS("org.apache.xerces.xni.parser.XMLParserConfiguration", "org.apache.xerces.parsers.StandardParserConfiguration"), isXMLParserConfiguration, "org.apache.xerces.xni.parser.XMLParserConfiguration"));
    this.fConfiguration!.addRecognizedProperties(DOMParser.RECOGNIZED_PROPERTIES);
    if (var1 !== null) {
      this.fConfiguration!.setProperty("http://apache.org/xml/properties/internal/symbol-table", var1);
    }
    if (var2 !== null) {
      this.fConfiguration!.setProperty("http://apache.org/xml/properties/internal/grammar-pool", var2);
    }
  }
  static new$SymbolTableXMLGrammarPool(var1: SymbolTable | null, var2: XMLGrammarPool | null): DOMParser {
    const o = new DOMParser();
    o.init$SymbolTableXMLGrammarPool(var1, var2);
    return o;
  }

  // @port java:org.apache.xerces.parsers.DOMParser#parse(Lorg/xml/sax/InputSource;)V
  parse(var1: JavaInputSource | null): void {
    try {
      const var2 = XMLInputSource.new$SSS(deref(var1).getPublicId(), var1!.getSystemId(), null);
      var2!.setByteStream(var1!.getByteStream());
      var2!.setCharacterStream(var1!.getCharacterStream());
      var2!.setEncoding(var1!.getEncoding());
      this.parse$XMLInputSource(var2);
    } catch ($e) {
      if (isJava($e, "XMLParseException")) {
        const var5 = $e as XMLParseException;
        const var3 = var5!.getException();
        if (var3 === null) {
          const var7 = JavaLocatorImpl.new$();
          var7.setPublicId(var5!.getPublicId());
          var7.setSystemId(var5!.getExpandedSystemId());
          var7.setLineNumber(var5!.getLineNumber());
          var7.setColumnNumber(var5!.getColumnNumber());
          throw JavaSAXParseException.new$SLocator(var5!.getMessage(), var7);
        } else if (var3.isA("SAXException")) {
          throw var3;
        } else if (var3.isA("IOException")) {
          throw var3;
        } else {
          throw JavaSAXException.new$O(var3);
        }
      }
      const var6 = caught($e, "XNIException") as XNIException;
      const var4 = var6!.getException();
      if (var4 === null) {
        throw JavaSAXException.new$S(var6!.getMessage());
      } else if (var4.isA("SAXException")) {
        throw var4;
      } else if (var4.isA("IOException")) {
        throw var4;
      } else {
        throw JavaSAXException.new$O(var4);
      }
    }
  }

  // @port java:org.apache.xerces.parsers.DOMParser#setErrorHandler(Lorg/xml/sax/ErrorHandler;)V
  setErrorHandler(var1: JavaErrorHandler | null): void {
    try {
      this.fConfiguration!.setProperty("http://apache.org/xml/properties/internal/error-handler", ErrorHandlerWrapper.new$O(var1));
      // Dead in the original: BasicParserConfiguration's constructor and XMLParser's both make the property recognized, so setProperty never refuses it.
      /* node:coverage ignore next */
    } catch ($e) { caught($e, "XMLConfigurationException"); }
  }

  // @port java:org.apache.xerces.parsers.DOMParser#setFeature(Ljava/lang/String;Z)V
  setFeature(var1: string | null, var2: boolean): void {
    try {
      this.fConfiguration!.setFeature(var1, var2);
    } catch ($e) {
      const var5 = caught($e, "XMLConfigurationException") as XMLConfigurationException;
      const var4 = var5!.getMessage();
      if (var5!.getType() === 0) {
        throw JavaSAXNotRecognizedException.new$S(var4);
      } else {
        throw JavaSAXNotSupportedException.new$S(var4);
      }
    }
  }

  // @port java:org.apache.xerces.parsers.DOMParser#setProperty(Ljava/lang/String;Ljava/lang/Object;)V
  setProperty(var1: string | null, var2: unknown): void {
    try {
      this.fConfiguration!.setProperty(var1, var2);
    } catch ($e) {
      const var5 = caught($e, "XMLConfigurationException") as XMLConfigurationException;
      const var4 = var5!.getMessage();
      if (var5!.getType() === 0) {
        throw JavaSAXNotRecognizedException.new$S(var4);
      } else {
        throw JavaSAXNotSupportedException.new$S(var4);
      }
    }
  }
}

registerClass(DOMParser);
