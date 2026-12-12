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
// Translated from port/decompiled/vineflower/xercesImpl/org/apache/xerces/impl/XMLDocumentFragmentScannerImpl.java,
// checked against CFR's text and the bytecode (javap -c -p).
//
// @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl
//
// Whole: every member the slice reaches (ledger/xerces-slice.json), 25 methods and every field but the folded
// constants, and its three nested types: the Dispatcher interface, ElementStack (whole), and the inner
// FragmentContentDispatcher (its constructor and dispatch). Not in the slice, so not translated: setInputSource,
// getRecognizedFeatures, getRecognizedProperties, getDocumentHandler, createContentDispatcher, handleEndElement and
// getDispatcherName, and the dispatcher's four hooks (scanForDoctypeHook, elementDepthIsZeroHook,
// scanRootElementHook, endOfFileHook). XMLDocumentScannerImpl overrides the first two, the getters' pair,
// createContentDispatcher and all four hooks, and no reached code makes a fragment scanner or a
// FragmentContentDispatcher of its own (the parse makes the document scanner, whose constructor makes its
// ContentDispatcher); handleEndElement and getDispatcherName have no reached caller. The slice marks both classes
// "instantiated": false, so both are abstract here, though concrete in Java (translation-conventions.md,
// "Abstract methods of a partly reached class"), and declare as abstract the members reached code calls but the
// slice does not translate: each call runs XMLDocumentScannerImpl's override, as in the original. The scanner of
// element content: start and end tags, attributes, character data, CDATA sections, character and entity
// references, comments and processing instructions, each sent to the document handler, with the markup depth
// kept per entity so that markup split across entities is reported. The SCANNER_STATE_* ints, the two string
// constants and the DEBUG_* booleans are constants javac folds, so they have no tag.
//
// Kept as the original has them:
// - An end tag with no element open pops the element stack to -1: ArrayIndexOutOfBoundsException: -1 (recorded).
// - A DOCTYPE in content (XMLDocumentScannerImpl's hook) sets the DOCTYPE state, whose case reports
//   DoctypeIllegalInContent and leaves the state as it is: with continue-after-fatal-error on, a complete scan
//   repeats it without end, in the original as here (the scenarios scan it a step at a time).
// - ElementEntityMismatch's message reads fCurrentElement.rawname, the last element started, not the one ending.
//
// RECOGNIZED_FEATURES and RECOGNIZED_PROPERTIES are private in Java and protected here: XMLDocumentScannerImpl
// declares its own by the same names, and TypeScript refuses a private static that a subclass redeclares. Each
// class reads its own. Members the inner dispatchers reach are public here (protected or private in Java): a
// TypeScript protected or private member is closed to another class, and the dispatchers are other classes.
// access$000 and access$100 are the dispatcher's reads of fStringBuffer and fString, inlined.
//
// Casts. setProperty's cast of the entity manager is checked with javaCheckCast. The System.arraycopy calls copy a
// whole array into one twice as long, so none of their exceptions can arise: they are element loops.
import { newChars, writeChar } from "../../../../java/chars.ts";
import { registerClass } from "../../../../java/classes.ts";
import { at, aset, caught, deref, javaCheckCast, javaIntegerToString, javaSubstring, newArray, type JavaException } from "../../../../java/runtime.ts";
import { XMLEntityManager, XMLEntityManager$ExternalEntity } from "./XMLEntityManager.ts";
import type { XMLEntityHandler } from "./XMLEntityHandler.ts";
import { XMLScanner } from "./XMLScanner.ts";
import { XMLAttributesImpl } from "../util/XMLAttributesImpl.ts";
import { XMLChar } from "../util/XMLChar.ts";
import { XMLStringBuffer } from "../util/XMLStringBuffer.ts";
import { XMLSymbols } from "../util/XMLSymbols.ts";
import { QName } from "../xni/QName.ts";
import type { XMLAttributes } from "../xni/XMLAttributes.ts";
import type { XMLDocumentHandler } from "../xni/XMLDocumentHandler.ts";
import type { XMLResourceIdentifier } from "../xni/XMLResourceIdentifier.ts";
import { XMLString } from "../xni/XMLString.ts";
import type { XMLComponent } from "../xni/parser/XMLComponent.ts";
import type { XMLComponentManager } from "../xni/parser/XMLComponentManager.ts";
import type { XMLDocumentScanner } from "../xni/parser/XMLDocumentScanner.ts";
import type { XMLInputSource } from "../xni/parser/XMLInputSource.ts";

const isXMLEntityManager = (o: unknown): o is XMLEntityManager => o instanceof XMLEntityManager;

export abstract class XMLDocumentFragmentScannerImpl extends XMLScanner implements XMLDocumentScanner, XMLComponent, XMLEntityHandler {
  static override readonly $javaName: string = "org.apache.xerces.impl.XMLDocumentFragmentScannerImpl";

