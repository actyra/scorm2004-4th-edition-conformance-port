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
// Translated from port/decompiled/vineflower/xercesImpl/org/apache/xerces/parsers/DTDConfiguration.java,
// checked against CFR's text and the bytecode (javap -c -p).
//
// @port java:org.apache.xerces.parsers.DTDConfiguration
//
// Whole: every member the slice reaches (ledger/xerces-slice.json). Not in the slice, so not translated: the
// no-argument, SymbolTable and (SymbolTable, XMLGrammarPool) constructors (StandardParserConfiguration calls the
// three-argument one), and the field fLocator, which nothing reads.
//
// The DTD-validating configuration: its constructor makes the parts with the create methods (an entity manager,
// an error reporter whose locator is the entity scanner, the document scanner, the DTD scanner, the DTD
// processor, the DTD validator, the namespace binder, the datatype validator factory and a validation manager),
// sets each as its property and adds each component, in that order, so a later setFeature or setProperty
// reaches them in that order too. configurePipeline joins them scanner -> validator -> binder -> the document
// handler, and DTD scanner -> processor -> the DTD handlers, at each reset. parse(XMLInputSource) refuses a
// second parse while one runs (FWK005), sets the input source and parses it whole; parse(boolean) resets and
// gives the scanner the input source the first time, then scans complete or one step.
//
// Kept as the original has them:
// - FWK005 is thrown before parse's try, so its finally does not run: fParseInProgress stays true, and every
//   later parse refuses again.
// - fInputSource is cleared last in the first try, so when the reset or the scanner's setInputSource throws it
//   stays, and the next parse(boolean) starts on it again.
// - With no input source set, parse(boolean) scans with the scanner as it is: never reset, it ends in
//   NullPointerException.
// - Each finally clears fParseInProgress and closes the readers, whatever was thrown; an exception cleanup throws
//   replaces it.
// - configurePipeline's no-validator arm sets the binder's document source to the (null) validator.
//
// Dead in the original (exempted where they stand). The create methods here make every part, and no class in the
// slice overrides one: XML11Configuration and XMLGrammarCachingConfiguration, the jar's subclasses of
// StandardParserConfiguration, are outside it (and XML11Configuration's overrides return components too). So the
// null tests on the parts, the instanceof XMLComponent tests, the no-validator and no-processor arms and the
// message formatter already present are each one arm only. setLocale only assigns, so the constructor's catch of
// XNIException is dead. No callee declares a checked exception other than IOException, so each catch (Exception)
// that wraps one in an XNIException is dead; a JavaScript Error (a held arm's refusal, translation-conventions.md
// section 2) is not a Java exception and passes through caught unchanged.
import { registerClass } from "../../../../java/classes.ts";
import { JavaLocale } from "../../../../java/Locale.ts";
import { caught, deref, isJava, javaSubstring } from "../../../../java/runtime.ts";
import { XMLDocumentScannerImpl } from "../impl/XMLDocumentScannerImpl.ts";
import { XMLDTDScannerImpl } from "../impl/XMLDTDScannerImpl.ts";
import { XMLEntityManager } from "../impl/XMLEntityManager.ts";
import { XMLErrorReporter } from "../impl/XMLErrorReporter.ts";
import { XMLNamespaceBinder } from "../impl/XMLNamespaceBinder.ts";
import { XMLDTDProcessor } from "../impl/dtd/XMLDTDProcessor.ts";
import { XMLDTDValidator } from "../impl/dtd/XMLDTDValidator.ts";
import { DTDDVFactory } from "../impl/dv/DTDDVFactory.ts";
// DTDDVFactory.getInstance finds DTDDVFactoryImpl by name, so it must be registered: DTDDVFactory.ts cannot
// import it, since the implementation extends it (#120).
import "../impl/dv/dtd/DTDDVFactoryImpl.ts";
import { XMLMessageFormatter } from "../impl/msg/XMLMessageFormatter.ts";
import { ValidationManager } from "../impl/validation/ValidationManager.ts";
import type { SymbolTable } from "../util/SymbolTable.ts";
import { XNIException } from "../xni/XNIException.ts";
import type { XMLGrammarPool } from "../xni/grammars/XMLGrammarPool.ts";
import { isXMLComponent } from "../xni/parser/XMLComponent.ts";
import type { XMLComponentManager } from "../xni/parser/XMLComponentManager.ts";
import { XMLConfigurationException } from "../xni/parser/XMLConfigurationException.ts";
import type { XMLDocumentScanner } from "../xni/parser/XMLDocumentScanner.ts";
import type { XMLDTDScanner } from "../xni/parser/XMLDTDScanner.ts";
import type { XMLInputSource } from "../xni/parser/XMLInputSource.ts";
import type { XMLPullParserConfiguration } from "../xni/parser/XMLPullParserConfiguration.ts";
import { BasicParserConfiguration } from "./BasicParserConfiguration.ts";

