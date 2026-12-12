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
// Translated from port/decompiled/vineflower/xercesImpl/org/apache/xerces/impl/validation/ValidationState.java
// (CFR's text is the same but for its locals).
//
// Split (translation-conventions.md section 2): the members step 2 needs, as scripts/sax-frontier.ts computes
// them (test/xerces-split.test.ts): the static initializer, the constructor, setEntityState, checkIDRefID,
// resetIDTables, isEntityUnparsed, isIdDeclared, addId, addIdRef and getSymbol, with all nine fields. The other
// five setters, the three need... methods and getURI, which the slice also lists, wait for a later step; reset()
// and isEntityDeclared are outside the slice. So nothing translated sets fSymbolTable, and the parse never takes getSymbol's SymbolTable arm; the call
// scenarios reach it by setting the field (oracle/scenarios/xerces-utilities.ts).
//
// The two Hashtables are JavaHashtable (src/java/Hashtable.ts), whose keys() enumerates in Java 8's bucket
// order, so checkIDRefID names the same undeclared IDREF Java's does when there are several. A null name is a
// NullPointerException in each of their methods, as in Java's.
//
// fNullValue is a new java.lang.Object, used only as the value the tables map each name to (Hashtable refuses
// a null value): a frozen empty object here, which nothing reads back or compares.
//
// getSymbol's s.intern() is dropped (ledger/jdk-shims.json); the null check it makes is kept with deref.
import { registerClass } from "../../../../../java/classes.ts";
import { JavaHashtable } from "../../../../../java/Hashtable.ts";
import { deref } from "../../../../../java/runtime.ts";
import type { ValidationContext } from "../dv/ValidationContext.ts";
import type { NamespaceSupport } from "../../util/NamespaceSupport.ts";
import type { SymbolTable } from "../../util/SymbolTable.ts";
import type { EntityState } from "./EntityState.ts";

export class ValidationState implements ValidationContext {
  static readonly $javaName: string = "org.apache.xerces.impl.validation.ValidationState";

  // @port java:org.apache.xerces.impl.validation.ValidationState#fExtraChecking:Z
  private fExtraChecking: boolean = false;
  // @port java:org.apache.xerces.impl.validation.ValidationState#fFacetChecking:Z
  private fFacetChecking: boolean = false;
  // @port java:org.apache.xerces.impl.validation.ValidationState#fNormalize:Z
  private fNormalize: boolean = false;
  // @port java:org.apache.xerces.impl.validation.ValidationState#fEntityState:Lorg/apache/xerces/impl/validation/EntityState;
  private fEntityState: EntityState | null = null;
  // @port java:org.apache.xerces.impl.validation.ValidationState#fNamespaceSupport:Lorg/apache/xerces/util/NamespaceSupport;
  private fNamespaceSupport: NamespaceSupport | null = null;
  // @port java:org.apache.xerces.impl.validation.ValidationState#fSymbolTable:Lorg/apache/xerces/util/SymbolTable;
  private fSymbolTable: SymbolTable | null = null;
  // @port java:org.apache.xerces.impl.validation.ValidationState#fIdTable:Ljava/util/Hashtable;
  private fIdTable: JavaHashtable<string, object> | null = null;
  // @port java:org.apache.xerces.impl.validation.ValidationState#fIdRefTable:Ljava/util/Hashtable;
  private fIdRefTable: JavaHashtable<string, object> | null = null;
  // @port java:org.apache.xerces.impl.validation.ValidationState#fNullValue:Ljava/lang/Object;
  private static fNullValue: object | null = null;

  // @port java:org.apache.xerces.impl.validation.ValidationState#<clinit>()V
  static $clinit(): void {
    ValidationState.fNullValue = Object.freeze({}); // new Object() (header)
  }

  // @port java:org.apache.xerces.impl.validation.ValidationState#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
    this.fExtraChecking = true;
    this.fFacetChecking = true;
    this.fNormalize = true;
    this.fEntityState = null;
    this.fNamespaceSupport = null;
    this.fSymbolTable = null;
    this.fIdTable = new JavaHashtable<string, object>();
    this.fIdRefTable = new JavaHashtable<string, object>();
  }
  static new$(): ValidationState {
    const o = new ValidationState();
    o.init$();
    return o;
  }

  // @port java:org.apache.xerces.impl.validation.ValidationState#setEntityState(Lorg/apache/xerces/impl/validation/EntityState;)V
  setEntityState(entityState: EntityState | null): void {
    this.fEntityState = entityState;
  }

  // @port java:org.apache.xerces.impl.validation.ValidationState#checkIDRefID()Ljava/lang/String;
  checkIDRefID(): string | null {
    const enumeration = this.fIdRefTable!.keys();
    while (enumeration.hasMoreElements()) {
      const string = enumeration.nextElement();
      if (!this.fIdTable!.containsKey(string)) {
        return string;
      }
    }
    return null;
  }

  // @port java:org.apache.xerces.impl.validation.ValidationState#resetIDTables()V
  resetIDTables(): void {
    this.fIdTable!.clear();
    this.fIdRefTable!.clear();
  }

  // @port java:org.apache.xerces.impl.validation.ValidationState#isEntityUnparsed(Ljava/lang/String;)Z
  isEntityUnparsed(string: string | null): boolean {
    return this.fEntityState !== null ? this.fEntityState.isEntityUnparsed(this.getSymbol(string)) : false;
  }

  // @port java:org.apache.xerces.impl.validation.ValidationState#isIdDeclared(Ljava/lang/String;)Z
  isIdDeclared(string: string | null): boolean {
    return this.fIdTable!.containsKey(string!);
  }

  // @port java:org.apache.xerces.impl.validation.ValidationState#addId(Ljava/lang/String;)V
  addId(string: string | null): void {
    this.fIdTable!.put(string!, ValidationState.fNullValue!);
  }

  // @port java:org.apache.xerces.impl.validation.ValidationState#addIdRef(Ljava/lang/String;)V
  addIdRef(string: string | null): void {
    this.fIdRefTable!.put(string!, ValidationState.fNullValue!);
  }

  // @port java:org.apache.xerces.impl.validation.ValidationState#getSymbol(Ljava/lang/String;)Ljava/lang/String;
  getSymbol(string: string | null): string | null {
    return this.fSymbolTable !== null ? this.fSymbolTable.addSymbol$S(string) : deref(string); // .intern() dropped (header)
  }
}

registerClass(ValidationState);
