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
// Translated from port/decompiled/cfr/xercesImpl/org/apache/xerces/impl/dtd/XMLDTDDescription.java
// (Vineflower's text is the same).
//
// @port java:org.apache.xerces.impl.dtd.XMLDTDDescription
//
// Whole: every member of the slice. The constructors from an XMLResourceIdentifier and from an
// XMLInputSource, and setRootName, are not in it: no reached code calls them. The key of DTDGrammarBucket's
// Hashtable, so its equals and hashCode are what the table calls (JavaHashtable calls the stored key's
// equals with the key looked up, as Java 8's Hashtable does). equals is not symmetric: a description with a
// root name accepts one whose possible roots contain it, and the reverse depends on the other's fields.
//
// equals' instanceof XMLGrammarDescription is instanceof XMLDTDDescription here: XMLDTDDescription is the
// only translated implementer of that interface (SchemaGrammar's XSDDescription is not translated), so the
// cast to XMLDTDDescription that follows cannot fail in the port (translation-conventions.md, cast C31). The
// possible roots are a Vector of Strings: setPossibleRoots' one caller in the jar is DTDGrammar.endDTD, which
// fills it with its elements' rawnames (javap; C31), so the (String) cast of each element is not checked.
import { registerClass } from "../../../../../java/classes.ts";
import { stringHashCode } from "../../../../../java/Hashtable.ts";
import type { JavaVector } from "../../../../../java/runtime.ts";
import { XMLResourceIdentifierImpl } from "../../util/XMLResourceIdentifierImpl.ts";
import type { XMLGrammarDescription } from "../../xni/grammars/XMLGrammarDescription.ts";

export class XMLDTDDescription extends XMLResourceIdentifierImpl implements XMLGrammarDescription {
  static override readonly $javaName: string = "org.apache.xerces.impl.dtd.XMLDTDDescription";

  // @port java:org.apache.xerces.impl.dtd.XMLDTDDescription#fRootName:Ljava/lang/String;
  protected fRootName: string | null = null;
  // @port java:org.apache.xerces.impl.dtd.XMLDTDDescription#fPossibleRoots:Ljava/util/Vector;
  protected fPossibleRoots: JavaVector<string | null> | null = null;

  // @port java:org.apache.xerces.impl.dtd.XMLDTDDescription#<init>(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)V
  protected init$SSSSS(string: string | null, string2: string | null, string3: string | null, string4: string | null, string5: string | null): void {
    super.init$();
    this.fRootName = null;
    this.fPossibleRoots = null;
    this.setValues$SSSS(string, string2, string3, string4);
    this.fRootName = string5;
    this.fPossibleRoots = null;
  }
  static new$SSSSS(string: string | null, string2: string | null, string3: string | null, string4: string | null, string5: string | null): XMLDTDDescription {
    const o = new XMLDTDDescription();
    o.init$SSSSS(string, string2, string3, string4, string5);
    return o;
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDDescription#getGrammarType()Ljava/lang/String;
  getGrammarType(): string {
    return "http://www.w3.org/TR/REC-xml";
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDDescription#getRootName()Ljava/lang/String;
  getRootName(): string | null {
    return this.fRootName;
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDDescription#setPossibleRoots(Ljava/util/Vector;)V
  setPossibleRoots(vector: JavaVector<string | null> | null): void {
    this.fPossibleRoots = vector;
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDDescription#equals(Ljava/lang/Object;)Z
  equals(object: unknown): boolean {
    if (!(object instanceof XMLDTDDescription)) {
      return false;
    }
    // Dead in the original: the reached code makes no other XMLGrammarDescription (XSDDescription is not in the slice) and no class of the jar extends XMLDTDDescription (javap), so both give the one constant.
    /* node:coverage ignore next */
    if (this.getGrammarType() !== object.getGrammarType()) { return false; }
    const xMLDTDDescription = object;
    if (this.fRootName !== null) {
      if (xMLDTDDescription.fRootName !== null && xMLDTDDescription.fRootName !== this.fRootName) {
        return false;
      }
      if (xMLDTDDescription.fPossibleRoots !== null && !xMLDTDDescription.fPossibleRoots.contains(this.fRootName)) {
        return false;
      }
    } else if (this.fPossibleRoots !== null) {
      if (xMLDTDDescription.fRootName !== null) {
        if (!this.fPossibleRoots.contains(xMLDTDDescription.fRootName)) {
          return false;
        }
      } else {
        if (xMLDTDDescription.fPossibleRoots === null) {
          return false;
        }
        let bl = false;
        for (let n = 0; n < this.fPossibleRoots.size(); ++n) {
          const string = this.fPossibleRoots.elementAt(n);
          bl = xMLDTDDescription.fPossibleRoots.contains(string);
          if (bl) {
            break;
          }
        }
        if (!bl) {
          return false;
        }
      }
    }
    if (this.fExpandedSystemId !== null) {
      if (this.fExpandedSystemId !== xMLDTDDescription.fExpandedSystemId) {
        return false;
      }
    } else if (xMLDTDDescription.fExpandedSystemId !== null) {
      return false;
    }
    if (this.fPublicId !== null) {
      if (this.fPublicId !== xMLDTDDescription.fPublicId) {
        return false;
      }
    } else if (xMLDTDDescription.fPublicId !== null) {
      return false;
    }
    return true;
  }

  // @port java:org.apache.xerces.impl.dtd.XMLDTDDescription#hashCode()I
  override hashCode(): number {
    if (this.fExpandedSystemId !== null) {
      return stringHashCode(this.fExpandedSystemId);
    }
    return this.fPublicId !== null ? stringHashCode(this.fPublicId) : 0;
  }
}

registerClass(XMLDTDDescription);
