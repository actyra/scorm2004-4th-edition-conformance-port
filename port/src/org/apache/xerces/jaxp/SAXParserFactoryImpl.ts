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
// Translated from port/decompiled/cfr/xercesImpl/org/apache/xerces/jaxp/SAXParserFactoryImpl.java, checked against
// Vineflower's text and the bytecode (javap -c -p).
//
// @port java:org.apache.xerces.jaxp.SAXParserFactoryImpl
//
// The 3 members the slice reaches (ledger/xerces-slice.json). Not in the slice, so not translated: setFeature, with
// the newSAXParserImpl it tries the feature on, and getFeature. setFeature is the one writer of features, so in the
// port features stays null.
//
// The factory SAXParserFactory.newInstance() makes, by name (src/java/jaxp.ts): a module that calls newInstance()
// imports this one.
import { registerClass } from "../../../../java/classes.ts";
import type { JavaHashtable } from "../../../../java/Hashtable.ts";
import { JavaParserConfigurationException, JavaSAXParserFactory, type JavaSAXParser } from "../../../../java/jaxp.ts";
import { caught } from "../../../../java/runtime.ts";
import { SAXParserImpl } from "./SAXParserImpl.ts";

export class SAXParserFactoryImpl extends JavaSAXParserFactory {
  static override readonly $javaName: string = "org.apache.xerces.jaxp.SAXParserFactoryImpl";

  // @port java:org.apache.xerces.jaxp.SAXParserFactoryImpl#features:Ljava/util/Hashtable;
  private features: JavaHashtable<string, boolean> | null = null;

  // @port java:org.apache.xerces.jaxp.SAXParserFactoryImpl#<init>()V
  private init$(): void {
    // super(): javax.xml.parsers.SAXParserFactory
  }
  static new$(): SAXParserFactoryImpl {
    const o = new SAXParserFactoryImpl();
    o.init$();
    return o;
  }

  // @port java:org.apache.xerces.jaxp.SAXParserFactoryImpl#newSAXParser()Ljavax/xml/parsers/SAXParser;
  newSAXParser(): JavaSAXParser {
    let sAXParserImpl: SAXParserImpl;
    try {
      sAXParserImpl = SAXParserImpl.new$OO(this, this.features);
    } catch ($e) {
      const sAXException = caught($e, "SAXException");
      throw JavaParserConfigurationException.new$S(sAXException.getMessage());
    }
    return sAXParserImpl;
  }
}

registerClass(SAXParserFactoryImpl);
