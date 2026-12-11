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
// Translated from port/decompiled/cfr/xercesImpl/org/apache/xerces/impl/io/UTF8Reader.java.
//
// @port java:org.apache.xerces.impl.io.UTF8Reader
//
// Every member the slice reaches: the constructor, read(char[], int, int), close and the three methods that throw.
// Nothing calls read(), skip, mark or reset, nor the other two constructors. So fSurrogate, which only read()
// sets, stays -1, and read(char[], int, int)'s branch for a surrogate held over runs in the tests alone, which
// set the field.
//
// read(char[], int, int) is bug for bug: a character it cannot finish after others it has read is put back at the
// start of fBuffer, fOffset its length, and the next call decodes those bytes, without a bulk read and whatever
// count it was asked for; a surrogate held over is written at n + 1, where the first character read overwrites it,
// n is not written, and the count returned includes it.
import { registerClass } from "../../../../../java/classes.ts";
import { writeChar } from "../../../../../java/chars.ts";
import { JavaReader, type JavaInputStream } from "../../../../../java/io.ts";
import type { JavaLocale } from "../../../../../java/Locale.ts";
import { aset, at, deref, throwJava } from "../../../../../java/runtime.ts";
import type { MessageFormatter } from "../../util/MessageFormatter.ts";

export class UTF8Reader extends JavaReader {
  static override readonly $javaName: string = "org.apache.xerces.impl.io.UTF8Reader";

  // @port java:org.apache.xerces.impl.io.UTF8Reader#fInputStream:Ljava/io/InputStream;
  protected fInputStream: JavaInputStream | null = null;
  // @port java:org.apache.xerces.impl.io.UTF8Reader#fBuffer:[B
  protected fBuffer: Int8Array | null = null;
  // @port java:org.apache.xerces.impl.io.UTF8Reader#fOffset:I
  protected fOffset: number = 0;
  // @port java:org.apache.xerces.impl.io.UTF8Reader#fSurrogate:I
  private fSurrogate: number = 0;
  // @port java:org.apache.xerces.impl.io.UTF8Reader#fFormatter:Lorg/apache/xerces/util/MessageFormatter;
  private fFormatter: MessageFormatter | null = null;
  // @port java:org.apache.xerces.impl.io.UTF8Reader#fLocale:Ljava/util/Locale;
  private fLocale: JavaLocale | null = null;

  // @port java:org.apache.xerces.impl.io.UTF8Reader#<init>(Ljava/io/InputStream;ILorg/apache/xerces/util/MessageFormatter;Ljava/util/Locale;)V
  protected init$OIOO(inputStream: JavaInputStream | null, n: number, messageFormatter: MessageFormatter | null, locale: JavaLocale | null): void {
    // super(): java.io.Reader
    this.fSurrogate = -1;
    this.fFormatter = null;
    this.fLocale = null;
    this.fInputStream = inputStream;
    this.fBuffer = new Int8Array(n);
    this.fFormatter = messageFormatter;
    this.fLocale = locale;
  }
  static new$OIOO(inputStream: JavaInputStream | null, n: number, messageFormatter: MessageFormatter | null, locale: JavaLocale | null): UTF8Reader {
    const o = new UTF8Reader();
    o.init$OIOO(inputStream, n, messageFormatter, locale);
    return o;
  }

