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
// Translated from port/decompiled/vineflower/xercesImpl/org/apache/xerces/dom/PSVIAttrNSImpl.java.
//
// @port java:org.apache.xerces.dom.PSVIAttrNSImpl
//
// The 21 members the slice reaches (ledger/xerces-slice.json); getSchemaDefault is not in it. An attribute that keeps
// what schema validation found for it. Only PSVIDocumentImpl makes one, and only a parse that asks for that document
// class makes a PSVIDocumentImpl.
import { registerClass } from "../../../../java/classes.ts";
import type { StringList } from "../impl/xs/psvi/StringList.ts";
import type { XSAttributeDeclaration } from "../impl/xs/psvi/XSAttributeDeclaration.ts";
import type { XSSimpleTypeDefinition } from "../impl/xs/psvi/XSSimpleTypeDefinition.ts";
import type { XSTypeDefinition } from "../impl/xs/psvi/XSTypeDefinition.ts";
import type { AttributePSVI } from "../xni/psvi/AttributePSVI.ts";
import { AttrNSImpl } from "./AttrNSImpl.ts";
import type { CoreDocumentImpl } from "./CoreDocumentImpl.ts";

export class PSVIAttrNSImpl extends AttrNSImpl implements AttributePSVI {
  static override readonly $javaName: string = "org.apache.xerces.dom.PSVIAttrNSImpl";

  // @port java:org.apache.xerces.dom.PSVIAttrNSImpl#fDeclaration:Lorg/apache/xerces/impl/xs/psvi/XSAttributeDeclaration;
  protected fDeclaration$$PSVIAttrNSImpl: XSAttributeDeclaration | null = null;
  // @port java:org.apache.xerces.dom.PSVIAttrNSImpl#fTypeDecl:Lorg/apache/xerces/impl/xs/psvi/XSTypeDefinition;
  protected fTypeDecl$$PSVIAttrNSImpl: XSTypeDefinition | null = null;
  // @port java:org.apache.xerces.dom.PSVIAttrNSImpl#fSpecified:Z
  protected fSpecified$$PSVIAttrNSImpl: boolean = false;
  // @port java:org.apache.xerces.dom.PSVIAttrNSImpl#fNormalizedValue:Ljava/lang/String;
  protected fNormalizedValue$$PSVIAttrNSImpl: string | null = null;
  // @port java:org.apache.xerces.dom.PSVIAttrNSImpl#fMemberType:Lorg/apache/xerces/impl/xs/psvi/XSSimpleTypeDefinition;
  protected fMemberType$$PSVIAttrNSImpl: XSSimpleTypeDefinition | null = null;
  // @port java:org.apache.xerces.dom.PSVIAttrNSImpl#fValidationAttempted:S
  protected fValidationAttempted$$PSVIAttrNSImpl: number = 0;
  // @port java:org.apache.xerces.dom.PSVIAttrNSImpl#fValidity:S
  protected fValidity$$PSVIAttrNSImpl: number = 0;
  // @port java:org.apache.xerces.dom.PSVIAttrNSImpl#fErrorCodes:Lorg/apache/xerces/impl/xs/psvi/StringList;
  protected fErrorCodes$$PSVIAttrNSImpl: StringList | null = null;
  // @port java:org.apache.xerces.dom.PSVIAttrNSImpl#fValidationContext:Ljava/lang/String;
  protected fValidationContext$$PSVIAttrNSImpl: string | null = null;

  // @port java:org.apache.xerces.dom.PSVIAttrNSImpl#<init>(Lorg/apache/xerces/dom/CoreDocumentImpl;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)V
  protected override init$OSSS(var1: CoreDocumentImpl | null, var2: string | null, var3: string | null, var4: string | null): void {
    super.init$OSSS(var1, var2, var3, var4);
    this.fDeclaration$$PSVIAttrNSImpl = null;
    this.fTypeDecl$$PSVIAttrNSImpl = null;
    this.fSpecified$$PSVIAttrNSImpl = true;
    this.fNormalizedValue$$PSVIAttrNSImpl = null;
    this.fMemberType$$PSVIAttrNSImpl = null;
    this.fValidationAttempted$$PSVIAttrNSImpl = 0;
    this.fValidity$$PSVIAttrNSImpl = 0;
    this.fErrorCodes$$PSVIAttrNSImpl = null;
    this.fValidationContext$$PSVIAttrNSImpl = null;
  }
  static override new$OSSS(var1: CoreDocumentImpl | null, var2: string | null, var3: string | null, var4: string | null): PSVIAttrNSImpl {
    const o = new PSVIAttrNSImpl();
    o.init$OSSS(var1, var2, var3, var4);
    return o;
  }

