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
// Translated from port/decompiled/vineflower/xercesImpl/org/apache/xerces/parsers/BasicParserConfiguration.java,
// checked against CFR's text and the bytecode (javap -c -p).
//
// @port java:org.apache.xerces.parsers.BasicParserConfiguration
//
// Whole: every member the slice reaches (ledger/xerces-slice.json). Not in the slice, so not translated: the
// no-argument and SymbolTable constructors (DTDConfiguration calls the two-argument one), and the getters and
// setters no reached code calls (getDocumentHandler, getDTDHandler, getDTDContentModelHandler, getLocale, and the
// entity resolver's and error handler's, which the parsers set as properties instead).
//
// The base of the parser configurations: the four SAX features (validation off, namespaces and both external
// entity kinds on) and four properties it recognizes, the symbol table (a new one when none is given), the
// components it holds, and the handlers it passes to the last component of the pipeline. setFeature and
// setProperty go to every component first, in the order they were added, and then to the settings, whose
// checkFeature and checkProperty may refuse the name: so a component sees a feature the settings then refuse.
// reset resets every component with this configuration as its manager.
//
// Kept as the original has them:
// - The constructor assigns fRecognizedFeatures, fRecognizedProperties, fFeatures and fProperties again after
//   ParserConfigurationSettings' constructor made them (javap: four new and putfield), so they start empty either
//   way.
// - checkProperty refuses xml-string as not supported (XMLConfigurationException type 1), before the settings'
//   check; any other SAX property name goes to the settings, which refuse it as not recognized (type 0).
// - A null name ends in NullPointerException at startsWith.
import { registerClass } from "../../../../java/classes.ts";
import { JavaHashtable } from "../../../../java/Hashtable.ts";
import type { JavaLocale } from "../../../../java/Locale.ts";
import { deref, javaSubstring, JavaVector } from "../../../../java/runtime.ts";
import { ParserConfigurationSettings } from "../util/ParserConfigurationSettings.ts";
import { SymbolTable } from "../util/SymbolTable.ts";
import type { XMLDocumentHandler } from "../xni/XMLDocumentHandler.ts";
import type { XMLDTDContentModelHandler } from "../xni/XMLDTDContentModelHandler.ts";
import type { XMLDTDHandler } from "../xni/XMLDTDHandler.ts";
import type { XMLComponent } from "../xni/parser/XMLComponent.ts";
import type { XMLComponentManager } from "../xni/parser/XMLComponentManager.ts";
import { XMLConfigurationException } from "../xni/parser/XMLConfigurationException.ts";
import type { XMLDocumentSource } from "../xni/parser/XMLDocumentSource.ts";
import type { XMLInputSource } from "../xni/parser/XMLInputSource.ts";
import type { XMLParserConfiguration } from "../xni/parser/XMLParserConfiguration.ts";

export abstract class BasicParserConfiguration extends ParserConfigurationSettings implements XMLParserConfiguration {
  static override readonly $javaName: string = "org.apache.xerces.parsers.BasicParserConfiguration";
  readonly $xmlParserConfiguration = true as const;

  protected static readonly VALIDATION: string = "http://xml.org/sax/features/validation";
  protected static readonly NAMESPACES: string = "http://xml.org/sax/features/namespaces";
  protected static readonly EXTERNAL_GENERAL_ENTITIES: string = "http://xml.org/sax/features/external-general-entities";
  protected static readonly EXTERNAL_PARAMETER_ENTITIES: string = "http://xml.org/sax/features/external-parameter-entities";
  protected static readonly XML_STRING: string = "http://xml.org/sax/properties/xml-string";
  protected static readonly SYMBOL_TABLE: string = "http://apache.org/xml/properties/internal/symbol-table";
  protected static readonly ERROR_HANDLER: string = "http://apache.org/xml/properties/internal/error-handler";
  protected static readonly ENTITY_RESOLVER: string = "http://apache.org/xml/properties/internal/entity-resolver";

