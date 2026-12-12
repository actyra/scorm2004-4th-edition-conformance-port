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
// Translated from port/decompiled/vineflower/xercesImpl/org/apache/xerces/impl/XMLDocumentScannerImpl.java,
// checked against CFR's text and the bytecode (javap -c -p).
//
// @port java:org.apache.xerces.impl.XMLDocumentScannerImpl
//
// Whole: every member and its five inner classes, each whole. The scanner of a whole document: the XML
// declaration, the prolog (comments, processing instructions, the DOCTYPE), the DTD's internal and external
// subsets (handed to the DTD scanner), the root element (XMLDocumentFragmentScannerImpl's content dispatcher, with
// four hooks of its own), and the misc after it. Each part has a dispatcher, and the scanner moves from one to the
// next by state. The SCANNER_STATE_* ints and the three property and feature names are constants javac folds, so
// they have no tag.
//
// Kept as the original has them:
// - PrologDispatcher: a '&' in the prolog sets the reference state, whose case reports ReferenceIllegalInProlog
//   and leaves the state as it is, and content in the prolog reports ContentIllegalInProlog, reads one character
//   and falls into the same case (javap: no goto between the two). With continue-after-fatal-error on, a complete
//   scan of a '&' repeats without end, in the original as here (the scenarios scan it a step at a time).
// - PrologDispatcher's case 5 sets a state and falls into the break of cases 6 and default; TrailingMiscDispatcher's
//   case 3 falls into the break of its default.
// - DTDDispatcher sets the entity handler back to the scanner both before its early return and in its finally,
//   so the entity manager's setEntityHandler runs twice there.
//
// Dead in the original (exempt from coverage, each where it is, with its reason): PrologDispatcher's
// RootElementRequired block after its loop, which only a false complete flag leaves, and TrailingMiscDispatcher's
// test of peekChar for -1, which the entity scanner never gives.
//
// RECOGNIZED_FEATURES and RECOGNIZED_PROPERTIES are private in Java and protected here, as in
// XMLDocumentFragmentScannerImpl (whose header gives the reason). Members the inner dispatchers reach are public
// here, protected in Java, for the reason given there.
//
// Casts. reset's and setProperty's casts of the DTD scanner and the validation manager are checked with
// javaCheckCast. ContentDispatcher's this$0 is its superclass's (below), declared here with this class's type:
// ContentDispatcher.new$O takes only an XMLDocumentScannerImpl and passes it to the superclass's constructor, which
// keeps it.
import { registerClass } from "../../../../java/classes.ts";
import { caught, deref, javaCheckCast, javaSubstring, newArray, type JavaException } from "../../../../java/runtime.ts";
import { XMLDocumentFragmentScannerImpl, XMLDocumentFragmentScannerImpl$FragmentContentDispatcher, type XMLDocumentFragmentScannerImpl$Dispatcher } from "./XMLDocumentFragmentScannerImpl.ts";
import { XMLEntityManager } from "./XMLEntityManager.ts";
import { ValidationManager } from "./validation/ValidationManager.ts";
import { XMLChar } from "../util/XMLChar.ts";
import { XMLResourceIdentifierImpl } from "../util/XMLResourceIdentifierImpl.ts";
import { XMLStringBuffer } from "../util/XMLStringBuffer.ts";
import type { XMLResourceIdentifier } from "../xni/XMLResourceIdentifier.ts";
import { XMLString } from "../xni/XMLString.ts";
import { XNIException } from "../xni/XNIException.ts";
import type { XMLComponentManager } from "../xni/parser/XMLComponentManager.ts";
import { isXMLDTDScanner, type XMLDTDScanner } from "../xni/parser/XMLDTDScanner.ts";
import type { XMLInputSource } from "../xni/parser/XMLInputSource.ts";

const isValidationManager = (o: unknown): o is ValidationManager => o instanceof ValidationManager;

export class XMLDocumentScannerImpl extends XMLDocumentFragmentScannerImpl {
  static override readonly $javaName: string = "org.apache.xerces.impl.XMLDocumentScannerImpl";

  protected static readonly SCANNER_STATE_XML_DECL: number = 0;
  protected static readonly SCANNER_STATE_PROLOG: number = 5;
  protected static readonly SCANNER_STATE_TRAILING_MISC: number = 12;
  protected static readonly SCANNER_STATE_DTD_INTERNAL_DECLS: number = 17;
  protected static readonly SCANNER_STATE_DTD_EXTERNAL: number = 18;
  protected static readonly SCANNER_STATE_DTD_EXTERNAL_DECLS: number = 19;
  protected static readonly LOAD_EXTERNAL_DTD: string = "http://apache.org/xml/features/nonvalidating/load-external-dtd";
  protected static readonly DTD_SCANNER: string = "http://apache.org/xml/properties/internal/dtd-scanner";
  protected static readonly VALIDATION_MANAGER: string = "http://apache.org/xml/properties/internal/validation-manager";
  // @port java:org.apache.xerces.impl.XMLDocumentScannerImpl#RECOGNIZED_FEATURES:[Ljava/lang/String;
  protected static override RECOGNIZED_FEATURES: string[] | null = null;
  // @port java:org.apache.xerces.impl.XMLDocumentScannerImpl#RECOGNIZED_PROPERTIES:[Ljava/lang/String;
  protected static override RECOGNIZED_PROPERTIES: string[] | null = null;

