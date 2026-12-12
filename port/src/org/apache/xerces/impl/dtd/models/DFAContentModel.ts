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
// Translated from port/decompiled/vineflower/xercesImpl/org/apache/xerces/impl/dtd/models/DFAContentModel.java
// (CFR's text is the same in substance; Vineflower's if-else form reads its nested conditionals).
//
// @port java:org.apache.xerces.impl.dtd.models.DFAContentModel
//
// Whole: every member of the slice (dumpTree, a debugging aid nothing calls, is not one). The constructor
// builds the automaton for a content model tree: buildDFA appends an end-of-content leaf to the tree in a
// sequence, numbers the leaves (postTreeBuildInit), computes each leaf's follow set (calcFollowList), maps the
// distinct element names to input symbols, and makes the states by subset construction. A state is a
// CMStateSet, found again through a java.util.Hashtable keyed by the set: JavaHashtable calls the set's
// translated hashCode and equals (scripts/sax-frontier.ts JDK_CALLBACKS), so a set equal to one seen before
// is that state, not a new one. The state arrays start at four per leaf and grow by half when full.
//
// Names, URIs and the epsilon leaf are compared with == (ledger/xerces-identity.json, interned): the
// scanner's symbols, and fEpsilonString and fEOCString, which the static initializer interns (String.intern
// is dropped, ledger/jdk-shims.json). The original's behavior is kept where it surprises: wildcard leaves
// have a null rawname, so they share one input symbol, the first wildcard's; and a count larger than the
// leaves entered (an epsilon leaf is not entered; DTDGrammar numbers every leaf it builds, so its count
// matches) leaves null slots in fLeafList, which the name mapping dereferences: NullPointerException.
//
// Casts (translation-conventions.md section 4): the casts of postTreeBuildInit and calcFollowList go by the
// node's type, and a node's class does not fix it (a CMAny takes any type, and XSCMLeaf, XSCMUniOp and
// XSCMBinOp extend CMNode too), so they keep their ClassCastException through javaCheckCast. The (CMBinOp)
// cast of fHeadNode and the (Integer) cast of the state table's values cannot fail (C29).
import { registerClass } from "../../../../../../java/classes.ts";
import { JavaHashtable } from "../../../../../../java/Hashtable.ts";
import { aset, at, deref, javaCheckCast, newArray, throwJava } from "../../../../../../java/runtime.ts";
import { QName } from "../../../xni/QName.ts";
import { CMAny } from "./CMAny.ts";
import { CMBinOp } from "./CMBinOp.ts";
import { CMLeaf } from "./CMLeaf.ts";
import type { CMNode } from "./CMNode.ts";
import { CMStateSet } from "./CMStateSet.ts";
import { CMUniOp } from "./CMUniOp.ts";
import type { ContentModelValidator } from "./ContentModelValidator.ts";

const isCMBinOp = (o: unknown): o is CMBinOp => o instanceof CMBinOp;
const isCMUniOp = (o: unknown): o is CMUniOp => o instanceof CMUniOp;
const isCMAny = (o: unknown): o is CMAny => o instanceof CMAny;
const isCMLeaf = (o: unknown): o is CMLeaf => o instanceof CMLeaf;
const asBinOp = (o: CMNode | null): CMBinOp => deref(javaCheckCast(o, isCMBinOp, "org.apache.xerces.impl.dtd.models.CMBinOp"));
const asUniOp = (o: CMNode | null): CMUniOp => deref(javaCheckCast(o, isCMUniOp, "org.apache.xerces.impl.dtd.models.CMUniOp"));

export class DFAContentModel implements ContentModelValidator {
  static readonly $javaName: string = "org.apache.xerces.impl.dtd.models.DFAContentModel";

  // @port java:org.apache.xerces.impl.dtd.models.DFAContentModel#fEpsilonString:Ljava/lang/String;
  private static fEpsilonString: string | null = null;
  // @port java:org.apache.xerces.impl.dtd.models.DFAContentModel#fEOCString:Ljava/lang/String;
  private static fEOCString: string | null = null;

