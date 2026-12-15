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
// Translated from port/decompiled/vineflower/xercesImpl/org/apache/xerces/util/XMLAttributesImpl.java (CFR's text
// is the same but for addAttribute, where CFR reuses one local for the new Attribute[] and then an Attribute, a
// decompiler's type confusion the bytecode does not have).
//
// @port java:org.apache.xerces.util.XMLAttributesImpl
//
// Whole: every member the slice reaches (ledger/xerces-slice.json); the class's other methods are outside it.
// Attribute, a static nested class, is whole too.
//
// getType(int) gives NMTOKEN for an enumeration, whose type the scanner keeps as its list in parentheses.
//
// fAttributes and fAugmentations are Java arrays: JavaScript arrays read and written through at() and aset(),
// so an index outside one throws ArrayIndexOutOfBoundsException with the index, as the JVM's did. The two
// System.arraycopy calls of each method are element loops: the growth copies the whole old array into a
// longer one, and removeAttributeAt moves elements down within one array (a forward loop, as a copy through a
// temporary array gives) only after reading fAttributes[n] has thrown for a negative n, and fLength never
// exceeds the arrays' length, so each range is inside both arrays and none of arraycopy's exceptions can
// arise (ledger/jdk-shims.json).
//
// Kept as the original has them: removeAttributeAt decrements fLength even when the index is past the end,
// so fLength can go negative and a later addAttribute then indexes the arrays with it.
//
// getIndex(String, String) compares namespace URIs by reference in Java (==); every URI is a symbol, an interned
// constant or null (ledger/xerces-identity.json), so === gives the same answers.
import { registerClass } from "../../../../java/classes.ts";
import { at, aset, deref } from "../../../../java/runtime.ts";
import type { Augmentations } from "../xni/Augmentations.ts";
import { QName } from "../xni/QName.ts";
import type { XMLAttributes } from "../xni/XMLAttributes.ts";
import { AugmentationsImpl } from "./AugmentationsImpl.ts";

export class XMLAttributesImpl implements XMLAttributes {
  static readonly $javaName: string = "org.apache.xerces.util.XMLAttributesImpl";

  // @port java:org.apache.xerces.util.XMLAttributesImpl#fNamespaces:Z
  protected fNamespaces: boolean = false;
  // @port java:org.apache.xerces.util.XMLAttributesImpl#fLength:I
  protected fLength: number = 0;
  // @port java:org.apache.xerces.util.XMLAttributesImpl#fAttributes:[Lorg/apache/xerces/util/XMLAttributesImpl$Attribute;
  protected fAttributes$$XMLAttributesImpl: XMLAttributesImpl$Attribute[] | null = null;
  // @port java:org.apache.xerces.util.XMLAttributesImpl#fAugmentations:[Lorg/apache/xerces/xni/Augmentations;
  protected fAugmentations$$XMLAttributesImpl: Augmentations[] | null = null;

