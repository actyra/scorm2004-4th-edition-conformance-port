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
// Translated from port/decompiled/vineflower/xercesImpl/org/apache/xerces/impl/XMLDTDScannerImpl.java,
// checked against CFR's text and the bytecode (javap -c -p).
//
// @port java:org.apache.xerces.impl.XMLDTDScannerImpl
//
// Whole: every member the slice reaches (ledger/xerces-slice.json), 37 methods and every field but the folded
// constants. Not in the slice, so not translated: the three-argument constructor and the no-argument reset, which
// no reached code calls, and getScannerStateName, which only the folded DEBUG_SCANNER_STATE reaches. The scanner of
// a DTD: the internal subset, handed to it by the document scanner, and the external subset and the external
// parameter entities, which it reads through the entity manager. Each markup declaration (ELEMENT, ATTLIST, ENTITY,
// NOTATION), comment, processing instruction and conditional section goes to the DTD handler, and each content
// model, part by part, to the content model handler; each is sent only when its handler is set. Entities it
// declares go to the entity manager. Parameter-entity references between declarations and inside them start the
// entity, through skipSeparator and scanEntityValue. Every well-formedness error is reported as fatal (severity 2)
// to the error reporter, and the validity errors of a validating parse (EntityNotDeclared,
// ImproperDeclarationNesting) with severity 1. The SCANNER_STATE_* ints and DEBUG_SCANNER_STATE are constants javac
// folds, so they have no tag.
//
// Kept as the original has them:
// - startEntity tests the DTD handler for null before startDTD but calls startExternalSubset on it without the
//   test: with no DTD handler, the external subset's start ends in NullPointerException (recorded).
// - skipSeparator and scanEntityValue start the parameter entity after reporting a missing name or semicolon, so
//   a missing name starts "%null", in the original as here (recorded with continue-after-fatal-error on).
// - scanAttlistDecl's return for a declaration with no attribute leaves fReportEntity false.
// - scanEntityDecl expands the external entity's system id twice, the first time into a local it never reads.
// - endEntity of the external subset sets fScannerState itself, not through setScannerState.
// - scanConditionalSect's ignored section is kept in its buffer only when a DTD handler is set, and the
//   ignoredCharacters it sends drop the buffer's last two characters (the "]]" before the closing '>').

// - Markup the scanner reports without reading past (a character that starts no declaration, a declaration it
//   cannot finish) is met again by the next pass of scanDecls, so with continue-after-fatal-error on a complete
//   scan repeats the report without end, in the original as here; the scenarios scan those a step at a time.
// - With no DTD handler, startEntity's NullPointerException comes before fExtEntityDepth++, so the external subset
//   is then scanned as if internal: "<![" is not recognized there, which is such markup.
// - An external parameter entity referred to in an entity value is started as a literal entity, where the entity
//   scanner's scanLiteral gives -1 at a quote; a text declaration at its start never ends (XMLScanner's
//   scanPseudoAttribute reads nothing on -1), in the original as here (measured: the Java oracle still running at
//   240 s, a clean scenario taking about a second), so no scenario records it.
//
// Dead in the original (exempt from coverage, each where it is, with its reason): scanEntityDecl's arm for a
// percent sign after "<!ENTITY %" and its loop's continue, each after a skipSeparator whose own skipChar(37) has
// just failed at the same position, and CloseQuoteMissingInDecl, tested just after scanLiteral gave the quote.
//
// Fields. XMLScanner declares fString, fStringBuffer and fStringBuffer2 private, and this class declares its own
// (and fStrings and fAttributes, which XMLScanner has not): each is this class's in the methods here
// ($$XMLDTDScannerImpl), and XMLScanner's methods it calls (scanPI, scanComment(XMLStringBuffer),
// scanAttributeValue, scanCharReferenceValue) keep their own (javap: every getfield of the five names here names
// XMLDTDScannerImpl). RECOGNIZED_FEATURES and RECOGNIZED_PROPERTIES are private, as in Java.
//
// Arrays. Every read and write of fContentStack, fPEStack, fPEReport, fStrings and fEnumeration is checked
// (runtime.at and aset), as Java's are. The System.arraycopy calls copy the whole old array, as long as the stack's
// depth or the requested size, into a new one twice that length, so the range is inside both: an index loop of
// at and aset marked "System.arraycopy (header)".
//
// No casts but the clone of the two String[]s, which javap's checkcast names and which cannot fail.
// $xmlDTDScanner marks this class for the document scanner's cast of its dtd-scanner property
// (xni/parser/XMLDTDScanner.ts).
import { registerClass } from "../../../../java/classes.ts";
import { aset, at, deref, javaCharAt, newArray } from "../../../../java/runtime.ts";
import type { XMLEntityHandler } from "./XMLEntityHandler.ts";
import { XMLEntityManager } from "./XMLEntityManager.ts";
import { XMLScanner } from "./XMLScanner.ts";
import { XMLAttributesImpl } from "../util/XMLAttributesImpl.ts";
import { XMLChar } from "../util/XMLChar.ts";
import { XMLStringBuffer } from "../util/XMLStringBuffer.ts";
import type { XMLDTDContentModelHandler } from "../xni/XMLDTDContentModelHandler.ts";
import type { XMLDTDHandler } from "../xni/XMLDTDHandler.ts";
import type { XMLResourceIdentifier } from "../xni/XMLResourceIdentifier.ts";
import { XMLString } from "../xni/XMLString.ts";
import type { XMLComponent } from "../xni/parser/XMLComponent.ts";
import type { XMLComponentManager } from "../xni/parser/XMLComponentManager.ts";
import type { XMLDTDScanner } from "../xni/parser/XMLDTDScanner.ts";
import type { XMLInputSource } from "../xni/parser/XMLInputSource.ts";

export class XMLDTDScannerImpl extends XMLScanner implements XMLDTDScanner, XMLComponent, XMLEntityHandler {
  static override readonly $javaName: string = "org.apache.xerces.impl.XMLDTDScannerImpl";
  readonly $xmlDTDScanner = true as const;

