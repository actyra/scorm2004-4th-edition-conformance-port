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
// Translated from port/decompiled/cfr/xercesImpl/org/apache/xerces/xni/XMLString.java (Vineflower's text is the
// same).
//
// Split (translation-conventions.md section 2): the members step 2 needs, as scripts/sax-frontier.ts computes
// them (test/xerces-split.test.ts): the members the SAX parse runs (oracle/sax-touched.json), XMLString(),
// both setValues and toString, and clear() and equals(String), which methods it needs call (#117). Still to
// come with a later step: the XMLString(char[], int, int) and XMLString(XMLString) constructors and
// equals(char[], int, int).
//
// ch is a char[], a Uint16Array (src/java/chars.ts). setValues shares the caller's array, as Java does: an
// XMLString is a window onto a scanner's buffer, not a copy of it.
import { registerClass } from "../../../../java/classes.ts";
import { deref } from "../../../../java/runtime.ts";
import { charCode, readChar, stringFromChars } from "../../../../java/chars.ts";

export class XMLString {
  static readonly $javaName: string = "org.apache.xerces.xni.XMLString";

  // @port java:org.apache.xerces.xni.XMLString#ch:[C
  ch: Uint16Array | null = null;
  // @port java:org.apache.xerces.xni.XMLString#offset:I
  offset: number = 0;
  // @port java:org.apache.xerces.xni.XMLString#length:I
  length: number = 0;

  // @port java:org.apache.xerces.xni.XMLString#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
  }
  static new$(): XMLString {
    const o = new XMLString();
    o.init$();
    return o;
  }

  // @port java:org.apache.xerces.xni.XMLString#setValues([CII)V
  setValues$ACII(cArray: Uint16Array | null, n: number, n2: number): void {
    this.ch = cArray;
    this.offset = n;
    this.length = n2;
  }

  // @port java:org.apache.xerces.xni.XMLString#setValues(Lorg/apache/xerces/xni/XMLString;)V
  setValues$O(xMLString: XMLString | null): void {
    this.setValues$ACII(deref(xMLString).ch, deref(xMLString).offset, deref(xMLString).length);
  }

  // @port java:org.apache.xerces.xni.XMLString#clear()V
  clear(): void {
    this.ch = null;
    this.offset = 0;
    this.length = -1;
  }

  // @port java:org.apache.xerces.xni.XMLString#equals(Ljava/lang/String;)Z
  equals$S(string: string | null): boolean {
    if (string === null) {
      return false;
    }
    if (this.length !== string.length) {
      return false;
    }
    let n = 0;
    while (n < this.length) {
      if (readChar(this.ch, this.offset + n) !== charCode(string, n)) {
        return false;
      }
      ++n;
    }
    return true;
  }

  // @port java:org.apache.xerces.xni.XMLString#toString()Ljava/lang/String;
  toString(): string {
    return this.length > 0 ? stringFromChars(this.ch, this.offset, this.length) : "";
  }
}

registerClass(XMLString);
