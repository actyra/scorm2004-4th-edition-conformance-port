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
// Translated from port/decompiled/cfr/xercesImpl/org/apache/xerces/impl/dtd/DTDGrammarBucket.java (Vineflower's
// text is the same).
//
// @port java:org.apache.xerces.impl.dtd.DTDGrammarBucket
//
// Whole: every member of the slice. The grammars are a Hashtable keyed by each grammar's XMLDTDDescription,
// so a lookup calls the stored description's hashCode and equals (XMLDTDDescription.ts). The three casts are
// not checked (translation-conventions.md, cast C31): putGrammar's, of what DTDGrammar.getGrammarDescription
// returns, its XMLDTDDescription field; getGrammar's of the description it is given, since XMLDTDDescription is
// the only translated XMLGrammarDescription (its one caller in the jar, XMLDTDValidator, passes one); and of
// the value found, since putGrammar is the table's only writer (fGrammars is protected and no class of the jar
// reads or writes it but this one, javap) and puts only DTDGrammars. The four package-private accessors are
// public here, as TypeScript has no package access.
import { registerClass } from "../../../../../java/classes.ts";
import { JavaHashtable } from "../../../../../java/Hashtable.ts";
import { deref } from "../../../../../java/runtime.ts";
import type { XMLGrammarDescription } from "../../xni/grammars/XMLGrammarDescription.ts";
import type { DTDGrammar } from "./DTDGrammar.ts";
import type { XMLDTDDescription } from "./XMLDTDDescription.ts";

export class DTDGrammarBucket {
  static readonly $javaName: string = "org.apache.xerces.impl.dtd.DTDGrammarBucket";

  // @port java:org.apache.xerces.impl.dtd.DTDGrammarBucket#fGrammars:Ljava/util/Hashtable;
  protected fGrammars: JavaHashtable<XMLDTDDescription, DTDGrammar> | null = null;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammarBucket#fActiveGrammar:Lorg/apache/xerces/impl/dtd/DTDGrammar;
  protected fActiveGrammar: DTDGrammar | null = null;
  // @port java:org.apache.xerces.impl.dtd.DTDGrammarBucket#fIsStandalone:Z
  protected fIsStandalone: boolean = false;

  // @port java:org.apache.xerces.impl.dtd.DTDGrammarBucket#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
    this.fGrammars = new JavaHashtable<XMLDTDDescription, DTDGrammar>();
  }
  static new$(): DTDGrammarBucket {
    const o = new DTDGrammarBucket();
    o.init$();
    return o;
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammarBucket#putGrammar(Lorg/apache/xerces/impl/dtd/DTDGrammar;)V
  putGrammar(dTDGrammar: DTDGrammar | null): void {
    const xMLDTDDescription = deref(dTDGrammar).getGrammarDescription() as XMLDTDDescription | null;
    deref(this.fGrammars).put(xMLDTDDescription!, dTDGrammar!);
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammarBucket#getGrammar(Lorg/apache/xerces/xni/grammars/XMLGrammarDescription;)Lorg/apache/xerces/impl/dtd/DTDGrammar;
  getGrammar(xMLGrammarDescription: XMLGrammarDescription | null): DTDGrammar | null {
    return deref(this.fGrammars).get(xMLGrammarDescription as XMLDTDDescription);
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammarBucket#clear()V
  clear(): void {
    deref(this.fGrammars).clear();
    this.fActiveGrammar = null;
    this.fIsStandalone = false;
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammarBucket#setStandalone(Z)V
  setStandalone(bl: boolean): void {
    this.fIsStandalone = bl;
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammarBucket#getStandalone()Z
  getStandalone(): boolean {
    return this.fIsStandalone;
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammarBucket#setActiveGrammar(Lorg/apache/xerces/impl/dtd/DTDGrammar;)V
  setActiveGrammar(dTDGrammar: DTDGrammar | null): void {
    this.fActiveGrammar = dTDGrammar;
  }

  // @port java:org.apache.xerces.impl.dtd.DTDGrammarBucket#getActiveGrammar()Lorg/apache/xerces/impl/dtd/DTDGrammar;
  getActiveGrammar(): DTDGrammar | null {
    return this.fActiveGrammar;
  }
}

registerClass(DTDGrammarBucket);