  // @port java:org.apache.xerces.impl.XMLDocumentScannerImpl#fDTDScanner:Lorg/apache/xerces/xni/parser/XMLDTDScanner;
  fDTDScanner$$XMLDocumentScannerImpl: XMLDTDScanner | null = null;
  // @port java:org.apache.xerces.impl.XMLDocumentScannerImpl#fValidationManager:Lorg/apache/xerces/impl/validation/ValidationManager;
  fValidationManager$$XMLDocumentScannerImpl: ValidationManager | null = null;
  // @port java:org.apache.xerces.impl.XMLDocumentScannerImpl#fScanningDTD:Z
  protected fScanningDTD: boolean = false;
  // @port java:org.apache.xerces.impl.XMLDocumentScannerImpl#fDoctypeName:Ljava/lang/String;
  fDoctypeName: string | null = null;
  // @port java:org.apache.xerces.impl.XMLDocumentScannerImpl#fDoctypePublicId:Ljava/lang/String;
  fDoctypePublicId: string | null = null;
  // @port java:org.apache.xerces.impl.XMLDocumentScannerImpl#fDoctypeSystemId:Ljava/lang/String;
  fDoctypeSystemId: string | null = null;
  // @port java:org.apache.xerces.impl.XMLDocumentScannerImpl#fLoadExternalDTD:Z
  fLoadExternalDTD: boolean = false;
  // @port java:org.apache.xerces.impl.XMLDocumentScannerImpl#fSeenDoctypeDecl:Z
  fSeenDoctypeDecl$$XMLDocumentScannerImpl: boolean = false;
  // @port java:org.apache.xerces.impl.XMLDocumentScannerImpl#fXMLDeclDispatcher:Lorg/apache/xerces/impl/XMLDocumentFragmentScannerImpl$Dispatcher;
  protected fXMLDeclDispatcher: XMLDocumentFragmentScannerImpl$Dispatcher | null = null;
  // @port java:org.apache.xerces.impl.XMLDocumentScannerImpl#fPrologDispatcher:Lorg/apache/xerces/impl/XMLDocumentFragmentScannerImpl$Dispatcher;
  fPrologDispatcher: XMLDocumentFragmentScannerImpl$Dispatcher | null = null;
  // @port java:org.apache.xerces.impl.XMLDocumentScannerImpl#fDTDDispatcher:Lorg/apache/xerces/impl/XMLDocumentFragmentScannerImpl$Dispatcher;
  fDTDDispatcher: XMLDocumentFragmentScannerImpl$Dispatcher | null = null;
  // @port java:org.apache.xerces.impl.XMLDocumentScannerImpl#fTrailingMiscDispatcher:Lorg/apache/xerces/impl/XMLDocumentFragmentScannerImpl$Dispatcher;
  fTrailingMiscDispatcher: XMLDocumentFragmentScannerImpl$Dispatcher | null = null;
  // @port java:org.apache.xerces.impl.XMLDocumentScannerImpl#fStrings:[Ljava/lang/String;
  private fStrings$$XMLDocumentScannerImpl: (string | null)[] | null = null;
  // @port java:org.apache.xerces.impl.XMLDocumentScannerImpl#fString:Lorg/apache/xerces/xni/XMLString;
  fString$$XMLDocumentScannerImpl: XMLString | null = null;
  // @port java:org.apache.xerces.impl.XMLDocumentScannerImpl#fStringBuffer:Lorg/apache/xerces/util/XMLStringBuffer;
  fStringBuffer$$XMLDocumentScannerImpl: XMLStringBuffer | null = null;

  // @port-inlined java:org.apache.xerces.impl.XMLDocumentScannerImpl#access$000(Lorg/apache/xerces/impl/XMLDocumentScannerImpl;)Lorg/apache/xerces/util/XMLStringBuffer; -> XMLDocumentScannerImpl$XMLDeclDispatcher.dispatch reads fStringBuffer
  // @port-inlined java:org.apache.xerces.impl.XMLDocumentScannerImpl#access$100(Lorg/apache/xerces/impl/XMLDocumentScannerImpl;)Lorg/apache/xerces/xni/XMLString; -> XMLDocumentScannerImpl$XMLDeclDispatcher.dispatch reads fString

  // @port java:org.apache.xerces.impl.XMLDocumentScannerImpl#<clinit>()V
  static override $clinit(): void {
    XMLDocumentScannerImpl.RECOGNIZED_FEATURES = ["http://xml.org/sax/features/namespaces", "http://xml.org/sax/features/validation", "http://apache.org/xml/features/nonvalidating/load-external-dtd", "http://apache.org/xml/features/scanner/notify-builtin-refs", "http://apache.org/xml/features/scanner/notify-char-refs"];
    XMLDocumentScannerImpl.RECOGNIZED_PROPERTIES = ["http://apache.org/xml/properties/internal/symbol-table", "http://apache.org/xml/properties/internal/error-reporter", "http://apache.org/xml/properties/internal/entity-manager", "http://apache.org/xml/properties/internal/dtd-scanner", "http://apache.org/xml/properties/internal/validation-manager"];
  }