export class DTDConfiguration extends BasicParserConfiguration implements XMLPullParserConfiguration {
  static override readonly $javaName: string = "org.apache.xerces.parsers.DTDConfiguration";

  protected static readonly WARN_ON_DUPLICATE_ATTDEF: string = "http://apache.org/xml/features/validation/warn-on-duplicate-attdef";
  protected static readonly WARN_ON_DUPLICATE_ENTITYDEF: string = "http://apache.org/xml/features/warn-on-duplicate-entitydef";
  protected static readonly WARN_ON_UNDECLARED_ELEMDEF: string = "http://apache.org/xml/features/validation/warn-on-undeclared-elemdef";
  protected static readonly ALLOW_JAVA_ENCODINGS: string = "http://apache.org/xml/features/allow-java-encodings";
  protected static readonly CONTINUE_AFTER_FATAL_ERROR: string = "http://apache.org/xml/features/continue-after-fatal-error";
  protected static readonly LOAD_EXTERNAL_DTD: string = "http://apache.org/xml/features/nonvalidating/load-external-dtd";
  protected static readonly NOTIFY_BUILTIN_REFS: string = "http://apache.org/xml/features/scanner/notify-builtin-refs";
  protected static readonly NOTIFY_CHAR_REFS: string = "http://apache.org/xml/features/scanner/notify-char-refs";
  protected static readonly ERROR_REPORTER: string = "http://apache.org/xml/properties/internal/error-reporter";
  protected static readonly ENTITY_MANAGER: string = "http://apache.org/xml/properties/internal/entity-manager";
  protected static readonly DOCUMENT_SCANNER: string = "http://apache.org/xml/properties/internal/document-scanner";
  protected static readonly DTD_SCANNER: string = "http://apache.org/xml/properties/internal/dtd-scanner";
  protected static readonly XMLGRAMMAR_POOL: string = "http://apache.org/xml/properties/internal/grammar-pool";
  protected static readonly DTD_PROCESSOR: string = "http://apache.org/xml/properties/internal/dtd-processor";
  protected static readonly DTD_VALIDATOR: string = "http://apache.org/xml/properties/internal/validator/dtd";
  protected static readonly NAMESPACE_BINDER: string = "http://apache.org/xml/properties/internal/namespace-binder";
  protected static readonly DATATYPE_VALIDATOR_FACTORY: string = "http://apache.org/xml/properties/internal/datatype-validator-factory";
  protected static readonly VALIDATION_MANAGER: string = "http://apache.org/xml/properties/internal/validation-manager";

