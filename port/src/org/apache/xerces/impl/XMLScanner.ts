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
// Translated from port/decompiled/vineflower/xercesImpl/org/apache/xerces/impl/XMLScanner.java, checked against
// CFR's text and the bytecode (javap -c -p).
//
// @port java:org.apache.xerces.impl.XMLScanner
//
// Whole: every member the slice reaches (ledger/xerces-slice.json), 20 methods and every field but the folded
// constants. Not in the slice, so not translated: getFeature and the no-argument reset, which no reached code
// calls. The abstract base of the document, fragment and DTD scanners: the XML and text declarations,
// processing instructions, comments, attribute values, external ids, public id literals, character references
// and surrogate pairs, each read through the entity manager's scanner, with every well-formedness error reported
// as fatal (severity 2) to the error reporter. The string constants and DEBUG_ATTR_NORMALIZATION are constants
// javac folds, so they have no tag; the eight symbols ("version".intern() and the rest) are not, and $clinit sets
// them.
//
// Kept as the original has them:
// - scanCharReferenceValue parses the digits with Integer.parseInt (runtime.parseJavaIntRadix), which throws
//   NumberFormatException for no digits or a value past 0x7FFFFFFF; the catch leaves -1, and isValid(-1) reads
//   CHARS[-1], so "&#;", "&#x;" and "&#x80000000;" end in ArrayIndexOutOfBoundsException: -1 (recorded).
// - scanComment tests isInvalid after scanSurrogates with a second if, not an else if as scanPIData does: a high
//   surrogate is invalid, so a comment holding a supplementary character reports InvalidCharInComment and the
//   scanChar after it drops the character that follows the pair (recorded: "c\ud83d\ude00d" gives "c" and the
//   pair).
// - scanAttributeValue keeps the original's empty if on scanCharReferenceValue's result.
// - scanPubidLiteral drops a trailing space by decrementing the buffer's length.
//
// Dead in the original (exempt from coverage, each where it is, with its reason): scanSurrogates' second report
// (its callers all call it on a high surrogate, and supplemental(high, low) is between 0x10000 and 0x10FFFF, which
// isValid accepts); XMLDeclUnterminated for a missing '?'; the reports of an unterminated pseudo-attribute value,
// attribute value and system literal, each tested just after the entity scanner gave the closing quote; and
// PublicIDUnterminated, for a -1 that scanChar never gives. The entity scanner (XMLEntityManager$EntityScanner,
// the one XMLEntityScanner) reads each character from its buffer and throws EOFException at the end of the
// document instead of giving -1.
// The evidence, for the callers outside this pull request too (javap -c -p over the jar's 649 classes, 2026-12-12):
// scanPseudoAttribute is called by scanXMLDeclOrTextDecl here and by XML11DocumentScannerImpl's; scanAttributeValue
// by XMLDocumentFragmentScannerImpl.scanAttribute, after skipSpaces, and by XMLDTDScannerImpl.scanAttDefaultDecl,
// after the skipSeparator of its caller or of #FIXED (skipSeparator begins with skipSpaces); scanExternalID by
// XMLDocumentScannerImpl.scanDoctypeDecl and XMLDTDScannerImpl.scanEntityDecl and scanNotationDecl, and it reads
// its quote after skipSpaces itself; scanPubidLiteral by scanExternalID alone. XMLEntityManager$EntityScanner is
// the one class of the jar that extends XMLEntityScanner, and its scanLiteral, peekChar, scanChar and skipChar read
// the same position, a carriage return of an external entity as 10 in each.
//
// Members the scanners' inner dispatchers reach (fValidation, fSymbolTable, fEntityManager, fEntityScanner,
// scanPI, scanSurrogates, reportFatalError) are public here, protected in Java: a TypeScript protected member is
// closed to another class, and the dispatchers are other classes.
//
// Casts. reset's and setProperty's casts of the component manager's properties are checked with javaCheckCast.
import { registerClass } from "../../../../java/classes.ts";
import { readChar, writeChar } from "../../../../java/chars.ts";
import { aset, caught, deref, javaCheckCast, javaIntegerToString, javaSubstring, parseJavaIntRadix } from "../../../../java/runtime.ts";
import { javaCharToLowerCase } from "../../../../java/casing.ts";
import type { XMLEntityScanner } from "./XMLEntityScanner.ts";
import { XMLEntityManager } from "./XMLEntityManager.ts";
import { XMLErrorReporter } from "./XMLErrorReporter.ts";
import { SymbolTable } from "../util/SymbolTable.ts";
import { XMLChar } from "../util/XMLChar.ts";
import { XMLResourceIdentifierImpl } from "../util/XMLResourceIdentifierImpl.ts";
import { XMLStringBuffer } from "../util/XMLStringBuffer.ts";
import type { XMLAttributes } from "../xni/XMLAttributes.ts";
import type { XMLResourceIdentifier } from "../xni/XMLResourceIdentifier.ts";
import { XMLString } from "../xni/XMLString.ts";
import type { XMLComponent } from "../xni/parser/XMLComponent.ts";
import type { XMLComponentManager } from "../xni/parser/XMLComponentManager.ts";

const isSymbolTable = (o: unknown): o is SymbolTable => o instanceof SymbolTable;
const isXMLErrorReporter = (o: unknown): o is XMLErrorReporter => o instanceof XMLErrorReporter;
const isXMLEntityManager = (o: unknown): o is XMLEntityManager => o instanceof XMLEntityManager;