  // @port java:org.apache.xerces.impl.XMLDocumentScannerImpl#<init>()V
  protected override init$(): void {
    super.init$();
    // The field initializers, in order, after the superclass's (whose createContentDispatcher runs this class's).
    this.fLoadExternalDTD = true;
    this.fXMLDeclDispatcher = XMLDocumentScannerImpl$XMLDeclDispatcher.new$O(this);
    this.fPrologDispatcher = XMLDocumentScannerImpl$PrologDispatcher.new$O(this);
    this.fDTDDispatcher = XMLDocumentScannerImpl$DTDDispatcher.new$O(this);
    this.fTrailingMiscDispatcher = XMLDocumentScannerImpl$TrailingMiscDispatcher.new$O(this);
    this.fStrings$$XMLDocumentScannerImpl = newArray<string | null>(3, null);
    this.fString$$XMLDocumentScannerImpl = XMLString.new$();
    this.fStringBuffer$$XMLDocumentScannerImpl = XMLStringBuffer.new$();
  }
  static new$(): XMLDocumentScannerImpl {
    const o = new XMLDocumentScannerImpl();
    o.init$();
    return o;
  }

  // @port java:org.apache.xerces.impl.XMLDocumentScannerImpl#setInputSource(Lorg/apache/xerces/xni/parser/XMLInputSource;)V
  setInputSource(xMLInputSource: XMLInputSource | null): void {
    deref(this.fEntityManager$$XMLScanner).setEntityHandler(this);
    this.fEntityManager$$XMLScanner!.startDocumentEntity(xMLInputSource);
    this.fDocumentSystemId = XMLEntityManager.expandSystemId$S(deref(xMLInputSource).getSystemId());
  }

  // @port java:org.apache.xerces.impl.XMLDocumentScannerImpl#reset(Lorg/apache/xerces/xni/parser/XMLComponentManager;)V
  override reset$O(xMLComponentManager: XMLComponentManager | null): void {
    super.reset$O(xMLComponentManager);
    this.fDoctypeName = null;
    this.fDoctypePublicId = null;
    this.fDoctypeSystemId = null;
    this.fSeenDoctypeDecl$$XMLDocumentScannerImpl = false;
    try {
      this.fLoadExternalDTD = deref(xMLComponentManager).getFeature("http://apache.org/xml/features/nonvalidating/load-external-dtd");
    } catch (e) {
      caught(e, "XMLConfigurationException");
      this.fLoadExternalDTD = true;
    }
    this.fDTDScanner$$XMLDocumentScannerImpl = javaCheckCast(deref(xMLComponentManager).getProperty("http://apache.org/xml/properties/internal/dtd-scanner"), isXMLDTDScanner, "org.apache.xerces.xni.parser.XMLDTDScanner");
    try {
      this.fValidationManager$$XMLDocumentScannerImpl = javaCheckCast(xMLComponentManager!.getProperty("http://apache.org/xml/properties/internal/validation-manager"), isValidationManager, "org.apache.xerces.impl.validation.ValidationManager");
    } catch (e) {
      caught(e, "XMLConfigurationException");
      this.fValidationManager$$XMLDocumentScannerImpl = null;
    }
    this.fScanningDTD = false;
    this.setScannerState(0);
    this.setDispatcher(this.fXMLDeclDispatcher);
  }

  // @port java:org.apache.xerces.impl.XMLDocumentScannerImpl#getRecognizedFeatures()[Ljava/lang/String;
  getRecognizedFeatures(): string[] | null {
    return XMLDocumentScannerImpl.RECOGNIZED_FEATURES!.slice();
  }

  // @port java:org.apache.xerces.impl.XMLDocumentScannerImpl#setFeature(Ljava/lang/String;Z)V
  override setFeature(string: string | null, bl: boolean): void {
    super.setFeature(string, bl);
    if (deref(string).startsWith("http://apache.org/xml/features/")) {
      const string2 = javaSubstring(string!, "http://apache.org/xml/features/".length);
      if (string2 === "nonvalidating/load-external-dtd") {
        this.fLoadExternalDTD = bl;
        return;
      }
    }
  }

  // @port java:org.apache.xerces.impl.XMLDocumentScannerImpl#getRecognizedProperties()[Ljava/lang/String;
  getRecognizedProperties(): string[] | null {
    return XMLDocumentScannerImpl.RECOGNIZED_PROPERTIES!.slice();
  }

  // @port java:org.apache.xerces.impl.XMLDocumentScannerImpl#setProperty(Ljava/lang/String;Ljava/lang/Object;)V
  override setProperty(string: string | null, object: unknown): void {
    super.setProperty(string, object);
    if (deref(string).startsWith("http://apache.org/xml/properties/")) {
      const string2 = javaSubstring(string!, "http://apache.org/xml/properties/".length);
      if (string2 === "internal/dtd-scanner") {
        this.fDTDScanner$$XMLDocumentScannerImpl = javaCheckCast(object, isXMLDTDScanner, "org.apache.xerces.xni.parser.XMLDTDScanner");
      }
    }
  }