  // @port java:org.apache.xerces.parsers.DTDConfiguration#fGrammarPool:Lorg/apache/xerces/xni/grammars/XMLGrammarPool;
  protected fGrammarPool$$DTDConfiguration: XMLGrammarPool | null = null;
  // @port java:org.apache.xerces.parsers.DTDConfiguration#fDatatypeValidatorFactory:Lorg/apache/xerces/impl/dv/DTDDVFactory;
  protected fDatatypeValidatorFactory$$DTDConfiguration: DTDDVFactory | null = null;
  // @port java:org.apache.xerces.parsers.DTDConfiguration#fErrorReporter:Lorg/apache/xerces/impl/XMLErrorReporter;
  protected fErrorReporter$$DTDConfiguration: XMLErrorReporter | null = null;
  // @port java:org.apache.xerces.parsers.DTDConfiguration#fEntityManager:Lorg/apache/xerces/impl/XMLEntityManager;
  protected fEntityManager$$DTDConfiguration: XMLEntityManager | null = null;
  // @port java:org.apache.xerces.parsers.DTDConfiguration#fScanner:Lorg/apache/xerces/xni/parser/XMLDocumentScanner;
  protected fScanner$$DTDConfiguration: XMLDocumentScanner | null = null;
  // @port java:org.apache.xerces.parsers.DTDConfiguration#fInputSource:Lorg/apache/xerces/xni/parser/XMLInputSource;
  protected fInputSource$$DTDConfiguration: XMLInputSource | null = null;
  // @port java:org.apache.xerces.parsers.DTDConfiguration#fDTDScanner:Lorg/apache/xerces/xni/parser/XMLDTDScanner;
  protected fDTDScanner$$DTDConfiguration: XMLDTDScanner | null = null;
  // @port java:org.apache.xerces.parsers.DTDConfiguration#fDTDProcessor:Lorg/apache/xerces/impl/dtd/XMLDTDProcessor;
  protected fDTDProcessor: XMLDTDProcessor | null = null;
  // @port java:org.apache.xerces.parsers.DTDConfiguration#fDTDValidator:Lorg/apache/xerces/impl/dtd/XMLDTDValidator;
  protected fDTDValidator: XMLDTDValidator | null = null;
  // @port java:org.apache.xerces.parsers.DTDConfiguration#fNamespaceBinder:Lorg/apache/xerces/impl/XMLNamespaceBinder;
  protected fNamespaceBinder$$DTDConfiguration: XMLNamespaceBinder | null = null;
  // @port java:org.apache.xerces.parsers.DTDConfiguration#fValidationManager:Lorg/apache/xerces/impl/validation/ValidationManager;
  protected fValidationManager$$DTDConfiguration: ValidationManager | null = null;
  // @port java:org.apache.xerces.parsers.DTDConfiguration#fParseInProgress:Z
  protected fParseInProgress$$DTDConfiguration: boolean = false;

