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
// Translated from port/decompiled/cfr/xercesImpl/org/apache/xerces/impl/dv/dtd/DTDDVFactoryImpl.java
// (Vineflower's text is the same).
//
// @port java:org.apache.xerces.impl.dv.dtd.DTDDVFactoryImpl
//
// Whole: every member of the slice (getBuiltInTypes is not one: nothing calls it). The static initializer
// fills one table of the DTD's attribute types, shared by every instance; DTDDVFactory.getInstance makes an
// instance through Class.forName(...).newInstance() (src/java/Thread.ts), which calls new$.
//
// The original's quirk is kept: ENTITY's entry is a second ENTITYDatatypeValidator, not the one ENTITIES's
// list validator wraps, while IDREF and NMTOKEN share theirs with IDREFS and NMTOKENS. getBuiltInDV's
// (DatatypeValidator) cast cannot fail (translation-conventions.md section 4, C30): fBuiltInTypes is
// package-private, no other class of the jar reads or writes it (javap), and createBuiltInTypes puts
// only DatatypeValidators in it. A null name is Hashtable.get's NullPointerException.
import { registerClass } from "../../../../../../java/classes.ts";
import { JavaHashtable } from "../../../../../../java/Hashtable.ts";
import { deref } from "../../../../../../java/runtime.ts";
import { DTDDVFactory } from "../DTDDVFactory.ts";
import type { DatatypeValidator } from "../DatatypeValidator.ts";
import { ENTITYDatatypeValidator } from "./ENTITYDatatypeValidator.ts";
import { IDDatatypeValidator } from "./IDDatatypeValidator.ts";
import { IDREFDatatypeValidator } from "./IDREFDatatypeValidator.ts";
import { ListDatatypeValidator } from "./ListDatatypeValidator.ts";
import { NMTOKENDatatypeValidator } from "./NMTOKENDatatypeValidator.ts";
import { NOTATIONDatatypeValidator } from "./NOTATIONDatatypeValidator.ts";
import { StringDatatypeValidator } from "./StringDatatypeValidator.ts";

export class DTDDVFactoryImpl extends DTDDVFactory {
  static override readonly $javaName: string = "org.apache.xerces.impl.dv.dtd.DTDDVFactoryImpl";

  // @port java:org.apache.xerces.impl.dv.dtd.DTDDVFactoryImpl#fBuiltInTypes:Ljava/util/Hashtable;
  static fBuiltInTypes: JavaHashtable<string | null, DatatypeValidator> | null = null;

  // @port java:org.apache.xerces.impl.dv.dtd.DTDDVFactoryImpl#<clinit>()V
  static $clinit(): void {
    DTDDVFactoryImpl.fBuiltInTypes = new JavaHashtable<string | null, DatatypeValidator>();
    DTDDVFactoryImpl.createBuiltInTypes();
  }

  // @port java:org.apache.xerces.impl.dv.dtd.DTDDVFactoryImpl#<init>()V
  protected override init$(): void {
    super.init$();
  }
  static new$(): DTDDVFactoryImpl {
    const o = new DTDDVFactoryImpl();
    o.init$();
    return o;
  }

  // @port java:org.apache.xerces.impl.dv.dtd.DTDDVFactoryImpl#getBuiltInDV(Ljava/lang/String;)Lorg/apache/xerces/impl/dv/DatatypeValidator;
  getBuiltInDV(string: string | null): DatatypeValidator | null {
    return deref(DTDDVFactoryImpl.fBuiltInTypes).get(string);
  }

  // @port java:org.apache.xerces.impl.dv.dtd.DTDDVFactoryImpl#createBuiltInTypes()V
  static createBuiltInTypes(): void {
    const table = deref(DTDDVFactoryImpl.fBuiltInTypes);
    table.put("string", StringDatatypeValidator.new$());
    table.put("ID", IDDatatypeValidator.new$());
    const iDREFDatatypeValidator = IDREFDatatypeValidator.new$();
    table.put("IDREF", iDREFDatatypeValidator);
    table.put("IDREFS", ListDatatypeValidator.new$O(iDREFDatatypeValidator));
    const eNTITYDatatypeValidator = ENTITYDatatypeValidator.new$();
    table.put("ENTITY", ENTITYDatatypeValidator.new$());
    table.put("ENTITIES", ListDatatypeValidator.new$O(eNTITYDatatypeValidator));
    table.put("NOTATION", NOTATIONDatatypeValidator.new$());
    const nMTOKENDatatypeValidator = NMTOKENDatatypeValidator.new$();
    table.put("NMTOKEN", nMTOKENDatatypeValidator);
    table.put("NMTOKENS", ListDatatypeValidator.new$O(nMTOKENDatatypeValidator));
  }
}

registerClass(DTDDVFactoryImpl);
