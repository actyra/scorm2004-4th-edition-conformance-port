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
// Translated from port/decompiled/vineflower/xercesImpl/org/apache/xerces/dom/DocumentImpl.java.
//
// @port java:org.apache.xerces.dom.DocumentImpl
//
import { instanceTest, registerClass } from "../../../../java/classes.ts";
import type { JavaHashtable } from "../../../../java/Hashtable.ts";
import { W3CEventException, type W3CDOMImplementation, type W3CEvent, type W3CEventListener, type W3CNode } from "../../../../java/dom.ts";
import { JavaVector, caught, deref, isJavaVector, javaCheckCast } from "../../../../java/runtime.ts";
import type { AttrImpl } from "./AttrImpl.ts";
import { CoreDocumentImpl } from "./CoreDocumentImpl.ts";
import { DOMImplementationImpl } from "./DOMImplementationImpl.ts";
import { DOMMessageFormatter } from "./DOMMessageFormatter.ts";
import { LCount } from "./LCount.ts";
import type { NodeImpl } from "./NodeImpl.ts";
import type { EventImpl } from "./events/EventImpl.ts";
import { MutationEventImpl } from "./events/MutationEventImpl.ts";

const isAttrImpl = instanceTest<AttrImpl>("org.apache.xerces.dom.AttrImpl");
const isDocumentImpl$LEntry = instanceTest<DocumentImpl$LEntry>("org.apache.xerces.dom.DocumentImpl$LEntry");
const isNodeImpl = instanceTest<NodeImpl>("org.apache.xerces.dom.NodeImpl");
const isEventImpl = instanceTest<EventImpl>("org.apache.xerces.dom.events.EventImpl");

export class DocumentImpl extends CoreDocumentImpl {
  static override readonly $javaName: string = "org.apache.xerces.dom.DocumentImpl";

  // @port java:org.apache.xerces.dom.DocumentImpl#iterators:Ljava/util/Vector;
  protected iterators: JavaVector<unknown> | null = null;
  // @port java:org.apache.xerces.dom.DocumentImpl#ranges:Ljava/util/Vector;
  protected ranges: JavaVector<unknown> | null = null;
  // @port java:org.apache.xerces.dom.DocumentImpl#eventListeners:Ljava/util/Hashtable;
  protected eventListeners: JavaHashtable<unknown, unknown> | null = null;
  // @port java:org.apache.xerces.dom.DocumentImpl#mutationEvents:Z
  // Protected in Java, whose package access lets the deferred classes use it; TypeScript has none.
  mutationEvents: boolean = false;
  // @port java:org.apache.xerces.dom.DocumentImpl#savedEnclosingAttr:Lorg/apache/xerces/dom/DocumentImpl$EnclosingAttr;
  savedEnclosingAttr: DocumentImpl$EnclosingAttr | null = null;

  // @port java:org.apache.xerces.dom.DocumentImpl#<init>()V
  protected override init$(): void {
    super.init$();
    this.mutationEvents = false;
  }
  static override new$(): DocumentImpl {
    const o = new DocumentImpl();
    o.init$();
    return o;
  }

  // @port java:org.apache.xerces.dom.DocumentImpl#<init>(Z)V
  protected override init$Z(var1: boolean): void {
    super.init$Z(var1);
    this.mutationEvents = false;
  }
  static override new$Z(var1: boolean): DocumentImpl {
    const o = new DocumentImpl();
    o.init$Z(var1);
    return o;
  }

  // @port java:org.apache.xerces.dom.DocumentImpl#cloneNode(Z)Lorg/w3c/dom/Node;
  override cloneNode(var1: boolean): W3CNode | null {
    const var2 = DocumentImpl.new$();
    this.callUserDataHandlers(this, var2, 1);
    this.cloneNode$OZ(var2, var1);
    var2!.mutationEvents = this.mutationEvents;
    return var2;
  }

  // @port java:org.apache.xerces.dom.DocumentImpl#getImplementation()Lorg/w3c/dom/DOMImplementation;
  override getImplementation(): W3CDOMImplementation | null {
    return DOMImplementationImpl.getDOMImplementation();
  }