  // @port java:org.apache.xerces.impl.dtd.models.DFAContentModel#fElemMap:[Lorg/apache/xerces/xni/QName;
  private fElemMap: (QName | null)[] | null = null;
  // @port java:org.apache.xerces.impl.dtd.models.DFAContentModel#fElemMapType:[I
  private fElemMapType: number[] | null = null;
  // @port java:org.apache.xerces.impl.dtd.models.DFAContentModel#fElemMapSize:I
  private fElemMapSize: number = 0;
  // @port java:org.apache.xerces.impl.dtd.models.DFAContentModel#fMixed:Z
  private fMixed: boolean = false;
  // @port java:org.apache.xerces.impl.dtd.models.DFAContentModel#fEOCPos:I
  private fEOCPos: number = 0;
  // @port java:org.apache.xerces.impl.dtd.models.DFAContentModel#fFinalStateFlags:[Z
  private fFinalStateFlags: boolean[] | null = null;
  // @port java:org.apache.xerces.impl.dtd.models.DFAContentModel#fFollowList:[Lorg/apache/xerces/impl/dtd/models/CMStateSet;
  private fFollowList: (CMStateSet | null)[] | null = null;
  // @port java:org.apache.xerces.impl.dtd.models.DFAContentModel#fHeadNode:Lorg/apache/xerces/impl/dtd/models/CMNode;
  private fHeadNode: CMNode | null = null;
  // @port java:org.apache.xerces.impl.dtd.models.DFAContentModel#fLeafCount:I
  private fLeafCount: number = 0;
  // @port java:org.apache.xerces.impl.dtd.models.DFAContentModel#fLeafList:[Lorg/apache/xerces/impl/dtd/models/CMLeaf;
  private fLeafList: (CMLeaf | null)[] | null = null;
  // @port java:org.apache.xerces.impl.dtd.models.DFAContentModel#fLeafListType:[I
  private fLeafListType: number[] | null = null;
  // @port java:org.apache.xerces.impl.dtd.models.DFAContentModel#fTransTable:[[I
  private fTransTable: (number[] | null)[] | null = null;
  // @port java:org.apache.xerces.impl.dtd.models.DFAContentModel#fTransTableSize:I
  private fTransTableSize: number = 0;
  // @port java:org.apache.xerces.impl.dtd.models.DFAContentModel#fEmptyContentIsValid:Z
  private fEmptyContentIsValid: boolean = false;
  // @port java:org.apache.xerces.impl.dtd.models.DFAContentModel#fQName:Lorg/apache/xerces/xni/QName;
  private fQName: QName | null = null;

  // @port java:org.apache.xerces.impl.dtd.models.DFAContentModel#<clinit>()V
  static $clinit(): void {
    DFAContentModel.fEpsilonString = "<<CMNODE_EPSILON>>";
    DFAContentModel.fEOCString = "<<CMNODE_EOC>>";
    // fEpsilonString.intern() and fEOCString.intern(): String.intern is dropped (ledger/jdk-shims.json).
  }

  // @port java:org.apache.xerces.impl.dtd.models.DFAContentModel#<init>(Lorg/apache/xerces/impl/dtd/models/CMNode;IZ)V
  protected init$OIZ(cMNode: CMNode | null, n: number, bl: boolean): void {
    // super(): java.lang.Object; then the field initializers.
    this.fElemMap = null;
    this.fElemMapType = null;
    this.fElemMapSize = 0;
    this.fEOCPos = 0;
    this.fFinalStateFlags = null;
    this.fFollowList = null;
    this.fHeadNode = null;
    this.fLeafCount = 0;
    this.fLeafList = null;
    this.fLeafListType = null;
    this.fTransTable = null;
    this.fTransTableSize = 0;
    this.fEmptyContentIsValid = false;
    this.fQName = QName.new$();
    this.fLeafCount = n;
    this.fMixed = bl;
    this.buildDFA(cMNode);
  }
  static new$OIZ(cMNode: CMNode | null, n: number, bl: boolean): DFAContentModel {
    const o = new DFAContentModel();
    o.init$OIZ(cMNode, n, bl);
    return o;
  }

  // @port java:org.apache.xerces.impl.dtd.models.DFAContentModel#validate([Lorg/apache/xerces/xni/QName;II)I
  validate(qNameArray: readonly (QName | null)[] | null, n: number, n2: number): number {
    if (n2 === 0) {
      return this.fEmptyContentIsValid ? -1 : 0;
    }
    let n3 = 0;
    for (let n4 = 0; n4 < n2; ++n4) {
      const qName = at(qNameArray, n + n4);
      if (!this.fMixed || deref(qName).localpart !== null) {
        let n5 = 0;
        for (; n5 < this.fElemMapSize; ++n5) {
          const n6 = at(this.fElemMapType, n5) & 15;
          if (n6 === 0) {
            if (deref(at(this.fElemMap, n5)).rawname === deref(qName).rawname) {
              break;
            }
          } else if (n6 === 6) {
            const string = deref(at(this.fElemMap, n5)).uri;
            if (string === null || string === deref(qName).uri) {
              break;
            }
          } else if (n6 === 8 ? deref(qName).uri === null : n6 === 7 && deref(at(this.fElemMap, n5)).uri !== deref(qName).uri) {
            break;
          }
        }
        if (n5 === this.fElemMapSize) {
          return n4;
        }
        n3 = at(at(this.fTransTable, n3), n5);
        if (n3 === -1) {
          return n4;
        }
      }
    }
    return !at(this.fFinalStateFlags, n3) ? n2 : -1;
  }

