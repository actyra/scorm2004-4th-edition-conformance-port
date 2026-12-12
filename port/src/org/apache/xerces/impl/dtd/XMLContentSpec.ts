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
// Translated from port/decompiled/cfr/xercesImpl/org/apache/xerces/impl/dtd/XMLContentSpec.java (Vineflower's
// text is the same).
//
// @port java:org.apache.xerces.impl.dtd.XMLContentSpec
//
// Whole: every member of the slice. The other three constructors and setValues overloads (and the Provider
// interface they take) are not in it: no reached code calls them. A node of a DTD content model as DTDGrammar
// stores it: type 0 a leaf, value its name and otherValue its uri; 1 ?, 2 *, 3 +, 4 a choice and 5 a sequence,
// value and otherValue each an int[1] holding a child's index (otherValue {-1} for the unary three); 6, 7 and 8
// wildcards, which only a schema makes.
//
// hashCode and equals are what a Hashtable would call on a key (#119, scripts/sax-frontier.ts
// JDK_CALLBACKS); no class of the jar calls either (javap). hashCode calls each value's hashCode: a String's
// is String.hashCode, an int[]'s is Object's, the identity hash (runtime.JAVA_IDENTITY_HASH), and a null
// value throws NullPointerException, as every leaf's null otherValue does. equals compares the two values
// with == (ledger/xerces-identity.json): an int[] by reference, as === does, a String a grammar's interned
// name or uri.
import { registerClass } from "../../../../../java/classes.ts";
import { stringHashCode } from "../../../../../java/Hashtable.ts";
import { JAVA_IDENTITY_HASH, javaObjectHashCode, throwJava } from "../../../../../java/runtime.ts";

/** value.hashCode() for a value of the Object fields: a String, an int[] or another object. */
function hashOf(o: unknown): number {
  if (o === null) throwJava("NullPointerException");
  if (typeof o === "string") return stringHashCode(o);
  if (Array.isArray(o)) return JAVA_IDENTITY_HASH;
  return javaObjectHashCode(o as object);
}

export class XMLContentSpec {
  static readonly $javaName: string = "org.apache.xerces.impl.dtd.XMLContentSpec";

  // @port java:org.apache.xerces.impl.dtd.XMLContentSpec#type:S
  type: number = 0;
  // @port java:org.apache.xerces.impl.dtd.XMLContentSpec#value:Ljava/lang/Object;
  value: unknown = null;
  // @port java:org.apache.xerces.impl.dtd.XMLContentSpec#otherValue:Ljava/lang/Object;
  otherValue: unknown = null;

  // @port java:org.apache.xerces.impl.dtd.XMLContentSpec#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
    this.clear();
  }
  static new$(): XMLContentSpec {
    const o = new XMLContentSpec();
    o.init$();
    return o;
  }

  // @port java:org.apache.xerces.impl.dtd.XMLContentSpec#clear()V
  clear(): void {
    this.type = -1;
    this.value = null;
    this.otherValue = null;
  }

  // @port java:org.apache.xerces.impl.dtd.XMLContentSpec#setValues(SLjava/lang/Object;Ljava/lang/Object;)V
  setValues$HOO(s: number, object: unknown, object2: unknown): void {
    this.type = s;
    this.value = object;
    this.otherValue = object2;
  }

  // @port java:org.apache.xerces.impl.dtd.XMLContentSpec#hashCode()I
  hashCode(): number {
    return (this.type << 16) | (hashOf(this.value) << 8) | hashOf(this.otherValue);
  }

  // @port java:org.apache.xerces.impl.dtd.XMLContentSpec#equals(Ljava/lang/Object;)Z
  equals(object: unknown): boolean {
    if (object !== null && object instanceof XMLContentSpec) {
      return this.type === object.type && this.value === object.value && this.otherValue === object.otherValue;
    }
    return false;
  }
}

registerClass(XMLContentSpec);