  // @port java:org.apache.xerces.dom.DocumentImpl#replacedText(Lorg/apache/xerces/dom/NodeImpl;)V
  override replacedText(var1: NodeImpl | null): void {
    // Dead in the original: only createRange fills ranges, and no class of the suite calls it, so its class is not translated.
    /* node:coverage ignore next */
    if (this.ranges !== null) throw new Error("DocumentImpl.replacedText: RangeImpl.receiveReplacedText is not translated");
  }

  // @port java:org.apache.xerces.dom.DocumentImpl#setMutationEvents(Z)V
  override setMutationEvents(var1: boolean): void {
    this.mutationEvents = var1;
  }

  // @port java:org.apache.xerces.dom.DocumentImpl#getMutationEvents()Z
  override getMutationEvents(): boolean {
    return this.mutationEvents;
  }

  // @port java:org.apache.xerces.dom.DocumentImpl#getEventListeners(Lorg/apache/xerces/dom/NodeImpl;)Ljava/util/Vector;
  protected getEventListeners(var1: NodeImpl | null): JavaVector<unknown> | null {
    return this.eventListeners === null ? null : javaCheckCast(this.eventListeners!.get(var1), isJavaVector, "java.util.Vector");
  }

  // @port java:org.apache.xerces.dom.DocumentImpl#dispatchEvent(Lorg/apache/xerces/dom/NodeImpl;Lorg/w3c/dom/events/Event;)Z
  override dispatchEvent$OO(var1: NodeImpl | null, var2: W3CEvent | null): boolean {
    if (var2 === null) {
      return false;
    } else {
      const var3 = javaCheckCast(var2, isEventImpl, "org.apache.xerces.dom.events.EventImpl");
      if (var3!.initialized && var3!.type !== null && !(deref(var3!.type) === "")) {
        const var18 = LCount.lookup(var3!.getType());
        if (var18!.captures + var18!.bubbles + var18!.defaults === 0) {
          return var3!.preventDefault$$EventImpl;
        } else {
          var3!.target = var1;
          var3!.stopPropagation$$EventImpl = false;
          var3!.preventDefault$$EventImpl = false;
          const var5 = JavaVector.new$II(10, 10);
          for (let var7: W3CNode | null = var1!.getParentNode(); var7 !== null; var7 = var7!.getParentNode()) {
            var5!.addElement(var7);
          }
          if (var18!.captures > 0) {
            var3!.eventPhase = 1;
            for (let var8: number = var5!.size() - 1; var8 >= 0 && !var3!.stopPropagation$$EventImpl; var8--) {
              const var9 = javaCheckCast(var5!.elementAt(var8), isNodeImpl, "org.apache.xerces.dom.NodeImpl");
              var3!.currentTarget = var9;
              const var10 = this.getEventListeners(var9);
              if (var10 !== null) {
                const var11 = javaCheckCast(var10!.clone(), isJavaVector, "java.util.Vector");
                for (let var12: number = var11!.size() - 1; var12 >= 0; var12--) {
                  const var13 = javaCheckCast(var11!.elementAt(var12), isDocumentImpl$LEntry, "org.apache.xerces.dom.DocumentImpl$LEntry");
                  if (var13!.useCapture && deref(var13!.type) === var3!.type && var10!.contains(var13)) {
                    try {
                      var13!.listener!.handleEvent(var3);
                    } catch ($e) {
                      caught($e, "Exception");
                    }
                  }
                }
              }
            }
          }
          if (var18!.bubbles > 0) {
            var3!.eventPhase = 2;
            var3!.currentTarget = var1;
            let var19: JavaVector<unknown> | null = this.getEventListeners(var1);
            if (!var3!.stopPropagation$$EventImpl && var19 !== null) {
              const var21 = javaCheckCast(var19!.clone(), isJavaVector, "java.util.Vector");
              for (let var23: number = var21!.size() - 1; var23 >= 0; var23--) {
                const var25 = javaCheckCast(var21!.elementAt(var23), isDocumentImpl$LEntry, "org.apache.xerces.dom.DocumentImpl$LEntry");
                if (!var25!.useCapture && deref(var25!.type) === var3!.type && var19!.contains(var25)) {
                  try {
                    var25!.listener!.handleEvent(var3);
                  } catch ($e) {
                    caught($e, "Exception");
                  }
                }
              }
            }
            if (var3!.bubbles) {
              var3!.eventPhase = 3;
              for (let var22: number = 0; var22 < var5!.size() && !var3!.stopPropagation$$EventImpl; var22++) {
                const var24 = javaCheckCast(var5!.elementAt(var22), isNodeImpl, "org.apache.xerces.dom.NodeImpl");
                var3!.currentTarget = var24;
                var19 = this.getEventListeners(var24);
                if (var19 !== null) {
                  const var26 = javaCheckCast(var19!.clone(), isJavaVector, "java.util.Vector");
                  for (let var27: number = var26!.size() - 1; var27 >= 0; var27--) {
                    const var28 = javaCheckCast(var26!.elementAt(var27), isDocumentImpl$LEntry, "org.apache.xerces.dom.DocumentImpl$LEntry");
                    if (!var28!.useCapture && deref(var28!.type) === var3!.type && var19!.contains(var28)) {
                      try {
                        var28!.listener!.handleEvent(var3);
                      } catch ($e) {
                        caught($e, "Exception");
                      }
                    }
                  }
                }
              }
            }
          }
          // if (defaults > 0 && cancelable && !preventDefault) {}: an empty arm in the original.
          return var3!.preventDefault$$EventImpl;
        }
      } else {
        const var4 = DOMMessageFormatter.formatMessage("http://www.w3.org/dom/DOMTR", "UNSPECIFIED_EVENT_TYPE_ERR", null);
        throw W3CEventException.new$HS(0, var4);
      }
    }
  }

