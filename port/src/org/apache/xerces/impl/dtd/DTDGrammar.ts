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
// Translated from port/decompiled/cfr/xercesImpl/org/apache/xerces/impl/dtd/DTDGrammar.java, except endGroup,
// which is from Vineflower's text (see below).
//
// @port java:org.apache.xerces.impl.dtd.DTDGrammar
//
// Whole: every member of the slice, 82 methods. Twelve methods of the class are not in it, as no reached code
// calls them: getFirstElementDeclIndex, getNextElementDeclIndex, isNamespaceAware, getSymbolTable,
// isCDATAAttribute, getNotationDecl, setFirstAttributeDeclIndex, putElementNameMapping, isEntityDeclared,
// printElements, printAttributes and printAttribute.
//
// The grammar keeps each kind of declaration in chunked arrays: an index n is chunk n >> 8, slot n & 0xFF,
// 4 chunks of 256 at first. The ensure...Capacity methods make a chunk when it is first used and double the
// outer arrays once the index passes them (the nine resize overloads). Every read and write of a slot is
// at/aset, as the index comes from the caller. The elements, entities and notations are found by name
// through three QNameHashtables, which compare names with == (ledger/xerces-identity.json, interned): the
// scanner passes symbols, so a name that is not the symbol for its text is not found, in the original as in
// a caller that keeps to that rule. getAttributeDeclIndex compares a name with == and then equals, so there
// any String is found.
//
// The content model arrives as the scanner's events (XMLDTDContentModelHandler): each group's operator and
// node indexes are kept on three stacks indexed by fDepth, and each event adds content spec nodes. A node
// is an XMLContentSpec whose Object values are a String (a leaf's name and uri) or an int[1] (a child's
// index); the casts of those values are checked (runtime.javaCheckCast), as the protected methods that add
// nodes take any type and name and a cast of the wrong kind throws ClassCastException. A value is only ever
// a String or an int[]; a String cast of an int[] would be refused by javaCheckCast (it cannot name an
// array's class), and no scenario makes one.
//
// The other casts are not checked (translation-conventions.md, cast C31): fElementDeclTab is package-private,
// and no class of the jar but this one reads or writes it (javap); its two writers, elementDecl and
// attributeDecl, put only XMLElementDecls. A QNameHashtable bucket is a private Object[] that put alone
// writes: an int[] count at 0, then String names and int[] indexes in turn, and its loops keep every index
// inside the bucket.
//
// Kept as the original has them (the first port keeps the original's bugs):
// - buildSyntaxTree tests type 2 twice; the second test's 2 is never reached.
// - getElementContentModelValidator reads the stored type without the 0x80 list flag's mask, which
//   getElementDecl applies, so an element stored with the flag throws its RuntimeException.
// - attributeDecl makes a Hashtable it never reads, and its put of a null enumeration (NOTATION or
//   ENUMERATION with none) throws NullPointerException; an unknown attribute type prints to System.err.
// - endGroup: CFR writes its last line as fNodeIndexStack[fDepth] = n = fNodeIndexStack[fDepth--], which would
//   store at the old depth; the bytecode (javap) reads at the old depth, stores the decremented fDepth, and
//   stores the value at the new one, as Vineflower's text has it.
//
// The (short) casts of a type masked with 0xFFFFFF7F or or-ed with 0x80 are not written: a short masked or
// or-ed so stays a short. The System.arraycopy calls are element loops: each copies an array's whole length
// (or the stack's depth, which equals it) into a new array twice as long, so none of its exceptions can
// arise. The StringBuffer of getContentSpecAsString is passed to appendContentSpec, so it is a
// JavaStringBuffer (translation-conventions.md, StringBuffer); append(Object) is append of
// runtime.javaStringValueOf. The package-private isImmutable is public here, as TypeScript has no package
// access; ChildrenList's fields are public in Java.
import { registerClass } from "../../../../../java/classes.ts";
import { JavaHashtable } from "../../../../../java/Hashtable.ts";
import { aset, at, deref, javaCheckCast, javaStringValueOf, JavaVector, newArray, throwJava } from "../../../../../java/runtime.ts";
import { JavaStringBuffer } from "../../../../../java/StringBuffer.ts";
import { System } from "../../../../../java/system.ts";
import type { SymbolTable } from "../../util/SymbolTable.ts";
import type { Augmentations } from "../../xni/Augmentations.ts";
import type { Grammar } from "../../xni/grammars/Grammar.ts";
import type { XMLGrammarDescription } from "../../xni/grammars/XMLGrammarDescription.ts";
import { QName } from "../../xni/QName.ts";
import type { XMLDTDContentModelHandler } from "../../xni/XMLDTDContentModelHandler.ts";
import type { XMLDTDHandler } from "../../xni/XMLDTDHandler.ts";
import type { XMLLocator } from "../../xni/XMLLocator.ts";
import type { XMLResourceIdentifier } from "../../xni/XMLResourceIdentifier.ts";
import type { XMLString } from "../../xni/XMLString.ts";
import type { DatatypeValidator } from "../dv/DatatypeValidator.ts";
import type { EntityState } from "../validation/EntityState.ts";
import { CMAny } from "./models/CMAny.ts";
import { CMBinOp } from "./models/CMBinOp.ts";
import { CMLeaf } from "./models/CMLeaf.ts";
import type { CMNode } from "./models/CMNode.ts";
import { CMUniOp } from "./models/CMUniOp.ts";
import type { ContentModelValidator } from "./models/ContentModelValidator.ts";
import { DFAContentModel } from "./models/DFAContentModel.ts";
import { MixedContentModel } from "./models/MixedContentModel.ts";
import { SimpleContentModel } from "./models/SimpleContentModel.ts";
import { XMLAttributeDecl } from "./XMLAttributeDecl.ts";
import { XMLContentSpec } from "./XMLContentSpec.ts";
import type { XMLDTDDescription } from "./XMLDTDDescription.ts";
import { XMLElementDecl } from "./XMLElementDecl.ts";
import { XMLEntityDecl } from "./XMLEntityDecl.ts";
import { XMLNotationDecl } from "./XMLNotationDecl.ts";
import { XMLSimpleType } from "./XMLSimpleType.ts";

const isString = (v: unknown): v is string => typeof v === "string";
const isInts = (v: unknown): v is number[] => Array.isArray(v);
/** (String) of a content spec value. */
const str = (o: unknown): string | null => javaCheckCast(o, isString, "java.lang.String");
/** (int[]) of a content spec value. */
const ints = (o: unknown): number[] | null => javaCheckCast(o, isInts, "[I");

type Chunks<T> = (T[] | null)[];