  // @port java:org.apache.xerces.parsers.DTDConfiguration#<init>(Lorg/apache/xerces/util/SymbolTable;Lorg/apache/xerces/xni/grammars/XMLGrammarPool;Lorg/apache/xerces/xni/parser/XMLComponentManager;)V
  protected init$OOO(symbolTable: SymbolTable | null, xMLGrammarPool: XMLGrammarPool | null, xMLComponentManager: XMLComponentManager | null): void {
    this.init$OO(symbolTable, xMLComponentManager);
    // The field initializer, after the superclass's constructor (javap: offset 6).
    this.fParseInProgress$$DTDConfiguration = false;
    const stringArray: (string | null)[] = [
      "http://apache.org/xml/features/validation/warn-on-duplicate-attdef",
      "http://apache.org/xml/features/validation/warn-on-undeclared-elemdef",
      "http://apache.org/xml/features/allow-java-encodings",
      "http://apache.org/xml/features/continue-after-fatal-error",
      "http://apache.org/xml/features/nonvalidating/load-external-dtd",
      "http://apache.org/xml/features/scanner/notify-builtin-refs",
      "http://apache.org/xml/features/scanner/notify-char-refs",
      "http://apache.org/xml/features/warn-on-duplicate-entitydef",
    ];
    this.addRecognizedFeatures(stringArray);
    this.setFeature("http://apache.org/xml/features/validation/warn-on-duplicate-attdef", false);
    this.setFeature("http://apache.org/xml/features/warn-on-duplicate-entitydef", false);
    this.setFeature("http://apache.org/xml/features/validation/warn-on-undeclared-elemdef", false);
    this.setFeature("http://apache.org/xml/features/allow-java-encodings", false);
    this.setFeature("http://apache.org/xml/features/continue-after-fatal-error", false);
    this.setFeature("http://apache.org/xml/features/nonvalidating/load-external-dtd", true);
    this.setFeature("http://apache.org/xml/features/scanner/notify-builtin-refs", false);
    this.setFeature("http://apache.org/xml/features/scanner/notify-char-refs", false);
    const stringArray2: (string | null)[] = [
      "http://apache.org/xml/properties/internal/error-reporter",
      "http://apache.org/xml/properties/internal/entity-manager",
      "http://apache.org/xml/properties/internal/document-scanner",
      "http://apache.org/xml/properties/internal/dtd-scanner",
      "http://apache.org/xml/properties/internal/dtd-processor",
      "http://apache.org/xml/properties/internal/validator/dtd",
      "http://apache.org/xml/properties/internal/namespace-binder",
      "http://apache.org/xml/properties/internal/grammar-pool",
      "http://apache.org/xml/properties/internal/datatype-validator-factory",
      "http://apache.org/xml/properties/internal/validation-manager",
    ];
    this.addRecognizedProperties(stringArray2);
    this.fGrammarPool$$DTDConfiguration = xMLGrammarPool;
    if (this.fGrammarPool$$DTDConfiguration !== null) {
      this.setProperty("http://apache.org/xml/properties/internal/grammar-pool", this.fGrammarPool$$DTDConfiguration);
    }
    this.fEntityManager$$DTDConfiguration = this.createEntityManager();
    this.setProperty("http://apache.org/xml/properties/internal/entity-manager", this.fEntityManager$$DTDConfiguration);
    this.addComponent(this.fEntityManager$$DTDConfiguration);
    this.fErrorReporter$$DTDConfiguration = this.createErrorReporter();
    this.fErrorReporter$$DTDConfiguration!.setDocumentLocator(this.fEntityManager$$DTDConfiguration!.getEntityScanner());
    this.setProperty("http://apache.org/xml/properties/internal/error-reporter", this.fErrorReporter$$DTDConfiguration);
    this.addComponent(this.fErrorReporter$$DTDConfiguration);
    this.fScanner$$DTDConfiguration = this.createDocumentScanner();
    this.setProperty("http://apache.org/xml/properties/internal/document-scanner", this.fScanner$$DTDConfiguration);
    // Dead in the original: the false arm, since createDocumentScanner gives an XMLDocumentScannerImpl (see the head).
    /* node:coverage ignore next */
    if (isXMLComponent(this.fScanner$$DTDConfiguration)) { this.addComponent(this.fScanner$$DTDConfiguration); }
    this.fDTDScanner$$DTDConfiguration = this.createDTDScanner();
    // Dead in the original: the false arms, since createDTDScanner gives an XMLDTDScannerImpl (see the head).
    /* node:coverage ignore next */
    if (this.fDTDScanner$$DTDConfiguration !== null) { this.setProperty("http://apache.org/xml/properties/internal/dtd-scanner", this.fDTDScanner$$DTDConfiguration); if (isXMLComponent(this.fDTDScanner$$DTDConfiguration)) { this.addComponent(this.fDTDScanner$$DTDConfiguration); } }
    this.fDTDProcessor = this.createDTDProcessor();
    // Dead in the original: the false arms, since createDTDProcessor gives an XMLDTDProcessor (see the head).
    /* node:coverage ignore next */
    if (this.fDTDProcessor !== null) { this.setProperty("http://apache.org/xml/properties/internal/dtd-processor", this.fDTDProcessor); if (isXMLComponent(this.fDTDProcessor)) { this.addComponent(this.fDTDProcessor); } }
    this.fDTDValidator = this.createDTDValidator();
    // Dead in the original: the false arm, since createDTDValidator gives an XMLDTDValidator (see the head).
    /* node:coverage ignore next */
    if (this.fDTDValidator !== null) { this.setProperty("http://apache.org/xml/properties/internal/validator/dtd", this.fDTDValidator); this.addComponent(this.fDTDValidator); }
    this.fNamespaceBinder$$DTDConfiguration = this.createNamespaceBinder();
    // Dead in the original: the false arm, since createNamespaceBinder gives an XMLNamespaceBinder (see the head).
    /* node:coverage ignore next */
    if (this.fNamespaceBinder$$DTDConfiguration !== null) { this.setProperty("http://apache.org/xml/properties/internal/namespace-binder", this.fNamespaceBinder$$DTDConfiguration); this.addComponent(this.fNamespaceBinder$$DTDConfiguration); }
    this.fDatatypeValidatorFactory$$DTDConfiguration = this.createDatatypeValidatorFactory();
    // Dead in the original: the false arm, since DTDDVFactory.getInstance() gives the jar's DTDDVFactoryImpl (see the head).
    /* node:coverage ignore next */
    if (this.fDatatypeValidatorFactory$$DTDConfiguration !== null) { this.setProperty("http://apache.org/xml/properties/internal/datatype-validator-factory", this.fDatatypeValidatorFactory$$DTDConfiguration); }
    this.fValidationManager$$DTDConfiguration = this.createValidationManager();
    // Dead in the original: the false arm, since createValidationManager gives a ValidationManager (see the head).
    /* node:coverage ignore next */
    if (this.fValidationManager$$DTDConfiguration !== null) { this.setProperty("http://apache.org/xml/properties/internal/validation-manager", this.fValidationManager$$DTDConfiguration); }
    // Dead in the original: the false arm, since a new XMLErrorReporter holds no message formatter (see the head).
    /* node:coverage ignore next */
    if (this.fErrorReporter$$DTDConfiguration!.getMessageFormatter("http://www.w3.org/TR/1998/REC-xml-19980210") === null) { const xMLMessageFormatter = XMLMessageFormatter.new$(); this.fErrorReporter$$DTDConfiguration!.putMessageFormatter("http://www.w3.org/TR/1998/REC-xml-19980210", xMLMessageFormatter); this.fErrorReporter$$DTDConfiguration!.putMessageFormatter("http://www.w3.org/TR/1999/REC-xml-names-19990114", xMLMessageFormatter); }
    try {
      this.setLocale(JavaLocale.getDefault());
      // Dead in the original: setLocale only assigns, here and in BasicParserConfiguration (see the head).
      /* node:coverage ignore next */
    } catch ($e) { caught($e, "XNIException"); }
  }
  static new$OOO(symbolTable: SymbolTable | null, xMLGrammarPool: XMLGrammarPool | null, xMLComponentManager: XMLComponentManager | null): DTDConfiguration {
    const o = new DTDConfiguration();
    o.init$OOO(symbolTable, xMLGrammarPool, xMLComponentManager);
    return o;
  }