export abstract class XMLScanner implements XMLComponent {
  static readonly $javaName: string = "org.apache.xerces.impl.XMLScanner";
  readonly $xmlComponent = true as const;

  protected static readonly VALIDATION: string = "http://xml.org/sax/features/validation";
  protected static readonly NOTIFY_CHAR_REFS: string = "http://apache.org/xml/features/scanner/notify-char-refs";
  protected static readonly SYMBOL_TABLE: string = "http://apache.org/xml/properties/internal/symbol-table";
  protected static readonly ERROR_REPORTER: string = "http://apache.org/xml/properties/internal/error-reporter";
  protected static readonly ENTITY_MANAGER: string = "http://apache.org/xml/properties/internal/entity-manager";
  protected static readonly DEBUG_ATTR_NORMALIZATION: boolean = false;

  // @port java:org.apache.xerces.impl.XMLScanner#fValidation:Z
  fValidation$$XMLScanner: boolean = false;
  // @port java:org.apache.xerces.impl.XMLScanner#fNotifyCharRefs:Z
  protected fNotifyCharRefs: boolean = false;
  // @port java:org.apache.xerces.impl.XMLScanner#fSymbolTable:Lorg/apache/xerces/util/SymbolTable;
  fSymbolTable$$XMLScanner: SymbolTable | null = null;
  // @port java:org.apache.xerces.impl.XMLScanner#fErrorReporter:Lorg/apache/xerces/impl/XMLErrorReporter;
  protected fErrorReporter$$XMLScanner: XMLErrorReporter | null = null;
  // @port java:org.apache.xerces.impl.XMLScanner#fEntityManager:Lorg/apache/xerces/impl/XMLEntityManager;
  fEntityManager$$XMLScanner: XMLEntityManager | null = null;
  // @port java:org.apache.xerces.impl.XMLScanner#fEntityScanner:Lorg/apache/xerces/impl/XMLEntityScanner;
  fEntityScanner$$XMLScanner: XMLEntityScanner | null = null;
  // @port java:org.apache.xerces.impl.XMLScanner#fEntityDepth:I
  protected fEntityDepth: number = 0;
  // @port java:org.apache.xerces.impl.XMLScanner#fCharRefLiteral:Ljava/lang/String;
  protected fCharRefLiteral: string | null = null;
  // @port java:org.apache.xerces.impl.XMLScanner#fScanningAttribute:Z
  protected fScanningAttribute: boolean = false;
  // @port java:org.apache.xerces.impl.XMLScanner#fReportEntity:Z
  protected fReportEntity: boolean = false;
  // @port java:org.apache.xerces.impl.XMLScanner#fVersionSymbol:Ljava/lang/String;
  protected static fVersionSymbol: string | null = null;
  // @port java:org.apache.xerces.impl.XMLScanner#fEncodingSymbol:Ljava/lang/String;
  protected static fEncodingSymbol: string | null = null;
  // @port java:org.apache.xerces.impl.XMLScanner#fStandaloneSymbol:Ljava/lang/String;
  protected static fStandaloneSymbol: string | null = null;
  // @port java:org.apache.xerces.impl.XMLScanner#fAmpSymbol:Ljava/lang/String;
  protected static fAmpSymbol: string | null = null;
  // @port java:org.apache.xerces.impl.XMLScanner#fLtSymbol:Ljava/lang/String;
  protected static fLtSymbol: string | null = null;
  // @port java:org.apache.xerces.impl.XMLScanner#fGtSymbol:Ljava/lang/String;
  protected static fGtSymbol: string | null = null;
  // @port java:org.apache.xerces.impl.XMLScanner#fQuotSymbol:Ljava/lang/String;
  protected static fQuotSymbol: string | null = null;
  // @port java:org.apache.xerces.impl.XMLScanner#fAposSymbol:Ljava/lang/String;
  protected static fAposSymbol: string | null = null;
  // @port java:org.apache.xerces.impl.XMLScanner#fString:Lorg/apache/xerces/xni/XMLString;
  private fString$$XMLScanner: XMLString | null = null;
  // @port java:org.apache.xerces.impl.XMLScanner#fStringBuffer:Lorg/apache/xerces/util/XMLStringBuffer;
  private fStringBuffer$$XMLScanner: XMLStringBuffer | null = null;
  // @port java:org.apache.xerces.impl.XMLScanner#fStringBuffer2:Lorg/apache/xerces/util/XMLStringBuffer;
  private fStringBuffer2$$XMLScanner: XMLStringBuffer | null = null;
  // @port java:org.apache.xerces.impl.XMLScanner#fStringBuffer3:Lorg/apache/xerces/util/XMLStringBuffer;
  private fStringBuffer3$$XMLScanner: XMLStringBuffer | null = null;
  // @port java:org.apache.xerces.impl.XMLScanner#fResourceIdentifier:Lorg/apache/xerces/util/XMLResourceIdentifierImpl;
  protected fResourceIdentifier$$XMLScanner: XMLResourceIdentifierImpl | null = null;