  protected static readonly SCANNER_STATE_START_OF_MARKUP: number = 1;
  protected static readonly SCANNER_STATE_COMMENT: number = 2;
  protected static readonly SCANNER_STATE_PI: number = 3;
  protected static readonly SCANNER_STATE_DOCTYPE: number = 4;
  protected static readonly SCANNER_STATE_ROOT_ELEMENT: number = 6;
  protected static readonly SCANNER_STATE_CONTENT: number = 7;
  protected static readonly SCANNER_STATE_REFERENCE: number = 8;
  protected static readonly SCANNER_STATE_END_OF_INPUT: number = 13;
  protected static readonly SCANNER_STATE_TERMINATED: number = 14;
  protected static readonly SCANNER_STATE_CDATA: number = 15;
  protected static readonly SCANNER_STATE_TEXT_DECL: number = 16;
  protected static readonly NAMESPACES: string = "http://xml.org/sax/features/namespaces";
  protected static readonly NOTIFY_BUILTIN_REFS: string = "http://apache.org/xml/features/scanner/notify-builtin-refs";
  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl#RECOGNIZED_FEATURES:[Ljava/lang/String;
  protected static RECOGNIZED_FEATURES: string[] | null = null;
  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl#RECOGNIZED_PROPERTIES:[Ljava/lang/String;
  protected static RECOGNIZED_PROPERTIES: string[] | null = null;
  private static readonly DEBUG_SCANNER_STATE: boolean = false;
  private static readonly DEBUG_DISPATCHER: boolean = false;
  private static readonly DEBUG_CONTENT_SCANNING: boolean = false;

  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl#fDocumentHandler:Lorg/apache/xerces/xni/XMLDocumentHandler;
  fDocumentHandler$$XMLDocumentFragmentScannerImpl: XMLDocumentHandler | null = null;
  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl#fEntityStack:[I
  protected fEntityStack$$XMLDocumentFragmentScannerImpl: number[] | null = null;
  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl#fMarkupDepth:I
  fMarkupDepth: number = 0;
  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl#fScannerState:I
  fScannerState$$XMLDocumentFragmentScannerImpl: number = 0;
  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl#fInScanContent:Z
  protected fInScanContent: boolean = false;
  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl#fHasExternalDTD:Z
  fHasExternalDTD: boolean = false;
  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl#fStandalone:Z
  fStandalone$$XMLDocumentFragmentScannerImpl: boolean = false;
  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl#fCurrentElement:Lorg/apache/xerces/xni/QName;
  protected fCurrentElement$$XMLDocumentFragmentScannerImpl: QName | null = null;
  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl#fElementStack:Lorg/apache/xerces/impl/XMLDocumentFragmentScannerImpl$ElementStack;
  protected fElementStack: XMLDocumentFragmentScannerImpl$ElementStack | null = null;
  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl#fDocumentSystemId:Ljava/lang/String;
  protected fDocumentSystemId: string | null = null;
  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl#fNamespaces:Z
  protected fNamespaces$$XMLDocumentFragmentScannerImpl: boolean = false;
  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl#fNotifyBuiltInRefs:Z
  protected fNotifyBuiltInRefs: boolean = false;
  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl#fDispatcher:Lorg/apache/xerces/impl/XMLDocumentFragmentScannerImpl$Dispatcher;
  protected fDispatcher: XMLDocumentFragmentScannerImpl$Dispatcher | null = null;
  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl#fContentDispatcher:Lorg/apache/xerces/impl/XMLDocumentFragmentScannerImpl$Dispatcher;
  fContentDispatcher: XMLDocumentFragmentScannerImpl$Dispatcher | null = null;
  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl#fStrings:[Ljava/lang/String;
  private fStrings$$XMLDocumentFragmentScannerImpl: (string | null)[] | null = null;
  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl#fString:Lorg/apache/xerces/xni/XMLString;
  fString$$XMLDocumentFragmentScannerImpl: XMLString | null = null;
  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl#fString2:Lorg/apache/xerces/xni/XMLString;
  private fString2: XMLString | null = null;
  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl#fStringBuffer:Lorg/apache/xerces/util/XMLStringBuffer;
  fStringBuffer$$XMLDocumentFragmentScannerImpl: XMLStringBuffer | null = null;
  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl#fStringBuffer2:Lorg/apache/xerces/util/XMLStringBuffer;
  private fStringBuffer2$$XMLDocumentFragmentScannerImpl: XMLStringBuffer | null = null;
  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl#fElementQName:Lorg/apache/xerces/xni/QName;
  private fElementQName: QName | null = null;
  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl#fAttributeQName:Lorg/apache/xerces/xni/QName;
  private fAttributeQName$$XMLDocumentFragmentScannerImpl: QName | null = null;
  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl#fQName:Lorg/apache/xerces/xni/QName;
  private fQName$$XMLDocumentFragmentScannerImpl: QName | null = null;
  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl#fAttributes:Lorg/apache/xerces/util/XMLAttributesImpl;
  private fAttributes$$XMLDocumentFragmentScannerImpl: XMLAttributesImpl | null = null;
  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl#fSingleChar:[C
  private fSingleChar: Uint16Array | null = null;
  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl#fExternalEntity:Lorg/apache/xerces/impl/XMLEntityManager$ExternalEntity;
  private fExternalEntity: XMLEntityManager$ExternalEntity | null = null;

