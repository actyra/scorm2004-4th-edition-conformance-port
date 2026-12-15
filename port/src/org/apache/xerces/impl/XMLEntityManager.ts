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
// Translated from port/decompiled/cfr/xercesImpl/org/apache/xerces/impl/XMLEntityManager.java, but for
// EntityScanner, which follows port/decompiled/vineflower whole (its own comment says why), and one
// arm of expandSystemId, which follows port/decompiled/vineflower too: CFR drops the else after the test of a base
// id holding ':', so that both of its URIs are built and the second kept; the bytecode, Vineflower and the
// recorded results (a base "C:\base\doc.xml" gives "file:///C:/base/a.xml") have the else.
//
// @port java:org.apache.xerces.impl.XMLEntityManager
//
// The manager with every slice member (ledger/xerces-slice.json), and its nested classes Entity, ExternalEntity,
// InternalEntity, ScannedEntity and RewindableInputStream whole. RewindableInputStream's available() is in the
// slice since #114: an InputStreamReader asks its stream available() (scripts/xerces-slice.ts CALLBACKS), and
// createReader gives one the RewindableInputStream startEntity made. EntityScanner is whole since #115.
//
// isStandalone() and print() are not in the slice. The DEBUG_* booleans, the DEFAULT_* sizes and the feature
// and property names are compile-time constants, which javac inlines, so they are not members the slice reaches.
//
// Bugs kept (the first pinned version keeps the original's): startEntity(String, boolean) with nothing current
// reads the name of a null entity (NullPointerException) once the entity is found and not skipped; endEntity()
// with a handler and nothing current does the same; startEntity of an input source with no stream and no system
// ID asks new URL(null) (MalformedURLException).
//
// Entity names are compared by reference (startEntity's recursion check): every name the SAX parse passes is
// an interned constant or a SymbolTable symbol (ledger/xerces-identity.json), so === on content agrees with
// Java's ==. A replay scenario passes names that must be one object as {"intern": "<text>"} (call-oracle.js).
import { registerClass } from "../../../../java/classes.ts";
import { arraycopyBytes, javaInputStreamAvailable, javaInputStreamSkip, JavaFile, JavaReader, type JavaInputStream } from "../../../../java/io.ts";
import { JavaHashtable, type Enumeration } from "../../../../java/Hashtable.ts";
import { JavaInputStreamReader } from "../../../../java/InputStreamReader.ts";
import { JavaLocale } from "../../../../java/Locale.ts";
import { JavaStringReader } from "../../../../java/StringReader.ts";
import { JavaURL } from "../../../../java/URL.ts";
import { javaCharToUpperCase, javaToUpperCaseLocale } from "../../../../java/casing.ts";
import { arraycopyChars, charCode, newChars, readChar, writeChar } from "../../../../java/chars.ts";
import { System } from "../../../../java/system.ts";
import { JavaStack, JavaVector, aset, at, caught, deref, javaCharAt, javaCheckCast, javaPrimitiveArrayStringValueOf, javaReplaceChar, javaStringValueOf, javaSubstring, throwJava } from "../../../../java/runtime.ts";
import { ASCIIReader } from "./io/ASCIIReader.ts";
import { UCSReader } from "./io/UCSReader.ts";
import { UTF8Reader } from "./io/UTF8Reader.ts";
import { ValidationManager } from "./validation/ValidationManager.ts";
import type { XMLEntityHandler } from "./XMLEntityHandler.ts";
import { XMLEntityScanner } from "./XMLEntityScanner.ts";
import { XMLErrorReporter } from "./XMLErrorReporter.ts";
import { EncodingMap } from "../util/EncodingMap.ts";
import { SymbolTable } from "../util/SymbolTable.ts";
import { URI } from "../util/URI.ts";
import { XMLChar } from "../util/XMLChar.ts";
import { XMLResourceIdentifierImpl } from "../util/XMLResourceIdentifierImpl.ts";
import type { QName } from "../xni/QName.ts";
import type { XMLResourceIdentifier } from "../xni/XMLResourceIdentifier.ts";
import type { XMLString } from "../xni/XMLString.ts";
import type { XMLComponent } from "../xni/parser/XMLComponent.ts";
import type { XMLComponentManager } from "../xni/parser/XMLComponentManager.ts";
import type { XMLEntityResolver } from "../xni/parser/XMLEntityResolver.ts";
import { XMLInputSource } from "../xni/parser/XMLInputSource.ts";

/** o instanceof XMLEntityResolver, by the interface's marker. */
export const isXMLEntityResolver = (o: unknown): o is XMLEntityResolver => (o as Partial<XMLEntityResolver>).$xmlEntityResolver === true;
const isSymbolTable = (o: unknown): o is SymbolTable => o instanceof SymbolTable;
const isXMLErrorReporter = (o: unknown): o is XMLErrorReporter => o instanceof XMLErrorReporter;
const isValidationManager = (o: unknown): o is ValidationManager => o instanceof ValidationManager;
/** A boxed Integer is the number itself in the port (ledger/jdk-shims.json, Integer.intValue). */
const isInteger = (o: unknown): o is number => typeof o === "number";

export class XMLEntityManager implements XMLComponent, XMLEntityResolver {
  static readonly $javaName: string = "org.apache.xerces.impl.XMLEntityManager";
  readonly $xmlComponent = true as const;
  readonly $xmlEntityResolver = true as const;

  // @port java:org.apache.xerces.impl.XMLEntityManager#RECOGNIZED_FEATURES:[Ljava/lang/String;
  private static RECOGNIZED_FEATURES: string[] | null = null;
  // @port java:org.apache.xerces.impl.XMLEntityManager#RECOGNIZED_PROPERTIES:[Ljava/lang/String;
  private static RECOGNIZED_PROPERTIES: string[] | null = null;
  // @port java:org.apache.xerces.impl.XMLEntityManager#XMLEntity:Ljava/lang/String;
  private static XMLEntity: string | null = null;
  // @port java:org.apache.xerces.impl.XMLEntityManager#DTDEntity:Ljava/lang/String;
  private static DTDEntity: string | null = null;

  // @port java:org.apache.xerces.impl.XMLEntityManager#fValidation:Z
  protected fValidation$$XMLEntityManager: boolean = false;
  // @port java:org.apache.xerces.impl.XMLEntityManager#fExternalGeneralEntities:Z
  protected fExternalGeneralEntities: boolean = false;
  // @port java:org.apache.xerces.impl.XMLEntityManager#fExternalParameterEntities:Z
  protected fExternalParameterEntities: boolean = false;
  // @port java:org.apache.xerces.impl.XMLEntityManager#fAllowJavaEncodings:Z
  protected fAllowJavaEncodings: boolean = false;
  // @port java:org.apache.xerces.impl.XMLEntityManager#fWarnDuplicateEntityDef:Z
  protected fWarnDuplicateEntityDef: boolean = false;
  // @port java:org.apache.xerces.impl.XMLEntityManager#fSymbolTable:Lorg/apache/xerces/util/SymbolTable;
  // Not protected in the port: the inner EntityScanner reads it.
  fSymbolTable$$XMLEntityManager: SymbolTable | null = null;
  // @port java:org.apache.xerces.impl.XMLEntityManager#fErrorReporter:Lorg/apache/xerces/impl/XMLErrorReporter;
  protected fErrorReporter$$XMLEntityManager: XMLErrorReporter | null = null;
  // @port java:org.apache.xerces.impl.XMLEntityManager#fEntityResolver:Lorg/apache/xerces/xni/parser/XMLEntityResolver;
  protected fEntityResolver$$XMLEntityManager: XMLEntityResolver | null = null;
  // @port java:org.apache.xerces.impl.XMLEntityManager#fValidationManager:Lorg/apache/xerces/impl/validation/ValidationManager;
  protected fValidationManager$$XMLEntityManager: ValidationManager | null = null;
  // @port java:org.apache.xerces.impl.XMLEntityManager#fBufferSize:I
  // Not protected in the port: the inner ScannedEntity and EntityScanner read it, as Java's inner classes read the
  // outer's fields.
  fBufferSize: number = 0;
  // @port java:org.apache.xerces.impl.XMLEntityManager#fStandalone:Z
  protected fStandalone$$XMLEntityManager: boolean = false;
  // @port java:org.apache.xerces.impl.XMLEntityManager#fEntityHandler:Lorg/apache/xerces/impl/XMLEntityHandler;
  protected fEntityHandler: XMLEntityHandler | null = null;
  // @port java:org.apache.xerces.impl.XMLEntityManager#fEntityScanner:Lorg/apache/xerces/impl/XMLEntityScanner;
  protected fEntityScanner$$XMLEntityManager: XMLEntityScanner | null = null;
  // @port java:org.apache.xerces.impl.XMLEntityManager#fEntities:Ljava/util/Hashtable;
  protected fEntities: JavaHashtable<unknown, unknown> | null = null;
  // @port java:org.apache.xerces.impl.XMLEntityManager#fEntityStack:Ljava/util/Stack;
  // Not protected in the port: the inner EntityScanner reads it.
  fEntityStack$$XMLEntityManager: JavaStack<unknown> | null = null;
  // @port java:org.apache.xerces.impl.XMLEntityManager#fCurrentEntity:Lorg/apache/xerces/impl/XMLEntityManager$ScannedEntity;
  // Not protected in the port: the inner RewindableInputStream and EntityScanner read it.
  fCurrentEntity: XMLEntityManager$ScannedEntity | null = null;
  // @port java:org.apache.xerces.impl.XMLEntityManager#fDeclaredEntities:Ljava/util/Hashtable;
  protected fDeclaredEntities: JavaHashtable<unknown, unknown> | null = null;
  // @port java:org.apache.xerces.impl.XMLEntityManager#fResourceIdentifier:Lorg/apache/xerces/util/XMLResourceIdentifierImpl;
  private fResourceIdentifier$$XMLEntityManager: XMLResourceIdentifierImpl | null = null;
  // @port java:org.apache.xerces.impl.XMLEntityManager#fOwnReaders:Ljava/util/Vector;
  protected fOwnReaders: JavaVector<unknown> | null = null;