  // @port java:org.apache.xerces.impl.XMLScanner#<clinit>()V
  static $clinit(): void {
    XMLScanner.fVersionSymbol = "version";
    XMLScanner.fEncodingSymbol = "encoding";
    XMLScanner.fStandaloneSymbol = "standalone";
    XMLScanner.fAmpSymbol = "amp";
    XMLScanner.fLtSymbol = "lt";
    XMLScanner.fGtSymbol = "gt";
    XMLScanner.fQuotSymbol = "quot";
    XMLScanner.fAposSymbol = "apos";
  }

  // @port java:org.apache.xerces.impl.XMLScanner#<init>()V
  protected init$(): void {
    // super(): java.lang.Object; then the field initializers.
    this.fValidation$$XMLScanner = false;
    this.fNotifyCharRefs = false;
    this.fCharRefLiteral = null;
    this.fString$$XMLScanner = XMLString.new$();
    this.fStringBuffer$$XMLScanner = XMLStringBuffer.new$();
    this.fStringBuffer2$$XMLScanner = XMLStringBuffer.new$();
    this.fStringBuffer3$$XMLScanner = XMLStringBuffer.new$();
    this.fResourceIdentifier$$XMLScanner = XMLResourceIdentifierImpl.new$();
  }

  // @port java:org.apache.xerces.impl.XMLScanner#reset(Lorg/apache/xerces/xni/parser/XMLComponentManager;)V
  reset$O(xMLComponentManager: XMLComponentManager | null): void {
    this.fSymbolTable$$XMLScanner = javaCheckCast(deref(xMLComponentManager).getProperty("http://apache.org/xml/properties/internal/symbol-table"), isSymbolTable, "org.apache.xerces.util.SymbolTable");
    this.fErrorReporter$$XMLScanner = javaCheckCast(xMLComponentManager!.getProperty("http://apache.org/xml/properties/internal/error-reporter"), isXMLErrorReporter, "org.apache.xerces.impl.XMLErrorReporter");
    this.fEntityManager$$XMLScanner = javaCheckCast(xMLComponentManager!.getProperty("http://apache.org/xml/properties/internal/entity-manager"), isXMLEntityManager, "org.apache.xerces.impl.XMLEntityManager");
    this.init$$XMLScanner();
    try {
      this.fValidation$$XMLScanner = xMLComponentManager!.getFeature("http://xml.org/sax/features/validation");
    } catch (e) {
      caught(e, "XMLConfigurationException");
      this.fValidation$$XMLScanner = false;
    }
    try {
      this.fNotifyCharRefs = xMLComponentManager!.getFeature("http://apache.org/xml/features/scanner/notify-char-refs");
    } catch (e) {
      caught(e, "XMLConfigurationException");
      this.fNotifyCharRefs = false;
    }
  }

  // @port java:org.apache.xerces.impl.XMLScanner#setProperty(Ljava/lang/String;Ljava/lang/Object;)V
  setProperty(string: string | null, object: unknown): void {
    if (deref(string).startsWith("http://apache.org/xml/properties/")) {
      const string2 = javaSubstring(string!, "http://apache.org/xml/properties/".length);
      if (string2 === "internal/symbol-table") {
        this.fSymbolTable$$XMLScanner = javaCheckCast(object, isSymbolTable, "org.apache.xerces.util.SymbolTable");
      } else if (string2 === "internal/error-reporter") {
        this.fErrorReporter$$XMLScanner = javaCheckCast(object, isXMLErrorReporter, "org.apache.xerces.impl.XMLErrorReporter");
      } else if (string2 === "internal/entity-manager") {
        this.fEntityManager$$XMLScanner = javaCheckCast(object, isXMLEntityManager, "org.apache.xerces.impl.XMLEntityManager");
      }
    }
  }

  // @port java:org.apache.xerces.impl.XMLScanner#setFeature(Ljava/lang/String;Z)V
  setFeature(string: string | null, bl: boolean): void {
    if ("http://xml.org/sax/features/validation" === string) {
      this.fValidation$$XMLScanner = bl;
    } else if ("http://apache.org/xml/features/scanner/notify-char-refs" === string) {
      this.fNotifyCharRefs = bl;
    }
  }

