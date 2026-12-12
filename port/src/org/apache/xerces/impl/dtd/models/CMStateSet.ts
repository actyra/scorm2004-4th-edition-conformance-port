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
// Translated from port/decompiled/cfr/xercesImpl/org/apache/xerces/impl/dtd/models/CMStateSet.java (Vineflower's
// text is the same).
//
// @port java:org.apache.xerces.impl.dtd.models.CMStateSet
//
// Whole: every member of the slice (intersection is not one: nothing calls it). Up to 64 bits are two ints,
// fBits1 for bits 0 to 31 and fBits2 for 32 to 63, the mask `1 << n % 32` (Java and JavaScript both take
// a shift count modulo 32, so a negative n masks a high bit, as in the original); more bits are a byte[],
// an Int8Array here, so a byte reads signed and a store wraps as Java's (byte) cast does
// (translation-conventions.md section 4, byte[]). The fields are package-private: public here.
//
// hashCode and equals are what java.util.Hashtable calls on a key (DFAContentModel.buildDFA keys its state
// table with CMStateSet; scripts/sax-frontier.ts JDK_CALLBACKS): the port's JavaHashtable calls them by
// these names (src/java/Hashtable.ts). hashCode's sums wrap to 32 bits. toString's catch takes the
// RuntimeException getBit cannot throw inside its loop but a byte array of the wrong size can (a set step:
// a null array is a NullPointerException, a short one an ArrayIndexOutOfBoundsException), and returns what
// it has built.
import { registerClass } from "../../../../../../java/classes.ts";
import { aset, at, caught, deref, throwJava } from "../../../../../../java/runtime.ts";

export class CMStateSet {
  static readonly $javaName: string = "org.apache.xerces.impl.dtd.models.CMStateSet";

  // @port java:org.apache.xerces.impl.dtd.models.CMStateSet#fBitCount:I
  fBitCount: number = 0;
  // @port java:org.apache.xerces.impl.dtd.models.CMStateSet#fByteCount:I
  fByteCount: number = 0;
  // @port java:org.apache.xerces.impl.dtd.models.CMStateSet#fBits1:I
  fBits1: number = 0;
  // @port java:org.apache.xerces.impl.dtd.models.CMStateSet#fBits2:I
  fBits2: number = 0;
  // @port java:org.apache.xerces.impl.dtd.models.CMStateSet#fByteArray:[B
  fByteArray: Int8Array | null = null;

  // @port java:org.apache.xerces.impl.dtd.models.CMStateSet#<init>(I)V
  protected init$I(n: number): void {
    // super(): java.lang.Object
    this.fBitCount = n;
    if (this.fBitCount < 0) {
      throwJava("RuntimeException", "ImplementationMessages.VAL_CMSI");
    }
    if (this.fBitCount > 64) {
      this.fByteCount = (this.fBitCount / 8) | 0;
      if (this.fBitCount % 8 !== 0) {
        ++this.fByteCount;
      }
      this.fByteArray = new Int8Array(this.fByteCount);
    }
    this.zeroBits();
  }
  static new$I(n: number): CMStateSet {
    const o = new CMStateSet();
    o.init$I(n);
    return o;
  }

  // @port java:org.apache.xerces.impl.dtd.models.CMStateSet#toString()Ljava/lang/String;
  toString(): string {
    let stringBuffer = "";
    try {
      stringBuffer += "{";
      for (let n = 0; n < this.fBitCount; ++n) {
        if (this.getBit(n)) {
          stringBuffer += " " + n;
        }
      }
      stringBuffer += " }";
    } catch ($e) {
      caught($e, "RuntimeException");
    }
    return stringBuffer;
  }

  // @port java:org.apache.xerces.impl.dtd.models.CMStateSet#getBit(I)Z
  getBit(n: number): boolean {
    if (n >= this.fBitCount) {
      throwJava("RuntimeException", "ImplementationMessages.VAL_CMSI");
    }
    if (this.fBitCount < 65) {
      const n2 = 1 << n % 32;
      if (n < 32) {
        return (this.fBits1 & n2) !== 0;
      }
      return (this.fBits2 & n2) !== 0;
    }
    const n3 = n >> 3;
    const by = ((1 << n % 8) << 24) >> 24;
    return (at(this.fByteArray, n3) & by) !== 0;
  }