  // @port java:org.apache.xerces.dom.DocumentImpl#dispatchEventToSubtree(Lorg/apache/xerces/dom/NodeImpl;Lorg/w3c/dom/Node;Lorg/w3c/dom/events/Event;)V
  protected dispatchEventToSubtree(var1: NodeImpl | null, var2: W3CNode | null, var3: W3CEvent | null): void {
    const var4 = this.getEventListeners(var1);
    if (var4 !== null && var2 !== null) {
      javaCheckCast(var2, isNodeImpl, "org.apache.xerces.dom.NodeImpl")!.dispatchEvent(var3);
      if (var2!.getNodeType() === 1) {
        const var5 = var2!.getAttributes();
        for (let var6: number = var5!.getLength() - 1; var6 >= 0; var6--) {
          this.dispatchEventToSubtree(var1, var5!.item(var6), var3);
        }
      }
      this.dispatchEventToSubtree(var1, var2!.getFirstChild(), var3);
      this.dispatchEventToSubtree(var1, var2!.getNextSibling(), var3);
    }
  }

  // @port java:org.apache.xerces.dom.DocumentImpl#dispatchAggregateEvents(Lorg/apache/xerces/dom/NodeImpl;Lorg/apache/xerces/dom/DocumentImpl$EnclosingAttr;)V
  protected dispatchAggregateEvents$OO(var1: NodeImpl | null, var2: DocumentImpl$EnclosingAttr | null): void {
    if (var2 !== null) {
      this.dispatchAggregateEvents$OOSH(var1, var2!.node, var2!.oldvalue, 1);
    } else {
      this.dispatchAggregateEvents$OOSH(var1, null, null, 0);
    }
  }