  // @port java:org.apache.xerces.util.XMLAttributesImpl#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
    this.fNamespaces = true;
    this.fAttributes$$XMLAttributesImpl = new Array<XMLAttributesImpl$Attribute>(4);
    this.fAugmentations$$XMLAttributesImpl = new Array<Augmentations>(4);
    for (let n = 0; n < this.fAttributes$$XMLAttributesImpl.length; n++) {
      this.fAttributes$$XMLAttributesImpl[n] = XMLAttributesImpl$Attribute.new$();
      this.fAugmentations$$XMLAttributesImpl[n] = AugmentationsImpl.new$();
    }
  }
  static new$(): XMLAttributesImpl {
    const o = new XMLAttributesImpl();
    o.init$();
    return o;
  }

  // @port java:org.apache.xerces.util.XMLAttributesImpl#setNamespaces(Z)V
  setNamespaces(bl: boolean): void {
    this.fNamespaces = bl;
  }

  // @port java:org.apache.xerces.util.XMLAttributesImpl#addAttribute(Lorg/apache/xerces/xni/QName;Ljava/lang/String;Ljava/lang/String;)I
  addAttribute(qName: QName | null, string: string | null, string2: string | null): number {
    const q = deref(qName);
    let n = q.uri !== null && q.uri !== "" ? this.getIndex$SS(q.uri, q.localpart) : this.getIndex$S(q.rawname);
    if (n === -1) {
      n = this.fLength;
      if (this.fLength++ === this.fAttributes$$XMLAttributesImpl!.length) {
        const attributeArray = new Array<XMLAttributesImpl$Attribute>(this.fAttributes$$XMLAttributesImpl!.length + 4);
        const augmentationsArray = new Array<Augmentations>(this.fAttributes$$XMLAttributesImpl!.length + 4);
        for (let i = 0; i < this.fAttributes$$XMLAttributesImpl!.length; i++) attributeArray[i] = this.fAttributes$$XMLAttributesImpl![i]; // System.arraycopy (header)
        for (let i = 0; i < this.fAttributes$$XMLAttributesImpl!.length; i++) augmentationsArray[i] = this.fAugmentations$$XMLAttributesImpl![i]; // System.arraycopy (header)
        for (let i = this.fAttributes$$XMLAttributesImpl!.length; i < attributeArray.length; i++) {
          attributeArray[i] = XMLAttributesImpl$Attribute.new$();
          augmentationsArray[i] = AugmentationsImpl.new$();
        }
        this.fAttributes$$XMLAttributesImpl = attributeArray;
        this.fAugmentations$$XMLAttributesImpl = augmentationsArray;
      }
    }
    at(this.fAugmentations$$XMLAttributesImpl, n).clear();
    const attribute = at(this.fAttributes$$XMLAttributesImpl, n);
    deref(attribute.name).setValues$O(q);
    attribute.type = string;
    attribute.value = string2;
    attribute.nonNormalizedValue = string2;
    attribute.specified = false;
    return n;
  }

  // @port java:org.apache.xerces.util.XMLAttributesImpl#removeAllAttributes()V
  removeAllAttributes(): void {
    this.fLength = 0;
  }

  // @port java:org.apache.xerces.util.XMLAttributesImpl#removeAttributeAt(I)V
  removeAttributeAt(n: number): void {
    if (n < this.fLength - 1) {
      const attribute = at(this.fAttributes$$XMLAttributesImpl, n);
      const augmentations = at(this.fAugmentations$$XMLAttributesImpl, n);
      for (let i = 0; i < this.fLength - n - 1; i++) this.fAttributes$$XMLAttributesImpl![n + i] = this.fAttributes$$XMLAttributesImpl![n + 1 + i]; // System.arraycopy (header)
      for (let i = 0; i < this.fLength - n - 1; i++) this.fAugmentations$$XMLAttributesImpl![n + i] = this.fAugmentations$$XMLAttributesImpl![n + 1 + i]; // System.arraycopy (header)
      aset(this.fAttributes$$XMLAttributesImpl, this.fLength - 1, attribute);
      aset(this.fAugmentations$$XMLAttributesImpl, this.fLength - 1, augmentations);
    }
    --this.fLength;
  }

  // @port java:org.apache.xerces.util.XMLAttributesImpl#setName(ILorg/apache/xerces/xni/QName;)V
  setName(n: number, qName: QName | null): void {
    deref(at(this.fAttributes$$XMLAttributesImpl, n).name).setValues$O(qName);
  }

  // @port java:org.apache.xerces.util.XMLAttributesImpl#getName(ILorg/apache/xerces/xni/QName;)V
  getName$IO(n: number, qName: QName | null): void {
    deref(qName).setValues$O(at(this.fAttributes$$XMLAttributesImpl, n).name);
  }

  // @port java:org.apache.xerces.util.XMLAttributesImpl#setType(ILjava/lang/String;)V
  setType(n: number, string: string | null): void {
    at(this.fAttributes$$XMLAttributesImpl, n).type = string;
  }

  // @port java:org.apache.xerces.util.XMLAttributesImpl#setValue(ILjava/lang/String;)V
  setValue(n: number, string: string | null): void {
    const attribute = at(this.fAttributes$$XMLAttributesImpl, n);
    attribute.value = string;
    attribute.nonNormalizedValue = string;
  }

  // @port java:org.apache.xerces.util.XMLAttributesImpl#setNonNormalizedValue(ILjava/lang/String;)V
  setNonNormalizedValue(n: number, string: string | null): void {
    if (string === null) {
      string = at(this.fAttributes$$XMLAttributesImpl, n).value;
    }
    at(this.fAttributes$$XMLAttributesImpl, n).nonNormalizedValue = string;
  }

  // @port java:org.apache.xerces.util.XMLAttributesImpl#getNonNormalizedValue(I)Ljava/lang/String;
  getNonNormalizedValue(n: number): string | null {
    const string = at(this.fAttributes$$XMLAttributesImpl, n).nonNormalizedValue;
    return string;
  }

  // @port java:org.apache.xerces.util.XMLAttributesImpl#setSpecified(IZ)V
  setSpecified(n: number, bl: boolean): void {
    at(this.fAttributes$$XMLAttributesImpl, n).specified = bl;
  }

  // @port java:org.apache.xerces.util.XMLAttributesImpl#isSpecified(I)Z
  isSpecified(n: number): boolean {
    return at(this.fAttributes$$XMLAttributesImpl, n).specified;
  }

  // @port java:org.apache.xerces.util.XMLAttributesImpl#getLength()I
  getLength(): number {
    return this.fLength;
  }

  // @port java:org.apache.xerces.util.XMLAttributesImpl#getType(I)Ljava/lang/String;
  getType$I(n: number): string | null {
    if (n < 0 || n >= this.fLength) {
      return null;
    }
    const string = deref(at(this.fAttributes$$XMLAttributesImpl, n).type);
    if (string.indexOf("(") === 0 && string.lastIndexOf(")") === string.length - 1) {
      return "NMTOKEN";
    }
    return string;
  }

  // @port java:org.apache.xerces.util.XMLAttributesImpl#getValue(Ljava/lang/String;)Ljava/lang/String;
  getValue$S(string: string | null): string | null {
    const n = this.getIndex$S(string);
    return n !== -1 ? at(this.fAttributes$$XMLAttributesImpl, n).value : null;
  }

  // @port java:org.apache.xerces.util.XMLAttributesImpl#getValue(Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;
  getValue$SS(string: string | null, string2: string | null): string | null {
    const n = this.getIndex$SS(string, string2);
    return n !== -1 ? this.getValue$I(n) : null;
  }

  // @port java:org.apache.xerces.util.XMLAttributesImpl#getValue(I)Ljava/lang/String;
  getValue$I(n: number): string | null {
    if (n < 0 || n >= this.fLength) {
      return null;
    }
    return at(this.fAttributes$$XMLAttributesImpl, n).value;
  }

  // @port java:org.apache.xerces.util.XMLAttributesImpl#getIndex(Ljava/lang/String;)I
  getIndex$S(string: string | null): number {
    for (let n = 0; n < this.fLength; n++) {
      const attribute = at(this.fAttributes$$XMLAttributesImpl, n);
      const rawname = deref(attribute.name).rawname;
      if (rawname !== null && rawname === string) {
        return n;
      }
    }
    return -1;
  }

  // @port java:org.apache.xerces.util.XMLAttributesImpl#getIndex(Ljava/lang/String;Ljava/lang/String;)I
  getIndex$SS(string: string | null, string2: string | null): number {
    for (let n = 0; n < this.fLength; n++) {
      const name = deref(at(this.fAttributes$$XMLAttributesImpl, n).name);
      if (name.localpart !== null && name.localpart === string2 && (string === name.uri || (string !== null && name.uri !== null && name.uri === string))) {
        return n;
      }
    }
    return -1;
  }

  // @port java:org.apache.xerces.util.XMLAttributesImpl#getLocalName(I)Ljava/lang/String;
  getLocalName(n: number): string | null {
    if (!this.fNamespaces) {
      return "";
    }
    if (n < 0 || n >= this.fLength) {
      return null;
    }
    return deref(at(this.fAttributes$$XMLAttributesImpl, n).name).localpart;
  }

  // @port java:org.apache.xerces.util.XMLAttributesImpl#getQName(I)Ljava/lang/String;
  getQName(n: number): string | null {
    if (n < 0 || n >= this.fLength) {
      return null;
    }
    const string = deref(at(this.fAttributes$$XMLAttributesImpl, n).name).rawname;
    return string !== null ? string : "";
  }

  // @port java:org.apache.xerces.util.XMLAttributesImpl#getPrefix(I)Ljava/lang/String;
  getPrefix(n: number): string | null {
    if (n < 0 || n >= this.fLength) {
      return null;
    }
    const string = deref(at(this.fAttributes$$XMLAttributesImpl, n).name).prefix;
    return string !== null ? string : "";
  }

  // @port java:org.apache.xerces.util.XMLAttributesImpl#getURI(I)Ljava/lang/String;
  getURI(n: number): string | null {
    if (n < 0 || n >= this.fLength) {
      return null;
    }
    const string = deref(at(this.fAttributes$$XMLAttributesImpl, n).name).uri;
    return string;
  }

  // @port java:org.apache.xerces.util.XMLAttributesImpl#getAugmentations(I)Lorg/apache/xerces/xni/Augmentations;
  getAugmentations$I(n: number): Augmentations | null {
    if (n < 0 || n >= this.fLength) {
      return null;
    }
    return at(this.fAugmentations$$XMLAttributesImpl, n);
  }
}