  // @port-inlined java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl#access$000(Lorg/apache/xerces/impl/XMLDocumentFragmentScannerImpl;)Lorg/apache/xerces/util/XMLStringBuffer; -> XMLDocumentFragmentScannerImpl$FragmentContentDispatcher.dispatch reads fStringBuffer
  // @port-inlined java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl#access$100(Lorg/apache/xerces/impl/XMLDocumentFragmentScannerImpl;)Lorg/apache/xerces/xni/XMLString; -> XMLDocumentFragmentScannerImpl$FragmentContentDispatcher.dispatch reads fString

  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl#<clinit>()V
  static override $clinit(): void {
    XMLDocumentFragmentScannerImpl.RECOGNIZED_FEATURES = ["http://xml.org/sax/features/namespaces", "http://xml.org/sax/features/validation", "http://apache.org/xml/features/scanner/notify-builtin-refs", "http://apache.org/xml/features/scanner/notify-char-refs"];
    XMLDocumentFragmentScannerImpl.RECOGNIZED_PROPERTIES = ["http://apache.org/xml/properties/internal/symbol-table", "http://apache.org/xml/properties/internal/error-reporter", "http://apache.org/xml/properties/internal/entity-manager"];
  }

  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl#<init>()V
  protected override init$(): void {
    super.init$();
    // The field initializers, in order: createContentDispatcher is a virtual call, so a subclass's runs here.
    this.fEntityStack$$XMLDocumentFragmentScannerImpl = newArray<number>(4, 0);
    this.fInScanContent = false;
    this.fElementStack = XMLDocumentFragmentScannerImpl$ElementStack.new$();
    this.fNotifyBuiltInRefs = false;
    this.fContentDispatcher = this.createContentDispatcher();
    this.fStrings$$XMLDocumentFragmentScannerImpl = newArray<string | null>(3, null);
    this.fString$$XMLDocumentFragmentScannerImpl = XMLString.new$();
    this.fString2 = XMLString.new$();
    this.fStringBuffer$$XMLDocumentFragmentScannerImpl = XMLStringBuffer.new$();
    this.fStringBuffer2$$XMLDocumentFragmentScannerImpl = XMLStringBuffer.new$();
    this.fElementQName = QName.new$();
    this.fAttributeQName$$XMLDocumentFragmentScannerImpl = QName.new$();
    this.fQName$$XMLDocumentFragmentScannerImpl = QName.new$();
    this.fAttributes$$XMLDocumentFragmentScannerImpl = XMLAttributesImpl.new$();
    this.fSingleChar = newChars(1);
    this.fExternalEntity = XMLEntityManager$ExternalEntity.new$();
  }
  abstract setInputSource(xMLInputSource: XMLInputSource | null): void;
  protected abstract createContentDispatcher(): XMLDocumentFragmentScannerImpl$Dispatcher | null;

  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl#scanDocument(Z)Z
  scanDocument(bl: boolean): boolean {
    deref(this.fEntityManager$$XMLScanner).setEntityHandler(this);
    while (deref(this.fDispatcher).dispatch(bl)) {
      if (!bl) {
        return true;
      }
    }
    return false;
  }

  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl#reset(Lorg/apache/xerces/xni/parser/XMLComponentManager;)V
  override reset$O(xMLComponentManager: XMLComponentManager | null): void {
    super.reset$O(xMLComponentManager);
    this.fDocumentSystemId = null;
    try {
      this.fNamespaces$$XMLDocumentFragmentScannerImpl = deref(xMLComponentManager).getFeature("http://xml.org/sax/features/namespaces");
    } catch (e) {
      caught(e, "XMLConfigurationException");
      this.fNamespaces$$XMLDocumentFragmentScannerImpl = true;
    }
    deref(this.fAttributes$$XMLDocumentFragmentScannerImpl).setNamespaces(this.fNamespaces$$XMLDocumentFragmentScannerImpl);
    try {
      this.fNotifyBuiltInRefs = xMLComponentManager!.getFeature("http://apache.org/xml/features/scanner/notify-builtin-refs");
    } catch (e) {
      caught(e, "XMLConfigurationException");
      this.fNotifyBuiltInRefs = true;
    }
    this.fMarkupDepth = 0;
    this.fCurrentElement$$XMLDocumentFragmentScannerImpl = null;
    deref(this.fElementStack).clear();
    this.fHasExternalDTD = false;
    this.fStandalone$$XMLDocumentFragmentScannerImpl = false;
    this.setScannerState(7);
    this.setDispatcher(this.fContentDispatcher);
  }

  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl#setFeature(Ljava/lang/String;Z)V
  override setFeature(string: string | null, bl: boolean): void {
    super.setFeature(string, bl);
    if (deref(string).startsWith("http://apache.org/xml/features/")) {
      const string2 = javaSubstring(string!, "http://apache.org/xml/features/".length);
      if (string2 === "scanner/notify-builtin-refs") {
        this.fNotifyBuiltInRefs = bl;
      }
    }
  }

  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl#setProperty(Ljava/lang/String;Ljava/lang/Object;)V
  override setProperty(string: string | null, object: unknown): void {
    super.setProperty(string, object);
    if (deref(string).startsWith("http://apache.org/xml/properties/")) {
      const string2 = javaSubstring(string!, "http://apache.org/xml/properties/".length);
      if (string2 === "internal/entity-manager") {
        this.fEntityManager$$XMLScanner = javaCheckCast(object, isXMLEntityManager, "org.apache.xerces.impl.XMLEntityManager");
      }
    }
  }

  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl#setDocumentHandler(Lorg/apache/xerces/xni/XMLDocumentHandler;)V
  setDocumentHandler$XMLDocumentHandler(xMLDocumentHandler: XMLDocumentHandler | null): void {
    this.fDocumentHandler$$XMLDocumentFragmentScannerImpl = xMLDocumentHandler;
  }

  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl#startEntity(Ljava/lang/String;Lorg/apache/xerces/xni/XMLResourceIdentifier;Ljava/lang/String;)V
  override startEntity$SOS(string: string | null, xMLResourceIdentifier: XMLResourceIdentifier | null, string2: string | null): void {
    if (this.fEntityDepth === deref(this.fEntityStack$$XMLDocumentFragmentScannerImpl).length) {
      const nArray = newArray<number>(this.fEntityStack$$XMLDocumentFragmentScannerImpl!.length * 2, 0);
      for (let i = 0; i < this.fEntityStack$$XMLDocumentFragmentScannerImpl!.length; i++) nArray[i] = this.fEntityStack$$XMLDocumentFragmentScannerImpl![i]; // System.arraycopy (header)
      this.fEntityStack$$XMLDocumentFragmentScannerImpl = nArray;
    }
    aset(this.fEntityStack$$XMLDocumentFragmentScannerImpl, this.fEntityDepth, this.fMarkupDepth);
    super.startEntity$SOS(string, xMLResourceIdentifier, string2);
    if (this.fDocumentHandler$$XMLDocumentFragmentScannerImpl !== null && !this.fScanningAttribute && !(deref(string) === "[xml]")) {
      this.fDocumentHandler$$XMLDocumentFragmentScannerImpl.startGeneralEntity(string, xMLResourceIdentifier, string2, null);
    }
  }

  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl#endEntity(Ljava/lang/String;)V
  override endEntity$S(string: string | null): void {
    if (this.fInScanContent && deref(this.fStringBuffer$$XMLDocumentFragmentScannerImpl).length !== 0 && this.fDocumentHandler$$XMLDocumentFragmentScannerImpl !== null) {
      this.fDocumentHandler$$XMLDocumentFragmentScannerImpl.characters(this.fStringBuffer$$XMLDocumentFragmentScannerImpl, null);
      this.fStringBuffer$$XMLDocumentFragmentScannerImpl!.length = 0;
    }
    super.endEntity$S(string);
    if (this.fMarkupDepth !== at(this.fEntityStack$$XMLDocumentFragmentScannerImpl, this.fEntityDepth)) {
      this.reportFatalError("MarkupEntityMismatch", null);
    }
    if (this.fDocumentHandler$$XMLDocumentFragmentScannerImpl !== null && !this.fScanningAttribute && !(deref(string) === "[xml]")) {
      this.fDocumentHandler$$XMLDocumentFragmentScannerImpl.endGeneralEntity(string, null);
    }
  }

  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl#scanXMLDeclOrTextDecl(Z)V
  scanXMLDeclOrTextDecl$Z(bl: boolean): void {
    this.scanXMLDeclOrTextDecl$ZAS(bl, this.fStrings$$XMLDocumentFragmentScannerImpl);
    this.fMarkupDepth--;
    const string = at(this.fStrings$$XMLDocumentFragmentScannerImpl, 0);
    const string2 = at(this.fStrings$$XMLDocumentFragmentScannerImpl, 1);
    const string3 = at(this.fStrings$$XMLDocumentFragmentScannerImpl, 2);
    this.fStandalone$$XMLDocumentFragmentScannerImpl = string3 !== null && string3 === "yes";
    deref(this.fEntityManager$$XMLScanner).setStandalone(this.fStandalone$$XMLDocumentFragmentScannerImpl);
    if (this.fDocumentHandler$$XMLDocumentFragmentScannerImpl !== null) {
      if (bl) {
        this.fDocumentHandler$$XMLDocumentFragmentScannerImpl.textDecl$SSO(string, string2, null);
      } else {
        this.fDocumentHandler$$XMLDocumentFragmentScannerImpl.xmlDecl(string, string2, string3, null);
      }
    }
    if (string2 !== null) {
      deref(this.fEntityScanner$$XMLScanner).setEncoding(string2);
    }
  }

  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl#scanPIData(Ljava/lang/String;Lorg/apache/xerces/xni/XMLString;)V
  override scanPIData(string: string | null, xMLString: XMLString | null): void {
    super.scanPIData(string, xMLString);
    this.fMarkupDepth--;
    if (this.fDocumentHandler$$XMLDocumentFragmentScannerImpl !== null) {
      this.fDocumentHandler$$XMLDocumentFragmentScannerImpl.processingInstruction(string, xMLString, null);
    }
  }

  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl#scanComment()V
  scanComment$(): void {
    this.scanComment$O(this.fStringBuffer$$XMLDocumentFragmentScannerImpl);
    this.fMarkupDepth--;
    if (this.fDocumentHandler$$XMLDocumentFragmentScannerImpl !== null) {
      this.fDocumentHandler$$XMLDocumentFragmentScannerImpl.comment(this.fStringBuffer$$XMLDocumentFragmentScannerImpl, null);
    }
  }

  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl#scanStartElement()Z
  scanStartElement(): boolean {
    if (this.fNamespaces$$XMLDocumentFragmentScannerImpl) {
      deref(this.fEntityScanner$$XMLScanner).scanQName(this.fElementQName);
    } else {
      const string = deref(this.fEntityScanner$$XMLScanner).scanName();
      deref(this.fElementQName).setValues$SSSS(null, string, string, null);
    }
    const string2 = deref(this.fElementQName).rawname;
    this.fCurrentElement$$XMLDocumentFragmentScannerImpl = deref(this.fElementStack).pushElement(this.fElementQName);
    let bl = false;
    deref(this.fAttributes$$XMLDocumentFragmentScannerImpl).removeAllAttributes();
    while (true) {
      const bl2 = this.fEntityScanner$$XMLScanner!.skipSpaces();
      const n = this.fEntityScanner$$XMLScanner!.peekChar();
      if (n === 62) {
        this.fEntityScanner$$XMLScanner!.scanChar();
        break;
      }
      if (n === 47) {
        this.fEntityScanner$$XMLScanner!.scanChar();
        if (!this.fEntityScanner$$XMLScanner!.skipChar(62)) {
          this.reportFatalError("ElementUnterminated", [string2]);
        }
        bl = true;
        break;
      }
      if (!XMLChar.isNameStart(n) || !bl2) {
        this.reportFatalError("ElementUnterminated", [string2]);
      }
      this.scanAttribute(this.fAttributes$$XMLDocumentFragmentScannerImpl);
    }
    if (this.fDocumentHandler$$XMLDocumentFragmentScannerImpl !== null) {
      if (bl) {
        this.fDocumentHandler$$XMLDocumentFragmentScannerImpl.emptyElement(this.fElementQName, this.fAttributes$$XMLDocumentFragmentScannerImpl, null);
        this.fMarkupDepth--;
        if (this.fMarkupDepth < at(this.fEntityStack$$XMLDocumentFragmentScannerImpl, this.fEntityDepth - 1)) {
          this.reportFatalError("ElementEntityMismatch", [deref(this.fCurrentElement$$XMLDocumentFragmentScannerImpl).rawname]);
        }
        this.fElementStack!.popElement(this.fElementQName);
      } else {
        this.fDocumentHandler$$XMLDocumentFragmentScannerImpl.startElement(this.fElementQName, this.fAttributes$$XMLDocumentFragmentScannerImpl, null);
      }
    }
    return bl;
  }

  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl#scanAttribute(Lorg/apache/xerces/xni/XMLAttributes;)V
  protected scanAttribute(xMLAttributes: XMLAttributes | null): void {
    if (this.fNamespaces$$XMLDocumentFragmentScannerImpl) {
      deref(this.fEntityScanner$$XMLScanner).scanQName(this.fAttributeQName$$XMLDocumentFragmentScannerImpl);
    } else {
      const string = deref(this.fEntityScanner$$XMLScanner).scanName();
      deref(this.fAttributeQName$$XMLDocumentFragmentScannerImpl).setValues$SSSS(null, string, string, null);
    }
    this.fEntityScanner$$XMLScanner!.skipSpaces();
    if (!this.fEntityScanner$$XMLScanner!.skipChar(61)) {
      this.reportFatalError("EqRequiredInAttribute", [deref(this.fAttributeQName$$XMLDocumentFragmentScannerImpl).rawname]);
    }
    this.fEntityScanner$$XMLScanner!.skipSpaces();
    const n = deref(xMLAttributes).getLength();
    xMLAttributes!.addAttribute(this.fAttributeQName$$XMLDocumentFragmentScannerImpl, XMLSymbols.fCDATASymbol, null);
    if (n === xMLAttributes!.getLength()) {
      this.reportFatalError("AttributeNotUnique", [deref(this.fCurrentElement$$XMLDocumentFragmentScannerImpl).rawname, deref(this.fAttributeQName$$XMLDocumentFragmentScannerImpl).rawname]);
    }
    const bl = this.fHasExternalDTD && !this.fStandalone$$XMLDocumentFragmentScannerImpl;
    this.scanAttributeValue(this.fString$$XMLDocumentFragmentScannerImpl, this.fString2, deref(this.fAttributeQName$$XMLDocumentFragmentScannerImpl).rawname, xMLAttributes, n, bl);
    xMLAttributes!.setValue(n, deref(this.fString$$XMLDocumentFragmentScannerImpl).toString());
    xMLAttributes!.setNonNormalizedValue(n, deref(this.fString2).toString());
    xMLAttributes!.setSpecified(n, true);
  }

  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl#scanContent()I
  scanContent(): number {
    let xMLString: XMLString | null = this.fString$$XMLDocumentFragmentScannerImpl;
    let n = deref(this.fEntityScanner$$XMLScanner).scanContent(xMLString);
    if (n === 13) {
      this.fEntityScanner$$XMLScanner!.scanChar();
      deref(this.fStringBuffer$$XMLDocumentFragmentScannerImpl).clear();
      this.fStringBuffer$$XMLDocumentFragmentScannerImpl!.append$O(this.fString$$XMLDocumentFragmentScannerImpl);
      this.fStringBuffer$$XMLDocumentFragmentScannerImpl!.append$C(n & 0xffff);
      xMLString = this.fStringBuffer$$XMLDocumentFragmentScannerImpl;
      n = -1;
    }
    if (this.fDocumentHandler$$XMLDocumentFragmentScannerImpl !== null && deref(xMLString).length > 0) {
      this.fDocumentHandler$$XMLDocumentFragmentScannerImpl.characters(xMLString, null);
    }
    if (n === 93 && deref(this.fString$$XMLDocumentFragmentScannerImpl).length === 0) {
      deref(this.fStringBuffer$$XMLDocumentFragmentScannerImpl).clear();
      this.fStringBuffer$$XMLDocumentFragmentScannerImpl!.append$C(this.fEntityScanner$$XMLScanner!.scanChar() & 0xffff);
      this.fInScanContent = true;
      if (this.fEntityScanner$$XMLScanner!.skipChar(93)) {
        this.fStringBuffer$$XMLDocumentFragmentScannerImpl!.append$C(93);
        while (this.fEntityScanner$$XMLScanner!.skipChar(93)) {
          this.fStringBuffer$$XMLDocumentFragmentScannerImpl!.append$C(93);
        }
        if (this.fEntityScanner$$XMLScanner!.skipChar(62)) {
          this.reportFatalError("CDEndInContent", null);
        }
      }
      if (this.fDocumentHandler$$XMLDocumentFragmentScannerImpl !== null && this.fStringBuffer$$XMLDocumentFragmentScannerImpl!.length !== 0) {
        this.fDocumentHandler$$XMLDocumentFragmentScannerImpl.characters(this.fStringBuffer$$XMLDocumentFragmentScannerImpl, null);
      }
      this.fInScanContent = false;
      n = -1;
    }
    return n;
  }

  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl#scanCDATASection(Z)Z
  scanCDATASection(_bl: boolean): boolean {
    if (this.fDocumentHandler$$XMLDocumentFragmentScannerImpl !== null) {
      this.fDocumentHandler$$XMLDocumentFragmentScannerImpl.startCDATA(null);
    }
    while (true) {
      while (deref(this.fEntityScanner$$XMLScanner).scanData("]]", this.fString$$XMLDocumentFragmentScannerImpl)) {
        if (this.fDocumentHandler$$XMLDocumentFragmentScannerImpl !== null) {
          this.fDocumentHandler$$XMLDocumentFragmentScannerImpl.characters(this.fString$$XMLDocumentFragmentScannerImpl, null);
        }
        const n = this.fEntityScanner$$XMLScanner!.peekChar();
        if (n !== -1 && XMLChar.isInvalid(n)) {
          if (XMLChar.isHighSurrogate(n)) {
            deref(this.fStringBuffer$$XMLDocumentFragmentScannerImpl).clear();
            this.scanSurrogates(this.fStringBuffer$$XMLDocumentFragmentScannerImpl);
            if (this.fDocumentHandler$$XMLDocumentFragmentScannerImpl !== null) {
              this.fDocumentHandler$$XMLDocumentFragmentScannerImpl.characters(this.fStringBuffer$$XMLDocumentFragmentScannerImpl, null);
            }
          } else {
            this.reportFatalError("InvalidCharInCDSect", [javaIntegerToString(n, 16)]);
            this.fEntityScanner$$XMLScanner!.scanChar();
          }
        }
      }
      if (this.fDocumentHandler$$XMLDocumentFragmentScannerImpl !== null && deref(this.fString$$XMLDocumentFragmentScannerImpl).length > 0) {
        this.fDocumentHandler$$XMLDocumentFragmentScannerImpl.characters(this.fString$$XMLDocumentFragmentScannerImpl, null);
      }
      let n2 = 2;
      while (this.fEntityScanner$$XMLScanner!.skipChar(93)) {
        n2++;
      }
      if (this.fDocumentHandler$$XMLDocumentFragmentScannerImpl !== null && n2 > 2) {
        deref(this.fStringBuffer$$XMLDocumentFragmentScannerImpl).clear();
        for (let i = 2; i < n2; i++) {
          this.fStringBuffer$$XMLDocumentFragmentScannerImpl!.append$C(93);
        }
        this.fDocumentHandler$$XMLDocumentFragmentScannerImpl.characters(this.fStringBuffer$$XMLDocumentFragmentScannerImpl, null);
      }
      if (this.fEntityScanner$$XMLScanner!.skipChar(62)) {
        this.fMarkupDepth--;
        if (this.fDocumentHandler$$XMLDocumentFragmentScannerImpl !== null) {
          this.fDocumentHandler$$XMLDocumentFragmentScannerImpl.endCDATA(null);
        }
        return true;
      }
      if (this.fDocumentHandler$$XMLDocumentFragmentScannerImpl !== null) {
        deref(this.fStringBuffer$$XMLDocumentFragmentScannerImpl).clear();
        this.fStringBuffer$$XMLDocumentFragmentScannerImpl!.append$S("]]");
        this.fDocumentHandler$$XMLDocumentFragmentScannerImpl.characters(this.fStringBuffer$$XMLDocumentFragmentScannerImpl, null);
      }
    }
  }

  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl#scanEndElement()I
  scanEndElement(): number {
    deref(this.fElementStack).popElement(this.fElementQName);
    if (!deref(this.fEntityScanner$$XMLScanner).skipString(deref(this.fElementQName).rawname)) {
      this.reportFatalError("ETagRequired", [this.fElementQName!.rawname]);
    }
    this.fEntityScanner$$XMLScanner!.skipSpaces();
    if (!this.fEntityScanner$$XMLScanner!.skipChar(62)) {
      this.reportFatalError("ETagUnterminated", [this.fElementQName!.rawname]);
    }
    this.fMarkupDepth--;
    this.fMarkupDepth--;
    if (this.fMarkupDepth < at(this.fEntityStack$$XMLDocumentFragmentScannerImpl, this.fEntityDepth - 1)) {
      this.reportFatalError("ElementEntityMismatch", [deref(this.fCurrentElement$$XMLDocumentFragmentScannerImpl).rawname]);
    }
    if (this.fDocumentHandler$$XMLDocumentFragmentScannerImpl !== null) {
      this.fDocumentHandler$$XMLDocumentFragmentScannerImpl.endElement(this.fElementQName, null);
    }
    return this.fMarkupDepth;
  }

  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl#scanCharReference()V
  scanCharReference(): void {
    deref(this.fStringBuffer2$$XMLDocumentFragmentScannerImpl).clear();
    const n = this.scanCharReferenceValue(this.fStringBuffer2$$XMLDocumentFragmentScannerImpl, null);
    this.fMarkupDepth--;
    if (n !== -1 && this.fDocumentHandler$$XMLDocumentFragmentScannerImpl !== null) {
      if (this.fNotifyCharRefs) {
        this.fDocumentHandler$$XMLDocumentFragmentScannerImpl.startGeneralEntity(this.fCharRefLiteral, null, null, null);
      }
      this.fDocumentHandler$$XMLDocumentFragmentScannerImpl.characters(this.fStringBuffer2$$XMLDocumentFragmentScannerImpl, null);
      if (this.fNotifyCharRefs) {
        this.fDocumentHandler$$XMLDocumentFragmentScannerImpl.endGeneralEntity(this.fCharRefLiteral, null);
      }
    }
  }

  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl#scanEntityReference()V
  scanEntityReference(): void {
    const string = deref(this.fEntityScanner$$XMLScanner).scanName();
    if (string === null) {
      this.reportFatalError("NameRequiredInReference", null);
    }
    if (!this.fEntityScanner$$XMLScanner!.skipChar(59)) {
      this.reportFatalError("SemicolonRequiredInReference", [string]);
    }
    this.fMarkupDepth--;
    if (string === XMLScanner.fAmpSymbol) {
      this.handleCharacter(38, XMLScanner.fAmpSymbol);
    } else if (string === XMLScanner.fLtSymbol) {
      this.handleCharacter(60, XMLScanner.fLtSymbol);
    } else if (string === XMLScanner.fGtSymbol) {
      this.handleCharacter(62, XMLScanner.fGtSymbol);
    } else if (string === XMLScanner.fQuotSymbol) {
      this.handleCharacter(34, XMLScanner.fQuotSymbol);
    } else if (string === XMLScanner.fAposSymbol) {
      this.handleCharacter(39, XMLScanner.fAposSymbol);
    } else if (deref(this.fEntityManager$$XMLScanner).isUnparsedEntity(string)) {
      this.reportFatalError("ReferenceToUnparsedEntity", [string]);
    } else {
      if (!this.fEntityManager$$XMLScanner!.isDeclaredEntity(string)) {
        if (!this.fHasExternalDTD || this.fStandalone$$XMLDocumentFragmentScannerImpl) {
          this.reportFatalError("EntityNotDeclared", [string]);
        } else if (this.fValidation$$XMLScanner) {
          deref(this.fErrorReporter$$XMLScanner).reportError$SSAOH("http://www.w3.org/TR/1998/REC-xml-19980210", "EntityNotDeclared", [string], 1);
        }
      }
      this.fEntityManager$$XMLScanner!.startEntity$SZ(string, false);
    }
  }

  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl#handleCharacter(CLjava/lang/String;)V
  private handleCharacter(c: number, string: string | null): void {
    if (this.fDocumentHandler$$XMLDocumentFragmentScannerImpl !== null) {
      if (this.fNotifyBuiltInRefs) {
        this.fDocumentHandler$$XMLDocumentFragmentScannerImpl.startGeneralEntity(string, null, null, null);
      }
      writeChar(this.fSingleChar, 0, c);
      deref(this.fString$$XMLDocumentFragmentScannerImpl).setValues$ACII(this.fSingleChar, 0, 1);
      this.fDocumentHandler$$XMLDocumentFragmentScannerImpl.characters(this.fString$$XMLDocumentFragmentScannerImpl, null);
      if (this.fNotifyBuiltInRefs) {
        this.fDocumentHandler$$XMLDocumentFragmentScannerImpl.endGeneralEntity(string, null);
      }
    }
  }

  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl#setScannerState(I)V
  setScannerState(n: number): void {
    this.fScannerState$$XMLDocumentFragmentScannerImpl = n;
  }

  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl#setDispatcher(Lorg/apache/xerces/impl/XMLDocumentFragmentScannerImpl$Dispatcher;)V
  setDispatcher(dispatcher: XMLDocumentFragmentScannerImpl$Dispatcher | null): void {
    this.fDispatcher = dispatcher;
  }

  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl#getScannerStateName(I)Ljava/lang/String;
  getScannerStateName(n: number): string | null {
    switch (n) {
      case 1:
        return "SCANNER_STATE_START_OF_MARKUP";
      case 2:
        return "SCANNER_STATE_COMMENT";
      case 3:
        return "SCANNER_STATE_PI";
      case 4:
        return "SCANNER_STATE_DOCTYPE";
      case 6:
        return "SCANNER_STATE_ROOT_ELEMENT";
      case 7:
        return "SCANNER_STATE_CONTENT";
      case 8:
        return "SCANNER_STATE_REFERENCE";
      case 13:
        return "SCANNER_STATE_END_OF_INPUT";
      case 14:
        return "SCANNER_STATE_TERMINATED";
      case 15:
        return "SCANNER_STATE_CDATA";
      case 16:
        return "SCANNER_STATE_TEXT_DECL";
      default:
        return "??? (" + n + ")";
    }
  }

}

