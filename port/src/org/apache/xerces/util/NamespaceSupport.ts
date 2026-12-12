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
// Translated from port/decompiled/cfr/xercesImpl/org/apache/xerces/util/NamespaceSupport.java (Vineflower's text is
// the same but for its locals).
//
// Whole (#118), with its inner class Context: every member the slice lists (ledger/xerces-slice.json). The
// class also declares NamespaceSupport(NamespaceContext) and getPrefix(String), which nothing in the slice
// calls, so the slice does not list them and they are not here.
//
// fNamespace is a String[] of prefix and URI pairs and fContext an int[] of where each context starts in it:
// JavaScript arrays read and written through at() and aset(), so an index outside one throws
// ArrayIndexOutOfBoundsException with the index, as the JVM's did. The fields are protected in Java; Context
// reads fNamespace, fNamespaceSize and fContext through this$0, so those three are public here (TypeScript
// has no package access).
//
// Prefixes and URIs are compared by reference in Java (==). Every one is a symbol or an interned constant
// (ledger/xerces-identity.json), so === gives the same answers.
//
// The two array growths (pushContext, declarePrefix) copy the whole old array into one twice its length:
// System.arraycopy as an element loop, since the range is inside both arrays and none of its exceptions can
// arise (ledger/jdk-shims.json).
import { registerClass } from "../../../../java/classes.ts";
import { at, aset } from "../../../../java/runtime.ts";
import { NamespaceContext } from "../xni/NamespaceContext.ts";
import { XMLSymbols } from "./XMLSymbols.ts";

// @port java:org.apache.xerces.util.NamespaceSupport
export class NamespaceSupport implements NamespaceContext {
  static readonly $javaName: string = "org.apache.xerces.util.NamespaceSupport";

  // fNamespace, fNamespaceSize and fContext: public for NamespaceSupport$Context (header).
  // @port java:org.apache.xerces.util.NamespaceSupport#fNamespace:[Ljava/lang/String;
  fNamespace: (string | null)[] | null = null;
  // @port java:org.apache.xerces.util.NamespaceSupport#fNamespaceSize:I
  fNamespaceSize: number = 0;
  // @port java:org.apache.xerces.util.NamespaceSupport#fContext:[I
  fContext: number[] | null = null;
  // @port java:org.apache.xerces.util.NamespaceSupport#fCurrentContext:I
  protected fCurrentContext$$NamespaceSupport: number = 0;

  // @port java:org.apache.xerces.util.NamespaceSupport#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
    this.fNamespace = new Array<string | null>(32).fill(null);
    this.fContext = new Array<number>(8).fill(0);
  }
  static new$(): NamespaceSupport {
    const o = new NamespaceSupport();
    o.init$();
    return o;
  }

  // @port java:org.apache.xerces.util.NamespaceSupport#reset()V
  reset(): void {
    this.fNamespaceSize = 0;
    this.fCurrentContext$$NamespaceSupport = 0;
    aset(this.fContext, this.fCurrentContext$$NamespaceSupport, this.fNamespaceSize);
    aset(this.fNamespace, this.fNamespaceSize++, XMLSymbols.PREFIX_XML);
    aset(this.fNamespace, this.fNamespaceSize++, NamespaceContext.XML_URI);
    aset(this.fNamespace, this.fNamespaceSize++, XMLSymbols.PREFIX_XMLNS);
    aset(this.fNamespace, this.fNamespaceSize++, NamespaceContext.XMLNS_URI);
    ++this.fCurrentContext$$NamespaceSupport;
  }

  // @port java:org.apache.xerces.util.NamespaceSupport#pushContext()V
  pushContext(): void {
    if (this.fCurrentContext$$NamespaceSupport + 1 === this.fContext!.length) {
      const nArray = new Array<number>(this.fContext!.length * 2).fill(0);
      for (let i = 0; i < this.fContext!.length; i++) nArray[i] = this.fContext![i]; // System.arraycopy (header)
      this.fContext = nArray;
    }
    aset(this.fContext, ++this.fCurrentContext$$NamespaceSupport, this.fNamespaceSize);
  }

  // @port java:org.apache.xerces.util.NamespaceSupport#popContext()V
  popContext(): void {
    this.fNamespaceSize = at(this.fContext, this.fCurrentContext$$NamespaceSupport--);
  }

  // @port java:org.apache.xerces.util.NamespaceSupport#declarePrefix(Ljava/lang/String;Ljava/lang/String;)Z
  declarePrefix(string: string | null, string2: string | null): boolean {
    if (string === XMLSymbols.PREFIX_XML || string === XMLSymbols.PREFIX_XMLNS) {
      return false;
    }
    let n = this.fNamespaceSize;
    while (n > at(this.fContext, this.fCurrentContext$$NamespaceSupport)) {
      if (at(this.fNamespace, n - 2) === string) {
        aset(this.fNamespace, n - 1, string2);
        return true;
      }
      n -= 2;
    }
    if (this.fNamespaceSize === this.fNamespace!.length) {
      const stringArray = new Array<string | null>(this.fNamespaceSize * 2).fill(null);
      for (let i = 0; i < this.fNamespaceSize; i++) stringArray[i] = this.fNamespace![i]; // System.arraycopy (header)
      this.fNamespace = stringArray;
    }
    aset(this.fNamespace, this.fNamespaceSize++, string);
    aset(this.fNamespace, this.fNamespaceSize++, string2);
    return true;
  }

  // @port java:org.apache.xerces.util.NamespaceSupport#getURI(Ljava/lang/String;)Ljava/lang/String;
  getURI(string: string | null): string | null {
    let n = this.fNamespaceSize;
    while (n > 0) {
      if (at(this.fNamespace, n - 2) === string) {
        return at(this.fNamespace, n - 1);
      }
      n -= 2;
    }
    return null;
  }

  // @port java:org.apache.xerces.util.NamespaceSupport#getDeclaredPrefixCount()I
  getDeclaredPrefixCount(): number {
    return ((this.fNamespaceSize - at(this.fContext, this.fCurrentContext$$NamespaceSupport)) / 2) | 0;
  }

  // @port java:org.apache.xerces.util.NamespaceSupport#getDeclaredPrefixAt(I)Ljava/lang/String;
  getDeclaredPrefixAt(n: number): string | null {
    return at(this.fNamespace, at(this.fContext, this.fCurrentContext$$NamespaceSupport) + n * 2);
  }

  // @port java:org.apache.xerces.util.NamespaceSupport#getParentContext()Lorg/apache/xerces/xni/NamespaceContext;
  getParentContext(): NamespaceContext | null {
    if (this.fCurrentContext$$NamespaceSupport === 1) {
      return null;
    }
    return NamespaceSupport$Context.new$OI(this, this.fCurrentContext$$NamespaceSupport - 1);
  }
}

