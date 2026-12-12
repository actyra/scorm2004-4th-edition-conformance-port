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
// Translated from port/decompiled/vineflower/xercesImpl/org/apache/xerces/util/AugmentationsImpl.java (CFR's
// text is the same but for its locals; Vineflower types the loop counters as byte, which the bytecode does
// not: iadd and istore with no i2b, so they are ints here).
//
// Split (translation-conventions.md section 2): the members step 2 needs, as scripts/sax-frontier.ts computes
// them (test/xerces-split.test.ts). AugmentationsImpl: the constructor, clear(), getItem(String) and
// toString() (which the JDK calls back, #119); putItem, which the slice also lists, waits for a later step.
// SmallContainer: its constructor, clear(), getItem(Object), toString() and its three fields; putItem, isFull
// and expand wait too, and so does
// LargeContainer, which only expand() creates. The methods the slice does not list (removeItem, keys) are not
// here. AugmentationsItemsContainer is whole: its constructor and
// this$0; its abstract methods are declared here as far as SmallContainer implements them.
//
// The parse never puts an item, so SmallContainer's loops run no iteration there; the call scenarios reach
// them by setting fAugmentations and fNumEntries as putItem would leave them (oracle/scenarios/
// xerces-utilities.ts). fAugmentations is an Object[]: a JavaScript array read and written through at() and
// aset(); a key is compared with Java's equals (runtime.ts javaEquals) after deref, so a null slot below
// fNumEntries throws NullPointerException as Java's does.
import { registerClass } from "../../../../java/classes.ts";
import { at, aset, deref, javaEquals, javaStringValueOf } from "../../../../java/runtime.ts";
import type { Augmentations } from "../xni/Augmentations.ts";

export class AugmentationsImpl implements Augmentations {
  static readonly $javaName: string = "org.apache.xerces.util.AugmentationsImpl";

  // @port java:org.apache.xerces.util.AugmentationsImpl#fAugmentationsContainer:Lorg/apache/xerces/util/AugmentationsImpl$AugmentationsItemsContainer;
  private fAugmentationsContainer: AugmentationsImpl$AugmentationsItemsContainer | null = null;

  // @port java:org.apache.xerces.util.AugmentationsImpl#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
    this.fAugmentationsContainer = AugmentationsImpl$SmallContainer.new$O(this);
  }
  static new$(): AugmentationsImpl {
    const o = new AugmentationsImpl();
    o.init$();
    return o;
  }

  // @port java:org.apache.xerces.util.AugmentationsImpl#getItem(Ljava/lang/String;)Ljava/lang/Object;
  getItem(string: string | null): unknown {
    return deref(this.fAugmentationsContainer).getItem(string);
  }

  // @port java:org.apache.xerces.util.AugmentationsImpl#clear()V
  clear(): void {
    deref(this.fAugmentationsContainer).clear();
  }

  // invokevirtual java/lang/Object.toString on the container (javap -c): SmallContainer's own, the one
  // container the constructor makes.
  // @port java:org.apache.xerces.util.AugmentationsImpl#toString()Ljava/lang/String;
  toString(): string {
    return deref(this.fAugmentationsContainer).toString();
  }
}

// An abstract inner class: its constructor takes the AugmentationsImpl and keeps it in this$0 after super(), as
// this javac compiled it (javap -c).
// @port java:org.apache.xerces.util.AugmentationsImpl$AugmentationsItemsContainer
export abstract class AugmentationsImpl$AugmentationsItemsContainer {
  static readonly $javaName: string = "org.apache.xerces.util.AugmentationsImpl$AugmentationsItemsContainer";

  // @port java:org.apache.xerces.util.AugmentationsImpl$AugmentationsItemsContainer#this$0:Lorg/apache/xerces/util/AugmentationsImpl;
  this$0: AugmentationsImpl | null = null;

  // @port java:org.apache.xerces.util.AugmentationsImpl$AugmentationsItemsContainer#<init>(Lorg/apache/xerces/util/AugmentationsImpl;)V
  protected init$O(this$0: AugmentationsImpl | null): void {
    // super(): java.lang.Object
    this.this$0 = this$0;
  }