  // @port java:org.apache.xerces.impl.XMLScanner#scanXMLDeclOrTextDecl(Z[Ljava/lang/String;)V
  protected scanXMLDeclOrTextDecl$ZAS(bl: boolean, stringArray: (string | null)[] | null): void {
    let string: string | null = null;
    let string2: string | null = null;
    let string3: string | null = null;
    let n = 0;
    let bl2 = false;
    for (let bl3 = deref(this.fEntityScanner$$XMLScanner).skipSpaces(); this.fEntityScanner$$XMLScanner!.peekChar() !== 63; bl3 = this.fEntityScanner$$XMLScanner!.skipSpaces()) {
      bl2 = true;
      const string4 = this.scanPseudoAttribute(bl, this.fString$$XMLScanner);
      switch (n) {
        case 0:
          if (string4 === XMLScanner.fVersionSymbol) {
            if (!bl3) {
              this.reportFatalError(bl ? "SpaceRequiredBeforeVersionInTextDecl" : "SpaceRequiredBeforeVersionInXMLDecl", null);
            }
            string = deref(this.fString$$XMLScanner).toString();
            n = 1;
            if (!(string === "1.0")) {
              this.reportFatalError("VersionNotSupported", [string]);
            }
          } else if (string4 === XMLScanner.fEncodingSymbol) {
            if (!bl) {
              this.reportFatalError("VersionInfoRequired", null);
            }
            if (!bl3) {
              this.reportFatalError(bl ? "SpaceRequiredBeforeEncodingInTextDecl" : "SpaceRequiredBeforeEncodingInXMLDecl", null);
            }
            string2 = deref(this.fString$$XMLScanner).toString();
            n = bl ? 3 : 2;
          } else if (bl) {
            this.reportFatalError("EncodingDeclRequired", null);
          } else {
            this.reportFatalError("VersionInfoRequired", null);
          }
          break;
        case 1:
          if (string4 === XMLScanner.fEncodingSymbol) {
            if (!bl3) {
              this.reportFatalError(bl ? "SpaceRequiredBeforeEncodingInTextDecl" : "SpaceRequiredBeforeEncodingInXMLDecl", null);
            }
            string2 = deref(this.fString$$XMLScanner).toString();
            n = bl ? 3 : 2;
          } else if (!bl && string4 === XMLScanner.fStandaloneSymbol) {
            if (!bl3) {
              this.reportFatalError("SpaceRequiredBeforeStandalone", null);
            }
            string3 = deref(this.fString$$XMLScanner).toString();
            n = 3;
            if (!(string3 === "yes") && !(string3 === "no")) {
              this.reportFatalError("SDDeclInvalid", null);
            }
          } else {
            this.reportFatalError("EncodingDeclRequired", null);
          }
          break;
        case 2:
          if (string4 === XMLScanner.fStandaloneSymbol) {
            if (!bl3) {
              this.reportFatalError("SpaceRequiredBeforeStandalone", null);
            }
            string3 = deref(this.fString$$XMLScanner).toString();
            n = 3;
            if (!(string3 === "yes") && !(string3 === "no")) {
              this.reportFatalError("SDDeclInvalid", null);
            }
          } else {
            this.reportFatalError("EncodingDeclRequired", null);
          }
          break;
        default:
          this.reportFatalError("NoMorePseudoAttributes", null);
      }
    }
    if (bl && n !== 3) {
      this.reportFatalError("MorePseudoAttributes", null);
    }
    if (bl) {
      if (!bl2 && string2 === null) {
        this.reportFatalError("EncodingDeclRequired", null);
      }
    } else if (!bl2 && string === null) {
      this.reportFatalError("VersionInfoRequired", null);
    }
    // Dead in the original: the loop above ends only when peekChar gives '?', which skipChar(63) then takes.
    /* node:coverage ignore next */
    if (!this.fEntityScanner$$XMLScanner!.skipChar(63)) { this.reportFatalError("XMLDeclUnterminated", null); }
    if (!this.fEntityScanner$$XMLScanner!.skipChar(62)) {
      this.reportFatalError("XMLDeclUnterminated", null);
    }
    aset(stringArray, 0, string);
    aset(stringArray, 1, string2);
    aset(stringArray, 2, string3);
  }

  // @port java:org.apache.xerces.impl.XMLScanner#scanPseudoAttribute(ZLorg/apache/xerces/xni/XMLString;)Ljava/lang/String;
  scanPseudoAttribute(bl: boolean, xMLString: XMLString | null): string | null {
    const string = deref(this.fEntityScanner$$XMLScanner).scanName();
    if (string === null) {
      this.reportFatalError("PseudoAttrNameExpected", null);
    }
    this.fEntityScanner$$XMLScanner!.skipSpaces();
    if (!this.fEntityScanner$$XMLScanner!.skipChar(61)) {
      this.reportFatalError(bl ? "EqRequiredInTextDecl" : "EqRequiredInXMLDecl", [string]);
    }
    this.fEntityScanner$$XMLScanner!.skipSpaces();
    const n = this.fEntityScanner$$XMLScanner!.peekChar();
    if (n !== 39 && n !== 34) {
      this.reportFatalError(bl ? "QuoteRequiredInTextDecl" : "QuoteRequiredInXMLDecl", [string]);
    }
    this.fEntityScanner$$XMLScanner!.scanChar();
    let n2 = this.fEntityScanner$$XMLScanner!.scanLiteral(n, xMLString);
    if (n2 !== n) {
      deref(this.fStringBuffer2$$XMLScanner).clear();
      do {
        this.fStringBuffer2$$XMLScanner!.append$O(xMLString);
        if (n2 !== -1) {
          if (n2 === 38 || n2 === 37 || n2 === 60 || n2 === 93) {
            this.fStringBuffer2$$XMLScanner!.append$C(this.fEntityScanner$$XMLScanner!.scanChar() & 0xffff);
          } else if (XMLChar.isHighSurrogate(n2)) {
            this.scanSurrogates(this.fStringBuffer2$$XMLScanner);
          } else if (XMLChar.isInvalid(n2)) {
            const string2 = bl ? "InvalidCharInTextDecl" : "InvalidCharInXMLDecl";
            this.reportFatalError(string2, [javaIntegerToString(n2, 16)]);
            this.fEntityScanner$$XMLScanner!.scanChar();
          }
        }
        n2 = this.fEntityScanner$$XMLScanner!.scanLiteral(n, xMLString);
      } while (n2 !== n);
      this.fStringBuffer2$$XMLScanner!.append$O(xMLString);
      deref(xMLString).setValues$O(this.fStringBuffer2$$XMLScanner);
    }
    // scanLiteral(n) has just given n, the character at the position (n is never a line end, which skipSpaces took
    // before peekChar read n).
    // Dead in the original: skipChar(n) takes that n.
    /* node:coverage ignore next */
    if (!this.fEntityScanner$$XMLScanner!.skipChar(n)) { this.reportFatalError(bl ? "CloseQuoteMissingInTextDecl" : "CloseQuoteMissingInXMLDecl", [string]); }
    return string;
  }