  // @port java:org.apache.xerces.impl.XMLDocumentScannerImpl#startEntity(Ljava/lang/String;Lorg/apache/xerces/xni/XMLResourceIdentifier;Ljava/lang/String;)V
  override startEntity$SOS(string: string | null, xMLResourceIdentifier: XMLResourceIdentifier | null, string2: string | null): void {
    super.startEntity$SOS(string, xMLResourceIdentifier, string2);
    if (!(deref(string) === "[xml]") && deref(this.fEntityScanner$$XMLScanner).isExternal()) {
      this.setScannerState(16);
    }
    if (this.fDocumentHandler$$XMLDocumentFragmentScannerImpl !== null && string === "[xml]") {
      this.fDocumentHandler$$XMLDocumentFragmentScannerImpl.startDocument(this.fEntityScanner$$XMLScanner, string2, null);
    }
  }

  // @port java:org.apache.xerces.impl.XMLDocumentScannerImpl#endEntity(Ljava/lang/String;)V
  override endEntity$S(string: string | null): void {
    super.endEntity$S(string);
    if (this.fDocumentHandler$$XMLDocumentFragmentScannerImpl !== null && deref(string) === "[xml]") {
      this.fDocumentHandler$$XMLDocumentFragmentScannerImpl.endDocument(null);
    }
  }

  // @port java:org.apache.xerces.impl.XMLDocumentScannerImpl#createContentDispatcher()Lorg/apache/xerces/impl/XMLDocumentFragmentScannerImpl$Dispatcher;
  protected createContentDispatcher(): XMLDocumentFragmentScannerImpl$Dispatcher | null {
    return XMLDocumentScannerImpl$ContentDispatcher.new$O(this);
  }

  // @port java:org.apache.xerces.impl.XMLDocumentScannerImpl#scanDoctypeDecl()Z
  scanDoctypeDecl(): boolean {
    if (!deref(this.fEntityScanner$$XMLScanner).skipSpaces()) {
      this.reportFatalError("MSG_SPACE_REQUIRED_BEFORE_ROOT_ELEMENT_TYPE_IN_DOCTYPEDECL", null);
    }
    this.fDoctypeName = this.fEntityScanner$$XMLScanner!.scanName();
    if (this.fDoctypeName === null) {
      this.reportFatalError("MSG_ROOT_ELEMENT_TYPE_REQUIRED", null);
    }
    if (this.fEntityScanner$$XMLScanner!.skipSpaces()) {
      this.scanExternalID(this.fStrings$$XMLDocumentScannerImpl, false);
      this.fDoctypeSystemId = deref(this.fStrings$$XMLDocumentScannerImpl)[0];
      this.fDoctypePublicId = this.fStrings$$XMLDocumentScannerImpl![1];
      this.fEntityScanner$$XMLScanner!.skipSpaces();
    }
    this.fHasExternalDTD = this.fDoctypeSystemId !== null;
    if (this.fDocumentHandler$$XMLDocumentFragmentScannerImpl !== null) {
      this.fDocumentHandler$$XMLDocumentFragmentScannerImpl.doctypeDecl(this.fDoctypeName, this.fDoctypePublicId, this.fDoctypeSystemId, null);
    }
    let bl = true;
    if (!this.fEntityScanner$$XMLScanner!.skipChar(91)) {
      bl = false;
      this.fEntityScanner$$XMLScanner!.skipSpaces();
      if (!this.fEntityScanner$$XMLScanner!.skipChar(62)) {
        this.reportFatalError("DoctypedeclUnterminated", [this.fDoctypeName]);
      }
      this.fMarkupDepth--;
    }
    return bl;
  }

  // @port java:org.apache.xerces.impl.XMLDocumentScannerImpl#getScannerStateName(I)Ljava/lang/String;
  override getScannerStateName(n: number): string | null {
    switch (n) {
      case 0:
        return "SCANNER_STATE_XML_DECL";
      case 5:
        return "SCANNER_STATE_PROLOG";
      case 12:
        return "SCANNER_STATE_TRAILING_MISC";
      case 17:
        return "SCANNER_STATE_DTD_INTERNAL_DECLS";
      case 18:
        return "SCANNER_STATE_DTD_EXTERNAL";
      case 19:
        return "SCANNER_STATE_DTD_EXTERNAL_DECLS";
      default:
        return super.getScannerStateName(n);
    }
  }
}

// @port java:org.apache.xerces.impl.XMLDocumentScannerImpl$ContentDispatcher
//
// An inner class (protected final) that extends another: javac gives it a this$0 of its own as well as the
// superclass's (javap: both classes declare one). A synthetic field takes no name of its own (scripts/ts-names.ts):
// its own is @port-inlined to the superclass's, which its constructor sets through super() to the same scanner
// before setting its own (javap -c: invokespecial, then putfield this$0), as AugmentationsImpl$SmallContainer's is.
// The four hooks of the root element's content.
export class XMLDocumentScannerImpl$ContentDispatcher extends XMLDocumentFragmentScannerImpl$FragmentContentDispatcher {
  static override readonly $javaName: string = "org.apache.xerces.impl.XMLDocumentScannerImpl$ContentDispatcher";