  abstract getItem(object: unknown): unknown;
  abstract clear(): void;
}

// An inner class that extends another: javac gives it a this$0 of its own as well as the superclass's (javap:
// both classes declare one). A synthetic field takes no name of its own (scripts/ts-names.ts): its own is
// @port-inlined to the superclass's, which its constructor sets through super() to the same AugmentationsImpl
// before setting its own (javap -c: invokespecial, then putfield this$0), and no member reads it.
export class AugmentationsImpl$SmallContainer extends AugmentationsImpl$AugmentationsItemsContainer {
  static override readonly $javaName: string = "org.apache.xerces.util.AugmentationsImpl$SmallContainer";

  // @port java:org.apache.xerces.util.AugmentationsImpl$SmallContainer#fAugmentations:[Ljava/lang/Object;
  fAugmentations$$AugmentationsImpl$SmallContainer: unknown[] | null = null;
  // @port java:org.apache.xerces.util.AugmentationsImpl$SmallContainer#fNumEntries:I
  fNumEntries: number = 0;
  // @port-inlined java:org.apache.xerces.util.AugmentationsImpl$SmallContainer#this$0:Lorg/apache/xerces/util/AugmentationsImpl; -> AugmentationsImpl$AugmentationsItemsContainer.this$0

  // @port java:org.apache.xerces.util.AugmentationsImpl$SmallContainer#<init>(Lorg/apache/xerces/util/AugmentationsImpl;)V
  protected override init$O(this$0: AugmentationsImpl | null): void {
    super.init$O(this$0); // and its own this$0 = this$0: inlined (above)
    this.fAugmentations$$AugmentationsImpl$SmallContainer = new Array<unknown>(20).fill(null);
    this.fNumEntries = 0;
  }
  static new$O(this$0: AugmentationsImpl | null): AugmentationsImpl$SmallContainer {
    const o = new AugmentationsImpl$SmallContainer();
    o.init$O(this$0);
    return o;
  }

  // @port java:org.apache.xerces.util.AugmentationsImpl$SmallContainer#getItem(Ljava/lang/Object;)Ljava/lang/Object;
  getItem(object: unknown): unknown {
    for (let n = 0; n < this.fNumEntries * 2; n += 2) {
      if (javaEquals(deref(at(this.fAugmentations$$AugmentationsImpl$SmallContainer, n)), object)) {
        return at(this.fAugmentations$$AugmentationsImpl$SmallContainer, n + 1);
      }
    }
    return null;
  }

  // @port java:org.apache.xerces.util.AugmentationsImpl$SmallContainer#clear()V
  clear(): void {
    for (let n = 0; n < this.fNumEntries * 2; n += 2) {
      aset(this.fAugmentations$$AugmentationsImpl$SmallContainer, n, null);
      aset(this.fAugmentations$$AugmentationsImpl$SmallContainer, n + 1, null);
    }
    this.fNumEntries = 0;
  }

  // All twenty slots, whatever fNumEntries says (bipush 20). Each slot through StringBuffer.append(Object),
  // String.valueOf (runtime.javaStringValueOf): "null" for null, a String itself, otherwise the object's own
  // toString, or its class name and hash.
  // @port java:org.apache.xerces.util.AugmentationsImpl$SmallContainer#toString()Ljava/lang/String;
  override toString(): string {
    let stringBuffer = "";
    stringBuffer += "SmallContainer - fNumEntries == " + this.fNumEntries;
    for (let n = 0; n < 20; n += 2) {
      stringBuffer += "\nfAugmentations[";
      stringBuffer += n;
      stringBuffer += "] == ";
      stringBuffer += javaStringValueOf(at(this.fAugmentations$$AugmentationsImpl$SmallContainer, n));
      stringBuffer += "; fAugmentations[";
      stringBuffer += n + 1;
      stringBuffer += "] == ";
      stringBuffer += javaStringValueOf(at(this.fAugmentations$$AugmentationsImpl$SmallContainer, n + 1));
    }
    return stringBuffer;
  }
}

registerClass(AugmentationsImpl);
registerClass(AugmentationsImpl$AugmentationsItemsContainer);
registerClass(AugmentationsImpl$SmallContainer);
