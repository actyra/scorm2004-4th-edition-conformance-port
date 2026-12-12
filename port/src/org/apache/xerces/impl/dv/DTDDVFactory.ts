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
// Translated from port/decompiled/cfr/xercesImpl/org/apache/xerces/impl/dv/DTDDVFactory.java (Vineflower's
// text is the same).
//
// @port java:org.apache.xerces.impl.dv.DTDDVFactory
//
// Whole: every member of the slice (getBuiltInTypes, abstract, is not one: nothing calls it). An abstract
// class, so its constructor has no new$ factory. getInstance(String) loads a factory by name with
// Class.forName(name).newInstance(), then casts it to DTDDVFactory (src/java/Thread.ts: a translated class
// whose module is loaded). The original passes it one name only: its one caller is getInstance(), which
// passes the constant DTDDVFactoryImpl name, and getInstance() is called only by DTDConfiguration and
// NonValidatingConfiguration (decompiled xercesImpl; ledger/xerces-slice.json "reflection" records the
// constant). So the four catch arms, which turn a reflective failure into a DVFactoryException, are dead in
// the original and exempted where they stand; Thread.ts refuses any other name with a plain Error, which no
// Java catch takes. The methods are synchronized; the port runs one thread, so the monitor is dropped.
import { registerClass } from "../../../../../java/classes.ts";
import { isJava, javaCheckCast } from "../../../../../java/runtime.ts";
import { JavaClass } from "../../../../../java/Thread.ts";
import { DVFactoryException } from "./DVFactoryException.ts";
import type { DatatypeValidator } from "./DatatypeValidator.ts";

const isDTDDVFactory = (o: unknown): o is DTDDVFactory => o instanceof DTDDVFactory;

export abstract class DTDDVFactory {
  static readonly $javaName: string = "org.apache.xerces.impl.dv.DTDDVFactory";

  // @port java:org.apache.xerces.impl.dv.DTDDVFactory#getInstance()Lorg/apache/xerces/impl/dv/DTDDVFactory;
  static getInstance$(): DTDDVFactory | null {
    return DTDDVFactory.getInstance$S("org.apache.xerces.impl.dv.dtd.DTDDVFactoryImpl");
  }

  // @port java:org.apache.xerces.impl.dv.DTDDVFactory#getInstance(Ljava/lang/String;)Lorg/apache/xerces/impl/dv/DTDDVFactory;
  static getInstance$S(string: string | null): DTDDVFactory | null {
    try {
      return javaCheckCast(JavaClass.forName(string).newInstance(), isDTDDVFactory, "org.apache.xerces.impl.dv.DTDDVFactory");
      // Dead in the original: the only name passed is DTDDVFactoryImpl's, a public class with a public no-argument constructor that extends this one, so forName, newInstance and the cast succeed.
      /* node:coverage ignore next */
    } catch ($e) { if (isJava($e, "ClassNotFoundException")) { throw DVFactoryException.new$S("DTD factory class " + String(string) + " not found."); } else if (isJava($e, "IllegalAccessException")) { throw DVFactoryException.new$S("DTD factory class " + String(string) + " found but cannot be loaded."); } else if (isJava($e, "InstantiationException")) { throw DVFactoryException.new$S("DTD factory class " + String(string) + " loaded but cannot be instantiated (no empty public constructor?)."); } else if (isJava($e, "ClassCastException")) { throw DVFactoryException.new$S("DTD factory class " + String(string) + " does not extend from DTDDVFactory."); } throw $e; }
  }

  // @port java:org.apache.xerces.impl.dv.DTDDVFactory#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
  }

  abstract getBuiltInDV(string: string | null): DatatypeValidator | null;
}

registerClass(DTDDVFactory);
