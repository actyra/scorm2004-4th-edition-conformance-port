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
// Translated from port/decompiled/cfr/xercesImpl/org/apache/xerces/util/ParserConfigurationSettings.java
// (Vineflower's text is the same but for its locals).
//
// Whole (#118) as far as the slice lists it: every member but the no-argument constructor, which only calls
// this(null) and which no class in the slice calls (the configurations call the one-argument constructor
// through super). The two lists are JavaVector and the two maps JavaHashtable, with Java 8's exceptions: a
// null name is kept by a list and found by contains, and is a NullPointerException in a map's get or put.
// A feature's Boolean.TRUE or Boolean.FALSE is the boolean itself (ledger/jdk-shims.json, Boolean.TRUE).
//
// A name that is not recognized goes to the parent settings when there are any, and otherwise is an
// XMLConfigurationException of type 0 (NOT_RECOGNIZED, a compile-time constant javac copies into the code).
// The parent's answer is dropped; only an exception it throws matters.
import { registerClass } from "../../../../java/classes.ts";
import { JavaHashtable } from "../../../../java/Hashtable.ts";
import { at, JavaVector } from "../../../../java/runtime.ts";
import type { XMLComponentManager } from "../xni/parser/XMLComponentManager.ts";
import { XMLConfigurationException } from "../xni/parser/XMLConfigurationException.ts";

// @port java:org.apache.xerces.util.ParserConfigurationSettings
export class ParserConfigurationSettings implements XMLComponentManager {
  static readonly $javaName: string = "org.apache.xerces.util.ParserConfigurationSettings";

  // @port java:org.apache.xerces.util.ParserConfigurationSettings#fRecognizedProperties:Ljava/util/Vector;
  protected fRecognizedProperties: JavaVector<string | null> | null = null;
  // @port java:org.apache.xerces.util.ParserConfigurationSettings#fProperties:Ljava/util/Hashtable;
  protected fProperties: JavaHashtable<string, unknown> | null = null;
  // @port java:org.apache.xerces.util.ParserConfigurationSettings#fRecognizedFeatures:Ljava/util/Vector;
  protected fRecognizedFeatures: JavaVector<string | null> | null = null;
  // @port java:org.apache.xerces.util.ParserConfigurationSettings#fFeatures:Ljava/util/Hashtable;
  protected fFeatures: JavaHashtable<string, boolean> | null = null;
  // @port java:org.apache.xerces.util.ParserConfigurationSettings#fParentSettings:Lorg/apache/xerces/xni/parser/XMLComponentManager;
  protected fParentSettings: XMLComponentManager | null = null;

  // @port java:org.apache.xerces.util.ParserConfigurationSettings#<init>(Lorg/apache/xerces/xni/parser/XMLComponentManager;)V
  protected init$O(xMLComponentManager: XMLComponentManager | null): void {
    // super(): java.lang.Object
    this.fRecognizedFeatures = JavaVector.new$() as JavaVector<string | null>;
    this.fRecognizedProperties = JavaVector.new$() as JavaVector<string | null>;
    this.fFeatures = new JavaHashtable<string, boolean>();
    this.fProperties = new JavaHashtable<string, unknown>();
    this.fParentSettings = xMLComponentManager;
  }
  static new$O(xMLComponentManager: XMLComponentManager | null): ParserConfigurationSettings {
    const o = new ParserConfigurationSettings();
    o.init$O(xMLComponentManager);
    return o;
  }

  // @port java:org.apache.xerces.util.ParserConfigurationSettings#addRecognizedFeatures([Ljava/lang/String;)V
  addRecognizedFeatures(stringArray: (string | null)[] | null): void {
    const n = stringArray !== null ? stringArray.length : 0;
    for (let n2 = 0; n2 < n; n2++) {
      const string = at(stringArray, n2);
      if (!this.fRecognizedFeatures!.contains(string)) {
        this.fRecognizedFeatures!.addElement(string);
      }
    }
  }

  // @port java:org.apache.xerces.util.ParserConfigurationSettings#setFeature(Ljava/lang/String;Z)V
  setFeature(string: string | null, bl: boolean): void {
    this.checkFeature(string);
    this.fFeatures!.put(string!, bl ? true : false); // Boolean.TRUE : Boolean.FALSE (header)
  }

  // @port java:org.apache.xerces.util.ParserConfigurationSettings#addRecognizedProperties([Ljava/lang/String;)V
  addRecognizedProperties(stringArray: (string | null)[] | null): void {
    const n = stringArray !== null ? stringArray.length : 0;
    for (let n2 = 0; n2 < n; n2++) {
      const string = at(stringArray, n2);
      if (!this.fRecognizedProperties!.contains(string)) {
        this.fRecognizedProperties!.addElement(string);
      }
    }
  }

  // @port java:org.apache.xerces.util.ParserConfigurationSettings#setProperty(Ljava/lang/String;Ljava/lang/Object;)V
  setProperty(string: string | null, object: unknown): void {
    this.checkProperty(string);
    this.fProperties!.put(string!, object);
  }

  // @port java:org.apache.xerces.util.ParserConfigurationSettings#getFeature(Ljava/lang/String;)Z
  getFeature(string: string | null): boolean {
    const bl = this.fFeatures!.get(string!);
    if (bl === null) {
      this.checkFeature(string);
      return false;
    }
    return bl;
  }

  // @port java:org.apache.xerces.util.ParserConfigurationSettings#getProperty(Ljava/lang/String;)Ljava/lang/Object;
  getProperty(string: string | null): unknown {
    const object = this.fProperties!.get(string!);
    if (object === null) {
      this.checkProperty(string);
    }
    return object;
  }

  // @port java:org.apache.xerces.util.ParserConfigurationSettings#checkFeature(Ljava/lang/String;)V
  protected checkFeature(string: string | null): void {
    if (!this.fRecognizedFeatures!.contains(string)) {
      if (this.fParentSettings !== null) {
        this.fParentSettings.getFeature(string);
      } else {
        throw XMLConfigurationException.new$HS(0, string);
      }
    }
  }

  // @port java:org.apache.xerces.util.ParserConfigurationSettings#checkProperty(Ljava/lang/String;)V
  protected checkProperty(string: string | null): void {
    if (!this.fRecognizedProperties!.contains(string)) {
      if (this.fParentSettings !== null) {
        this.fParentSettings.getProperty(string);
      } else {
        throw XMLConfigurationException.new$HS(0, string);
      }
    }
  }
}

registerClass(ParserConfigurationSettings);
