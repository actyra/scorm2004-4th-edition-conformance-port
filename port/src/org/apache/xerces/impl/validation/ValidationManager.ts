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
// Translated from port/decompiled/cfr/xercesImpl/org/apache/xerces/impl/validation/ValidationManager.java (Vineflower's text is
// the same but for its locals).
//
// @port java:org.apache.xerces.impl.validation.ValidationManager
//
// Whole: every member the slice reaches (ledger/xerces-slice.json). #113 translated all but addValidationState
// and setEntityState, which take a ValidationState; they came with it (#118). The SAX parse runs the
// constructor, reset() and setGrammarFound (oracle/sax-touched.json); XMLEntityManager.startEntity reads
// isCachedDTD() on a branch for an external entity, which setCachedDTD decides. isGrammarFound has no caller
// in the parse (only XMLSchemaValidator calls it), so the split test's fixpoint does not require it, and the
// class is held whole (ledger/check.ts R4) rather than split.
//
// fVSs holds what addValidationState adds, so setEntityState's cast to ValidationState cannot fail but for
// null, which addElement keeps and the call through it then throws on (NullPointerException).
import { registerClass } from "../../../../../java/classes.ts";
import { deref, JavaVector } from "../../../../../java/runtime.ts";
import type { EntityState } from "./EntityState.ts";
import type { ValidationState } from "./ValidationState.ts";

export class ValidationManager {
  static readonly $javaName: string = "org.apache.xerces.impl.validation.ValidationManager";

  // @port java:org.apache.xerces.impl.validation.ValidationManager#fVSs:Ljava/util/Vector;
  protected fVSs: JavaVector<ValidationState | null> | null = null;
  // @port java:org.apache.xerces.impl.validation.ValidationManager#fGrammarFound:Z
  protected fGrammarFound: boolean = false;
  // @port java:org.apache.xerces.impl.validation.ValidationManager#fCachedDTD:Z
  protected fCachedDTD: boolean = false;

  // @port java:org.apache.xerces.impl.validation.ValidationManager#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
    this.fVSs = JavaVector.new$() as JavaVector<ValidationState | null>;
    this.fGrammarFound = false;
    this.fCachedDTD = false;
  }
  static new$(): ValidationManager {
    const o = new ValidationManager();
    o.init$();
    return o;
  }

  // @port java:org.apache.xerces.impl.validation.ValidationManager#addValidationState(Lorg/apache/xerces/impl/validation/ValidationState;)V
  addValidationState(validationState: ValidationState | null): void {
    this.fVSs!.addElement(validationState);
  }

  // @port java:org.apache.xerces.impl.validation.ValidationManager#setEntityState(Lorg/apache/xerces/impl/validation/EntityState;)V
  setEntityState(entityState: EntityState | null): void {
    for (let n = this.fVSs!.size() - 1; n >= 0; n--) {
      deref(this.fVSs!.elementAt(n)).setEntityState(entityState); // (ValidationState): header
    }
  }

  // @port java:org.apache.xerces.impl.validation.ValidationManager#setGrammarFound(Z)V
  setGrammarFound(bl: boolean): void {
    this.fGrammarFound = bl;
  }

  // @port java:org.apache.xerces.impl.validation.ValidationManager#isGrammarFound()Z
  isGrammarFound(): boolean {
    return this.fGrammarFound;
  }

  // @port java:org.apache.xerces.impl.validation.ValidationManager#setCachedDTD(Z)V
  setCachedDTD(bl: boolean): void {
    this.fCachedDTD = bl;
  }

  // @port java:org.apache.xerces.impl.validation.ValidationManager#isCachedDTD()Z
  isCachedDTD(): boolean {
    return this.fCachedDTD;
  }

  // @port java:org.apache.xerces.impl.validation.ValidationManager#reset()V
  reset(): void {
    this.fVSs!.removeAllElements();
    this.fGrammarFound = false;
    this.fCachedDTD = false;
  }
}

registerClass(ValidationManager);