  // @port java:org.apache.xerces.parsers.DTDConfiguration#setLocale(Ljava/util/Locale;)V
  override setLocale(locale: JavaLocale | null): void {
    super.setLocale(locale);
    this.fErrorReporter$$DTDConfiguration!.setLocale(locale);
  }

  // @port java:org.apache.xerces.parsers.DTDConfiguration#setInputSource(Lorg/apache/xerces/xni/parser/XMLInputSource;)V
  setInputSource(xMLInputSource: XMLInputSource | null): void {
    this.fInputSource$$DTDConfiguration = xMLInputSource;
  }

  // @port java:org.apache.xerces.parsers.DTDConfiguration#parse(Z)Z
  parse$Z(bl: boolean): boolean {
    if (this.fInputSource$$DTDConfiguration !== null) {
      try {
        this.reset();
        this.fScanner$$DTDConfiguration!.setInputSource(this.fInputSource$$DTDConfiguration);
        this.fInputSource$$DTDConfiguration = null;
      } catch ($e) {
        // XNIException, IOException and RuntimeException: rethrown as they are (javap: one handler each).
        // Dead in the original: the wrap of any other Exception (see the head).
        /* node:coverage ignore next */
        if (!isJava($e, "XNIException") && !isJava($e, "IOException") && !isJava($e, "RuntimeException")) throw XNIException.new$O(caught($e, "Exception"));
        throw $e;
      }
    }
    try {
      return this.fScanner$$DTDConfiguration!.scanDocument(bl);
    } catch ($e) {
      // XNIException, IOException and RuntimeException: rethrown as they are (javap: one handler each).
      // Dead in the original: the wrap of any other Exception (see the head).
      /* node:coverage ignore next */
      if (!isJava($e, "XNIException") && !isJava($e, "IOException") && !isJava($e, "RuntimeException")) throw XNIException.new$O(caught($e, "Exception"));
      throw $e;
    }
  }

