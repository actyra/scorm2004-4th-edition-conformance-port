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
// Translated from port/decompiled/vineflower/xercesImpl/org/apache/xerces/parsers/StandardParserConfiguration.java,
// checked against CFR's text and the bytecode (javap -c -p).
//
// @port java:org.apache.xerces.parsers.StandardParserConfiguration
//
// Whole but for one held arm: every member the slice reaches (ledger/xerces-slice.json). Not in the slice, so not
// translated: the SymbolTable and (SymbolTable, XMLGrammarPool) constructors.
//
// The configuration the parsers use when none is named: DTDConfiguration with the schema features and properties
// recognized (element-default and normalized-value on, the schema feature itself left unset, so off).
//
// The held arm (translation-conventions.md section 2, "Held arms"; ledger/held-arms.json): with the schema
// feature on, configurePipeline builds an XMLSchemaValidator and an XSMessageFormatter, or goes on with the
// validator an earlier reset built. Both ways need XMLSchemaValidator, which step 7 translates with the schema
// loader, so the port refuses there with a plain Error. The feature test before it is translated. The Error is
// not a Java exception, so DTDConfiguration's handlers let it through unchanged.
//
// Kept as the original has them: checkFeature and checkProperty accept names the constructor does not add to the
// recognized lists (schema, schema-full-checking, the two external schema locations, JAXP's schemaSource), so
// getFeature of one never set gives false and getProperty gives null.
import { registerClass } from "../../../../java/classes.ts";
import { deref, javaSubstring } from "../../../../java/runtime.ts";
import type { SymbolTable } from "../util/SymbolTable.ts";
import type { XMLGrammarPool } from "../xni/grammars/XMLGrammarPool.ts";
import type { XMLComponentManager } from "../xni/parser/XMLComponentManager.ts";
import { DTDConfiguration } from "./DTDConfiguration.ts";

/**
 * The declared type of fSchemaValidator, org.apache.xerces.impl.xs.XMLSchemaValidator, by name only (cp-xml.md
 * section 4 item 4) until step 7 translates it: no value has this type, so the field holds only null.
 */
interface XMLSchemaValidator {
  readonly $untranslated: never;
}

export class StandardParserConfiguration extends DTDConfiguration {
  static override readonly $javaName: string = "org.apache.xerces.parsers.StandardParserConfiguration";

  protected static readonly NORMALIZE_DATA: string = "http://apache.org/xml/features/validation/schema/normalized-value";
  protected static readonly SCHEMA_ELEMENT_DEFAULT: string = "http://apache.org/xml/features/validation/schema/element-default";
  protected static readonly SCHEMA_VALIDATOR: string = "http://apache.org/xml/properties/internal/validator/schema";

  // @port java:org.apache.xerces.parsers.StandardParserConfiguration#fSchemaValidator:Lorg/apache/xerces/impl/xs/XMLSchemaValidator;
  protected fSchemaValidator: XMLSchemaValidator | null = null;

  // @port java:org.apache.xerces.parsers.StandardParserConfiguration#<init>()V
  protected init$(): void {
    this.init$OOO(null, null, null);
  }
  static new$(): StandardParserConfiguration {
    const o = new StandardParserConfiguration();
    o.init$();
    return o;
  }

  // @port java:org.apache.xerces.parsers.StandardParserConfiguration#<init>(Lorg/apache/xerces/util/SymbolTable;Lorg/apache/xerces/xni/grammars/XMLGrammarPool;Lorg/apache/xerces/xni/parser/XMLComponentManager;)V
  protected override init$OOO(symbolTable: SymbolTable | null, xMLGrammarPool: XMLGrammarPool | null, xMLComponentManager: XMLComponentManager | null): void {
    super.init$OOO(symbolTable, xMLGrammarPool, xMLComponentManager);
    const stringArray: (string | null)[] = [
      "http://apache.org/xml/features/validation/schema/normalized-value",
      "http://apache.org/xml/features/validation/schema/element-default",
    ];
    this.addRecognizedFeatures(stringArray);
    this.setFeature("http://apache.org/xml/features/validation/schema/element-default", true);
    this.setFeature("http://apache.org/xml/features/validation/schema/normalized-value", true);
  }
  static override new$OOO(symbolTable: SymbolTable | null, xMLGrammarPool: XMLGrammarPool | null, xMLComponentManager: XMLComponentManager | null): StandardParserConfiguration {
    const o = new StandardParserConfiguration();
    o.init$OOO(symbolTable, xMLGrammarPool, xMLComponentManager);
    return o;
  }

  // @port java:org.apache.xerces.parsers.StandardParserConfiguration#configurePipeline()V
  protected override configurePipeline(): void {
    super.configurePipeline();
    if (this.getFeature("http://apache.org/xml/features/validation/schema")) {
      throw new Error("held for step 7 (cp-xml.md section 6): StandardParserConfiguration.configurePipeline's schema validation arm needs XMLSchemaValidator and XSMessageFormatter");
    }
  }

  // @port java:org.apache.xerces.parsers.StandardParserConfiguration#checkFeature(Ljava/lang/String;)V
  protected override checkFeature(string: string | null): void {
    if (deref(string).startsWith("http://apache.org/xml/features/")) {
      const string2 = javaSubstring(string!, "http://apache.org/xml/features/".length);
      if (string2 === "validation/schema") {
        return;
      }
      if (string2 === "validation/schema-full-checking") {
        return;
      }
      if (string2 === "validation/schema/normalized-value") {
        return;
      }
      if (string2 === "validation/schema/element-default") {
        return;
      }
    }
    super.checkFeature(string);
  }

  // @port java:org.apache.xerces.parsers.StandardParserConfiguration#checkProperty(Ljava/lang/String;)V
  protected override checkProperty(string: string | null): void {
    if (deref(string).startsWith("http://apache.org/xml/properties/")) {
      const string2 = javaSubstring(string!, "http://apache.org/xml/properties/".length);
      if (string2 === "schema/external-schemaLocation") {
        return;
      }
      if (string2 === "schema/external-noNamespaceSchemaLocation") {
        return;
      }
    }
    if (string!.startsWith("http://java.sun.com/xml/jaxp/properties/")) {
      const string3 = javaSubstring(string!, "http://java.sun.com/xml/jaxp/properties/".length);
      if (string3 === "schemaSource") {
        return;
      }
    }
    super.checkProperty(string);
  }
}

registerClass(StandardParserConfiguration);