  // @port java:org.apache.xerces.impl.XMLScanner#scanPI()V
  scanPI(): void {
    this.fReportEntity = false;
    const string = deref(this.fEntityScanner$$XMLScanner).scanName();
    if (string === null) {
      this.reportFatalError("PITargetRequired", null);
    }
    this.scanPIData(string, this.fString$$XMLScanner);
    this.fReportEntity = true;
  }

  // @port java:org.apache.xerces.impl.XMLScanner#scanPIData(Ljava/lang/String;Lorg/apache/xerces/xni/XMLString;)V
  protected scanPIData(string: string | null, xMLString: XMLString | null): void {
    if (deref(string).length === 3) {
      const c = javaCharToLowerCase(string!.charCodeAt(0));
      const c2 = javaCharToLowerCase(string!.charCodeAt(1));
      const c3 = javaCharToLowerCase(string!.charCodeAt(2));
      if (c === 120 && c2 === 109 && c3 === 108) {
        this.reportFatalError("ReservedPITarget", null);
      }
    }
    if (!deref(this.fEntityScanner$$XMLScanner).skipSpaces()) {
      if (this.fEntityScanner$$XMLScanner!.skipString("?>")) {
        deref(xMLString).clear();
        return;
      }
      this.reportFatalError("SpaceRequiredInPI", null);
    }
    if (this.fEntityScanner$$XMLScanner!.scanData("?>", xMLString)) {
      deref(this.fStringBuffer$$XMLScanner).clear();
      do {
        this.fStringBuffer$$XMLScanner!.append$O(xMLString);
        const n = this.fEntityScanner$$XMLScanner!.peekChar();
        if (n !== -1) {
          if (XMLChar.isHighSurrogate(n)) {
            this.scanSurrogates(this.fStringBuffer$$XMLScanner);
          } else if (XMLChar.isInvalid(n)) {
            this.reportFatalError("InvalidCharInPI", [(n >>> 0).toString(16)]);
            this.fEntityScanner$$XMLScanner!.scanChar();
          }
        }
      } while (this.fEntityScanner$$XMLScanner!.scanData("?>", xMLString));
      this.fStringBuffer$$XMLScanner!.append$O(xMLString);
      deref(xMLString).setValues$O(this.fStringBuffer$$XMLScanner);
    }
  }

  // @port java:org.apache.xerces.impl.XMLScanner#scanComment(Lorg/apache/xerces/util/XMLStringBuffer;)V
  protected scanComment$O(xMLStringBuffer: XMLStringBuffer | null): void {
    deref(xMLStringBuffer).clear();
    while (deref(this.fEntityScanner$$XMLScanner).scanData("--", this.fString$$XMLScanner)) {
      xMLStringBuffer!.append$O(this.fString$$XMLScanner);
      const n = this.fEntityScanner$$XMLScanner!.peekChar();
      if (n !== -1) {
        if (XMLChar.isHighSurrogate(n)) {
          this.scanSurrogates(xMLStringBuffer);
        }
        if (XMLChar.isInvalid(n)) {
          this.reportFatalError("InvalidCharInComment", [(n >>> 0).toString(16)]);
          this.fEntityScanner$$XMLScanner!.scanChar();
        }
      }
    }
    xMLStringBuffer!.append$O(this.fString$$XMLScanner);
    if (!this.fEntityScanner$$XMLScanner!.skipChar(62)) {
      this.reportFatalError("DashDashInComment", null);
    }
  }

