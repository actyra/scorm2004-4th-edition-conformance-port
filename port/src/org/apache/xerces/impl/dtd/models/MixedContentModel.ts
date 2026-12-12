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
// Translated from port/decompiled/cfr/xercesImpl/org/apache/xerces/impl/dtd/models/MixedContentModel.java,
// in Vineflower's if-else form, which reads the same bytecode as CFR's nested conditionals.
//
// @port java:org.apache.xerces.impl.dtd.models.MixedContentModel
//
// Whole: every member of the slice. Mixed content, (#PCDATA | a | b)*: a child whose localpart is null (the
// character data the validator passes) is skipped. A child type is 0 for an element, compared by rawname;
// 6, 7 and 8 are the schema wildcards (any, other, local), compared by uri. Names and URIs are compared with
// == (ledger/xerces-identity.json, interned).
//
// The original's bug is kept (the first port keeps the original's bugs): the wildcard arms read
// qNameArray[n4] and qNameArray[n6], not qNameArray[n + n4], so with an offset n they test another child's
// uri than the one whose localpart they tested. The ordered loop's n3 counts only the children it has
// matched, so a list longer than fCount reads fChildrenType past its end (ArrayIndexOutOfBoundsException).
import { registerClass } from "../../../../../../java/classes.ts";
import { aset, at, deref, newArray } from "../../../../../../java/runtime.ts";
import { QName } from "../../../xni/QName.ts";
import type { ContentModelValidator } from "./ContentModelValidator.ts";

export class MixedContentModel implements ContentModelValidator {
  static readonly $javaName: string = "org.apache.xerces.impl.dtd.models.MixedContentModel";

  // @port java:org.apache.xerces.impl.dtd.models.MixedContentModel#fCount:I
  private fCount: number = 0;
  // @port java:org.apache.xerces.impl.dtd.models.MixedContentModel#fChildren:[Lorg/apache/xerces/xni/QName;
  private fChildren: (QName | null)[] | null = null;
  // @port java:org.apache.xerces.impl.dtd.models.MixedContentModel#fChildrenType:[I
  private fChildrenType: number[] | null = null;
  // @port java:org.apache.xerces.impl.dtd.models.MixedContentModel#fOrdered:Z
  private fOrdered: boolean = false;

  // @port java:org.apache.xerces.impl.dtd.models.MixedContentModel#<init>([Lorg/apache/xerces/xni/QName;[IIIZ)V
  protected init$AOAIIIZ(qNameArray: readonly (QName | null)[] | null, nArray: readonly number[] | null, n: number, n2: number, bl: boolean): void {
    // super(): java.lang.Object
    this.fCount = n2;
    this.fChildren = newArray<QName | null>(this.fCount, null);
    this.fChildrenType = newArray<number>(this.fCount, 0);
    for (let n3 = 0; n3 < this.fCount; ++n3) {
      aset(this.fChildren, n3, QName.new$O(at(qNameArray, n + n3)));
      aset(this.fChildrenType, n3, at(nArray, n + n3));
    }
    this.fOrdered = bl;
  }
  static new$AOAIIIZ(qNameArray: readonly (QName | null)[] | null, nArray: readonly number[] | null, n: number, n2: number, bl: boolean): MixedContentModel {
    const o = new MixedContentModel();
    o.init$AOAIIIZ(qNameArray, nArray, n, n2, bl);
    return o;
  }

  // @port java:org.apache.xerces.impl.dtd.models.MixedContentModel#validate([Lorg/apache/xerces/xni/QName;II)I
  validate(qNameArray: readonly (QName | null)[] | null, n: number, n2: number): number {
    if (this.fOrdered) {
      let n3 = 0;
      for (let n4 = 0; n4 < n2; ++n4) {
        const qName = at(qNameArray, n + n4);
        if (deref(qName).localpart !== null) {
          const n5 = at(this.fChildrenType, n3);
          if (n5 === 0) {
            if (deref(at(this.fChildren, n3)).rawname !== deref(at(qNameArray, n + n4)).rawname) {
              return n4;
            }
          } else if (n5 === 6) {
            const string = deref(at(this.fChildren, n3)).uri;
            if (string !== null && string !== deref(at(qNameArray, n4)).uri) {
              return n4;
            }
          } else if (n5 === 8) {
            if (deref(at(qNameArray, n4)).uri !== null) {
              return n4;
            }
          } else if (n5 === 7 && deref(at(this.fChildren, n3)).uri === deref(at(qNameArray, n4)).uri) {
            return n4;
          }
          ++n3;
        }
      }
    } else {
      for (let n6 = 0; n6 < n2; ++n6) {
        const qName = at(qNameArray, n + n6);
        if (deref(qName).localpart !== null) {
          let n7 = 0;
          for (; n7 < this.fCount; ++n7) {
            const n8 = at(this.fChildrenType, n7);
            if (n8 === 0) {
              if (qName!.rawname === deref(at(this.fChildren, n7)).rawname) {
                break;
              }
            } else if (n8 === 6) {
              const string = deref(at(this.fChildren, n7)).uri;
              if (string === null || string === deref(at(qNameArray, n6)).uri) {
                break;
              }
            } else if (n8 === 8 ? deref(at(qNameArray, n6)).uri === null : n8 === 7 && deref(at(this.fChildren, n7)).uri !== deref(at(qNameArray, n6)).uri) {
              break;
            }
          }
          if (n7 === this.fCount) {
            return n6;
          }
        }
      }
    }
    return -1;
  }
}

registerClass(MixedContentModel);
