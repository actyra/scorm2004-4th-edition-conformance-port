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
// Translated from port/decompiled/vineflower/xercesImpl/org/apache/xerces/dom/PSVIElementNSImpl.java.
//
// @port java:org.apache.xerces.dom.PSVIElementNSImpl
//
// The 26 members the slice reaches (ledger/xerces-slice.json); getSchemaDefault and getIsNil are not in it. An element
// that keeps what schema validation found for it. Only PSVIDocumentImpl makes one.
//
// Kept as the original has it: setPSVI copies everything but whether the element is nil.
import { registerClass } from "../../../../java/classes.ts";
import type { StringList } from "../impl/xs/psvi/StringList.ts";
import type { XSElementDeclaration } from "../impl/xs/psvi/XSElementDeclaration.ts";
import type { XSModel } from "../impl/xs/psvi/XSModel.ts";
import type { XSNotationDeclaration } from "../impl/xs/psvi/XSNotationDeclaration.ts";
import type { XSSimpleTypeDefinition } from "../impl/xs/psvi/XSSimpleTypeDefinition.ts";
import type { XSTypeDefinition } from "../impl/xs/psvi/XSTypeDefinition.ts";
import type { ElementPSVI } from "../xni/psvi/ElementPSVI.ts";
import { ElementNSImpl } from "./ElementNSImpl.ts";
import type { CoreDocumentImpl } from "./CoreDocumentImpl.ts";

export class PSVIElementNSImpl extends ElementNSImpl implements ElementPSVI {
  static override readonly $javaName: string = "org.apache.xerces.dom.PSVIElementNSImpl";

  // @port java:org.apache.xerces.dom.PSVIElementNSImpl#fDeclaration:Lorg/apache/xerces/impl/xs/psvi/XSElementDeclaration;
  protected fDeclaration$$PSVIElementNSImpl: XSElementDeclaration | null = null;
  // @port java:org.apache.xerces.dom.PSVIElementNSImpl#fTypeDecl:Lorg/apache/xerces/impl/xs/psvi/XSTypeDefinition;
  protected fTypeDecl$$PSVIElementNSImpl: XSTypeDefinition | null = null;
  // @port java:org.apache.xerces.dom.PSVIElementNSImpl#fNil:Z
  protected fNil$$PSVIElementNSImpl: boolean = false;
  // @port java:org.apache.xerces.dom.PSVIElementNSImpl#fSpecified:Z
  protected fSpecified$$PSVIElementNSImpl: boolean = false;
  // @port java:org.apache.xerces.dom.PSVIElementNSImpl#fNormalizedValue:Ljava/lang/String;
  protected fNormalizedValue$$PSVIElementNSImpl: string | null = null;
  // @port java:org.apache.xerces.dom.PSVIElementNSImpl#fNotation:Lorg/apache/xerces/impl/xs/psvi/XSNotationDeclaration;
  protected fNotation$$PSVIElementNSImpl: XSNotationDeclaration | null = null;
  // @port java:org.apache.xerces.dom.PSVIElementNSImpl#fMemberType:Lorg/apache/xerces/impl/xs/psvi/XSSimpleTypeDefinition;
  protected fMemberType$$PSVIElementNSImpl: XSSimpleTypeDefinition | null = null;
  // @port java:org.apache.xerces.dom.PSVIElementNSImpl#fValidationAttempted:S
  protected fValidationAttempted$$PSVIElementNSImpl: number = 0;
  // @port java:org.apache.xerces.dom.PSVIElementNSImpl#fValidity:S
  protected fValidity$$PSVIElementNSImpl: number = 0;
  // @port java:org.apache.xerces.dom.PSVIElementNSImpl#fErrorCodes:Lorg/apache/xerces/impl/xs/psvi/StringList;
  protected fErrorCodes$$PSVIElementNSImpl: StringList | null = null;
  // @port java:org.apache.xerces.dom.PSVIElementNSImpl#fValidationContext:Ljava/lang/String;
  protected fValidationContext$$PSVIElementNSImpl: string | null = null;
  // @port java:org.apache.xerces.dom.PSVIElementNSImpl#fSchemaInformation:Lorg/apache/xerces/impl/xs/psvi/XSModel;
  protected fSchemaInformation$$PSVIElementNSImpl: XSModel | null = null;

  // @port java:org.apache.xerces.dom.PSVIElementNSImpl#<init>(Lorg/apache/xerces/dom/CoreDocumentImpl;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)V
  protected override init$OSSS(var1: CoreDocumentImpl | null, var2: string | null, var3: string | null, var4: string | null): void {
    super.init$OSSS(var1, var2, var3, var4);
    this.fDeclaration$$PSVIElementNSImpl = null;
    this.fTypeDecl$$PSVIElementNSImpl = null;
    this.fNil$$PSVIElementNSImpl = false;
    this.fSpecified$$PSVIElementNSImpl = true;
    this.fNormalizedValue$$PSVIElementNSImpl = null;
    this.fNotation$$PSVIElementNSImpl = null;
    this.fMemberType$$PSVIElementNSImpl = null;
    this.fValidationAttempted$$PSVIElementNSImpl = 0;
    this.fValidity$$PSVIElementNSImpl = 0;
    this.fErrorCodes$$PSVIElementNSImpl = null;
    this.fValidationContext$$PSVIElementNSImpl = null;
    this.fSchemaInformation$$PSVIElementNSImpl = null;
  }
  static override new$OSSS(var1: CoreDocumentImpl | null, var2: string | null, var3: string | null, var4: string | null): PSVIElementNSImpl {
    const o = new PSVIElementNSImpl();
    o.init$OSSS(var1, var2, var3, var4);
    return o;
  }

