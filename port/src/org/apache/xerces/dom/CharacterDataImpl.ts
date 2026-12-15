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
// Translated from port/decompiled/vineflower/xercesImpl/org/apache/xerces/dom/CharacterDataImpl.java.
//
// Split (translation-conventions.md section 2): the members step 3 needs (scripts/sax-frontier.ts,
// domRequired). Still to come, with the steps that need them: the constructor().
//
import { registerClass } from "../../../../java/classes.ts";
import { DOMException, type W3CNode, type W3CNodeList } from "../../../../java/dom.ts";
import { ChildNode } from "./ChildNode.ts";
import type { CoreDocumentImpl } from "./CoreDocumentImpl.ts";
import { DOMMessageFormatter } from "./DOMMessageFormatter.ts";

export abstract class CharacterDataImpl extends ChildNode {
  static override readonly $javaName: string = "org.apache.xerces.dom.CharacterDataImpl";

  // @port java:org.apache.xerces.dom.CharacterDataImpl#data:Ljava/lang/String;
  data: string | null = null;
  // @port java:org.apache.xerces.dom.CharacterDataImpl#singletonNodeList:Lorg/w3c/dom/NodeList;
  private static singletonNodeList: W3CNodeList | null = null;

  // @port java:org.apache.xerces.dom.CharacterDataImpl#<clinit>()V
  static $clinit(): void {
    CharacterDataImpl.singletonNodeList = CharacterDataImpl$1.new$();
  }

  // @port java:org.apache.xerces.dom.CharacterDataImpl#<init>(Lorg/apache/xerces/dom/CoreDocumentImpl;Ljava/lang/String;)V
  protected init$OS(var1: CoreDocumentImpl | null, var2: string | null): void {
    super.init$O(var1);
    this.data = var2;
  }

  // @port java:org.apache.xerces.dom.CharacterDataImpl#getChildNodes()Lorg/w3c/dom/NodeList;
  override getChildNodes(): W3CNodeList | null {
    return CharacterDataImpl.singletonNodeList;
  }

  // @port java:org.apache.xerces.dom.CharacterDataImpl#getNodeValue()Ljava/lang/String;
  override getNodeValue(): string | null {
    if (this.needsSyncData$()) {
      this.synchronizeData();
    }
    return this.data;
  }

  // @port java:org.apache.xerces.dom.CharacterDataImpl#setNodeValueInternal(Ljava/lang/String;)V
  protected setNodeValueInternal(var1: string | null): void {
    if (this.isReadOnly$()) {
      const var4 = DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "NO_MODIFICATION_ALLOWED_ERR", null);
      throw DOMException.new$HS(7, var4);
    } else {
      if (this.needsSyncData$()) {
        this.synchronizeData();
      }
      const var2 = this.data;
      const var3 = this.ownerDocument();
      var3!.modifyingCharacterData(this);
      this.data = var1;
      var3!.modifiedCharacterData(this, var2, var1);
    }
  }

  // @port java:org.apache.xerces.dom.CharacterDataImpl#setNodeValue(Ljava/lang/String;)V
  override setNodeValue(var1: string | null): void {
    this.setNodeValueInternal(var1);
    this.ownerDocument()!.replacedText(this);
  }

  // @port java:org.apache.xerces.dom.CharacterDataImpl#getData()Ljava/lang/String;
  getData(): string | null {
    if (this.needsSyncData$()) {
      this.synchronizeData();
    }
    return this.data;
  }

  // @port java:org.apache.xerces.dom.CharacterDataImpl#getLength()I
  override getLength(): number {
    if (this.needsSyncData$()) {
      this.synchronizeData();
    }
    return this.data!.length;
  }

  // @port java:org.apache.xerces.dom.CharacterDataImpl#appendData(Ljava/lang/String;)V
  appendData(var1: string | null): void {
    if (this.isReadOnly$()) {
      const var2 = DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "NO_MODIFICATION_ALLOWED_ERR", null);
      throw DOMException.new$HS(7, var2);
    } else if (var1 !== null) {
      if (this.needsSyncData$()) {
        this.synchronizeData();
      }
      this.setNodeValue("" + this.data + var1);
    }
  }

  // @port java:org.apache.xerces.dom.CharacterDataImpl#setData(Ljava/lang/String;)V
  setData(var1: string | null): void {
    this.setNodeValue(var1);
  }
}

// @port java:org.apache.xerces.dom.CharacterDataImpl$1
export class CharacterDataImpl$1 implements W3CNodeList {
  static readonly $javaName: string = "org.apache.xerces.dom.CharacterDataImpl$1";

  // @port java:org.apache.xerces.dom.CharacterDataImpl$1#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
  }
  static new$(): CharacterDataImpl$1 {
    const o = new CharacterDataImpl$1();
    o.init$();
    return o;
  }

  // @port java:org.apache.xerces.dom.CharacterDataImpl$1#item(I)Lorg/w3c/dom/Node;
  item(var1: number): W3CNode | null {
    return null;
  }

  // @port java:org.apache.xerces.dom.CharacterDataImpl$1#getLength()I
  getLength(): number {
    return 0;
  }
}

registerClass(CharacterDataImpl$1);
registerClass(CharacterDataImpl);