// @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl$Dispatcher
//
// A Java interface nested in the scanner (javap: one public abstract method), so a TypeScript interface with no
// run-time form; its implementers are the dispatchers here and in XMLDocumentScannerImpl.
export interface XMLDocumentFragmentScannerImpl$Dispatcher {
  dispatch(bl: boolean): boolean;
}

// @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl$ElementStack
//
// A static nested class (protected static): the open elements, ten QNames made up front and doubled as needed,
// each one's values copied in on a push and out on a pop.
export class XMLDocumentFragmentScannerImpl$ElementStack {
  static readonly $javaName: string = "org.apache.xerces.impl.XMLDocumentFragmentScannerImpl$ElementStack";

  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl$ElementStack#fElements:[Lorg/apache/xerces/xni/QName;
  protected fElements: (QName | null)[] | null = null;
  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl$ElementStack#fSize:I
  protected fSize: number = 0;

  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl$ElementStack#<init>()V
  protected init$(): void {
    // super(): java.lang.Object; then the field initializer.
    this.fElements = newArray<QName | null>(10, null);
    for (let i = 0; i < this.fElements.length; i++) {
      this.fElements[i] = QName.new$();
    }
  }
  static new$(): XMLDocumentFragmentScannerImpl$ElementStack {
    const o = new XMLDocumentFragmentScannerImpl$ElementStack();
    o.init$();
    return o;
  }

  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl$ElementStack#pushElement(Lorg/apache/xerces/xni/QName;)Lorg/apache/xerces/xni/QName;
  pushElement(qName: QName | null): QName | null {
    if (this.fSize === deref(this.fElements).length) {
      const qNameArray = newArray<QName | null>(this.fElements!.length * 2, null);
      for (let i = 0; i < this.fSize; i++) qNameArray[i] = this.fElements![i]; // System.arraycopy (header)
      this.fElements = qNameArray;
      for (let i = this.fSize; i < this.fElements.length; i++) {
        this.fElements[i] = QName.new$();
      }
    }
    deref(at(this.fElements, this.fSize)).setValues$O(qName);
    return at(this.fElements, this.fSize++);
  }

  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl$ElementStack#popElement(Lorg/apache/xerces/xni/QName;)V
  popElement(qName: QName | null): void {
    deref(qName).setValues$O(at(this.fElements, --this.fSize));
  }

  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl$ElementStack#clear()V
  clear(): void {
    this.fSize = 0;
  }
}

