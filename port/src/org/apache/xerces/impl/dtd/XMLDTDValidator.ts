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
// Translated from port/decompiled/vineflower/xercesImpl/org/apache/xerces/impl/dtd/XMLDTDValidator.java,
// checked against CFR's text and the bytecode (javap -c -p).
//
// @port java:org.apache.xerces.impl.dtd.XMLDTDValidator
//
// Whole: every member the slice reaches (ledger/xerces-slice.json), 41 methods and 48 fields. Not in the slice,
// so not translated: getDocumentHandler(), getDocumentSource() and invalidStandaloneAttDef(QName, QName), which no
// reached code calls; the XNI interfaces leave the two getters out with them (XMLDocumentSource.ts,
// XMLDocumentHandler.ts). The DEBUG_* booleans and TOP_LEVEL_SCOPE are constants javac folds, so they have no
// run-time form. The document filter between the scanner and the parser: it finds or makes the document's
// DTDGrammar at the doctype declaration, adds the declared default attributes to each start tag, types and
// normalizes the attributes, validates their values and each element's content, and checks the root element's
// name and the IDREFs at the end of the root.
//
// Kept as the original has them:
// - endElement with no element open takes fElementDepth from -1 to -2 and throws the "FWK008 Element stack
//   underflow" RuntimeException. reset does not clear fPerformValidation, so after a document that was validated,
//   the same endElement reads fElementChildrenOffsetStack at index -1 first: ArrayIndexOutOfBoundsException.
// - checkContent calls the element's content model validator without a null test (deref keeps the original's
//   NullPointerException). DTDGrammar.getElementDecl never gives a null validator for mixed or children content
//   (it builds one, or throws its "Unknown content type" RuntimeException), so no scenario reaches it. Its last
//   test, of type 4, has an empty body, so it is left out.
// - getExternalEntityRefInAttrValue takes the text from an "&" to the next ";", so an "&" with no ";" after it
//   is substring(i + 1, -1): StringIndexOutOfBoundsException "String index out of range: -2". It reads
//   fEntityDecl, which its own recursion rewrites, and recurses into the value of each internal entity it names;
//   an external entity declared in the internal subset has no value, so the recursion's length() of null is a
//   NullPointerException.
// - validateDTDattribute passes its StringBuffer of the enumeration as a message argument: the message shows its
//   text, a trailing space included, through the buffer's toString (MessageFormat, src/java/MessageFormat.ts).
// - init catches any Exception from the factory's getBuiltInDV calls (a null factory, with validation on) and
//   prints it with printStackTrace(System.err). The port prints toString() without the frames
//   (src/java/runtime.ts, translation-conventions.md section 4 "printStackTrace"), so the scenarios that reach it
//   do not record System.err.
// - ensureStackCapacity allocates an int[] it never reads before the two it keeps; with a length that is never
//   negative, the allocation has no effect, so it is left out. Its test of the first new QName slot is always true
//   (the slots past the old length are null in the new array).
//
// Identity. addDTDDefaultAttrsAndValidate compares an attribute's raw name with each specified attribute's
// QName, and the declared attribute's raw name with the specified one, by ==; the type names it compares with
// XMLSymbols.fCDATASymbol are symbols. validateDTDattribute tests == before equals. All are Strings, so ===
// on content agrees wherever == did, and equals where it did not (ledger/xerces-identity.json).
//
// Casts. reset's casts of the component manager's properties are checked with javaCheckCast; startDocument's
// and doctypeDecl's casts of what the grammar pool returns to DTDGrammar are checked too. checkContent's cast of
// the decl's content model validator is to the field's own type, so it is not written. The StringBuffer of
// getAttributeTypeName is local to the method: a string built with +=. fBuffer and validateDTDattribute's buffer
// are JavaStringBuffers (src/java/StringBuffer.ts): fBuffer uses setLength and charAt, and the other is passed
// to the error reporter. The System.arraycopy calls copy a whole array, or the stack depth that equals its
// length, into one twice as long, so none of their exceptions can arise: they are element loops.
import { getChars, newChars, readChar } from "../../../../../java/chars.ts";
import { registerClass } from "../../../../../java/classes.ts";
import { aset, at, caught, deref, javaCheckCast, javaSubstring, newArray, throwJava } from "../../../../../java/runtime.ts";
import { JavaStringBuffer } from "../../../../../java/StringBuffer.ts";
import { XMLEntityManager } from "../XMLEntityManager.ts";
import { XMLErrorReporter } from "../XMLErrorReporter.ts";
import type { ContentModelValidator } from "./models/ContentModelValidator.ts";
import { DTDDVFactory } from "../dv/DTDDVFactory.ts";
import type { DatatypeValidator } from "../dv/DatatypeValidator.ts";
import type { InvalidDatatypeValueException } from "../dv/InvalidDatatypeValueException.ts";
import { ValidationManager } from "../validation/ValidationManager.ts";
import { ValidationState } from "../validation/ValidationState.ts";
import { SymbolTable } from "../../util/SymbolTable.ts";
import { XMLChar } from "../../util/XMLChar.ts";
import { XMLSymbols } from "../../util/XMLSymbols.ts";
import type { Augmentations } from "../../xni/Augmentations.ts";
import { QName } from "../../xni/QName.ts";
import type { XMLAttributes } from "../../xni/XMLAttributes.ts";
import type { XMLDocumentHandler } from "../../xni/XMLDocumentHandler.ts";
import type { XMLLocator } from "../../xni/XMLLocator.ts";
import type { XMLResourceIdentifier } from "../../xni/XMLResourceIdentifier.ts";
import type { XMLString } from "../../xni/XMLString.ts";
import { isXMLGrammarPool, type XMLGrammarPool } from "../../xni/grammars/XMLGrammarPool.ts";
import type { XMLComponent } from "../../xni/parser/XMLComponent.ts";
import type { XMLComponentManager } from "../../xni/parser/XMLComponentManager.ts";
import type { XMLDocumentFilter } from "../../xni/parser/XMLDocumentFilter.ts";
import type { XMLDocumentSource } from "../../xni/parser/XMLDocumentSource.ts";
import { DTDGrammar } from "./DTDGrammar.ts";
import { DTDGrammarBucket } from "./DTDGrammarBucket.ts";
import { XMLAttributeDecl } from "./XMLAttributeDecl.ts";
import { XMLDTDDescription } from "./XMLDTDDescription.ts";
import { XMLDTDProcessor } from "./XMLDTDProcessor.ts";
import { XMLElementDecl } from "./XMLElementDecl.ts";
import { XMLEntityDecl } from "./XMLEntityDecl.ts";

const isValidationManager = (o: unknown): o is ValidationManager => o instanceof ValidationManager;
const isXMLErrorReporter = (o: unknown): o is XMLErrorReporter => o instanceof XMLErrorReporter;
const isSymbolTable = (o: unknown): o is SymbolTable => o instanceof SymbolTable;
const isDTDDVFactory = (o: unknown): o is DTDDVFactory => o instanceof DTDDVFactory;
const isDTDGrammar = (o: unknown): o is DTDGrammar => o instanceof DTDGrammar;

export class XMLDTDValidator implements XMLComponent, XMLDocumentFilter {
  static readonly $javaName: string = "org.apache.xerces.impl.dtd.XMLDTDValidator";
  readonly $xmlComponent = true as const;