  // @port-inlined java:org.apache.xerces.impl.XMLDocumentScannerImpl$ContentDispatcher#this$0:Lorg/apache/xerces/impl/XMLDocumentScannerImpl; -> XMLDocumentFragmentScannerImpl$FragmentContentDispatcher.this$0
  declare this$0: XMLDocumentScannerImpl | null;

  // @port java:org.apache.xerces.impl.XMLDocumentScannerImpl$ContentDispatcher#<init>(Lorg/apache/xerces/impl/XMLDocumentScannerImpl;)V
  protected override init$O(this$0: XMLDocumentScannerImpl | null): void {
    super.init$O(this$0); // and its own this$0 = this$0: inlined (above)
  }
  static new$O(this$0: XMLDocumentScannerImpl | null): XMLDocumentScannerImpl$ContentDispatcher {
    const o = new XMLDocumentScannerImpl$ContentDispatcher();
    o.init$O(this$0);
    return o;
  }

  // @port java:org.apache.xerces.impl.XMLDocumentScannerImpl$ContentDispatcher#scanForDoctypeHook()Z
  protected scanForDoctypeHook(): boolean {
    if (deref(deref(this.this$0).fEntityScanner$$XMLScanner).skipString("DOCTYPE")) {
      this.this$0!.setScannerState(4);
      return true;
    }
    return false;
  }

  // @port java:org.apache.xerces.impl.XMLDocumentScannerImpl$ContentDispatcher#elementDepthIsZeroHook()Z
  protected elementDepthIsZeroHook(): boolean {
    deref(this.this$0).setScannerState(12);
    this.this$0!.setDispatcher(this.this$0!.fTrailingMiscDispatcher);
    return true;
  }

  // @port java:org.apache.xerces.impl.XMLDocumentScannerImpl$ContentDispatcher#scanRootElementHook()Z
  protected scanRootElementHook(): boolean {
    if (deref(this.this$0).scanStartElement()) {
      this.this$0!.setScannerState(12);
      this.this$0!.setDispatcher(this.this$0!.fTrailingMiscDispatcher);
      return true;
    }
    return false;
  }

  // @port java:org.apache.xerces.impl.XMLDocumentScannerImpl$ContentDispatcher#endOfFileHook(Ljava/io/EOFException;)V
  protected endOfFileHook(eOFException: JavaException): void {
    deref(this.this$0).reportFatalError("PrematureEOF", null);
    throw eOFException;
  }
}

// @port java:org.apache.xerces.impl.XMLDocumentScannerImpl$DTDDispatcher
//
// An inner class (protected final): its constructor keeps the scanner in this$0 after super(), as javac compiles
// it. It hands the internal subset, then the external one, to the DTD scanner, with no entity handler set while
// it runs (the finally sets the scanner back).
export class XMLDocumentScannerImpl$DTDDispatcher implements XMLDocumentFragmentScannerImpl$Dispatcher {
  static readonly $javaName: string = "org.apache.xerces.impl.XMLDocumentScannerImpl$DTDDispatcher";

  // @port java:org.apache.xerces.impl.XMLDocumentScannerImpl$DTDDispatcher#this$0:Lorg/apache/xerces/impl/XMLDocumentScannerImpl;
  this$0: XMLDocumentScannerImpl | null = null;

  // @port java:org.apache.xerces.impl.XMLDocumentScannerImpl$DTDDispatcher#<init>(Lorg/apache/xerces/impl/XMLDocumentScannerImpl;)V
  protected init$O(this$0: XMLDocumentScannerImpl | null): void {
    // super(): java.lang.Object
    this.this$0 = this$0;
  }
  static new$O(this$0: XMLDocumentScannerImpl | null): XMLDocumentScannerImpl$DTDDispatcher {
    const o = new XMLDocumentScannerImpl$DTDDispatcher();
    o.init$O(this$0);
    return o;
  }