  // @port java:org.apache.xerces.impl.io.UTF8Reader#read([CII)I
  override read$CII(cArray: Uint16Array | null, n: number, n2: number): number {
    let n3 = n;
    if (this.fSurrogate !== -1) {
      writeChar(cArray, n + 1, this.fSurrogate);
      this.fSurrogate = -1;
      --n2;
      ++n3;
    }
    let n4 = 0;
    if (this.fOffset === 0) {
      if (n2 > deref(this.fBuffer).length) {
        n2 = deref(this.fBuffer).length;
      }
      if ((n4 = deref(this.fInputStream).read$BII(deref(this.fBuffer), 0, n2)) === -1) {
        return -1;
      }
      n4 += n3 - n;
    } else {
      n4 = this.fOffset;
      this.fOffset = 0;
    }
    const n5 = n4;
    let n6 = 0;
    while (n6 < n5) {
      let n7: number;
      let n8: number;
      let n9: number;
      const n10 = at(this.fBuffer, n6) & 0xff;
      if (n10 < 128) {
        writeChar(cArray, n3++, n10);
      } else if ((n10 & 0xe0) === 192) {
        n9 = -1;
        if (++n6 < n5) {
          n9 = at(this.fBuffer, n6) & 0xff;
        } else {
          n9 = deref(this.fInputStream).read();
          if (n9 === -1) {
            if (n3 > n) {
              aset(this.fBuffer, 0, n10);
              this.fOffset = 1;
              return n3 - n;
            }
            this.expectedByte(2, 2);
          }
          ++n4;
        }
        if ((n9 & 0xc0) !== 128) {
          if (n3 > n) {
            aset(this.fBuffer, 0, n10);
            aset(this.fBuffer, 1, n9);
            this.fOffset = 2;
            return n3 - n;
          }
          this.invalidByte(2, 2, n9);
        }
        n8 = ((n10 << 6) & 0x7c0) | (n9 & 0x3f);
        writeChar(cArray, n3++, n8);
        --n4;
      } else if ((n10 & 0xf0) === 224) {
        n9 = -1;
        if (++n6 < n5) {
          n9 = at(this.fBuffer, n6) & 0xff;
        } else {
          n9 = deref(this.fInputStream).read();
          if (n9 === -1) {
            if (n3 > n) {
              aset(this.fBuffer, 0, n10);
              this.fOffset = 1;
              return n3 - n;
            }
            this.expectedByte(2, 3);
          }
          ++n4;
        }
        if ((n9 & 0xc0) !== 128) {
          if (n3 > n) {
            aset(this.fBuffer, 0, n10);
            aset(this.fBuffer, 1, n9);
            this.fOffset = 2;
            return n3 - n;
          }
          this.invalidByte(2, 3, n9);
        }
        n8 = -1;
        if (++n6 < n5) {
          n8 = at(this.fBuffer, n6) & 0xff;
        } else {
          n8 = deref(this.fInputStream).read();
          if (n8 === -1) {
            if (n3 > n) {
              aset(this.fBuffer, 0, n10);
              aset(this.fBuffer, 1, n9);
              this.fOffset = 2;
              return n3 - n;
            }
            this.expectedByte(3, 3);
          }
          ++n4;
        }
        if ((n8 & 0xc0) !== 128) {
          if (n3 > n) {
            aset(this.fBuffer, 0, n10);
            aset(this.fBuffer, 1, n9);
            aset(this.fBuffer, 2, n8);
            this.fOffset = 3;
            return n3 - n;
          }
          this.invalidByte(3, 3, n8);
        }
        n7 = ((n10 << 12) & 0xf000) | ((n9 << 6) & 0xfc0) | (n8 & 0x3f);
        writeChar(cArray, n3++, n7);
        n4 -= 2;
      } else if ((n10 & 0xf8) === 240) {
        let n11: number;
        n9 = -1;
        if (++n6 < n5) {
          n9 = at(this.fBuffer, n6) & 0xff;
        } else {
          n9 = deref(this.fInputStream).read();
          if (n9 === -1) {
            if (n3 > n) {
              aset(this.fBuffer, 0, n10);
              this.fOffset = 1;
              return n3 - n;
            }
            this.expectedByte(2, 4);
          }
          ++n4;
        }
        if ((n9 & 0xc0) !== 128) {
          if (n3 > n) {
            aset(this.fBuffer, 0, n10);
            aset(this.fBuffer, 1, n9);
            this.fOffset = 2;
            return n3 - n;
          }
          this.invalidByte(2, 4, n9);
        }
        n8 = -1;
        if (++n6 < n5) {
          n8 = at(this.fBuffer, n6) & 0xff;
        } else {
          n8 = deref(this.fInputStream).read();
          if (n8 === -1) {
            if (n3 > n) {
              aset(this.fBuffer, 0, n10);
              aset(this.fBuffer, 1, n9);
              this.fOffset = 2;
              return n3 - n;
            }
            this.expectedByte(3, 4);
          }
          ++n4;
        }
        if ((n8 & 0xc0) !== 128) {
          if (n3 > n) {
            aset(this.fBuffer, 0, n10);
            aset(this.fBuffer, 1, n9);
            aset(this.fBuffer, 2, n8);
            this.fOffset = 3;
            return n3 - n;
          }
          this.invalidByte(3, 4, n8);
        }
        n7 = -1;
        if (++n6 < n5) {
          n7 = at(this.fBuffer, n6) & 0xff;
        } else {
          n7 = deref(this.fInputStream).read();
          if (n7 === -1) {
            if (n3 > n) {
              aset(this.fBuffer, 0, n10);
              aset(this.fBuffer, 1, n9);
              aset(this.fBuffer, 2, n8);
              this.fOffset = 3;
              return n3 - n;
            }
            this.expectedByte(4, 4);
          }
          ++n4;
        }
        if ((n7 & 0xc0) !== 128) {
          if (n3 > n) {
            aset(this.fBuffer, 0, n10);
            aset(this.fBuffer, 1, n9);
            aset(this.fBuffer, 2, n8);
            aset(this.fBuffer, 3, n7);
            this.fOffset = 4;
            return n3 - n;
          }
          this.invalidByte(4, 4, n8);
        }
        if ((n11 = ((n10 << 2) & 0x1c) | ((n9 >> 4) & 3)) > 16) {
          this.invalidSurrogate(n11);
        }
        const n12 = n11 - 1;
        const n13 = n9 & 0xf;
        const n14 = n8 & 0x3f;
        const n15 = n7 & 0x3f;
        const n16 = 0xd800 | ((n12 << 6) & 0x3c0) | (n13 << 2) | (n14 >> 4);
        const n17 = 0xdc00 | ((n14 << 6) & 0x3c0) | n15;
        writeChar(cArray, n3++, n16);
        writeChar(cArray, n3++, n17);
        n4 -= 2;
      } else {
        if (n3 > n) {
          aset(this.fBuffer, 0, n10);
          this.fOffset = 1;
          return n3 - n;
        }
        this.invalidByte(1, 1, n10);
      }
      ++n6;
    }
    return n4;
  }