  // @port java:org.apache.xerces.dom.DocumentImpl#dispatchAggregateEvents(Lorg/apache/xerces/dom/NodeImpl;Lorg/apache/xerces/dom/AttrImpl;Ljava/lang/String;S)V
  protected dispatchAggregateEvents$OOSH(var1: NodeImpl | null, var2: AttrImpl | null, var3: string | null, var4: number): void {
    let var5: NodeImpl | null = null;
    if (var2 !== null) {
      const var6 = LCount.lookup("DOMAttrModified");
      var5 = javaCheckCast(var2!.getOwnerElement(), isNodeImpl, "org.apache.xerces.dom.NodeImpl");
      if (var6!.captures + var6!.bubbles + var6!.defaults > 0 && var5 !== null) {
        const var7 = MutationEventImpl.new$();
        var7!.initMutationEvent("DOMAttrModified", true, false, var2, var3, var2!.getNodeValue(), var2!.getNodeName(), var4);
        var5!.dispatchEvent(var7);
      }
    }
    const var8 = LCount.lookup("DOMSubtreeModified");
    if (var8!.captures + var8!.bubbles + var8!.defaults > 0) {
      const var9 = MutationEventImpl.new$();
      var9!.initMutationEvent("DOMSubtreeModified", true, false, null, null, null, null, 0);
      if (var2 !== null) {
        this.dispatchEvent$OO(var2, var9);
        if (var5 !== null) {
          this.dispatchEvent$OO(var5, var9);
        }
      } else {
        this.dispatchEvent$OO(var1, var9);
      }
    }
  }

  // @port java:org.apache.xerces.dom.DocumentImpl#saveEnclosingAttr(Lorg/apache/xerces/dom/NodeImpl;)V
  protected saveEnclosingAttr(var1: NodeImpl | null): void {
    this.savedEnclosingAttr = null;
    const var2 = LCount.lookup("DOMAttrModified");
    if (var2!.captures + var2!.bubbles + var2!.defaults > 0) {
      for (let var3: NodeImpl | null = var1; var3 !== null; var3 = var3!.parentNode()) {
        const var4 = var3!.getNodeType();
        if (var4 === 2) {
          const var5 = DocumentImpl$EnclosingAttr.new$O(this);
          var5!.node = javaCheckCast(var3, isAttrImpl, "org.apache.xerces.dom.AttrImpl");
          var5!.oldvalue = var5!.node!.getNodeValue();
          this.savedEnclosingAttr = var5;
          return;
        }
        if (var4 !== 5) {
          return;
        }
      }
    }
  }

  // @port java:org.apache.xerces.dom.DocumentImpl#modifyingCharacterData(Lorg/apache/xerces/dom/NodeImpl;)V
  override modifyingCharacterData(var1: NodeImpl | null): void {
    if (this.mutationEvents) {
      this.saveEnclosingAttr(var1);
    }
  }

  // @port java:org.apache.xerces.dom.DocumentImpl#modifiedCharacterData(Lorg/apache/xerces/dom/NodeImpl;Ljava/lang/String;Ljava/lang/String;)V
  override modifiedCharacterData(var1: NodeImpl | null, var2: string | null, var3: string | null): void {
    if (this.mutationEvents) {
      const var4 = LCount.lookup("DOMCharacterDataModified");
      if (var4!.captures + var4!.bubbles + var4!.defaults > 0) {
        const var5 = MutationEventImpl.new$();
        var5!.initMutationEvent("DOMCharacterDataModified", true, false, null, var2, var3, null, 0);
        this.dispatchEvent$OO(var1, var5);
      }
      this.dispatchAggregateEvents$OO(var1, this.savedEnclosingAttr);
    }
  }

  // @port java:org.apache.xerces.dom.DocumentImpl#insertingNode(Lorg/apache/xerces/dom/NodeImpl;Z)V
  override insertingNode(var1: NodeImpl | null, var2: boolean): void {
    if (this.mutationEvents && !var2) {
      this.saveEnclosingAttr(var1);
    }
  }