  // @port java:org.apache.xerces.impl.XMLDocumentScannerImpl$DTDDispatcher#dispatch(Z)Z
  dispatch(bl: boolean): boolean {
    const o = deref(this.this$0);
    deref(o.fEntityManager$$XMLScanner).setEntityHandler(null);
    try {
      try {
        const xMLResourceIdentifierImpl = XMLResourceIdentifierImpl.new$();
        let bl2: boolean;
        do {
          bl2 = false;
          switch (o.fScannerState$$XMLDocumentFragmentScannerImpl) {
            case 17: {
              const bl3 = true;
              const bl4 = deref(o.fDTDScanner$$XMLDocumentScannerImpl).scanDTDInternalSubset(bl3, o.fStandalone$$XMLDocumentFragmentScannerImpl, o.fHasExternalDTD && o.fLoadExternalDTD);
              if (!bl4) {
                if (!deref(o.fEntityScanner$$XMLScanner).skipChar(93)) {
                  o.reportFatalError("EXPECTED_SQUARE_BRACKET_TO_CLOSE_INTERNAL_SUBSET", null);
                }
                o.fEntityScanner$$XMLScanner!.skipSpaces();
                if (!o.fEntityScanner$$XMLScanner!.skipChar(62)) {
                  o.reportFatalError("DoctypedeclUnterminated", [o.fDoctypeName]);
                }
                o.fMarkupDepth--;
                if (o.fDoctypeSystemId === null || (!o.fValidation$$XMLScanner && !o.fLoadExternalDTD) || (o.fValidationManager$$XMLDocumentScannerImpl !== null && o.fValidationManager$$XMLDocumentScannerImpl.isCachedDTD())) {
                  o.setScannerState(5);
                  o.setDispatcher(o.fPrologDispatcher);
                  deref(o.fEntityManager$$XMLScanner).setEntityHandler(o);
                  return true;
                }
                o.setScannerState(18);
              }
              break;
            }
            case 18: {
              xMLResourceIdentifierImpl.setValues$SSSS(o.fDoctypePublicId, o.fDoctypeSystemId, null, null);
              const xMLInputSource = deref(o.fEntityManager$$XMLScanner).resolveEntity(xMLResourceIdentifierImpl);
              deref(o.fDTDScanner$$XMLDocumentScannerImpl).setInputSource(xMLInputSource);
              o.setScannerState(19);
              bl2 = true;
              break;
            }
            case 19: {
              const bl3 = true;
              const bl4 = deref(o.fDTDScanner$$XMLDocumentScannerImpl).scanDTDExternalSubset(bl3);
              if (!bl4) {
                o.setScannerState(5);
                o.setDispatcher(o.fPrologDispatcher);
                deref(o.fEntityManager$$XMLScanner).setEntityHandler(o);
                return true;
              }
              break;
            }
            default:
              throw XNIException.new$S("DTDDispatcher#dispatch: scanner state=" + o.fScannerState$$XMLDocumentFragmentScannerImpl + " (" + o.getScannerStateName(o.fScannerState$$XMLDocumentFragmentScannerImpl) + ")");
          }
        } while (bl || bl2);
        return true;
      } catch (e) {
        const eOFException = caught(e, "EOFException");
        o.reportFatalError("PrematureEOF", null);
        throw eOFException;
      }
    } finally {
      deref(o.fEntityManager$$XMLScanner).setEntityHandler(o);
    }
  }
}

// @port java:org.apache.xerces.impl.XMLDocumentScannerImpl$PrologDispatcher
//
// An inner class (protected final), with this$0 as DTDDispatcher's. The prolog: comments, processing
// instructions and the DOCTYPE, up to the root element's start.
export class XMLDocumentScannerImpl$PrologDispatcher implements XMLDocumentFragmentScannerImpl$Dispatcher {
  static readonly $javaName: string = "org.apache.xerces.impl.XMLDocumentScannerImpl$PrologDispatcher";

  // @port java:org.apache.xerces.impl.XMLDocumentScannerImpl$PrologDispatcher#this$0:Lorg/apache/xerces/impl/XMLDocumentScannerImpl;
  this$0: XMLDocumentScannerImpl | null = null;

  // @port java:org.apache.xerces.impl.XMLDocumentScannerImpl$PrologDispatcher#<init>(Lorg/apache/xerces/impl/XMLDocumentScannerImpl;)V
  protected init$O(this$0: XMLDocumentScannerImpl | null): void {
    // super(): java.lang.Object
    this.this$0 = this$0;
  }
  static new$O(this$0: XMLDocumentScannerImpl | null): XMLDocumentScannerImpl$PrologDispatcher {
    const o = new XMLDocumentScannerImpl$PrologDispatcher();
    o.init$O(this$0);
    return o;
  }

