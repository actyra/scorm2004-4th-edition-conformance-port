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
// Translated from port/decompiled/vineflower/xercesImpl/org/apache/xerces/impl/dtd/XMLDTDProcessor.java,
// checked against CFR's text and the bytecode (javap -c -p).
//
// @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor
//
// Whole: every method of the class is in the slice (43), with every field but fLocale, which nothing reads
// or writes (javap), so it is left out. fPerformValidation is read (startParameterEntity) but never written, so it
// is always false and startParameterEntity's standalone check is dead; it is exempted there. The check itself,
// checkStandaloneEntityRef, is reached from XMLDTDValidator.startGeneralEntity.
//
// The DTD filter between the scanner and the grammar: each DTD and
// content-model event goes to the active DTDGrammar, when there is one, then to the next handler. With
// validation on, it also checks what the grammar does not: an element declared twice, an attribute declared
// twice (a warning when warn-on-duplicate-attdef is set), more than one ID or NOTATION attribute on an
// element, an ID attribute with a default, an attribute default that is not a valid value of its type, a
// type twice in mixed content, and, at endDTD, the notations named by unparsed entities and NOTATION
// attributes that were never declared.
//
// endDTD reports the undeclared notations in the order of two Hashtables' keys(); JavaHashtable has the
// JDK's bucket layout (src/java/Hashtable.ts), so the order is Java's.
//
// Casts. reset's casts of the component manager's properties are checked with javaCheckCast: the error
// reporter, symbol table and grammar pool casts throw ClassCastException for another class, and the
// validator's is caught (a property of another class leaves fValidator null), as the original's catch of
// ClassCastException does. endDTD's casts of the Hashtables' keys and values are not checked (cast C32,
// translation-conventions.md): the tables are private, and every put writes a String key and a String value.
// attributeDecl's reads of fTableOfIDAttributeNames and fTableOfNOTATIONAttributeNames are the same.
//
// Identity. attributeDecl compares the attribute type and default type with XMLSymbols' constants by ==:
// the scanner passes those same symbols (ledger/xerces-identity.json), so === on content agrees.
//
// The fields are protected or private in Java; the package-private and protected members that
// XMLDTDValidator calls (checkStandaloneEntityRef) are public here, as TypeScript has no package access.
// XMLDTDValidator and this class refer to each other: reset casts the validator property to XMLDTDValidator
// and calls getGrammarBucket, and XMLDTDValidator calls checkStandaloneEntityRef. Neither module uses the
// other while it loads, so the import cycle is safe.
import { registerClass } from "../../../../../java/classes.ts";
import { JavaHashtable } from "../../../../../java/Hashtable.ts";
import { readChar, writeChar } from "../../../../../java/chars.ts";
import { caught, deref, isJava, javaCheckCast, JavaVector, StringTokenizer } from "../../../../../java/runtime.ts";
import { XMLErrorReporter } from "../XMLErrorReporter.ts";
import { SymbolTable } from "../../util/SymbolTable.ts";
import { XMLChar } from "../../util/XMLChar.ts";
import { XMLSymbols } from "../../util/XMLSymbols.ts";
import type { Augmentations } from "../../xni/Augmentations.ts";
import type { Grammar } from "../../xni/grammars/Grammar.ts";
import { isXMLGrammarPool, type XMLGrammarPool } from "../../xni/grammars/XMLGrammarPool.ts";
import type { XMLDTDContentModelHandler } from "../../xni/XMLDTDContentModelHandler.ts";
import type { XMLDTDHandler } from "../../xni/XMLDTDHandler.ts";
import type { XMLLocator } from "../../xni/XMLLocator.ts";
import type { XMLResourceIdentifier } from "../../xni/XMLResourceIdentifier.ts";
import type { XMLString } from "../../xni/XMLString.ts";
import type { XMLComponent } from "../../xni/parser/XMLComponent.ts";
import type { XMLComponentManager } from "../../xni/parser/XMLComponentManager.ts";
import type { XMLDTDContentModelFilter } from "../../xni/parser/XMLDTDContentModelFilter.ts";
import type { XMLDTDFilter } from "../../xni/parser/XMLDTDFilter.ts";
import type { DTDGrammar } from "./DTDGrammar.ts";
import type { DTDGrammarBucket } from "./DTDGrammarBucket.ts";
import { XMLDTDValidator } from "./XMLDTDValidator.ts";
import { XMLEntityDecl } from "./XMLEntityDecl.ts";

const isXMLErrorReporter = (o: unknown): o is XMLErrorReporter => o instanceof XMLErrorReporter;
const isSymbolTable = (o: unknown): o is SymbolTable => o instanceof SymbolTable;
const isXMLDTDValidator = (o: unknown): o is XMLDTDValidator => o instanceof XMLDTDValidator;

export class XMLDTDProcessor implements XMLComponent, XMLDTDFilter, XMLDTDContentModelFilter {
  static readonly $javaName: string = "org.apache.xerces.impl.dtd.XMLDTDProcessor";
  readonly $xmlComponent = true as const;

