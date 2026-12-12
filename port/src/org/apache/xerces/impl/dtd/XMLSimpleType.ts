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
// Translated from port/decompiled/cfr/xercesImpl/org/apache/xerces/impl/dtd/XMLSimpleType.java (Vineflower's
// text is the same).
//
// @port java:org.apache.xerces.impl.dtd.XMLSimpleType
//
// Whole: every member of the slice. An attribute's type as DTDGrammar keeps it: type 0 CDATA, 1 ENTITY, 2 an
// enumeration, 3 ID, 4 IDREF, 5 NMTOKEN, 6 NOTATION (7 is a named type, which no DTD makes); defaultType 0
// #IMPLIED, 1 #FIXED, 2 #REQUIRED, 3 a plain default. Both setValues copy a non-empty enumeration into a new
// array and keep null for an empty one. The copy is an element loop: System.arraycopy into an array of the
// source's own length, so none of its exceptions can arise.
import { registerClass } from "../../../../../java/classes.ts";
import { deref, newArray } from "../../../../../java/runtime.ts";
import type { DatatypeValidator } from "../dv/DatatypeValidator.ts";

export class XMLSimpleType {
  static readonly $javaName: string = "org.apache.xerces.impl.dtd.XMLSimpleType";

  // @port java:org.apache.xerces.impl.dtd.XMLSimpleType#type:S
  type: number = 0;
  // @port java:org.apache.xerces.impl.dtd.XMLSimpleType#name:Ljava/lang/String;
  name: string | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLSimpleType#enumeration:[Ljava/lang/String;
  enumeration: (string | null)[] | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLSimpleType#list:Z
  list: boolean = false;
  // @port java:org.apache.xerces.impl.dtd.XMLSimpleType#defaultType:S
  defaultType: number = 0;
  // @port java:org.apache.xerces.impl.dtd.XMLSimpleType#defaultValue:Ljava/lang/String;
  defaultValue: string | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLSimpleType#nonNormalizedDefaultValue:Ljava/lang/String;
  nonNormalizedDefaultValue: string | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLSimpleType#datatypeValidator:Lorg/apache/xerces/impl/dv/DatatypeValidator;
  datatypeValidator: DatatypeValidator | null = null;

  // @port java:org.apache.xerces.impl.dtd.XMLSimpleType#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
  }
  static new$(): XMLSimpleType {
    const o = new XMLSimpleType();
    o.init$();
    return o;
  }

  // @port java:org.apache.xerces.impl.dtd.XMLSimpleType#setValues(SLjava/lang/String;[Ljava/lang/String;ZSLjava/lang/String;Ljava/lang/String;Lorg/apache/xerces/impl/dv/DatatypeValidator;)V
  setValues$HSASZHSSO(
    s: number,
    string: string | null,
    stringArray: readonly (string | null)[] | null,
    bl: boolean,
    s2: number,
    string2: string | null,
    string3: string | null,
    datatypeValidator: DatatypeValidator | null,
  ): void {
    this.type = s;
    this.name = string;
    if (stringArray !== null && stringArray.length > 0) {
      this.enumeration = newArray<string | null>(stringArray.length, null);
      for (let i = 0; i < this.enumeration.length; i++) this.enumeration[i] = stringArray[i]; // System.arraycopy (header)
    } else {
      this.enumeration = null;
    }
    this.list = bl;
    this.defaultType = s2;
    this.defaultValue = string2;
    this.nonNormalizedDefaultValue = string3;
    this.datatypeValidator = datatypeValidator;
  }

  // @port java:org.apache.xerces.impl.dtd.XMLSimpleType#setValues(Lorg/apache/xerces/impl/dtd/XMLSimpleType;)V
  setValues$O(xMLSimpleType: XMLSimpleType | null): void {
    const t = deref(xMLSimpleType);
    this.type = t.type;
    this.name = t.name;
    if (t.enumeration !== null && t.enumeration.length > 0) {
      this.enumeration = newArray<string | null>(t.enumeration.length, null);
      for (let i = 0; i < this.enumeration.length; i++) this.enumeration[i] = t.enumeration[i]; // System.arraycopy (header)
    } else {
      this.enumeration = null;
    }
    this.list = t.list;
    this.defaultType = t.defaultType;
    this.defaultValue = t.defaultValue;
    this.nonNormalizedDefaultValue = t.nonNormalizedDefaultValue;
    this.datatypeValidator = t.datatypeValidator;
  }

  // @port java:org.apache.xerces.impl.dtd.XMLSimpleType#clear()V
  clear(): void {
    this.type = -1;
    this.name = null;
    this.enumeration = null;
    this.list = false;
    this.defaultType = -1;
    this.defaultValue = null;
    this.nonNormalizedDefaultValue = null;
    this.datatypeValidator = null;
  }
}

registerClass(XMLSimpleType);