  // @port java:org.apache.xerces.impl.XMLScanner#scanAttributeValue(Lorg/apache/xerces/xni/XMLString;Lorg/apache/xerces/xni/XMLString;Ljava/lang/String;Lorg/apache/xerces/xni/XMLAttributes;IZ)V
  protected scanAttributeValue(xMLString: XMLString | null, xMLString2: XMLString | null, string: string | null, _xMLAttributes: XMLAttributes | null, _n: number, bl: boolean): void {
    const n2 = deref(this.fEntityScanner$$XMLScanner).peekChar();
    if (n2 !== 39 && n2 !== 34) {
      this.reportFatalError("OpenQuoteExpected", [string]);
    }
    this.fEntityScanner$$XMLScanner!.scanChar();
    const n3 = this.fEntityDepth;
    let n4 = this.fEntityScanner$$XMLScanner!.scanLiteral(n2, xMLString);
    deref(this.fStringBuffer2$$XMLScanner).clear();
    this.fStringBuffer2$$XMLScanner!.append$O(xMLString);
    this.normalizeWhitespace$O(xMLString);
    if (n4 !== n2) {
      this.fScanningAttribute = true;
      deref(this.fStringBuffer$$XMLScanner).clear();
      do {
        this.fStringBuffer$$XMLScanner!.append$O(xMLString);
        if (n4 === 38) {
          this.fEntityScanner$$XMLScanner!.skipChar(38);
          if (n3 === this.fEntityDepth) {
            this.fStringBuffer2$$XMLScanner!.append$C(38);
          }
          if (this.fEntityScanner$$XMLScanner!.skipChar(35)) {
            if (n3 === this.fEntityDepth) {
              this.fStringBuffer2$$XMLScanner!.append$C(35);
            }
            const n5 = this.scanCharReferenceValue(this.fStringBuffer$$XMLScanner, this.fStringBuffer2$$XMLScanner);
            if (n5 !== -1) {
              // The original's empty if.
            }
          } else {
            const string2 = this.fEntityScanner$$XMLScanner!.scanName();
            if (string2 === null) {
              this.reportFatalError("NameRequiredInReference", null);
            } else if (n3 === this.fEntityDepth) {
              this.fStringBuffer2$$XMLScanner!.append$S(string2);
            }
            if (!this.fEntityScanner$$XMLScanner!.skipChar(59)) {
              this.reportFatalError("SemicolonRequiredInReference", [string2]);
            } else if (n3 === this.fEntityDepth) {
              this.fStringBuffer2$$XMLScanner!.append$C(59);
            }
            if (string2 === XMLScanner.fAmpSymbol) {
              this.fStringBuffer$$XMLScanner!.append$C(38);
            } else if (string2 === XMLScanner.fAposSymbol) {
              this.fStringBuffer$$XMLScanner!.append$C(39);
            } else if (string2 === XMLScanner.fLtSymbol) {
              this.fStringBuffer$$XMLScanner!.append$C(60);
            } else if (string2 === XMLScanner.fGtSymbol) {
              this.fStringBuffer$$XMLScanner!.append$C(62);
            } else if (string2 === XMLScanner.fQuotSymbol) {
              this.fStringBuffer$$XMLScanner!.append$C(34);
            } else if (deref(this.fEntityManager$$XMLScanner).isExternalEntity(string2)) {
              this.reportFatalError("ReferenceToExternalEntity", [string2]);
            } else {
              if (!this.fEntityManager$$XMLScanner!.isDeclaredEntity(string2)) {
                if (bl) {
                  if (this.fValidation$$XMLScanner) {
                    deref(this.fErrorReporter$$XMLScanner).reportError$SSAOH("http://www.w3.org/TR/1998/REC-xml-19980210", "EntityNotDeclared", [string2], 1);
                  }
                } else {
                  this.reportFatalError("EntityNotDeclared", [string2]);
                }
              }
              this.fEntityManager$$XMLScanner!.startEntity$SZ(string2, true);
            }
          }
        } else if (n4 === 60) {
          this.reportFatalError("LessthanInAttValue", [null, string]);
          this.fEntityScanner$$XMLScanner!.scanChar();
          if (n3 === this.fEntityDepth) {
            this.fStringBuffer2$$XMLScanner!.append$C(n4 & 0xffff);
          }
        } else if (n4 === 37 || n4 === 93) {
          this.fEntityScanner$$XMLScanner!.scanChar();
          this.fStringBuffer$$XMLScanner!.append$C(n4 & 0xffff);
          if (n3 === this.fEntityDepth) {
            this.fStringBuffer2$$XMLScanner!.append$C(n4 & 0xffff);
          }
        } else if (n4 === 10 || n4 === 13) {
          this.fEntityScanner$$XMLScanner!.scanChar();
          this.fStringBuffer$$XMLScanner!.append$C(32);
          if (n3 === this.fEntityDepth) {
            this.fStringBuffer2$$XMLScanner!.append$C(10);
          }
        } else if (n4 !== -1 && XMLChar.isHighSurrogate(n4)) {
          if (this.scanSurrogates(this.fStringBuffer3$$XMLScanner)) {
            this.fStringBuffer$$XMLScanner!.append$O(this.fStringBuffer3$$XMLScanner);
            if (n3 === this.fEntityDepth) {
              this.fStringBuffer2$$XMLScanner!.append$O(this.fStringBuffer3$$XMLScanner);
            }
          }
        } else if (n4 !== -1 && XMLChar.isInvalid(n4)) {
          this.reportFatalError("InvalidCharInAttValue", [javaIntegerToString(n4, 16)]);
          this.fEntityScanner$$XMLScanner!.scanChar();
          if (n3 === this.fEntityDepth) {
            this.fStringBuffer2$$XMLScanner!.append$C(n4 & 0xffff);
          }
        }
        n4 = this.fEntityScanner$$XMLScanner!.scanLiteral(n2, xMLString);
        if (n3 === this.fEntityDepth) {
          this.fStringBuffer2$$XMLScanner!.append$O(xMLString);
        }
        this.normalizeWhitespace$O(xMLString);
      } while (n4 !== n2 || n3 !== this.fEntityDepth);
      this.fStringBuffer$$XMLScanner!.append$O(xMLString);
      deref(xMLString).setValues$O(this.fStringBuffer$$XMLScanner);
      this.fScanningAttribute = false;
    }
    deref(xMLString2).setValues$O(this.fStringBuffer2$$XMLScanner);
    const n6 = this.fEntityScanner$$XMLScanner!.scanChar();
    // The loop above ends only when scanLiteral(n2) has given n2, the character at the position (n2 is never a line
    // end, which skipSpaces took before peekChar read n2).
    // Dead in the original: scanChar gives that n2.
    /* node:coverage ignore next */
    if (n6 !== n2) { this.reportFatalError("CloseQuoteExpected", [string]); }
  }