  // @port java:org.apache.xerces.parsers.DTDConfiguration#cleanup()V
  cleanup(): void {
    this.fEntityManager$$DTDConfiguration!.closeReaders();
  }

  // @port java:org.apache.xerces.parsers.DTDConfiguration#parse(Lorg/apache/xerces/xni/parser/XMLInputSource;)V
  parse$O(xMLInputSource: XMLInputSource | null): void {
    if (this.fParseInProgress$$DTDConfiguration) {
      throw XNIException.new$S("FWK005 parse may not be called while parsing.");
    } else {
      this.fParseInProgress$$DTDConfiguration = true;
      try {
        this.setInputSource(xMLInputSource);
        this.parse$Z(true);
      } catch ($e) {
        // XNIException, IOException and RuntimeException: rethrown as they are (javap: one handler each).
        // Dead in the original: the wrap of any other Exception (see the head).
        /* node:coverage ignore next */
        if (!isJava($e, "XNIException") && !isJava($e, "IOException") && !isJava($e, "RuntimeException")) throw XNIException.new$O(caught($e, "Exception"));
        throw $e;
      } finally {
        this.fParseInProgress$$DTDConfiguration = false;
        this.cleanup();
      }
    }
  }

  // @port java:org.apache.xerces.parsers.DTDConfiguration#reset()V
  protected override reset(): void {
    this.configurePipeline();
    super.reset();
  }

  // @port java:org.apache.xerces.parsers.DTDConfiguration#configurePipeline()V
  protected configurePipeline(): void {
    if (this.fDTDValidator !== null) {
      this.fScanner$$DTDConfiguration!.setDocumentHandler$XMLDocumentHandler(this.fDTDValidator);
      this.fDTDValidator.setDocumentHandler$XMLDocumentHandler(this.fNamespaceBinder$$DTDConfiguration);
      this.fDTDValidator.setDocumentSource(this.fScanner$$DTDConfiguration);
      this.fNamespaceBinder$$DTDConfiguration!.setDocumentHandler$XMLDocumentHandler(this.fDocumentHandler$$BasicParserConfiguration);
      this.fNamespaceBinder$$DTDConfiguration!.setDocumentSource(this.fDTDValidator);
      // Dead in the original: the no-validator arm, since createDTDValidator gives an XMLDTDValidator (see the head).
      /* node:coverage ignore next */
    } else { this.fScanner$$DTDConfiguration!.setDocumentHandler$XMLDocumentHandler(this.fNamespaceBinder$$DTDConfiguration); this.fNamespaceBinder$$DTDConfiguration!.setDocumentHandler$XMLDocumentHandler(this.fDocumentHandler$$BasicParserConfiguration); this.fNamespaceBinder$$DTDConfiguration!.setDocumentSource(this.fDTDValidator); }
    this.fLastComponent = this.fNamespaceBinder$$DTDConfiguration;
    // Dead in the original: the false arm, since createDTDScanner gives an XMLDTDScannerImpl (see the head).
    /* node:coverage ignore next */
    if (this.fDTDScanner$$DTDConfiguration !== null) {
      if (this.fDTDProcessor !== null) {
        this.fDTDScanner$$DTDConfiguration.setDTDHandler$XMLDTDHandler(this.fDTDProcessor);
        this.fDTDProcessor.setDTDHandler$XMLDTDHandler(this.fDTDHandler);
        this.fDTDScanner$$DTDConfiguration.setDTDContentModelHandler(this.fDTDProcessor);
        this.fDTDProcessor.setDTDContentModelHandler(this.fDTDContentModelHandler);
        // Dead in the original: the no-processor arm, since createDTDProcessor gives an XMLDTDProcessor (see the head).
        /* node:coverage ignore next */
      } else { this.fDTDScanner$$DTDConfiguration.setDTDHandler$XMLDTDHandler(this.fDTDHandler); this.fDTDScanner$$DTDConfiguration.setDTDContentModelHandler(this.fDTDContentModelHandler); }
    }
  }

