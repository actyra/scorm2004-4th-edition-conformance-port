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
// Translated from port/decompiled/cfr/xercesImpl/org/apache/xerces/xni/QName.java (Vineflower's text is the
// same).
//
// Split (translation-conventions.md section 2): the members step 2 needs, as scripts/sax-frontier.ts computes
// them (test/xerces-split.test.ts): the members the SAX parse runs (oracle/sax-touched.json), QName(), clear()
// and both setValues, and the QName(String, String, String, String) and QName(QName) constructors, which
// methods it needs call (#117), and hashCode(), equals(Object) and toString(), which the JDK may call back:
// the fixpoint resolves a Hashtable's or Vector's calls of its keys' hashCode and equals, and a StringBuffer's
// call of an appended object's toString, in every class the required code creates, QName among them (#119;
// scripts/sax-frontier.ts JDK_CALLBACKS). Still to come with a later step: clone().
import { registerClass } from "../../../../java/classes.ts";
import { stringHashCode } from "../../../../java/Hashtable.ts";
import { deref } from "../../../../java/runtime.ts";

export class QName {
  static readonly $javaName: string = "org.apache.xerces.xni.QName";

  // @port java:org.apache.xerces.xni.QName#prefix:Ljava/lang/String;
  prefix: string | null = null;
  // @port java:org.apache.xerces.xni.QName#localpart:Ljava/lang/String;
  localpart: string | null = null;
  // @port java:org.apache.xerces.xni.QName#rawname:Ljava/lang/String;
  rawname: string | null = null;
  // @port java:org.apache.xerces.xni.QName#uri:Ljava/lang/String;
  uri: string | null = null;

  // @port java:org.apache.xerces.xni.QName#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
    this.clear();
  }
  static new$(): QName {
    const o = new QName();
    o.init$();
    return o;
  }

  // @port java:org.apache.xerces.xni.QName#<init>(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)V
  protected init$SSSS(string: string | null, string2: string | null, string3: string | null, string4: string | null): void {
    // super(): java.lang.Object
    this.setValues$SSSS(string, string2, string3, string4);
  }
  static new$SSSS(string: string | null, string2: string | null, string3: string | null, string4: string | null): QName {
    const o = new QName();
    o.init$SSSS(string, string2, string3, string4);
    return o;
  }

  // @port java:org.apache.xerces.xni.QName#<init>(Lorg/apache/xerces/xni/QName;)V
  protected init$O(qName: QName | null): void {
    // super(): java.lang.Object
    this.setValues$O(qName);
  }
  static new$O(qName: QName | null): QName {
    const o = new QName();
    o.init$O(qName);
    return o;
  }

  // @port java:org.apache.xerces.xni.QName#setValues(Lorg/apache/xerces/xni/QName;)V
  setValues$O(qName: QName | null): void {
    this.prefix = deref(qName).prefix;
    this.localpart = deref(qName).localpart;
    this.rawname = deref(qName).rawname;
    this.uri = deref(qName).uri;
  }

  // @port java:org.apache.xerces.xni.QName#setValues(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)V
  setValues$SSSS(string: string | null, string2: string | null, string3: string | null, string4: string | null): void {
    this.prefix = string;
    this.localpart = string2;
    this.rawname = string3;
    this.uri = string4;
  }

  // @port java:org.apache.xerces.xni.QName#clear()V
  clear(): void {
    this.prefix = null;
    this.localpart = null;
    this.rawname = null;
    this.uri = null;
  }

  // @port java:org.apache.xerces.xni.QName#hashCode()I
  hashCode(): number {
    if (this.uri !== null) {
      return (stringHashCode(this.uri) + stringHashCode(deref(this.localpart))) | 0;
    }
    return stringHashCode(deref(this.rawname));
  }

  // @port java:org.apache.xerces.xni.QName#equals(Ljava/lang/Object;)Z
  equals(object: unknown): boolean {
    if (object instanceof QName) {
      const qName = object;
      if (qName.uri !== null) {
        return this.uri === qName.uri && this.localpart === qName.localpart;
      }
      if (this.uri === null) {
        return this.rawname === qName.rawname;
      }
    }
    return false;
  }

  // @port java:org.apache.xerces.xni.QName#toString()Ljava/lang/String;
  toString(): string {
    let stringBuffer = "";
    let bl = false;
    if (this.prefix !== null) {
      stringBuffer += 'prefix="' + this.prefix + '"';
      bl = true;
    }
    if (this.localpart !== null) {
      if (bl) {
        stringBuffer += ",";
      }
      stringBuffer += 'localpart="' + this.localpart + '"';
      bl = true;
    }
    if (this.rawname !== null) {
      if (bl) {
        stringBuffer += ",";
      }
      stringBuffer += 'rawname="' + this.rawname + '"';
      bl = true;
    }
    if (this.uri !== null) {
      if (bl) {
        stringBuffer += ",";
      }
      stringBuffer += 'uri="' + this.uri + '"';
    }
    return stringBuffer;
  }
}

registerClass(QName);
