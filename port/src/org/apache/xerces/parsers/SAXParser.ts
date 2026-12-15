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
// Translated from port/decompiled/cfr/xercesImpl/org/apache/xerces/parsers/SAXParser.java, checked against
// Vineflower's text and the bytecode (javap -c -p).
//
// @port java:org.apache.xerces.parsers.SAXParser
//
// The 5 members the slice reaches (ledger/xerces-slice.json). Not in the slice, so not translated: the
// (XMLParserConfiguration) and (SymbolTable) constructors.
//
// The constructor has ObjectFactory find the configuration: the class a system property, the properties file or a
// jar's service entry names, or else StandardParserConfiguration. No jar the suite ships has such an entry, so it is
// StandardParserConfiguration, made by name; this module imports it, since ObjectFactory.ts names no class. The cast
// of what it made is checked: the property can name any class.
import { registerClass } from "../../../../java/classes.ts";
import { javaCheckCast } from "../../../../java/runtime.ts";
import "./StandardParserConfiguration.ts";
import { ObjectFactory } from "../util/ObjectFactory.ts";
import type { SymbolTable } from "../util/SymbolTable.ts";
import type { XMLGrammarPool } from "../xni/grammars/XMLGrammarPool.ts";
import { isXMLParserConfiguration } from "../xni/parser/XMLParserConfiguration.ts";
import { AbstractSAXParser } from "./AbstractSAXParser.ts";

export class SAXParser extends AbstractSAXParser {
  static override readonly $javaName: string = "org.apache.xerces.parsers.SAXParser";

  protected static readonly NOTIFY_BUILTIN_REFS: string = "http://apache.org/xml/features/scanner/notify-builtin-refs";
  protected static readonly SYMBOL_TABLE: string = "http://apache.org/xml/properties/internal/symbol-table";
  protected static readonly XMLGRAMMAR_POOL: string = "http://apache.org/xml/properties/internal/grammar-pool";

  // @port java:org.apache.xerces.parsers.SAXParser#RECOGNIZED_FEATURES:[Ljava/lang/String;
  protected static override RECOGNIZED_FEATURES: (string | null)[] | null = null;
  // @port java:org.apache.xerces.parsers.SAXParser#RECOGNIZED_PROPERTIES:[Ljava/lang/String;
  protected static override RECOGNIZED_PROPERTIES: (string | null)[] | null = null;

  // @port java:org.apache.xerces.parsers.SAXParser#<init>()V
  protected init$(): void {
    this.init$SymbolTableXMLGrammarPool(null, null);
  }
  static new$(): SAXParser {
    const o = new SAXParser();
    o.init$();
    return o;
  }

  // @port java:org.apache.xerces.parsers.SAXParser#<init>(Lorg/apache/xerces/util/SymbolTable;Lorg/apache/xerces/xni/grammars/XMLGrammarPool;)V
  protected init$SymbolTableXMLGrammarPool(symbolTable: SymbolTable | null, xMLGrammarPool: XMLGrammarPool | null): void {
    const object = ObjectFactory.createObject$SS("org.apache.xerces.xni.parser.XMLParserConfiguration", "org.apache.xerces.parsers.StandardParserConfiguration");
    super.init$O(javaCheckCast(object, isXMLParserConfiguration, "org.apache.xerces.xni.parser.XMLParserConfiguration"));
    this.fConfiguration!.addRecognizedFeatures(SAXParser.RECOGNIZED_FEATURES);
    this.fConfiguration!.setFeature("http://apache.org/xml/features/scanner/notify-builtin-refs", true);
    this.fConfiguration!.addRecognizedProperties(SAXParser.RECOGNIZED_PROPERTIES);
    if (symbolTable !== null) {
      this.fConfiguration!.setProperty("http://apache.org/xml/properties/internal/symbol-table", symbolTable);
    }
    if (xMLGrammarPool !== null) {
      this.fConfiguration!.setProperty("http://apache.org/xml/properties/internal/grammar-pool", xMLGrammarPool);
    }
  }
  static new$SymbolTableXMLGrammarPool(symbolTable: SymbolTable | null, xMLGrammarPool: XMLGrammarPool | null): SAXParser {
    const o = new SAXParser();
    o.init$SymbolTableXMLGrammarPool(symbolTable, xMLGrammarPool);
    return o;
  }

  // @port java:org.apache.xerces.parsers.SAXParser#<clinit>()V
  static override $clinit(): void {
    SAXParser.RECOGNIZED_FEATURES = ["http://apache.org/xml/features/scanner/notify-builtin-refs"];
    SAXParser.RECOGNIZED_PROPERTIES = ["http://apache.org/xml/properties/internal/symbol-table", "http://apache.org/xml/properties/internal/grammar-pool"];
  }
  static {
    SAXParser.$clinit();
  }
}

registerClass(SAXParser);