  // @port java:org.apache.xerces.impl.XMLScanner#scanExternalID([Ljava/lang/String;Z)V
  protected scanExternalID(stringArray: (string | null)[] | null, bl: boolean): void {
    let string: string | null = null;
    let string2: string | null = null;
    if (deref(this.fEntityScanner$$XMLScanner).skipString("PUBLIC")) {
      if (!this.fEntityScanner$$XMLScanner!.skipSpaces()) {
        this.reportFatalError("SpaceRequiredAfterPUBLIC", null);
      }
      this.scanPubidLiteral(this.fString$$XMLScanner);
      string2 = deref(this.fString$$XMLScanner).toString();
      if (!this.fEntityScanner$$XMLScanner!.skipSpaces() && !bl) {
        this.reportFatalError("SpaceRequiredBetweenPublicAndSystem", null);
      }
    }
    if (string2 !== null || this.fEntityScanner$$XMLScanner!.skipString("SYSTEM")) {
      if (string2 === null && !this.fEntityScanner$$XMLScanner!.skipSpaces()) {
        this.reportFatalError("SpaceRequiredAfterSYSTEM", null);
      }
      const n = this.fEntityScanner$$XMLScanner!.peekChar();
      if (n !== 39 && n !== 34) {
        if (string2 !== null && bl) {
          aset(stringArray, 0, null);
          aset(stringArray, 1, string2);
          return;
        }
        this.reportFatalError("QuoteRequiredInSystemID", null);
      }
      this.fEntityScanner$$XMLScanner!.scanChar();
      let xMLString: XMLString | null = this.fString$$XMLScanner;
      if (this.fEntityScanner$$XMLScanner!.scanLiteral(n, xMLString) !== n) {
        deref(this.fStringBuffer$$XMLScanner).clear();
        do {
          this.fStringBuffer$$XMLScanner!.append$O(xMLString);
          const n2 = this.fEntityScanner$$XMLScanner!.peekChar();
          if (XMLChar.isMarkup(n2) || n2 === 93) {
            this.fStringBuffer$$XMLScanner!.append$C(this.fEntityScanner$$XMLScanner!.scanChar() & 0xffff);
          }
        } while (this.fEntityScanner$$XMLScanner!.scanLiteral(n, xMLString) !== n);
        this.fStringBuffer$$XMLScanner!.append$O(xMLString);
        xMLString = this.fStringBuffer$$XMLScanner;
      }
      string = deref(xMLString).toString();
      // Dead in the original: scanLiteral(n) has just given n, the character at the position, so skipChar(n) takes it.
      /* node:coverage ignore next */
      if (!this.fEntityScanner$$XMLScanner!.skipChar(n)) { this.reportFatalError("SystemIDUnterminated", null); }
    }
    aset(stringArray, 0, string);
    aset(stringArray, 1, string2);
  }

  // @port java:org.apache.xerces.impl.XMLScanner#scanPubidLiteral(Lorg/apache/xerces/xni/XMLString;)Z
  protected scanPubidLiteral(xMLString: XMLString | null): boolean {
    const n = deref(this.fEntityScanner$$XMLScanner).scanChar();
    if (n !== 39 && n !== 34) {
      this.reportFatalError("QuoteRequiredInPublicID", null);
      return false;
    } else {
      deref(this.fStringBuffer$$XMLScanner).clear();
      let bl = true;
      let bl2 = true;
      while (true) {
        const n2 = this.fEntityScanner$$XMLScanner!.scanChar();
        if (n2 !== 32 && n2 !== 10 && n2 !== 13) {
          if (n2 === n) {
            if (bl) {
              this.fStringBuffer$$XMLScanner!.length--;
            }
            deref(xMLString).setValues$O(this.fStringBuffer$$XMLScanner);
            return bl2;
          }
          if (XMLChar.isPubid(n2)) {
            this.fStringBuffer$$XMLScanner!.append$C(n2 & 0xffff);
            bl = false;
          } else {
            // scanChar gives a character of the entity's buffer (0 to 0xFFFF) and throws EOFException at the end of
            // the document.
            // Dead in the original: scanChar never gives -1.
            /* node:coverage ignore next */
            if (n2 === -1) { this.reportFatalError("PublicIDUnterminated", null); return false; }
            bl2 = false;
            this.reportFatalError("InvalidCharInPublicID", [(n2 >>> 0).toString(16)]);
          }
        } else if (!bl) {
          this.fStringBuffer$$XMLScanner!.append$C(32);
          bl = true;
        }
      }
    }
  }

  // @port java:org.apache.xerces.impl.XMLScanner#normalizeWhitespace(Lorg/apache/xerces/xni/XMLString;)V
  protected normalizeWhitespace$O(xMLString: XMLString | null): void {
    const n = deref(xMLString).offset + xMLString!.length;
    for (let i = xMLString!.offset; i < n; i++) {
      const c = readChar(xMLString!.ch, i);
      if (XMLChar.isSpace(c)) {
        writeChar(xMLString!.ch, i, 32);
      }
    }
  }

  // @port java:org.apache.xerces.impl.XMLScanner#startEntity(Ljava/lang/String;Lorg/apache/xerces/xni/XMLResourceIdentifier;Ljava/lang/String;)V
  startEntity$SOS(_string: string | null, _xMLResourceIdentifier: XMLResourceIdentifier | null, _string2: string | null): void {
    this.fEntityDepth++;
  }

