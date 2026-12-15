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
// Translated from port/decompiled/vineflower/xercesImpl/org/apache/xerces/dom/events/EventImpl.java.
//
// @port java:org.apache.xerces.dom.events.EventImpl
//
import { registerClass } from "../../../../../java/classes.ts";
import { hostCurrentTimeMillis } from "../../../../../java/Date.ts";
import type { W3CEvent, W3CEventTarget } from "../../../../../java/dom.ts";

export class EventImpl implements W3CEvent {
  static readonly $javaName: string = "org.apache.xerces.dom.events.EventImpl";

  // @port java:org.apache.xerces.dom.events.EventImpl#type:Ljava/lang/String;
  type: string | null = null;
  // @port java:org.apache.xerces.dom.events.EventImpl#target:Lorg/w3c/dom/events/EventTarget;
  target: W3CEventTarget | null = null;
  // @port java:org.apache.xerces.dom.events.EventImpl#currentTarget:Lorg/w3c/dom/events/EventTarget;
  currentTarget: W3CEventTarget | null = null;
  // @port java:org.apache.xerces.dom.events.EventImpl#eventPhase:S
  eventPhase: number = 0;
  // @port java:org.apache.xerces.dom.events.EventImpl#initialized:Z
  initialized: boolean = false;
  // @port java:org.apache.xerces.dom.events.EventImpl#bubbles:Z
  bubbles: boolean = false;
  // @port java:org.apache.xerces.dom.events.EventImpl#cancelable:Z
  cancelable: boolean = false;
  // @port java:org.apache.xerces.dom.events.EventImpl#stopPropagation:Z
  stopPropagation$$EventImpl: boolean = false;
  // @port java:org.apache.xerces.dom.events.EventImpl#preventDefault:Z
  preventDefault$$EventImpl: boolean = false;
  // @port java:org.apache.xerces.dom.events.EventImpl#timeStamp:J
  protected timeStamp: bigint = 0n;

  // @port java:org.apache.xerces.dom.events.EventImpl#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
    this.type = null;
    this.initialized = false;
    this.bubbles = true;
    this.cancelable = false;
    this.stopPropagation$$EventImpl = false;
    this.preventDefault$$EventImpl = false;
    this.timeStamp = hostCurrentTimeMillis();
  }
  static new$(): EventImpl {
    const o = new EventImpl();
    o.init$();
    return o;
  }

  // @port java:org.apache.xerces.dom.events.EventImpl#initEvent(Ljava/lang/String;ZZ)V
  initEvent(var1: string | null, var2: boolean, var3: boolean): void {
    this.type = var1;
    this.bubbles = var2;
    this.cancelable = var3;
    this.initialized = true;
  }

  // @port java:org.apache.xerces.dom.events.EventImpl#getType()Ljava/lang/String;
  getType(): string | null {
    return this.type;
  }
}

registerClass(EventImpl);
