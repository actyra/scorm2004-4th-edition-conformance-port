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
// Translated from port/decompiled/cfr/xercesImpl/org/apache/xerces/impl/dtd/models/SimpleContentModel.java
// (Vineflower's text is the same).
//
// @port java:org.apache.xerces.impl.dtd.models.SimpleContentModel
//
// Whole: every member of the slice (CHOICE and SEQUENCE are compile-time constants, -1 both, which other
// classes inline). The operator is a content spec type: 0 a leaf, 1 zero or one, 2 zero or more, 3 one or
// more, 4 a choice of two, 5 a sequence of two; any other throws RuntimeException
// "ImplementationMessages.VAL_CST" from validate, not from the constructor. Children are compared by
// rawname with == (ledger/xerces-identity.json, interned: the scanner's symbols). A child is read as Java
// reads qNameArray[n].rawname: a null array or element is a NullPointerException, an index past the array an
// ArrayIndexOutOfBoundsException.
import { registerClass } from "../../../../../../java/classes.ts";
import { at, deref, throwJava } from "../../../../../../java/runtime.ts";
import { QName } from "../../../xni/QName.ts";
import type { ContentModelValidator } from "./ContentModelValidator.ts";

export class SimpleContentModel implements ContentModelValidator {
  static readonly $javaName: string = "org.apache.xerces.impl.dtd.models.SimpleContentModel";

  // @port java:org.apache.xerces.impl.dtd.models.SimpleContentModel#fFirstChild:Lorg/apache/xerces/xni/QName;
  private fFirstChild: QName | null = null;
  // @port java:org.apache.xerces.impl.dtd.models.SimpleContentModel#fSecondChild:Lorg/apache/xerces/xni/QName;
  private fSecondChild: QName | null = null;
  // @port java:org.apache.xerces.impl.dtd.models.SimpleContentModel#fOperator:I
  private fOperator: number = 0;

  // @port java:org.apache.xerces.impl.dtd.models.SimpleContentModel#<init>(SLorg/apache/xerces/xni/QName;Lorg/apache/xerces/xni/QName;)V
  protected init$HOO(s: number, qName: QName | null, qName2: QName | null): void {
    // super(): java.lang.Object; then the field initializers.
    this.fFirstChild = QName.new$();
    this.fSecondChild = QName.new$();
    this.fFirstChild.setValues$O(qName);
    if (qName2 !== null) {
      this.fSecondChild.setValues$O(qName2);
    } else {
      this.fSecondChild.clear();
    }
    this.fOperator = s;
  }
  static new$HOO(s: number, qName: QName | null, qName2: QName | null): SimpleContentModel {
    const o = new SimpleContentModel();
    o.init$HOO(s, qName, qName2);
    return o;
  }

  // @port java:org.apache.xerces.impl.dtd.models.SimpleContentModel#validate([Lorg/apache/xerces/xni/QName;II)I
  validate(qNameArray: readonly (QName | null)[] | null, n: number, n2: number): number {
    const raw = (i: number): string | null => deref(at(qNameArray, i)).rawname;
    switch (this.fOperator) {
      case 0: {
        if (n2 === 0) {
          return 0;
        }
        if (raw(n) !== deref(this.fFirstChild).rawname) {
          return 0;
        }
        if (n2 <= 1) break;
        return 1;
      }
      case 1: {
        if (n2 === 1 && raw(n) !== deref(this.fFirstChild).rawname) {
          return 0;
        }
        if (n2 <= 1) break;
        return 1;
      }
      case 2: {
        if (n2 <= 0) break;
        for (let n3 = 0; n3 < n2; ++n3) {
          if (raw(n + n3) !== deref(this.fFirstChild).rawname) {
            return n3;
          }
        }
        break;
      }
      case 3: {
        if (n2 === 0) {
          return 0;
        }
        for (let n4 = 0; n4 < n2; ++n4) {
          if (raw(n + n4) !== deref(this.fFirstChild).rawname) {
            return n4;
          }
        }
        break;
      }
      case 4: {
        if (n2 === 0) {
          return 0;
        }
        if (raw(n) !== deref(this.fFirstChild).rawname && raw(n) !== deref(this.fSecondChild).rawname) {
          return 0;
        }
        if (n2 <= 1) break;
        return 1;
      }
      case 5: {
        if (n2 === 2) {
          if (raw(n) !== deref(this.fFirstChild).rawname) {
            return 0;
          }
          if (raw(n + 1) === deref(this.fSecondChild).rawname) break;
          return 1;
        }
        if (n2 > 2) {
          return 2;
        }
        return n2;
      }
      default: {
        throwJava("RuntimeException", "ImplementationMessages.VAL_CST");
      }
    }
    return -1;
  }
}

registerClass(SimpleContentModel);