  // @port java:org.apache.xerces.parsers.BasicParserConfiguration#fSymbolTable:Lorg/apache/xerces/util/SymbolTable;
  protected fSymbolTable$$BasicParserConfiguration: SymbolTable | null = null;
  // @port java:org.apache.xerces.parsers.BasicParserConfiguration#fLocale:Ljava/util/Locale;
  protected fLocale$$BasicParserConfiguration: JavaLocale | null = null;
  // @port java:org.apache.xerces.parsers.BasicParserConfiguration#fComponents:Ljava/util/Vector;
  protected fComponents$$BasicParserConfiguration: JavaVector<XMLComponent> | null = null;
  // @port java:org.apache.xerces.parsers.BasicParserConfiguration#fDocumentHandler:Lorg/apache/xerces/xni/XMLDocumentHandler;
  protected fDocumentHandler$$BasicParserConfiguration: XMLDocumentHandler | null = null;
  // @port java:org.apache.xerces.parsers.BasicParserConfiguration#fDTDHandler:Lorg/apache/xerces/xni/XMLDTDHandler;
  protected fDTDHandler: XMLDTDHandler | null = null;
  // @port java:org.apache.xerces.parsers.BasicParserConfiguration#fDTDContentModelHandler:Lorg/apache/xerces/xni/XMLDTDContentModelHandler;
  protected fDTDContentModelHandler: XMLDTDContentModelHandler | null = null;
  // @port java:org.apache.xerces.parsers.BasicParserConfiguration#fLastComponent:Lorg/apache/xerces/xni/parser/XMLDocumentSource;
  protected fLastComponent: XMLDocumentSource | null = null;

  // @port java:org.apache.xerces.parsers.BasicParserConfiguration#<init>(Lorg/apache/xerces/util/SymbolTable;Lorg/apache/xerces/xni/parser/XMLComponentManager;)V
  protected init$OO(symbolTable: SymbolTable | null, xMLComponentManager: XMLComponentManager | null): void {
    this.init$O(xMLComponentManager);
    // The field initializer, after the superclass's constructor (javap: offset 5).
    this.fComponents$$BasicParserConfiguration = JavaVector.new$() as JavaVector<XMLComponent>;
    this.fRecognizedFeatures = JavaVector.new$() as JavaVector<string | null>;
    this.fRecognizedProperties = JavaVector.new$() as JavaVector<string | null>;
    this.fFeatures = new JavaHashtable<string, boolean>();
    this.fProperties = new JavaHashtable<string, unknown>();
    const stringArray: (string | null)[] = [
      "http://xml.org/sax/features/validation",
      "http://xml.org/sax/features/namespaces",
      "http://xml.org/sax/features/external-general-entities",
      "http://xml.org/sax/features/external-parameter-entities",
    ];
    this.addRecognizedFeatures(stringArray);
    this.setFeature("http://xml.org/sax/features/validation", false);
    this.setFeature("http://xml.org/sax/features/namespaces", true);
    this.setFeature("http://xml.org/sax/features/external-general-entities", true);
    this.setFeature("http://xml.org/sax/features/external-parameter-entities", true);
    const stringArray2: (string | null)[] = [
      "http://xml.org/sax/properties/xml-string",
      "http://apache.org/xml/properties/internal/symbol-table",
      "http://apache.org/xml/properties/internal/error-handler",
      "http://apache.org/xml/properties/internal/entity-resolver",
    ];
    this.addRecognizedProperties(stringArray2);
    if (symbolTable === null) {
      symbolTable = SymbolTable.new$();
    }
    this.fSymbolTable$$BasicParserConfiguration = symbolTable;
    this.setProperty("http://apache.org/xml/properties/internal/symbol-table", this.fSymbolTable$$BasicParserConfiguration);
  }

