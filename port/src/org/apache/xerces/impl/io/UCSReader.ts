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
// Translated from port/decompiled/cfr/xercesImpl/org/apache/xerces/impl/io/UCSReader.java.
//
// @port java:org.apache.xerces.impl.io.UCSReader
//
// Every member the slice reaches: the two constructors, read(char[], int, int) and close.
//
// Bug for bug: after an odd count of bytes, the byte that completes the last character is stored one place too
// far, so that character takes whatever the buffer held there, and a buffer read to its end is overrun; a UCS-4
// character keeps its low 16 bits.
import { registerClass } from "../../../../../java/classes.ts";
import { writeChar } from "../../../../../java/chars.ts";
import { JavaReader, type JavaInputStream } from "../../../../../java/io.ts";
import { aset, at, deref } from "../../../../../java/runtime.ts";

export class UCSReader extends JavaReader {
  static override readonly $javaName: string = "org.apache.xerces.impl.io.UCSReader";

  // @port java:org.apache.xerces.impl.io.UCSReader#fInputStream:Ljava/io/InputStream;
  protected fInputStream: JavaInputStream | null = null;
  // @port java:org.apache.xerces.impl.io.UCSReader#fBuffer:[B
  protected fBuffer: Int8Array | null = null;
  // @port java:org.apache.xerces.impl.io.UCSReader#fEncoding:S
  protected fEncoding: number = 0;

  // @port java:org.apache.xerces.impl.io.UCSReader#<init>(Ljava/io/InputStream;S)V
  protected init$OH(inputStream: JavaInputStream | null, s: number): void {
    this.init$OIH(inputStream, 8192, s);
  }
  static new$OH(inputStream: JavaInputStream | null, s: number): UCSReader {
    const o = new UCSReader();
    o.init$OH(inputStream, s);
    return o;
  }

  // @port java:org.apache.xerces.impl.io.UCSReader#<init>(Ljava/io/InputStream;IS)V
  protected init$OIH(inputStream: JavaInputStream | null, n: number, s: number): void {
    // super(): java.io.Reader
    this.fInputStream = inputStream;
    this.fBuffer = new Int8Array(n);
    this.fEncoding = s;
  }
  static new$OIH(inputStream: JavaInputStream | null, n: number, s: number): UCSReader {
    const o = new UCSReader();
    o.init$OIH(inputStream, n, s);
    return o;
  }

  // @port java:org.apache.xerces.impl.io.UCSReader#read([CII)I
  override read$CII(cArray: Uint16Array | null, n: number, n2: number): number {
    let n3: number;
    let n4: number;
    let n5: number;
    let n6: number;
    let n7: number;
    let n8 = n2 << (this.fEncoding >= 4 ? 2 : 1);
    if (n8 > deref(this.fBuffer).length) {
      n8 = deref(this.fBuffer).length;
    }
    if ((n7 = deref(this.fInputStream).read$BII(deref(this.fBuffer), 0, n8)) === -1) {
      return -1;
    }
    if (this.fEncoding >= 4) {
      n6 = (4 - (n7 & 3)) & 3;
      n5 = 0;
      while (n5 < n6) {
        n4 = deref(this.fInputStream).read();
        if (n4 === -1) {
          n3 = n5;
          while (n3 < n6) {
            aset(this.fBuffer, n7 + n3, 0);
            ++n3;
          }
          break;
        }
        aset(this.fBuffer, n7 + n5, n4);
        ++n5;
      }
      n7 += n6;
    } else {
      n6 = n7 & 1;
      if (n6 !== 0) {
        ++n7;
        n5 = deref(this.fInputStream).read();
        aset(this.fBuffer, n7, n5 === -1 ? 0 : n5);
      }
    }
    n6 = n7 >> (this.fEncoding >= 4 ? 2 : 1);
    n5 = 0;
    n4 = 0;
    while (n4 < n6) {
      n3 = at(this.fBuffer, n5++) & 0xff;
      const n9 = at(this.fBuffer, n5++) & 0xff;
      if (this.fEncoding >= 4) {
        const n10 = at(this.fBuffer, n5++) & 0xff;
        const n11 = at(this.fBuffer, n5++) & 0xff;
        writeChar(cArray, n + n4, this.fEncoding === 8 ? (n3 << 24) + (n9 << 16) + (n10 << 8) + n11 : (n11 << 24) + (n10 << 16) + (n9 << 8) + n3);
      } else {
        writeChar(cArray, n + n4, this.fEncoding === 2 ? (n3 << 8) + n9 : (n9 << 8) + n3);
      }
      ++n4;
    }
    return n6;
  }

  // @port java:org.apache.xerces.impl.io.UCSReader#close()V
  override close(): void {
    deref(this.fInputStream).close();
  }
}

registerClass(UCSReader);