  // @port java:org.apache.xerces.parsers.DTDConfiguration#checkFeature(Ljava/lang/String;)V
  protected override checkFeature(string: string | null): void {
    if (deref(string).startsWith("http://apache.org/xml/features/")) {
      const string2 = javaSubstring(string!, "http://apache.org/xml/features/".length);
      if (string2 === "validation/dynamic") {
        return;
      }
      if (string2 === "validation/default-attribute-values") {
        throw XMLConfigurationException.new$HS(1, string);
      }
      if (string2 === "validation/validate-content-models") {
        throw XMLConfigurationException.new$HS(1, string);
      }
      if (string2 === "nonvalidating/load-dtd-grammar") {
        return;
      }
      if (string2 === "nonvalidating/load-external-dtd") {
        return;
      }
      if (string2 === "validation/validate-datatypes") {
        throw XMLConfigurationException.new$HS(1, string);
      }
    }
    super.checkFeature(string);
  }

  // @port java:org.apache.xerces.parsers.DTDConfiguration#checkProperty(Ljava/lang/String;)V
  protected override checkProperty(string: string | null): void {
    if (deref(string).startsWith("http://apache.org/xml/properties/")) {
      const string2 = javaSubstring(string!, "http://apache.org/xml/properties/".length);
      if (string2 === "internal/dtd-scanner") {
        return;
      }
    }
    super.checkProperty(string);
  }

  // @port java:org.apache.xerces.parsers.DTDConfiguration#createEntityManager()Lorg/apache/xerces/impl/XMLEntityManager;
  protected createEntityManager(): XMLEntityManager | null {
    return XMLEntityManager.new$();
  }

  // @port java:org.apache.xerces.parsers.DTDConfiguration#createErrorReporter()Lorg/apache/xerces/impl/XMLErrorReporter;
  protected createErrorReporter(): XMLErrorReporter | null {
    return XMLErrorReporter.new$();
  }

  // @port java:org.apache.xerces.parsers.DTDConfiguration#createDocumentScanner()Lorg/apache/xerces/xni/parser/XMLDocumentScanner;
  protected createDocumentScanner(): XMLDocumentScanner | null {
    return XMLDocumentScannerImpl.new$();
  }

  // @port java:org.apache.xerces.parsers.DTDConfiguration#createDTDScanner()Lorg/apache/xerces/xni/parser/XMLDTDScanner;
  protected createDTDScanner(): XMLDTDScanner | null {
    return XMLDTDScannerImpl.new$();
  }

  // @port java:org.apache.xerces.parsers.DTDConfiguration#createDTDProcessor()Lorg/apache/xerces/impl/dtd/XMLDTDProcessor;
  protected createDTDProcessor(): XMLDTDProcessor | null {
    return XMLDTDProcessor.new$();
  }

  // @port java:org.apache.xerces.parsers.DTDConfiguration#createDTDValidator()Lorg/apache/xerces/impl/dtd/XMLDTDValidator;
  protected createDTDValidator(): XMLDTDValidator | null {
    return XMLDTDValidator.new$();
  }

  // @port java:org.apache.xerces.parsers.DTDConfiguration#createNamespaceBinder()Lorg/apache/xerces/impl/XMLNamespaceBinder;
  protected createNamespaceBinder(): XMLNamespaceBinder | null {
    return XMLNamespaceBinder.new$();
  }

  // @port java:org.apache.xerces.parsers.DTDConfiguration#createDatatypeValidatorFactory()Lorg/apache/xerces/impl/dv/DTDDVFactory;
  protected createDatatypeValidatorFactory(): DTDDVFactory | null {
    return DTDDVFactory.getInstance$();
  }

  // @port java:org.apache.xerces.parsers.DTDConfiguration#createValidationManager()Lorg/apache/xerces/impl/validation/ValidationManager;
  protected createValidationManager(): ValidationManager | null {
    return ValidationManager.new$();
  }
}

registerClass(DTDConfiguration);