  // @port java:org.apache.xerces.impl.io.UTF8Reader#close()V
  override close(): void {
    deref(this.fInputStream).close();
  }

  // @port java:org.apache.xerces.impl.io.UTF8Reader#expectedByte(II)V
  private expectedByte(n: number, n2: number): void {
    const string = deref(this.fFormatter).formatMessage(this.fLocale, "ExpectedByte", [String(n), String(n2)]);
    throwJava("UTFDataFormatException", string);
  }

  // @port java:org.apache.xerces.impl.io.UTF8Reader#invalidByte(III)V
  private invalidByte(n: number, n2: number, n3: number): void {
    // n3, the byte, is not in the message.
    void n3;
    const string = deref(this.fFormatter).formatMessage(this.fLocale, "InvalidByte", [String(n), String(n2)]);
    throwJava("UTFDataFormatException", string);
  }

  // @port java:org.apache.xerces.impl.io.UTF8Reader#invalidSurrogate(I)V
  private invalidSurrogate(n: number): void {
    // The original also builds "high surrogate bits in UTF-8 sequence must not exceed 0x10 but found 0x" in a
    // StringBuffer it never reads. Integer.toHexString reads the int as unsigned.
    const string = deref(this.fFormatter).formatMessage(this.fLocale, "InvalidHighSurrogate", [(n >>> 0).toString(16)]);
    throwJava("UTFDataFormatException", string);
  }
}

registerClass(UTF8Reader);