  // @port java:org.apache.xerces.impl.XMLEntityManager#<clinit>()V
  static $clinit(): void {
    XMLEntityManager.RECOGNIZED_FEATURES = ["http://xml.org/sax/features/validation", "http://xml.org/sax/features/external-general-entities", "http://xml.org/sax/features/external-parameter-entities", "http://apache.org/xml/features/allow-java-encodings", "http://apache.org/xml/features/warn-on-duplicate-entitydef"];
    XMLEntityManager.RECOGNIZED_PROPERTIES = ["http://apache.org/xml/properties/internal/symbol-table", "http://apache.org/xml/properties/internal/error-reporter", "http://apache.org/xml/properties/internal/entity-resolver", "http://apache.org/xml/properties/internal/validation-manager", "http://apache.org/xml/properties/input-buffer-size"];
    // "...".intern(): a string has no identity in the port (ledger/jdk-shims.json, String.intern).
    XMLEntityManager.XMLEntity = "[xml]";
    XMLEntityManager.DTDEntity = "[dtd]";
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager#<init>()V
  protected init$(): void {
    this.init$O(null);
  }
  static new$(): XMLEntityManager {
    const o = new XMLEntityManager();
    o.init$();
    return o;
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager#<init>(Lorg/apache/xerces/impl/XMLEntityManager;)V
  protected init$O(xMLEntityManager: XMLEntityManager | null): void {
    // super(): java.lang.Object; then the field initializers.
    this.fBufferSize = 2048;
    this.fEntities = new JavaHashtable();
    this.fEntityStack$$XMLEntityManager = new JavaStack();
    this.fResourceIdentifier$$XMLEntityManager = XMLResourceIdentifierImpl.new$();
    this.fOwnReaders = new JavaVector();
    this.fEntityScanner$$XMLEntityManager = this.createEntityScanner();
    this.fDeclaredEntities = xMLEntityManager !== null ? xMLEntityManager.getDeclaredEntities() : null;
  }
  static new$O(xMLEntityManager: XMLEntityManager | null): XMLEntityManager {
    const o = new XMLEntityManager();
    o.init$O(xMLEntityManager);
    return o;
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager#setStandalone(Z)V
  setStandalone(bl: boolean): void {
    this.fStandalone$$XMLEntityManager = bl;
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager#setEntityHandler(Lorg/apache/xerces/impl/XMLEntityHandler;)V
  setEntityHandler(xMLEntityHandler: XMLEntityHandler | null): void {
    this.fEntityHandler = xMLEntityHandler;
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager#addInternalEntity(Ljava/lang/String;Ljava/lang/String;)V
  addInternalEntity(string: string | null, string2: string | null): void {
    if (!this.fEntities!.containsKey(string)) {
      const internalEntity = XMLEntityManager$InternalEntity.new$SS(string, string2);
      this.fEntities!.put(string, internalEntity);
    } else if (this.fWarnDuplicateEntityDef) {
      deref(this.fErrorReporter$$XMLEntityManager).reportError$SSAOH("http://www.w3.org/TR/1998/REC-xml-19980210", "MSG_DUPLICATE_ENTITY_DEFINITION", [string], 0);
    }
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager#addExternalEntity(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)V
  addExternalEntity(string: string | null, string2: string | null, string3: string | null, string4: string | null): void {
    if (!this.fEntities!.containsKey(string)) {
      if (string4 === null) {
        const n = this.fEntityStack$$XMLEntityManager!.size();
        if (n === 0 && this.fCurrentEntity !== null && this.fCurrentEntity.entityLocation$$XMLEntityManager$ScannedEntity !== null) {
          string4 = this.fCurrentEntity.entityLocation$$XMLEntityManager$ScannedEntity.getExpandedSystemId();
        }
        let n2 = n - 1;
        while (n2 >= 0) {
          const scannedEntity = deref(javaCheckCast(this.fEntityStack$$XMLEntityManager!.elementAt(n2), isScannedEntity, "org.apache.xerces.impl.XMLEntityManager$ScannedEntity"));
          if (scannedEntity.entityLocation$$XMLEntityManager$ScannedEntity !== null && scannedEntity.entityLocation$$XMLEntityManager$ScannedEntity.getExpandedSystemId() !== null) {
            string4 = scannedEntity.entityLocation$$XMLEntityManager$ScannedEntity.getExpandedSystemId();
            break;
          }
          --n2;
        }
      }
      const externalEntity = XMLEntityManager$ExternalEntity.new$SOS(string, XMLResourceIdentifierImpl.new$SSSS(string2, string3, string4, XMLEntityManager.expandSystemId$SS(string3, string4)), null);
      this.fEntities!.put(string, externalEntity);
    } else if (this.fWarnDuplicateEntityDef) {
      deref(this.fErrorReporter$$XMLEntityManager).reportError$SSAOH("http://www.w3.org/TR/1998/REC-xml-19980210", "MSG_DUPLICATE_ENTITY_DEFINITION", [string], 0);
    }
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager#isExternalEntity(Ljava/lang/String;)Z
  isExternalEntity(string: string | null): boolean {
    const entity = javaCheckCast(this.fEntities!.get(string), isEntity, "org.apache.xerces.impl.XMLEntityManager$Entity");
    if (entity === null) {
      return false;
    }
    return entity.isExternal();
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager#addUnparsedEntity(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)V
  addUnparsedEntity(string: string | null, string2: string | null, string3: string | null, string4: string | null, string5: string | null): void {
    if (!this.fEntities!.containsKey(string)) {
      const externalEntity = XMLEntityManager$ExternalEntity.new$SOS(string, XMLResourceIdentifierImpl.new$SSSS(string2, string3, string4, null), string5);
      this.fEntities!.put(string, externalEntity);
    } else if (this.fWarnDuplicateEntityDef) {
      deref(this.fErrorReporter$$XMLEntityManager).reportError$SSAOH("http://www.w3.org/TR/1998/REC-xml-19980210", "MSG_DUPLICATE_ENTITY_DEFINITION", [string], 0);
    }
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager#isUnparsedEntity(Ljava/lang/String;)Z
  isUnparsedEntity(string: string | null): boolean {
    const entity = javaCheckCast(this.fEntities!.get(string), isEntity, "org.apache.xerces.impl.XMLEntityManager$Entity");
    if (entity === null) {
      return false;
    }
    return entity.isUnparsed();
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager#isDeclaredEntity(Ljava/lang/String;)Z
  isDeclaredEntity(string: string | null): boolean {
    const entity = javaCheckCast(this.fEntities!.get(string), isEntity, "org.apache.xerces.impl.XMLEntityManager$Entity");
    return entity !== null;
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager#resolveEntity(Lorg/apache/xerces/xni/XMLResourceIdentifier;)Lorg/apache/xerces/xni/parser/XMLInputSource;
  resolveEntity(xMLResourceIdentifier: XMLResourceIdentifier | null): XMLInputSource | null {
    let bl: boolean;
    if (xMLResourceIdentifier === null) {
      return null;
    }
    const string = xMLResourceIdentifier.getPublicId();
    const string2 = xMLResourceIdentifier.getLiteralSystemId();
    let string3 = xMLResourceIdentifier.getBaseSystemId();
    let string4 = xMLResourceIdentifier.getExpandedSystemId();
    bl = string4 === null;
    if (string3 === null && this.fCurrentEntity !== null && this.fCurrentEntity.entityLocation$$XMLEntityManager$ScannedEntity !== null && (string3 = this.fCurrentEntity.entityLocation$$XMLEntityManager$ScannedEntity.getExpandedSystemId()) !== null) {
      bl = true;
    }
    if (bl) {
      string4 = XMLEntityManager.expandSystemId$SS(string2, string3);
    }
    let xMLInputSource: XMLInputSource | null = null;
    if (this.fEntityResolver$$XMLEntityManager !== null) {
      let xMLResourceIdentifierImpl: XMLResourceIdentifierImpl | null = null;
      if (xMLResourceIdentifier instanceof XMLResourceIdentifierImpl) {
        xMLResourceIdentifierImpl = xMLResourceIdentifier;
      } else {
        this.fResourceIdentifier$$XMLEntityManager!.clear();
        xMLResourceIdentifierImpl = this.fResourceIdentifier$$XMLEntityManager;
      }
      xMLResourceIdentifierImpl!.setValues$SSSS(string, string2, string3, string4);
      xMLInputSource = this.fEntityResolver$$XMLEntityManager.resolveEntity(xMLResourceIdentifierImpl);
    }
    if (xMLInputSource === null) {
      xMLInputSource = XMLInputSource.new$SSS(string, string2, string3);
    }
    return xMLInputSource;
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager#startEntity(Ljava/lang/String;Z)V
  startEntity$SZ(string: string | null, bl: boolean): void {
    let n: number;
    let n2: number;
    const entity = javaCheckCast(this.fEntities!.get(string), isEntity, "org.apache.xerces.impl.XMLEntityManager$Entity");
    if (entity === null) {
      if (this.fEntityHandler !== null) {
        const string2: string | null = null;
        this.fResourceIdentifier$$XMLEntityManager!.clear();
        this.fEntityHandler.startEntity$SOS(string, this.fResourceIdentifier$$XMLEntityManager, string2);
        this.fEntityHandler.endEntity$S(string);
      }
      return;
    }
    const bl2 = entity.isExternal();
    if (bl2 && (this.fValidationManager$$XMLEntityManager === null || !this.fValidationManager$$XMLEntityManager.isCachedDTD())) {
      n2 = entity.isUnparsed() ? 1 : 0;
      n = deref(string).startsWith("%") ? 1 : 0;
      const bl3 = n === 0;
      if (n2 !== 0 || (bl3 && !this.fExternalGeneralEntities) || (n !== 0 && !this.fExternalParameterEntities)) {
        if (this.fEntityHandler !== null) {
          this.fResourceIdentifier$$XMLEntityManager!.clear();
          const string3: string | null = null;
          const externalEntity = deref(javaCheckCast(entity, isExternalEntity, "org.apache.xerces.impl.XMLEntityManager$ExternalEntity"));
          const string4 = externalEntity.entityLocation$$XMLEntityManager$ExternalEntity !== null ? externalEntity.entityLocation$$XMLEntityManager$ExternalEntity.getLiteralSystemId() : null;
          const string5 = externalEntity.entityLocation$$XMLEntityManager$ExternalEntity !== null ? externalEntity.entityLocation$$XMLEntityManager$ExternalEntity.getBaseSystemId() : null;
          const string6 = XMLEntityManager.expandSystemId$SS(string4, string5);
          this.fResourceIdentifier$$XMLEntityManager!.setValues$SSSS(externalEntity.entityLocation$$XMLEntityManager$ExternalEntity !== null ? externalEntity.entityLocation$$XMLEntityManager$ExternalEntity.getPublicId() : null, string4, string5, string6);
          this.fEntityHandler.startEntity$SOS(string, this.fResourceIdentifier$$XMLEntityManager, string3);
          this.fEntityHandler.endEntity$S(string);
        }
        return;
      }
    }
    n = n2 = this.fEntityStack$$XMLEntityManager!.size();
    while (n >= 0) {
      let entity2: XMLEntityManager$Entity | null = n === n2 ? this.fCurrentEntity : javaCheckCast(this.fEntityStack$$XMLEntityManager!.elementAt(n), isEntity, "org.apache.xerces.impl.XMLEntityManager$Entity");
      // Java's ==: every name compared here is interned (file header).
      if (deref(entity2).name === string) {
        let string7: string | null = string;
        let n3 = n + 1;
        while (n3 < n2) {
          entity2 = javaCheckCast(this.fEntityStack$$XMLEntityManager!.elementAt(n3), isEntity, "org.apache.xerces.impl.XMLEntityManager$Entity");
          string7 = javaStringValueOf(string7) + " -> " + javaStringValueOf(deref(entity2).name);
          ++n3;
        }
        string7 = javaStringValueOf(string7) + " -> " + javaStringValueOf(deref(this.fCurrentEntity).name);
        string7 = string7 + " -> " + javaStringValueOf(string);
        deref(this.fErrorReporter$$XMLEntityManager).reportError$SSAOH("http://www.w3.org/TR/1998/REC-xml-19980210", "RecursiveReference", [string, string7], 2);
        if (this.fEntityHandler !== null) {
          this.fResourceIdentifier$$XMLEntityManager!.clear();
          const string8: string | null = null;
          if (bl2) {
            const externalEntity = deref(javaCheckCast(entity, isExternalEntity, "org.apache.xerces.impl.XMLEntityManager$ExternalEntity"));
            const string9 = externalEntity.entityLocation$$XMLEntityManager$ExternalEntity !== null ? externalEntity.entityLocation$$XMLEntityManager$ExternalEntity.getLiteralSystemId() : null;
            const string10 = externalEntity.entityLocation$$XMLEntityManager$ExternalEntity !== null ? externalEntity.entityLocation$$XMLEntityManager$ExternalEntity.getBaseSystemId() : null;
            const string11 = XMLEntityManager.expandSystemId$SS(string9, string10);
            this.fResourceIdentifier$$XMLEntityManager!.setValues$SSSS(externalEntity.entityLocation$$XMLEntityManager$ExternalEntity !== null ? externalEntity.entityLocation$$XMLEntityManager$ExternalEntity.getPublicId() : null, string9, string10, string11);
          }
          this.fEntityHandler.startEntity$SOS(string, this.fResourceIdentifier$$XMLEntityManager, string8);
          this.fEntityHandler.endEntity$S(string);
        }
        return;
      }
      --n;
    }
    let xMLInputSource: XMLInputSource | null = null;
    if (bl2) {
      const externalEntity = deref(javaCheckCast(entity, isExternalEntity, "org.apache.xerces.impl.XMLEntityManager$ExternalEntity"));
      xMLInputSource = this.resolveEntity(externalEntity.entityLocation$$XMLEntityManager$ExternalEntity);
    } else {
      const internalEntity = deref(javaCheckCast(entity, isInternalEntity, "org.apache.xerces.impl.XMLEntityManager$InternalEntity"));
      const stringReader = JavaStringReader.new$S(internalEntity.text);
      xMLInputSource = XMLInputSource.new$SSSReaderS(null, null, null, stringReader, null);
    }
    this.startEntity$SOZZ(string, xMLInputSource, bl, bl2);
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager#startDocumentEntity(Lorg/apache/xerces/xni/parser/XMLInputSource;)V
  startDocumentEntity(xMLInputSource: XMLInputSource | null): void {
    this.startEntity$SOZZ(XMLEntityManager.XMLEntity, xMLInputSource, false, true);
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager#startDTDEntity(Lorg/apache/xerces/xni/parser/XMLInputSource;)V
  startDTDEntity(xMLInputSource: XMLInputSource | null): void {
    this.startEntity$SOZZ(XMLEntityManager.DTDEntity, xMLInputSource, false, true);
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager#startEntity(Ljava/lang/String;Lorg/apache/xerces/xni/parser/XMLInputSource;ZZ)V
  startEntity$SOZZ(string: string | null, xMLInputSource: XMLInputSource | null, bl: boolean, bl2: boolean): void {
    const string2 = deref(xMLInputSource).getPublicId();
    const string3 = xMLInputSource!.getSystemId();
    let string4 = xMLInputSource!.getBaseSystemId();
    let string5 = xMLInputSource!.getEncoding();
    let bl3: boolean | null = null;
    let inputStream: JavaInputStream | null = null;
    let reader: JavaReader | null = xMLInputSource!.getCharacterStream();
    const string6 = XMLEntityManager.expandSystemId$SS(string3, string4);
    if (string4 === null) {
      string4 = string6;
    }
    if (reader === null) {
      inputStream = xMLInputSource!.getByteStream();
      if (inputStream === null) {
        inputStream = JavaURL.new$S(string6).openStream();
      }
      const rewindable = XMLEntityManager$RewindableInputStream.new$OO(this, inputStream);
      inputStream = rewindable;
      if (string5 === null) {
        const byArray = new Int8Array(4);
        let n = 0;
        while (n < 4) {
          byArray[n] = (inputStream.read() << 24) >> 24;
          ++n;
        }
        if (n === 4) {
          const objectArray = this.getEncodingName(byArray, n)!;
          string5 = objectArray[0] as string | null;
          bl3 = objectArray[1] as boolean | null;
          rewindable.reset();
          if (n > 2 && deref(string5) === "UTF-8") {
            const n2 = byArray[0] & 0xff;
            const n3 = byArray[1] & 0xff;
            const n4 = byArray[2] & 0xff;
            if (n2 === 239 && n3 === 187 && n4 === 191) {
              rewindable.skip(3n);
            }
          }
          reader = this.createReader(inputStream, string5, bl3);
          // The probe loop above always ends with n at 4: read()'s -1 at the end is stored as a byte like any other.
          // Dead in the original: this else, since n is always 4.
          /* node:coverage ignore next */
        } else { reader = this.createReader(inputStream, string5, bl3); }
      } else {
        reader = this.createReader(inputStream, string5, bl3);
      }
    }
    this.fOwnReaders!.addElement(reader);
    if (this.fCurrentEntity !== null) {
      this.fEntityStack$$XMLEntityManager!.push(this.fCurrentEntity);
    }
    this.fCurrentEntity = XMLEntityManager$ScannedEntity.new$OSOOOSZZZ(this, string, XMLResourceIdentifierImpl.new$SSSS(string2, string3, string4, string6), inputStream, reader, string5, bl, false, bl2);
    if (this.fEntityHandler !== null) {
      this.fResourceIdentifier$$XMLEntityManager!.setValues$SSSS(string2, string3, string4, string6);
      this.fEntityHandler.startEntity$SOS(string, this.fResourceIdentifier$$XMLEntityManager, string5);
    }
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager#getEntityScanner()Lorg/apache/xerces/impl/XMLEntityScanner;
  getEntityScanner(): XMLEntityScanner | null {
    return this.fEntityScanner$$XMLEntityManager;
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager#closeReaders()V
  closeReaders(): void {
    let n = this.fOwnReaders!.size() - 1;
    while (n >= 0) {
      try {
        deref(javaCheckCast(this.fOwnReaders!.elementAt(n), isReader, "java.io.Reader")).close();
      } catch ($e) {
        caught($e, "IOException");
      }
      --n;
    }
    this.fOwnReaders!.removeAllElements();
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager#reset(Lorg/apache/xerces/xni/parser/XMLComponentManager;)V
  reset$O(xMLComponentManager: XMLComponentManager | null): void {
    try {
      this.fValidation$$XMLEntityManager = deref(xMLComponentManager).getFeature("http://xml.org/sax/features/validation");
    } catch ($e) {
      caught($e, "XMLConfigurationException");
      this.fValidation$$XMLEntityManager = false;
    }
    try {
      this.fExternalGeneralEntities = xMLComponentManager!.getFeature("http://xml.org/sax/features/external-general-entities");
    } catch ($e) {
      caught($e, "XMLConfigurationException");
      this.fExternalGeneralEntities = true;
    }
    try {
      this.fExternalParameterEntities = xMLComponentManager!.getFeature("http://xml.org/sax/features/external-parameter-entities");
    } catch ($e) {
      caught($e, "XMLConfigurationException");
      this.fExternalParameterEntities = true;
    }
    try {
      this.fAllowJavaEncodings = xMLComponentManager!.getFeature("http://apache.org/xml/features/allow-java-encodings");
    } catch ($e) {
      caught($e, "XMLConfigurationException");
      this.fAllowJavaEncodings = false;
    }
    try {
      this.fWarnDuplicateEntityDef = xMLComponentManager!.getFeature("http://apache.org/xml/features/warn-on-duplicate-entitydef");
    } catch ($e) {
      caught($e, "XMLConfigurationException");
      this.fWarnDuplicateEntityDef = false;
    }
    this.fSymbolTable$$XMLEntityManager = javaCheckCast(xMLComponentManager!.getProperty("http://apache.org/xml/properties/internal/symbol-table"), isSymbolTable, "org.apache.xerces.util.SymbolTable");
    this.fErrorReporter$$XMLEntityManager = javaCheckCast(xMLComponentManager!.getProperty("http://apache.org/xml/properties/internal/error-reporter"), isXMLErrorReporter, "org.apache.xerces.impl.XMLErrorReporter");
    try {
      this.fEntityResolver$$XMLEntityManager = javaCheckCast(xMLComponentManager!.getProperty("http://apache.org/xml/properties/internal/entity-resolver"), isXMLEntityResolver, "org.apache.xerces.xni.parser.XMLEntityResolver");
    } catch ($e) {
      caught($e, "XMLConfigurationException");
      this.fEntityResolver$$XMLEntityManager = null;
    }
    try {
      this.fValidationManager$$XMLEntityManager = javaCheckCast(xMLComponentManager!.getProperty("http://apache.org/xml/properties/internal/validation-manager"), isValidationManager, "org.apache.xerces.impl.validation.ValidationManager");
    } catch ($e) {
      caught($e, "XMLConfigurationException");
      this.fValidationManager$$XMLEntityManager = null;
    }
    this.fStandalone$$XMLEntityManager = false;
    this.fEntities!.clear();
    this.fEntityStack$$XMLEntityManager!.removeAllElements();
    this.fCurrentEntity = null;
    if (this.fDeclaredEntities !== null) {
      const enumeration: Enumeration<unknown> = this.fDeclaredEntities.keys();
      while (enumeration.hasMoreElements()) {
        const k = enumeration.nextElement();
        const v = this.fDeclaredEntities.get(k);
        this.fEntities!.put(k, v);
      }
    }
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager#getRecognizedFeatures()[Ljava/lang/String;
  getRecognizedFeatures(): string[] | null {
    return XMLEntityManager.RECOGNIZED_FEATURES!.slice();
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager#setFeature(Ljava/lang/String;Z)V
  setFeature(string: string | null, bl: boolean): void {
    // CFR's string2, the substring, is read only by this test.
    if (deref(string).startsWith("http://apache.org/xml/features/") && javaSubstring(string!, "http://apache.org/xml/features/".length) === "allow-java-encodings") {
      this.fAllowJavaEncodings = bl;
    }
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager#getRecognizedProperties()[Ljava/lang/String;
  getRecognizedProperties(): string[] | null {
    return XMLEntityManager.RECOGNIZED_PROPERTIES!.slice();
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager#setProperty(Ljava/lang/String;Ljava/lang/Object;)V
  setProperty(string: string | null, object: unknown): void {
    if (deref(string).startsWith("http://apache.org/xml/properties/")) {
      let n: number | null;
      const string2 = javaSubstring(string!, "http://apache.org/xml/properties/".length);
      if (string2 === "internal/symbol-table") {
        this.fSymbolTable$$XMLEntityManager = javaCheckCast(object, isSymbolTable, "org.apache.xerces.util.SymbolTable");
        return;
      }
      if (string2 === "internal/error-reporter") {
        this.fErrorReporter$$XMLEntityManager = javaCheckCast(object, isXMLErrorReporter, "org.apache.xerces.impl.XMLErrorReporter");
        return;
      }
      if (string2 === "internal/entity-resolver") {
        this.fEntityResolver$$XMLEntityManager = javaCheckCast(object, isXMLEntityResolver, "org.apache.xerces.xni.parser.XMLEntityResolver");
        return;
      }
      if (string2 === "input-buffer-size" && (n = javaCheckCast(object, isInteger, "java.lang.Integer")) !== null && n > 0) {
        this.fBufferSize = n;
      }
    }
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager#expandSystemId(Ljava/lang/String;)Ljava/lang/String;
  static expandSystemId$S(string: string | null): string | null {
    return XMLEntityManager.expandSystemId$SS(string, null);
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager#expandSystemId(Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;
  static expandSystemId$SS(string: string | null, string2: string | null): string | null {
    if (string === null || string.length === 0) {
      return string;
    }
    try {
      const object = URI.new$S(string);
      // Dead in the original: the false arm, since a constructor never gives null.
      /* node:coverage ignore next */
      if (object !== null) return string;
    } catch ($e) {
      caught($e, "URI$MalformedURIException");
    }
    const object = XMLEntityManager.fixURI(string);
    let uRI: URI | null = null;
    let uRI2: URI | null = null;
    try {
      if (string2 === null || string2.length === 0 || string2 === string) {
        let string3: string;
        try {
          string3 = XMLEntityManager.fixURI(System.getProperty("user.dir"));
          // Dead in the original: the Test Suite runs with full permissions (design section 9), so reading a property is allowed.
          /* node:coverage ignore next */
        } catch ($e) { caught($e, "SecurityException"); string3 = ""; }
        if (!string3.endsWith("/")) {
          string3 = string3 + "/";
        }
        uRI = URI.new$SSSSS("file", "", string3, null, null);
      } else {
        try {
          uRI = URI.new$S(XMLEntityManager.fixURI(string2));
        } catch ($e) {
          caught($e, "URI$MalformedURIException");
          let string4: string;
          try {
            string4 = XMLEntityManager.fixURI(System.getProperty("user.dir"));
            // Dead in the original: the Test Suite runs with full permissions (design section 9), so reading a property is allowed.
            /* node:coverage ignore next */
          } catch ($e2) { caught($e2, "SecurityException"); string4 = ""; }
          if (string2.indexOf(":") !== -1) {
            uRI = URI.new$SSSSS("file", "", XMLEntityManager.fixURI(string2), null, null);
          } else {
            if (!string4.endsWith("/")) {
              string4 = string4 + "/";
            }
            string4 = string4 + XMLEntityManager.fixURI(string2);
            uRI = URI.new$SSSSS("file", "", string4, null, null);
          }
        }
      }
      uRI2 = URI.new$OS(uRI, object);
    } catch ($e) {
      caught($e, "Exception");
    }
    if (uRI2 === null) {
      return string;
    }
    return uRI2.toString();
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager#endEntity()V
  // Not protected in the port: the inner EntityScanner's load() calls it.
  endEntity$(): void {
    if (this.fEntityHandler !== null) {
      this.fEntityHandler.endEntity$S(deref(this.fCurrentEntity).name);
    }
    this.fCurrentEntity = this.fEntityStack$$XMLEntityManager!.size() > 0 ? javaCheckCast(this.fEntityStack$$XMLEntityManager!.pop(), isScannedEntity, "org.apache.xerces.impl.XMLEntityManager$ScannedEntity") : null;
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager#getEncodingName([BI)[Ljava/lang/Object;
  protected getEncodingName(byArray: Int8Array | null, n: number): unknown[] | null {
    if (n < 2) {
      return ["UTF-8", null];
    }
    const n2 = at(byArray, 0) & 0xff;
    const n3 = at(byArray, 1) & 0xff;
    if (n2 === 254 && n3 === 255) {
      return ["UTF-16BE", true];
    }
    if (n2 === 255 && n3 === 254) {
      return ["UTF-16LE", false];
    }
    if (n < 3) {
      return ["UTF-8", null];
    }
    const n4 = at(byArray, 2) & 0xff;
    if (n2 === 239 && n3 === 187 && n4 === 191) {
      return ["UTF-8", null];
    }
    if (n < 4) {
      return ["UTF-8", null];
    }
    const n5 = at(byArray, 3) & 0xff;
    if (n2 === 0 && n3 === 0 && n4 === 0 && n5 === 60) {
      return ["ISO-10646-UCS-4", true];
    }
    if (n2 === 60 && n3 === 0 && n4 === 0 && n5 === 0) {
      return ["ISO-10646-UCS-4", false];
    }
    if (n2 === 0 && n3 === 0 && n4 === 60 && n5 === 0) {
      return ["ISO-10646-UCS-4", null];
    }
    if (n2 === 0 && n3 === 60 && n4 === 0 && n5 === 0) {
      return ["ISO-10646-UCS-4", null];
    }
    if (n2 === 0 && n3 === 60 && n4 === 0 && n5 === 63) {
      return ["UTF-16BE", true];
    }
    if (n2 === 60 && n3 === 0 && n4 === 63 && n5 === 0) {
      return ["UTF-16LE", false];
    }
    if (n2 === 76 && n3 === 111 && n4 === 167 && n5 === 148) {
      return ["CP037", null];
    }
    return ["UTF-8", null];
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager#createReader(Ljava/io/InputStream;Ljava/lang/String;Ljava/lang/Boolean;)Ljava/io/Reader;
  // Not protected in the port: the inner EntityScanner's setEncoding() calls it.
  createReader(inputStream: JavaInputStream | null, string: string | null, bl: boolean | null): JavaReader | null {
    let string2: string | null;
    if (string === null) {
      string = "UTF-8";
    }
    const string3 = javaToUpperCaseLocale(string, JavaLocale.ENGLISH);
    if (string3 === "UTF-8") {
      return UTF8Reader.new$OIOO(inputStream, this.fBufferSize, deref(this.fErrorReporter$$XMLEntityManager).getMessageFormatter("http://www.w3.org/TR/1998/REC-xml-19980210"), this.fErrorReporter$$XMLEntityManager!.getLocale());
    }
    if (string3 === "US-ASCII") {
      return ASCIIReader.new$OIOO(inputStream, this.fBufferSize, deref(this.fErrorReporter$$XMLEntityManager).getMessageFormatter("http://www.w3.org/TR/1998/REC-xml-19980210"), this.fErrorReporter$$XMLEntityManager!.getLocale());
    }
    if (string3 === "ISO-10646-UCS-4") {
      if (bl !== null) {
        const bl2 = bl;
        if (bl2) {
          return UCSReader.new$OH(inputStream, 8);
        }
        return UCSReader.new$OH(inputStream, 4);
      }
      deref(this.fErrorReporter$$XMLEntityManager).reportError$SSAOH("http://www.w3.org/TR/1998/REC-xml-19980210", "EncodingByteOrderUnsupported", [string], 2);
    }
    if (string3 === "ISO-10646-UCS-2") {
      if (bl !== null) {
        const bl3 = bl;
        if (bl3) {
          return UCSReader.new$OH(inputStream, 2);
        }
        return UCSReader.new$OH(inputStream, 1);
      }
      deref(this.fErrorReporter$$XMLEntityManager).reportError$SSAOH("http://www.w3.org/TR/1998/REC-xml-19980210", "EncodingByteOrderUnsupported", [string], 2);
    }
    const bl4 = XMLChar.isValidIANAEncoding(string);
    const bl5 = XMLChar.isValidJavaEncoding(string);
    if (!bl4 || (this.fAllowJavaEncodings && !bl5)) {
      deref(this.fErrorReporter$$XMLEntityManager).reportError$SSAOH("http://www.w3.org/TR/1998/REC-xml-19980210", "EncodingDeclInvalid", [string], 2);
      string = "ISO-8859-1";
    }
    if ((string2 = EncodingMap.getIANA2JavaMapping(string3)) === null) {
      if (this.fAllowJavaEncodings) {
        string2 = string;
      } else {
        deref(this.fErrorReporter$$XMLEntityManager).reportError$SSAOH("http://www.w3.org/TR/1998/REC-xml-19980210", "EncodingDeclInvalid", [string], 2);
        string2 = "ISO8859_1";
      }
    }
    return JavaInputStreamReader.new$OS(inputStream, string2);
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager#createEntityScanner()Lorg/apache/xerces/impl/XMLEntityScanner;
  protected createEntityScanner(): XMLEntityScanner | null {
    return XMLEntityManager$EntityScanner.new$O(this);
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager#fixURI(Ljava/lang/String;)Ljava/lang/String;
  protected static fixURI(string: string | null): string {
    string = javaReplaceChar(deref(string), JavaFile.separatorChar, "/");
    if (string.length >= 2) {
      const c = javaCharAt(string, 1);
      if (c === ":") {
        const c2 = javaCharToUpperCase(string.charCodeAt(0));
        if (c2 >= 65 && c2 <= 90) {
          string = "/" + string;
        }
      } else if (c === "/" && javaCharAt(string, 0) === "/") {
        string = "file:" + string;
      }
    }
    return string;
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager#getDeclaredEntities()Ljava/util/Hashtable;
  getDeclaredEntities(): JavaHashtable<unknown, unknown> | null {
    return this.fEntities;
  }
}

/** o instanceof java.io.Reader: the port's readers extend JavaReader. */
const isReader = (o: unknown): o is JavaReader => o instanceof JavaReader;

// @port java:org.apache.xerces.impl.XMLEntityManager$RewindableInputStream
//
// An inner class (protected final): its constructor takes the manager first and keeps it in this$0, as javac
// compiles it. mark, rewind, setStartOffset and markSupported are not in the slice.
export class XMLEntityManager$RewindableInputStream implements JavaInputStream {
  static readonly $javaName: string = "org.apache.xerces.impl.XMLEntityManager$RewindableInputStream";

  // @port java:org.apache.xerces.impl.XMLEntityManager$RewindableInputStream#this$0:Lorg/apache/xerces/impl/XMLEntityManager;
  this$0: XMLEntityManager | null = null;
  // @port java:org.apache.xerces.impl.XMLEntityManager$RewindableInputStream#fInputStream:Ljava/io/InputStream;
  private fInputStream: JavaInputStream | null = null;
  // @port java:org.apache.xerces.impl.XMLEntityManager$RewindableInputStream#fData:[B
  private fData: Int8Array | null = null;
  // @port java:org.apache.xerces.impl.XMLEntityManager$RewindableInputStream#fStartOffset:I
  private fStartOffset: number = 0;
  // @port java:org.apache.xerces.impl.XMLEntityManager$RewindableInputStream#fEndOffset:I
  private fEndOffset: number = 0;
  // @port java:org.apache.xerces.impl.XMLEntityManager$RewindableInputStream#fOffset:I
  private fOffset: number = 0;
  // @port java:org.apache.xerces.impl.XMLEntityManager$RewindableInputStream#fLength:I
  private fLength: number = 0;
  // @port java:org.apache.xerces.impl.XMLEntityManager$RewindableInputStream#fMark:I
  private fMark: number = 0;

  // @port java:org.apache.xerces.impl.XMLEntityManager$RewindableInputStream#<init>(Lorg/apache/xerces/impl/XMLEntityManager;Ljava/io/InputStream;)V
  protected init$OO(this$0: XMLEntityManager | null, inputStream: JavaInputStream | null): void {
    this.this$0 = this$0;
    // super(): java.io.InputStream; then the field initializer.
    this.fData = new Int8Array(64);
    this.fInputStream = inputStream;
    this.fStartOffset = 0;
    this.fEndOffset = -1;
    this.fOffset = 0;
    this.fLength = 0;
    this.fMark = 0;
  }
  static new$OO(this$0: XMLEntityManager | null, inputStream: JavaInputStream | null): XMLEntityManager$RewindableInputStream {
    const o = new XMLEntityManager$RewindableInputStream();
    o.init$OO(this$0, inputStream);
    return o;
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager$RewindableInputStream#read()I
  read(): number {
    let n = 0;
    if (this.fOffset < this.fLength) {
      return this.fData![this.fOffset++] & 0xff;
    }
    if (this.fOffset === this.fEndOffset) {
      return -1;
    }
    if (this.fOffset === this.fData!.length) {
      const byArray = new Int8Array(this.fOffset << 1);
      arraycopyBytes(this.fData, 0, byArray, 0, this.fOffset);
      this.fData = byArray;
    }
    if ((n = deref(this.fInputStream).read()) === -1) {
      this.fEndOffset = this.fOffset;
      return -1;
    }
    this.fData![this.fLength++] = (n << 24) >> 24;
    ++this.fOffset;
    return n & 0xff;
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager$RewindableInputStream#read([BII)I
  read$BII(byArray: Uint8Array | Int8Array | null, n: number, n2: number): number {
    const n3 = this.fLength - this.fOffset;
    if (n3 === 0) {
      if (this.fOffset === this.fEndOffset) {
        return -1;
      }
      if (deref(deref(this.this$0).fCurrentEntity).mayReadChunks) {
        return deref(this.fInputStream).read$BII(byArray!, n, n2);
      }
      const n4 = this.read();
      if (n4 === -1) {
        this.fEndOffset = this.fOffset;
        return -1;
      }
      aset(byArray, n, (n4 << 24) >> 24);
      return 1;
    }
    if (n2 < n3) {
      if (n2 <= 0) {
        return 0;
      }
    } else {
      n2 = n3;
    }
    if (byArray !== null) {
      arraycopyBytes(this.fData, this.fOffset, byArray, n, n2);
    }
    this.fOffset += n2;
    return n2;
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager$RewindableInputStream#skip(J)J
  skip(l: bigint): bigint {
    if (l <= 0n) {
      return 0n;
    }
    const n = this.fLength - this.fOffset;
    if (n === 0) {
      if (this.fOffset === this.fEndOffset) {
        return 0n;
      }
      return javaInputStreamSkip(deref(this.fInputStream), l);
    }
    if (l <= BigInt(n)) {
      // (int)((long)fOffset + l): a narrowing conversion, the low 32 bits.
      this.fOffset = Number(BigInt.asIntN(32, BigInt(this.fOffset) + l));
      return l;
    }
    this.fOffset += n;
    if (this.fOffset === this.fEndOffset) {
      return BigInt(n);
    }
    return BigInt.asIntN(64, javaInputStreamSkip(deref(this.fInputStream), (l -= BigInt(n))) + BigInt(n));
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager$RewindableInputStream#available()I
  available(): number {
    const n = this.fLength - this.fOffset;
    if (n === 0) {
      if (this.fOffset === this.fEndOffset) {
        return -1;
      }
      return deref(deref(this.this$0).fCurrentEntity).mayReadChunks ? javaInputStreamAvailable(deref(this.fInputStream)) : 0;
    }
    return n;
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager$RewindableInputStream#reset()V
  reset(): void {
    this.fOffset = this.fMark;
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager$RewindableInputStream#close()V
  close(): void {
    if (this.fInputStream !== null) {
      this.fInputStream.close();
      this.fInputStream = null;
    }
  }
}

// @port java:org.apache.xerces.impl.XMLEntityManager$EntityScanner
//
// Translated from port/decompiled/vineflower, not CFR: CFR cannot structure scanName ("Unable to fully structure
// code") and its reading would increment position before the name-start test, which the bytecode does not do
// (javap: position is stored, ch[position] tested, and only then incremented). Each method reads
// XMLEntityManager.this.fCurrentEntity afresh at every use, as the bytecode does, since load() can end the entity
// and make another current. scanData sets count in its '\n' arm and not in its '\r' arm, and scanContent and
// scanLiteral set it in neither: so the bytecode has it (one putfield count in scanData, none in the others).
// getLineNumber and getColumnNumber stop the stack search above index 0 (var2 > 0), so the bottom entity is never
// asked: kept.
export class XMLEntityManager$EntityScanner extends XMLEntityScanner {
  static override readonly $javaName: string = "org.apache.xerces.impl.XMLEntityManager$EntityScanner";

  // @port java:org.apache.xerces.impl.XMLEntityManager$EntityScanner#this$0:Lorg/apache/xerces/impl/XMLEntityManager;
  this$0: XMLEntityManager | null = null;

  // @port java:org.apache.xerces.impl.XMLEntityManager$EntityScanner#<init>(Lorg/apache/xerces/impl/XMLEntityManager;)V
  protected init$O(this$0: XMLEntityManager | null): void {
    this.this$0 = this$0;
    this.init$();
  }
  static new$O(this$0: XMLEntityManager | null): XMLEntityManager$EntityScanner {
    const o = new XMLEntityManager$EntityScanner();
    o.init$O(this$0);
    return o;
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager$EntityScanner#getBaseSystemId()Ljava/lang/String;
  getBaseSystemId(): string | null {
    return deref(this.this$0).fCurrentEntity !== null && deref(deref(this.this$0).fCurrentEntity).entityLocation$$XMLEntityManager$ScannedEntity !== null
      ? deref(deref(deref(this.this$0).fCurrentEntity).entityLocation$$XMLEntityManager$ScannedEntity).getExpandedSystemId()
      : null;
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager$EntityScanner#setEncoding(Ljava/lang/String;)V
  setEncoding(string: string | null): void {
    if (cur(this).stream !== null && (cur(this).encoding === null || !(cur(this).encoding === string))) {
      if (cur(this).encoding !== null && deref(cur(this).encoding).startsWith("UTF-16")) {
        const string2 = javaToUpperCaseLocale(deref(string), JavaLocale.ENGLISH);
        if (string2 === "UTF-16") {
          return;
        }
        if (string2 === "ISO-10646-UCS-4") {
          if (cur(this).encoding === "UTF-16BE") {
            cur(this).reader = UCSReader.new$OH(cur(this).stream, 8);
          } else {
            cur(this).reader = UCSReader.new$OH(cur(this).stream, 4);
          }
          return;
        }
        if (string2 === "ISO-10646-UCS-2") {
          if (cur(this).encoding === "UTF-16BE") {
            cur(this).reader = UCSReader.new$OH(cur(this).stream, 2);
          } else {
            cur(this).reader = UCSReader.new$OH(cur(this).stream, 1);
          }
          return;
        }
      }
      cur(this).reader = deref(this.this$0).createReader(cur(this).stream, string, null);
    }
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager$EntityScanner#isExternal()Z
  isExternal(): boolean {
    return cur(this).isExternal();
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager$EntityScanner#peekChar()I
  peekChar(): number {
    if (cur(this).position === cur(this).count) {
      this.load(0, true);
    }
    const c = readChar(cur(this).ch, cur(this).position);
    if (cur(this).isExternal()) {
      return c !== 13 ? c : 10;
    }
    return c;
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager$EntityScanner#scanChar()I
  scanChar(): number {
    if (cur(this).position === cur(this).count) {
      this.load(0, true);
    }
    let c = readChar(cur(this).ch, cur(this).position++);
    let bl = false;
    if (c === 10 || (c === 13 && (bl = cur(this).isExternal()))) {
      cur(this).lineNumber++;
      cur(this).columnNumber = 1;
      if (cur(this).position === cur(this).count) {
        writeChar(cur(this).ch, 0, c);
        this.load(1, false);
      }
      if (c === 13 && bl) {
        if (readChar(cur(this).ch, cur(this).position++) !== 10) {
          cur(this).position--;
        }
        c = 10;
      }
    }
    cur(this).columnNumber++;
    return c;
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager$EntityScanner#scanNmtoken()Ljava/lang/String;
  scanNmtoken(): string | null {
    if (cur(this).position === cur(this).count) {
      this.load(0, true);
    }
    let n = cur(this).position;
    while (XMLChar.isName(readChar(cur(this).ch, cur(this).position))) {
      if (++cur(this).position === cur(this).count) {
        const n2 = cur(this).position - n;
        if (n2 === deref(this.this$0).fBufferSize) {
          const cArray = newChars(deref(this.this$0).fBufferSize * 2);
          arraycopyChars(cur(this).ch, n, cArray, 0, n2);
          cur(this).ch = cArray;
          deref(this.this$0).fBufferSize *= 2;
        } else {
          arraycopyChars(cur(this).ch, n, cur(this).ch, 0, n2);
        }
        n = 0;
        if (this.load(n2, false)) {
          break;
        }
      }
    }
    const n3 = cur(this).position - n;
    cur(this).columnNumber += n3;
    let string: string | null = null;
    if (n3 > 0) {
      string = deref(deref(this.this$0).fSymbolTable$$XMLEntityManager).addSymbol$ACII(cur(this).ch, n, n3);
    }
    return string;
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager$EntityScanner#scanName()Ljava/lang/String;
  scanName(): string | null {
    if (cur(this).position === cur(this).count) {
      this.load(0, true);
    }
    let n = cur(this).position;
    if (XMLChar.isNameStart(readChar(cur(this).ch, n))) {
      if (++cur(this).position === cur(this).count) {
        writeChar(cur(this).ch, 0, readChar(cur(this).ch, n));
        n = 0;
        if (this.load(1, false)) {
          cur(this).columnNumber++;
          return deref(deref(this.this$0).fSymbolTable$$XMLEntityManager).addSymbol$ACII(cur(this).ch, 0, 1);
        }
      }
      while (XMLChar.isName(readChar(cur(this).ch, cur(this).position))) {
        if (++cur(this).position === cur(this).count) {
          const n2 = cur(this).position - n;
          if (n2 === deref(this.this$0).fBufferSize) {
            const cArray = newChars(deref(this.this$0).fBufferSize * 2);
            arraycopyChars(cur(this).ch, n, cArray, 0, n2);
            cur(this).ch = cArray;
            deref(this.this$0).fBufferSize *= 2;
          } else {
            arraycopyChars(cur(this).ch, n, cur(this).ch, 0, n2);
          }
          n = 0;
          if (this.load(n2, false)) {
            break;
          }
        }
      }
    }
    const n3 = cur(this).position - n;
    cur(this).columnNumber += n3;
    let string: string | null = null;
    if (n3 > 0) {
      string = deref(deref(this.this$0).fSymbolTable$$XMLEntityManager).addSymbol$ACII(cur(this).ch, n, n3);
    }
    return string;
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager$EntityScanner#scanQName(Lorg/apache/xerces/xni/QName;)Z
  scanQName(qName: QName | null): boolean {
    if (cur(this).position === cur(this).count) {
      this.load(0, true);
    }
    let n = cur(this).position;
    if (XMLChar.isNameStart(readChar(cur(this).ch, n))) {
      if (++cur(this).position === cur(this).count) {
        writeChar(cur(this).ch, 0, readChar(cur(this).ch, n));
        n = 0;
        if (this.load(1, false)) {
          cur(this).columnNumber++;
          const string = deref(deref(this.this$0).fSymbolTable$$XMLEntityManager).addSymbol$ACII(cur(this).ch, 0, 1);
          deref(qName).setValues$SSSS(null, string, string, null);
          return true;
        }
      }
      let n2 = -1;
      while (XMLChar.isName(readChar(cur(this).ch, cur(this).position))) {
        const c = readChar(cur(this).ch, cur(this).position);
        if (c === 58) {
          if (n2 !== -1) {
            break;
          }
          n2 = cur(this).position;
        }
        if (++cur(this).position === cur(this).count) {
          const n3 = cur(this).position - n;
          if (n3 === deref(this.this$0).fBufferSize) {
            const cArray = newChars(deref(this.this$0).fBufferSize * 2);
            arraycopyChars(cur(this).ch, n, cArray, 0, n3);
            cur(this).ch = cArray;
            deref(this.this$0).fBufferSize *= 2;
          } else {
            arraycopyChars(cur(this).ch, n, cur(this).ch, 0, n3);
          }
          if (n2 !== -1) {
            n2 -= n;
          }
          n = 0;
          if (this.load(n3, false)) {
            break;
          }
        }
      }
      const n4 = cur(this).position - n;
      cur(this).columnNumber += n4;
      if (n4 > 0) {
        let string: string | null = null;
        let string2: string | null = null;
        const string3 = deref(deref(this.this$0).fSymbolTable$$XMLEntityManager).addSymbol$ACII(cur(this).ch, n, n4);
        if (n2 !== -1) {
          const n5 = n2 - n;
          string = deref(deref(this.this$0).fSymbolTable$$XMLEntityManager).addSymbol$ACII(cur(this).ch, n, n5);
          const n6 = n4 - n5 - 1;
          string2 = deref(deref(this.this$0).fSymbolTable$$XMLEntityManager).addSymbol$ACII(cur(this).ch, n2 + 1, n6);
        } else {
          string2 = string3;
        }
        deref(qName).setValues$SSSS(string, string2, string3, null);
        return true;
      }
    }
    return false;
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager$EntityScanner#scanContent(Lorg/apache/xerces/xni/XMLString;)I
  scanContent(xMLString: XMLString | null): number {
    if (cur(this).position === cur(this).count) {
      this.load(0, true);
    } else if (cur(this).position === cur(this).count - 1) {
      writeChar(cur(this).ch, 0, readChar(cur(this).ch, cur(this).count - 1));
      this.load(1, false);
      cur(this).position = 0;
    }
    let n = cur(this).position;
    let n2 = readChar(cur(this).ch, n);
    let n3 = 0;
    const bl = cur(this).isExternal();
    if (n2 === 10 || (n2 === 13 && bl)) {
      do {
        n2 = readChar(cur(this).ch, cur(this).position++);
        if (n2 === 13 && bl) {
          n3++;
          cur(this).lineNumber++;
          cur(this).columnNumber = 1;
          if (cur(this).position === cur(this).count) {
            n = 0;
            cur(this).position = n3;
            if (this.load(n3, false)) {
              break;
            }
          }
          if (readChar(cur(this).ch, cur(this).position) === 10) {
            cur(this).position++;
            n++;
          } else {
            n3++;
          }
        } else {
          if (n2 !== 10) {
            cur(this).position--;
            break;
          }
          n3++;
          cur(this).lineNumber++;
          cur(this).columnNumber = 1;
          if (cur(this).position === cur(this).count) {
            n = 0;
            cur(this).position = n3;
            if (this.load(n3, false)) {
              break;
            }
          }
        }
      } while (cur(this).position < cur(this).count - 1);
      for (let i = n; i < cur(this).position; i++) {
        writeChar(cur(this).ch, i, 10);
      }
      const n4 = cur(this).position - n;
      if (cur(this).position === cur(this).count - 1) {
        deref(xMLString).setValues$ACII(cur(this).ch, n, n4);
        return -1;
      }
    }
    while (cur(this).position < cur(this).count) {
      n2 = readChar(cur(this).ch, cur(this).position++);
      if (!XMLChar.isContent(n2)) {
        cur(this).position--;
        break;
      }
    }
    const n5 = cur(this).position - n;
    cur(this).columnNumber += n5 - n3;
    deref(xMLString).setValues$ACII(cur(this).ch, n, n5);
    if (cur(this).position !== cur(this).count) {
      n2 = readChar(cur(this).ch, cur(this).position);
      if (n2 === 13 && bl) {
        n2 = 10;
      }
    } else {
      n2 = -1;
    }
    return n2;
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager$EntityScanner#scanLiteral(ILorg/apache/xerces/xni/XMLString;)I
  scanLiteral(n: number, xMLString: XMLString | null): number {
    if (cur(this).position === cur(this).count) {
      this.load(0, true);
    } else if (cur(this).position === cur(this).count - 1) {
      writeChar(cur(this).ch, 0, readChar(cur(this).ch, cur(this).count - 1));
      this.load(1, false);
      cur(this).position = 0;
    }
    let n2 = cur(this).position;
    let n3 = readChar(cur(this).ch, n2);
    let n4 = 0;
    const bl = cur(this).isExternal();
    if (n3 === 10 || (n3 === 13 && bl)) {
      do {
        n3 = readChar(cur(this).ch, cur(this).position++);
        if (n3 === 13 && bl) {
          n4++;
          cur(this).lineNumber++;
          cur(this).columnNumber = 1;
          if (cur(this).position === cur(this).count) {
            n2 = 0;
            cur(this).position = n4;
            if (this.load(n4, false)) {
              break;
            }
          }
          if (readChar(cur(this).ch, cur(this).position) === 10) {
            cur(this).position++;
            n2++;
          } else {
            n4++;
          }
        } else {
          if (n3 !== 10) {
            cur(this).position--;
            break;
          }
          n4++;
          cur(this).lineNumber++;
          cur(this).columnNumber = 1;
          if (cur(this).position === cur(this).count) {
            n2 = 0;
            cur(this).position = n4;
            if (this.load(n4, false)) {
              break;
            }
          }
        }
      } while (cur(this).position < cur(this).count - 1);
      for (let i = n2; i < cur(this).position; i++) {
        writeChar(cur(this).ch, i, 10);
      }
      const n5 = cur(this).position - n2;
      if (cur(this).position === cur(this).count - 1) {
        deref(xMLString).setValues$ACII(cur(this).ch, n2, n5);
        return -1;
      }
    }
    while (cur(this).position < cur(this).count) {
      n3 = readChar(cur(this).ch, cur(this).position++);
      if ((n3 === n && (!cur(this).literal || bl)) || n3 === 37 || !XMLChar.isContent(n3)) {
        cur(this).position--;
        break;
      }
    }
    const n6 = cur(this).position - n2;
    cur(this).columnNumber += n6 - n4;
    deref(xMLString).setValues$ACII(cur(this).ch, n2, n6);
    if (cur(this).position !== cur(this).count) {
      n3 = readChar(cur(this).ch, cur(this).position);
      if (n3 === n && cur(this).literal) {
        n3 = -1;
      }
    } else {
      n3 = -1;
    }
    return n3;
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager$EntityScanner#scanData(Ljava/lang/String;Lorg/apache/xerces/xni/XMLString;)Z
  scanData(string: string | null, xMLString: XMLString | null): boolean {
    const n = deref(string).length;
    const c = charCode(deref(string), 0);
    if (cur(this).position === cur(this).count) {
      this.load(0, true);
    } else if (cur(this).position >= cur(this).count - n) {
      arraycopyChars(cur(this).ch, cur(this).position, cur(this).ch, 0, cur(this).count - cur(this).position);
      this.load(cur(this).count - cur(this).position, false);
      cur(this).position = 0;
    }
    let n2 = cur(this).position;
    let c2 = readChar(cur(this).ch, n2);
    let n3 = 0;
    const bl = cur(this).isExternal();
    if (c2 === 10 || (c2 === 13 && bl)) {
      do {
        c2 = readChar(cur(this).ch, cur(this).position++);
        if (c2 === 13 && bl) {
          n3++;
          cur(this).lineNumber++;
          cur(this).columnNumber = 1;
          if (cur(this).position === cur(this).count) {
            n2 = 0;
            cur(this).position = n3;
            if (this.load(n3, false)) {
              break;
            }
          }
          if (readChar(cur(this).ch, cur(this).position) === 10) {
            cur(this).position++;
            n2++;
          } else {
            n3++;
          }
        } else {
          if (c2 !== 10) {
            cur(this).position--;
            break;
          }
          n3++;
          cur(this).lineNumber++;
          cur(this).columnNumber = 1;
          if (cur(this).position === cur(this).count) {
            n2 = 0;
            cur(this).position = n3;
            cur(this).count = n3;
            if (this.load(n3, false)) {
              break;
            }
          }
        }
      } while (cur(this).position < cur(this).count - 1);
      for (let i = n2; i < cur(this).position; i++) {
        writeChar(cur(this).ch, i, 10);
      }
      const n4 = cur(this).position - n2;
      if (cur(this).position === cur(this).count - 1) {
        deref(xMLString).setValues$ACII(cur(this).ch, n2, n4);
        return true;
      }
    }
    let bl2 = false;
    outer: while (cur(this).position < cur(this).count) {
      c2 = readChar(cur(this).ch, cur(this).position++);
      if (c2 === c) {
        const n5 = cur(this).position - 1;
        for (let i = 1; i < n; i++) {
          if (cur(this).position === cur(this).count) {
            cur(this).position -= i;
            break outer;
          }
          c2 = readChar(cur(this).ch, cur(this).position++);
          if (charCode(deref(string), i) !== c2) {
            cur(this).position--;
            break;
          }
        }
        if (cur(this).position === n5 + n) {
          bl2 = true;
          break;
        }
      } else {
        if (c2 !== 10 && (!bl || c2 !== 13)) {
          if (!XMLChar.isInvalid(c2)) {
            continue;
          }
          cur(this).position--;
          break;
        }
        cur(this).position--;
        break;
      }
    }
    let n6 = cur(this).position - n2;
    cur(this).columnNumber += n6 - n3;
    if (bl2) {
      n6 -= n;
    }
    deref(xMLString).setValues$ACII(cur(this).ch, n2, n6);
    return !bl2;
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager$EntityScanner#skipChar(I)Z
  skipChar(n: number): boolean {
    if (cur(this).position === cur(this).count) {
      this.load(0, true);
    }
    const c = readChar(cur(this).ch, cur(this).position);
    if (c === n) {
      cur(this).position++;
      if (n === 10) {
        cur(this).lineNumber++;
        cur(this).columnNumber = 1;
      } else {
        cur(this).columnNumber++;
      }
      return true;
    }
    if (n === 10 && c === 13 && cur(this).isExternal()) {
      if (cur(this).position === cur(this).count) {
        writeChar(cur(this).ch, 0, c);
        this.load(1, false);
      }
      cur(this).position++;
      if (readChar(cur(this).ch, cur(this).position) === 10) {
        cur(this).position++;
      }
      cur(this).lineNumber++;
      cur(this).columnNumber = 1;
      return true;
    }
    return false;
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager$EntityScanner#skipSpaces()Z
  skipSpaces(): boolean {
    if (cur(this).position === cur(this).count) {
      this.load(0, true);
    }
    let c = readChar(cur(this).ch, cur(this).position);
    if (!XMLChar.isSpace(c)) {
      return false;
    }
    const bl = cur(this).isExternal();
    do {
      let bl2 = false;
      if (c === 10 || (bl && c === 13)) {
        cur(this).lineNumber++;
        cur(this).columnNumber = 1;
        if (cur(this).position === cur(this).count - 1) {
          writeChar(cur(this).ch, 0, c);
          bl2 = this.load(1, true);
          if (!bl2) {
            cur(this).position = 0;
          }
        }
        if (c === 13 && bl && readChar(cur(this).ch, ++cur(this).position) !== 10) {
          cur(this).position--;
        }
      } else {
        cur(this).columnNumber++;
      }
      if (!bl2) {
        cur(this).position++;
      }
      if (cur(this).position === cur(this).count) {
        this.load(0, true);
      }
    } while (XMLChar.isSpace((c = readChar(cur(this).ch, cur(this).position))));
    return true;
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager$EntityScanner#skipString(Ljava/lang/String;)Z
  skipString(string: string | null): boolean {
    if (cur(this).position === cur(this).count) {
      this.load(0, true);
    }
    const n = deref(string).length;
    for (let i = 0; i < n; i++) {
      const c = readChar(cur(this).ch, cur(this).position++);
      if (c !== charCode(deref(string), i)) {
        cur(this).position -= i + 1;
        return false;
      }
      if (i < n - 1 && cur(this).position === cur(this).count) {
        arraycopyChars(cur(this).ch, cur(this).count - i - 1, cur(this).ch, 0, i + 1);
        if (this.load(i + 1, false)) {
          cur(this).position -= i + 1;
          return false;
        }
      }
    }
    cur(this).columnNumber += n;
    return true;
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager$EntityScanner#getPublicId()Ljava/lang/String;
  getPublicId(): string | null {
    return deref(this.this$0).fCurrentEntity !== null && deref(deref(this.this$0).fCurrentEntity).entityLocation$$XMLEntityManager$ScannedEntity !== null
      ? deref(deref(deref(this.this$0).fCurrentEntity).entityLocation$$XMLEntityManager$ScannedEntity).getPublicId()
      : null;
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager$EntityScanner#getExpandedSystemId()Ljava/lang/String;
  getExpandedSystemId(): string | null {
    if (deref(this.this$0).fCurrentEntity !== null) {
      if (cur(this).entityLocation$$XMLEntityManager$ScannedEntity !== null && deref(cur(this).entityLocation$$XMLEntityManager$ScannedEntity).getExpandedSystemId() !== null) {
        return deref(cur(this).entityLocation$$XMLEntityManager$ScannedEntity).getExpandedSystemId();
      }
      const n = deref(deref(this.this$0).fEntityStack$$XMLEntityManager).size();
      for (let i = n - 1; i >= 0; i--) {
        const scannedEntity = deref(javaCheckCast(deref(deref(this.this$0).fEntityStack$$XMLEntityManager).elementAt(i), isScannedEntity, "org.apache.xerces.impl.XMLEntityManager$ScannedEntity"));
        if (scannedEntity.entityLocation$$XMLEntityManager$ScannedEntity !== null && scannedEntity.entityLocation$$XMLEntityManager$ScannedEntity.getExpandedSystemId() !== null) {
          return scannedEntity.entityLocation$$XMLEntityManager$ScannedEntity.getExpandedSystemId();
        }
      }
    }
    return null;
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager$EntityScanner#getLiteralSystemId()Ljava/lang/String;
  getLiteralSystemId(): string | null {
    if (deref(this.this$0).fCurrentEntity !== null) {
      if (cur(this).entityLocation$$XMLEntityManager$ScannedEntity !== null && deref(cur(this).entityLocation$$XMLEntityManager$ScannedEntity).getLiteralSystemId() !== null) {
        return deref(cur(this).entityLocation$$XMLEntityManager$ScannedEntity).getLiteralSystemId();
      }
      const n = deref(deref(this.this$0).fEntityStack$$XMLEntityManager).size();
      for (let i = n - 1; i >= 0; i--) {
        const scannedEntity = deref(javaCheckCast(deref(deref(this.this$0).fEntityStack$$XMLEntityManager).elementAt(i), isScannedEntity, "org.apache.xerces.impl.XMLEntityManager$ScannedEntity"));
        if (scannedEntity.entityLocation$$XMLEntityManager$ScannedEntity !== null && scannedEntity.entityLocation$$XMLEntityManager$ScannedEntity.getLiteralSystemId() !== null) {
          return scannedEntity.entityLocation$$XMLEntityManager$ScannedEntity.getLiteralSystemId();
        }
      }
    }
    return null;
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager$EntityScanner#getLineNumber()I
  getLineNumber(): number {
    if (deref(this.this$0).fCurrentEntity !== null) {
      if (cur(this).isExternal()) {
        return cur(this).lineNumber;
      }
      const n = deref(deref(this.this$0).fEntityStack$$XMLEntityManager).size();
      for (let i = n - 1; i > 0; i--) {
        const scannedEntity = deref(javaCheckCast(deref(deref(this.this$0).fEntityStack$$XMLEntityManager).elementAt(i), isScannedEntity, "org.apache.xerces.impl.XMLEntityManager$ScannedEntity"));
        if (scannedEntity.isExternal()) {
          return scannedEntity.lineNumber;
        }
      }
    }
    return -1;
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager$EntityScanner#getColumnNumber()I
  getColumnNumber(): number {
    if (deref(this.this$0).fCurrentEntity !== null) {
      if (cur(this).isExternal()) {
        return cur(this).columnNumber;
      }
      const n = deref(deref(this.this$0).fEntityStack$$XMLEntityManager).size();
      for (let i = n - 1; i > 0; i--) {
        const scannedEntity = deref(javaCheckCast(deref(deref(this.this$0).fEntityStack$$XMLEntityManager).elementAt(i), isScannedEntity, "org.apache.xerces.impl.XMLEntityManager$ScannedEntity"));
        if (scannedEntity.isExternal()) {
          return scannedEntity.columnNumber;
        }
      }
    }
    return -1;
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager$EntityScanner#load(IZ)Z
  load(n: number, bl: boolean): boolean {
    const n2 = cur(this).mayReadChunks ? deref(cur(this).ch).length - n : 64;
    const n3 = deref(cur(this).reader).read$CII(cur(this).ch, n, n2);
    let bl2 = false;
    if (n3 !== -1) {
      if (n3 !== 0) {
        cur(this).count = n3 + n;
        cur(this).position = n;
      }
    } else {
      cur(this).count = n;
      cur(this).position = n;
      bl2 = true;
      if (bl) {
        deref(this.this$0).endEntity$();
        if (deref(this.this$0).fCurrentEntity === null) {
          throwJava("EOFException");
        }
        if (cur(this).position === cur(this).count) {
          this.load(0, true);
        }
      }
    }
    return bl2;
  }
}

/** XMLEntityManager.this.fCurrentEntity, read at each use as the bytecode reads it (load() can change it). */
function cur(s: XMLEntityManager$EntityScanner): XMLEntityManager$ScannedEntity {
  return deref(deref(s.this$0).fCurrentEntity);
}

// @port java:org.apache.xerces.impl.XMLEntityManager$Entity
//
// Abstract, static nested: isExternal() and isUnparsed() are abstract; setValues(Entity) is not in the slice.
export abstract class XMLEntityManager$Entity {
  static readonly $javaName: string = "org.apache.xerces.impl.XMLEntityManager$Entity";

  // @port java:org.apache.xerces.impl.XMLEntityManager$Entity#name:Ljava/lang/String;
  name: string | null = null;

  // @port java:org.apache.xerces.impl.XMLEntityManager$Entity#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
    this.clear();
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager$Entity#<init>(Ljava/lang/String;)V
  protected init$S(string: string | null): void {
    // super(): java.lang.Object
    this.name = string;
  }

  abstract isExternal(): boolean;
  abstract isUnparsed(): boolean;

  // @port java:org.apache.xerces.impl.XMLEntityManager$Entity#clear()V
  clear(): void {
    this.name = null;
  }
}

const isEntity = (o: unknown): o is XMLEntityManager$Entity => o instanceof XMLEntityManager$Entity;

// @port java:org.apache.xerces.impl.XMLEntityManager$ExternalEntity
//
// Static nested. The setValues overloads are not in the slice.
export class XMLEntityManager$ExternalEntity extends XMLEntityManager$Entity {
  static override readonly $javaName: string = "org.apache.xerces.impl.XMLEntityManager$ExternalEntity";

  // @port java:org.apache.xerces.impl.XMLEntityManager$ExternalEntity#entityLocation:Lorg/apache/xerces/xni/XMLResourceIdentifier;
  entityLocation$$XMLEntityManager$ExternalEntity: XMLResourceIdentifier | null = null;
  // @port java:org.apache.xerces.impl.XMLEntityManager$ExternalEntity#notation:Ljava/lang/String;
  notation: string | null = null;

  // @port java:org.apache.xerces.impl.XMLEntityManager$ExternalEntity#<init>()V
  protected override init$(): void {
    super.init$();
    this.clear();
  }
  static new$(): XMLEntityManager$ExternalEntity {
    const o = new XMLEntityManager$ExternalEntity();
    o.init$();
    return o;
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager$ExternalEntity#<init>(Ljava/lang/String;Lorg/apache/xerces/xni/XMLResourceIdentifier;Ljava/lang/String;)V
  protected init$SOS(string: string | null, xMLResourceIdentifier: XMLResourceIdentifier | null, string2: string | null): void {
    this.init$S(string);
    this.entityLocation$$XMLEntityManager$ExternalEntity = xMLResourceIdentifier;
    this.notation = string2;
  }
  static new$SOS(string: string | null, xMLResourceIdentifier: XMLResourceIdentifier | null, string2: string | null): XMLEntityManager$ExternalEntity {
    const o = new XMLEntityManager$ExternalEntity();
    o.init$SOS(string, xMLResourceIdentifier, string2);
    return o;
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager$ExternalEntity#isExternal()Z
  override isExternal(): boolean {
    return true;
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager$ExternalEntity#isUnparsed()Z
  override isUnparsed(): boolean {
    return this.notation !== null;
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager$ExternalEntity#clear()V
  override clear(): void {
    super.clear();
    this.entityLocation$$XMLEntityManager$ExternalEntity = null;
    this.notation = null;
  }
}

const isExternalEntity = (o: unknown): o is XMLEntityManager$ExternalEntity => o instanceof XMLEntityManager$ExternalEntity;

// @port java:org.apache.xerces.impl.XMLEntityManager$InternalEntity
//
// Static nested. Its no-argument constructor and setValues overloads are not in the slice.
export class XMLEntityManager$InternalEntity extends XMLEntityManager$Entity {
  static override readonly $javaName: string = "org.apache.xerces.impl.XMLEntityManager$InternalEntity";

  // @port java:org.apache.xerces.impl.XMLEntityManager$InternalEntity#text:Ljava/lang/String;
  text: string | null = null;

  // @port java:org.apache.xerces.impl.XMLEntityManager$InternalEntity#<init>(Ljava/lang/String;Ljava/lang/String;)V
  protected init$SS(string: string | null, string2: string | null): void {
    this.init$S(string);
    this.text = string2;
  }
  static new$SS(string: string | null, string2: string | null): XMLEntityManager$InternalEntity {
    const o = new XMLEntityManager$InternalEntity();
    o.init$SS(string, string2);
    return o;
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager$InternalEntity#isExternal()Z
  override isExternal(): boolean {
    return false;
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager$InternalEntity#isUnparsed()Z
  override isUnparsed(): boolean {
    return false;
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager$InternalEntity#clear()V
  override clear(): void {
    super.clear();
    this.text = null;
  }
}

const isInternalEntity = (o: unknown): o is XMLEntityManager$InternalEntity => o instanceof XMLEntityManager$InternalEntity;

// @port java:org.apache.xerces.impl.XMLEntityManager$ScannedEntity
//
// An inner class: its constructor takes the manager first and keeps it in this$0. Its char[] is a Uint16Array
// (src/java/chars.ts).
export class XMLEntityManager$ScannedEntity extends XMLEntityManager$Entity {
  static override readonly $javaName: string = "org.apache.xerces.impl.XMLEntityManager$ScannedEntity";

  // @port java:org.apache.xerces.impl.XMLEntityManager$ScannedEntity#this$0:Lorg/apache/xerces/impl/XMLEntityManager;
  this$0: XMLEntityManager | null = null;
  // @port java:org.apache.xerces.impl.XMLEntityManager$ScannedEntity#stream:Ljava/io/InputStream;
  stream: JavaInputStream | null = null;
  // @port java:org.apache.xerces.impl.XMLEntityManager$ScannedEntity#reader:Ljava/io/Reader;
  reader: JavaReader | null = null;
  // @port java:org.apache.xerces.impl.XMLEntityManager$ScannedEntity#entityLocation:Lorg/apache/xerces/xni/XMLResourceIdentifier;
  entityLocation$$XMLEntityManager$ScannedEntity: XMLResourceIdentifier | null = null;
  // @port java:org.apache.xerces.impl.XMLEntityManager$ScannedEntity#lineNumber:I
  lineNumber: number = 0;
  // @port java:org.apache.xerces.impl.XMLEntityManager$ScannedEntity#columnNumber:I
  columnNumber: number = 0;
  // @port java:org.apache.xerces.impl.XMLEntityManager$ScannedEntity#encoding:Ljava/lang/String;
  encoding: string | null = null;
  // @port java:org.apache.xerces.impl.XMLEntityManager$ScannedEntity#literal:Z
  literal: boolean = false;
  // @port java:org.apache.xerces.impl.XMLEntityManager$ScannedEntity#isExternal:Z
  isExternal$$XMLEntityManager$ScannedEntity: boolean = false;
  // @port java:org.apache.xerces.impl.XMLEntityManager$ScannedEntity#ch:[C
  ch: Uint16Array | null = null;
  // @port java:org.apache.xerces.impl.XMLEntityManager$ScannedEntity#position:I
  position: number = 0;
  // @port java:org.apache.xerces.impl.XMLEntityManager$ScannedEntity#count:I
  count: number = 0;
  // @port java:org.apache.xerces.impl.XMLEntityManager$ScannedEntity#mayReadChunks:Z
  mayReadChunks: boolean = false;

  // @port java:org.apache.xerces.impl.XMLEntityManager$ScannedEntity#<init>(Lorg/apache/xerces/impl/XMLEntityManager;Ljava/lang/String;Lorg/apache/xerces/xni/XMLResourceIdentifier;Ljava/io/InputStream;Ljava/io/Reader;Ljava/lang/String;ZZZ)V
  protected init$OSOOOSZZZ(this$0: XMLEntityManager | null, string: string | null, xMLResourceIdentifier: XMLResourceIdentifier | null, inputStream: JavaInputStream | null, reader: JavaReader | null, string2: string | null, bl: boolean, bl2: boolean, bl3: boolean): void {
    this.this$0 = this$0;
    this.init$S(string);
    // The field initializers.
    this.lineNumber = 1;
    this.columnNumber = 1;
    this.ch = null;
    this.entityLocation$$XMLEntityManager$ScannedEntity = xMLResourceIdentifier;
    this.stream = inputStream;
    this.reader = reader;
    this.encoding = string2;
    this.literal = bl;
    this.mayReadChunks = bl2;
    this.isExternal$$XMLEntityManager$ScannedEntity = bl3;
    this.ch = newChars(bl3 ? deref(this$0).fBufferSize : 1024);
  }
  static new$OSOOOSZZZ(this$0: XMLEntityManager | null, string: string | null, xMLResourceIdentifier: XMLResourceIdentifier | null, inputStream: JavaInputStream | null, reader: JavaReader | null, string2: string | null, bl: boolean, bl2: boolean, bl3: boolean): XMLEntityManager$ScannedEntity {
    const o = new XMLEntityManager$ScannedEntity();
    o.init$OSOOOSZZZ(this$0, string, xMLResourceIdentifier, inputStream, reader, string2, bl, bl2, bl3);
    return o;
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager$ScannedEntity#isExternal()Z
  override isExternal(): boolean {
    return this.isExternal$$XMLEntityManager$ScannedEntity;
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager$ScannedEntity#isUnparsed()Z
  override isUnparsed(): boolean {
    return false;
  }

  // @port java:org.apache.xerces.impl.XMLEntityManager$ScannedEntity#toString()Ljava/lang/String;
  override toString(): string {
    // The StringBuffer's appends, as one string.
    let stringBuffer = "";
    stringBuffer += "name=\"" + javaStringValueOf(this.name) + "\"";
    stringBuffer += ",ch=" + javaPrimitiveArrayStringValueOf(this.ch, "[C");
    stringBuffer += ",position=" + this.position;
    stringBuffer += ",count=" + this.count;
    return stringBuffer;
  }
}

const isScannedEntity = (o: unknown): o is XMLEntityManager$ScannedEntity => o instanceof XMLEntityManager$ScannedEntity;

registerClass(XMLEntityManager);
registerClass(XMLEntityManager$RewindableInputStream);
registerClass(XMLEntityManager$EntityScanner);
registerClass(XMLEntityManager$Entity);
registerClass(XMLEntityManager$ExternalEntity);
registerClass(XMLEntityManager$InternalEntity);
registerClass(XMLEntityManager$ScannedEntity);
