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
// Translated from port/decompiled/cfr/xercesImpl/org/apache/xerces/util/XMLStringBuffer.java (Vineflower's text
// is the same).
//
// Split (translation-conventions.md section 2): the members the SAX parse runs (oracle/sax-touched.json),
// XMLStringBuffer() and XMLStringBuffer(int), clear() and the four append methods. Still to come, with a
// record of the whole CP test: the XMLStringBuffer(char), (String), (char[], int, int) and (XMLString)
// constructors.
//
// The sums keep Java's int arithmetic (| 0): a length past 2^31 - 1 wraps there, and new char[] or
// System.arraycopy then throws as Java's would (src/java/chars.ts).
import { registerClass } from "../../../../java/classes.ts";
import { deref } from "../../../../java/runtime.ts";
import { arraycopyChars, getChars, newChars, writeChar } from "../../../../java/chars.ts";
import { XMLString } from "../xni/XMLString.ts";

export class XMLStringBuffer extends XMLString {
  static override readonly $javaName: string = "org.apache.xerces.util.XMLStringBuffer";

  // @port java:org.apache.xerces.util.XMLStringBuffer#fOneCharBuffer:[C
  private fOneCharBuffer: Uint16Array | null = null;

  // @port java:org.apache.xerces.util.XMLStringBuffer#<init>()V
  protected override init$(): void {
    this.init$I(32);
  }
  static override new$(): XMLStringBuffer {
    const o = new XMLStringBuffer();
    o.init$();
    return o;
  }

  // @port java:org.apache.xerces.util.XMLStringBuffer#<init>(I)V
  protected init$I(n: number): void {
    super.init$();
    this.fOneCharBuffer = newChars(1);
    this.ch = newChars(n);
  }
  static new$I(n: number): XMLStringBuffer {
    const o = new XMLStringBuffer();
    o.init$I(n);
    return o;
  }

  // @port java:org.apache.xerces.util.XMLStringBuffer#clear()V
  override clear(): void {
    this.offset = 0;
    this.length = 0;
  }

  // @port java:org.apache.xerces.util.XMLStringBuffer#append(C)V
  append$C(c: number): void {
    writeChar(this.fOneCharBuffer, 0, c);
    this.append$ACII(this.fOneCharBuffer, 0, 1);
  }

  // @port java:org.apache.xerces.util.XMLStringBuffer#append(Ljava/lang/String;)V
  append$S(string: string | null): void {
    const n = deref(string).length;
    if (((this.length + n) | 0) > deref(this.ch).length) {
      const cArray = newChars((deref(this.ch).length + n + 32) | 0);
      arraycopyChars(this.ch, 0, cArray, 0, this.length);
      this.ch = cArray;
    }
    getChars(deref(string), 0, n, this.ch, this.length);
    this.length = (this.length + n) | 0;
  }

  // @port java:org.apache.xerces.util.XMLStringBuffer#append([CII)V
  append$ACII(cArray: Uint16Array | null, n: number, n2: number): void {
    if (((this.length + n2) | 0) > deref(this.ch).length) {
      const cArray2 = newChars((deref(this.ch).length + n2 + 32) | 0);
      arraycopyChars(this.ch, 0, cArray2, 0, this.length);
      this.ch = cArray2;
    }
    arraycopyChars(cArray, n, this.ch, this.length, n2);
    this.length = (this.length + n2) | 0;
  }

  // @port java:org.apache.xerces.util.XMLStringBuffer#append(Lorg/apache/xerces/xni/XMLString;)V
  append$O(xMLString: XMLString | null): void {
    this.append$ACII(deref(xMLString).ch, deref(xMLString).offset, deref(xMLString).length);
  }
}

registerClass(XMLStringBuffer);