  protected static readonly VALIDATION: string = "http://xml.org/sax/features/validation";
  protected static readonly NOTIFY_CHAR_REFS: string = "http://apache.org/xml/features/scanner/notify-char-refs";
  protected static readonly WARN_ON_DUPLICATE_ATTDEF: string = "http://apache.org/xml/features/validation/warn-on-duplicate-attdef";
  protected static readonly SYMBOL_TABLE: string = "http://apache.org/xml/properties/internal/symbol-table";
  protected static readonly ERROR_REPORTER: string = "http://apache.org/xml/properties/internal/error-reporter";
  protected static readonly GRAMMAR_POOL: string = "http://apache.org/xml/properties/internal/grammar-pool";
  protected static readonly DTD_VALIDATOR: string = "http://apache.org/xml/properties/internal/validator/dtd";
  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#RECOGNIZED_FEATURES:[Ljava/lang/String;
  private static RECOGNIZED_FEATURES: string[] | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#RECOGNIZED_PROPERTIES:[Ljava/lang/String;
  private static RECOGNIZED_PROPERTIES: string[] | null = null;

  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#fValidation:Z
  protected fValidation$$XMLDTDProcessor: boolean = false;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#fDTDValidation:Z
  protected fDTDValidation$$XMLDTDProcessor: boolean = false;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#fWarnDuplicateAttdef:Z
  protected fWarnDuplicateAttdef$$XMLDTDProcessor: boolean = false;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#fSymbolTable:Lorg/apache/xerces/util/SymbolTable;
  protected fSymbolTable$$XMLDTDProcessor: SymbolTable | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#fErrorReporter:Lorg/apache/xerces/impl/XMLErrorReporter;
  protected fErrorReporter$$XMLDTDProcessor: XMLErrorReporter | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#fGrammarBucket:Lorg/apache/xerces/impl/dtd/DTDGrammarBucket;
  protected fGrammarBucket$$XMLDTDProcessor: DTDGrammarBucket | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#fValidator:Lorg/apache/xerces/impl/dtd/XMLDTDValidator;
  protected fValidator: XMLDTDValidator | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#fGrammarPool:Lorg/apache/xerces/xni/grammars/XMLGrammarPool;
  protected fGrammarPool$$XMLDTDProcessor: XMLGrammarPool | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#fDTDHandler:Lorg/apache/xerces/xni/XMLDTDHandler;
  protected fDTDHandler$$XMLDTDProcessor: XMLDTDHandler | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#fDTDContentModelHandler:Lorg/apache/xerces/xni/XMLDTDContentModelHandler;
  protected fDTDContentModelHandler$$XMLDTDProcessor: XMLDTDContentModelHandler | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#fDTDGrammar:Lorg/apache/xerces/impl/dtd/DTDGrammar;
  protected fDTDGrammar$$XMLDTDProcessor: DTDGrammar | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#fPerformValidation:Z
  private fPerformValidation$$XMLDTDProcessor: boolean = false;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#fInDTDIgnore:Z
  protected fInDTDIgnore: boolean = false;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#fMixed:Z
  private fMixed$$XMLDTDProcessor: boolean = false;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#fEntityDecl:Lorg/apache/xerces/impl/dtd/XMLEntityDecl;
  private fEntityDecl$$XMLDTDProcessor: XMLEntityDecl | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#fNDataDeclNotations:Ljava/util/Hashtable;
  private fNDataDeclNotations: JavaHashtable<string, string> | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#fDTDElementDeclName:Ljava/lang/String;
  private fDTDElementDeclName: string | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#fMixedElementTypes:Ljava/util/Vector;
  private fMixedElementTypes: JavaVector<string | null> | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#fDTDElementDecls:Ljava/util/Vector;
  private fDTDElementDecls: JavaVector<string | null> | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#fTableOfIDAttributeNames:Ljava/util/Hashtable;
  private fTableOfIDAttributeNames: JavaHashtable<string, string> | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#fTableOfNOTATIONAttributeNames:Ljava/util/Hashtable;
  private fTableOfNOTATIONAttributeNames: JavaHashtable<string, string> | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#fNotationEnumVals:Ljava/util/Hashtable;
  private fNotationEnumVals: JavaHashtable<string, string> | null = null;

  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#<clinit>()V
  static $clinit(): void {
    XMLDTDProcessor.RECOGNIZED_FEATURES = ["http://xml.org/sax/features/validation", "http://apache.org/xml/features/validation/warn-on-duplicate-attdef", "http://apache.org/xml/features/scanner/notify-char-refs"];
    XMLDTDProcessor.RECOGNIZED_PROPERTIES = ["http://apache.org/xml/properties/internal/symbol-table", "http://apache.org/xml/properties/internal/error-reporter", "http://apache.org/xml/properties/internal/grammar-pool", "http://apache.org/xml/properties/internal/validator/dtd"];
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
    this.fEntityDecl$$XMLDTDProcessor = XMLEntityDecl.new$();
    this.fNDataDeclNotations = new JavaHashtable<string, string>();
    this.fDTDElementDeclName = null;
    this.fMixedElementTypes = JavaVector.new$() as JavaVector<string | null>;
    this.fDTDElementDecls = JavaVector.new$() as JavaVector<string | null>;
  }
  static new$(): XMLDTDProcessor {
    const o = new XMLDTDProcessor();
    o.init$();
    return o;
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#reset(Lorg/apache/xerces/xni/parser/XMLComponentManager;)V
  reset$O(xMLComponentManager: XMLComponentManager | null): void {
    try {
      this.fValidation$$XMLDTDProcessor = deref(xMLComponentManager).getFeature("http://xml.org/sax/features/validation");
    } catch (e) {
      caught(e, "XMLConfigurationException");
      this.fValidation$$XMLDTDProcessor = false;
    }
    try {
      this.fDTDValidation$$XMLDTDProcessor = !xMLComponentManager!.getFeature("http://apache.org/xml/features/validation/schema");
    } catch (e) {
      caught(e, "XMLConfigurationException");
      this.fDTDValidation$$XMLDTDProcessor = true;
    }
    try {
      this.fWarnDuplicateAttdef$$XMLDTDProcessor = xMLComponentManager!.getFeature("http://apache.org/xml/features/validation/warn-on-duplicate-attdef");
    } catch (e) {
      caught(e, "XMLConfigurationException");
      this.fWarnDuplicateAttdef$$XMLDTDProcessor = false;
    }
    this.fErrorReporter$$XMLDTDProcessor = javaCheckCast(xMLComponentManager!.getProperty("http://apache.org/xml/properties/internal/error-reporter"), isXMLErrorReporter, "org.apache.xerces.impl.XMLErrorReporter");
    this.fSymbolTable$$XMLDTDProcessor = javaCheckCast(xMLComponentManager!.getProperty("http://apache.org/xml/properties/internal/symbol-table"), isSymbolTable, "org.apache.xerces.util.SymbolTable");
    try {
      this.fGrammarPool$$XMLDTDProcessor = javaCheckCast(xMLComponentManager!.getProperty("http://apache.org/xml/properties/internal/grammar-pool"), isXMLGrammarPool, "org.apache.xerces.xni.grammars.XMLGrammarPool");
    } catch (e) {
      caught(e, "XMLConfigurationException");
      this.fGrammarPool$$XMLDTDProcessor = null;
    }
    try {
      this.fValidator = javaCheckCast(xMLComponentManager!.getProperty("http://apache.org/xml/properties/internal/validator/dtd"), isXMLDTDValidator, "org.apache.xerces.impl.dtd.XMLDTDValidator");
    } catch (e) {
      if (!isJava(e, "XMLConfigurationException") && !isJava(e, "ClassCastException")) throw e;
      this.fValidator = null;
    }
    if (this.fValidator !== null) {
      this.fGrammarBucket$$XMLDTDProcessor = this.fValidator.getGrammarBucket();
    } else {
      this.fGrammarBucket$$XMLDTDProcessor = null;
    }
    this.reset$();
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#reset()V
  protected reset$(): void {
    this.fDTDGrammar$$XMLDTDProcessor = null;
    this.fInDTDIgnore = false;
    deref(this.fNDataDeclNotations).clear();
    this.init$$XMLDTDProcessor();
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#getRecognizedFeatures()[Ljava/lang/String;
  getRecognizedFeatures(): string[] | null {
    return XMLDTDProcessor.RECOGNIZED_FEATURES!.slice();
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#setFeature(Ljava/lang/String;Z)V
  setFeature(_string: string | null, _bl: boolean): void {}

  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#getRecognizedProperties()[Ljava/lang/String;
  getRecognizedProperties(): string[] | null {
    return XMLDTDProcessor.RECOGNIZED_PROPERTIES!.slice();
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#setProperty(Ljava/lang/String;Ljava/lang/Object;)V
  setProperty(_string: string | null, _object: unknown): void {}

  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#setDTDHandler(Lorg/apache/xerces/xni/XMLDTDHandler;)V
  setDTDHandler$XMLDTDHandler(xMLDTDHandler: XMLDTDHandler | null): void {
    this.fDTDHandler$$XMLDTDProcessor = xMLDTDHandler;
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#setDTDContentModelHandler(Lorg/apache/xerces/xni/XMLDTDContentModelHandler;)V
  setDTDContentModelHandler(xMLDTDContentModelHandler: XMLDTDContentModelHandler | null): void {
    this.fDTDContentModelHandler$$XMLDTDProcessor = xMLDTDContentModelHandler;
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#startExternalSubset(Lorg/apache/xerces/xni/XMLResourceIdentifier;Lorg/apache/xerces/xni/Augmentations;)V
  startExternalSubset(xMLResourceIdentifier: XMLResourceIdentifier | null, augmentations: Augmentations | null): void {
    if (this.fDTDGrammar$$XMLDTDProcessor !== null) {
      this.fDTDGrammar$$XMLDTDProcessor.startExternalSubset(xMLResourceIdentifier, augmentations);
    }
    if (this.fDTDHandler$$XMLDTDProcessor !== null) {
      this.fDTDHandler$$XMLDTDProcessor.startExternalSubset(xMLResourceIdentifier, augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#endExternalSubset(Lorg/apache/xerces/xni/Augmentations;)V
  endExternalSubset(augmentations: Augmentations | null): void {
    if (this.fDTDGrammar$$XMLDTDProcessor !== null) {
      this.fDTDGrammar$$XMLDTDProcessor.endExternalSubset(augmentations);
    }
    if (this.fDTDHandler$$XMLDTDProcessor !== null) {
      this.fDTDHandler$$XMLDTDProcessor.endExternalSubset(augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#checkStandaloneEntityRef(Ljava/lang/String;Lorg/apache/xerces/impl/dtd/DTDGrammar;Lorg/apache/xerces/impl/dtd/XMLEntityDecl;Lorg/apache/xerces/impl/XMLErrorReporter;)V
  static checkStandaloneEntityRef(string: string | null, dTDGrammar: DTDGrammar | null, xMLEntityDecl: XMLEntityDecl | null, xMLErrorReporter: XMLErrorReporter | null): void {
    const n = deref(dTDGrammar).getEntityDeclIndex(string);
    if (n > -1) {
      dTDGrammar!.getEntityDecl(n, xMLEntityDecl);
      if (deref(xMLEntityDecl).inExternal) {
        deref(xMLErrorReporter).reportError$SSAOH("http://www.w3.org/TR/1998/REC-xml-19980210", "MSG_REFERENCE_TO_EXTERNALLY_DECLARED_ENTITY_WHEN_STANDALONE", [string], 1);
      }
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#comment(Lorg/apache/xerces/xni/XMLString;Lorg/apache/xerces/xni/Augmentations;)V
  comment(xMLString: XMLString | null, augmentations: Augmentations | null): void {
    if (this.fDTDGrammar$$XMLDTDProcessor !== null) {
      this.fDTDGrammar$$XMLDTDProcessor.comment(xMLString, augmentations);
    }
    if (this.fDTDHandler$$XMLDTDProcessor !== null) {
      this.fDTDHandler$$XMLDTDProcessor.comment(xMLString, augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#processingInstruction(Ljava/lang/String;Lorg/apache/xerces/xni/XMLString;Lorg/apache/xerces/xni/Augmentations;)V
  processingInstruction(string: string | null, xMLString: XMLString | null, augmentations: Augmentations | null): void {
    if (this.fDTDGrammar$$XMLDTDProcessor !== null) {
      this.fDTDGrammar$$XMLDTDProcessor.processingInstruction(string, xMLString, augmentations);
    }
    if (this.fDTDHandler$$XMLDTDProcessor !== null) {
      this.fDTDHandler$$XMLDTDProcessor.processingInstruction(string, xMLString, augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#startDTD(Lorg/apache/xerces/xni/XMLLocator;Lorg/apache/xerces/xni/Augmentations;)V
  startDTD(xMLLocator: XMLLocator | null, augmentations: Augmentations | null): void {
    deref(this.fNDataDeclNotations).clear();
    deref(this.fDTDElementDecls).removeAllElements();
    if (!deref(deref(this.fGrammarBucket$$XMLDTDProcessor).getActiveGrammar()).isImmutable()) {
      this.fDTDGrammar$$XMLDTDProcessor = this.fGrammarBucket$$XMLDTDProcessor!.getActiveGrammar();
    }
    if (this.fDTDGrammar$$XMLDTDProcessor !== null) {
      this.fDTDGrammar$$XMLDTDProcessor.startDTD(xMLLocator, augmentations);
    }
    if (this.fDTDHandler$$XMLDTDProcessor !== null) {
      this.fDTDHandler$$XMLDTDProcessor.startDTD(xMLLocator, augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#ignoredCharacters(Lorg/apache/xerces/xni/XMLString;Lorg/apache/xerces/xni/Augmentations;)V
  ignoredCharacters(xMLString: XMLString | null, augmentations: Augmentations | null): void {
    if (this.fDTDGrammar$$XMLDTDProcessor !== null) {
      this.fDTDGrammar$$XMLDTDProcessor.ignoredCharacters(xMLString, augmentations);
    }
    if (this.fDTDHandler$$XMLDTDProcessor !== null) {
      this.fDTDHandler$$XMLDTDProcessor.ignoredCharacters(xMLString, augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#textDecl(Ljava/lang/String;Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  textDecl$SSO(string: string | null, string2: string | null, augmentations: Augmentations | null): void {
    if (this.fDTDGrammar$$XMLDTDProcessor !== null) {
      this.fDTDGrammar$$XMLDTDProcessor.textDecl$SSO(string, string2, augmentations);
    }
    if (this.fDTDHandler$$XMLDTDProcessor !== null) {
      this.fDTDHandler$$XMLDTDProcessor.textDecl$SSO(string, string2, augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#startParameterEntity(Ljava/lang/String;Lorg/apache/xerces/xni/XMLResourceIdentifier;Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  startParameterEntity(string: string | null, xMLResourceIdentifier: XMLResourceIdentifier | null, string2: string | null, augmentations: Augmentations | null): void {
    // Dead in the original: nothing writes fPerformValidation (javap -c -p: a getfield here, no putfield anywhere), so it stays false and the standalone check never runs here.
    /* node:coverage ignore next */
    if (this.fPerformValidation$$XMLDTDProcessor && this.fDTDGrammar$$XMLDTDProcessor !== null && deref(this.fGrammarBucket$$XMLDTDProcessor).getStandalone()) { XMLDTDProcessor.checkStandaloneEntityRef(string, this.fDTDGrammar$$XMLDTDProcessor, this.fEntityDecl$$XMLDTDProcessor, this.fErrorReporter$$XMLDTDProcessor); }
    if (this.fDTDGrammar$$XMLDTDProcessor !== null) {
      this.fDTDGrammar$$XMLDTDProcessor.startParameterEntity(string, xMLResourceIdentifier, string2, augmentations);
    }
    if (this.fDTDHandler$$XMLDTDProcessor !== null) {
      this.fDTDHandler$$XMLDTDProcessor.startParameterEntity(string, xMLResourceIdentifier, string2, augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#endParameterEntity(Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  endParameterEntity(string: string | null, augmentations: Augmentations | null): void {
    if (this.fDTDGrammar$$XMLDTDProcessor !== null) {
      this.fDTDGrammar$$XMLDTDProcessor.endParameterEntity(string, augmentations);
    }
    if (this.fDTDHandler$$XMLDTDProcessor !== null) {
      this.fDTDHandler$$XMLDTDProcessor.endParameterEntity(string, augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#elementDecl(Ljava/lang/String;Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  elementDecl(string: string | null, string2: string | null, augmentations: Augmentations | null): void {
    if (this.fValidation$$XMLDTDProcessor) {
      if (deref(this.fDTDElementDecls).contains(string)) {
        deref(this.fErrorReporter$$XMLDTDProcessor).reportError$SSAOH("http://www.w3.org/TR/1998/REC-xml-19980210", "MSG_ELEMENT_ALREADY_DECLARED", [string], 1);
      } else {
        this.fDTDElementDecls!.addElement(string);
      }
    }
    if (this.fDTDGrammar$$XMLDTDProcessor !== null) {
      this.fDTDGrammar$$XMLDTDProcessor.elementDecl(string, string2, augmentations);
    }
    if (this.fDTDHandler$$XMLDTDProcessor !== null) {
      this.fDTDHandler$$XMLDTDProcessor.elementDecl(string, string2, augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#startAttlist(Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  startAttlist(string: string | null, augmentations: Augmentations | null): void {
    if (this.fDTDGrammar$$XMLDTDProcessor !== null) {
      this.fDTDGrammar$$XMLDTDProcessor.startAttlist(string, augmentations);
    }
    if (this.fDTDHandler$$XMLDTDProcessor !== null) {
      this.fDTDHandler$$XMLDTDProcessor.startAttlist(string, augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#attributeDecl(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;[Ljava/lang/String;Ljava/lang/String;Lorg/apache/xerces/xni/XMLString;Lorg/apache/xerces/xni/XMLString;Lorg/apache/xerces/xni/Augmentations;)V
  attributeDecl(
    string: string | null,
    string2: string | null,
    string3: string | null,
    stringArray: readonly (string | null)[] | null,
    string4: string | null,
    xMLString: XMLString | null,
    xMLString2: XMLString | null,
    augmentations: Augmentations | null,
  ): void {
    if (string3 !== XMLSymbols.fCDATASymbol && xMLString !== null) {
      this.normalizeDefaultAttrValue(xMLString);
    }
    if (this.fValidation$$XMLDTDProcessor) {
      let bl = false;
      const dTDGrammar = this.fDTDGrammar$$XMLDTDProcessor !== null ? this.fDTDGrammar$$XMLDTDProcessor : deref(this.fGrammarBucket$$XMLDTDProcessor).getActiveGrammar();
      const n = deref(dTDGrammar).getElementDeclIndex$S(string);
      if (dTDGrammar!.getAttributeDeclIndex(n, string2) !== -1) {
        bl = true;
        if (this.fWarnDuplicateAttdef$$XMLDTDProcessor) {
          deref(this.fErrorReporter$$XMLDTDProcessor).reportError$SSAOH("http://www.w3.org/TR/1998/REC-xml-19980210", "MSG_DUPLICATE_ATTRIBUTE_DEFINITION", [string, string2], 0);
        }
      }
      if (string3 === XMLSymbols.fIDSymbol) {
        if (xMLString !== null && xMLString.length !== 0 && (string4 === null || (string4 !== XMLSymbols.fIMPLIEDSymbol && string4 !== XMLSymbols.fREQUIREDSymbol))) {
          deref(this.fErrorReporter$$XMLDTDProcessor).reportError$SSAOH("http://www.w3.org/TR/1998/REC-xml-19980210", "IDDefaultTypeInvalid", [string2], 1);
        }
        if (!deref(this.fTableOfIDAttributeNames).containsKey(string!)) {
          this.fTableOfIDAttributeNames!.put(string!, string2!);
        } else if (!bl) {
          const string5 = this.fTableOfIDAttributeNames!.get(string!);
          deref(this.fErrorReporter$$XMLDTDProcessor).reportError$SSAOH("http://www.w3.org/TR/1998/REC-xml-19980210", "MSG_MORE_THAN_ONE_ID_ATTRIBUTE", [string, string5, string2], 1);
        }
      }
      if (string3 === XMLSymbols.fNOTATIONSymbol) {
        for (let i = 0; i < deref(stringArray).length; i++) {
          deref(this.fNotationEnumVals).put(stringArray![i]!, string2!);
        }
        if (!deref(this.fTableOfNOTATIONAttributeNames).containsKey(string!)) {
          this.fTableOfNOTATIONAttributeNames!.put(string!, string2!);
        } else if (!bl) {
          const string6 = this.fTableOfNOTATIONAttributeNames!.get(string!);
          deref(this.fErrorReporter$$XMLDTDProcessor).reportError$SSAOH("http://www.w3.org/TR/1998/REC-xml-19980210", "MSG_MORE_THAN_ONE_NOTATION_ATTRIBUTE", [string, string6, string2], 1);
        }
      }
      let bl2 = true;
      if (xMLString !== null && (string4 === null || (string4 !== null && string4 === XMLSymbols.fFIXEDSymbol))) {
        const string7 = xMLString.toString();
        if (string3 !== XMLSymbols.fNMTOKENSSymbol && string3 !== XMLSymbols.fENTITIESSymbol && string3 !== XMLSymbols.fIDREFSSymbol) {
          if (string3 !== XMLSymbols.fENTITYSymbol && string3 !== XMLSymbols.fIDSymbol && string3 !== XMLSymbols.fIDREFSymbol && string3 !== XMLSymbols.fNOTATIONSymbol) {
            if ((string3 === XMLSymbols.fNMTOKENSymbol || string3 === XMLSymbols.fENUMERATIONSymbol) && !XMLChar.isValidNmtoken(string7)) {
              bl2 = false;
            }
          } else if (!XMLChar.isValidName(string7)) {
            bl2 = false;
          }
          if (string3 === XMLSymbols.fNOTATIONSymbol || string3 === XMLSymbols.fENUMERATIONSymbol) {
            bl2 = false;
            for (let i = 0; i < deref(stringArray).length; i++) {
              if (xMLString.equals$S(stringArray![i])) {
                bl2 = true;
              }
            }
          }
        } else {
          const stringTokenizer = new StringTokenizer(string7);
          if (stringTokenizer.hasMoreTokens()) {
            do {
              const string8 = stringTokenizer.nextToken();
              if (string3 === XMLSymbols.fNMTOKENSSymbol) {
                if (!XMLChar.isValidNmtoken(string8)) {
                  bl2 = false;
                  break;
                }
              } else if ((string3 === XMLSymbols.fENTITIESSymbol || string3 === XMLSymbols.fIDREFSSymbol) && !XMLChar.isValidName(string8)) {
                bl2 = false;
                break;
              }
            } while (stringTokenizer.hasMoreTokens());
          }
        }
        if (!bl2) {
          deref(this.fErrorReporter$$XMLDTDProcessor).reportError$SSAOH("http://www.w3.org/TR/1998/REC-xml-19980210", "MSG_ATT_DEFAULT_INVALID", [string2, string7], 1);
        }
      }
    }
    if (this.fDTDGrammar$$XMLDTDProcessor !== null) {
      this.fDTDGrammar$$XMLDTDProcessor.attributeDecl(string, string2, string3, stringArray, string4, xMLString, xMLString2, augmentations);
    }
    if (this.fDTDHandler$$XMLDTDProcessor !== null) {
      this.fDTDHandler$$XMLDTDProcessor.attributeDecl(string, string2, string3, stringArray, string4, xMLString, xMLString2, augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#endAttlist(Lorg/apache/xerces/xni/Augmentations;)V
  endAttlist(augmentations: Augmentations | null): void {
    if (this.fDTDGrammar$$XMLDTDProcessor !== null) {
      this.fDTDGrammar$$XMLDTDProcessor.endAttlist(augmentations);
    }
    if (this.fDTDHandler$$XMLDTDProcessor !== null) {
      this.fDTDHandler$$XMLDTDProcessor.endAttlist(augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#internalEntityDecl(Ljava/lang/String;Lorg/apache/xerces/xni/XMLString;Lorg/apache/xerces/xni/XMLString;Lorg/apache/xerces/xni/Augmentations;)V
  internalEntityDecl(string: string | null, xMLString: XMLString | null, xMLString2: XMLString | null, augmentations: Augmentations | null): void {
    const dTDGrammar = this.fDTDGrammar$$XMLDTDProcessor !== null ? this.fDTDGrammar$$XMLDTDProcessor : deref(this.fGrammarBucket$$XMLDTDProcessor).getActiveGrammar();
    const n = deref(dTDGrammar).getEntityDeclIndex(string);
    if (n === -1) {
      if (this.fDTDGrammar$$XMLDTDProcessor !== null) {
        this.fDTDGrammar$$XMLDTDProcessor.internalEntityDecl(string, xMLString, xMLString2, augmentations);
      }
      if (this.fDTDHandler$$XMLDTDProcessor !== null) {
        this.fDTDHandler$$XMLDTDProcessor.internalEntityDecl(string, xMLString, xMLString2, augmentations);
      }
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#externalEntityDecl(Ljava/lang/String;Lorg/apache/xerces/xni/XMLResourceIdentifier;Lorg/apache/xerces/xni/Augmentations;)V
  externalEntityDecl(string: string | null, xMLResourceIdentifier: XMLResourceIdentifier | null, augmentations: Augmentations | null): void {
    const dTDGrammar = this.fDTDGrammar$$XMLDTDProcessor !== null ? this.fDTDGrammar$$XMLDTDProcessor : deref(this.fGrammarBucket$$XMLDTDProcessor).getActiveGrammar();
    const n = deref(dTDGrammar).getEntityDeclIndex(string);
    if (n === -1) {
      if (this.fDTDGrammar$$XMLDTDProcessor !== null) {
        this.fDTDGrammar$$XMLDTDProcessor.externalEntityDecl(string, xMLResourceIdentifier, augmentations);
      }
      if (this.fDTDHandler$$XMLDTDProcessor !== null) {
        this.fDTDHandler$$XMLDTDProcessor.externalEntityDecl(string, xMLResourceIdentifier, augmentations);
      }
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#unparsedEntityDecl(Ljava/lang/String;Lorg/apache/xerces/xni/XMLResourceIdentifier;Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  unparsedEntityDecl(string: string | null, xMLResourceIdentifier: XMLResourceIdentifier | null, string2: string | null, augmentations: Augmentations | null): void {
    if (this.fValidation$$XMLDTDProcessor) {
      deref(this.fNDataDeclNotations).put(string!, string2!);
    }
    if (this.fDTDGrammar$$XMLDTDProcessor !== null) {
      this.fDTDGrammar$$XMLDTDProcessor.unparsedEntityDecl(string, xMLResourceIdentifier, string2, augmentations);
    }
    if (this.fDTDHandler$$XMLDTDProcessor !== null) {
      this.fDTDHandler$$XMLDTDProcessor.unparsedEntityDecl(string, xMLResourceIdentifier, string2, augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#notationDecl(Ljava/lang/String;Lorg/apache/xerces/xni/XMLResourceIdentifier;Lorg/apache/xerces/xni/Augmentations;)V
  notationDecl(string: string | null, xMLResourceIdentifier: XMLResourceIdentifier | null, augmentations: Augmentations | null): void {
    if (this.fDTDGrammar$$XMLDTDProcessor !== null) {
      this.fDTDGrammar$$XMLDTDProcessor.notationDecl(string, xMLResourceIdentifier, augmentations);
    }
    if (this.fDTDHandler$$XMLDTDProcessor !== null) {
      this.fDTDHandler$$XMLDTDProcessor.notationDecl(string, xMLResourceIdentifier, augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#startConditional(SLorg/apache/xerces/xni/Augmentations;)V
  startConditional(s: number, augmentations: Augmentations | null): void {
    this.fInDTDIgnore = s === 1;
    if (this.fDTDGrammar$$XMLDTDProcessor !== null) {
      this.fDTDGrammar$$XMLDTDProcessor.startConditional(s, augmentations);
    }
    if (this.fDTDHandler$$XMLDTDProcessor !== null) {
      this.fDTDHandler$$XMLDTDProcessor.startConditional(s, augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#endConditional(Lorg/apache/xerces/xni/Augmentations;)V
  endConditional(augmentations: Augmentations | null): void {
    this.fInDTDIgnore = false;
    if (this.fDTDGrammar$$XMLDTDProcessor !== null) {
      this.fDTDGrammar$$XMLDTDProcessor.endConditional(augmentations);
    }
    if (this.fDTDHandler$$XMLDTDProcessor !== null) {
      this.fDTDHandler$$XMLDTDProcessor.endConditional(augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#endDTD(Lorg/apache/xerces/xni/Augmentations;)V
  endDTD(augmentations: Augmentations | null): void {
    if (this.fDTDGrammar$$XMLDTDProcessor !== null) {
      this.fDTDGrammar$$XMLDTDProcessor.endDTD(augmentations);
      if (this.fGrammarPool$$XMLDTDProcessor !== null) {
        this.fGrammarPool$$XMLDTDProcessor.cacheGrammars("http://www.w3.org/TR/REC-xml", [this.fDTDGrammar$$XMLDTDProcessor as Grammar]);
      }
    }
    if (this.fValidation$$XMLDTDProcessor) {
      const dTDGrammar = this.fDTDGrammar$$XMLDTDProcessor !== null ? this.fDTDGrammar$$XMLDTDProcessor : deref(this.fGrammarBucket$$XMLDTDProcessor).getActiveGrammar();
      const enumeration = deref(this.fNDataDeclNotations).keys();
      while (enumeration.hasMoreElements()) {
        const string = enumeration.nextElement();
        const string2 = this.fNDataDeclNotations!.get(string);
        if (deref(dTDGrammar).getNotationDeclIndex(string2) === -1) {
          deref(this.fErrorReporter$$XMLDTDProcessor).reportError$SSAOH("http://www.w3.org/TR/1998/REC-xml-19980210", "MSG_NOTATION_NOT_DECLARED_FOR_UNPARSED_ENTITYDECL", [string, string2], 1);
        }
      }
      const enumeration2 = deref(this.fNotationEnumVals).keys();
      while (enumeration2.hasMoreElements()) {
        const string3 = enumeration2.nextElement();
        const string4 = this.fNotationEnumVals!.get(string3);
        if (deref(dTDGrammar).getNotationDeclIndex(string3) === -1) {
          deref(this.fErrorReporter$$XMLDTDProcessor).reportError$SSAOH("http://www.w3.org/TR/1998/REC-xml-19980210", "MSG_NOTATION_NOT_DECLARED_FOR_NOTATIONTYPE_ATTRIBUTE", [string4, string3], 1);
        }
      }
      this.fTableOfIDAttributeNames = null;
      this.fTableOfNOTATIONAttributeNames = null;
    }
    if (this.fDTDHandler$$XMLDTDProcessor !== null) {
      this.fDTDHandler$$XMLDTDProcessor.endDTD(augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#startContentModel(Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  startContentModel$SO(string: string | null, augmentations: Augmentations | null): void {
    if (this.fValidation$$XMLDTDProcessor) {
      this.fDTDElementDeclName = string;
      deref(this.fMixedElementTypes).removeAllElements();
    }
    if (this.fDTDGrammar$$XMLDTDProcessor !== null) {
      this.fDTDGrammar$$XMLDTDProcessor.startContentModel$SO(string, augmentations);
    }
    if (this.fDTDContentModelHandler$$XMLDTDProcessor !== null) {
      this.fDTDContentModelHandler$$XMLDTDProcessor.startContentModel$SO(string, augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#any(Lorg/apache/xerces/xni/Augmentations;)V
  any(augmentations: Augmentations | null): void {
    if (this.fDTDGrammar$$XMLDTDProcessor !== null) {
      this.fDTDGrammar$$XMLDTDProcessor.any(augmentations);
    }
    if (this.fDTDContentModelHandler$$XMLDTDProcessor !== null) {
      this.fDTDContentModelHandler$$XMLDTDProcessor.any(augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#empty(Lorg/apache/xerces/xni/Augmentations;)V
  empty(augmentations: Augmentations | null): void {
    if (this.fDTDGrammar$$XMLDTDProcessor !== null) {
      this.fDTDGrammar$$XMLDTDProcessor.empty(augmentations);
    }
    if (this.fDTDContentModelHandler$$XMLDTDProcessor !== null) {
      this.fDTDContentModelHandler$$XMLDTDProcessor.empty(augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#startGroup(Lorg/apache/xerces/xni/Augmentations;)V
  startGroup(augmentations: Augmentations | null): void {
    this.fMixed$$XMLDTDProcessor = false;
    if (this.fDTDGrammar$$XMLDTDProcessor !== null) {
      this.fDTDGrammar$$XMLDTDProcessor.startGroup(augmentations);
    }
    if (this.fDTDContentModelHandler$$XMLDTDProcessor !== null) {
      this.fDTDContentModelHandler$$XMLDTDProcessor.startGroup(augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#pcdata(Lorg/apache/xerces/xni/Augmentations;)V
  pcdata(augmentations: Augmentations | null): void {
    this.fMixed$$XMLDTDProcessor = true;
    if (this.fDTDGrammar$$XMLDTDProcessor !== null) {
      this.fDTDGrammar$$XMLDTDProcessor.pcdata(augmentations);
    }
    if (this.fDTDContentModelHandler$$XMLDTDProcessor !== null) {
      this.fDTDContentModelHandler$$XMLDTDProcessor.pcdata(augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#element(Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  element(string: string | null, augmentations: Augmentations | null): void {
    if (this.fMixed$$XMLDTDProcessor && this.fValidation$$XMLDTDProcessor) {
      if (deref(this.fMixedElementTypes).contains(string)) {
        deref(this.fErrorReporter$$XMLDTDProcessor).reportError$SSAOH("http://www.w3.org/TR/1998/REC-xml-19980210", "DuplicateTypeInMixedContent", [this.fDTDElementDeclName, string], 1);
      } else {
        this.fMixedElementTypes!.addElement(string);
      }
    }
    if (this.fDTDGrammar$$XMLDTDProcessor !== null) {
      this.fDTDGrammar$$XMLDTDProcessor.element(string, augmentations);
    }
    if (this.fDTDContentModelHandler$$XMLDTDProcessor !== null) {
      this.fDTDContentModelHandler$$XMLDTDProcessor.element(string, augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#separator(SLorg/apache/xerces/xni/Augmentations;)V
  separator(s: number, augmentations: Augmentations | null): void {
    if (this.fDTDGrammar$$XMLDTDProcessor !== null) {
      this.fDTDGrammar$$XMLDTDProcessor.separator(s, augmentations);
    }
    if (this.fDTDContentModelHandler$$XMLDTDProcessor !== null) {
      this.fDTDContentModelHandler$$XMLDTDProcessor.separator(s, augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#occurrence(SLorg/apache/xerces/xni/Augmentations;)V
  occurrence(s: number, augmentations: Augmentations | null): void {
    if (this.fDTDGrammar$$XMLDTDProcessor !== null) {
      this.fDTDGrammar$$XMLDTDProcessor.occurrence(s, augmentations);
    }
    if (this.fDTDContentModelHandler$$XMLDTDProcessor !== null) {
      this.fDTDContentModelHandler$$XMLDTDProcessor.occurrence(s, augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#endGroup(Lorg/apache/xerces/xni/Augmentations;)V
  endGroup(augmentations: Augmentations | null): void {
    if (this.fDTDGrammar$$XMLDTDProcessor !== null) {
      this.fDTDGrammar$$XMLDTDProcessor.endGroup(augmentations);
    }
    if (this.fDTDContentModelHandler$$XMLDTDProcessor !== null) {
      this.fDTDContentModelHandler$$XMLDTDProcessor.endGroup(augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#endContentModel(Lorg/apache/xerces/xni/Augmentations;)V
  endContentModel$O(augmentations: Augmentations | null): void {
    if (this.fDTDGrammar$$XMLDTDProcessor !== null) {
      this.fDTDGrammar$$XMLDTDProcessor.endContentModel$O(augmentations);
    }
    if (this.fDTDContentModelHandler$$XMLDTDProcessor !== null) {
      this.fDTDContentModelHandler$$XMLDTDProcessor.endContentModel$O(augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#normalizeDefaultAttrValue(Lorg/apache/xerces/xni/XMLString;)Z
  private normalizeDefaultAttrValue(xMLString: XMLString): boolean {
    let bl = true;
    let n2 = xMLString.offset;
    const n3 = xMLString.offset + xMLString.length;
    for (let i = xMLString.offset; i < n3; i++) {
      if (readChar(xMLString.ch, i) === 0x20) {
        if (!bl) {
          writeChar(xMLString.ch, n2++, 0x20);
          bl = true;
        }
      } else {
        if (n2 !== i) {
          writeChar(xMLString.ch, n2, readChar(xMLString.ch, i));
        }
        n2++;
        bl = false;
      }
    }
    if (n2 !== n3) {
      if (bl) {
        n2--;
      }
      xMLString.length = n2 - xMLString.offset;
      return true;
    }
    return false;
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDProcessor#init()V
  private init$$XMLDTDProcessor(): void {
    if (this.fValidation$$XMLDTDProcessor) {
      if (this.fNotationEnumVals === null) {
        this.fNotationEnumVals = new JavaHashtable<string, string>();
      }
      this.fNotationEnumVals.clear();
      this.fTableOfIDAttributeNames = new JavaHashtable<string, string>();
      this.fTableOfNOTATIONAttributeNames = new JavaHashtable<string, string>();
    }
  }
}

registerClass(XMLDTDProcessor);
