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
// Translated from port/decompiled/cfr/xercesImpl/org/apache/xerces/impl/io/ASCIIReader.java.
//
// @port java:org.apache.xerces.impl.io.ASCIIReader
//
// Every member the slice reaches: the constructor, read(char[], int, int) and close.
//
// Bug for bug: read(char[], int, int) tests a Java byte, which is signed, for being over 128, so it refuses
// nothing, and a byte from 0x80 up becomes the character 0xFF80 up (read() would have refused it, and nothing
// calls that).
import { registerClass } from "../../../../../java/classes.ts";
import { writeChar } from "../../../../../java/chars.ts";
import { JavaReader, type JavaInputStream } from "../../../../../java/io.ts";
import type { JavaLocale } from "../../../../../java/Locale.ts";
import { at, deref, throwJava } from "../../../../../java/runtime.ts";
import type { MessageFormatter } from "../../util/MessageFormatter.ts";

export class ASCIIReader extends JavaReader {
  static override readonly $javaName: string = "org.apache.xerces.impl.io.ASCIIReader";

  // @port java:org.apache.xerces.impl.io.ASCIIReader#fInputStream:Ljava/io/InputStream;
  protected fInputStream: JavaInputStream | null = null;
  // @port java:org.apache.xerces.impl.io.ASCIIReader#fBuffer:[B
  protected fBuffer: Int8Array | null = null;
  // @port java:org.apache.xerces.impl.io.ASCIIReader#fFormatter:Lorg/apache/xerces/util/MessageFormatter;
  private fFormatter: MessageFormatter | null = null;
  // @port java:org.apache.xerces.impl.io.ASCIIReader#fLocale:Ljava/util/Locale;
  private fLocale: JavaLocale | null = null;

  // @port java:org.apache.xerces.impl.io.ASCIIReader#<init>(Ljava/io/InputStream;ILorg/apache/xerces/util/MessageFormatter;Ljava/util/Locale;)V
  protected init$OIOO(inputStream: JavaInputStream | null, n: number, messageFormatter: MessageFormatter | null, locale: JavaLocale | null): void {
    // super(): java.io.Reader
    this.fFormatter = null;
    this.fLocale = null;
    this.fInputStream = inputStream;
    this.fBuffer = new Int8Array(n);
    this.fFormatter = messageFormatter;
    this.fLocale = locale;
  }
  static new$OIOO(inputStream: JavaInputStream | null, n: number, messageFormatter: MessageFormatter | null, locale: JavaLocale | null): ASCIIReader {
    const o = new ASCIIReader();
    o.init$OIOO(inputStream, n, messageFormatter, locale);
    return o;
  }

  // @port java:org.apache.xerces.impl.io.ASCIIReader#read([CII)I
  override read$CII(cArray: Uint16Array | null, n: number, n2: number): number {
    if (n2 > deref(this.fBuffer).length) {
      n2 = deref(this.fBuffer).length;
    }
    const n3 = deref(this.fInputStream).read$BII(deref(this.fBuffer), 0, n2);
    let n4 = 0;
    while (n4 < n3) {
      const by = at(this.fBuffer, n4);
      // Dead in the original: a byte is at most 127.
      /* node:coverage ignore next */
      if (by > 128) { throwJava("IOException", deref(this.fFormatter).formatMessage(this.fLocale, "InvalidASCII", [String(by)])); }
      writeChar(cArray, n + n4, by);
      ++n4;
    }
    return n3;
  }

  // @port java:org.apache.xerces.impl.io.ASCIIReader#close()V
  override close(): void {
    deref(this.fInputStream).close();
  }
}

registerClass(ASCIIReader);