  // @port java:org.apache.xerces.dom.PSVIAttrNSImpl#<init>(Lorg/apache/xerces/dom/CoreDocumentImpl;Ljava/lang/String;Ljava/lang/String;)V
  protected override init$OSS(var1: CoreDocumentImpl | null, var2: string | null, var3: string | null): void {
    super.init$OSS(var1, var2, var3);
    this.fDeclaration$$PSVIAttrNSImpl = null;
    this.fTypeDecl$$PSVIAttrNSImpl = null;
    this.fSpecified$$PSVIAttrNSImpl = true;
    this.fNormalizedValue$$PSVIAttrNSImpl = null;
    this.fMemberType$$PSVIAttrNSImpl = null;
    this.fValidationAttempted$$PSVIAttrNSImpl = 0;
    this.fValidity$$PSVIAttrNSImpl = 0;
    this.fErrorCodes$$PSVIAttrNSImpl = null;
    this.fValidationContext$$PSVIAttrNSImpl = null;
  }
  static override new$OSS(var1: CoreDocumentImpl | null, var2: string | null, var3: string | null): PSVIAttrNSImpl {
    const o = new PSVIAttrNSImpl();
    o.init$OSS(var1, var2, var3);
    return o;
  }

  // @port java:org.apache.xerces.dom.PSVIAttrNSImpl#getSchemaNormalizedValue()Ljava/lang/String;
  getSchemaNormalizedValue(): string | null {
    return this.fNormalizedValue$$PSVIAttrNSImpl;
  }

  // @port java:org.apache.xerces.dom.PSVIAttrNSImpl#getIsSchemaSpecified()Z
  getIsSchemaSpecified(): boolean {
    return this.fSpecified$$PSVIAttrNSImpl;
  }

  // @port java:org.apache.xerces.dom.PSVIAttrNSImpl#getValidationAttempted()S
  getValidationAttempted(): number {
    return this.fValidationAttempted$$PSVIAttrNSImpl;
  }

  // @port java:org.apache.xerces.dom.PSVIAttrNSImpl#getValidity()S
  getValidity(): number {
    return this.fValidity$$PSVIAttrNSImpl;
  }

  // @port java:org.apache.xerces.dom.PSVIAttrNSImpl#getErrorCodes()Lorg/apache/xerces/impl/xs/psvi/StringList;
  getErrorCodes(): StringList | null {
    return this.fErrorCodes$$PSVIAttrNSImpl;
  }

  // @port java:org.apache.xerces.dom.PSVIAttrNSImpl#getValidationContext()Ljava/lang/String;
  getValidationContext(): string | null {
    return this.fValidationContext$$PSVIAttrNSImpl;
  }

  // @port java:org.apache.xerces.dom.PSVIAttrNSImpl#getTypeDefinition()Lorg/apache/xerces/impl/xs/psvi/XSTypeDefinition;
  getTypeDefinition(): XSTypeDefinition | null {
    return this.fTypeDecl$$PSVIAttrNSImpl;
  }

  // @port java:org.apache.xerces.dom.PSVIAttrNSImpl#getMemberTypeDefinition()Lorg/apache/xerces/impl/xs/psvi/XSSimpleTypeDefinition;
  getMemberTypeDefinition(): XSSimpleTypeDefinition | null {
    return this.fMemberType$$PSVIAttrNSImpl;
  }

  // @port java:org.apache.xerces.dom.PSVIAttrNSImpl#getAttributeDeclaration()Lorg/apache/xerces/impl/xs/psvi/XSAttributeDeclaration;
  getAttributeDeclaration(): XSAttributeDeclaration | null {
    return this.fDeclaration$$PSVIAttrNSImpl;
  }

  // @port java:org.apache.xerces.dom.PSVIAttrNSImpl#setPSVI(Lorg/apache/xerces/xni/psvi/AttributePSVI;)V
  setPSVI$AttributePSVI(var1: AttributePSVI | null): void {
    this.fDeclaration$$PSVIAttrNSImpl = var1!.getAttributeDeclaration();
    this.fValidationContext$$PSVIAttrNSImpl = var1!.getValidationContext();
    this.fValidity$$PSVIAttrNSImpl = var1!.getValidity();
    this.fValidationAttempted$$PSVIAttrNSImpl = var1!.getValidationAttempted();
    this.fErrorCodes$$PSVIAttrNSImpl = var1!.getErrorCodes();
    this.fNormalizedValue$$PSVIAttrNSImpl = var1!.getSchemaNormalizedValue();
    this.fTypeDecl$$PSVIAttrNSImpl = var1!.getTypeDefinition();
    this.fMemberType$$PSVIAttrNSImpl = var1!.getMemberTypeDefinition();
    this.fSpecified$$PSVIAttrNSImpl = var1!.getIsSchemaSpecified();
  }
}

registerClass(PSVIAttrNSImpl);