  // @port java:org.apache.xerces.dom.PSVIElementNSImpl#<init>(Lorg/apache/xerces/dom/CoreDocumentImpl;Ljava/lang/String;Ljava/lang/String;)V
  protected override init$OSS(var1: CoreDocumentImpl | null, var2: string | null, var3: string | null): void {
    super.init$OSS(var1, var2, var3);
    this.fDeclaration$$PSVIElementNSImpl = null;
    this.fTypeDecl$$PSVIElementNSImpl = null;
    this.fNil$$PSVIElementNSImpl = false;
    this.fSpecified$$PSVIElementNSImpl = true;
    this.fNormalizedValue$$PSVIElementNSImpl = null;
    this.fNotation$$PSVIElementNSImpl = null;
    this.fMemberType$$PSVIElementNSImpl = null;
    this.fValidationAttempted$$PSVIElementNSImpl = 0;
    this.fValidity$$PSVIElementNSImpl = 0;
    this.fErrorCodes$$PSVIElementNSImpl = null;
    this.fValidationContext$$PSVIElementNSImpl = null;
    this.fSchemaInformation$$PSVIElementNSImpl = null;
  }
  static override new$OSS(var1: CoreDocumentImpl | null, var2: string | null, var3: string | null): PSVIElementNSImpl {
    const o = new PSVIElementNSImpl();
    o.init$OSS(var1, var2, var3);
    return o;
  }

  // @port java:org.apache.xerces.dom.PSVIElementNSImpl#getSchemaNormalizedValue()Ljava/lang/String;
  getSchemaNormalizedValue(): string | null {
    return this.fNormalizedValue$$PSVIElementNSImpl;
  }

  // @port java:org.apache.xerces.dom.PSVIElementNSImpl#getIsSchemaSpecified()Z
  getIsSchemaSpecified(): boolean {
    return this.fSpecified$$PSVIElementNSImpl;
  }

  // @port java:org.apache.xerces.dom.PSVIElementNSImpl#getValidationAttempted()S
  getValidationAttempted(): number {
    return this.fValidationAttempted$$PSVIElementNSImpl;
  }

  // @port java:org.apache.xerces.dom.PSVIElementNSImpl#getValidity()S
  getValidity(): number {
    return this.fValidity$$PSVIElementNSImpl;
  }

  // @port java:org.apache.xerces.dom.PSVIElementNSImpl#getErrorCodes()Lorg/apache/xerces/impl/xs/psvi/StringList;
  getErrorCodes(): StringList | null {
    return this.fErrorCodes$$PSVIElementNSImpl;
  }

  // @port java:org.apache.xerces.dom.PSVIElementNSImpl#getValidationContext()Ljava/lang/String;
  getValidationContext(): string | null {
    return this.fValidationContext$$PSVIElementNSImpl;
  }

  // @port java:org.apache.xerces.dom.PSVIElementNSImpl#getNotation()Lorg/apache/xerces/impl/xs/psvi/XSNotationDeclaration;
  getNotation(): XSNotationDeclaration | null {
    return this.fNotation$$PSVIElementNSImpl;
  }

  // @port java:org.apache.xerces.dom.PSVIElementNSImpl#getTypeDefinition()Lorg/apache/xerces/impl/xs/psvi/XSTypeDefinition;
  getTypeDefinition(): XSTypeDefinition | null {
    return this.fTypeDecl$$PSVIElementNSImpl;
  }

  // @port java:org.apache.xerces.dom.PSVIElementNSImpl#getMemberTypeDefinition()Lorg/apache/xerces/impl/xs/psvi/XSSimpleTypeDefinition;
  getMemberTypeDefinition(): XSSimpleTypeDefinition | null {
    return this.fMemberType$$PSVIElementNSImpl;
  }

  // @port java:org.apache.xerces.dom.PSVIElementNSImpl#getElementDeclaration()Lorg/apache/xerces/impl/xs/psvi/XSElementDeclaration;
  getElementDeclaration(): XSElementDeclaration | null {
    return this.fDeclaration$$PSVIElementNSImpl;
  }

  // @port java:org.apache.xerces.dom.PSVIElementNSImpl#getSchemaInformation()Lorg/apache/xerces/impl/xs/psvi/XSModel;
  getSchemaInformation(): XSModel | null {
    return this.fSchemaInformation$$PSVIElementNSImpl;
  }

  // @port java:org.apache.xerces.dom.PSVIElementNSImpl#setPSVI(Lorg/apache/xerces/xni/psvi/ElementPSVI;)V
  setPSVI$ElementPSVI(var1: ElementPSVI | null): void {
    this.fDeclaration$$PSVIElementNSImpl = var1!.getElementDeclaration();
    this.fNotation$$PSVIElementNSImpl = var1!.getNotation();
    this.fValidationContext$$PSVIElementNSImpl = var1!.getValidationContext();
    this.fTypeDecl$$PSVIElementNSImpl = var1!.getTypeDefinition();
    this.fSchemaInformation$$PSVIElementNSImpl = var1!.getSchemaInformation();
    this.fValidity$$PSVIElementNSImpl = var1!.getValidity();
    this.fValidationAttempted$$PSVIElementNSImpl = var1!.getValidationAttempted();
    this.fErrorCodes$$PSVIElementNSImpl = var1!.getErrorCodes();
    this.fNormalizedValue$$PSVIElementNSImpl = var1!.getSchemaNormalizedValue();
    this.fMemberType$$PSVIElementNSImpl = var1!.getMemberTypeDefinition();
    this.fSpecified$$PSVIElementNSImpl = var1!.getIsSchemaSpecified();
  }
}

registerClass(PSVIElementNSImpl);