  // @port java:org.apache.xerces.impl.dtd.models.DFAContentModel#buildDFA(Lorg/apache/xerces/impl/dtd/models/CMNode;)V
  private buildDFA(cMNode: CMNode | null): void {
    deref(this.fQName).setValues$SSSS(null, DFAContentModel.fEOCString, DFAContentModel.fEOCString, null);
    const cMLeaf = CMLeaf.new$O(this.fQName);
    this.fHeadNode = CMBinOp.new$IOO(5, cMNode, cMLeaf);
    this.fEOCPos = this.fLeafCount;
    cMLeaf.setPosition(this.fLeafCount++);
    this.fLeafList = newArray<CMLeaf | null>(this.fLeafCount, null);
    this.fLeafListType = newArray<number>(this.fLeafCount, 0);
    this.postTreeBuildInit(this.fHeadNode, 0);
    this.fFollowList = newArray<CMStateSet | null>(this.fLeafCount, null);
    for (let n = 0; n < this.fLeafCount; ++n) {
      aset(this.fFollowList, n, CMStateSet.new$I(this.fLeafCount));
    }
    this.calcFollowList(this.fHeadNode);
    this.fElemMap = newArray<QName | null>(this.fLeafCount, null);
    this.fElemMapType = newArray<number>(this.fLeafCount, 0);
    this.fElemMapSize = 0;
    for (let n2 = 0; n2 < this.fLeafCount; ++n2) {
      aset(this.fElemMap, n2, QName.new$());
      const qName = deref(at(this.fLeafList, n2)).getElement();
      let n3 = 0;
      while (n3 < this.fElemMapSize && deref(at(this.fElemMap, n3)).rawname !== deref(qName).rawname) {
        ++n3;
      }
      if (n3 === this.fElemMapSize) {
        deref(at(this.fElemMap, this.fElemMapSize)).setValues$O(qName);
        aset(this.fElemMapType, this.fElemMapSize, at(this.fLeafListType, n2));
        ++this.fElemMapSize;
      }
    }
    const nArray = newArray<number>(this.fLeafCount + this.fElemMapSize, 0);
    let n4 = 0;
    for (let n5 = 0; n5 < this.fElemMapSize; ++n5) {
      for (let n6 = 0; n6 < this.fLeafCount; ++n6) {
        const qName = deref(at(this.fLeafList, n6)).getElement();
        const qName2 = at(this.fElemMap, n5);
        if (deref(qName).rawname === deref(qName2).rawname) {
          aset(nArray, n4++, n6);
        }
      }
      aset(nArray, n4++, -1);
    }
    let n7 = this.fLeafCount * 4;
    let cMStateSetArray = newArray<CMStateSet | null>(n7, null);
    this.fFinalStateFlags = newArray<boolean>(n7, false);
    this.fTransTable = newArray<number[] | null>(n7, null);
    let cMStateSet: CMStateSet | null = this.fHeadNode.firstPos();
    let n8 = 0;
    let n9 = 0;
    aset(this.fTransTable, n9, this.makeDefStateList());
    aset(cMStateSetArray, n9, cMStateSet);
    ++n9;
    const hashtable = new JavaHashtable<CMStateSet, number>();
    while (n8 < n9) {
      cMStateSet = at(cMStateSetArray, n8);
      const nArray2 = at(this.fTransTable, n8);
      aset(this.fFinalStateFlags, n8, deref(cMStateSet).getBit(this.fEOCPos));
      ++n8;
      let cMStateSet2: CMStateSet | null = null;
      let n10 = 0;
      for (let n11 = 0; n11 < this.fElemMapSize; ++n11) {
        if (cMStateSet2 === null) {
          cMStateSet2 = CMStateSet.new$I(this.fLeafCount);
        } else {
          cMStateSet2.zeroBits();
        }
        for (let n12 = at(nArray, n10++); n12 !== -1; n12 = at(nArray, n10++)) {
          if (cMStateSet!.getBit(n12)) {
            cMStateSet2.union(at(this.fFollowList, n12));
          }
        }
        if (!cMStateSet2.isEmpty()) {
          // (Integer) hashtable.get(cMStateSet2), then intValue(): the table holds only the Integers put below.
          const integer = hashtable.get(cMStateSet2);
          const n13 = integer === null ? n9 : integer;
          if (n13 === n9) {
            aset(cMStateSetArray, n9, cMStateSet2);
            aset(this.fTransTable, n9, this.makeDefStateList());
            hashtable.put(cMStateSet2, n9);
            ++n9;
            cMStateSet2 = null;
          }
          aset(nArray2, n11, n13);
          if (n9 === n7) {
            // (int) (n7 * 1.5): truncated toward zero; n7 is positive here.
            const n14 = Math.trunc(n7 * 1.5);
            const cMStateSetArray2 = newArray<CMStateSet | null>(n14, null);
            const blArray = newArray<boolean>(n14, false);
            const nArray3 = newArray<number[] | null>(n14, null);
            for (let n15 = 0; n15 < n7; ++n15) {
              aset(cMStateSetArray2, n15, at(cMStateSetArray, n15));
              aset(blArray, n15, at(this.fFinalStateFlags, n15));
              aset(nArray3, n15, at(this.fTransTable, n15));
            }
            n7 = n14;
            cMStateSetArray = cMStateSetArray2;
            this.fFinalStateFlags = blArray;
            this.fTransTable = nArray3;
          }
        }
      }
    }
    // fHeadNode is the CMBinOp made above (C29).
    this.fEmptyContentIsValid = deref((this.fHeadNode as CMBinOp).getLeft()).isNullable();
    this.fHeadNode = null;
    this.fLeafList = null;
    this.fFollowList = null;
  }