  protected static readonly SCANNER_STATE_END_OF_INPUT: number = 0;
  protected static readonly SCANNER_STATE_TEXT_DECL: number = 1;
  protected static readonly SCANNER_STATE_MARKUP_DECL: number = 2;
  private static readonly DEBUG_SCANNER_STATE: boolean = false;
  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#RECOGNIZED_FEATURES:[Ljava/lang/String;
  private static RECOGNIZED_FEATURES: string[] | null = null;
  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#RECOGNIZED_PROPERTIES:[Ljava/lang/String;
  private static RECOGNIZED_PROPERTIES: string[] | null = null;
  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#fDTDHandler:Lorg/apache/xerces/xni/XMLDTDHandler;
  protected fDTDHandler$$XMLDTDScannerImpl: XMLDTDHandler | null = null;
  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#fDTDContentModelHandler:Lorg/apache/xerces/xni/XMLDTDContentModelHandler;
  protected fDTDContentModelHandler$$XMLDTDScannerImpl: XMLDTDContentModelHandler | null = null;
  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#fScannerState:I
  protected fScannerState$$XMLDTDScannerImpl: number = 0;
  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#fStandalone:Z
  protected fStandalone$$XMLDTDScannerImpl: boolean = false;
  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#fSeenExternalDTD:Z
  protected fSeenExternalDTD: boolean = false;
  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#fSeenExternalPE:Z
  protected fSeenExternalPE: boolean = false;
  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#fStartDTDCalled:Z
  private fStartDTDCalled: boolean = false;
  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#fAttributes:Lorg/apache/xerces/util/XMLAttributesImpl;
  private fAttributes$$XMLDTDScannerImpl: XMLAttributesImpl | null = null;
  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#fContentStack:[I
  private fContentStack: number[] | null = null;
  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#fContentDepth:I
  private fContentDepth: number = 0;
  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#fPEStack:[I
  private fPEStack: number[] | null = null;
  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#fPEReport:[Z
  private fPEReport: boolean[] | null = null;
  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#fPEDepth:I
  private fPEDepth$$XMLDTDScannerImpl: number = 0;
  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#fMarkUpDepth:I
  private fMarkUpDepth: number = 0;
  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#fExtEntityDepth:I
  private fExtEntityDepth: number = 0;
  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#fIncludeSectDepth:I
  private fIncludeSectDepth: number = 0;
  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#fStrings:[Ljava/lang/String;
  private fStrings$$XMLDTDScannerImpl: (string | null)[] | null = null;
  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#fString:Lorg/apache/xerces/xni/XMLString;
  private fString$$XMLDTDScannerImpl: XMLString | null = null;
  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#fStringBuffer:Lorg/apache/xerces/util/XMLStringBuffer;
  private fStringBuffer$$XMLDTDScannerImpl: XMLStringBuffer | null = null;
  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#fStringBuffer2:Lorg/apache/xerces/util/XMLStringBuffer;
  private fStringBuffer2$$XMLDTDScannerImpl: XMLStringBuffer | null = null;
  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#fLiteral:Lorg/apache/xerces/xni/XMLString;
  private fLiteral: XMLString | null = null;
  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#fLiteral2:Lorg/apache/xerces/xni/XMLString;
  private fLiteral2: XMLString | null = null;
  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#fEnumeration:[Ljava/lang/String;
  private fEnumeration: (string | null)[] | null = null;
  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#fEnumerationCount:I
  private fEnumerationCount: number = 0;
  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#fIgnoreConditionalBuffer:Lorg/apache/xerces/util/XMLStringBuffer;
  private fIgnoreConditionalBuffer: XMLStringBuffer | null = null;

  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#<clinit>()V
  static override $clinit(): void {
    XMLDTDScannerImpl.RECOGNIZED_FEATURES = ["http://xml.org/sax/features/validation", "http://apache.org/xml/features/scanner/notify-char-refs"];
    XMLDTDScannerImpl.RECOGNIZED_PROPERTIES = ["http://apache.org/xml/properties/internal/symbol-table", "http://apache.org/xml/properties/internal/error-reporter", "http://apache.org/xml/properties/internal/entity-manager"];
  }

  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#<init>()V
  protected override init$(): void {
    super.init$();
    // The field initializers, in order, after the superclass's.
    this.fAttributes$$XMLDTDScannerImpl = XMLAttributesImpl.new$();
    this.fContentStack = newArray<number>(5, 0);
    this.fPEStack = newArray<number>(5, 0);
    this.fPEReport = newArray<boolean>(5, false);
    this.fStrings$$XMLDTDScannerImpl = newArray<string | null>(3, null);
    this.fString$$XMLDTDScannerImpl = XMLString.new$();
    this.fStringBuffer$$XMLDTDScannerImpl = XMLStringBuffer.new$();
    this.fStringBuffer2$$XMLDTDScannerImpl = XMLStringBuffer.new$();
    this.fLiteral = XMLString.new$();
    this.fLiteral2 = XMLString.new$();
    this.fEnumeration = newArray<string | null>(5, null);
    this.fIgnoreConditionalBuffer = XMLStringBuffer.new$I(128);
  }
  static new$(): XMLDTDScannerImpl {
    const o = new XMLDTDScannerImpl();
    o.init$();
    return o;
  }

  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#setInputSource(Lorg/apache/xerces/xni/parser/XMLInputSource;)V
  setInputSource(xMLInputSource: XMLInputSource | null): void {
    if (xMLInputSource === null) {
      if (this.fDTDHandler$$XMLDTDScannerImpl !== null) {
        this.fDTDHandler$$XMLDTDScannerImpl.startDTD(null, null);
        this.fDTDHandler$$XMLDTDScannerImpl.endDTD(null);
      }
    } else {
      deref(this.fEntityManager$$XMLScanner).setEntityHandler(this);
      this.fEntityManager$$XMLScanner!.startDTDEntity(xMLInputSource);
    }
  }

  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#scanDTDExternalSubset(Z)Z
  scanDTDExternalSubset(bl: boolean): boolean {
    deref(this.fEntityManager$$XMLScanner).setEntityHandler(this);
    if (this.fScannerState$$XMLDTDScannerImpl === 1) {
      this.fSeenExternalDTD = true;
      const bl2 = this.scanTextDecl();
      // Read again: scanTextDecl may have ended the subset (endEntity sets the state to 0), which narrowing on the
      // test above cannot see.
      if ((this.fScannerState$$XMLDTDScannerImpl as number) === 0) {
        return false;
      }
      this.setScannerState(2);
      if (bl2 && !bl) {
        return true;
      }
    }
    while (this.scanDecls(bl)) {
      if (!bl) {
        return true;
      }
    }
    return false;
  }

  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#scanDTDInternalSubset(ZZZ)Z
  scanDTDInternalSubset(bl: boolean, bl2: boolean, bl3: boolean): boolean {
    deref(this.fEntityManager$$XMLScanner).setEntityHandler(this);
    this.fStandalone$$XMLDTDScannerImpl = bl2;
    if (this.fScannerState$$XMLDTDScannerImpl === 1) {
      if (this.fDTDHandler$$XMLDTDScannerImpl !== null) {
        this.fDTDHandler$$XMLDTDScannerImpl.startDTD(this.fEntityScanner$$XMLScanner, null);
        this.fStartDTDCalled = true;
      }
      this.setScannerState(2);
    }
    while (this.scanDecls(bl)) {
      if (!bl) {
        return true;
      }
    }
    if (this.fDTDHandler$$XMLDTDScannerImpl !== null && !bl3) {
      this.fDTDHandler$$XMLDTDScannerImpl.endDTD(null);
    }
    this.setScannerState(1);
    return false;
  }

  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#reset(Lorg/apache/xerces/xni/parser/XMLComponentManager;)V
  override reset$O(xMLComponentManager: XMLComponentManager | null): void {
    super.reset$O(xMLComponentManager);
    this.init$$XMLDTDScannerImpl();
  }

  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#getRecognizedFeatures()[Ljava/lang/String;
  getRecognizedFeatures(): string[] | null {
    return XMLDTDScannerImpl.RECOGNIZED_FEATURES!.slice();
  }

  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#getRecognizedProperties()[Ljava/lang/String;
  getRecognizedProperties(): string[] | null {
    return XMLDTDScannerImpl.RECOGNIZED_PROPERTIES!.slice();
  }

  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#setDTDHandler(Lorg/apache/xerces/xni/XMLDTDHandler;)V
  setDTDHandler$XMLDTDHandler(xMLDTDHandler: XMLDTDHandler | null): void {
    this.fDTDHandler$$XMLDTDScannerImpl = xMLDTDHandler;
  }

  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#setDTDContentModelHandler(Lorg/apache/xerces/xni/XMLDTDContentModelHandler;)V
  setDTDContentModelHandler(xMLDTDContentModelHandler: XMLDTDContentModelHandler | null): void {
    this.fDTDContentModelHandler$$XMLDTDScannerImpl = xMLDTDContentModelHandler;
  }

  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#startEntity(Ljava/lang/String;Lorg/apache/xerces/xni/XMLResourceIdentifier;Ljava/lang/String;)V
  override startEntity$SOS(string: string | null, xMLResourceIdentifier: XMLResourceIdentifier | null, string2: string | null): void {
    super.startEntity$SOS(string, xMLResourceIdentifier, string2);
    const bl = deref(string) === "[dtd]";
    if (bl) {
      if (this.fDTDHandler$$XMLDTDScannerImpl !== null && !this.fStartDTDCalled) {
        this.fDTDHandler$$XMLDTDScannerImpl.startDTD(this.fEntityScanner$$XMLScanner, null);
      }
      deref(this.fDTDHandler$$XMLDTDScannerImpl).startExternalSubset(this.fEntityScanner$$XMLScanner, null);
      this.fExtEntityDepth++;
    } else if (javaCharAt(string!, 0) === "%") {
      this.pushPEStack(this.fMarkUpDepth, this.fReportEntity);
      if (deref(this.fEntityScanner$$XMLScanner).isExternal()) {
        this.fExtEntityDepth++;
      }
    }
    if (this.fDTDHandler$$XMLDTDScannerImpl !== null && !bl && this.fReportEntity) {
      this.fDTDHandler$$XMLDTDScannerImpl.startParameterEntity(string, xMLResourceIdentifier, string2, null);
    }
  }

  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#endEntity(Ljava/lang/String;)V
  override endEntity$S(string: string | null): void {
    super.endEntity$S(string);
    if (this.fScannerState$$XMLDTDScannerImpl !== 0) {
      let bl = this.fReportEntity;
      if (deref(string).startsWith("%")) {
        bl = this.peekReportEntity();
        const n = this.popPEStack();
        if (n !== this.fMarkUpDepth) {
          bl = false;
          if (this.fValidation$$XMLScanner) {
            deref(this.fErrorReporter$$XMLScanner).reportError$SSAOH("http://www.w3.org/TR/1998/REC-xml-19980210", "ImproperDeclarationNesting", [string], 1);
          }
        }
        if (deref(this.fEntityScanner$$XMLScanner).isExternal()) {
          this.fExtEntityDepth--;
        }
      }
      const bl2 = string === "[dtd]";
      if (this.fDTDHandler$$XMLDTDScannerImpl !== null && !bl2 && bl) {
        this.fDTDHandler$$XMLDTDScannerImpl.endParameterEntity(string, null);
      }
      if (bl2) {
        if (this.fIncludeSectDepth !== 0) {
          this.reportFatalError("IncludeSectUnterminated", null);
        }
        this.fScannerState$$XMLDTDScannerImpl = 0;
        if (this.fDTDHandler$$XMLDTDScannerImpl !== null) {
          this.fDTDHandler$$XMLDTDScannerImpl.endExternalSubset(null);
          this.fDTDHandler$$XMLDTDScannerImpl.endDTD(null);
        }
        this.fExtEntityDepth--;
      }
    }
  }

  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#setScannerState(I)V
  protected setScannerState(n: number): void {
    this.fScannerState$$XMLDTDScannerImpl = n;
  }

  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#scanningInternalSubset()Z
  protected scanningInternalSubset(): boolean {
    return this.fExtEntityDepth === 0;
  }

  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#startPE(Ljava/lang/String;Z)V
  protected startPE(string: string | null, bl: boolean): void {
    const n = this.fPEDepth$$XMLDTDScannerImpl;
    if (this.fValidation$$XMLScanner && !deref(this.fEntityManager$$XMLScanner).isDeclaredEntity("%" + string)) {
      deref(this.fErrorReporter$$XMLScanner).reportError$SSAOH("http://www.w3.org/TR/1998/REC-xml-19980210", "EntityNotDeclared", [string], 1);
    }
    deref(this.fEntityManager$$XMLScanner).startEntity$SZ(deref(this.fSymbolTable$$XMLScanner).addSymbol$S("%" + string), bl);
    if (n !== this.fPEDepth$$XMLDTDScannerImpl && deref(this.fEntityScanner$$XMLScanner).isExternal()) {
      this.scanTextDecl();
    }
  }

  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#scanTextDecl()Z
  protected scanTextDecl(): boolean {
    let bl = false;
    if (deref(this.fEntityScanner$$XMLScanner).skipString("<?xml")) {
      this.fMarkUpDepth++;
      if (XMLChar.isName(this.fEntityScanner$$XMLScanner!.peekChar())) {
        deref(this.fStringBuffer$$XMLDTDScannerImpl).clear();
        this.fStringBuffer$$XMLDTDScannerImpl!.append$S("xml");
        while (XMLChar.isName(this.fEntityScanner$$XMLScanner!.peekChar())) {
          this.fStringBuffer$$XMLDTDScannerImpl!.append$C(this.fEntityScanner$$XMLScanner!.scanChar() & 0xffff);
        }
        const string = deref(this.fSymbolTable$$XMLScanner).addSymbol$ACII(this.fStringBuffer$$XMLDTDScannerImpl!.ch, this.fStringBuffer$$XMLDTDScannerImpl!.offset, this.fStringBuffer$$XMLDTDScannerImpl!.length);
        this.scanPIData(string, this.fString$$XMLDTDScannerImpl);
      } else {
        this.scanXMLDeclOrTextDecl$ZAS(true, this.fStrings$$XMLDTDScannerImpl);
        bl = true;
        this.fMarkUpDepth--;
        const string = at(this.fStrings$$XMLDTDScannerImpl, 0);
        const string2 = at(this.fStrings$$XMLDTDScannerImpl, 1);
        this.fEntityScanner$$XMLScanner!.setEncoding(string2);
        if (this.fDTDHandler$$XMLDTDScannerImpl !== null) {
          this.fDTDHandler$$XMLDTDScannerImpl.textDecl$SSO(string, string2, null);
        }
      }
    }
    deref(deref(this.fEntityManager$$XMLScanner).fCurrentEntity).mayReadChunks = true;
    return bl;
  }

  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#scanPIData(Ljava/lang/String;Lorg/apache/xerces/xni/XMLString;)V
  protected override scanPIData(string: string | null, xMLString: XMLString | null): void {
    super.scanPIData(string, xMLString);
    this.fMarkUpDepth--;
    if (this.fDTDHandler$$XMLDTDScannerImpl !== null) {
      this.fDTDHandler$$XMLDTDScannerImpl.processingInstruction(string, xMLString, null);
    }
  }

  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#scanComment()V
  protected scanComment$(): void {
    this.fReportEntity = false;
    this.scanComment$O(this.fStringBuffer$$XMLDTDScannerImpl);
    this.fMarkUpDepth--;
    if (this.fDTDHandler$$XMLDTDScannerImpl !== null) {
      this.fDTDHandler$$XMLDTDScannerImpl.comment(this.fStringBuffer$$XMLDTDScannerImpl, null);
    }
    this.fReportEntity = true;
  }

  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#scanElementDecl()V
  protected scanElementDecl(): void {
    this.fReportEntity = false;
    if (!this.skipSeparator(true, !this.scanningInternalSubset())) {
      this.reportFatalError("MSG_SPACE_REQUIRED_BEFORE_ELEMENT_TYPE_IN_ELEMENTDECL", null);
    }
    const string = deref(this.fEntityScanner$$XMLScanner).scanName();
    if (string === null) {
      this.reportFatalError("MSG_ELEMENT_TYPE_REQUIRED_IN_ELEMENTDECL", null);
    }
    if (!this.skipSeparator(true, !this.scanningInternalSubset())) {
      this.reportFatalError("MSG_SPACE_REQUIRED_BEFORE_CONTENTSPEC_IN_ELEMENTDECL", [string]);
    }
    if (this.fDTDContentModelHandler$$XMLDTDScannerImpl !== null) {
      this.fDTDContentModelHandler$$XMLDTDScannerImpl.startContentModel$SO(string, null);
    }
    let string2: string | null;
    this.fReportEntity = true;
    if (this.fEntityScanner$$XMLScanner!.skipString("EMPTY")) {
      string2 = "EMPTY";
      if (this.fDTDContentModelHandler$$XMLDTDScannerImpl !== null) {
        this.fDTDContentModelHandler$$XMLDTDScannerImpl.empty(null);
      }
    } else if (this.fEntityScanner$$XMLScanner!.skipString("ANY")) {
      string2 = "ANY";
      if (this.fDTDContentModelHandler$$XMLDTDScannerImpl !== null) {
        this.fDTDContentModelHandler$$XMLDTDScannerImpl.any(null);
      }
    } else {
      if (!this.fEntityScanner$$XMLScanner!.skipChar(40)) {
        this.reportFatalError("MSG_OPEN_PAREN_OR_ELEMENT_TYPE_REQUIRED_IN_CHILDREN", [string]);
      }
      if (this.fDTDContentModelHandler$$XMLDTDScannerImpl !== null) {
        this.fDTDContentModelHandler$$XMLDTDScannerImpl.startGroup(null);
      }
      deref(this.fStringBuffer$$XMLDTDScannerImpl).clear();
      this.fStringBuffer$$XMLDTDScannerImpl!.append$C(40);
      this.fMarkUpDepth++;
      this.skipSeparator(false, !this.scanningInternalSubset());
      if (this.fEntityScanner$$XMLScanner!.skipString("#PCDATA")) {
        this.scanMixed(string);
      } else {
        this.scanChildren(string);
      }
      string2 = this.fStringBuffer$$XMLDTDScannerImpl!.toString();
    }
    if (this.fDTDContentModelHandler$$XMLDTDScannerImpl !== null) {
      this.fDTDContentModelHandler$$XMLDTDScannerImpl.endContentModel$O(null);
    }
    this.fReportEntity = false;
    this.skipSeparator(false, !this.scanningInternalSubset());
    if (!this.fEntityScanner$$XMLScanner!.skipChar(62)) {
      this.reportFatalError("ElementDeclUnterminated", [string]);
    }
    this.fReportEntity = true;
    this.fMarkUpDepth--;
    if (this.fDTDHandler$$XMLDTDScannerImpl !== null) {
      this.fDTDHandler$$XMLDTDScannerImpl.elementDecl(string, string2, null);
    }
  }

  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#scanMixed(Ljava/lang/String;)V
  private scanMixed(string: string | null): void {
    let string2: string | null = null;
    deref(this.fStringBuffer$$XMLDTDScannerImpl).append$S("#PCDATA");
    if (this.fDTDContentModelHandler$$XMLDTDScannerImpl !== null) {
      this.fDTDContentModelHandler$$XMLDTDScannerImpl.pcdata(null);
    }
    this.skipSeparator(false, !this.scanningInternalSubset());
    while (deref(this.fEntityScanner$$XMLScanner).skipChar(124)) {
      this.fStringBuffer$$XMLDTDScannerImpl!.append$C(124);
      if (this.fDTDContentModelHandler$$XMLDTDScannerImpl !== null) {
        this.fDTDContentModelHandler$$XMLDTDScannerImpl.separator(0, null);
      }
      this.skipSeparator(false, !this.scanningInternalSubset());
      string2 = this.fEntityScanner$$XMLScanner!.scanName();
      if (string2 === null) {
        this.reportFatalError("MSG_ELEMENT_TYPE_REQUIRED_IN_MIXED_CONTENT", [string]);
      }
      this.fStringBuffer$$XMLDTDScannerImpl!.append$S(string2);
      if (this.fDTDContentModelHandler$$XMLDTDScannerImpl !== null) {
        this.fDTDContentModelHandler$$XMLDTDScannerImpl.element(string2, null);
      }
      this.skipSeparator(false, !this.scanningInternalSubset());
    }
    if (this.fEntityScanner$$XMLScanner!.skipString(")*")) {
      this.fStringBuffer$$XMLDTDScannerImpl!.append$S(")*");
      if (this.fDTDContentModelHandler$$XMLDTDScannerImpl !== null) {
        this.fDTDContentModelHandler$$XMLDTDScannerImpl.endGroup(null);
        this.fDTDContentModelHandler$$XMLDTDScannerImpl.occurrence(3, null);
      }
    } else if (string2 !== null) {
      this.reportFatalError("MixedContentUnterminated", [string]);
    } else if (this.fEntityScanner$$XMLScanner!.skipChar(41)) {
      this.fStringBuffer$$XMLDTDScannerImpl!.append$C(41);
      if (this.fDTDContentModelHandler$$XMLDTDScannerImpl !== null) {
        this.fDTDContentModelHandler$$XMLDTDScannerImpl.endGroup(null);
      }
    } else {
      this.reportFatalError("MSG_CLOSE_PAREN_REQUIRED_IN_CHILDREN", [string]);
    }
    this.fMarkUpDepth--;
  }

  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#scanChildren(Ljava/lang/String;)V
  private scanChildren(string: string | null): void {
    this.fContentDepth = 0;
    this.pushContentStack(0);
    let n = 0;
    for (;;) {
      group: {
        if (deref(this.fEntityScanner$$XMLScanner).skipChar(40)) {
          this.fMarkUpDepth++;
          deref(this.fStringBuffer$$XMLDTDScannerImpl).append$C(40);
          if (this.fDTDContentModelHandler$$XMLDTDScannerImpl !== null) {
            this.fDTDContentModelHandler$$XMLDTDScannerImpl.startGroup(null);
          }
          this.pushContentStack(n);
          n = 0;
          this.skipSeparator(false, !this.scanningInternalSubset());
          continue;
        }
        this.skipSeparator(false, !this.scanningInternalSubset());
        const string2 = this.fEntityScanner$$XMLScanner!.scanName();
        if (string2 === null) {
          this.reportFatalError("MSG_OPEN_PAREN_OR_ELEMENT_TYPE_REQUIRED_IN_CHILDREN", [string]);
          return;
        }
        if (this.fDTDContentModelHandler$$XMLDTDScannerImpl !== null) {
          this.fDTDContentModelHandler$$XMLDTDScannerImpl.element(string2, null);
        }
        deref(this.fStringBuffer$$XMLDTDScannerImpl).append$S(string2);
        let n2 = this.fEntityScanner$$XMLScanner!.peekChar();
        if (n2 === 63 || n2 === 42 || n2 === 43) {
          if (this.fDTDContentModelHandler$$XMLDTDScannerImpl !== null) {
            const s = n2 === 63 ? 2 : n2 === 42 ? 3 : 4;
            this.fDTDContentModelHandler$$XMLDTDScannerImpl.occurrence(s, null);
          }
          this.fEntityScanner$$XMLScanner!.scanChar();
          this.fStringBuffer$$XMLDTDScannerImpl!.append$C(n2 & 0xffff);
        }
        do {
          this.skipSeparator(false, !this.scanningInternalSubset());
          n2 = this.fEntityScanner$$XMLScanner!.peekChar();
          if (n2 === 44 && n !== 124) {
            n = n2;
            if (this.fDTDContentModelHandler$$XMLDTDScannerImpl !== null) {
              this.fDTDContentModelHandler$$XMLDTDScannerImpl.separator(1, null);
            }
            this.fEntityScanner$$XMLScanner!.scanChar();
            this.fStringBuffer$$XMLDTDScannerImpl!.append$C(44);
            break group;
          }
          if (n2 === 124 && n !== 44) {
            n = n2;
            if (this.fDTDContentModelHandler$$XMLDTDScannerImpl !== null) {
              this.fDTDContentModelHandler$$XMLDTDScannerImpl.separator(0, null);
            }
            this.fEntityScanner$$XMLScanner!.scanChar();
            this.fStringBuffer$$XMLDTDScannerImpl!.append$C(124);
            break group;
          }
          if (n2 !== 41) {
            this.reportFatalError("MSG_CLOSE_PAREN_REQUIRED_IN_CHILDREN", [string]);
          }
          if (this.fDTDContentModelHandler$$XMLDTDScannerImpl !== null) {
            this.fDTDContentModelHandler$$XMLDTDScannerImpl.endGroup(null);
          }
          n = this.popContentStack();
          if (this.fEntityScanner$$XMLScanner!.skipString(")?")) {
            this.fStringBuffer$$XMLDTDScannerImpl!.append$S(")?");
            if (this.fDTDContentModelHandler$$XMLDTDScannerImpl !== null) {
              this.fDTDContentModelHandler$$XMLDTDScannerImpl.occurrence(2, null);
            }
          } else if (this.fEntityScanner$$XMLScanner!.skipString(")+")) {
            this.fStringBuffer$$XMLDTDScannerImpl!.append$S(")+");
            if (this.fDTDContentModelHandler$$XMLDTDScannerImpl !== null) {
              this.fDTDContentModelHandler$$XMLDTDScannerImpl.occurrence(4, null);
            }
          } else if (this.fEntityScanner$$XMLScanner!.skipString(")*")) {
            this.fStringBuffer$$XMLDTDScannerImpl!.append$S(")*");
            if (this.fDTDContentModelHandler$$XMLDTDScannerImpl !== null) {
              this.fDTDContentModelHandler$$XMLDTDScannerImpl.occurrence(3, null);
            }
          } else {
            this.fEntityScanner$$XMLScanner!.scanChar();
            this.fStringBuffer$$XMLDTDScannerImpl!.append$C(41);
          }
          this.fMarkUpDepth--;
        } while (this.fContentDepth !== 0);
        return;
      }
      this.skipSeparator(false, !this.scanningInternalSubset());
    }
  }

  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#scanAttlistDecl()V
  protected scanAttlistDecl(): void {
    this.fReportEntity = false;
    if (!this.skipSeparator(true, !this.scanningInternalSubset())) {
      this.reportFatalError("MSG_SPACE_REQUIRED_BEFORE_ELEMENT_TYPE_IN_ATTLISTDECL", null);
    }
    const string = deref(this.fEntityScanner$$XMLScanner).scanName();
    if (string === null) {
      this.reportFatalError("MSG_ELEMENT_TYPE_REQUIRED_IN_ATTLISTDECL", null);
    }
    if (this.fDTDHandler$$XMLDTDScannerImpl !== null) {
      this.fDTDHandler$$XMLDTDScannerImpl.startAttlist(string, null);
    }
    if (!this.skipSeparator(true, !this.scanningInternalSubset())) {
      if (this.fEntityScanner$$XMLScanner!.skipChar(62)) {
        if (this.fDTDHandler$$XMLDTDScannerImpl !== null) {
          this.fDTDHandler$$XMLDTDScannerImpl.endAttlist(null);
        }
        this.fMarkUpDepth--;
        return;
      }
      this.reportFatalError("MSG_SPACE_REQUIRED_BEFORE_ATTRIBUTE_NAME_IN_ATTDEF", [string]);
    }
    while (!this.fEntityScanner$$XMLScanner!.skipChar(62)) {
      const string2 = this.fEntityScanner$$XMLScanner!.scanName();
      if (string2 === null) {
        this.reportFatalError("AttNameRequiredInAttDef", [string]);
      }
      if (!this.skipSeparator(true, !this.scanningInternalSubset())) {
        this.reportFatalError("MSG_SPACE_REQUIRED_BEFORE_ATTTYPE_IN_ATTDEF", [string, string2]);
      }
      const string3 = this.scanAttType(string, string2);
      if (!this.skipSeparator(true, !this.scanningInternalSubset())) {
        this.reportFatalError("MSG_SPACE_REQUIRED_BEFORE_DEFAULTDECL_IN_ATTDEF", [string, string2]);
      }
      const string4 = this.scanAttDefaultDecl(string, string2, string3, this.fLiteral, this.fLiteral2);
      if (this.fDTDHandler$$XMLDTDScannerImpl !== null) {
        let stringArray: (string | null)[] | null = null;
        if (this.fEnumerationCount !== 0) {
          stringArray = newArray<string | null>(this.fEnumerationCount, null);
          for (let i = 0; i < this.fEnumerationCount; i++) aset(stringArray, i, at(this.fEnumeration, i)); // System.arraycopy (header)
        }
        if (string4 === null || (string4 !== "#REQUIRED" && string4 !== "#IMPLIED")) {
          this.fDTDHandler$$XMLDTDScannerImpl.attributeDecl(string, string2, string3, stringArray, string4, this.fLiteral, this.fLiteral2, null);
        } else {
          this.fDTDHandler$$XMLDTDScannerImpl.attributeDecl(string, string2, string3, stringArray, string4, null, null, null);
        }
      }
      this.skipSeparator(false, !this.scanningInternalSubset());
    }
    if (this.fDTDHandler$$XMLDTDScannerImpl !== null) {
      this.fDTDHandler$$XMLDTDScannerImpl.endAttlist(null);
    }
    this.fMarkUpDepth--;
    this.fReportEntity = true;
  }

  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#scanAttType(Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;
  private scanAttType(string: string | null, string2: string | null): string | null {
    let string3: string | null;
    this.fEnumerationCount = 0;
    if (deref(this.fEntityScanner$$XMLScanner).skipString("CDATA")) {
      string3 = "CDATA";
    } else if (this.fEntityScanner$$XMLScanner!.skipString("IDREFS")) {
      string3 = "IDREFS";
    } else if (this.fEntityScanner$$XMLScanner!.skipString("IDREF")) {
      string3 = "IDREF";
    } else if (this.fEntityScanner$$XMLScanner!.skipString("ID")) {
      string3 = "ID";
    } else if (this.fEntityScanner$$XMLScanner!.skipString("ENTITY")) {
      string3 = "ENTITY";
    } else if (this.fEntityScanner$$XMLScanner!.skipString("ENTITIES")) {
      string3 = "ENTITIES";
    } else if (this.fEntityScanner$$XMLScanner!.skipString("NMTOKENS")) {
      string3 = "NMTOKENS";
    } else if (this.fEntityScanner$$XMLScanner!.skipString("NMTOKEN")) {
      string3 = "NMTOKEN";
    } else if (this.fEntityScanner$$XMLScanner!.skipString("NOTATION")) {
      string3 = "NOTATION";
      if (!this.skipSeparator(true, !this.scanningInternalSubset())) {
        this.reportFatalError("MSG_SPACE_REQUIRED_AFTER_NOTATION_IN_NOTATIONTYPE", [string, string2]);
      }
      let n = this.fEntityScanner$$XMLScanner!.scanChar();
      if (n !== 40) {
        this.reportFatalError("MSG_OPEN_PAREN_REQUIRED_IN_NOTATIONTYPE", [string, string2]);
      }
      this.fMarkUpDepth++;
      do {
        this.skipSeparator(false, !this.scanningInternalSubset());
        const string4 = this.fEntityScanner$$XMLScanner!.scanName();
        if (string4 === null) {
          this.reportFatalError("MSG_NAME_REQUIRED_IN_NOTATIONTYPE", [string, string2]);
        }
        this.ensureEnumerationSize(this.fEnumerationCount + 1);
        aset(this.fEnumeration, this.fEnumerationCount++, string4);
        this.skipSeparator(false, !this.scanningInternalSubset());
        n = this.fEntityScanner$$XMLScanner!.scanChar();
      } while (n === 124);
      if (n !== 41) {
        this.reportFatalError("NotationTypeUnterminated", [string, string2]);
      }
      this.fMarkUpDepth--;
    } else {
      string3 = "ENUMERATION";
      let n = this.fEntityScanner$$XMLScanner!.scanChar();
      if (n !== 40) {
        this.reportFatalError("AttTypeRequiredInAttDef", [string, string2]);
      }
      this.fMarkUpDepth++;
      do {
        this.skipSeparator(false, !this.scanningInternalSubset());
        const string5 = this.fEntityScanner$$XMLScanner!.scanNmtoken();
        if (string5 === null) {
          this.reportFatalError("MSG_NMTOKEN_REQUIRED_IN_ENUMERATION", [string, string2]);
        }
        this.ensureEnumerationSize(this.fEnumerationCount + 1);
        aset(this.fEnumeration, this.fEnumerationCount++, string5);
        this.skipSeparator(false, !this.scanningInternalSubset());
        n = this.fEntityScanner$$XMLScanner!.scanChar();
      } while (n === 124);
      if (n !== 41) {
        this.reportFatalError("EnumerationUnterminated", [string, string2]);
      }
      this.fMarkUpDepth--;
    }
    return string3;
  }

  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#scanAttDefaultDecl(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Lorg/apache/xerces/xni/XMLString;Lorg/apache/xerces/xni/XMLString;)Ljava/lang/String;
  protected scanAttDefaultDecl(string: string | null, string2: string | null, _string3: string | null, xMLString: XMLString | null, xMLString2: XMLString | null): string | null {
    let string4: string | null = null;
    deref(this.fString$$XMLDTDScannerImpl).clear();
    deref(xMLString).clear();
    if (deref(this.fEntityScanner$$XMLScanner).skipString("#REQUIRED")) {
      string4 = "#REQUIRED";
    } else if (this.fEntityScanner$$XMLScanner!.skipString("#IMPLIED")) {
      string4 = "#IMPLIED";
    } else {
      if (this.fEntityScanner$$XMLScanner!.skipString("#FIXED")) {
        string4 = "#FIXED";
        if (!this.skipSeparator(true, !this.scanningInternalSubset())) {
          this.reportFatalError("MSG_SPACE_REQUIRED_AFTER_FIXED_IN_DEFAULTDECL", [string, string2]);
        }
      }
      const bl = !this.fStandalone$$XMLDTDScannerImpl && (this.fSeenExternalDTD || this.fSeenExternalPE);
      this.scanAttributeValue(xMLString, xMLString2, string2, this.fAttributes$$XMLDTDScannerImpl, 0, bl);
    }
    return string4;
  }

  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#scanEntityDecl()V
  private scanEntityDecl(): void {
    let bl = false;
    let bl2 = false;
    this.fReportEntity = false;
    if (deref(this.fEntityScanner$$XMLScanner).skipSpaces()) {
      if (!this.fEntityScanner$$XMLScanner!.skipChar(37)) {
        bl = false;
      } else if (this.skipSeparator(true, !this.scanningInternalSubset())) {
        bl = true;
      } else if (this.scanningInternalSubset()) {
        this.reportFatalError("MSG_SPACE_REQUIRED_BEFORE_ENTITY_NAME_IN_ENTITYDECL", null);
        bl = true;
        // The arm below is reached only in the external subset, where skipSeparator(true, true) has just returned
        // false: its skipChar(37) failed at this position, so peekChar here is not 37.
        // Dead in the original: the arm, since the character at the position is not a percent sign.
        /* node:coverage ignore next */
      } else if (this.fEntityScanner$$XMLScanner!.peekChar() === 37) { this.skipSeparator(false, !this.scanningInternalSubset()); bl = true; } else {
        bl2 = true;
      }
    } else if (this.scanningInternalSubset() || !this.fEntityScanner$$XMLScanner!.skipChar(37)) {
      this.reportFatalError("MSG_SPACE_REQUIRED_BEFORE_ENTITY_NAME_IN_ENTITYDECL", null);
      bl = false;
    } else if (this.fEntityScanner$$XMLScanner!.skipSpaces()) {
      this.reportFatalError("MSG_SPACE_REQUIRED_BEFORE_PERCENT_IN_PEDECL", null);
      bl = false;
    } else {
      bl2 = true;
    }
    if (bl2) {
      for (;;) {
        const string = this.fEntityScanner$$XMLScanner!.scanName();
        if (string === null) {
          this.reportFatalError("NameRequiredInPEReference", null);
        } else if (!this.fEntityScanner$$XMLScanner!.skipChar(59)) {
          this.reportFatalError("SemicolonRequiredInPEReference", [string]);
        } else {
          this.startPE(string, false);
        }
        this.fEntityScanner$$XMLScanner!.skipSpaces();
        if (!this.fEntityScanner$$XMLScanner!.skipChar(37)) break;
        // bl is false when the loop starts (each branch that sets bl2 leaves it false) and turns true only just
        // before the break below; bl = skipChar(37) runs after skipSeparator returned false, its own skipChar(37)
        // having failed at the same position, so it gives false.
        // Dead in the original: the continue, since bl is false here.
        /* node:coverage ignore next */
        if (bl) continue;
        if (this.skipSeparator(true, !this.scanningInternalSubset())) {
          bl = true;
          break;
        }
        bl = this.fEntityScanner$$XMLScanner!.skipChar(37);
      }
    }
    let string = this.fEntityScanner$$XMLScanner!.scanName();
    if (string === null) {
      this.reportFatalError("MSG_ENTITY_NAME_REQUIRED_IN_ENTITYDECL", null);
    }
    if (!this.skipSeparator(true, !this.scanningInternalSubset())) {
      this.reportFatalError("MSG_SPACE_REQUIRED_AFTER_ENTITY_NAME_IN_ENTITYDECL", [string]);
    }
    this.scanExternalID(this.fStrings$$XMLDTDScannerImpl, false);
    const string2 = at(this.fStrings$$XMLDTDScannerImpl, 0);
    const string3 = at(this.fStrings$$XMLDTDScannerImpl, 1);
    if (bl && string2 !== null) {
      this.fSeenExternalPE = true;
    }
    let string4: string | null = null;
    const bl3 = this.skipSeparator(true, !this.scanningInternalSubset());
    if (!bl && this.fEntityScanner$$XMLScanner!.skipString("NDATA")) {
      if (!bl3) {
        this.reportFatalError("MSG_SPACE_REQUIRED_BEFORE_NDATA_IN_UNPARSED_ENTITYDECL", [string]);
      }
      if (!this.skipSeparator(true, !this.scanningInternalSubset())) {
        this.reportFatalError("MSG_SPACE_REQUIRED_BEFORE_NOTATION_NAME_IN_UNPARSED_ENTITYDECL", [string]);
      }
      string4 = this.fEntityScanner$$XMLScanner!.scanName();
      if (string4 === null) {
        this.reportFatalError("MSG_NOTATION_NAME_REQUIRED_FOR_UNPARSED_ENTITYDECL", [string]);
      }
    }
    if (string2 === null) {
      this.scanEntityValue(this.fLiteral, this.fLiteral2);
      deref(this.fStringBuffer$$XMLDTDScannerImpl).clear();
      deref(this.fStringBuffer2$$XMLDTDScannerImpl).clear();
      this.fStringBuffer$$XMLDTDScannerImpl!.append$ACII(deref(this.fLiteral).ch, this.fLiteral!.offset, this.fLiteral!.length);
      this.fStringBuffer2$$XMLDTDScannerImpl!.append$ACII(deref(this.fLiteral2).ch, this.fLiteral2!.offset, this.fLiteral2!.length);
    }
    this.skipSeparator(false, !this.scanningInternalSubset());
    if (!this.fEntityScanner$$XMLScanner!.skipChar(62)) {
      this.reportFatalError("EntityDeclUnterminated", [string]);
    }
    this.fMarkUpDepth--;
    if (bl) {
      string = "%" + string;
    }
    if (string2 !== null) {
      const string5 = this.fEntityScanner$$XMLScanner!.getBaseSystemId();
      // The original's unread local (javap: astore, no load).
      XMLEntityManager.expandSystemId$SS(string2, string5);
      if (string4 !== null) {
        deref(this.fEntityManager$$XMLScanner).addUnparsedEntity(string, string3, string2, string5, string4);
      } else {
        deref(this.fEntityManager$$XMLScanner).addExternalEntity(string, string3, string2, string5);
      }
      if (this.fDTDHandler$$XMLDTDScannerImpl !== null) {
        deref(this.fResourceIdentifier$$XMLScanner).setValues$SSSS(string3, string2, string5, XMLEntityManager.expandSystemId$SS(string2, string5));
        if (string4 !== null) {
          this.fDTDHandler$$XMLDTDScannerImpl.unparsedEntityDecl(string, this.fResourceIdentifier$$XMLScanner, string4, null);
        } else {
          this.fDTDHandler$$XMLDTDScannerImpl.externalEntityDecl(string, this.fResourceIdentifier$$XMLScanner, null);
        }
      }
    } else {
      deref(this.fEntityManager$$XMLScanner).addInternalEntity(string, deref(this.fStringBuffer$$XMLDTDScannerImpl).toString());
      if (this.fDTDHandler$$XMLDTDScannerImpl !== null) {
        this.fDTDHandler$$XMLDTDScannerImpl.internalEntityDecl(string, this.fStringBuffer$$XMLDTDScannerImpl, this.fStringBuffer2$$XMLDTDScannerImpl, null);
      }
    }
    this.fReportEntity = true;
  }

  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#scanEntityValue(Lorg/apache/xerces/xni/XMLString;Lorg/apache/xerces/xni/XMLString;)V
  protected scanEntityValue(xMLString: XMLString | null, xMLString2: XMLString | null): void {
    const n = deref(this.fEntityScanner$$XMLScanner).scanChar();
    if (n !== 39 && n !== 34) {
      this.reportFatalError("OpenQuoteMissingInDecl", null);
    }
    const n2 = this.fEntityDepth;
    let xMLString3: XMLString | null = this.fString$$XMLDTDScannerImpl;
    let xMLString4: XMLString | null = this.fString$$XMLDTDScannerImpl;
    if (this.fEntityScanner$$XMLScanner!.scanLiteral(n, this.fString$$XMLDTDScannerImpl) !== n) {
      deref(this.fStringBuffer$$XMLDTDScannerImpl).clear();
      deref(this.fStringBuffer2$$XMLDTDScannerImpl).clear();
      do {
        this.fStringBuffer$$XMLDTDScannerImpl!.append$O(this.fString$$XMLDTDScannerImpl);
        this.fStringBuffer2$$XMLDTDScannerImpl!.append$O(this.fString$$XMLDTDScannerImpl);
        if (this.fEntityScanner$$XMLScanner!.skipChar(38)) {
          if (this.fEntityScanner$$XMLScanner!.skipChar(35)) {
            this.fStringBuffer2$$XMLDTDScannerImpl!.append$S("&#");
            this.scanCharReferenceValue(this.fStringBuffer$$XMLDTDScannerImpl, this.fStringBuffer2$$XMLDTDScannerImpl);
            continue;
          }
          this.fStringBuffer$$XMLDTDScannerImpl!.append$C(38);
          this.fStringBuffer2$$XMLDTDScannerImpl!.append$C(38);
          const string = this.fEntityScanner$$XMLScanner!.scanName();
          if (string === null) {
            this.reportFatalError("NameRequiredInReference", null);
          } else {
            this.fStringBuffer$$XMLDTDScannerImpl!.append$S(string);
            this.fStringBuffer2$$XMLDTDScannerImpl!.append$S(string);
          }
          if (!this.fEntityScanner$$XMLScanner!.skipChar(59)) {
            this.reportFatalError("SemicolonRequiredInReference", [string]);
            continue;
          }
          this.fStringBuffer$$XMLDTDScannerImpl!.append$C(59);
          this.fStringBuffer2$$XMLDTDScannerImpl!.append$C(59);
          continue;
        }
        if (this.fEntityScanner$$XMLScanner!.skipChar(37)) {
          do {
            this.fStringBuffer2$$XMLDTDScannerImpl!.append$C(37);
            const string = this.fEntityScanner$$XMLScanner!.scanName();
            if (string === null) {
              this.reportFatalError("NameRequiredInPEReference", null);
            } else if (!this.fEntityScanner$$XMLScanner!.skipChar(59)) {
              this.reportFatalError("SemicolonRequiredInPEReference", [string]);
            } else {
              if (this.scanningInternalSubset()) {
                this.reportFatalError("PEReferenceWithinMarkup", [string]);
              }
              this.fStringBuffer2$$XMLDTDScannerImpl!.append$S(string);
              this.fStringBuffer2$$XMLDTDScannerImpl!.append$C(59);
            }
            this.startPE(string, true);
            this.fEntityScanner$$XMLScanner!.skipSpaces();
          } while (this.fEntityScanner$$XMLScanner!.skipChar(37));
          continue;
        }
        const n3 = this.fEntityScanner$$XMLScanner!.peekChar();
        if (XMLChar.isHighSurrogate(n3)) {
          this.scanSurrogates(this.fStringBuffer2$$XMLDTDScannerImpl);
          continue;
        }
        if (XMLChar.isInvalid(n3)) {
          this.reportFatalError("InvalidCharInLiteral", [(n3 >>> 0).toString(16)]);
          this.fEntityScanner$$XMLScanner!.scanChar();
          continue;
        }
        if (n3 === n && n2 === this.fEntityDepth) continue;
        this.fStringBuffer$$XMLDTDScannerImpl!.append$C(n3 & 0xffff);
        this.fStringBuffer2$$XMLDTDScannerImpl!.append$C(n3 & 0xffff);
        this.fEntityScanner$$XMLScanner!.scanChar();
      } while (this.fEntityScanner$$XMLScanner!.scanLiteral(n, this.fString$$XMLDTDScannerImpl) !== n);
      this.fStringBuffer$$XMLDTDScannerImpl!.append$O(this.fString$$XMLDTDScannerImpl);
      this.fStringBuffer2$$XMLDTDScannerImpl!.append$O(this.fString$$XMLDTDScannerImpl);
      xMLString3 = this.fStringBuffer$$XMLDTDScannerImpl;
      xMLString4 = this.fStringBuffer2$$XMLDTDScannerImpl;
    }
    deref(xMLString).setValues$O(xMLString3);
    deref(xMLString2).setValues$O(xMLString4);
    // scanLiteral(n) has just given n, the character at the position (a literal entity's quote it gives as -1, which
    // does not end the loop above), and nothing has read since.
    // Dead in the original: skipChar(n) takes that n.
    /* node:coverage ignore next */
    if (!this.fEntityScanner$$XMLScanner!.skipChar(n)) { this.reportFatalError("CloseQuoteMissingInDecl", null); }
  }

  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#scanNotationDecl()V
  private scanNotationDecl(): void {
    this.fReportEntity = false;
    if (!this.skipSeparator(true, !this.scanningInternalSubset())) {
      this.reportFatalError("MSG_SPACE_REQUIRED_BEFORE_NOTATION_NAME_IN_NOTATIONDECL", null);
    }
    const string = deref(this.fEntityScanner$$XMLScanner).scanName();
    if (string === null) {
      this.reportFatalError("MSG_NOTATION_NAME_REQUIRED_IN_NOTATIONDECL", null);
    }
    if (!this.skipSeparator(true, !this.scanningInternalSubset())) {
      this.reportFatalError("MSG_SPACE_REQUIRED_AFTER_NOTATION_NAME_IN_NOTATIONDECL", [string]);
    }
    this.scanExternalID(this.fStrings$$XMLDTDScannerImpl, true);
    const string2 = at(this.fStrings$$XMLDTDScannerImpl, 0);
    const string3 = at(this.fStrings$$XMLDTDScannerImpl, 1);
    const string4 = this.fEntityScanner$$XMLScanner!.getBaseSystemId();
    if (string2 === null && string3 === null) {
      this.reportFatalError("ExternalIDorPublicIDRequired", [string]);
    }
    this.skipSeparator(false, !this.scanningInternalSubset());
    if (!this.fEntityScanner$$XMLScanner!.skipChar(62)) {
      this.reportFatalError("NotationDeclUnterminated", [string]);
    }
    this.fMarkUpDepth--;
    if (this.fDTDHandler$$XMLDTDScannerImpl !== null) {
      deref(this.fResourceIdentifier$$XMLScanner).setValues$SSSS(string3, string2, string4, XMLEntityManager.expandSystemId$SS(string2, string4));
      this.fDTDHandler$$XMLDTDScannerImpl.notationDecl(string, this.fResourceIdentifier$$XMLScanner, null);
    }
    this.fReportEntity = true;
  }

  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#scanConditionalSect()V
  private scanConditionalSect(): void {
    this.fReportEntity = false;
    this.skipSeparator(false, !this.scanningInternalSubset());
    if (deref(this.fEntityScanner$$XMLScanner).skipString("INCLUDE")) {
      this.skipSeparator(false, !this.scanningInternalSubset());
      if (!this.fEntityScanner$$XMLScanner!.skipChar(91)) {
        this.reportFatalError("MSG_MARKUP_NOT_RECOGNIZED_IN_DTD", null);
      }
      if (this.fDTDHandler$$XMLDTDScannerImpl !== null) {
        this.fDTDHandler$$XMLDTDScannerImpl.startConditional(0, null);
      }
      this.fIncludeSectDepth++;
      this.fReportEntity = true;
    } else if (this.fEntityScanner$$XMLScanner!.skipString("IGNORE")) {
      // The original's report after this branch (javap: the IGNORE loop leaves only by its returns) is the else
      // below.
      this.skipSeparator(false, !this.scanningInternalSubset());
      if (this.fDTDHandler$$XMLDTDScannerImpl !== null) {
        this.fDTDHandler$$XMLDTDScannerImpl.startConditional(1, null);
      }
      if (!this.fEntityScanner$$XMLScanner!.skipChar(91)) {
        this.reportFatalError("MSG_MARKUP_NOT_RECOGNIZED_IN_DTD", null);
      }
      this.fReportEntity = true;
      const n = ++this.fIncludeSectDepth;
      if (this.fDTDHandler$$XMLDTDScannerImpl !== null) {
        deref(this.fIgnoreConditionalBuffer).clear();
      }
      for (;;) {
        if (this.fEntityScanner$$XMLScanner!.skipChar(60)) {
          if (this.fDTDHandler$$XMLDTDScannerImpl !== null) {
            deref(this.fIgnoreConditionalBuffer).append$C(60);
          }
          if (!this.fEntityScanner$$XMLScanner!.skipChar(33)) continue;
          if (this.fEntityScanner$$XMLScanner!.skipChar(91)) {
            if (this.fDTDHandler$$XMLDTDScannerImpl !== null) {
              deref(this.fIgnoreConditionalBuffer).append$S("![");
            }
            this.fIncludeSectDepth++;
            continue;
          }
          if (this.fDTDHandler$$XMLDTDScannerImpl === null) continue;
          deref(this.fIgnoreConditionalBuffer).append$S("!");
          continue;
        }
        if (this.fEntityScanner$$XMLScanner!.skipChar(93)) {
          if (this.fDTDHandler$$XMLDTDScannerImpl !== null) {
            deref(this.fIgnoreConditionalBuffer).append$C(93);
          }
          if (!this.fEntityScanner$$XMLScanner!.skipChar(93)) continue;
          if (this.fDTDHandler$$XMLDTDScannerImpl !== null) {
            deref(this.fIgnoreConditionalBuffer).append$C(93);
          }
          while (this.fEntityScanner$$XMLScanner!.skipChar(93)) {
            if (this.fDTDHandler$$XMLDTDScannerImpl === null) continue;
            deref(this.fIgnoreConditionalBuffer).append$C(93);
          }
          if (!this.fEntityScanner$$XMLScanner!.skipChar(62)) continue;
          if (this.fIncludeSectDepth-- === n) {
            this.fMarkUpDepth--;
            if (this.fDTDHandler$$XMLDTDScannerImpl !== null) {
              deref(this.fLiteral).setValues$ACII(deref(this.fIgnoreConditionalBuffer).ch, 0, this.fIgnoreConditionalBuffer!.length - 2);
              this.fDTDHandler$$XMLDTDScannerImpl.ignoredCharacters(this.fLiteral, null);
              this.fDTDHandler$$XMLDTDScannerImpl.endConditional(null);
            }
            return;
          }
          if (this.fDTDHandler$$XMLDTDScannerImpl === null) continue;
          deref(this.fIgnoreConditionalBuffer).append$C(62);
          continue;
        }
        const n2 = this.fEntityScanner$$XMLScanner!.scanChar();
        if (this.fScannerState$$XMLDTDScannerImpl === 0) {
          this.reportFatalError("IgnoreSectUnterminated", null);
          return;
        }
        if (this.fDTDHandler$$XMLDTDScannerImpl === null) continue;
        deref(this.fIgnoreConditionalBuffer).append$C(n2 & 0xffff);
      }
    } else {
      this.reportFatalError("MSG_MARKUP_NOT_RECOGNIZED_IN_DTD", null);
    }
  }

  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#scanDecls(Z)Z
  protected scanDecls(bl: boolean): boolean {
    this.skipSeparator(false, true);
    let bl2 = true;
    while (bl2 && this.fScannerState$$XMLDTDScannerImpl === 2) {
      bl2 = bl;
      if (deref(this.fEntityScanner$$XMLScanner).skipChar(60)) {
        this.fMarkUpDepth++;
        if (this.fEntityScanner$$XMLScanner!.skipChar(63)) {
          this.scanPI();
        } else if (this.fEntityScanner$$XMLScanner!.skipChar(33)) {
          if (this.fEntityScanner$$XMLScanner!.skipChar(45)) {
            if (!this.fEntityScanner$$XMLScanner!.skipChar(45)) {
              this.reportFatalError("MSG_MARKUP_NOT_RECOGNIZED_IN_DTD", null);
            } else {
              this.scanComment$();
            }
          } else if (this.fEntityScanner$$XMLScanner!.skipString("ELEMENT")) {
            this.scanElementDecl();
          } else if (this.fEntityScanner$$XMLScanner!.skipString("ATTLIST")) {
            this.scanAttlistDecl();
          } else if (this.fEntityScanner$$XMLScanner!.skipString("ENTITY")) {
            this.scanEntityDecl();
          } else if (this.fEntityScanner$$XMLScanner!.skipString("NOTATION")) {
            this.scanNotationDecl();
          } else if (this.fEntityScanner$$XMLScanner!.skipChar(91) && !this.scanningInternalSubset()) {
            this.scanConditionalSect();
          } else {
            this.fMarkUpDepth--;
            this.reportFatalError("MSG_MARKUP_NOT_RECOGNIZED_IN_DTD", null);
          }
        } else {
          this.fMarkUpDepth--;
          this.reportFatalError("MSG_MARKUP_NOT_RECOGNIZED_IN_DTD", null);
        }
      } else if (this.fIncludeSectDepth > 0 && this.fEntityScanner$$XMLScanner!.skipChar(93)) {
        if (!this.fEntityScanner$$XMLScanner!.skipChar(93) || !this.fEntityScanner$$XMLScanner!.skipChar(62)) {
          this.reportFatalError("IncludeSectUnterminated", null);
        }
        if (this.fDTDHandler$$XMLDTDScannerImpl !== null) {
          this.fDTDHandler$$XMLDTDScannerImpl.endConditional(null);
        }
        this.fIncludeSectDepth--;
        this.fMarkUpDepth--;
      } else {
        if (this.scanningInternalSubset() && this.fEntityScanner$$XMLScanner!.peekChar() === 93) {
          return false;
        }
        if (!this.fEntityScanner$$XMLScanner!.skipSpaces()) {
          this.reportFatalError("MSG_MARKUP_NOT_RECOGNIZED_IN_DTD", null);
        }
      }
      this.skipSeparator(false, true);
    }
    return this.fScannerState$$XMLDTDScannerImpl !== 0;
  }

  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#skipSeparator(ZZ)Z
  private skipSeparator(bl: boolean, bl2: boolean): boolean {
    const n = this.fPEDepth$$XMLDTDScannerImpl;
    const bl3 = deref(this.fEntityScanner$$XMLScanner).skipSpaces();
    if (!bl2 || !this.fEntityScanner$$XMLScanner!.skipChar(37)) {
      return !bl || bl3 || n !== this.fPEDepth$$XMLDTDScannerImpl;
    }
    do {
      const string = this.fEntityScanner$$XMLScanner!.scanName();
      if (string === null) {
        this.reportFatalError("NameRequiredInPEReference", null);
      } else if (!this.fEntityScanner$$XMLScanner!.skipChar(59)) {
        this.reportFatalError("SemicolonRequiredInPEReference", [string]);
      }
      this.startPE(string, false);
      this.fEntityScanner$$XMLScanner!.skipSpaces();
    } while (this.fEntityScanner$$XMLScanner!.skipChar(37));
    return true;
  }

  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#pushContentStack(I)V
  private pushContentStack(n: number): void {
    if (deref(this.fContentStack).length === this.fContentDepth) {
      const nArray = newArray<number>(this.fContentDepth * 2, 0);
      for (let i = 0; i < this.fContentDepth; i++) aset(nArray, i, at(this.fContentStack, i)); // System.arraycopy (header)
      this.fContentStack = nArray;
    }
    aset(this.fContentStack, this.fContentDepth++, n);
  }

  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#popContentStack()I
  private popContentStack(): number {
    return at(this.fContentStack, --this.fContentDepth);
  }

  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#pushPEStack(IZ)V
  private pushPEStack(n: number, bl: boolean): void {
    if (deref(this.fPEStack).length === this.fPEDepth$$XMLDTDScannerImpl) {
      const nArray = newArray<number>(this.fPEDepth$$XMLDTDScannerImpl * 2, 0);
      for (let i = 0; i < this.fPEDepth$$XMLDTDScannerImpl; i++) aset(nArray, i, at(this.fPEStack, i)); // System.arraycopy (header)
      this.fPEStack = nArray;
      const blArray = newArray<boolean>(this.fPEDepth$$XMLDTDScannerImpl * 2, false);
      for (let i = 0; i < this.fPEDepth$$XMLDTDScannerImpl; i++) aset(blArray, i, at(this.fPEReport, i)); // System.arraycopy (header)
      this.fPEReport = blArray;
    }
    aset(this.fPEReport, this.fPEDepth$$XMLDTDScannerImpl, bl);
    aset(this.fPEStack, this.fPEDepth$$XMLDTDScannerImpl++, n);
  }

  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#popPEStack()I
  private popPEStack(): number {
    return at(this.fPEStack, --this.fPEDepth$$XMLDTDScannerImpl);
  }

  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#peekReportEntity()Z
  private peekReportEntity(): boolean {
    return at(this.fPEReport, this.fPEDepth$$XMLDTDScannerImpl - 1);
  }

  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#ensureEnumerationSize(I)V
  private ensureEnumerationSize(n: number): void {
    if (deref(this.fEnumeration).length === n) {
      const stringArray = newArray<string | null>(n * 2, null);
      for (let i = 0; i < n; i++) aset(stringArray, i, at(this.fEnumeration, i)); // System.arraycopy (header)
      this.fEnumeration = stringArray;
    }
  }

  // @port java:org.apache.xerces.impl.XMLDTDScannerImpl#init()V
  private init$$XMLDTDScannerImpl(): void {
    this.fStartDTDCalled = false;
    this.fExtEntityDepth = 0;
    this.fIncludeSectDepth = 0;
    this.fMarkUpDepth = 0;
    this.fPEDepth$$XMLDTDScannerImpl = 0;
    this.fStandalone$$XMLDTDScannerImpl = false;
    this.fSeenExternalDTD = false;
    this.fSeenExternalPE = false;
    this.setScannerState(1);
  }
}

registerClass(XMLDTDScannerImpl);
