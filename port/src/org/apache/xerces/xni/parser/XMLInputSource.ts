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
// Translated from port/decompiled/cfr/xercesImpl/org/apache/xerces/xni/parser/XMLInputSource.java.
//
// @port java:org.apache.xerces.xni.parser.XMLInputSource
//
// Every member the slice reaches. The constructor from an XMLResourceIdentifier and the setters of the public,
// system and base ids are not in it.
import { registerClass } from "../../../../../java/classes.ts";
import type { JavaInputStream, JavaReader } from "../../../../../java/io.ts";

export class XMLInputSource {
  static readonly $javaName: string = "org.apache.xerces.xni.parser.XMLInputSource";

  // @port java:org.apache.xerces.xni.parser.XMLInputSource#fPublicId:Ljava/lang/String;
  protected fPublicId: string | null = null;
  // @port java:org.apache.xerces.xni.parser.XMLInputSource#fSystemId:Ljava/lang/String;
  protected fSystemId: string | null = null;
  // @port java:org.apache.xerces.xni.parser.XMLInputSource#fBaseSystemId:Ljava/lang/String;
  protected fBaseSystemId: string | null = null;
  // @port java:org.apache.xerces.xni.parser.XMLInputSource#fByteStream:Ljava/io/InputStream;
  protected fByteStream: JavaInputStream | null = null;
  // @port java:org.apache.xerces.xni.parser.XMLInputSource#fCharStream:Ljava/io/Reader;
  protected fCharStream: JavaReader | null = null;
  // @port java:org.apache.xerces.xni.parser.XMLInputSource#fEncoding:Ljava/lang/String;
  protected fEncoding: string | null = null;

  // @port java:org.apache.xerces.xni.parser.XMLInputSource#<init>(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)V
  protected init$SSS(string: string | null, string2: string | null, string3: string | null): void {
    // super(): java.lang.Object
    this.fPublicId = string;
    this.fSystemId = string2;
    this.fBaseSystemId = string3;
  }
  static new$SSS(string: string | null, string2: string | null, string3: string | null): XMLInputSource {
    const o = new XMLInputSource();
    o.init$SSS(string, string2, string3);
    return o;
  }

  // @port java:org.apache.xerces.xni.parser.XMLInputSource#<init>(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/io/InputStream;Ljava/lang/String;)V
  protected init$SSSInputStreamS(string: string | null, string2: string | null, string3: string | null, inputStream: JavaInputStream | null, string4: string | null): void {
    // super(): java.lang.Object
    this.fPublicId = string;
    this.fSystemId = string2;
    this.fBaseSystemId = string3;
    this.fByteStream = inputStream;
    this.fEncoding = string4;
  }
  static new$SSSInputStreamS(string: string | null, string2: string | null, string3: string | null, inputStream: JavaInputStream | null, string4: string | null): XMLInputSource {
    const o = new XMLInputSource();
    o.init$SSSInputStreamS(string, string2, string3, inputStream, string4);
    return o;
  }

  // @port java:org.apache.xerces.xni.parser.XMLInputSource#<init>(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/io/Reader;Ljava/lang/String;)V
  protected init$SSSReaderS(string: string | null, string2: string | null, string3: string | null, reader: JavaReader | null, string4: string | null): void {
    // super(): java.lang.Object
    this.fPublicId = string;
    this.fSystemId = string2;
    this.fBaseSystemId = string3;
    this.fCharStream = reader;
    this.fEncoding = string4;
  }
  static new$SSSReaderS(string: string | null, string2: string | null, string3: string | null, reader: JavaReader | null, string4: string | null): XMLInputSource {
    const o = new XMLInputSource();
    o.init$SSSReaderS(string, string2, string3, reader, string4);
    return o;
  }

  // @port java:org.apache.xerces.xni.parser.XMLInputSource#getPublicId()Ljava/lang/String;
  getPublicId(): string | null {
    return this.fPublicId;
  }

  // @port java:org.apache.xerces.xni.parser.XMLInputSource#getSystemId()Ljava/lang/String;
  getSystemId(): string | null {
    return this.fSystemId;
  }

  // @port java:org.apache.xerces.xni.parser.XMLInputSource#getBaseSystemId()Ljava/lang/String;
  getBaseSystemId(): string | null {
    return this.fBaseSystemId;
  }

  // @port java:org.apache.xerces.xni.parser.XMLInputSource#setByteStream(Ljava/io/InputStream;)V
  setByteStream(inputStream: JavaInputStream | null): void {
    this.fByteStream = inputStream;
  }

  // @port java:org.apache.xerces.xni.parser.XMLInputSource#getByteStream()Ljava/io/InputStream;
  getByteStream(): JavaInputStream | null {
    return this.fByteStream;
  }

  // @port java:org.apache.xerces.xni.parser.XMLInputSource#setCharacterStream(Ljava/io/Reader;)V
  setCharacterStream(reader: JavaReader | null): void {
    this.fCharStream = reader;
  }

  // @port java:org.apache.xerces.xni.parser.XMLInputSource#getCharacterStream()Ljava/io/Reader;
  getCharacterStream(): JavaReader | null {
    return this.fCharStream;
  }

  // @port java:org.apache.xerces.xni.parser.XMLInputSource#setEncoding(Ljava/lang/String;)V
  setEncoding(string: string | null): void {
    this.fEncoding = string;
  }

  // @port java:org.apache.xerces.xni.parser.XMLInputSource#getEncoding()Ljava/lang/String;
  getEncoding(): string | null {
    return this.fEncoding;
  }
}

registerClass(XMLInputSource);
