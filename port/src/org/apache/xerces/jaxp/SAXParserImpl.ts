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
// Translated from port/decompiled/cfr/xercesImpl/org/apache/xerces/jaxp/SAXParserImpl.java, checked against
// Vineflower's text and the bytecode (javap -c -p).
//
// @port java:org.apache.xerces.jaxp.SAXParserImpl
// @port java:org.apache.xerces.jaxp.JAXPConstants
//
// The 6 members the slice reaches (ledger/xerces-slice.json). Not in the slice, so not translated: getParser,
// isNamespaceAware, isValidating and getProperty. JAXPConstants is an interface of three string constants, which
// javac copies into their users.
//
// The class JAXP hands out: an org.apache.xerces.parsers.SAXParser with the factory's two flags set on it. The parse
// is the JDK superclass's (src/java/jaxp.ts).
import { registerClass } from "../../../../java/classes.ts";
import type { JavaHashtable } from "../../../../java/Hashtable.ts";
import { JavaSAXParser, type JavaSAXParserFactory } from "../../../../java/jaxp.ts";
import { deref } from "../../../../java/runtime.ts";
import { JavaSAXNotSupportedException, type JavaXMLReader } from "../../../../java/sax.ts";
import { SAXParser } from "../parsers/SAXParser.ts";
import { DefaultValidationErrorHandler } from "./DefaultValidationErrorHandler.ts";

export class SAXParserImpl extends JavaSAXParser {
  static override readonly $javaName: string = "org.apache.xerces.jaxp.SAXParserImpl";

  // @port java:org.apache.xerces.jaxp.SAXParserImpl#xmlReader:Lorg/xml/sax/XMLReader;
  private xmlReader: JavaXMLReader | null = null;
  // @port java:org.apache.xerces.jaxp.SAXParserImpl#schemaLanguage:Ljava/lang/String;
  private schemaLanguage: string | null = null;

  // @port java:org.apache.xerces.jaxp.SAXParserImpl#<init>(Ljavax/xml/parsers/SAXParserFactory;Ljava/util/Hashtable;)V
  private init$OO(sAXParserFactory: JavaSAXParserFactory | null, hashtable: JavaHashtable<string, boolean> | null): void {
    // super(): javax.xml.parsers.SAXParser
    this.schemaLanguage = null;
    this.xmlReader = SAXParser.new$();
    if (deref(sAXParserFactory).isValidating()) {
      this.xmlReader.setErrorHandler(DefaultValidationErrorHandler.new$());
    }
    this.xmlReader.setFeature("http://xml.org/sax/features/validation", sAXParserFactory!.isValidating());
    this.xmlReader.setFeature("http://xml.org/sax/features/namespaces", sAXParserFactory!.isNamespaceAware());
    this.xmlReader.setFeature("http://xml.org/sax/features/namespace-prefixes", !sAXParserFactory!.isNamespaceAware());
    this.setFeatures(hashtable);
  }
  static new$OO(sAXParserFactory: JavaSAXParserFactory | null, hashtable: JavaHashtable<string, boolean> | null): SAXParserImpl {
    const o = new SAXParserImpl();
    o.init$OO(sAXParserFactory, hashtable);
    return o;
  }

  // @port java:org.apache.xerces.jaxp.SAXParserImpl#setFeatures(Ljava/util/Hashtable;)V
  private setFeatures(hashtable: JavaHashtable<string, boolean> | null): void {
    if (hashtable !== null) {
      const enumeration = hashtable.keys();
      while (enumeration.hasMoreElements()) {
        const string = enumeration.nextElement() as string;
        const bl = hashtable.get(string) as boolean;
        this.xmlReader!.setFeature(string, bl);
      }
    }
  }

  // @port java:org.apache.xerces.jaxp.SAXParserImpl#getXMLReader()Lorg/xml/sax/XMLReader;
  getXMLReader(): JavaXMLReader | null {
    return this.xmlReader;
  }

  // @port java:org.apache.xerces.jaxp.SAXParserImpl#setProperty(Ljava/lang/String;Ljava/lang/Object;)V
  setProperty(string: string | null, object: unknown): void {
    if (string === "http://java.sun.com/xml/jaxp/properties/schemaLanguage") {
      if (object === "http://www.w3.org/2001/XMLSchema") {
        this.schemaLanguage = "http://www.w3.org/2001/XMLSchema";
        this.xmlReader!.setFeature("http://apache.org/xml/features/validation/schema", true);
      } else if (object === null) {
        this.schemaLanguage = null;
        this.xmlReader!.setFeature("http://apache.org/xml/features/validation/schema", false);
      } else {
        throw JavaSAXNotSupportedException.new$S("Unsupported schema language");
      }
    } else {
      this.xmlReader!.setProperty(string, object);
    }
  }
}

registerClass(SAXParserImpl);