  // @port java:org.apache.xerces.dom.DocumentImpl#insertedNode(Lorg/apache/xerces/dom/NodeImpl;Lorg/apache/xerces/dom/NodeImpl;Z)V
  override insertedNode(var1: NodeImpl | null, var2: NodeImpl | null, var3: boolean): void {
    if (this.mutationEvents) {
      let var4: LCount | null = LCount.lookup("DOMNodeInserted");
      if (var4!.captures + var4!.bubbles + var4!.defaults > 0) {
        const var5 = MutationEventImpl.new$();
        var5!.initMutationEvent("DOMNodeInserted", true, false, var1, null, null, null, 0);
        this.dispatchEvent$OO(var2, var5);
      }
      var4 = LCount.lookup("DOMNodeInsertedIntoDocument");
      if (var4!.captures + var4!.bubbles + var4!.defaults > 0) {
        let var9: NodeImpl | null = var1;
        if (this.savedEnclosingAttr !== null) {
          var9 = javaCheckCast(this.savedEnclosingAttr!.node!.getOwnerElement(), isNodeImpl, "org.apache.xerces.dom.NodeImpl");
        }
        if (var9 !== null) {
          let var6: NodeImpl | null = var9;
          while (var6 !== null) {
            var9 = var6;
            if (var6!.getNodeType() === 2) {
              var6 = javaCheckCast(javaCheckCast(var6, isAttrImpl, "org.apache.xerces.dom.AttrImpl")!.getOwnerElement(), isNodeImpl, "org.apache.xerces.dom.NodeImpl");
            } else {
              var6 = var6!.parentNode();
            }
          }
          if (var9!.getNodeType() === 9) {
            const var7 = MutationEventImpl.new$();
            var7!.initMutationEvent("DOMNodeInsertedIntoDocument", false, false, null, null, null, null, 0);
            this.dispatchEventToSubtree(var1, var2, var7);
          }
        }
      }
      if (!var3) {
        this.dispatchAggregateEvents$OO(var1, this.savedEnclosingAttr);
      }
    }
  }

  // @port java:org.apache.xerces.dom.DocumentImpl#removingNode(Lorg/apache/xerces/dom/NodeImpl;Lorg/apache/xerces/dom/NodeImpl;Z)V
  override removingNode(var1: NodeImpl | null, var2: NodeImpl | null, var3: boolean): void {
    // Dead in the original: only createNodeIterator fills iterators, and no class of the suite calls it, so its class is not translated.
    /* node:coverage ignore next */
    if (this.iterators !== null) throw new Error("DocumentImpl.removingNode: NodeIteratorImpl.removeNode is not translated");
    // Dead in the original: only createRange fills ranges, and no class of the suite calls it, so its class is not translated.
    /* node:coverage ignore next */
    if (this.ranges !== null) throw new Error("DocumentImpl.removingNode: RangeImpl.removeNode is not translated");
    if (this.mutationEvents) {
      if (!var3) {
        this.saveEnclosingAttr(var1);
      }
      let var9: LCount | null = LCount.lookup("DOMNodeRemoved");
      if (var9!.captures + var9!.bubbles + var9!.defaults > 0) {
        const var12 = MutationEventImpl.new$();
        var12!.initMutationEvent("DOMNodeRemoved", true, false, var1, null, null, null, 0);
        this.dispatchEvent$OO(var2, var12);
      }
      var9 = LCount.lookup("DOMNodeRemovedFromDocument");
      if (var9!.captures + var9!.bubbles + var9!.defaults > 0) {
        let var13: unknown = this;
        if (this.savedEnclosingAttr !== null) {
          var13 = javaCheckCast(this.savedEnclosingAttr!.node!.getOwnerElement(), isNodeImpl, "org.apache.xerces.dom.NodeImpl");
        }
        if (var13 !== null) {
          for (let var6: NodeImpl | null = javaCheckCast(var13, isNodeImpl, "org.apache.xerces.dom.NodeImpl")!.parentNode(); var6 !== null; var6 = var6!.parentNode()) {
            var13 = var6;
          }
          if (javaCheckCast(var13, isNodeImpl, "org.apache.xerces.dom.NodeImpl")!.getNodeType() === 9) {
            const var7 = MutationEventImpl.new$();
            var7!.initMutationEvent("DOMNodeRemovedFromDocument", false, false, null, null, null, null, 0);
            this.dispatchEventToSubtree(var1, var2, var7);
          }
        }
      }
    }
  }

  // @port java:org.apache.xerces.dom.DocumentImpl#removedNode(Lorg/apache/xerces/dom/NodeImpl;Z)V
  override removedNode(var1: NodeImpl | null, var2: boolean): void {
    if (this.mutationEvents && !var2) {
      this.dispatchAggregateEvents$OO(var1, this.savedEnclosingAttr);
    }
  }

