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
// Translated from port/decompiled/cfr/xercesImpl/org/apache/xerces/util/SymbolTable.java (Vineflower's text is
// the same).
//
// Split (translation-conventions.md section 2): the members the SAX parse runs (oracle/sax-touched.json), both
// constructors, both addSymbol and both hash methods, and both constructors of the nested Entry. Still to
// come, with a record of the whole CP test: containsSymbol(String) and containsSymbol(char[], int, int).
//
// The hashes keep Java's int arithmetic (Math.imul, | 0) and the mask the bytecode has, 0x7FFFFFF (27 bits).
// `hash % fTableSize` is irem (runtime.ts javaIntRem): a table of size 0 throws ArithmeticException "/ by zero"
// there, as the golden records. The parse itself makes tables of 101 entries or, through
// SynchronizedSymbolTable, 2039 (searched decompiled/cfr/xercesImpl for "new SymbolTable(",
// "new SynchronizedSymbolTable(" and "new ShadowedSymbolTable("). The hash is never negative and the size
// never is either (new Entry[n] refused it), so the bucket index is in range: the read goes through at() for
// a null fBuckets' NullPointerException, and the write after it indexes fBuckets directly.
//
// Entry interns nothing: String.intern is dropped (ledger/jdk-shims.json). Every string Xerces compares by
// reference in the methods the SAX parse runs is an interned constant or a symbol
// (ledger/xerces-identity.json), and there Java's == and the port's === agree.
import { registerClass } from "../../../../java/classes.ts";
import { at, deref, javaIntRem, throwJava } from "../../../../java/runtime.ts";
import { arraycopyChars, charCode, getChars, newChars, readChar, stringOfChars } from "../../../../java/chars.ts";

export class SymbolTable {
  static readonly $javaName: string = "org.apache.xerces.util.SymbolTable";

  // @port java:org.apache.xerces.util.SymbolTable#fBuckets:[Lorg/apache/xerces/util/SymbolTable$Entry;
  fBuckets: (SymbolTable$Entry | null)[] | null = null;
  // @port java:org.apache.xerces.util.SymbolTable#fTableSize:I
  fTableSize: number = 0;

  // @port java:org.apache.xerces.util.SymbolTable#<init>()V
  protected init$(): void {
    this.init$I(101);
  }
  static new$(): SymbolTable {
    const o = new SymbolTable();
    o.init$();
    return o;
  }

  // @port java:org.apache.xerces.util.SymbolTable#<init>(I)V
  protected init$I(n: number): void {
    // super(): java.lang.Object
    this.fBuckets = null;
    this.fTableSize = n;
    if (n < 0) throwJava("NegativeArraySizeException"); // new Entry[n]; no message on Java 8's HotSpot
    this.fBuckets = new Array<SymbolTable$Entry | null>(this.fTableSize).fill(null);
  }
  static new$I(n: number): SymbolTable {
    const o = new SymbolTable();
    o.init$I(n);
    return o;
  }

  // @port java:org.apache.xerces.util.SymbolTable#addSymbol(Ljava/lang/String;)Ljava/lang/String;
  addSymbol$S(string: string | null): string | null {
    let entry: SymbolTable$Entry;
    const n = javaIntRem(this.hash$S(string), this.fTableSize);
    const n2 = deref(string).length;
    let entry2 = at(this.fBuckets, n);
    while (entry2 !== null) {
      block4: {
        if (n2 === deref(entry2.characters).length) {
          let n3 = 0;
          while (n3 < n2) {
            if (charCode(deref(string), n3) === readChar(entry2.characters, n3)) {
              ++n3;
              continue;
            }
            break block4;
          }
          return entry2.symbol;
        }
      }
      entry2 = entry2.next;
    }
    this.fBuckets![n] = entry = SymbolTable$Entry.new$SO(string, this.fBuckets![n]);
    return entry.symbol;
  }