// A static nested class: no this$0.
// @port java:org.apache.xerces.util.XMLAttributesImpl$Attribute
export class XMLAttributesImpl$Attribute {
  static readonly $javaName: string = "org.apache.xerces.util.XMLAttributesImpl$Attribute";

  // @port java:org.apache.xerces.util.XMLAttributesImpl$Attribute#name:Lorg/apache/xerces/xni/QName;
  name: QName | null = null;
  // @port java:org.apache.xerces.util.XMLAttributesImpl$Attribute#type:Ljava/lang/String;
  type: string | null = null;
  // @port java:org.apache.xerces.util.XMLAttributesImpl$Attribute#value:Ljava/lang/String;
  value: string | null = null;
  // @port java:org.apache.xerces.util.XMLAttributesImpl$Attribute#nonNormalizedValue:Ljava/lang/String;
  nonNormalizedValue: string | null = null;
  // @port java:org.apache.xerces.util.XMLAttributesImpl$Attribute#specified:Z
  specified: boolean = false;

  // @port java:org.apache.xerces.util.XMLAttributesImpl$Attribute#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
    this.name = QName.new$();
  }
  static new$(): XMLAttributesImpl$Attribute {
    const o = new XMLAttributesImpl$Attribute();
    o.init$();
    return o;
  }
}

registerClass(XMLAttributesImpl);
registerClass(XMLAttributesImpl$Attribute);