// @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl$FragmentContentDispatcher
//
// An inner class (protected): its constructor keeps the scanner in this$0 after super(), as javac compiles it.
// dispatch scans one piece of content per state, or all of it when complete is true; the four hooks are the
// points XMLDocumentScannerImpl$ContentDispatcher overrides (a DOCTYPE in content, the root element's end, the
// root element's start, the end of the input).
export abstract class XMLDocumentFragmentScannerImpl$FragmentContentDispatcher implements XMLDocumentFragmentScannerImpl$Dispatcher {
  static readonly $javaName: string = "org.apache.xerces.impl.XMLDocumentFragmentScannerImpl$FragmentContentDispatcher";

  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl$FragmentContentDispatcher#this$0:Lorg/apache/xerces/impl/XMLDocumentFragmentScannerImpl;
  this$0: XMLDocumentFragmentScannerImpl | null = null;

  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl$FragmentContentDispatcher#<init>(Lorg/apache/xerces/impl/XMLDocumentFragmentScannerImpl;)V
  protected init$O(this$0: XMLDocumentFragmentScannerImpl | null): void {
    // super(): java.lang.Object
    this.this$0 = this$0;
  }
  // @port java:org.apache.xerces.impl.XMLDocumentFragmentScannerImpl$FragmentContentDispatcher#dispatch(Z)Z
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
              } else if (o.fEntityScanner$$XMLScanner!.skipString("[CDATA[")) {
                o.setScannerState(15);
                bl2 = true;
              } else if (!this.scanForDoctypeHook()) {
                o.reportFatalError("MarkupNotRecognizedInContent", null);
              }
            } else if (o.fEntityScanner$$XMLScanner!.skipChar(47)) {
              if (o.scanEndElement() === 0 && this.elementDepthIsZeroHook()) {
                return true;
              }
              o.setScannerState(7);
            } else if (XMLChar.isNameStart(o.fEntityScanner$$XMLScanner!.peekChar())) {
              o.scanStartElement();
              o.setScannerState(7);
            } else {
              o.reportFatalError("MarkupNotRecognizedInContent", null);
            }
            break;
          case 2:
            o.scanComment$();
            o.setScannerState(7);
            break;
          case 3:
            o.scanPI();
            o.setScannerState(7);
            break;
          case 4:
            o.reportFatalError("DoctypeIllegalInContent", null);
            break;
          case 6:
            if (this.scanRootElementHook()) {
              return true;
            }
            o.setScannerState(7);
            break;
          case 7:
            if (deref(o.fEntityScanner$$XMLScanner).skipChar(60)) {
              o.setScannerState(1);
              bl2 = true;
            } else if (o.fEntityScanner$$XMLScanner!.skipChar(38)) {
              o.setScannerState(8);
              bl2 = true;
            } else {
              do {
                const n = o.scanContent();
                if (n === 60) {
                  o.fEntityScanner$$XMLScanner!.scanChar();
                  o.setScannerState(1);
                  break;
                }
                if (n === 38) {
                  o.fEntityScanner$$XMLScanner!.scanChar();
                  o.setScannerState(8);
                  break;
                }
                if (n !== -1 && XMLChar.isInvalid(n)) {
                  if (XMLChar.isHighSurrogate(n)) {
                    deref(o.fStringBuffer$$XMLDocumentFragmentScannerImpl).clear();
                    if (o.scanSurrogates(o.fStringBuffer$$XMLDocumentFragmentScannerImpl) && o.fDocumentHandler$$XMLDocumentFragmentScannerImpl !== null) {
                      o.fDocumentHandler$$XMLDocumentFragmentScannerImpl.characters(o.fStringBuffer$$XMLDocumentFragmentScannerImpl, null);
                    }
                  } else {
                    o.reportFatalError("InvalidCharInContent", [javaIntegerToString(n, 16)]);
                    o.fEntityScanner$$XMLScanner!.scanChar();
                  }
                }
              } while (bl);
            }
            break;
          case 8:
            o.fMarkupDepth++;
            o.setScannerState(7);
            if (deref(o.fEntityScanner$$XMLScanner).skipChar(35)) {
              o.scanCharReference();
            } else {
              o.scanEntityReference();
            }
            break;
          case 15:
            o.scanCDATASection(bl);
            o.setScannerState(7);
            break;
          case 16:
            if (deref(o.fEntityScanner$$XMLScanner).skipString("<?xml")) {
              o.fMarkupDepth++;
              if (!XMLChar.isName(o.fEntityScanner$$XMLScanner!.peekChar())) {
                o.scanXMLDeclOrTextDecl$Z(true);
              } else {
                deref(o.fStringBuffer$$XMLDocumentFragmentScannerImpl).clear();
                o.fStringBuffer$$XMLDocumentFragmentScannerImpl!.append$S("xml");
                while (XMLChar.isName(o.fEntityScanner$$XMLScanner!.peekChar())) {
                  o.fStringBuffer$$XMLDocumentFragmentScannerImpl!.append$C(o.fEntityScanner$$XMLScanner!.scanChar() & 0xffff);
                }
                const string = deref(o.fSymbolTable$$XMLScanner).addSymbol$ACII(o.fStringBuffer$$XMLDocumentFragmentScannerImpl!.ch, o.fStringBuffer$$XMLDocumentFragmentScannerImpl!.offset, o.fStringBuffer$$XMLDocumentFragmentScannerImpl!.length);
                o.scanPIData(string, o.fString$$XMLDocumentFragmentScannerImpl);
              }
            }
            deref(deref(o.fEntityManager$$XMLScanner).fCurrentEntity).mayReadChunks = true;
            o.setScannerState(7);
            break;
          default:
            break;
        }
      } while (bl || bl2);
      return true;
    } catch (e) {
      const eOFException = caught(e, "EOFException");
      this.endOfFileHook(eOFException);
      return false;
    }
  }

  protected abstract scanForDoctypeHook(): boolean;
  protected abstract elementDepthIsZeroHook(): boolean;
  protected abstract scanRootElementHook(): boolean;
  protected abstract endOfFileHook(eOFException: JavaException): void;
}

registerClass(XMLDocumentFragmentScannerImpl);
registerClass(XMLDocumentFragmentScannerImpl$ElementStack);
registerClass(XMLDocumentFragmentScannerImpl$FragmentContentDispatcher);
