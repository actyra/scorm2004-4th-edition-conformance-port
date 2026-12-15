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
// Translated from port/decompiled/cfr/xercesImpl/org/apache/xerces/parsers/XMLParser.java, checked against
// Vineflower's text and the bytecode (javap -c -p).
//
// @port java:org.apache.xerces.parsers.XMLParser
//
// Whole: every member of the class. ENTITY_RESOLVER and ERROR_HANDLER are constants, which javac copies into
// their users. RECOGNIZED_PROPERTIES is private in the original, and each parser below has its own: TypeScript
// lets a subclass declare a static of the same name only when it is protected, so it is protected here.
//
// The base of every parser: it holds the configuration, and a parse resets the parser, then has the
// configuration parse. A null configuration is a NullPointerException in the constructor, after the field is set.
import { registerClass } from "../../../../java/classes.ts";
import { deref } from "../../../../java/runtime.ts";
import type { XMLInputSource } from "../xni/parser/XMLInputSource.ts";
import type { XMLParserConfiguration } from "../xni/parser/XMLParserConfiguration.ts";

export abstract class XMLParser {
  static readonly $javaName: string = "org.apache.xerces.parsers.XMLParser";

  protected static readonly ENTITY_RESOLVER: string = "http://apache.org/xml/properties/internal/entity-resolver";
  protected static readonly ERROR_HANDLER: string = "http://apache.org/xml/properties/internal/error-handler";

  // @port java:org.apache.xerces.parsers.XMLParser#RECOGNIZED_PROPERTIES:[Ljava/lang/String;
  protected static RECOGNIZED_PROPERTIES: (string | null)[] | null = null;

  // @port java:org.apache.xerces.parsers.XMLParser#fConfiguration:Lorg/apache/xerces/xni/parser/XMLParserConfiguration;
  protected fConfiguration: XMLParserConfiguration | null = null;

  // @port java:org.apache.xerces.parsers.XMLParser#<init>(Lorg/apache/xerces/xni/parser/XMLParserConfiguration;)V
  protected init$O(xMLParserConfiguration: XMLParserConfiguration | null): void {
    // super(): java.lang.Object
    this.fConfiguration = xMLParserConfiguration;
    deref(this.fConfiguration).addRecognizedProperties(XMLParser.RECOGNIZED_PROPERTIES);
  }

  // @port java:org.apache.xerces.parsers.XMLParser#parse(Lorg/apache/xerces/xni/parser/XMLInputSource;)V
  parse$XMLInputSource(xMLInputSource: XMLInputSource | null): void {
    this.reset$();
    deref(this.fConfiguration).parse$O(xMLInputSource);
  }

  // @port java:org.apache.xerces.parsers.XMLParser#reset()V
  protected reset$(): void {}

  // @port java:org.apache.xerces.parsers.XMLParser#<clinit>()V
  static $clinit(): void {
    XMLParser.RECOGNIZED_PROPERTIES = ["http://apache.org/xml/properties/internal/entity-resolver", "http://apache.org/xml/properties/internal/error-handler"];
  }
  static {
    XMLParser.$clinit();
  }
}

registerClass(XMLParser);