  protected static readonly NAMESPACES: string = "http://xml.org/sax/features/namespaces";
  protected static readonly VALIDATION: string = "http://xml.org/sax/features/validation";
  protected static readonly DYNAMIC_VALIDATION: string = "http://apache.org/xml/features/validation/dynamic";
  protected static readonly WARN_ON_DUPLICATE_ATTDEF: string = "http://apache.org/xml/features/validation/warn-on-duplicate-attdef";
  protected static readonly SYMBOL_TABLE: string = "http://apache.org/xml/properties/internal/symbol-table";
  protected static readonly ERROR_REPORTER: string = "http://apache.org/xml/properties/internal/error-reporter";
  protected static readonly GRAMMAR_POOL: string = "http://apache.org/xml/properties/internal/grammar-pool";
  protected static readonly DATATYPE_VALIDATOR_FACTORY: string = "http://apache.org/xml/properties/internal/datatype-validator-factory";
  protected static readonly VALIDATION_MANAGER: string = "http://apache.org/xml/properties/internal/validation-manager";
  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#RECOGNIZED_FEATURES:[Ljava/lang/String;
  private static RECOGNIZED_FEATURES: string[] | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#RECOGNIZED_PROPERTIES:[Ljava/lang/String;
  private static RECOGNIZED_PROPERTIES: string[] | null = null;

  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#fValidationManager:Lorg/apache/xerces/impl/validation/ValidationManager;
  protected fValidationManager$$XMLDTDValidator: ValidationManager | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#fValidationState:Lorg/apache/xerces/impl/validation/ValidationState;
  protected fValidationState$$XMLDTDValidator: ValidationState | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#fNamespaces:Z
  protected fNamespaces$$XMLDTDValidator: boolean = false;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#fValidation:Z
  protected fValidation$$XMLDTDValidator: boolean = false;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#fDTDValidation:Z
  protected fDTDValidation$$XMLDTDValidator: boolean = false;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#fDynamicValidation:Z
  protected fDynamicValidation$$XMLDTDValidator: boolean = false;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#fWarnDuplicateAttdef:Z
  protected fWarnDuplicateAttdef$$XMLDTDValidator: boolean = false;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#fSymbolTable:Lorg/apache/xerces/util/SymbolTable;
  protected fSymbolTable$$XMLDTDValidator: SymbolTable | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#fErrorReporter:Lorg/apache/xerces/impl/XMLErrorReporter;
  protected fErrorReporter$$XMLDTDValidator: XMLErrorReporter | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#fGrammarPool:Lorg/apache/xerces/xni/grammars/XMLGrammarPool;
  protected fGrammarPool$$XMLDTDValidator: XMLGrammarPool | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#fGrammarBucket:Lorg/apache/xerces/impl/dtd/DTDGrammarBucket;
  protected fGrammarBucket$$XMLDTDValidator: DTDGrammarBucket | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#fDocLocation:Lorg/apache/xerces/xni/XMLResourceIdentifier;
  protected fDocLocation: XMLResourceIdentifier | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#fDatatypeValidatorFactory:Lorg/apache/xerces/impl/dv/DTDDVFactory;
  protected fDatatypeValidatorFactory$$XMLDTDValidator: DTDDVFactory | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#fDocumentHandler:Lorg/apache/xerces/xni/XMLDocumentHandler;
  protected fDocumentHandler$$XMLDTDValidator: XMLDocumentHandler | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#fDocumentSource:Lorg/apache/xerces/xni/parser/XMLDocumentSource;
  protected fDocumentSource$$XMLDTDValidator: XMLDocumentSource | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#fDTDGrammar:Lorg/apache/xerces/impl/dtd/DTDGrammar;
  protected fDTDGrammar$$XMLDTDValidator: DTDGrammar | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#fPerformValidation:Z
  private fPerformValidation$$XMLDTDValidator: boolean = false;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#fSkipValidation:Z
  private fSkipValidation: boolean = false;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#fCurrentElement:Lorg/apache/xerces/xni/QName;
  private fCurrentElement$$XMLDTDValidator: QName | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#fCurrentElementIndex:I
  private fCurrentElementIndex$$XMLDTDValidator: number = 0;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#fCurrentContentSpecType:I
  private fCurrentContentSpecType: number = 0;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#fRootElement:Lorg/apache/xerces/xni/QName;
  private fRootElement: QName | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#fSeenDoctypeDecl:Z
  private fSeenDoctypeDecl$$XMLDTDValidator: boolean = false;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#fInCDATASection:Z
  private fInCDATASection$$XMLDTDValidator: boolean = false;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#fElementIndexStack:[I
  private fElementIndexStack: number[] | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#fContentSpecTypeStack:[I
  private fContentSpecTypeStack: number[] | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#fElementQNamePartsStack:[Lorg/apache/xerces/xni/QName;
  private fElementQNamePartsStack: (QName | null)[] | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#fElementChildren:[Lorg/apache/xerces/xni/QName;
  private fElementChildren: (QName | null)[] | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#fElementChildrenLength:I
  private fElementChildrenLength: number = 0;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#fElementChildrenOffsetStack:[I
  private fElementChildrenOffsetStack: number[] | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#fElementDepth:I
  private fElementDepth$$XMLDTDValidator: number = 0;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#fSeenRootElement:Z
  private fSeenRootElement: boolean = false;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#fInElementContent:Z
  private fInElementContent: boolean = false;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#fTempElementDecl:Lorg/apache/xerces/impl/dtd/XMLElementDecl;
  private fTempElementDecl: XMLElementDecl | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#fTempAttDecl:Lorg/apache/xerces/impl/dtd/XMLAttributeDecl;
  private fTempAttDecl: XMLAttributeDecl | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#fEntityDecl:Lorg/apache/xerces/impl/dtd/XMLEntityDecl;
  private fEntityDecl$$XMLDTDValidator: XMLEntityDecl | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#fTempQName:Lorg/apache/xerces/xni/QName;
  private fTempQName$$XMLDTDValidator: QName | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#fBuffer:Ljava/lang/StringBuffer;
  private fBuffer$$XMLDTDValidator: JavaStringBuffer | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#fValID:Lorg/apache/xerces/impl/dv/DatatypeValidator;
  private fValID: DatatypeValidator | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#fValIDRef:Lorg/apache/xerces/impl/dv/DatatypeValidator;
  private fValIDRef: DatatypeValidator | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#fValIDRefs:Lorg/apache/xerces/impl/dv/DatatypeValidator;
  private fValIDRefs: DatatypeValidator | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#fValENTITY:Lorg/apache/xerces/impl/dv/DatatypeValidator;
  private fValENTITY: DatatypeValidator | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#fValENTITIES:Lorg/apache/xerces/impl/dv/DatatypeValidator;
  private fValENTITIES: DatatypeValidator | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#fValNMTOKEN:Lorg/apache/xerces/impl/dv/DatatypeValidator;
  private fValNMTOKEN: DatatypeValidator | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#fValNMTOKENS:Lorg/apache/xerces/impl/dv/DatatypeValidator;
  private fValNMTOKENS: DatatypeValidator | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#fValNOTATION:Lorg/apache/xerces/impl/dv/DatatypeValidator;
  private fValNOTATION: DatatypeValidator | null = null;

  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#<clinit>()V
  static $clinit(): void {
    XMLDTDValidator.RECOGNIZED_FEATURES = ["http://xml.org/sax/features/namespaces", "http://xml.org/sax/features/validation", "http://apache.org/xml/features/validation/dynamic"];
    XMLDTDValidator.RECOGNIZED_PROPERTIES = ["http://apache.org/xml/properties/internal/symbol-table", "http://apache.org/xml/properties/internal/error-reporter", "http://apache.org/xml/properties/internal/grammar-pool", "http://apache.org/xml/properties/internal/datatype-validator-factory", "http://apache.org/xml/properties/internal/validation-manager"];
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#<init>()V
  protected init$(): void {
    // super(): java.lang.Object; then the field initializers, in their order.
    this.fValidationManager$$XMLDTDValidator = null;
    this.fValidationState$$XMLDTDValidator = ValidationState.new$();
    this.fCurrentElement$$XMLDTDValidator = QName.new$();
    this.fCurrentElementIndex$$XMLDTDValidator = -1;
    this.fCurrentContentSpecType = -1;
    this.fRootElement = QName.new$();
    this.fSeenDoctypeDecl$$XMLDTDValidator = false;
    this.fInCDATASection$$XMLDTDValidator = false;
    this.fElementIndexStack = newArray<number>(8, 0);
    this.fContentSpecTypeStack = newArray<number>(8, 0);
    this.fElementQNamePartsStack = newArray<QName | null>(8, null);
    this.fElementChildren = newArray<QName | null>(32, null);
    this.fElementChildrenLength = 0;
    this.fElementChildrenOffsetStack = newArray<number>(32, 0);
    this.fElementDepth$$XMLDTDValidator = -1;
    this.fSeenRootElement = false;
    this.fInElementContent = false;
    this.fTempElementDecl = XMLElementDecl.new$();
    this.fTempAttDecl = XMLAttributeDecl.new$();
    this.fEntityDecl$$XMLDTDValidator = XMLEntityDecl.new$();
    this.fTempQName$$XMLDTDValidator = QName.new$();
    this.fBuffer$$XMLDTDValidator = JavaStringBuffer.new$();
    for (let i = 0; i < this.fElementQNamePartsStack.length; i++) {
      this.fElementQNamePartsStack[i] = QName.new$();
    }
    this.fGrammarBucket$$XMLDTDValidator = DTDGrammarBucket.new$();
  }
  static new$(): XMLDTDValidator {
    const o = new XMLDTDValidator();
    o.init$();
    return o;
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#getGrammarBucket()Lorg/apache/xerces/impl/dtd/DTDGrammarBucket;
  getGrammarBucket(): DTDGrammarBucket | null {
    return this.fGrammarBucket$$XMLDTDValidator;
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#reset(Lorg/apache/xerces/xni/parser/XMLComponentManager;)V
  reset$O(xMLComponentManager: XMLComponentManager | null): void {
    this.fDTDGrammar$$XMLDTDValidator = null;
    this.fSeenDoctypeDecl$$XMLDTDValidator = false;
    this.fInCDATASection$$XMLDTDValidator = false;
    this.fSeenRootElement = false;
    this.fInElementContent = false;
    this.fCurrentElementIndex$$XMLDTDValidator = -1;
    this.fCurrentContentSpecType = -1;
    this.fSkipValidation = false;
    deref(this.fRootElement).clear();
    try {
      this.fNamespaces$$XMLDTDValidator = deref(xMLComponentManager).getFeature("http://xml.org/sax/features/namespaces");
    } catch (e) {
      caught(e, "XMLConfigurationException");
      this.fNamespaces$$XMLDTDValidator = true;
    }
    try {
      this.fValidation$$XMLDTDValidator = xMLComponentManager!.getFeature("http://xml.org/sax/features/validation");
    } catch (e) {
      caught(e, "XMLConfigurationException");
      this.fValidation$$XMLDTDValidator = false;
    }
    try {
      this.fDTDValidation$$XMLDTDValidator = !xMLComponentManager!.getFeature("http://apache.org/xml/features/validation/schema");
    } catch (e) {
      caught(e, "XMLConfigurationException");
      this.fDTDValidation$$XMLDTDValidator = true;
    }
    try {
      this.fDynamicValidation$$XMLDTDValidator = xMLComponentManager!.getFeature("http://apache.org/xml/features/validation/dynamic");
    } catch (e) {
      caught(e, "XMLConfigurationException");
      this.fDynamicValidation$$XMLDTDValidator = false;
    }
    try {
      this.fWarnDuplicateAttdef$$XMLDTDValidator = xMLComponentManager!.getFeature("http://apache.org/xml/features/validation/warn-on-duplicate-attdef");
    } catch (e) {
      caught(e, "XMLConfigurationException");
      this.fWarnDuplicateAttdef$$XMLDTDValidator = false;
    }
    this.fValidationManager$$XMLDTDValidator = javaCheckCast(xMLComponentManager!.getProperty("http://apache.org/xml/properties/internal/validation-manager"), isValidationManager, "org.apache.xerces.impl.validation.ValidationManager");
    deref(this.fValidationManager$$XMLDTDValidator).reset();
    this.fValidationManager$$XMLDTDValidator!.addValidationState(this.fValidationState$$XMLDTDValidator);
    deref(this.fValidationState$$XMLDTDValidator).resetIDTables();
    this.fErrorReporter$$XMLDTDValidator = javaCheckCast(xMLComponentManager!.getProperty("http://apache.org/xml/properties/internal/error-reporter"), isXMLErrorReporter, "org.apache.xerces.impl.XMLErrorReporter");
    this.fSymbolTable$$XMLDTDValidator = javaCheckCast(xMLComponentManager!.getProperty("http://apache.org/xml/properties/internal/symbol-table"), isSymbolTable, "org.apache.xerces.util.SymbolTable");
    try {
      this.fGrammarPool$$XMLDTDValidator = javaCheckCast(xMLComponentManager!.getProperty("http://apache.org/xml/properties/internal/grammar-pool"), isXMLGrammarPool, "org.apache.xerces.xni.grammars.XMLGrammarPool");
    } catch (e) {
      caught(e, "XMLConfigurationException");
      this.fGrammarPool$$XMLDTDValidator = null;
    }
    deref(this.fGrammarBucket$$XMLDTDValidator).clear();
    this.fDatatypeValidatorFactory$$XMLDTDValidator = javaCheckCast(xMLComponentManager!.getProperty("http://apache.org/xml/properties/internal/datatype-validator-factory"), isDTDDVFactory, "org.apache.xerces.impl.dv.DTDDVFactory");
    this.fElementDepth$$XMLDTDValidator = -1;
    this.init$$XMLDTDValidator();
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#getRecognizedFeatures()[Ljava/lang/String;
  getRecognizedFeatures(): string[] | null {
    return XMLDTDValidator.RECOGNIZED_FEATURES!.slice();
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#setFeature(Ljava/lang/String;Z)V
  setFeature(_string: string | null, _bl: boolean): void {}

  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#getRecognizedProperties()[Ljava/lang/String;
  getRecognizedProperties(): string[] | null {
    return XMLDTDValidator.RECOGNIZED_PROPERTIES!.slice();
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#setProperty(Ljava/lang/String;Ljava/lang/Object;)V
  setProperty(_string: string | null, _object: unknown): void {}

  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#setDocumentHandler(Lorg/apache/xerces/xni/XMLDocumentHandler;)V
  setDocumentHandler$XMLDocumentHandler(xMLDocumentHandler: XMLDocumentHandler | null): void {
    this.fDocumentHandler$$XMLDTDValidator = xMLDocumentHandler;
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#setDocumentSource(Lorg/apache/xerces/xni/parser/XMLDocumentSource;)V
  setDocumentSource(xMLDocumentSource: XMLDocumentSource | null): void {
    this.fDocumentSource$$XMLDTDValidator = xMLDocumentSource;
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#startDocument(Lorg/apache/xerces/xni/XMLLocator;Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  startDocument(xMLLocator: XMLLocator | null, string: string | null, augmentations: Augmentations | null): void {
    if (this.fGrammarPool$$XMLDTDValidator !== null) {
      const grammarArray = this.fGrammarPool$$XMLDTDValidator.retrieveInitialGrammarSet("http://www.w3.org/TR/REC-xml");
      for (let i = 0; i < deref(grammarArray).length; i++) {
        deref(this.fGrammarBucket$$XMLDTDValidator).putGrammar(javaCheckCast(grammarArray![i], isDTDGrammar, "org.apache.xerces.impl.dtd.DTDGrammar"));
      }
    }
    this.fDocLocation = xMLLocator;
    if (this.fDocumentHandler$$XMLDTDValidator !== null) {
      this.fDocumentHandler$$XMLDTDValidator.startDocument(xMLLocator, string, augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#xmlDecl(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  xmlDecl(string: string | null, string2: string | null, string3: string | null, augmentations: Augmentations | null): void {
    deref(this.fGrammarBucket$$XMLDTDValidator).setStandalone(string3 !== null && string3 === "yes");
    if (this.fDocumentHandler$$XMLDTDValidator !== null) {
      this.fDocumentHandler$$XMLDTDValidator.xmlDecl(string, string2, string3, augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#doctypeDecl(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  doctypeDecl(string: string | null, string2: string | null, string3: string | null, augmentations: Augmentations | null): void {
    this.fSeenDoctypeDecl$$XMLDTDValidator = true;
    deref(this.fRootElement).setValues$SSSS(null, string, string, null);
    const xMLDTDDescription = XMLDTDDescription.new$SSSSS(string2, string3, deref(this.fDocLocation).getExpandedSystemId(), XMLEntityManager.expandSystemId$S(string3), string);
    this.fDTDGrammar$$XMLDTDValidator = deref(this.fGrammarBucket$$XMLDTDValidator).getGrammar(xMLDTDDescription);
    if (this.fDTDGrammar$$XMLDTDValidator === null && this.fGrammarPool$$XMLDTDValidator !== null) {
      this.fDTDGrammar$$XMLDTDValidator = javaCheckCast(this.fGrammarPool$$XMLDTDValidator.retrieveGrammar(xMLDTDDescription), isDTDGrammar, "org.apache.xerces.impl.dtd.DTDGrammar");
    }
    if (this.fDTDGrammar$$XMLDTDValidator === null) {
      this.fDTDGrammar$$XMLDTDValidator = DTDGrammar.new$OO(this.fSymbolTable$$XMLDTDValidator, xMLDTDDescription);
    } else {
      deref(this.fValidationManager$$XMLDTDValidator).setCachedDTD(true);
    }
    this.fGrammarBucket$$XMLDTDValidator!.setActiveGrammar(this.fDTDGrammar$$XMLDTDValidator);
    if (this.fDocumentHandler$$XMLDTDValidator !== null) {
      this.fDocumentHandler$$XMLDTDValidator.doctypeDecl(string, string2, string3, augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#startPrefixMapping(Ljava/lang/String;Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  startPrefixMapping(string: string | null, string2: string | null, augmentations: Augmentations | null): void {
    if (this.fDocumentHandler$$XMLDTDValidator !== null) {
      this.fDocumentHandler$$XMLDTDValidator.startPrefixMapping(string, string2, augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#startElement(Lorg/apache/xerces/xni/QName;Lorg/apache/xerces/xni/XMLAttributes;Lorg/apache/xerces/xni/Augmentations;)V
  startElement(qName: QName | null, xMLAttributes: XMLAttributes | null, augmentations: Augmentations | null): void {
    this.handleStartElement$OO(qName, xMLAttributes);
    if (this.fDocumentHandler$$XMLDTDValidator !== null) {
      this.fDocumentHandler$$XMLDTDValidator.startElement(qName, xMLAttributes, augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#emptyElement(Lorg/apache/xerces/xni/QName;Lorg/apache/xerces/xni/XMLAttributes;Lorg/apache/xerces/xni/Augmentations;)V
  emptyElement(qName: QName | null, xMLAttributes: XMLAttributes | null, augmentations: Augmentations | null): void {
    const bl = this.handleStartElement$OO(qName, xMLAttributes);
    if (this.fDocumentHandler$$XMLDTDValidator !== null) {
      this.fDocumentHandler$$XMLDTDValidator.emptyElement(qName, xMLAttributes, augmentations);
    }
    if (!bl) {
      this.handleEndElement$OOZ(qName, augmentations, true);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#characters(Lorg/apache/xerces/xni/XMLString;Lorg/apache/xerces/xni/Augmentations;)V
  characters(xMLString: XMLString | null, augmentations: Augmentations | null): void {
    let bl = true;
    let bl2 = true;
    for (let i = deref(xMLString).offset; i < xMLString!.offset + xMLString!.length; i++) {
      if (!XMLChar.isSpace(readChar(xMLString!.ch, i))) {
        bl2 = false;
        break;
      }
    }
    if (this.fInElementContent && bl2 && !this.fInCDATASection$$XMLDTDValidator && this.fDocumentHandler$$XMLDTDValidator !== null) {
      this.fDocumentHandler$$XMLDTDValidator.ignorableWhitespace(xMLString, augmentations);
      bl = false;
    }
    if (this.fPerformValidation$$XMLDTDValidator) {
      if (this.fInElementContent) {
        if (deref(this.fGrammarBucket$$XMLDTDValidator).getStandalone() && deref(this.fDTDGrammar$$XMLDTDValidator).getElementDeclIsExternal(this.fCurrentElementIndex$$XMLDTDValidator) && bl2) {
          deref(this.fErrorReporter$$XMLDTDValidator).reportError$SSAOH("http://www.w3.org/TR/1998/REC-xml-19980210", "MSG_WHITE_SPACE_IN_ELEMENT_CONTENT_WHEN_STANDALONE", null, 1);
        }
        if (!bl2) {
          this.charDataInContent();
        }
      }
      if (this.fCurrentContentSpecType === 1) {
        this.charDataInContent();
      }
    }
    if (bl && this.fDocumentHandler$$XMLDTDValidator !== null) {
      this.fDocumentHandler$$XMLDTDValidator.characters(xMLString, augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#ignorableWhitespace(Lorg/apache/xerces/xni/XMLString;Lorg/apache/xerces/xni/Augmentations;)V
  ignorableWhitespace(xMLString: XMLString | null, augmentations: Augmentations | null): void {
    if (this.fDocumentHandler$$XMLDTDValidator !== null) {
      this.fDocumentHandler$$XMLDTDValidator.ignorableWhitespace(xMLString, augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#endElement(Lorg/apache/xerces/xni/QName;Lorg/apache/xerces/xni/Augmentations;)V
  endElement(qName: QName | null, augmentations: Augmentations | null): void {
    this.handleEndElement$OOZ(qName, augmentations, false);
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#endPrefixMapping(Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  endPrefixMapping(string: string | null, augmentations: Augmentations | null): void {
    if (this.fDocumentHandler$$XMLDTDValidator !== null) {
      this.fDocumentHandler$$XMLDTDValidator.endPrefixMapping(string, augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#startCDATA(Lorg/apache/xerces/xni/Augmentations;)V
  startCDATA(augmentations: Augmentations | null): void {
    if (this.fPerformValidation$$XMLDTDValidator && this.fInElementContent) {
      this.charDataInContent();
    }
    this.fInCDATASection$$XMLDTDValidator = true;
    if (this.fDocumentHandler$$XMLDTDValidator !== null) {
      this.fDocumentHandler$$XMLDTDValidator.startCDATA(augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#endCDATA(Lorg/apache/xerces/xni/Augmentations;)V
  endCDATA(augmentations: Augmentations | null): void {
    this.fInCDATASection$$XMLDTDValidator = false;
    if (this.fDocumentHandler$$XMLDTDValidator !== null) {
      this.fDocumentHandler$$XMLDTDValidator.endCDATA(augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#endDocument(Lorg/apache/xerces/xni/Augmentations;)V
  endDocument(augmentations: Augmentations | null): void {
    if (this.fDocumentHandler$$XMLDTDValidator !== null) {
      this.fDocumentHandler$$XMLDTDValidator.endDocument(augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#comment(Lorg/apache/xerces/xni/XMLString;Lorg/apache/xerces/xni/Augmentations;)V
  comment(xMLString: XMLString | null, augmentations: Augmentations | null): void {
    if (this.fDocumentHandler$$XMLDTDValidator !== null) {
      this.fDocumentHandler$$XMLDTDValidator.comment(xMLString, augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#processingInstruction(Ljava/lang/String;Lorg/apache/xerces/xni/XMLString;Lorg/apache/xerces/xni/Augmentations;)V
  processingInstruction(string: string | null, xMLString: XMLString | null, augmentations: Augmentations | null): void {
    if (this.fDocumentHandler$$XMLDTDValidator !== null) {
      this.fDocumentHandler$$XMLDTDValidator.processingInstruction(string, xMLString, augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#startGeneralEntity(Ljava/lang/String;Lorg/apache/xerces/xni/XMLResourceIdentifier;Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  startGeneralEntity(string: string | null, xMLResourceIdentifier: XMLResourceIdentifier | null, string2: string | null, augmentations: Augmentations | null): void {
    if (this.fPerformValidation$$XMLDTDValidator && this.fDTDGrammar$$XMLDTDValidator !== null && deref(this.fGrammarBucket$$XMLDTDValidator).getStandalone()) {
      XMLDTDProcessor.checkStandaloneEntityRef(string, this.fDTDGrammar$$XMLDTDValidator, this.fEntityDecl$$XMLDTDValidator, this.fErrorReporter$$XMLDTDValidator);
    }
    if (this.fDocumentHandler$$XMLDTDValidator !== null) {
      this.fDocumentHandler$$XMLDTDValidator.startGeneralEntity(string, xMLResourceIdentifier, string2, augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#endGeneralEntity(Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  endGeneralEntity(string: string | null, augmentations: Augmentations | null): void {
    if (this.fDocumentHandler$$XMLDTDValidator !== null) {
      this.fDocumentHandler$$XMLDTDValidator.endGeneralEntity(string, augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#textDecl(Ljava/lang/String;Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  textDecl$SSO(string: string | null, string2: string | null, augmentations: Augmentations | null): void {
    if (this.fDocumentHandler$$XMLDTDValidator !== null) {
      this.fDocumentHandler$$XMLDTDValidator.textDecl$SSO(string, string2, augmentations);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#addDTDDefaultAttrsAndValidate(ILorg/apache/xerces/xni/XMLAttributes;)V
  private addDTDDefaultAttrsAndValidate(n: number, xMLAttributes: XMLAttributes | null): void {
    if (n !== -1 && this.fDTDGrammar$$XMLDTDValidator !== null) {
      this.fDTDGrammar$$XMLDTDValidator.getElementDecl$IO(n, this.fTempElementDecl);
      const qName = deref(this.fTempElementDecl).name;
      for (let i = this.fDTDGrammar$$XMLDTDValidator.getFirstAttributeDeclIndex(n); i !== -1; i = this.fDTDGrammar$$XMLDTDValidator.getNextAttributeDeclIndex(i)) {
        this.fDTDGrammar$$XMLDTDValidator.getAttributeDecl$IO(i, this.fTempAttDecl);
        let string = deref(deref(this.fTempAttDecl).name).prefix;
        let string2 = this.fTempAttDecl!.name!.localpart;
        const string3 = this.fTempAttDecl!.name!.rawname;
        const string4 = this.getAttributeTypeName(this.fTempAttDecl);
        const s = deref(this.fTempAttDecl!.simpleType).defaultType;
        let string5: string | null = null;
        if (this.fTempAttDecl!.simpleType!.defaultValue !== null) {
          string5 = this.fTempAttDecl!.simpleType!.defaultValue;
        }
        let bl = false;
        const bl2 = s === 2;
        const bl3 = string4 === XMLSymbols.fCDATASymbol;
        if (!bl3 || bl2 || string5 !== null) {
          const n2 = deref(xMLAttributes).getLength();
          for (let j = 0; j < n2; j++) {
            if (xMLAttributes!.getQName(j) === string3) {
              bl = true;
              break;
            }
          }
        }
        if (!bl) {
          if (bl2) {
            if (this.fValidation$$XMLDTDValidator) {
              const objectArray: unknown[] = [deref(qName).localpart, string3];
              deref(this.fErrorReporter$$XMLDTDValidator).reportError$SSAOH("http://www.w3.org/TR/1998/REC-xml-19980210", "MSG_REQUIRED_ATTRIBUTE_NOT_SPECIFIED", objectArray, 1);
            }
          } else if (string5 !== null) {
            if (this.fPerformValidation$$XMLDTDValidator && deref(this.fGrammarBucket$$XMLDTDValidator).getStandalone() && this.fDTDGrammar$$XMLDTDValidator.getAttributeDeclIsExternal(i)) {
              const objectArray: unknown[] = [deref(qName).localpart, string3];
              deref(this.fErrorReporter$$XMLDTDValidator).reportError$SSAOH("http://www.w3.org/TR/1998/REC-xml-19980210", "MSG_DEFAULTED_ATTRIBUTE_NOT_SPECIFIED", objectArray, 1);
            }
            if (this.fNamespaces$$XMLDTDValidator) {
              const n3 = deref(string3).indexOf(":");
              if (n3 !== -1) {
                string = javaSubstring(string3!, 0, n3);
                string = deref(this.fSymbolTable$$XMLDTDValidator).addSymbol$S(string);
                string2 = javaSubstring(string3!, n3 + 1);
                string2 = this.fSymbolTable$$XMLDTDValidator!.addSymbol$S(string2);
              }
            }
            deref(this.fTempQName$$XMLDTDValidator).setValues$SSSS(string, string2, string3, this.fTempAttDecl!.name!.uri);
            deref(xMLAttributes).addAttribute(this.fTempQName$$XMLDTDValidator, string4, string5);
          }
        }
      }
      const n4 = deref(xMLAttributes).getLength();
      for (let k = 0; k < n4; k++) {
        const string6 = xMLAttributes!.getQName(k);
        let bl4 = false;
        if (this.fPerformValidation$$XMLDTDValidator && deref(this.fGrammarBucket$$XMLDTDValidator).getStandalone()) {
          const string7 = xMLAttributes!.getNonNormalizedValue(k);
          if (string7 !== null) {
            const string8 = this.getExternalEntityRefInAttrValue(string7);
            if (string8 !== null) {
              deref(this.fErrorReporter$$XMLDTDValidator).reportError$SSAOH("http://www.w3.org/TR/1998/REC-xml-19980210", "MSG_REFERENCE_TO_EXTERNALLY_DECLARED_ENTITY_WHEN_STANDALONE", [string8], 1);
            }
          }
        }
        let n5: number;
        for (n5 = this.fDTDGrammar$$XMLDTDValidator.getFirstAttributeDeclIndex(n); n5 !== -1; n5 = this.fDTDGrammar$$XMLDTDValidator.getNextAttributeDeclIndex(n5)) {
          this.fDTDGrammar$$XMLDTDValidator.getAttributeDecl$IO(n5, this.fTempAttDecl);
          if (deref(deref(this.fTempAttDecl).name).rawname === string6) {
            bl4 = true;
            break;
          }
        }
        if (!bl4) {
          if (this.fPerformValidation$$XMLDTDValidator) {
            const objectArray: unknown[] = [deref(qName).rawname, string6];
            deref(this.fErrorReporter$$XMLDTDValidator).reportError$SSAOH("http://www.w3.org/TR/1998/REC-xml-19980210", "MSG_ATTRIBUTE_NOT_DECLARED", objectArray, 1);
          }
        } else {
          const string9 = this.getAttributeTypeName(this.fTempAttDecl);
          xMLAttributes!.setType(k, string9);
          let bl5 = false;
          const string10 = xMLAttributes!.getValue$I(k);
          let string11 = string10;
          if (xMLAttributes!.isSpecified(k) && string9 !== XMLSymbols.fCDATASymbol) {
            bl5 = this.normalizeAttrValue(xMLAttributes, k);
            string11 = xMLAttributes!.getValue$I(k);
            if (this.fPerformValidation$$XMLDTDValidator && deref(this.fGrammarBucket$$XMLDTDValidator).getStandalone() && bl5 && this.fDTDGrammar$$XMLDTDValidator.getAttributeDeclIsExternal(n5)) {
              deref(this.fErrorReporter$$XMLDTDValidator).reportError$SSAOH("http://www.w3.org/TR/1998/REC-xml-19980210", "MSG_ATTVALUE_CHANGED_DURING_NORMALIZATION_WHEN_STANDALONE", [string6, string10, string11], 1);
            }
          }
          if (this.fPerformValidation$$XMLDTDValidator) {
            if (deref(this.fTempAttDecl!.simpleType).defaultType === 1) {
              const string12 = this.fTempAttDecl!.simpleType!.defaultValue;
              if (deref(string11) !== string12) {
                const objectArray: unknown[] = [deref(qName).localpart, string6, string11, string12];
                deref(this.fErrorReporter$$XMLDTDValidator).reportError$SSAOH("http://www.w3.org/TR/1998/REC-xml-19980210", "MSG_FIXED_ATTVALUE_INVALID", objectArray, 1);
              }
            }
            const type = this.fTempAttDecl!.simpleType!.type;
            if (type === 1 || type === 2 || type === 3 || type === 4 || type === 5 || type === 6) {
              this.validateDTDattribute(qName, string11, this.fTempAttDecl);
            }
          }
        }
      }
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#getExternalEntityRefInAttrValue(Ljava/lang/String;)Ljava/lang/String;
  private getExternalEntityRefInAttrValue(string: string | null): string | null {
    const n = deref(string).length;
    for (let i = string!.indexOf("&"); i !== -1; i = string!.indexOf("&", i + 1)) {
      if (i + 1 < n && string!.charCodeAt(i + 1) !== 0x23) {
        const n2 = string!.indexOf(";", i + 1);
        let string2 = javaSubstring(string!, i + 1, n2) as string | null;
        string2 = deref(this.fSymbolTable$$XMLDTDValidator).addSymbol$S(string2);
        const n3 = deref(this.fDTDGrammar$$XMLDTDValidator).getEntityDeclIndex(string2);
        if (n3 > -1) {
          this.fDTDGrammar$$XMLDTDValidator!.getEntityDecl(n3, this.fEntityDecl$$XMLDTDValidator);
          if (deref(this.fEntityDecl$$XMLDTDValidator).inExternal || (string2 = this.getExternalEntityRefInAttrValue(this.fEntityDecl$$XMLDTDValidator!.value)) !== null) {
            return string2;
          }
        }
      }
    }
    return null;
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#validateDTDattribute(Lorg/apache/xerces/xni/QName;Ljava/lang/String;Lorg/apache/xerces/impl/dtd/XMLAttributeDecl;)V
  private validateDTDattribute(_qName: QName | null, string: string | null, xMLAttributeDecl: XMLAttributeDecl | null): void {
    switch (deref(deref(xMLAttributeDecl).simpleType).type) {
      case 1: {
        const bl = xMLAttributeDecl!.simpleType!.list;
        try {
          if (bl) {
            deref(this.fValENTITIES).validate(string, this.fValidationState$$XMLDTDValidator);
          } else {
            deref(this.fValENTITY).validate(string, this.fValidationState$$XMLDTDValidator);
          }
        } catch (e) {
          const ex = caught(e, "InvalidDatatypeValueException") as InvalidDatatypeValueException;
          deref(this.fErrorReporter$$XMLDTDValidator).reportError$SSAOH("http://www.w3.org/TR/1998/REC-xml-19980210", ex.getKey(), ex.getArgs(), 1);
        }
        break;
      }
      case 2:
      case 6: {
        let bl = false;
        const stringArray = xMLAttributeDecl!.simpleType!.enumeration;
        if (stringArray === null) {
          bl = false;
        } else {
          for (let i = 0; i < stringArray.length; i++) {
            if (string === stringArray[i] || deref(string) === stringArray[i]) {
              bl = true;
              break;
            }
          }
        }
        if (!bl) {
          const stringBuffer = JavaStringBuffer.new$();
          if (stringArray !== null) {
            for (let i = 0; i < stringArray.length; i++) {
              stringBuffer.append(String(stringArray[i]) + " ");
            }
          }
          deref(this.fErrorReporter$$XMLDTDValidator).reportError$SSAOH("http://www.w3.org/TR/1998/REC-xml-19980210", "MSG_ATTRIBUTE_VALUE_NOT_IN_LIST", [deref(xMLAttributeDecl!.name).rawname, string, stringBuffer], 1);
        }
        break;
      }
      case 3:
        try {
          deref(this.fValID).validate(string, this.fValidationState$$XMLDTDValidator);
        } catch (e) {
          const ex = caught(e, "InvalidDatatypeValueException") as InvalidDatatypeValueException;
          deref(this.fErrorReporter$$XMLDTDValidator).reportError$SSAOH("http://www.w3.org/TR/1998/REC-xml-19980210", ex.getKey(), ex.getArgs(), 1);
        }
        break;
      case 4: {
        const bl = xMLAttributeDecl!.simpleType!.list;
        try {
          if (bl) {
            deref(this.fValIDRefs).validate(string, this.fValidationState$$XMLDTDValidator);
          } else {
            deref(this.fValIDRef).validate(string, this.fValidationState$$XMLDTDValidator);
          }
        } catch (e) {
          const ex = caught(e, "InvalidDatatypeValueException") as InvalidDatatypeValueException;
          let string2 = ex.getKey();
          if (bl) {
            string2 = "IDREFSInvalid";
          }
          deref(this.fErrorReporter$$XMLDTDValidator).reportError$SSAOH("http://www.w3.org/TR/1998/REC-xml-19980210", string2, ex.getArgs(), 1);
        }
        break;
      }
      case 5: {
        const bl = xMLAttributeDecl!.simpleType!.list;
        try {
          if (bl) {
            deref(this.fValNMTOKENS).validate(string, this.fValidationState$$XMLDTDValidator);
          } else {
            deref(this.fValNMTOKEN).validate(string, this.fValidationState$$XMLDTDValidator);
          }
        } catch (e) {
          caught(e, "InvalidDatatypeValueException");
          if (bl) {
            deref(this.fErrorReporter$$XMLDTDValidator).reportError$SSAOH("http://www.w3.org/TR/1998/REC-xml-19980210", "NMTOKENSInvalid", [string], 1);
          } else {
            deref(this.fErrorReporter$$XMLDTDValidator).reportError$SSAOH("http://www.w3.org/TR/1998/REC-xml-19980210", "NMTOKENInvalid", [string], 1);
          }
        }
        break;
      }
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#normalizeAttrValue(Lorg/apache/xerces/xni/XMLAttributes;I)Z
  private normalizeAttrValue(xMLAttributes: XMLAttributes | null, n: number): boolean {
    let bl = true;
    let bl2 = false;
    let bl3 = false;
    let n2 = 0;
    let _n3 = 0;
    const string = deref(xMLAttributes).getValue$I(n);
    const cArray = newChars(deref(string).length);
    deref(this.fBuffer$$XMLDTDValidator).setLength(0);
    getChars(string!, 0, string!.length, cArray, 0);
    for (let i = 0; i < cArray.length; i++) {
      if (cArray[i] === 0x20) {
        if (bl3) {
          bl2 = true;
          bl3 = false;
        }
        if (bl2 && !bl) {
          bl2 = false;
          this.fBuffer$$XMLDTDValidator!.appendChar(cArray[i]);
          n2++;
        } else if (bl || !bl2) {
          _n3++;
        }
      } else {
        bl3 = true;
        bl2 = false;
        bl = false;
        this.fBuffer$$XMLDTDValidator!.appendChar(cArray[i]);
        n2++;
      }
    }
    if (n2 > 0 && this.fBuffer$$XMLDTDValidator!.charAt(n2 - 1) === 0x20) {
      this.fBuffer$$XMLDTDValidator!.setLength(n2 - 1);
    }
    const string2 = this.fBuffer$$XMLDTDValidator!.toString();
    xMLAttributes!.setValue(n, string2);
    return string !== string2;
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#rootElementSpecified(Lorg/apache/xerces/xni/QName;)V
  private rootElementSpecified(qName: QName | null): void {
    if (this.fPerformValidation$$XMLDTDValidator) {
      const string = deref(this.fRootElement).rawname;
      const string2 = deref(qName).rawname;
      if (string === null || string !== string2) {
        deref(this.fErrorReporter$$XMLDTDValidator).reportError$SSAOH("http://www.w3.org/TR/1998/REC-xml-19980210", "RootElementTypeMustMatchDoctypedecl", [string, string2], 1);
      }
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#checkContent(I[Lorg/apache/xerces/xni/QName;II)I
  private checkContent(n: number, qNameArray: (QName | null)[] | null, n2: number, n3: number): number {
    deref(this.fDTDGrammar$$XMLDTDValidator).getElementDecl$IO(n, this.fTempElementDecl);
    const n4 = this.fCurrentContentSpecType;
    if (n4 === 1) {
      if (n3 !== 0) {
        return 0;
      }
    } else if (n4 !== 0) {
      if (n4 === 2 || n4 === 3) {
        const contentModelValidator: ContentModelValidator | null = deref(this.fTempElementDecl).contentModelValidator;
        return deref(contentModelValidator).validate(qNameArray, n2, n3);
      }
    }
    return -1;
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#getContentSpecType(I)I
  private getContentSpecType(n: number): number {
    let s = -1;
    if (n > -1 && deref(this.fDTDGrammar$$XMLDTDValidator).getElementDecl$IO(n, this.fTempElementDecl)) {
      s = deref(this.fTempElementDecl).type;
    }
    return s;
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#charDataInContent()V
  private charDataInContent(): void {
    if (deref(this.fElementChildren).length <= this.fElementChildrenLength) {
      const qNameArray = newArray<QName | null>(this.fElementChildren!.length * 2, null);
      for (let i = 0; i < this.fElementChildren!.length; i++) qNameArray[i] = this.fElementChildren![i]; // System.arraycopy (header)
      this.fElementChildren = qNameArray;
    }
    let qName = at(this.fElementChildren, this.fElementChildrenLength);
    if (qName === null) {
      for (let i = this.fElementChildrenLength; i < this.fElementChildren!.length; i++) {
        aset(this.fElementChildren, i, QName.new$());
      }
      qName = at(this.fElementChildren, this.fElementChildrenLength);
    }
    deref(qName).clear();
    this.fElementChildrenLength++;
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#getAttributeTypeName(Lorg/apache/xerces/impl/dtd/XMLAttributeDecl;)Ljava/lang/String;
  private getAttributeTypeName(xMLAttributeDecl: XMLAttributeDecl | null): string | null {
    switch (deref(deref(xMLAttributeDecl).simpleType).type) {
      case 1:
        return xMLAttributeDecl!.simpleType!.list ? XMLSymbols.fENTITIESSymbol : XMLSymbols.fENTITYSymbol;
      case 2: {
        let stringBuffer = "";
        stringBuffer += "(";
        for (let i = 0; i < deref(xMLAttributeDecl!.simpleType!.enumeration).length; i++) {
          if (i > 0) {
            stringBuffer += "|";
          }
          stringBuffer += String(xMLAttributeDecl!.simpleType!.enumeration![i]);
        }
        stringBuffer += ")";
        return deref(this.fSymbolTable$$XMLDTDValidator).addSymbol$S(stringBuffer);
      }
      case 3:
        return XMLSymbols.fIDSymbol;
      case 4:
        return xMLAttributeDecl!.simpleType!.list ? XMLSymbols.fIDREFSSymbol : XMLSymbols.fIDREFSymbol;
      case 5:
        return xMLAttributeDecl!.simpleType!.list ? XMLSymbols.fNMTOKENSSymbol : XMLSymbols.fNMTOKENSymbol;
      case 6:
        return XMLSymbols.fNOTATIONSymbol;
      default:
        return XMLSymbols.fCDATASymbol;
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#init()V
  private init$$XMLDTDValidator(): void {
    if (this.fValidation$$XMLDTDValidator) {
      try {
        this.fValID = deref(this.fDatatypeValidatorFactory$$XMLDTDValidator).getBuiltInDV(XMLSymbols.fIDSymbol);
        this.fValIDRef = this.fDatatypeValidatorFactory$$XMLDTDValidator!.getBuiltInDV(XMLSymbols.fIDREFSymbol);
        this.fValIDRefs = this.fDatatypeValidatorFactory$$XMLDTDValidator!.getBuiltInDV(XMLSymbols.fIDREFSSymbol);
        this.fValENTITY = this.fDatatypeValidatorFactory$$XMLDTDValidator!.getBuiltInDV(XMLSymbols.fENTITYSymbol);
        this.fValENTITIES = this.fDatatypeValidatorFactory$$XMLDTDValidator!.getBuiltInDV(XMLSymbols.fENTITIESSymbol);
        this.fValNMTOKEN = this.fDatatypeValidatorFactory$$XMLDTDValidator!.getBuiltInDV(XMLSymbols.fNMTOKENSymbol);
        this.fValNMTOKENS = this.fDatatypeValidatorFactory$$XMLDTDValidator!.getBuiltInDV(XMLSymbols.fNMTOKENSSymbol);
        this.fValNOTATION = this.fDatatypeValidatorFactory$$XMLDTDValidator!.getBuiltInDV(XMLSymbols.fNOTATIONSymbol);
      } catch (e) {
        caught(e, "Exception").printStackTrace();
      }
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#ensureStackCapacity(I)V
  private ensureStackCapacity$I(n: number): void {
    if (n === deref(this.fElementQNamePartsStack).length) {
      const qNameArray = newArray<QName | null>(n * 2, null);
      for (let i = 0; i < n; i++) qNameArray[i] = this.fElementQNamePartsStack![i]; // System.arraycopy (header)
      this.fElementQNamePartsStack = qNameArray;
      const qName = at(this.fElementQNamePartsStack, n);
      if (qName === null) {
        for (let i = n; i < this.fElementQNamePartsStack.length; i++) {
          aset(this.fElementQNamePartsStack, i, QName.new$());
        }
      }
      let nArray = newArray<number>(n * 2, 0);
      for (let i = 0; i < n; i++) nArray[i] = this.fElementIndexStack![i]; // System.arraycopy (header)
      this.fElementIndexStack = nArray;
      nArray = newArray<number>(n * 2, 0);
      for (let i = 0; i < n; i++) nArray[i] = this.fContentSpecTypeStack![i]; // System.arraycopy (header)
      this.fContentSpecTypeStack = nArray;
    }
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#handleStartElement(Lorg/apache/xerces/xni/QName;Lorg/apache/xerces/xni/XMLAttributes;)Z
  protected handleStartElement$OO(qName: QName | null, xMLAttributes: XMLAttributes | null): boolean {
    this.fPerformValidation$$XMLDTDValidator = this.fValidation$$XMLDTDValidator && (!this.fDynamicValidation$$XMLDTDValidator || this.fSeenDoctypeDecl$$XMLDTDValidator) && (this.fDTDValidation$$XMLDTDValidator || this.fSeenDoctypeDecl$$XMLDTDValidator);
    if (!this.fSeenRootElement) {
      this.fSeenRootElement = true;
      deref(this.fValidationManager$$XMLDTDValidator).setEntityState(this.fDTDGrammar$$XMLDTDValidator);
      this.fValidationManager$$XMLDTDValidator!.setGrammarFound(this.fSeenDoctypeDecl$$XMLDTDValidator);
      this.rootElementSpecified(qName);
    }
    if (this.fDTDGrammar$$XMLDTDValidator === null) {
      if (!this.fPerformValidation$$XMLDTDValidator) {
        this.fCurrentElementIndex$$XMLDTDValidator = -1;
        this.fCurrentContentSpecType = -1;
        this.fInElementContent = false;
      }
      if (this.fPerformValidation$$XMLDTDValidator && !this.fSkipValidation) {
        this.fSkipValidation = true;
        deref(this.fErrorReporter$$XMLDTDValidator).reportError$SSAOH("http://www.w3.org/TR/1998/REC-xml-19980210", "MSG_GRAMMAR_NOT_FOUND", [deref(qName).rawname], 1);
      }
      if (this.fDocumentSource$$XMLDTDValidator !== null) {
        this.fDocumentSource$$XMLDTDValidator.setDocumentHandler$XMLDocumentHandler(this.fDocumentHandler$$XMLDTDValidator);
        return true;
      }
    } else {
      this.fCurrentElementIndex$$XMLDTDValidator = this.fDTDGrammar$$XMLDTDValidator.getElementDeclIndex$O(qName);
      this.fCurrentContentSpecType = this.getContentSpecType(this.fCurrentElementIndex$$XMLDTDValidator);
      if (this.fCurrentContentSpecType === -1 && this.fPerformValidation$$XMLDTDValidator) {
        deref(this.fErrorReporter$$XMLDTDValidator).reportError$SSAOH("http://www.w3.org/TR/1998/REC-xml-19980210", "MSG_ELEMENT_NOT_DECLARED", [deref(qName).rawname], 1);
      } else {
        this.addDTDDefaultAttrsAndValidate(this.fCurrentElementIndex$$XMLDTDValidator, xMLAttributes);
      }
    }
    this.fInElementContent = this.fCurrentContentSpecType === 3;
    this.fElementDepth$$XMLDTDValidator++;
    if (this.fPerformValidation$$XMLDTDValidator) {
      if (deref(this.fElementChildrenOffsetStack).length <= this.fElementDepth$$XMLDTDValidator) {
        const nArray = newArray<number>(this.fElementChildrenOffsetStack!.length * 2, 0);
        for (let i = 0; i < this.fElementChildrenOffsetStack!.length; i++) nArray[i] = this.fElementChildrenOffsetStack![i]; // System.arraycopy (header)
        this.fElementChildrenOffsetStack = nArray;
      }
      aset(this.fElementChildrenOffsetStack, this.fElementDepth$$XMLDTDValidator, this.fElementChildrenLength);
      if (deref(this.fElementChildren).length <= this.fElementChildrenLength) {
        const qNameArray = newArray<QName | null>(this.fElementChildrenLength * 2, null);
        for (let i = 0; i < this.fElementChildren!.length; i++) qNameArray[i] = this.fElementChildren![i]; // System.arraycopy (header)
        this.fElementChildren = qNameArray;
      }
      let qName2 = at(this.fElementChildren, this.fElementChildrenLength);
      if (qName2 === null) {
        for (let i = this.fElementChildrenLength; i < this.fElementChildren!.length; i++) {
          aset(this.fElementChildren, i, QName.new$());
        }
        qName2 = at(this.fElementChildren, this.fElementChildrenLength);
      }
      deref(qName2).setValues$O(qName);
      this.fElementChildrenLength++;
    }
    deref(this.fCurrentElement$$XMLDTDValidator).setValues$O(qName);
    this.ensureStackCapacity$I(this.fElementDepth$$XMLDTDValidator);
    deref(at(this.fElementQNamePartsStack, this.fElementDepth$$XMLDTDValidator)).setValues$O(this.fCurrentElement$$XMLDTDValidator);
    aset(this.fElementIndexStack, this.fElementDepth$$XMLDTDValidator, this.fCurrentElementIndex$$XMLDTDValidator);
    aset(this.fContentSpecTypeStack, this.fElementDepth$$XMLDTDValidator, this.fCurrentContentSpecType);
    return false;
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDValidator#handleEndElement(Lorg/apache/xerces/xni/QName;Lorg/apache/xerces/xni/Augmentations;Z)V
  protected handleEndElement$OOZ(qName: QName | null, augmentations: Augmentations | null, bl: boolean): void {
    this.fElementDepth$$XMLDTDValidator--;
    if (this.fPerformValidation$$XMLDTDValidator) {
      const n = this.fCurrentElementIndex$$XMLDTDValidator;
      if (n !== -1 && this.fCurrentContentSpecType !== -1) {
        const qNameArray = this.fElementChildren;
        const n2 = at(this.fElementChildrenOffsetStack, this.fElementDepth$$XMLDTDValidator + 1) + 1;
        const n3 = this.fElementChildrenLength - n2;
        const n4 = this.checkContent(n, qNameArray, n2, n3);
        if (n4 !== -1) {
          deref(this.fDTDGrammar$$XMLDTDValidator).getElementDecl$IO(n, this.fTempElementDecl);
          if (deref(this.fTempElementDecl).type === 1) {
            deref(this.fErrorReporter$$XMLDTDValidator).reportError$SSAOH("http://www.w3.org/TR/1998/REC-xml-19980210", "MSG_CONTENT_INVALID", [deref(qName).rawname, "EMPTY"], 1);
          } else {
            const string = n4 !== n3 ? "MSG_CONTENT_INVALID" : "MSG_CONTENT_INCOMPLETE";
            deref(this.fErrorReporter$$XMLDTDValidator).reportError$SSAOH("http://www.w3.org/TR/1998/REC-xml-19980210", string, [deref(qName).rawname, this.fDTDGrammar$$XMLDTDValidator!.getContentSpecAsString(n)], 1);
          }
        }
      }
      this.fElementChildrenLength = at(this.fElementChildrenOffsetStack, this.fElementDepth$$XMLDTDValidator + 1) + 1;
    }
    if (this.fDocumentHandler$$XMLDTDValidator !== null && !bl) {
      this.fDocumentHandler$$XMLDTDValidator.endElement(this.fCurrentElement$$XMLDTDValidator, augmentations);
    }
    if (this.fElementDepth$$XMLDTDValidator < -1) {
      throwJava("RuntimeException", "FWK008 Element stack underflow");
    } else if (this.fElementDepth$$XMLDTDValidator < 0) {
      deref(this.fCurrentElement$$XMLDTDValidator).clear();
      this.fCurrentElementIndex$$XMLDTDValidator = -1;
      this.fCurrentContentSpecType = -1;
      this.fInElementContent = false;
      if (this.fPerformValidation$$XMLDTDValidator) {
        const string = deref(this.fValidationState$$XMLDTDValidator).checkIDRefID();
        if (string !== null) {
          deref(this.fErrorReporter$$XMLDTDValidator).reportError$SSAOH("http://www.w3.org/TR/1998/REC-xml-19980210", "MSG_ELEMENT_WITH_ID_REQUIRED", [string], 1);
        }
      }
    } else {
      deref(this.fCurrentElement$$XMLDTDValidator).setValues$O(at(this.fElementQNamePartsStack, this.fElementDepth$$XMLDTDValidator));
      this.fCurrentElementIndex$$XMLDTDValidator = at(this.fElementIndexStack, this.fElementDepth$$XMLDTDValidator);
      this.fCurrentContentSpecType = at(this.fContentSpecTypeStack, this.fElementDepth$$XMLDTDValidator);
      this.fInElementContent = this.fCurrentContentSpecType === 3;
    }
  }
}

registerClass(XMLDTDValidator);