  // @port java:org.apache.xerces.impl.dtd.models.DFAContentModel#calcFollowList(Lorg/apache/xerces/impl/dtd/models/CMNode;)V
  private calcFollowList(cMNode: CMNode | null): void {
    if (deref(cMNode).type() === 4) {
      this.calcFollowList(asBinOp(cMNode).getLeft());
      this.calcFollowList(asBinOp(cMNode).getRight());
    } else if (cMNode!.type() === 5) {
      this.calcFollowList(asBinOp(cMNode).getLeft());
      this.calcFollowList(asBinOp(cMNode).getRight());
      const cMStateSet = deref(asBinOp(cMNode).getLeft()).lastPos();
      const cMStateSet2 = deref(asBinOp(cMNode).getRight()).firstPos();
      for (let n = 0; n < this.fLeafCount; ++n) {
        if (cMStateSet.getBit(n)) {
          deref(at(this.fFollowList, n)).union(cMStateSet2);
        }
      }
    } else if (cMNode!.type() !== 2 && cMNode!.type() !== 3) {
      if (cMNode!.type() === 1) {
        this.calcFollowList(asUniOp(cMNode).getChild());
      }
    } else {
      this.calcFollowList(asUniOp(cMNode).getChild());
      const cMStateSet = cMNode!.firstPos();
      const cMStateSet2 = cMNode!.lastPos();
      for (let n = 0; n < this.fLeafCount; ++n) {
        if (cMStateSet2.getBit(n)) {
          deref(at(this.fFollowList, n)).union(cMStateSet);
        }
      }
    }
  }

  // @port java:org.apache.xerces.impl.dtd.models.DFAContentModel#makeDefStateList()[I
  private makeDefStateList(): number[] {
    const nArray = newArray<number>(this.fElemMapSize, 0);
    for (let n = 0; n < this.fElemMapSize; ++n) {
      aset(nArray, n, -1);
    }
    return nArray;
  }

  // @port java:org.apache.xerces.impl.dtd.models.DFAContentModel#postTreeBuildInit(Lorg/apache/xerces/impl/dtd/models/CMNode;I)I
  private postTreeBuildInit(cMNode: CMNode | null, n: number): number {
    deref(cMNode).setMaxStates(this.fLeafCount);
    if ((cMNode!.type() & 15) === 6 || (cMNode!.type() & 15) === 8 || (cMNode!.type() & 15) === 7) {
      const any = deref(javaCheckCast(cMNode, isCMAny, "org.apache.xerces.impl.dtd.models.CMAny"));
      const qName = QName.new$SSSS(null, null, null, any.getURI());
      aset(this.fLeafList, n, CMLeaf.new$OI(qName, any.getPosition()));
      aset(this.fLeafListType, n, cMNode!.type());
      ++n;
    } else if (cMNode!.type() === 4 || cMNode!.type() === 5) {
      n = this.postTreeBuildInit(asBinOp(cMNode).getLeft(), n);
      n = this.postTreeBuildInit(asBinOp(cMNode).getRight(), n);
    } else if (cMNode!.type() !== 2 && cMNode!.type() !== 3 && cMNode!.type() !== 1) {
      if (cMNode!.type() !== 0) {
        throwJava("RuntimeException", "ImplementationMessages.VAL_NIICM: type=" + cMNode!.type());
      }
      const qName = deref(javaCheckCast(cMNode, isCMLeaf, "org.apache.xerces.impl.dtd.models.CMLeaf")).getElement();
      if (deref(qName).localpart !== DFAContentModel.fEpsilonString) {
        aset(this.fLeafList, n, javaCheckCast(cMNode, isCMLeaf, "org.apache.xerces.impl.dtd.models.CMLeaf"));
        aset(this.fLeafListType, n, 0);
        ++n;
      }
    } else {
      n = this.postTreeBuildInit(asUniOp(cMNode).getChild(), n);
    }
    return n;
  }
}

registerClass(DFAContentModel);
