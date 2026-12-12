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
// Translated from port/decompiled/vineflower/xercesImpl/org/apache/xerces/util/EntityResolverWrapper.java,
// checked against CFR's text and the bytecode (javap -c -p).
//
// @port java:org.apache.xerces.util.EntityResolverWrapper
//
// Whole: every member the slice reaches (ledger/xerces-slice.json), the (EntityResolver) constructor,
// setEntityResolver, resolveEntity and fEntityResolver. Not in the slice, so not translated: the no-argument
// constructor and getEntityResolver, which no reached code calls.
//
// The XNI entity resolver that asks a SAX EntityResolver: with no public id and no expanded system id it
// answers null without asking; otherwise the SAX resolver is passed the public id and the expanded system id,
// and its InputSource becomes an XMLInputSource of the source's public and system ids, the identifier's base
// system id, and the source's byte stream, character stream and encoding. A SAXException the resolver throws
// comes back as an XNIException of its wrapped exception, or of itself when it wraps none.
//
// Kept as the original has them: the identifier is read before it is tested for null, so a null identifier
// is a NullPointerException, and the later test is dead (below).
import { registerClass } from "../../../../java/classes.ts";
import { caught, deref, type JavaException } from "../../../../java/runtime.ts";
import type { JavaEntityResolver, JavaSAXException } from "../../../../java/sax.ts";
import { XNIException } from "../xni/XNIException.ts";
import type { XMLResourceIdentifier } from "../xni/XMLResourceIdentifier.ts";
import type { XMLEntityResolver } from "../xni/parser/XMLEntityResolver.ts";
import { XMLInputSource } from "../xni/parser/XMLInputSource.ts";

export class EntityResolverWrapper implements XMLEntityResolver {
  static readonly $javaName: string = "org.apache.xerces.util.EntityResolverWrapper";
  readonly $xmlEntityResolver = true as const;

  // @port java:org.apache.xerces.util.EntityResolverWrapper#fEntityResolver:Lorg/xml/sax/EntityResolver;
  protected fEntityResolver$$EntityResolverWrapper: JavaEntityResolver | null = null;

  // @port java:org.apache.xerces.util.EntityResolverWrapper#<init>(Lorg/xml/sax/EntityResolver;)V
  protected init$O(entityResolver: JavaEntityResolver | null): void {
    // super(): java.lang.Object
    this.setEntityResolver(entityResolver);
  }
  static new$O(entityResolver: JavaEntityResolver | null): EntityResolverWrapper {
    const o = new EntityResolverWrapper();
    o.init$O(entityResolver);
    return o;
  }

  // @port java:org.apache.xerces.util.EntityResolverWrapper#setEntityResolver(Lorg/xml/sax/EntityResolver;)V
  setEntityResolver(entityResolver: JavaEntityResolver | null): void {
    this.fEntityResolver$$EntityResolverWrapper = entityResolver;
  }

  // @port java:org.apache.xerces.util.EntityResolverWrapper#resolveEntity(Lorg/apache/xerces/xni/XMLResourceIdentifier;)Lorg/apache/xerces/xni/parser/XMLInputSource;
  resolveEntity(xMLResourceIdentifier: XMLResourceIdentifier | null): XMLInputSource | null {
    const string = deref(xMLResourceIdentifier).getPublicId();
    const string2 = xMLResourceIdentifier!.getExpandedSystemId();
    if (string === null && string2 === null) {
      return null;
    }
    // The identifier test is dead in the original: it was dereferenced just above.
    if (this.fEntityResolver$$EntityResolverWrapper !== null && xMLResourceIdentifier !== null) {
      try {
        const inputSource = this.fEntityResolver$$EntityResolverWrapper.resolveEntity(string, string2);
        if (inputSource !== null) {
          const string3 = inputSource.getPublicId();
          const string4 = inputSource.getSystemId();
          const string5 = xMLResourceIdentifier.getBaseSystemId();
          const inputStream = inputSource.getByteStream();
          const reader = inputSource.getCharacterStream();
          const string6 = inputSource.getEncoding();
          const xMLInputSource = XMLInputSource.new$SSS(string3, string4, string5);
          xMLInputSource.setByteStream(inputStream);
          xMLInputSource.setCharacterStream(reader);
          xMLInputSource.setEncoding(string6);
          return xMLInputSource;
        }
      } catch (e) {
        const sAXException = caught(e, "SAXException") as JavaSAXException;
        let exception: JavaException | null = sAXException.getException();
        if (exception === null) {
          exception = sAXException;
        }
        throw XNIException.new$O(exception);
      }
    }
    return null;
  }
}

registerClass(EntityResolverWrapper);