  // @port java:org.apache.xerces.parsers.BasicParserConfiguration#addComponent(Lorg/apache/xerces/xni/parser/XMLComponent;)V
  protected addComponent(xMLComponent: XMLComponent | null): void {
    if (!this.fComponents$$BasicParserConfiguration!.contains(xMLComponent)) {
      this.fComponents$$BasicParserConfiguration!.addElement(xMLComponent!);
      const stringArray = deref(xMLComponent).getRecognizedFeatures();
      this.addRecognizedFeatures(stringArray);
      const stringArray2 = xMLComponent!.getRecognizedProperties();
      this.addRecognizedProperties(stringArray2);
    }
  }

  abstract parse$O(xMLInputSource: XMLInputSource | null): void;

  // @port java:org.apache.xerces.parsers.BasicParserConfiguration#setDocumentHandler(Lorg/apache/xerces/xni/XMLDocumentHandler;)V
  setDocumentHandler(xMLDocumentHandler: XMLDocumentHandler | null): void {
    this.fDocumentHandler$$BasicParserConfiguration = xMLDocumentHandler;
    if (this.fLastComponent !== null) {
      this.fLastComponent.setDocumentHandler$XMLDocumentHandler(this.fDocumentHandler$$BasicParserConfiguration);
    }
  }

  // @port java:org.apache.xerces.parsers.BasicParserConfiguration#setDTDHandler(Lorg/apache/xerces/xni/XMLDTDHandler;)V
  setDTDHandler(xMLDTDHandler: XMLDTDHandler | null): void {
    this.fDTDHandler = xMLDTDHandler;
  }

  // @port java:org.apache.xerces.parsers.BasicParserConfiguration#setDTDContentModelHandler(Lorg/apache/xerces/xni/XMLDTDContentModelHandler;)V
  setDTDContentModelHandler(xMLDTDContentModelHandler: XMLDTDContentModelHandler | null): void {
    this.fDTDContentModelHandler = xMLDTDContentModelHandler;
  }

  // @port java:org.apache.xerces.parsers.BasicParserConfiguration#setFeature(Ljava/lang/String;Z)V
  override setFeature(string: string | null, bl: boolean): void {
    const n = this.fComponents$$BasicParserConfiguration!.size();
    for (let n2 = 0; n2 < n; n2++) {
      const xMLComponent = this.fComponents$$BasicParserConfiguration!.elementAt(n2);
      xMLComponent.setFeature(string, bl);
    }
    super.setFeature(string, bl);
  }

  // @port java:org.apache.xerces.parsers.BasicParserConfiguration#setProperty(Ljava/lang/String;Ljava/lang/Object;)V
  override setProperty(string: string | null, object: unknown): void {
    const n = this.fComponents$$BasicParserConfiguration!.size();
    for (let n2 = 0; n2 < n; n2++) {
      const xMLComponent = this.fComponents$$BasicParserConfiguration!.elementAt(n2);
      xMLComponent.setProperty(string, object);
    }
    super.setProperty(string, object);
  }

  // @port java:org.apache.xerces.parsers.BasicParserConfiguration#setLocale(Ljava/util/Locale;)V
  setLocale(locale: JavaLocale | null): void {
    this.fLocale$$BasicParserConfiguration = locale;
  }

  // @port java:org.apache.xerces.parsers.BasicParserConfiguration#reset()V
  protected reset(): void {
    const n = this.fComponents$$BasicParserConfiguration!.size();
    for (let n2 = 0; n2 < n; n2++) {
      const xMLComponent = this.fComponents$$BasicParserConfiguration!.elementAt(n2);
      xMLComponent.reset$O(this);
    }
  }

  // @port java:org.apache.xerces.parsers.BasicParserConfiguration#checkProperty(Ljava/lang/String;)V
  protected override checkProperty(string: string | null): void {
    if (deref(string).startsWith("http://xml.org/sax/properties/")) {
      const string2 = javaSubstring(string!, "http://xml.org/sax/properties/".length);
      if (string2 === "xml-string") {
        throw XMLConfigurationException.new$HS(1, string);
      }
    }
    super.checkProperty(string);
  }
}

registerClass(BasicParserConfiguration);