  // @port java:org.apache.xerces.impl.XMLDocumentScannerImpl$PrologDispatcher#dispatch(Z)Z
  dispatch(bl: boolean): boolean {
    const o = deref(this.this$0);
    try {
      let bl2: boolean;
      do {
        bl2 = false;
        switch (o.fScannerState$$XMLDocumentFragmentScannerImpl) {
          case 1:
            o.fMarkupDepth++;
            if (deref(o.fEntityScanner$$XMLScanner).skipChar(63)) {
              o.setScannerState(3);
              bl2 = true;
            } else if (o.fEntityScanner$$XMLScanner!.skipChar(33)) {
              if (o.fEntityScanner$$XMLScanner!.skipChar(45)) {
                if (!o.fEntityScanner$$XMLScanner!.skipChar(45)) {
                  o.reportFatalError("InvalidCommentStart", null);
                }
                o.setScannerState(2);
                bl2 = true;
              } else if (o.fEntityScanner$$XMLScanner!.skipString("DOCTYPE")) {
                o.setScannerState(4);
                bl2 = true;
              } else {
                o.reportFatalError("MarkupNotRecognizedInProlog", null);
              }
            } else {
              if (XMLChar.isNameStart(o.fEntityScanner$$XMLScanner!.peekChar())) {
                o.setScannerState(6);
                o.setDispatcher(o.fContentDispatcher);
                return true;
              }
              o.reportFatalError("MarkupNotRecognizedInProlog", null);
            }
            break;
          case 2:
            o.scanComment$();
            o.setScannerState(5);
            break;
          case 3:
            o.scanPI();
            o.setScannerState(5);
            break;
          case 4:
            if (o.fSeenDoctypeDecl$$XMLDocumentScannerImpl) {
              o.reportFatalError("AlreadySeenDoctype", null);
            }
            o.fSeenDoctypeDecl$$XMLDocumentScannerImpl = true;
            if (o.scanDoctypeDecl()) {
              o.setScannerState(17);
              o.setDispatcher(o.fDTDDispatcher);
              return true;
            }
            if (o.fDoctypeSystemId !== null && (o.fValidation$$XMLScanner || o.fLoadExternalDTD) && (o.fValidationManager$$XMLDocumentScannerImpl === null || !o.fValidationManager$$XMLDocumentScannerImpl.isCachedDTD())) {
              o.setScannerState(18);
              o.setDispatcher(o.fDTDDispatcher);
              return true;
            }
            deref(o.fDTDScanner$$XMLDocumentScannerImpl).setInputSource(null);
            o.setScannerState(5);
            break;
          case 5:
            deref(o.fEntityScanner$$XMLScanner).skipSpaces();
            if (o.fEntityScanner$$XMLScanner!.skipChar(60)) {
              o.setScannerState(1);
              bl2 = true;
            } else if (o.fEntityScanner$$XMLScanner!.skipChar(38)) {
              o.setScannerState(8);
              bl2 = true;
            } else {
              o.setScannerState(7);
              bl2 = true;
            }
            break;
          case 7:
            o.reportFatalError("ContentIllegalInProlog", null);
            deref(o.fEntityScanner$$XMLScanner).scanChar();
          // falls through: into case 8, as the original does (header)
          case 8:
            o.reportFatalError("ReferenceIllegalInProlog", null);
            break;
          default:
            break;
        }
      } while (bl || bl2);
      // The loop above goes on while bl is true and leaves only by a return or an exception.
      // Dead in the original: bl is false here.
      /* node:coverage ignore next */
      if (bl) { if (deref(o.fEntityScanner$$XMLScanner).scanChar() !== 60) { o.reportFatalError("RootElementRequired", null); } o.setScannerState(6); o.setDispatcher(o.fContentDispatcher); }
      return true;
    } catch (e) {
      const eOFException = caught(e, "EOFException");
      o.reportFatalError("PrematureEOF", null);
      throw eOFException;
    }
  }
}

// @port java:org.apache.xerces.impl.XMLDocumentScannerImpl$TrailingMiscDispatcher
//
// An inner class (protected final), with this$0 as DTDDispatcher's. The comments, processing instructions and
// white space after the root element, to the end of the input.
export class XMLDocumentScannerImpl$TrailingMiscDispatcher implements XMLDocumentFragmentScannerImpl$Dispatcher {
  static readonly $javaName: string = "org.apache.xerces.impl.XMLDocumentScannerImpl$TrailingMiscDispatcher";

  // @port java:org.apache.xerces.impl.XMLDocumentScannerImpl$TrailingMiscDispatcher#this$0:Lorg/apache/xerces/impl/XMLDocumentScannerImpl;
  this$0: XMLDocumentScannerImpl | null = null;

  // @port java:org.apache.xerces.impl.XMLDocumentScannerImpl$TrailingMiscDispatcher#<init>(Lorg/apache/xerces/impl/XMLDocumentScannerImpl;)V
  protected init$O(this$0: XMLDocumentScannerImpl | null): void {
    // super(): java.lang.Object
    this.this$0 = this$0;
  }
  static new$O(this$0: XMLDocumentScannerImpl | null): XMLDocumentScannerImpl$TrailingMiscDispatcher {
    const o = new XMLDocumentScannerImpl$TrailingMiscDispatcher();
    o.init$O(this$0);
    return o;
  }