export class DTDGrammar implements XMLDTDHandler, XMLDTDContentModelHandler, EntityState, Grammar {
  static readonly $javaName: string = "org.apache.xerces.impl.dtd.DTDGrammar";

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fCurrentElementIndex:I
  protected fCurrentElementIndex$$DTDGrammar: number = 0;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fCurrentAttributeIndex:I
  protected fCurrentAttributeIndex: number = 0;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fReadingExternalDTD:Z
  protected fReadingExternalDTD: boolean = false;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fSymbolTable:Lorg/apache/xerces/util/SymbolTable;
  private fSymbolTable$$DTDGrammar: SymbolTable | null = null;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fGrammarDescription:Lorg/apache/xerces/impl/dtd/XMLDTDDescription;
  protected fGrammarDescription$$DTDGrammar: XMLDTDDescription | null = null;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fElementDeclCount:I
  private fElementDeclCount: number = 0;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fElementDeclName:[[Lorg/apache/xerces/xni/QName;
  private fElementDeclName: Chunks<QName | null> | null = null;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fElementDeclType:[[S
  private fElementDeclType: Chunks<number> | null = null;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fElementDeclContentSpecIndex:[[I
  private fElementDeclContentSpecIndex: Chunks<number> | null = null;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fElementDeclContentModelValidator:[[Lorg/apache/xerces/impl/dtd/models/ContentModelValidator;
  private fElementDeclContentModelValidator: Chunks<ContentModelValidator | null> | null = null;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fElementDeclFirstAttributeDeclIndex:[[I
  private fElementDeclFirstAttributeDeclIndex: Chunks<number> | null = null;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fElementDeclLastAttributeDeclIndex:[[I
  private fElementDeclLastAttributeDeclIndex: Chunks<number> | null = null;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fAttributeDeclCount:I
  private fAttributeDeclCount: number = 0;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fAttributeDeclName:[[Lorg/apache/xerces/xni/QName;
  private fAttributeDeclName: Chunks<QName | null> | null = null;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fIsImmutable:Z
  private fIsImmutable: boolean = false;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fAttributeDeclType:[[S
  private fAttributeDeclType: Chunks<number> | null = null;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fAttributeDeclEnumeration:[[[Ljava/lang/String;
  private fAttributeDeclEnumeration: Chunks<(string | null)[] | null> | null = null;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fAttributeDeclDefaultType:[[S
  private fAttributeDeclDefaultType: Chunks<number> | null = null;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fAttributeDeclDatatypeValidator:[[Lorg/apache/xerces/impl/dv/DatatypeValidator;
  private fAttributeDeclDatatypeValidator: Chunks<DatatypeValidator | null> | null = null;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fAttributeDeclDefaultValue:[[Ljava/lang/String;
  private fAttributeDeclDefaultValue: Chunks<string | null> | null = null;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fAttributeDeclNonNormalizedDefaultValue:[[Ljava/lang/String;
  private fAttributeDeclNonNormalizedDefaultValue: Chunks<string | null> | null = null;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fAttributeDeclNextAttributeDeclIndex:[[I
  private fAttributeDeclNextAttributeDeclIndex: Chunks<number> | null = null;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fContentSpecCount:I
  private fContentSpecCount: number = 0;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fContentSpecType:[[S
  private fContentSpecType: Chunks<number> | null = null;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fContentSpecValue:[[Ljava/lang/Object;
  private fContentSpecValue: Chunks<unknown> | null = null;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fContentSpecOtherValue:[[Ljava/lang/Object;
  private fContentSpecOtherValue: Chunks<unknown> | null = null;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fEntityCount:I
  private fEntityCount: number = 0;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fEntityName:[[Ljava/lang/String;
  private fEntityName: Chunks<string | null> | null = null;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fEntityValue:[[Ljava/lang/String;
  private fEntityValue: Chunks<string | null> | null = null;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fEntityPublicId:[[Ljava/lang/String;
  private fEntityPublicId: Chunks<string | null> | null = null;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fEntitySystemId:[[Ljava/lang/String;
  private fEntitySystemId: Chunks<string | null> | null = null;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fEntityBaseSystemId:[[Ljava/lang/String;
  private fEntityBaseSystemId: Chunks<string | null> | null = null;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fEntityNotation:[[Ljava/lang/String;
  private fEntityNotation: Chunks<string | null> | null = null;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fEntityIsPE:[[B
  private fEntityIsPE: (Int8Array | null)[] | null = null;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fEntityInExternal:[[B
  private fEntityInExternal: (Int8Array | null)[] | null = null;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fNotationCount:I
  private fNotationCount: number = 0;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fNotationName:[[Ljava/lang/String;
  private fNotationName: Chunks<string | null> | null = null;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fNotationPublicId:[[Ljava/lang/String;
  private fNotationPublicId: Chunks<string | null> | null = null;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fNotationSystemId:[[Ljava/lang/String;
  private fNotationSystemId: Chunks<string | null> | null = null;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fNotationBaseSystemId:[[Ljava/lang/String;
  private fNotationBaseSystemId: Chunks<string | null> | null = null;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fElementIndexMap:Lorg/apache/xerces/impl/dtd/DTDGrammar$QNameHashtable;
  private fElementIndexMap: DTDGrammar$QNameHashtable | null = null;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fEntityIndexMap:Lorg/apache/xerces/impl/dtd/DTDGrammar$QNameHashtable;
  private fEntityIndexMap: DTDGrammar$QNameHashtable | null = null;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fNotationIndexMap:Lorg/apache/xerces/impl/dtd/DTDGrammar$QNameHashtable;
  private fNotationIndexMap: DTDGrammar$QNameHashtable | null = null;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fMixed:Z
  private fMixed$$DTDGrammar: boolean = false;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fQName:Lorg/apache/xerces/xni/QName;
  private fQName$$DTDGrammar: QName | null = null;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fQName2:Lorg/apache/xerces/xni/QName;
  private fQName2: QName | null = null;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fAttributeDecl:Lorg/apache/xerces/impl/dtd/XMLAttributeDecl;
  protected fAttributeDecl: XMLAttributeDecl | null = null;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fLeafCount:I
  private fLeafCount: number = 0;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fEpsilonIndex:I
  private fEpsilonIndex: number = 0;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fElementDecl:Lorg/apache/xerces/impl/dtd/XMLElementDecl;
  private fElementDecl: XMLElementDecl | null = null;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fEntityDecl:Lorg/apache/xerces/impl/dtd/XMLEntityDecl;
  private fEntityDecl$$DTDGrammar: XMLEntityDecl | null = null;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fSimpleType:Lorg/apache/xerces/impl/dtd/XMLSimpleType;
  private fSimpleType: XMLSimpleType | null = null;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fContentSpec:Lorg/apache/xerces/impl/dtd/XMLContentSpec;
  private fContentSpec: XMLContentSpec | null = null;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fElementDeclTab:Ljava/util/Hashtable;
  fElementDeclTab: JavaHashtable<string, XMLElementDecl> | null = null;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fOpStack:[S
  private fOpStack: number[] | null = null;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fNodeIndexStack:[I
  private fNodeIndexStack: number[] | null = null;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fPrevNodeIndexStack:[I
  private fPrevNodeIndexStack: number[] | null = null;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fDepth:I
  private fDepth$$DTDGrammar: number = 0;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fPEntityStack:[Z
  private fPEntityStack: boolean[] | null = null;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fPEDepth:I
  private fPEDepth$$DTDGrammar: number = 0;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fElementDeclIsExternal:[[I
  private fElementDeclIsExternal: Chunks<number> | null = null;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#fAttributeDeclIsExternal:[[I
  private fAttributeDeclIsExternal: Chunks<number> | null = null;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#valueIndex:I
  valueIndex: number = 0;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#prevNodeIndex:I
  prevNodeIndex: number = 0;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#nodeIndex:I
  nodeIndex: number = 0;

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#<init>(Lorg/apache/xerces/util/SymbolTable;Lorg/apache/xerces/impl/dtd/XMLDTDDescription;)V
  protected init$OO(symbolTable: SymbolTable | null, xMLDTDDescription: XMLDTDDescription | null): void {
    // super(): java.lang.Object
    this.fReadingExternalDTD = false;
    this.fGrammarDescription$$DTDGrammar = null;
    this.fElementDeclCount = 0;
    this.fElementDeclName = newArray<(QName | null)[] | null>(4, null);
    this.fElementDeclType = newArray<number[] | null>(4, null);
    this.fElementDeclContentSpecIndex = newArray<number[] | null>(4, null);
    this.fElementDeclContentModelValidator = newArray<(ContentModelValidator | null)[] | null>(4, null);
    this.fElementDeclFirstAttributeDeclIndex = newArray<number[] | null>(4, null);
    this.fElementDeclLastAttributeDeclIndex = newArray<number[] | null>(4, null);
    this.fAttributeDeclCount = 0;
    this.fAttributeDeclName = newArray<(QName | null)[] | null>(4, null);
    this.fIsImmutable = false;
    this.fAttributeDeclType = newArray<number[] | null>(4, null);
    this.fAttributeDeclEnumeration = newArray<((string | null)[] | null)[] | null>(4, null);
    this.fAttributeDeclDefaultType = newArray<number[] | null>(4, null);
    this.fAttributeDeclDatatypeValidator = newArray<(DatatypeValidator | null)[] | null>(4, null);
    this.fAttributeDeclDefaultValue = newArray<(string | null)[] | null>(4, null);
    this.fAttributeDeclNonNormalizedDefaultValue = newArray<(string | null)[] | null>(4, null);
    this.fAttributeDeclNextAttributeDeclIndex = newArray<number[] | null>(4, null);
    this.fContentSpecCount = 0;
    this.fContentSpecType = newArray<number[] | null>(4, null);
    this.fContentSpecValue = newArray<unknown[] | null>(4, null);
    this.fContentSpecOtherValue = newArray<unknown[] | null>(4, null);
    this.fEntityCount = 0;
    this.fEntityName = newArray<(string | null)[] | null>(4, null);
    this.fEntityValue = newArray<(string | null)[] | null>(4, null);
    this.fEntityPublicId = newArray<(string | null)[] | null>(4, null);
    this.fEntitySystemId = newArray<(string | null)[] | null>(4, null);
    this.fEntityBaseSystemId = newArray<(string | null)[] | null>(4, null);
    this.fEntityNotation = newArray<(string | null)[] | null>(4, null);
    this.fEntityIsPE = newArray<Int8Array | null>(4, null);
    this.fEntityInExternal = newArray<Int8Array | null>(4, null);
    this.fNotationCount = 0;
    this.fNotationName = newArray<(string | null)[] | null>(4, null);
    this.fNotationPublicId = newArray<(string | null)[] | null>(4, null);
    this.fNotationSystemId = newArray<(string | null)[] | null>(4, null);
    this.fNotationBaseSystemId = newArray<(string | null)[] | null>(4, null);
    this.fElementIndexMap = DTDGrammar$QNameHashtable.new$();
    this.fEntityIndexMap = DTDGrammar$QNameHashtable.new$();
    this.fNotationIndexMap = DTDGrammar$QNameHashtable.new$();
    this.fQName$$DTDGrammar = QName.new$();
    this.fQName2 = QName.new$();
    this.fAttributeDecl = XMLAttributeDecl.new$();
    this.fLeafCount = 0;
    this.fEpsilonIndex = -1;
    this.fElementDecl = XMLElementDecl.new$();
    this.fEntityDecl$$DTDGrammar = XMLEntityDecl.new$();
    this.fSimpleType = XMLSimpleType.new$();
    this.fContentSpec = XMLContentSpec.new$();
    this.fElementDeclTab = new JavaHashtable<string, XMLElementDecl>();
    this.fOpStack = null;
    this.fNodeIndexStack = null;
    this.fPrevNodeIndexStack = null;
    this.fDepth$$DTDGrammar = 0;
    this.fPEntityStack = newArray<boolean>(4, false);
    this.fPEDepth$$DTDGrammar = 0;
    this.fElementDeclIsExternal = newArray<number[] | null>(4, null);
    this.fAttributeDeclIsExternal = newArray<number[] | null>(4, null);
    this.valueIndex = -1;
    this.prevNodeIndex = -1;
    this.nodeIndex = -1;
    this.fSymbolTable$$DTDGrammar = symbolTable;
    this.fGrammarDescription$$DTDGrammar = xMLDTDDescription;
  }
  static new$OO(symbolTable: SymbolTable | null, xMLDTDDescription: XMLDTDDescription | null): DTDGrammar {
    const o = new DTDGrammar();
    o.init$OO(symbolTable, xMLDTDDescription);
    return o;
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#getGrammarDescription()Lorg/apache/xerces/xni/grammars/XMLGrammarDescription;
  getGrammarDescription(): XMLGrammarDescription | null {
    return this.fGrammarDescription$$DTDGrammar;
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#getElementDeclIsExternal(I)Z
  getElementDeclIsExternal(n: number): boolean {
    if (n < 0) {
      return false;
    }
    const n2 = n >> 8;
    const n3 = n & 0xff;
    return at(at(this.fElementDeclIsExternal, n2), n3) !== 0;
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#getAttributeDeclIsExternal(I)Z
  getAttributeDeclIsExternal(n: number): boolean {
    if (n < 0) {
      return false;
    }
    const n2 = n >> 8;
    const n3 = n & 0xff;
    return at(at(this.fAttributeDeclIsExternal, n2), n3) !== 0;
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#getAttributeDeclIndex(ILjava/lang/String;)I
  getAttributeDeclIndex(n: number, string: string | null): number {
    if (n === -1) {
      return -1;
    }
    let n2 = this.getFirstAttributeDeclIndex(n);
    while (n2 !== -1) {
      this.getAttributeDecl$IO(n2, this.fAttributeDecl);
      if (deref(deref(this.fAttributeDecl).name).rawname === string || deref(string) === this.fAttributeDecl!.name!.rawname) {
        return n2;
      }
      n2 = this.getNextAttributeDeclIndex(n2);
    }
    return -1;
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#startDTD(Lorg/apache/xerces/xni/XMLLocator;Lorg/apache/xerces/xni/Augmentations;)V
  startDTD(_xMLLocator: XMLLocator | null, _augmentations: Augmentations | null): void {
    this.fOpStack = null;
    this.fNodeIndexStack = null;
    this.fPrevNodeIndexStack = null;
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#startParameterEntity(Ljava/lang/String;Lorg/apache/xerces/xni/XMLResourceIdentifier;Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  startParameterEntity(_string: string | null, _xMLResourceIdentifier: XMLResourceIdentifier | null, _string2: string | null, _augmentations: Augmentations | null): void {
    if (this.fPEDepth$$DTDGrammar === deref(this.fPEntityStack).length) {
      const blArray = newArray<boolean>(this.fPEntityStack!.length * 2, false);
      for (let i = 0; i < this.fPEntityStack!.length; i++) blArray[i] = this.fPEntityStack![i]; // System.arraycopy (header)
      this.fPEntityStack = blArray;
    }
    aset(this.fPEntityStack, this.fPEDepth$$DTDGrammar, this.fReadingExternalDTD);
    ++this.fPEDepth$$DTDGrammar;
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#startExternalSubset(Lorg/apache/xerces/xni/XMLResourceIdentifier;Lorg/apache/xerces/xni/Augmentations;)V
  startExternalSubset(_xMLResourceIdentifier: XMLResourceIdentifier | null, _augmentations: Augmentations | null): void {
    this.fReadingExternalDTD = true;
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#endParameterEntity(Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  endParameterEntity(_string: string | null, _augmentations: Augmentations | null): void {
    --this.fPEDepth$$DTDGrammar;
    this.fReadingExternalDTD = at(this.fPEntityStack, this.fPEDepth$$DTDGrammar);
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#endExternalSubset(Lorg/apache/xerces/xni/Augmentations;)V
  endExternalSubset(_augmentations: Augmentations | null): void {
    this.fReadingExternalDTD = false;
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#elementDecl(Ljava/lang/String;Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  elementDecl(string: string | null, string2: string | null, _augmentations: Augmentations | null): void {
    let n: number;
    const xMLElementDecl = deref(this.fElementDeclTab).get(string!);
    if (xMLElementDecl !== null) {
      if (xMLElementDecl.type !== -1) return;
      this.fCurrentElementIndex$$DTDGrammar = this.getElementDeclIndex$S(string);
    } else {
      this.fCurrentElementIndex$$DTDGrammar = this.createElementDecl();
    }
    const xMLElementDecl2 = XMLElementDecl.new$();
    const qName = QName.new$SSSS(null, string, string, null);
    deref(xMLElementDecl2.name).setValues$O(qName);
    xMLElementDecl2.contentModelValidator = null;
    xMLElementDecl2.scope = -1;
    const contentType = deref(string2);
    if (contentType === "EMPTY") {
      xMLElementDecl2.type = 1;
    } else if (contentType === "ANY") {
      xMLElementDecl2.type = 0;
    } else if (contentType.startsWith("(")) {
      xMLElementDecl2.type = contentType.indexOf("#PCDATA") > 0 ? 2 : 3;
    }
    this.fElementDeclTab!.put(string!, xMLElementDecl2);
    this.fElementDecl = xMLElementDecl2;
    if ((this.fDepth$$DTDGrammar === 0 || (this.fDepth$$DTDGrammar === 1 && xMLElementDecl2.type === 2)) && this.fNodeIndexStack !== null) {
      if (xMLElementDecl2.type === 2) {
        n = this.addUniqueLeafNode(null);
        aset(this.fNodeIndexStack, 0, at(this.fNodeIndexStack, 0) === -1 ? n : this.addContentSpecNode$HII(4, n, at(this.fNodeIndexStack, 0)));
      }
      this.setContentSpecIndex(this.fCurrentElementIndex$$DTDGrammar, at(this.fNodeIndexStack, this.fDepth$$DTDGrammar));
    }
    this.setElementDecl(this.fCurrentElementIndex$$DTDGrammar, this.fElementDecl);
    n = this.fCurrentElementIndex$$DTDGrammar >> 8;
    const n2 = this.fCurrentElementIndex$$DTDGrammar & 0xff;
    this.ensureElementDeclCapacity(n);
    aset(at(this.fElementDeclIsExternal, n), n2, this.fReadingExternalDTD ? 1 : 0);
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#attributeDecl(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;[Ljava/lang/String;Ljava/lang/String;Lorg/apache/xerces/xni/XMLString;Lorg/apache/xerces/xni/XMLString;Lorg/apache/xerces/xni/Augmentations;)V
  attributeDecl(
    string: string | null,
    string2: string | null,
    string3: string | null,
    stringArray: readonly (string | null)[] | null,
    string4: string | null,
    xMLString: XMLString | null,
    xMLString2: XMLString | null,
    _augmentations: Augmentations | null,
  ): void {
    if (!deref(this.fElementDeclTab).containsKey(string!)) {
      this.fCurrentElementIndex$$DTDGrammar = this.createElementDecl();
      const xMLElementDecl = XMLElementDecl.new$();
      deref(xMLElementDecl.name).setValues$SSSS(null, string, string, null);
      xMLElementDecl.scope = -1;
      this.fElementDeclTab!.put(string!, xMLElementDecl);
      this.setElementDecl(this.fCurrentElementIndex$$DTDGrammar, xMLElementDecl);
    }
    const n = this.getElementDeclIndex$S(string);
    if (this.getAttributeDeclIndex(n, string2) !== -1) {
      return;
    }
    this.fCurrentAttributeIndex = this.createAttributeDecl();
    const simpleType = deref(this.fSimpleType);
    simpleType.clear();
    if (string4 !== null) {
      if (string4 === "#FIXED") {
        simpleType.defaultType = 1;
      } else if (string4 === "#IMPLIED") {
        simpleType.defaultType = 0;
      } else if (string4 === "#REQUIRED") {
        simpleType.defaultType = 2;
      }
    }
    simpleType.defaultValue = xMLString !== null ? xMLString.toString() : null;
    simpleType.nonNormalizedDefaultValue = xMLString2 !== null ? xMLString2.toString() : null;
    simpleType.enumeration = stringArray as (string | null)[] | null;
    const hashtable = new JavaHashtable<string, (string | null)[]>();
    const attType = deref(string3);
    if (attType === "CDATA") {
      simpleType.type = 0;
    } else if (attType === "ID") {
      simpleType.type = 3;
    } else if (attType.startsWith("IDREF")) {
      simpleType.type = 4;
      if (attType.indexOf("S") > 0) {
        simpleType.list = true;
      }
    } else if (attType === "ENTITIES") {
      simpleType.type = 1;
      simpleType.list = true;
    } else if (attType === "ENTITY") {
      simpleType.type = 1;
    } else if (attType === "NMTOKENS") {
      simpleType.type = 5;
      simpleType.list = true;
    } else if (attType === "NMTOKEN") {
      simpleType.type = 5;
    } else if (attType.startsWith("NOTATION")) {
      simpleType.type = 6;
      hashtable.put("enumeration", simpleType.enumeration!);
    } else if (attType.startsWith("ENUMERATION")) {
      simpleType.type = 2;
      hashtable.put("enumeration", simpleType.enumeration!);
    } else {
      System.err.println("!!! unknown attribute type " + attType);
    }
    deref(this.fQName$$DTDGrammar).setValues$SSSS(null, string2, string2, null);
    deref(this.fAttributeDecl).setValues(this.fQName$$DTDGrammar, this.fSimpleType, false);
    this.setAttributeDecl(n, this.fCurrentAttributeIndex, this.fAttributeDecl);
    const n2 = this.fCurrentAttributeIndex >> 8;
    const n3 = this.fCurrentAttributeIndex & 0xff;
    this.ensureAttributeDeclCapacity(n2);
    aset(at(this.fAttributeDeclIsExternal, n2), n3, this.fReadingExternalDTD ? 1 : 0);
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#internalEntityDecl(Ljava/lang/String;Lorg/apache/xerces/xni/XMLString;Lorg/apache/xerces/xni/XMLString;Lorg/apache/xerces/xni/Augmentations;)V
  internalEntityDecl(string: string | null, xMLString: XMLString | null, _xMLString2: XMLString | null, _augmentations: Augmentations | null): void {
    let n = this.getEntityDeclIndex(string);
    if (n === -1) {
      n = this.createEntityDecl();
      const bl = deref(string).startsWith("%");
      const bl2 = this.fReadingExternalDTD;
      const xMLEntityDecl = XMLEntityDecl.new$();
      xMLEntityDecl.setValues$SSSSSSZZ(string, null, null, null, null, deref(xMLString).toString(), bl, bl2);
      this.setEntityDecl(n, xMLEntityDecl);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#externalEntityDecl(Ljava/lang/String;Lorg/apache/xerces/xni/XMLResourceIdentifier;Lorg/apache/xerces/xni/Augmentations;)V
  externalEntityDecl(string: string | null, xMLResourceIdentifier: XMLResourceIdentifier | null, _augmentations: Augmentations | null): void {
    let n = this.getEntityDeclIndex(string);
    if (n === -1) {
      n = this.createEntityDecl();
      const bl = deref(string).startsWith("%");
      const bl2 = this.fReadingExternalDTD;
      const xMLEntityDecl = XMLEntityDecl.new$();
      xMLEntityDecl.setValues$SSSSSSZZ(
        string,
        deref(xMLResourceIdentifier).getPublicId(),
        xMLResourceIdentifier!.getLiteralSystemId(),
        xMLResourceIdentifier!.getBaseSystemId(),
        null,
        null,
        bl,
        bl2,
      );
      this.setEntityDecl(n, xMLEntityDecl);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#unparsedEntityDecl(Ljava/lang/String;Lorg/apache/xerces/xni/XMLResourceIdentifier;Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  unparsedEntityDecl(string: string | null, xMLResourceIdentifier: XMLResourceIdentifier | null, string2: string | null, _augmentations: Augmentations | null): void {
    const xMLEntityDecl = XMLEntityDecl.new$();
    const bl = deref(string).startsWith("%");
    const bl2 = this.fReadingExternalDTD;
    xMLEntityDecl.setValues$SSSSSSZZ(
      string,
      deref(xMLResourceIdentifier).getPublicId(),
      xMLResourceIdentifier!.getLiteralSystemId(),
      xMLResourceIdentifier!.getBaseSystemId(),
      string2,
      null,
      bl,
      bl2,
    );
    let n = this.getEntityDeclIndex(string);
    if (n === -1) {
      n = this.createEntityDecl();
      this.setEntityDecl(n, xMLEntityDecl);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#notationDecl(Ljava/lang/String;Lorg/apache/xerces/xni/XMLResourceIdentifier;Lorg/apache/xerces/xni/Augmentations;)V
  notationDecl(string: string | null, xMLResourceIdentifier: XMLResourceIdentifier | null, _augmentations: Augmentations | null): void {
    const xMLNotationDecl = XMLNotationDecl.new$();
    xMLNotationDecl.setValues(string, deref(xMLResourceIdentifier).getPublicId(), xMLResourceIdentifier!.getLiteralSystemId(), xMLResourceIdentifier!.getBaseSystemId());
    let n = this.getNotationDeclIndex(string);
    if (n === -1) {
      n = this.createNotationDecl();
      this.setNotationDecl(n, xMLNotationDecl);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#endDTD(Lorg/apache/xerces/xni/Augmentations;)V
  endDTD(_augmentations: Augmentations | null): void {
    this.fIsImmutable = true;
    if (deref(this.fGrammarDescription$$DTDGrammar).getRootName() === null) {
      let n = 0;
      let string: string | null = null;
      const vector = JavaVector.new$() as JavaVector<string | null>;
      for (let n2 = 0; n2 < this.fElementDeclCount; ++n2) {
        const n3 = n2 >> 8;
        n = n2 & 0xff;
        string = deref(at(at(this.fElementDeclName, n3), n)).rawname;
        vector.addElement(string);
      }
      this.fGrammarDescription$$DTDGrammar!.setPossibleRoots(vector);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#textDecl(Ljava/lang/String;Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  textDecl$SSO(_string: string | null, _string2: string | null, _augmentations: Augmentations | null): void {}

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#comment(Lorg/apache/xerces/xni/XMLString;Lorg/apache/xerces/xni/Augmentations;)V
  comment(_xMLString: XMLString | null, _augmentations: Augmentations | null): void {}

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#processingInstruction(Ljava/lang/String;Lorg/apache/xerces/xni/XMLString;Lorg/apache/xerces/xni/Augmentations;)V
  processingInstruction(_string: string | null, _xMLString: XMLString | null, _augmentations: Augmentations | null): void {}

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#startAttlist(Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  startAttlist(_string: string | null, _augmentations: Augmentations | null): void {}

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#endAttlist(Lorg/apache/xerces/xni/Augmentations;)V
  endAttlist(_augmentations: Augmentations | null): void {}

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#startConditional(SLorg/apache/xerces/xni/Augmentations;)V
  startConditional(_s: number, _augmentations: Augmentations | null): void {}

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#ignoredCharacters(Lorg/apache/xerces/xni/XMLString;Lorg/apache/xerces/xni/Augmentations;)V
  ignoredCharacters(_xMLString: XMLString | null, _augmentations: Augmentations | null): void {}

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#endConditional(Lorg/apache/xerces/xni/Augmentations;)V
  endConditional(_augmentations: Augmentations | null): void {}

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#startContentModel(Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  startContentModel$SO(string: string | null, _augmentations: Augmentations | null): void {
    const xMLElementDecl = deref(this.fElementDeclTab).get(string!);
    if (xMLElementDecl !== null) {
      this.fElementDecl = xMLElementDecl;
    }
    this.fDepth$$DTDGrammar = 0;
    this.initializeContentModelStack();
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#startGroup(Lorg/apache/xerces/xni/Augmentations;)V
  startGroup(_augmentations: Augmentations | null): void {
    ++this.fDepth$$DTDGrammar;
    this.initializeContentModelStack();
    this.fMixed$$DTDGrammar = false;
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#pcdata(Lorg/apache/xerces/xni/Augmentations;)V
  pcdata(_augmentations: Augmentations | null): void {
    this.fMixed$$DTDGrammar = true;
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#element(Ljava/lang/String;Lorg/apache/xerces/xni/Augmentations;)V
  element(string: string | null, _augmentations: Augmentations | null): void {
    aset(
      this.fNodeIndexStack,
      this.fDepth$$DTDGrammar,
      this.fMixed$$DTDGrammar
        ? at(this.fNodeIndexStack, this.fDepth$$DTDGrammar) === -1
          ? this.addUniqueLeafNode(string)
          : this.addContentSpecNode$HII(4, at(this.fNodeIndexStack, this.fDepth$$DTDGrammar), this.addUniqueLeafNode(string))
        : this.addContentSpecNode$HS(0, string),
    );
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#separator(SLorg/apache/xerces/xni/Augmentations;)V
  separator(s: number, _augmentations: Augmentations | null): void {
    if (!this.fMixed$$DTDGrammar) {
      if (at(this.fOpStack, this.fDepth$$DTDGrammar) !== 5 && s === 0) {
        if (at(this.fPrevNodeIndexStack, this.fDepth$$DTDGrammar) !== -1) {
          aset(
            this.fNodeIndexStack,
            this.fDepth$$DTDGrammar,
            this.addContentSpecNode$HII(at(this.fOpStack, this.fDepth$$DTDGrammar), at(this.fPrevNodeIndexStack, this.fDepth$$DTDGrammar), at(this.fNodeIndexStack, this.fDepth$$DTDGrammar)),
          );
        }
        aset(this.fPrevNodeIndexStack, this.fDepth$$DTDGrammar, at(this.fNodeIndexStack, this.fDepth$$DTDGrammar));
        aset(this.fOpStack, this.fDepth$$DTDGrammar, 4);
      } else if (at(this.fOpStack, this.fDepth$$DTDGrammar) !== 4 && s === 1) {
        if (at(this.fPrevNodeIndexStack, this.fDepth$$DTDGrammar) !== -1) {
          aset(
            this.fNodeIndexStack,
            this.fDepth$$DTDGrammar,
            this.addContentSpecNode$HII(at(this.fOpStack, this.fDepth$$DTDGrammar), at(this.fPrevNodeIndexStack, this.fDepth$$DTDGrammar), at(this.fNodeIndexStack, this.fDepth$$DTDGrammar)),
          );
        }
        aset(this.fPrevNodeIndexStack, this.fDepth$$DTDGrammar, at(this.fNodeIndexStack, this.fDepth$$DTDGrammar));
        aset(this.fOpStack, this.fDepth$$DTDGrammar, 5);
      }
    }
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#occurrence(SLorg/apache/xerces/xni/Augmentations;)V
  occurrence(s: number, _augmentations: Augmentations | null): void {
    if (!this.fMixed$$DTDGrammar) {
      if (s === 2) {
        aset(this.fNodeIndexStack, this.fDepth$$DTDGrammar, this.addContentSpecNode$HII(1, at(this.fNodeIndexStack, this.fDepth$$DTDGrammar), -1));
      } else if (s === 3) {
        aset(this.fNodeIndexStack, this.fDepth$$DTDGrammar, this.addContentSpecNode$HII(2, at(this.fNodeIndexStack, this.fDepth$$DTDGrammar), -1));
      } else if (s === 4) {
        aset(this.fNodeIndexStack, this.fDepth$$DTDGrammar, this.addContentSpecNode$HII(3, at(this.fNodeIndexStack, this.fDepth$$DTDGrammar), -1));
      }
    }
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#endGroup(Lorg/apache/xerces/xni/Augmentations;)V
  endGroup(_augmentations: Augmentations | null): void {
    if (!this.fMixed$$DTDGrammar) {
      if (at(this.fPrevNodeIndexStack, this.fDepth$$DTDGrammar) !== -1) {
        aset(
          this.fNodeIndexStack,
          this.fDepth$$DTDGrammar,
          this.addContentSpecNode$HII(at(this.fOpStack, this.fDepth$$DTDGrammar), at(this.fPrevNodeIndexStack, this.fDepth$$DTDGrammar), at(this.fNodeIndexStack, this.fDepth$$DTDGrammar)),
        );
      }
      const n = at(this.fNodeIndexStack, this.fDepth$$DTDGrammar--);
      aset(this.fNodeIndexStack, this.fDepth$$DTDGrammar, n);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#any(Lorg/apache/xerces/xni/Augmentations;)V
  any(_augmentations: Augmentations | null): void {}

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#empty(Lorg/apache/xerces/xni/Augmentations;)V
  empty(_augmentations: Augmentations | null): void {}

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#endContentModel(Lorg/apache/xerces/xni/Augmentations;)V
  endContentModel$O(_augmentations: Augmentations | null): void {}

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#getElementDeclIndex(Ljava/lang/String;)I
  getElementDeclIndex$S(string: string | null): number {
    const n = deref(this.fElementIndexMap).get(string);
    return n;
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#getElementDeclIndex(Lorg/apache/xerces/xni/QName;)I
  getElementDeclIndex$O(qName: QName | null): number {
    return this.getElementDeclIndex$S(deref(qName).rawname);
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#getElementDecl(ILorg/apache/xerces/impl/dtd/XMLElementDecl;)Z
  getElementDecl$IO(n: number, xMLElementDecl: XMLElementDecl | null): boolean {
    if (n < 0 || n >= this.fElementDeclCount) {
      return false;
    }
    const n2 = n >> 8;
    const n3 = n & 0xff;
    const decl = deref(xMLElementDecl);
    deref(decl.name).setValues$O(at(at(this.fElementDeclName, n2), n3));
    if (at(at(this.fElementDeclType, n2), n3) === -1) {
      decl.type = -1;
      deref(decl.simpleType).list = false;
    } else {
      decl.type = at(at(this.fElementDeclType, n2), n3) & 0xffffff7f;
      deref(decl.simpleType).list = (at(at(this.fElementDeclType, n2), n3) & 0x80) !== 0;
    }
    if (decl.type === 3 || decl.type === 2) {
      decl.contentModelValidator = this.getElementContentModelValidator(n);
    }
    deref(decl.simpleType).datatypeValidator = null;
    decl.simpleType!.defaultType = -1;
    decl.simpleType!.defaultValue = null;
    return true;
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#getFirstAttributeDeclIndex(I)I
  getFirstAttributeDeclIndex(n: number): number {
    const n2 = n >> 8;
    const n3 = n & 0xff;
    return at(at(this.fElementDeclFirstAttributeDeclIndex, n2), n3);
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#getNextAttributeDeclIndex(I)I
  getNextAttributeDeclIndex(n: number): number {
    const n2 = n >> 8;
    const n3 = n & 0xff;
    return at(at(this.fAttributeDeclNextAttributeDeclIndex, n2), n3);
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#getAttributeDecl(ILorg/apache/xerces/impl/dtd/XMLAttributeDecl;)Z
  getAttributeDecl$IO(n: number, xMLAttributeDecl: XMLAttributeDecl | null): boolean {
    let bl: boolean;
    let s: number;
    if (n < 0 || n >= this.fAttributeDeclCount) {
      return false;
    }
    const n2 = n >> 8;
    const n3 = n & 0xff;
    const decl = deref(xMLAttributeDecl);
    deref(decl.name).setValues$O(at(at(this.fAttributeDeclName, n2), n3));
    if (at(at(this.fAttributeDeclType, n2), n3) === -1) {
      s = -1;
      bl = false;
    } else {
      s = at(at(this.fAttributeDeclType, n2), n3) & 0xffffff7f;
      bl = (at(at(this.fAttributeDeclType, n2), n3) & 0x80) !== 0;
    }
    deref(decl.simpleType).setValues$HSASZHSSO(
      s,
      deref(at(at(this.fAttributeDeclName, n2), n3)).localpart,
      at(at(this.fAttributeDeclEnumeration, n2), n3),
      bl,
      at(at(this.fAttributeDeclDefaultType, n2), n3),
      at(at(this.fAttributeDeclDefaultValue, n2), n3),
      at(at(this.fAttributeDeclNonNormalizedDefaultValue, n2), n3),
      at(at(this.fAttributeDeclDatatypeValidator, n2), n3),
    );
    return true;
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#getEntityDeclIndex(Ljava/lang/String;)I
  getEntityDeclIndex(string: string | null): number {
    if (string === null) {
      return -1;
    }
    return deref(this.fEntityIndexMap).get(string);
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#getEntityDecl(ILorg/apache/xerces/impl/dtd/XMLEntityDecl;)Z
  getEntityDecl(n: number, xMLEntityDecl: XMLEntityDecl | null): boolean {
    if (n < 0 || n >= this.fEntityCount) {
      return false;
    }
    const n2 = n >> 8;
    const n3 = n & 0xff;
    deref(xMLEntityDecl).setValues$SSSSSSZZ(
      at(at(this.fEntityName, n2), n3),
      at(at(this.fEntityPublicId, n2), n3),
      at(at(this.fEntitySystemId, n2), n3),
      at(at(this.fEntityBaseSystemId, n2), n3),
      at(at(this.fEntityNotation, n2), n3),
      at(at(this.fEntityValue, n2), n3),
      at(at(this.fEntityIsPE, n2), n3) !== 0,
      at(at(this.fEntityInExternal, n2), n3) !== 0,
    );
    return true;
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#getNotationDeclIndex(Ljava/lang/String;)I
  getNotationDeclIndex(string: string | null): number {
    if (string === null) {
      return -1;
    }
    return deref(this.fNotationIndexMap).get(string);
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#getContentSpec(ILorg/apache/xerces/impl/dtd/XMLContentSpec;)Z
  getContentSpec(n: number, xMLContentSpec: XMLContentSpec | null): boolean {
    if (n < 0 || n >= this.fContentSpecCount) {
      return false;
    }
    const n2 = n >> 8;
    const n3 = n & 0xff;
    const type = at(at(this.fContentSpecType, n2), n3);
    deref(xMLContentSpec).type = type;
    const value = at(at(this.fContentSpecValue, n2), n3);
    xMLContentSpec!.value = value;
    const otherValue = at(at(this.fContentSpecOtherValue, n2), n3);
    xMLContentSpec!.otherValue = otherValue;
    return true;
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#getContentSpecAsString(I)Ljava/lang/String;
  getContentSpecAsString(n: number): string | null {
    if (n < 0 || n >= this.fElementDeclCount) {
      return null;
    }
    const n2 = n >> 8;
    const n3 = n & 0xff;
    const n4 = at(at(this.fElementDeclContentSpecIndex, n2), n3);
    const xMLContentSpec = XMLContentSpec.new$();
    if (this.getContentSpec(n4, xMLContentSpec)) {
      const stringBuffer = JavaStringBuffer.new$();
      const n5 = xMLContentSpec.type & 0xf;
      switch (n5) {
        case 0: {
          stringBuffer.appendChar(0x28); // '('
          if (xMLContentSpec.value === null && xMLContentSpec.otherValue === null) {
            stringBuffer.append("#PCDATA");
          } else {
            stringBuffer.append(javaStringValueOf(xMLContentSpec.value));
          }
          stringBuffer.appendChar(0x29); // ')'
          break;
        }
        case 1: {
          this.getContentSpec(at(ints(xMLContentSpec.value), 0), xMLContentSpec);
          const s = xMLContentSpec.type;
          if (s === 0) {
            stringBuffer.appendChar(0x28);
            stringBuffer.append(javaStringValueOf(xMLContentSpec.value));
            stringBuffer.appendChar(0x29);
          } else if (s === 3 || s === 2 || s === 1) {
            stringBuffer.appendChar(0x28);
            this.appendContentSpec(xMLContentSpec, stringBuffer, true, n5);
            stringBuffer.appendChar(0x29);
          } else {
            this.appendContentSpec(xMLContentSpec, stringBuffer, true, n5);
          }
          stringBuffer.appendChar(0x3f); // '?'
          break;
        }
        case 2: {
          this.getContentSpec(at(ints(xMLContentSpec.value), 0), xMLContentSpec);
          const s = xMLContentSpec.type;
          if (s === 0) {
            stringBuffer.appendChar(0x28);
            if (xMLContentSpec.value === null && xMLContentSpec.otherValue === null) {
              stringBuffer.append("#PCDATA");
            } else if (xMLContentSpec.otherValue !== null) {
              stringBuffer.append("##any:uri=" + javaStringValueOf(xMLContentSpec.otherValue));
            // Dead in the original: a null value with a null otherValue took the first arm and a non-null otherValue the second, so the value is not null here.
            /* node:coverage ignore next */
            } else if (xMLContentSpec.value === null) { stringBuffer.append("##any"); } else {
              this.appendContentSpec(xMLContentSpec, stringBuffer, true, n5);
            }
            stringBuffer.appendChar(0x29);
          } else if (s === 3 || s === 2 || s === 1) {
            stringBuffer.appendChar(0x28);
            this.appendContentSpec(xMLContentSpec, stringBuffer, true, n5);
            stringBuffer.appendChar(0x29);
          } else {
            this.appendContentSpec(xMLContentSpec, stringBuffer, true, n5);
          }
          stringBuffer.appendChar(0x2a); // '*'
          break;
        }
        case 3: {
          this.getContentSpec(at(ints(xMLContentSpec.value), 0), xMLContentSpec);
          const s = xMLContentSpec.type;
          if (s === 0) {
            stringBuffer.appendChar(0x28);
            if (xMLContentSpec.value === null && xMLContentSpec.otherValue === null) {
              stringBuffer.append("#PCDATA");
            } else if (xMLContentSpec.otherValue !== null) {
              stringBuffer.append("##any:uri=" + javaStringValueOf(xMLContentSpec.otherValue));
            // Dead in the original: a null value with a null otherValue took the first arm and a non-null otherValue the second, so the value is not null here.
            /* node:coverage ignore next */
            } else if (xMLContentSpec.value === null) { stringBuffer.append("##any"); } else {
              stringBuffer.append(javaStringValueOf(xMLContentSpec.value));
            }
            stringBuffer.appendChar(0x29);
          } else if (s === 3 || s === 2 || s === 1) {
            stringBuffer.appendChar(0x28);
            this.appendContentSpec(xMLContentSpec, stringBuffer, true, n5);
            stringBuffer.appendChar(0x29);
          } else {
            this.appendContentSpec(xMLContentSpec, stringBuffer, true, n5);
          }
          stringBuffer.appendChar(0x2b); // '+'
          break;
        }
        case 4:
        case 5: {
          this.appendContentSpec(xMLContentSpec, stringBuffer, true, n5);
          break;
        }
        case 6: {
          stringBuffer.append("##any");
          if (xMLContentSpec.otherValue === null) break;
          stringBuffer.append(":uri=");
          stringBuffer.append(javaStringValueOf(xMLContentSpec.otherValue));
          break;
        }
        case 7: {
          stringBuffer.append("##other:uri=");
          stringBuffer.append(javaStringValueOf(xMLContentSpec.otherValue));
          break;
        }
        case 8: {
          stringBuffer.append("##local");
          break;
        }
        default: {
          stringBuffer.append("???");
        }
      }
      return stringBuffer.toString();
    }
    return null;
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#getElementContentModelValidator(I)Lorg/apache/xerces/impl/dtd/models/ContentModelValidator;
  protected getElementContentModelValidator(n: number): ContentModelValidator | null {
    const n2 = n >> 8;
    const n3 = n & 0xff;
    let contentModelValidator = at(at(this.fElementDeclContentModelValidator, n2), n3);
    if (contentModelValidator !== null) {
      return contentModelValidator;
    }
    const s = at(at(this.fElementDeclType, n2), n3);
    if (s === 4) {
      return null;
    }
    const n4 = at(at(this.fElementDeclContentSpecIndex, n2), n3);
    const xMLContentSpec = XMLContentSpec.new$();
    this.getContentSpec(n4, xMLContentSpec);
    if (s === 2) {
      const childrenList = DTDGrammar$ChildrenList.new$();
      this.contentSpecTree(n4, xMLContentSpec, childrenList);
      contentModelValidator = MixedContentModel.new$AOAIIIZ(childrenList.qname, childrenList.type, 0, childrenList.length, false);
    } else if (s === 3) {
      contentModelValidator = this.createChildModel(n4);
    } else {
      throwJava("RuntimeException", "Unknown content type for a element decl in getElementContentModelValidator() in AbstractDTDGrammar class");
    }
    aset(at(this.fElementDeclContentModelValidator, n2), n3, contentModelValidator);
    return contentModelValidator;
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#createElementDecl()I
  protected createElementDecl(): number {
    const n = this.fElementDeclCount >> 8;
    const n2 = this.fElementDeclCount & 0xff;
    this.ensureElementDeclCapacity(n);
    aset(at(this.fElementDeclName, n), n2, QName.new$());
    aset(at(this.fElementDeclType, n), n2, -1);
    aset(at(this.fElementDeclContentModelValidator, n), n2, null);
    aset(at(this.fElementDeclFirstAttributeDeclIndex, n), n2, -1);
    aset(at(this.fElementDeclLastAttributeDeclIndex, n), n2, -1);
    return this.fElementDeclCount++;
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#setElementDecl(ILorg/apache/xerces/impl/dtd/XMLElementDecl;)V
  protected setElementDecl(n: number, xMLElementDecl: XMLElementDecl | null): void {
    if (n < 0 || n >= this.fElementDeclCount) {
      return;
    }
    const n2 = n >> 8;
    const n3 = n & 0xff;
    const decl = deref(xMLElementDecl);
    const n4 = decl.scope;
    void n4;
    deref(at(at(this.fElementDeclName, n2), n3)).setValues$O(decl.name);
    aset(at(this.fElementDeclType, n2), n3, decl.type);
    aset(at(this.fElementDeclContentModelValidator, n2), n3, decl.contentModelValidator);
    if (deref(decl.simpleType).list) {
      const sArray = at(this.fElementDeclType, n2);
      const n5 = n3;
      aset(sArray, n5, at(sArray, n5) | 0x80);
    }
    deref(this.fElementIndexMap).put(deref(decl.name).rawname, n);
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#setContentSpecIndex(II)V
  protected setContentSpecIndex(n: number, n2: number): void {
    if (n < 0 || n >= this.fElementDeclCount) {
      return;
    }
    const n3 = n >> 8;
    const n4 = n & 0xff;
    aset(at(this.fElementDeclContentSpecIndex, n3), n4, n2);
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#createAttributeDecl()I
  protected createAttributeDecl(): number {
    const n = this.fAttributeDeclCount >> 8;
    const n2 = this.fAttributeDeclCount & 0xff;
    this.ensureAttributeDeclCapacity(n);
    aset(at(this.fAttributeDeclName, n), n2, QName.new$());
    aset(at(this.fAttributeDeclType, n), n2, -1);
    aset(at(this.fAttributeDeclDatatypeValidator, n), n2, null);
    aset(at(this.fAttributeDeclEnumeration, n), n2, null);
    aset(at(this.fAttributeDeclDefaultType, n), n2, 0);
    aset(at(this.fAttributeDeclDefaultValue, n), n2, null);
    aset(at(this.fAttributeDeclNonNormalizedDefaultValue, n), n2, null);
    aset(at(this.fAttributeDeclNextAttributeDeclIndex, n), n2, -1);
    return this.fAttributeDeclCount++;
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#setAttributeDecl(IILorg/apache/xerces/impl/dtd/XMLAttributeDecl;)V
  protected setAttributeDecl(n: number, n2: number, xMLAttributeDecl: XMLAttributeDecl | null): void {
    let n3 = n2 >> 8;
    let n4 = n2 & 0xff;
    const decl = deref(xMLAttributeDecl);
    deref(at(at(this.fAttributeDeclName, n3), n4)).setValues$O(decl.name);
    aset(at(this.fAttributeDeclType, n3), n4, deref(decl.simpleType).type);
    if (decl.simpleType!.list) {
      const sArray = at(this.fAttributeDeclType, n3);
      const n5 = n4;
      aset(sArray, n5, at(sArray, n5) | 0x80);
    }
    aset(at(this.fAttributeDeclEnumeration, n3), n4, decl.simpleType!.enumeration);
    aset(at(this.fAttributeDeclDefaultType, n3), n4, decl.simpleType!.defaultType);
    aset(at(this.fAttributeDeclDatatypeValidator, n3), n4, decl.simpleType!.datatypeValidator);
    aset(at(this.fAttributeDeclDefaultValue, n3), n4, decl.simpleType!.defaultValue);
    aset(at(this.fAttributeDeclNonNormalizedDefaultValue, n3), n4, decl.simpleType!.nonNormalizedDefaultValue);
    const n6 = n >> 8;
    const n7 = n & 0xff;
    let n8 = at(at(this.fElementDeclFirstAttributeDeclIndex, n6), n7);
    while (n8 !== -1) {
      if (n8 === n2) break;
      n3 = n8 >> 8;
      n4 = n8 & 0xff;
      n8 = at(at(this.fAttributeDeclNextAttributeDeclIndex, n3), n4);
    }
    if (n8 === -1) {
      if (at(at(this.fElementDeclFirstAttributeDeclIndex, n6), n7) === -1) {
        aset(at(this.fElementDeclFirstAttributeDeclIndex, n6), n7, n2);
      } else {
        n8 = at(at(this.fElementDeclLastAttributeDeclIndex, n6), n7);
        n3 = n8 >> 8;
        n4 = n8 & 0xff;
        aset(at(this.fAttributeDeclNextAttributeDeclIndex, n3), n4, n2);
      }
      aset(at(this.fElementDeclLastAttributeDeclIndex, n6), n7, n2);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#createContentSpec()I
  protected createContentSpec(): number {
    const n = this.fContentSpecCount >> 8;
    const n2 = this.fContentSpecCount & 0xff;
    this.ensureContentSpecCapacity(n);
    aset(at(this.fContentSpecType, n), n2, -1);
    aset(at(this.fContentSpecValue, n), n2, null);
    aset(at(this.fContentSpecOtherValue, n), n2, null);
    return this.fContentSpecCount++;
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#setContentSpec(ILorg/apache/xerces/impl/dtd/XMLContentSpec;)V
  protected setContentSpec(n: number, xMLContentSpec: XMLContentSpec | null): void {
    const n2 = n >> 8;
    const n3 = n & 0xff;
    const spec = deref(xMLContentSpec);
    aset(at(this.fContentSpecType, n2), n3, spec.type);
    aset(at(this.fContentSpecValue, n2), n3, spec.value);
    aset(at(this.fContentSpecOtherValue, n2), n3, spec.otherValue);
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#createEntityDecl()I
  protected createEntityDecl(): number {
    const n = this.fEntityCount >> 8;
    const n2 = this.fEntityCount & 0xff;
    this.ensureEntityDeclCapacity(n);
    aset(at(this.fEntityIsPE, n), n2, 0);
    aset(at(this.fEntityInExternal, n), n2, 0);
    return this.fEntityCount++;
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#setEntityDecl(ILorg/apache/xerces/impl/dtd/XMLEntityDecl;)V
  protected setEntityDecl(n: number, xMLEntityDecl: XMLEntityDecl | null): void {
    const n2 = n >> 8;
    const n3 = n & 0xff;
    const decl = deref(xMLEntityDecl);
    aset(at(this.fEntityName, n2), n3, decl.name);
    aset(at(this.fEntityValue, n2), n3, decl.value);
    aset(at(this.fEntityPublicId, n2), n3, decl.publicId);
    aset(at(this.fEntitySystemId, n2), n3, decl.systemId);
    aset(at(this.fEntityBaseSystemId, n2), n3, decl.baseSystemId);
    aset(at(this.fEntityNotation, n2), n3, decl.notation);
    aset(at(this.fEntityIsPE, n2), n3, decl.isPE ? 1 : 0);
    aset(at(this.fEntityInExternal, n2), n3, decl.inExternal ? 1 : 0);
    deref(this.fEntityIndexMap).put(decl.name, n);
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#createNotationDecl()I
  protected createNotationDecl(): number {
    const n = this.fNotationCount >> 8;
    const n2 = this.fNotationCount & 0xff;
    void n2;
    this.ensureNotationDeclCapacity(n);
    return this.fNotationCount++;
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#setNotationDecl(ILorg/apache/xerces/impl/dtd/XMLNotationDecl;)V
  protected setNotationDecl(n: number, xMLNotationDecl: XMLNotationDecl | null): void {
    const n2 = n >> 8;
    const n3 = n & 0xff;
    const decl = deref(xMLNotationDecl);
    aset(at(this.fNotationName, n2), n3, decl.name);
    aset(at(this.fNotationPublicId, n2), n3, decl.publicId);
    aset(at(this.fNotationSystemId, n2), n3, decl.systemId);
    aset(at(this.fNotationBaseSystemId, n2), n3, decl.baseSystemId);
    deref(this.fNotationIndexMap).put(decl.name, n);
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#addContentSpecNode(SLjava/lang/String;)I
  protected addContentSpecNode$HS(s: number, string: string | null): number {
    const n = this.createContentSpec();
    deref(this.fContentSpec).setValues$HOO(s, string, null);
    this.setContentSpec(n, this.fContentSpec);
    return n;
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#addUniqueLeafNode(Ljava/lang/String;)I
  protected addUniqueLeafNode(string: string | null): number {
    const n = this.createContentSpec();
    deref(this.fContentSpec).setValues$HOO(0, string, null);
    this.setContentSpec(n, this.fContentSpec);
    return n;
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#addContentSpecNode(SII)I
  protected addContentSpecNode$HII(s: number, n: number, n2: number): number {
    const n3 = this.createContentSpec();
    const nArray = newArray<number>(1, 0);
    const nArray2 = newArray<number>(1, 0);
    nArray[0] = n;
    nArray2[0] = n2;
    deref(this.fContentSpec).setValues$HOO(s, nArray, nArray2);
    this.setContentSpec(n3, this.fContentSpec);
    return n3;
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#initializeContentModelStack()V
  protected initializeContentModelStack(): void {
    if (this.fOpStack === null) {
      this.fOpStack = newArray<number>(8, 0);
      this.fNodeIndexStack = newArray<number>(8, 0);
      this.fPrevNodeIndexStack = newArray<number>(8, 0);
    } else if (this.fDepth$$DTDGrammar === this.fOpStack.length) {
      const sArray = newArray<number>(this.fDepth$$DTDGrammar * 2, 0);
      for (let i = 0; i < this.fDepth$$DTDGrammar; i++) sArray[i] = this.fOpStack[i]; // System.arraycopy (header)
      this.fOpStack = sArray;
      let nArray = newArray<number>(this.fDepth$$DTDGrammar * 2, 0);
      for (let i = 0; i < this.fDepth$$DTDGrammar; i++) nArray[i] = this.fNodeIndexStack![i]; // System.arraycopy (header)
      this.fNodeIndexStack = nArray;
      nArray = newArray<number>(this.fDepth$$DTDGrammar * 2, 0);
      for (let i = 0; i < this.fDepth$$DTDGrammar; i++) nArray[i] = this.fPrevNodeIndexStack![i]; // System.arraycopy (header)
      this.fPrevNodeIndexStack = nArray;
    }
    aset(this.fOpStack, this.fDepth$$DTDGrammar, -1);
    aset(this.fNodeIndexStack, this.fDepth$$DTDGrammar, -1);
    aset(this.fPrevNodeIndexStack, this.fDepth$$DTDGrammar, -1);
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#isImmutable()Z
  isImmutable(): boolean {
    return this.fIsImmutable;
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#appendContentSpec(Lorg/apache/xerces/impl/dtd/XMLContentSpec;Ljava/lang/StringBuffer;ZI)V
  private appendContentSpec(xMLContentSpec: XMLContentSpec, stringBuffer: JavaStringBuffer, bl: boolean, n: number): void {
    const n2 = xMLContentSpec.type & 0xf;
    switch (n2) {
      case 0: {
        if (xMLContentSpec.value === null && xMLContentSpec.otherValue === null) {
          stringBuffer.append("#PCDATA");
          break;
        }
        if (xMLContentSpec.value === null && xMLContentSpec.otherValue !== null) {
          stringBuffer.append("##any:uri=" + javaStringValueOf(xMLContentSpec.otherValue));
          break;
        }
        // Dead in the original: a null value with a null otherValue took the first arm and a non-null otherValue the second, so the value is not null here.
        /* node:coverage ignore next */
        if (xMLContentSpec.value === null) { stringBuffer.append("##any"); break; }
        stringBuffer.append(javaStringValueOf(xMLContentSpec.value));
        break;
      }
      case 1: {
        if (n === 3 || n === 2 || n === 1) {
          this.getContentSpec(at(ints(xMLContentSpec.value), 0), xMLContentSpec);
          stringBuffer.appendChar(0x28);
          this.appendContentSpec(xMLContentSpec, stringBuffer, true, n2);
          stringBuffer.appendChar(0x29);
        } else {
          this.getContentSpec(at(ints(xMLContentSpec.value), 0), xMLContentSpec);
          this.appendContentSpec(xMLContentSpec, stringBuffer, true, n2);
        }
        stringBuffer.appendChar(0x3f);
        break;
      }
      case 2: {
        if (n === 3 || n === 2 || n === 1) {
          this.getContentSpec(at(ints(xMLContentSpec.value), 0), xMLContentSpec);
          stringBuffer.appendChar(0x28);
          this.appendContentSpec(xMLContentSpec, stringBuffer, true, n2);
          stringBuffer.appendChar(0x29);
        } else {
          this.getContentSpec(at(ints(xMLContentSpec.value), 0), xMLContentSpec);
          this.appendContentSpec(xMLContentSpec, stringBuffer, true, n2);
        }
        stringBuffer.appendChar(0x2a);
        break;
      }
      case 3: {
        if (n === 3 || n === 2 || n === 1) {
          stringBuffer.appendChar(0x28);
          this.getContentSpec(at(ints(xMLContentSpec.value), 0), xMLContentSpec);
          this.appendContentSpec(xMLContentSpec, stringBuffer, true, n2);
          stringBuffer.appendChar(0x29);
        } else {
          this.getContentSpec(at(ints(xMLContentSpec.value), 0), xMLContentSpec);
          this.appendContentSpec(xMLContentSpec, stringBuffer, true, n2);
        }
        stringBuffer.appendChar(0x2b);
        break;
      }
      case 4:
      case 5: {
        if (bl) {
          stringBuffer.appendChar(0x28);
        }
        const s = xMLContentSpec.type;
        const n3 = at(ints(xMLContentSpec.otherValue), 0);
        this.getContentSpec(at(ints(xMLContentSpec.value), 0), xMLContentSpec);
        this.appendContentSpec(xMLContentSpec, stringBuffer, xMLContentSpec.type !== s, n2);
        if (s === 4) {
          stringBuffer.appendChar(0x7c); // '|'
        } else {
          stringBuffer.appendChar(0x2c); // ','
        }
        this.getContentSpec(n3, xMLContentSpec);
        this.appendContentSpec(xMLContentSpec, stringBuffer, true, n2);
        if (!bl) break;
        stringBuffer.appendChar(0x29);
        break;
      }
      case 6: {
        stringBuffer.append("##any");
        if (xMLContentSpec.otherValue === null) break;
        stringBuffer.append(":uri=");
        stringBuffer.append(javaStringValueOf(xMLContentSpec.otherValue));
        break;
      }
      case 7: {
        stringBuffer.append("##other:uri=");
        stringBuffer.append(javaStringValueOf(xMLContentSpec.otherValue));
        break;
      }
      case 8: {
        stringBuffer.append("##local");
        break;
      }
      default: {
        stringBuffer.append("???");
      }
    }
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#createChildModel(I)Lorg/apache/xerces/impl/dtd/models/ContentModelValidator;
  private createChildModel(n: number): ContentModelValidator {
    let object: XMLContentSpec;
    const xMLContentSpec = XMLContentSpec.new$();
    this.getContentSpec(n, xMLContentSpec);
    if ((xMLContentSpec.type & 0xf) !== 6 && (xMLContentSpec.type & 0xf) !== 7 && (xMLContentSpec.type & 0xf) !== 8) {
      if (xMLContentSpec.type === 0) {
        if (xMLContentSpec.value === null && xMLContentSpec.otherValue === null) {
          throwJava("RuntimeException", "ImplementationMessages.VAL_NPCD");
        }
        deref(this.fQName$$DTDGrammar).setValues$SSSS(null, str(xMLContentSpec.value), str(xMLContentSpec.value), str(xMLContentSpec.otherValue));
        return SimpleContentModel.new$HOO(xMLContentSpec.type, this.fQName$$DTDGrammar, null);
      }
      if (xMLContentSpec.type === 4 || xMLContentSpec.type === 5) {
        object = XMLContentSpec.new$();
        const xMLContentSpec2 = XMLContentSpec.new$();
        this.getContentSpec(at(ints(xMLContentSpec.value), 0), object);
        this.getContentSpec(at(ints(xMLContentSpec.otherValue), 0), xMLContentSpec2);
        if (object.type === 0 && xMLContentSpec2.type === 0) {
          deref(this.fQName$$DTDGrammar).setValues$SSSS(null, str(object.value), str(object.value), str(object.otherValue));
          deref(this.fQName2).setValues$SSSS(null, str(xMLContentSpec2.value), str(xMLContentSpec2.value), str(xMLContentSpec2.otherValue));
          return SimpleContentModel.new$HOO(xMLContentSpec.type, this.fQName$$DTDGrammar, this.fQName2);
        }
      } else if (xMLContentSpec.type === 1 || xMLContentSpec.type === 2 || xMLContentSpec.type === 3) {
        object = XMLContentSpec.new$();
        this.getContentSpec(at(ints(xMLContentSpec.value), 0), object);
        if (object.type === 0) {
          deref(this.fQName$$DTDGrammar).setValues$SSSS(null, str(object.value), str(object.value), str(object.otherValue));
          return SimpleContentModel.new$HOO(xMLContentSpec.type, this.fQName$$DTDGrammar, null);
        }
      } else {
        throwJava("RuntimeException", "ImplementationMessages.VAL_CST");
      }
    }
    this.fLeafCount = 0;
    this.fLeafCount = 0;
    const cMNode = this.buildSyntaxTree(n, xMLContentSpec);
    return DFAContentModel.new$OIZ(cMNode, this.fLeafCount, false);
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#buildSyntaxTree(ILorg/apache/xerces/impl/dtd/XMLContentSpec;)Lorg/apache/xerces/impl/dtd/models/CMNode;
  private buildSyntaxTree(n: number, xMLContentSpec: XMLContentSpec): CMNode {
    let cMNode: CMNode;
    this.getContentSpec(n, xMLContentSpec);
    if ((xMLContentSpec.type & 0xf) === 6) {
      cMNode = CMAny.new$ISI(xMLContentSpec.type, str(xMLContentSpec.otherValue), this.fLeafCount++);
    } else if ((xMLContentSpec.type & 0xf) === 7) {
      cMNode = CMAny.new$ISI(xMLContentSpec.type, str(xMLContentSpec.otherValue), this.fLeafCount++);
    } else if ((xMLContentSpec.type & 0xf) === 8) {
      cMNode = CMAny.new$ISI(xMLContentSpec.type, null, this.fLeafCount++);
    } else if (xMLContentSpec.type === 0) {
      deref(this.fQName$$DTDGrammar).setValues$SSSS(null, str(xMLContentSpec.value), str(xMLContentSpec.value), str(xMLContentSpec.otherValue));
      cMNode = CMLeaf.new$OI(this.fQName$$DTDGrammar, this.fLeafCount++);
    } else {
      const n2 = at(ints(xMLContentSpec.value), 0);
      const n3 = at(ints(xMLContentSpec.otherValue), 0);
      if (xMLContentSpec.type === 4 || xMLContentSpec.type === 5) {
        cMNode = CMBinOp.new$IOO(xMLContentSpec.type, this.buildSyntaxTree(n2, xMLContentSpec), this.buildSyntaxTree(n3, xMLContentSpec));
      } else if (xMLContentSpec.type === 2) {
        cMNode = CMUniOp.new$IO(xMLContentSpec.type, this.buildSyntaxTree(n2, xMLContentSpec));
      } else if (xMLContentSpec.type === 2 || xMLContentSpec.type === 1 || xMLContentSpec.type === 3) {
        cMNode = CMUniOp.new$IO(xMLContentSpec.type, this.buildSyntaxTree(n2, xMLContentSpec));
      } else {
        throwJava("RuntimeException", "ImplementationMessages.VAL_CST");
      }
    }
    return cMNode;
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#contentSpecTree(ILorg/apache/xerces/impl/dtd/XMLContentSpec;Lorg/apache/xerces/impl/dtd/DTDGrammar$ChildrenList;)V
  private contentSpecTree(n: number, xMLContentSpec: XMLContentSpec, childrenList: DTDGrammar$ChildrenList): void {
    this.getContentSpec(n, xMLContentSpec);
    if (xMLContentSpec.type === 0 || (xMLContentSpec.type & 0xf) === 6 || (xMLContentSpec.type & 0xf) === 8 || (xMLContentSpec.type & 0xf) === 7) {
      if (childrenList.length === deref(childrenList.qname).length) {
        const qNameArray = newArray<QName | null>(childrenList.length * 2, null);
        for (let i = 0; i < childrenList.length; i++) qNameArray[i] = childrenList.qname![i]; // System.arraycopy (header)
        childrenList.qname = qNameArray;
        const nArray = newArray<number>(childrenList.length * 2, 0);
        for (let i = 0; i < childrenList.length; i++) nArray[i] = childrenList.type![i]; // System.arraycopy (header)
        childrenList.type = nArray;
      }
      aset(childrenList.qname, childrenList.length, QName.new$SSSS(null, str(xMLContentSpec.value), str(xMLContentSpec.value), str(xMLContentSpec.otherValue)));
      aset(childrenList.type, childrenList.length, xMLContentSpec.type);
      ++childrenList.length;
      return;
    }
    const n2 = xMLContentSpec.value !== null ? at(ints(xMLContentSpec.value), 0) : -1;
    let n3 = -1;
    if (xMLContentSpec.otherValue === null) {
      return;
    }
    n3 = at(ints(xMLContentSpec.otherValue), 0);
    if (xMLContentSpec.type === 4 || xMLContentSpec.type === 5) {
      this.contentSpecTree(n2, xMLContentSpec, childrenList);
      this.contentSpecTree(n3, xMLContentSpec, childrenList);
      return;
    }
    if (xMLContentSpec.type === 1 || xMLContentSpec.type === 2 || xMLContentSpec.type === 3) {
      this.contentSpecTree(n2, xMLContentSpec, childrenList);
      return;
    }
    throwJava("RuntimeException", "Invalid content spec type seen in contentSpecTree() method of AbstractDTDGrammar class : " + xMLContentSpec.type);
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#ensureElementDeclCapacity(I)V
  private ensureElementDeclCapacity(n: number): void {
    if (n >= deref(this.fElementDeclName).length) {
      this.fElementDeclIsExternal = DTDGrammar.resize$AAII(this.fElementDeclIsExternal, deref(this.fElementDeclIsExternal).length * 2);
      this.fElementDeclName = DTDGrammar.resize$AAQNameI(this.fElementDeclName, this.fElementDeclName!.length * 2);
      this.fElementDeclType = DTDGrammar.resize$AAHI(this.fElementDeclType, deref(this.fElementDeclType).length * 2);
      this.fElementDeclContentModelValidator = DTDGrammar.resize$AAContentModelValidatorI(this.fElementDeclContentModelValidator, deref(this.fElementDeclContentModelValidator).length * 2);
      this.fElementDeclContentSpecIndex = DTDGrammar.resize$AAII(this.fElementDeclContentSpecIndex, deref(this.fElementDeclContentSpecIndex).length * 2);
      this.fElementDeclFirstAttributeDeclIndex = DTDGrammar.resize$AAII(this.fElementDeclFirstAttributeDeclIndex, deref(this.fElementDeclFirstAttributeDeclIndex).length * 2);
      this.fElementDeclLastAttributeDeclIndex = DTDGrammar.resize$AAII(this.fElementDeclLastAttributeDeclIndex, deref(this.fElementDeclLastAttributeDeclIndex).length * 2);
    } else if (at(this.fElementDeclName, n) !== null) {
      return;
    }
    aset(this.fElementDeclIsExternal, n, newArray<number>(256, 0));
    aset(this.fElementDeclName, n, newArray<QName | null>(256, null));
    aset(this.fElementDeclType, n, newArray<number>(256, 0));
    aset(this.fElementDeclContentModelValidator, n, newArray<ContentModelValidator | null>(256, null));
    aset(this.fElementDeclContentSpecIndex, n, newArray<number>(256, 0));
    aset(this.fElementDeclFirstAttributeDeclIndex, n, newArray<number>(256, 0));
    aset(this.fElementDeclLastAttributeDeclIndex, n, newArray<number>(256, 0));
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#ensureAttributeDeclCapacity(I)V
  private ensureAttributeDeclCapacity(n: number): void {
    if (n >= deref(this.fAttributeDeclName).length) {
      this.fAttributeDeclIsExternal = DTDGrammar.resize$AAII(this.fAttributeDeclIsExternal, deref(this.fAttributeDeclIsExternal).length * 2);
      this.fAttributeDeclName = DTDGrammar.resize$AAQNameI(this.fAttributeDeclName, this.fAttributeDeclName!.length * 2);
      this.fAttributeDeclType = DTDGrammar.resize$AAHI(this.fAttributeDeclType, deref(this.fAttributeDeclType).length * 2);
      this.fAttributeDeclEnumeration = DTDGrammar.resize$AAASI(this.fAttributeDeclEnumeration, deref(this.fAttributeDeclEnumeration).length * 2);
      this.fAttributeDeclDefaultType = DTDGrammar.resize$AAHI(this.fAttributeDeclDefaultType, deref(this.fAttributeDeclDefaultType).length * 2);
      this.fAttributeDeclDatatypeValidator = DTDGrammar.resize$AADatatypeValidatorI(this.fAttributeDeclDatatypeValidator, deref(this.fAttributeDeclDatatypeValidator).length * 2);
      this.fAttributeDeclDefaultValue = DTDGrammar.resize$AASI(this.fAttributeDeclDefaultValue, deref(this.fAttributeDeclDefaultValue).length * 2);
      this.fAttributeDeclNonNormalizedDefaultValue = DTDGrammar.resize$AASI(this.fAttributeDeclNonNormalizedDefaultValue, deref(this.fAttributeDeclNonNormalizedDefaultValue).length * 2);
      this.fAttributeDeclNextAttributeDeclIndex = DTDGrammar.resize$AAII(this.fAttributeDeclNextAttributeDeclIndex, deref(this.fAttributeDeclNextAttributeDeclIndex).length * 2);
    } else if (at(this.fAttributeDeclName, n) !== null) {
      return;
    }
    aset(this.fAttributeDeclIsExternal, n, newArray<number>(256, 0));
    aset(this.fAttributeDeclName, n, newArray<QName | null>(256, null));
    aset(this.fAttributeDeclType, n, newArray<number>(256, 0));
    aset(this.fAttributeDeclEnumeration, n, newArray<(string | null)[] | null>(256, null));
    aset(this.fAttributeDeclDefaultType, n, newArray<number>(256, 0));
    aset(this.fAttributeDeclDatatypeValidator, n, newArray<DatatypeValidator | null>(256, null));
    aset(this.fAttributeDeclDefaultValue, n, newArray<string | null>(256, null));
    aset(this.fAttributeDeclNonNormalizedDefaultValue, n, newArray<string | null>(256, null));
    aset(this.fAttributeDeclNextAttributeDeclIndex, n, newArray<number>(256, 0));
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#ensureEntityDeclCapacity(I)V
  private ensureEntityDeclCapacity(n: number): void {
    if (n >= deref(this.fEntityName).length) {
      this.fEntityName = DTDGrammar.resize$AASI(this.fEntityName, this.fEntityName!.length * 2);
      this.fEntityValue = DTDGrammar.resize$AASI(this.fEntityValue, deref(this.fEntityValue).length * 2);
      this.fEntityPublicId = DTDGrammar.resize$AASI(this.fEntityPublicId, deref(this.fEntityPublicId).length * 2);
      this.fEntitySystemId = DTDGrammar.resize$AASI(this.fEntitySystemId, deref(this.fEntitySystemId).length * 2);
      this.fEntityBaseSystemId = DTDGrammar.resize$AASI(this.fEntityBaseSystemId, deref(this.fEntityBaseSystemId).length * 2);
      this.fEntityNotation = DTDGrammar.resize$AASI(this.fEntityNotation, deref(this.fEntityNotation).length * 2);
      this.fEntityIsPE = DTDGrammar.resize$AABI(this.fEntityIsPE, deref(this.fEntityIsPE).length * 2);
      this.fEntityInExternal = DTDGrammar.resize$AABI(this.fEntityInExternal, deref(this.fEntityInExternal).length * 2);
    } else if (at(this.fEntityName, n) !== null) {
      return;
    }
    aset(this.fEntityName, n, newArray<string | null>(256, null));
    aset(this.fEntityValue, n, newArray<string | null>(256, null));
    aset(this.fEntityPublicId, n, newArray<string | null>(256, null));
    aset(this.fEntitySystemId, n, newArray<string | null>(256, null));
    aset(this.fEntityBaseSystemId, n, newArray<string | null>(256, null));
    aset(this.fEntityNotation, n, newArray<string | null>(256, null));
    aset(this.fEntityIsPE, n, new Int8Array(256));
    aset(this.fEntityInExternal, n, new Int8Array(256));
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#ensureNotationDeclCapacity(I)V
  private ensureNotationDeclCapacity(n: number): void {
    if (n >= deref(this.fNotationName).length) {
      this.fNotationName = DTDGrammar.resize$AASI(this.fNotationName, this.fNotationName!.length * 2);
      this.fNotationPublicId = DTDGrammar.resize$AASI(this.fNotationPublicId, deref(this.fNotationPublicId).length * 2);
      this.fNotationSystemId = DTDGrammar.resize$AASI(this.fNotationSystemId, deref(this.fNotationSystemId).length * 2);
      this.fNotationBaseSystemId = DTDGrammar.resize$AASI(this.fNotationBaseSystemId, deref(this.fNotationBaseSystemId).length * 2);
    } else if (at(this.fNotationName, n) !== null) {
      return;
    }
    aset(this.fNotationName, n, newArray<string | null>(256, null));
    aset(this.fNotationPublicId, n, newArray<string | null>(256, null));
    aset(this.fNotationSystemId, n, newArray<string | null>(256, null));
    aset(this.fNotationBaseSystemId, n, newArray<string | null>(256, null));
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#ensureContentSpecCapacity(I)V
  private ensureContentSpecCapacity(n: number): void {
    if (n >= deref(this.fContentSpecType).length) {
      this.fContentSpecType = DTDGrammar.resize$AAHI(this.fContentSpecType, this.fContentSpecType!.length * 2);
      this.fContentSpecValue = DTDGrammar.resize$AAObjectI(this.fContentSpecValue, deref(this.fContentSpecValue).length * 2);
      this.fContentSpecOtherValue = DTDGrammar.resize$AAObjectI(this.fContentSpecOtherValue, deref(this.fContentSpecOtherValue).length * 2);
    } else if (at(this.fContentSpecType, n) !== null) {
      return;
    }
    aset(this.fContentSpecType, n, newArray<number>(256, 0));
    aset(this.fContentSpecValue, n, newArray<unknown>(256, null));
    aset(this.fContentSpecOtherValue, n, newArray<unknown>(256, null));
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#resize([[BI)[[B
  private static resize$AABI(byArray: readonly (Int8Array | null)[] | null, n: number): (Int8Array | null)[] {
    const byArrayArray = newArray<Int8Array | null>(n, null);
    const src = deref(byArray);
    for (let i = 0; i < src.length; i++) byArrayArray[i] = src[i]; // System.arraycopy (header)
    return byArrayArray;
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#resize([[SI)[[S
  private static resize$AAHI(sArray: Chunks<number> | null, n: number): Chunks<number> {
    const sArrayArray = newArray<number[] | null>(n, null);
    const src = deref(sArray);
    for (let i = 0; i < src.length; i++) sArrayArray[i] = src[i]; // System.arraycopy (header)
    return sArrayArray;
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#resize([[II)[[I
  private static resize$AAII(nArray: Chunks<number> | null, n: number): Chunks<number> {
    const nArrayArray = newArray<number[] | null>(n, null);
    const src = deref(nArray);
    for (let i = 0; i < src.length; i++) nArrayArray[i] = src[i]; // System.arraycopy (header)
    return nArrayArray;
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#resize([[Lorg/apache/xerces/impl/dv/DatatypeValidator;I)[[Lorg/apache/xerces/impl/dv/DatatypeValidator;
  private static resize$AADatatypeValidatorI(datatypeValidatorArray: Chunks<DatatypeValidator | null> | null, n: number): Chunks<DatatypeValidator | null> {
    const datatypeValidatorArray2 = newArray<(DatatypeValidator | null)[] | null>(n, null);
    const src = deref(datatypeValidatorArray);
    for (let i = 0; i < src.length; i++) datatypeValidatorArray2[i] = src[i]; // System.arraycopy (header)
    return datatypeValidatorArray2;
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#resize([[Lorg/apache/xerces/impl/dtd/models/ContentModelValidator;I)[[Lorg/apache/xerces/impl/dtd/models/ContentModelValidator;
  private static resize$AAContentModelValidatorI(contentModelValidatorArray: Chunks<ContentModelValidator | null> | null, n: number): Chunks<ContentModelValidator | null> {
    const contentModelValidatorArray2 = newArray<(ContentModelValidator | null)[] | null>(n, null);
    const src = deref(contentModelValidatorArray);
    for (let i = 0; i < src.length; i++) contentModelValidatorArray2[i] = src[i]; // System.arraycopy (header)
    return contentModelValidatorArray2;
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#resize([[Ljava/lang/Object;I)[[Ljava/lang/Object;
  private static resize$AAObjectI(objectArray: Chunks<unknown> | null, n: number): Chunks<unknown> {
    const objectArray2 = newArray<unknown[] | null>(n, null);
    const src = deref(objectArray);
    for (let i = 0; i < src.length; i++) objectArray2[i] = src[i]; // System.arraycopy (header)
    return objectArray2;
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#resize([[Lorg/apache/xerces/xni/QName;I)[[Lorg/apache/xerces/xni/QName;
  private static resize$AAQNameI(qNameArray: Chunks<QName | null> | null, n: number): Chunks<QName | null> {
    const qNameArray2 = newArray<(QName | null)[] | null>(n, null);
    const src = deref(qNameArray);
    for (let i = 0; i < src.length; i++) qNameArray2[i] = src[i]; // System.arraycopy (header)
    return qNameArray2;
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#resize([[Ljava/lang/String;I)[[Ljava/lang/String;
  private static resize$AASI(stringArray: Chunks<string | null> | null, n: number): Chunks<string | null> {
    const stringArray2 = newArray<(string | null)[] | null>(n, null);
    const src = deref(stringArray);
    for (let i = 0; i < src.length; i++) stringArray2[i] = src[i]; // System.arraycopy (header)
    return stringArray2;
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#resize([[[Ljava/lang/String;I)[[[Ljava/lang/String;
  private static resize$AAASI(stringArray: Chunks<(string | null)[] | null> | null, n: number): Chunks<(string | null)[] | null> {
    const stringArray2 = newArray<((string | null)[] | null)[] | null>(n, null);
    const src = deref(stringArray);
    for (let i = 0; i < src.length; i++) stringArray2[i] = src[i]; // System.arraycopy (header)
    return stringArray2;
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar#isEntityUnparsed(Ljava/lang/String;)Z
  isEntityUnparsed(string: string | null): boolean {
    const n = this.getEntityDeclIndex(string);
    if (n > -1) {
      const n2 = n >> 8;
      const n3 = n & 0xff;
      return at(at(this.fEntityNotation, n2), n3) !== null;
    }
    return false;
  }
}

// A static nested class: no this$0.
// @port java:org.apache.xerces.impl.dtd.DTDGrammar$QNameHashtable
export class DTDGrammar$QNameHashtable {
  static readonly $javaName: string = "org.apache.xerces.impl.dtd.DTDGrammar$QNameHashtable";

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar$QNameHashtable#fHashTable:[[Ljava/lang/Object;
  private fHashTable: (unknown[] | null)[] | null = null;

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar$QNameHashtable#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
    this.fHashTable = newArray<unknown[] | null>(101, null);
  }
  static new$(): DTDGrammar$QNameHashtable {
    const o = new DTDGrammar$QNameHashtable();
    o.init$();
    return o;
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar$QNameHashtable#put(Ljava/lang/String;I)V
  put(string: string | null, n: number): void {
    const n2 = (this.hash(string) + 2) % 101;
    let objectArray = at(this.fHashTable, n2);
    if (objectArray === null) {
      objectArray = newArray<unknown>(9, null);
      objectArray[0] = [1];
      objectArray[1] = string;
      objectArray[2] = [n];
      aset(this.fHashTable, n2, objectArray);
    } else {
      let n3: number;
      let n4 = (objectArray[0] as number[])[0];
      let n5 = 1 + 2 * n4;
      if (n5 === objectArray.length) {
        n3 = n4 + 4;
        const objectArray2 = newArray<unknown>(1 + 2 * n3, null);
        for (let i = 0; i < n5; i++) objectArray2[i] = objectArray[i]; // System.arraycopy (header)
        objectArray = objectArray2;
        aset(this.fHashTable, n2, objectArray);
      }
      n3 = 0;
      let n6 = 1;
      for (let n7 = 0; n7 < n4; ++n7) {
        if ((objectArray[n6] as string | null) === string) {
          (objectArray[n6 + 1] as number[])[0] = n;
          n3 = 1;
          break;
        }
        n6 += 2;
      }
      if (n3 === 0) {
        objectArray[n5++] = string;
        objectArray[n5] = [n];
        (objectArray[0] as number[])[0] = ++n4;
      }
    }
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar$QNameHashtable#get(Ljava/lang/String;)I
  get(string: string | null): number {
    const n = (this.hash(string) + 2) % 101;
    const objectArray = at(this.fHashTable, n);
    if (objectArray === null) {
      return -1;
    }
    const n2 = (objectArray[0] as number[])[0];
    let n3 = 1;
    for (let n4 = 0; n4 < n2; ++n4) {
      if ((objectArray[n3] as string | null) === string) {
        return (objectArray[n3 + 1] as number[])[0];
      }
      n3 += 2;
    }
    return -1;
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar$QNameHashtable#hash(Ljava/lang/String;)I
  protected hash(string: string | null): number {
    if (string === null) {
      return 0;
    }
    let n = 0;
    const n2 = string.length;
    for (let n3 = 0; n3 < n2; ++n3) {
      n = (Math.imul(n, 37) + string.charCodeAt(n3)) | 0;
    }
    return n & 0x7ffffff;
  }
}

// A static nested class: no this$0.
// @port java:org.apache.xerces.impl.dtd.DTDGrammar$ChildrenList
// @port-inlined java:org.apache.xerces.impl.dtd.DTDGrammar$ChildrenList#<init>(Lorg/apache/xerces/impl/dtd/DTDGrammar$1;)V -> DTDGrammar.getElementContentModelValidator calls DTDGrammar$ChildrenList.new$ (the synthetic constructor, given a null DTDGrammar$1, only calls the private one)
export class DTDGrammar$ChildrenList {
  static readonly $javaName: string = "org.apache.xerces.impl.dtd.DTDGrammar$ChildrenList";

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar$ChildrenList#length:I
  length: number = 0;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar$ChildrenList#qname:[Lorg/apache/xerces/xni/QName;
  qname: (QName | null)[] | null = null;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammar$ChildrenList#type:[I
  type: number[] | null = null;

  // @port java:org.apache.xerces.impl.dtd.DTDGrammar$ChildrenList#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
    this.length = 0;
    this.qname = newArray<QName | null>(2, null);
    this.type = newArray<number>(2, 0);
  }
  static new$(): DTDGrammar$ChildrenList {
    const o = new DTDGrammar$ChildrenList();
    o.init$();
    return o;
  }
}

registerClass(DTDGrammar);
registerClass(DTDGrammar$QNameHashtable);
registerClass(DTDGrammar$ChildrenList);