  // @port java:org.apache.xerces.util.SymbolTable#addSymbol([CII)Ljava/lang/String;
  addSymbol$ACII(cArray: Uint16Array | null, n: number, n2: number): string | null {
    let entry: SymbolTable$Entry;
    const n3 = javaIntRem(this.hash$ACII(cArray, n, n2), this.fTableSize);
    let entry2 = at(this.fBuckets, n3);
    while (entry2 !== null) {
      block4: {
        if (n2 === deref(entry2.characters).length) {
          let n4 = 0;
          while (n4 < n2) {
            if (readChar(cArray, (n + n4) | 0) === readChar(entry2.characters, n4)) {
              ++n4;
              continue;
            }
            break block4;
          }
          return entry2.symbol;
        }
      }
      entry2 = entry2.next;
    }
    this.fBuckets![n3] = entry = SymbolTable$Entry.new$ACIIO(cArray, n, n2, this.fBuckets![n3]);
    return entry.symbol;
  }

  // @port java:org.apache.xerces.util.SymbolTable#hash(Ljava/lang/String;)I
  hash$S(string: string | null): number {
    let n = 0;
    const n2 = deref(string).length;
    let n3 = 0;
    while (n3 < n2) {
      n = (Math.imul(n, 37) + charCode(deref(string), n3)) | 0;
      ++n3;
    }
    return n & 0x7ffffff;
  }

  // @port java:org.apache.xerces.util.SymbolTable#hash([CII)I
  hash$ACII(cArray: Uint16Array | null, n: number, n2: number): number {
    let n3 = 0;
    let n4 = 0;
    while (n4 < n2) {
      n3 = (Math.imul(n3, 37) + readChar(cArray, (n + n4) | 0)) | 0;
      ++n4;
    }
    return n3 & 0x7ffffff;
  }
}

export class SymbolTable$Entry {
  static readonly $javaName: string = "org.apache.xerces.util.SymbolTable$Entry";

  // @port java:org.apache.xerces.util.SymbolTable$Entry#symbol:Ljava/lang/String;
  symbol: string | null = null;
  // @port java:org.apache.xerces.util.SymbolTable$Entry#characters:[C
  characters: Uint16Array | null = null;
  // @port java:org.apache.xerces.util.SymbolTable$Entry#next:Lorg/apache/xerces/util/SymbolTable$Entry;
  next: SymbolTable$Entry | null = null;

  // @port java:org.apache.xerces.util.SymbolTable$Entry#<init>(Ljava/lang/String;Lorg/apache/xerces/util/SymbolTable$Entry;)V
  protected init$SO(string: string | null, entry: SymbolTable$Entry | null): void {
    // super(): java.lang.Object
    this.symbol = deref(string); // string.intern(): dropped (header)
    this.characters = newChars(deref(string).length);
    getChars(deref(string), 0, this.characters.length, this.characters, 0);
    this.next = entry;
  }
  static new$SO(string: string | null, entry: SymbolTable$Entry | null): SymbolTable$Entry {
    const o = new SymbolTable$Entry();
    o.init$SO(string, entry);
    return o;
  }

  // @port java:org.apache.xerces.util.SymbolTable$Entry#<init>([CIILorg/apache/xerces/util/SymbolTable$Entry;)V
  protected init$ACIIO(cArray: Uint16Array | null, n: number, n2: number, entry: SymbolTable$Entry | null): void {
    // super(): java.lang.Object
    this.characters = newChars(n2);
    arraycopyChars(cArray, n, this.characters, 0, n2);
    this.symbol = stringOfChars(this.characters); // new String(characters).intern(): intern dropped (header)
    this.next = entry;
  }
  static new$ACIIO(cArray: Uint16Array | null, n: number, n2: number, entry: SymbolTable$Entry | null): SymbolTable$Entry {
    const o = new SymbolTable$Entry();
    o.init$ACIIO(cArray, n, n2, entry);
    return o;
  }
}

registerClass(SymbolTable);
registerClass(SymbolTable$Entry);