  // @port java:org.apache.xerces.impl.dtd.models.CMStateSet#isEmpty()Z
  isEmpty(): boolean {
    if (this.fBitCount < 65) {
      return this.fBits1 === 0 && this.fBits2 === 0;
    }
    for (let n = this.fByteCount - 1; n >= 0; --n) {
      if (at(this.fByteArray, n) !== 0) {
        return false;
      }
    }
    return true;
  }

  // @port java:org.apache.xerces.impl.dtd.models.CMStateSet#isSameSet(Lorg/apache/xerces/impl/dtd/models/CMStateSet;)Z
  isSameSet(cMStateSet: CMStateSet | null): boolean {
    if (this.fBitCount !== deref(cMStateSet).fBitCount) {
      return false;
    }
    if (this.fBitCount < 65) {
      return this.fBits1 === cMStateSet!.fBits1 && this.fBits2 === cMStateSet!.fBits2;
    }
    for (let n = this.fByteCount - 1; n >= 0; --n) {
      if (at(this.fByteArray, n) !== at(cMStateSet!.fByteArray, n)) {
        return false;
      }
    }
    return true;
  }

  // @port java:org.apache.xerces.impl.dtd.models.CMStateSet#union(Lorg/apache/xerces/impl/dtd/models/CMStateSet;)V
  union(cMStateSet: CMStateSet | null): void {
    if (this.fBitCount < 65) {
      this.fBits1 |= deref(cMStateSet).fBits1;
      this.fBits2 |= cMStateSet!.fBits2;
    } else {
      for (let n = this.fByteCount - 1; n >= 0; --n) {
        // The array is read before the argument's field (javap: getfield fByteArray, then the argument).
        const mine = at(this.fByteArray, n);
        aset(this.fByteArray, n, mine | at(deref(cMStateSet).fByteArray, n));
      }
    }
  }

  // @port java:org.apache.xerces.impl.dtd.models.CMStateSet#setBit(I)V
  setBit(n: number): void {
    if (n >= this.fBitCount) {
      throwJava("RuntimeException", "ImplementationMessages.VAL_CMSI");
    }
    if (this.fBitCount < 65) {
      const n2 = 1 << n % 32;
      if (n < 32) {
        this.fBits1 &= ~n2;
        this.fBits1 |= n2;
      } else {
        this.fBits2 &= ~n2;
        this.fBits2 |= n2;
      }
    } else {
      const by = ((1 << n % 8) << 24) >> 24;
      const n3 = n >> 3;
      aset(this.fByteArray, n3, at(this.fByteArray, n3) & ~by);
      aset(this.fByteArray, n3, at(this.fByteArray, n3) | by);
    }
  }

  // @port java:org.apache.xerces.impl.dtd.models.CMStateSet#setTo(Lorg/apache/xerces/impl/dtd/models/CMStateSet;)V
  setTo(cMStateSet: CMStateSet | null): void {
    if (this.fBitCount !== deref(cMStateSet).fBitCount) {
      throwJava("RuntimeException", "ImplementationMessages.VAL_CMSI");
    }
    if (this.fBitCount < 65) {
      this.fBits1 = cMStateSet!.fBits1;
      this.fBits2 = cMStateSet!.fBits2;
    } else {
      for (let n = this.fByteCount - 1; n >= 0; --n) {
        aset(this.fByteArray, n, at(cMStateSet!.fByteArray, n));
      }
    }
  }

  // @port java:org.apache.xerces.impl.dtd.models.CMStateSet#zeroBits()V
  zeroBits(): void {
    if (this.fBitCount < 65) {
      this.fBits1 = 0;
      this.fBits2 = 0;
    } else {
      for (let n = this.fByteCount - 1; n >= 0; --n) {
        aset(this.fByteArray, n, 0);
      }
    }
  }

  // @port java:org.apache.xerces.impl.dtd.models.CMStateSet#equals(Ljava/lang/Object;)Z
  equals(object: unknown): boolean {
    if (!(object instanceof CMStateSet)) {
      return false;
    }
    return this.isSameSet(object);
  }

  // @port java:org.apache.xerces.impl.dtd.models.CMStateSet#hashCode()I
  hashCode(): number {
    if (this.fBitCount < 65) {
      return (this.fBits1 + Math.imul(this.fBits2, 31)) | 0;
    }
    let n = 0;
    for (let n2 = this.fByteCount - 1; n2 >= 0; --n2) {
      n = (at(this.fByteArray, n2) + Math.imul(n, 31)) | 0;
    }
    return n;
  }
}

registerClass(CMStateSet);