// An inner class (final): its constructor takes the NamespaceSupport and keeps it in this$0 after super(), as
// this javac compiled it (javap -c); its methods read the outer object's arrays through it.
// @port java:org.apache.xerces.util.NamespaceSupport$Context
export class NamespaceSupport$Context implements NamespaceContext {
  static readonly $javaName: string = "org.apache.xerces.util.NamespaceSupport$Context";

  // @port java:org.apache.xerces.util.NamespaceSupport$Context#fCurrentContext:I
  private fCurrentContext$$NamespaceSupport$Context: number = 0;
  // @port java:org.apache.xerces.util.NamespaceSupport$Context#this$0:Lorg/apache/xerces/util/NamespaceSupport;
  this$0: NamespaceSupport | null = null;

  // @port java:org.apache.xerces.util.NamespaceSupport$Context#<init>(Lorg/apache/xerces/util/NamespaceSupport;I)V
  protected init$OI(this$0: NamespaceSupport | null, n: number): void {
    // super(): java.lang.Object
    this.this$0 = this$0;
    this.setCurrentContext(n);
  }
  static new$OI(this$0: NamespaceSupport | null, n: number): NamespaceSupport$Context {
    const o = new NamespaceSupport$Context();
    o.init$OI(this$0, n);
    return o;
  }

  // @port java:org.apache.xerces.util.NamespaceSupport$Context#setCurrentContext(I)V
  setCurrentContext(n: number): void {
    this.fCurrentContext$$NamespaceSupport$Context = n;
  }

  // @port java:org.apache.xerces.util.NamespaceSupport$Context#getURI(Ljava/lang/String;)Ljava/lang/String;
  getURI(string: string | null): string | null {
    const outer = this.this$0!;
    let n = outer.fNamespaceSize;
    while (n > 0) {
      if (at(outer.fNamespace, n - 2) === string) {
        return at(outer.fNamespace, n - 1);
      }
      n -= 2;
    }
    return null;
  }

  // @port java:org.apache.xerces.util.NamespaceSupport$Context#getDeclaredPrefixCount()I
  getDeclaredPrefixCount(): number {
    const outer = this.this$0!;
    return ((outer.fNamespaceSize - at(outer.fContext, this.fCurrentContext$$NamespaceSupport$Context)) / 2) | 0;
  }

  // @port java:org.apache.xerces.util.NamespaceSupport$Context#getDeclaredPrefixAt(I)Ljava/lang/String;
  getDeclaredPrefixAt(n: number): string | null {
    const outer = this.this$0!;
    return at(outer.fNamespace, at(outer.fContext, this.fCurrentContext$$NamespaceSupport$Context) + n * 2);
  }

  // @port java:org.apache.xerces.util.NamespaceSupport$Context#getParentContext()Lorg/apache/xerces/xni/NamespaceContext;
  getParentContext(): NamespaceContext | null {
    if (this.fCurrentContext$$NamespaceSupport$Context === 1) {
      return null;
    }
    this.setCurrentContext(this.fCurrentContext$$NamespaceSupport$Context - 1);
    return this;
  }
}

registerClass(NamespaceSupport);
registerClass(NamespaceSupport$Context);