  // @port java:org.apache.xerces.dom.DocumentImpl#modifiedAttrValue(Lorg/apache/xerces/dom/AttrImpl;Ljava/lang/String;)V
  override modifiedAttrValue(var1: AttrImpl | null, var2: string | null): void {
    if (this.mutationEvents) {
      this.dispatchAggregateEvents$OOSH(var1, var1, var2, 1);
    }
  }

  // @port java:org.apache.xerces.dom.DocumentImpl#setAttrNode(Lorg/apache/xerces/dom/AttrImpl;Lorg/apache/xerces/dom/AttrImpl;)V
  override setAttrNode(var1: AttrImpl | null, var2: AttrImpl | null): void {
    if (this.mutationEvents) {
      if (var2 === null) {
        this.dispatchAggregateEvents$OOSH(var1!.ownerNode, var1, null, 2);
      } else {
        this.dispatchAggregateEvents$OOSH(var1!.ownerNode, var1, var2!.getNodeValue(), 1);
      }
    }
  }

  // @port java:org.apache.xerces.dom.DocumentImpl#removedAttrNode(Lorg/apache/xerces/dom/AttrImpl;Lorg/apache/xerces/dom/NodeImpl;Ljava/lang/String;)V
  override removedAttrNode(var1: AttrImpl | null, var2: NodeImpl | null, var3: string | null): void {
    if (this.mutationEvents) {
      const var4 = LCount.lookup("DOMAttrModified");
      if (var4!.captures + var4!.bubbles + var4!.defaults > 0) {
        const var5 = MutationEventImpl.new$();
        var5!.initMutationEvent("DOMAttrModified", true, false, var1, var1!.getNodeValue(), null, var3, 3);
        this.dispatchEvent$OO(var2, var5);
      }
      this.dispatchAggregateEvents$OOSH(var2, null, null, 0);
    }
  }
}

// @port java:org.apache.xerces.dom.DocumentImpl$EnclosingAttr
export class DocumentImpl$EnclosingAttr {
  static readonly $javaName: string = "org.apache.xerces.dom.DocumentImpl$EnclosingAttr";

  // @port java:org.apache.xerces.dom.DocumentImpl$EnclosingAttr#node:Lorg/apache/xerces/dom/AttrImpl;
  node: AttrImpl | null = null;
  // @port java:org.apache.xerces.dom.DocumentImpl$EnclosingAttr#oldvalue:Ljava/lang/String;
  oldvalue: string | null = null;
  // @port java:org.apache.xerces.dom.DocumentImpl$EnclosingAttr#this$0:Lorg/apache/xerces/dom/DocumentImpl;
  this$0: DocumentImpl | null = null;

  // @port java:org.apache.xerces.dom.DocumentImpl$EnclosingAttr#<init>(Lorg/apache/xerces/dom/DocumentImpl;)V
  protected init$O(this$0: DocumentImpl | null): void {
    this.this$0 = this$0;
    // super(): java.lang.Object
  }
  static new$O(this$0: DocumentImpl | null): DocumentImpl$EnclosingAttr {
    const o = new DocumentImpl$EnclosingAttr();
    o.init$O(this$0);
    return o;
  }
}

// @port java:org.apache.xerces.dom.DocumentImpl$LEntry
export class DocumentImpl$LEntry {
  static readonly $javaName: string = "org.apache.xerces.dom.DocumentImpl$LEntry";

  // @port java:org.apache.xerces.dom.DocumentImpl$LEntry#type:Ljava/lang/String;
  type: string | null = null;
  // @port java:org.apache.xerces.dom.DocumentImpl$LEntry#listener:Lorg/w3c/dom/events/EventListener;
  listener: W3CEventListener | null = null;
  // @port java:org.apache.xerces.dom.DocumentImpl$LEntry#useCapture:Z
  useCapture: boolean = false;
}

registerClass(DocumentImpl);
registerClass(DocumentImpl$EnclosingAttr);
registerClass(DocumentImpl$LEntry);