  // @port java:org.apache.xerces.impl.XMLScanner#endEntity(Ljava/lang/String;)V
  endEntity$S(_string: string | null): void {
    this.fEntityDepth--;
  }

  // @port java:org.apache.xerces.impl.XMLScanner#scanCharReferenceValue(Lorg/apache/xerces/util/XMLStringBuffer;Lorg/apache/xerces/util/XMLStringBuffer;)I
  protected scanCharReferenceValue(xMLStringBuffer: XMLStringBuffer | null, xMLStringBuffer2: XMLStringBuffer | null): number {
    let bl = false;
    if (deref(this.fEntityScanner$$XMLScanner).skipChar(120)) {
      if (xMLStringBuffer2 !== null) {
        xMLStringBuffer2.append$C(120);
      }
      bl = true;
      deref(this.fStringBuffer3$$XMLScanner).clear();
      let bl2 = true;
      do {
        const n = this.fEntityScanner$$XMLScanner!.peekChar();
        bl2 = (n >= 48 && n <= 57) || (n >= 97 && n <= 102) || (n >= 65 && n <= 70);
        if (bl2) {
          if (xMLStringBuffer2 !== null) {
            xMLStringBuffer2.append$C(n & 0xffff);
          }
          this.fEntityScanner$$XMLScanner!.scanChar();
          this.fStringBuffer3$$XMLScanner!.append$C(n & 0xffff);
        }
      } while (bl2);
    } else {
      deref(this.fStringBuffer3$$XMLScanner).clear();
      let bl3 = true;
      do {
        const n = this.fEntityScanner$$XMLScanner!.peekChar();
        bl3 = n >= 48 && n <= 57;
        if (bl3) {
          if (xMLStringBuffer2 !== null) {
            xMLStringBuffer2.append$C(n & 0xffff);
          }
          this.fEntityScanner$$XMLScanner!.scanChar();
          this.fStringBuffer3$$XMLScanner!.append$C(n & 0xffff);
        }
      } while (bl3);
    }
    if (!this.fEntityScanner$$XMLScanner!.skipChar(59)) {
      this.reportFatalError("SemicolonRequiredInCharRef", null);
    }
    if (xMLStringBuffer2 !== null) {
      xMLStringBuffer2.append$C(59);
    }
    let n2 = -1;
    try {
      n2 = parseJavaIntRadix(this.fStringBuffer3$$XMLScanner!.toString(), bl ? 16 : 10);
    } catch (e) {
      caught(e, "NumberFormatException");
    }
    if (!XMLChar.isValid(n2)) {
      this.reportFatalError("InvalidCharRef", [javaIntegerToString(n2, 16)]);
    }
    if (!XMLChar.isSupplemental(n2)) {
      deref(xMLStringBuffer).append$C(n2 & 0xffff);
    } else {
      deref(xMLStringBuffer).append$C(XMLChar.highSurrogate(n2));
      xMLStringBuffer!.append$C(XMLChar.lowSurrogate(n2));
    }
    if (this.fNotifyCharRefs && n2 !== -1) {
      const string = "#" + (bl ? "x" : "") + this.fStringBuffer3$$XMLScanner!.toString();
      if (!this.fScanningAttribute) {
        this.fCharRefLiteral = string;
      }
    }
    return n2;
  }

  // @port java:org.apache.xerces.impl.XMLScanner#scanSurrogates(Lorg/apache/xerces/util/XMLStringBuffer;)Z
  scanSurrogates(xMLStringBuffer: XMLStringBuffer | null): boolean {
    const n = deref(this.fEntityScanner$$XMLScanner).scanChar();
    const n2 = this.fEntityScanner$$XMLScanner!.peekChar();
    if (!XMLChar.isLowSurrogate(n2)) {
      this.reportFatalError("InvalidCharInContent", [javaIntegerToString(n, 16)]);
      return false;
    } else {
      this.fEntityScanner$$XMLScanner!.scanChar();
      const n3 = XMLChar.supplemental(n & 0xffff, n2 & 0xffff);
      // Every caller scans a high surrogate here, and supplemental(high, low) is between 0x10000 and 0x10FFFF.
      // Dead in the original: isValid accepts every such value.
      /* node:coverage ignore next */
      if (!XMLChar.isValid(n3)) { this.reportFatalError("InvalidCharInContent", [javaIntegerToString(n3, 16)]); return false; }
      deref(xMLStringBuffer).append$C(n & 0xffff);
      xMLStringBuffer!.append$C(n2 & 0xffff);
      return true;
    }
  }

  // @port java:org.apache.xerces.impl.XMLScanner#reportFatalError(Ljava/lang/String;[Ljava/lang/Object;)V
  reportFatalError(string: string | null, objectArray: readonly unknown[] | null): void {
    deref(this.fErrorReporter$$XMLScanner).reportError$SSAOH("http://www.w3.org/TR/1998/REC-xml-19980210", string, objectArray, 2);
  }

  // @port java:org.apache.xerces.impl.XMLScanner#init()V
  private init$$XMLScanner(): void {
    this.fEntityScanner$$XMLScanner = deref(this.fEntityManager$$XMLScanner).getEntityScanner();
    this.fEntityDepth = 0;
    this.fReportEntity = true;
    deref(this.fResourceIdentifier$$XMLScanner).clear();
  }

  abstract getRecognizedProperties(): string[] | null;
  abstract getRecognizedFeatures(): string[] | null;
}

registerClass(XMLScanner);