  // @port java:org.apache.xerces.impl.XMLDocumentScannerImpl$TrailingMiscDispatcher#dispatch(Z)Z
  dispatch(bl: boolean): boolean {
    const o = deref(this.this$0);
    try {
      let bl2: boolean;
      do {
        bl2 = false;
        switch (o.fScannerState$$XMLDocumentFragmentScannerImpl) {
          case 1:
            o.fMarkupDepth++;
            if (deref(o.fEntityScanner$$XMLScanner).skipChar(63)) {
              o.setScannerState(3);
              bl2 = true;
            } else if (o.fEntityScanner$$XMLScanner!.skipChar(33)) {
              o.setScannerState(2);
              bl2 = true;
            } else {
              o.reportFatalError("MarkupNotRecognizedInMisc", null);
            }
            break;
          case 2:
            if (!deref(o.fEntityScanner$$XMLScanner).skipString("--")) {
              o.reportFatalError("InvalidCommentStart", null);
            }
            o.scanComment$();
            o.setScannerState(12);
            break;
          case 3:
            o.scanPI();
            o.setScannerState(12);
            break;
          case 7: {
            const n = deref(o.fEntityScanner$$XMLScanner).peekChar();
            // peekChar gives a character of the entity's buffer (0 to 0xFFFF, a carriage return as 10) and throws
            // EOFException at the end of the document, which the catch below takes.
            // Dead in the original: peekChar never gives -1.
            /* node:coverage ignore next */
            if (n === -1) { o.setScannerState(14); return false; }
            o.reportFatalError("ContentIllegalInTrailingMisc", null);
            o.fEntityScanner$$XMLScanner!.scanChar();
            o.setScannerState(12);
            break;
          }
          case 8:
            o.reportFatalError("ReferenceIllegalInTrailingMisc", null);
            o.setScannerState(12);
            break;
          case 12:
            deref(o.fEntityScanner$$XMLScanner).skipSpaces();
            if (o.fEntityScanner$$XMLScanner!.skipChar(60)) {
              o.setScannerState(1);
              bl2 = true;
            } else {
              o.setScannerState(7);
              bl2 = true;
            }
            break;
          case 14:
            return false;
          default:
            break;
        }
      } while (bl || bl2);
      return true;
    } catch (e) {
      const eOFException = caught(e, "EOFException");
      if (o.fMarkupDepth !== 0) {
        o.reportFatalError("PrematureEOF", null);
        throw eOFException;
      }
      o.setScannerState(14);
      return false;
    }
  }
}

// @port java:org.apache.xerces.impl.XMLDocumentScannerImpl$XMLDeclDispatcher
//
// An inner class (protected final), with this$0 as DTDDispatcher's. The XML declaration, if there is one, or a
// processing instruction whose target starts with "xml"; then the prolog.
export class XMLDocumentScannerImpl$XMLDeclDispatcher implements XMLDocumentFragmentScannerImpl$Dispatcher {
  static readonly $javaName: string = "org.apache.xerces.impl.XMLDocumentScannerImpl$XMLDeclDispatcher";

  // @port java:org.apache.xerces.impl.XMLDocumentScannerImpl$XMLDeclDispatcher#this$0:Lorg/apache/xerces/impl/XMLDocumentScannerImpl;
  this$0: XMLDocumentScannerImpl | null = null;

  // @port java:org.apache.xerces.impl.XMLDocumentScannerImpl$XMLDeclDispatcher#<init>(Lorg/apache/xerces/impl/XMLDocumentScannerImpl;)V
  protected init$O(this$0: XMLDocumentScannerImpl | null): void {
    // super(): java.lang.Object
    this.this$0 = this$0;
  }
  static new$O(this$0: XMLDocumentScannerImpl | null): XMLDocumentScannerImpl$XMLDeclDispatcher {
    const o = new XMLDocumentScannerImpl$XMLDeclDispatcher();
    o.init$O(this$0);
    return o;
  }

  // @port java:org.apache.xerces.impl.XMLDocumentScannerImpl$XMLDeclDispatcher#dispatch(Z)Z
  dispatch(_bl: boolean): boolean {
    const o = deref(this.this$0);
    o.setScannerState(5);
    o.setDispatcher(o.fPrologDispatcher);
    try {
      if (deref(o.fEntityScanner$$XMLScanner).skipString("<?xml")) {
        o.fMarkupDepth++;
        if (XMLChar.isName(o.fEntityScanner$$XMLScanner!.peekChar())) {
          deref(o.fStringBuffer$$XMLDocumentScannerImpl).clear();
          o.fStringBuffer$$XMLDocumentScannerImpl!.append$S("xml");
          while (XMLChar.isName(o.fEntityScanner$$XMLScanner!.peekChar())) {
            o.fStringBuffer$$XMLDocumentScannerImpl!.append$C(o.fEntityScanner$$XMLScanner!.scanChar() & 0xffff);
          }
          const string = deref(o.fSymbolTable$$XMLScanner).addSymbol$ACII(o.fStringBuffer$$XMLDocumentScannerImpl!.ch, o.fStringBuffer$$XMLDocumentScannerImpl!.offset, o.fStringBuffer$$XMLDocumentScannerImpl!.length);
          o.scanPIData(string, o.fString$$XMLDocumentScannerImpl);
        } else {
          o.scanXMLDeclOrTextDecl$Z(false);
        }
      }
      deref(deref(o.fEntityManager$$XMLScanner).fCurrentEntity).mayReadChunks = true;
      return true;
    } catch (e) {
      const eOFException = caught(e, "EOFException");
      o.reportFatalError("PrematureEOF", null);
      throw eOFException;
    }
  }
}

registerClass(XMLDocumentScannerImpl);
registerClass(XMLDocumentScannerImpl$ContentDispatcher);
registerClass(XMLDocumentScannerImpl$DTDDispatcher);
registerClass(XMLDocumentScannerImpl$PrologDispatcher);
registerClass(XMLDocumentScannerImpl$TrailingMiscDispatcher);
registerClass(XMLDocumentScannerImpl$XMLDeclDispatcher);
