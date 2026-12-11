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
// Translated from port/decompiled/cfr/xercesImpl/org/apache/xerces/util/URI.java (Vineflower's text is the same
// but for its locals and the shape of its loops).
//
// @port java:org.apache.xerces.util.URI
//
// Every member the slice reaches, with its nested MalformedURIException. The SAX parse runs none of them:
// XMLEntityManager.expandSystemId, which it does run, calls this class past an early return that every input of
// the corpus takes (scripts/xerces-open-calls.ts; docs/design/cp-xml.md section 6, step 2 part (c)).
// URI(), URI(URI), URI(String, String), getPath(boolean, boolean), appendPath(String) and
// MalformedURIException() are not in the slice: no reached code calls them.
//
// A char is its code unit, a number (translation-conventions.md section 4). Kept as the original has them:
// - initialize's "/../" loop takes the segment to remove from the first "/../" of the path, and cuts after the
//   one it is looking at;
// - isWellFormedAddress looks for a digit in the untrimmed text at an index of the trimmed one;
// - setHost clears the user info and port for an empty host, and assigns any host it does not refuse;
// - a port too large for an int is no port (-1), and one past 65535 that fits an int is refused.
import { javaToLowerCase } from "../../../../java/casing.ts";
import { charCode } from "../../../../java/chars.ts";
import { registerClass } from "../../../../java/classes.ts";
import { caught, deref, JavaException, javaConcat, javaSubstring, javaTrim, parseJavaInt } from "../../../../java/runtime.ts";

const charText = (c: number): string => String.fromCharCode(c);

export class URI {
  static readonly $javaName: string = "org.apache.xerces.util.URI";

  // Compile-time constants: their uses are inlined in the class file, so they are not members the slice reaches.
  private static readonly RESERVED_CHARACTERS: string = ";/?:@&=+$,[]";
  private static readonly MARK_CHARACTERS: string = "-_.!~*'()";
  private static readonly SCHEME_CHARACTERS: string = "+-.";
  private static readonly USERINFO_CHARACTERS: string = ";:&=+$,";

  // @port java:org.apache.xerces.util.URI#m_scheme:Ljava/lang/String;
  private m_scheme: string | null = null;
  // @port java:org.apache.xerces.util.URI#m_userinfo:Ljava/lang/String;
  private m_userinfo: string | null = null;
  // @port java:org.apache.xerces.util.URI#m_host:Ljava/lang/String;
  private m_host: string | null = null;
  // @port java:org.apache.xerces.util.URI#m_port:I
  private m_port: number = 0;
  // @port java:org.apache.xerces.util.URI#m_path:Ljava/lang/String;
  private m_path: string | null = null;
  // @port java:org.apache.xerces.util.URI#m_queryString:Ljava/lang/String;
  private m_queryString: string | null = null;
  // @port java:org.apache.xerces.util.URI#m_fragment:Ljava/lang/String;
  private m_fragment: string | null = null;
  // @port java:org.apache.xerces.util.URI#DEBUG:Z
  private static DEBUG: boolean = false;

  // @port java:org.apache.xerces.util.URI#<clinit>()V
  static $clinit(): void {
    URI.DEBUG = false;
  }

  // @port java:org.apache.xerces.util.URI#<init>(Ljava/lang/String;)V
  protected init$S(string: string | null): void {
    this.init$OS(null, string);
  }
  static new$S(string: string | null): URI {
    const o = new URI();
    o.init$S(string);
    return o;
  }

  // @port java:org.apache.xerces.util.URI#<init>(Lorg/apache/xerces/util/URI;Ljava/lang/String;)V
  protected init$OS(uRI: URI | null, string: string | null): void {
    // super(): java.lang.Object
    this.m_scheme = null;
    this.m_userinfo = null;
    this.m_host = null;
    this.m_port = -1;
    this.m_path = null;
    this.m_queryString = null;
    this.m_fragment = null;
    this.initialize$OS(uRI, string);
  }
  static new$OS(uRI: URI | null, string: string | null): URI {
    const o = new URI();
    o.init$OS(uRI, string);
    return o;
  }

  // @port java:org.apache.xerces.util.URI#<init>(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)V
  protected init$SSSSS(string: string | null, string2: string | null, string3: string | null, string4: string | null, string5: string | null): void {
    this.init$SSSISSS(string, null, string2, -1, string3, string4, string5);
  }
  static new$SSSSS(string: string | null, string2: string | null, string3: string | null, string4: string | null, string5: string | null): URI {
    const o = new URI();
    o.init$SSSSS(string, string2, string3, string4, string5);
    return o;
  }

  // @port java:org.apache.xerces.util.URI#<init>(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;ILjava/lang/String;Ljava/lang/String;Ljava/lang/String;)V
  protected init$SSSISSS(
    string: string | null,
    string2: string | null,
    string3: string | null,
    n: number,
    string4: string | null,
    string5: string | null,
    string6: string | null,
  ): void {
    // super(): java.lang.Object
    this.m_scheme = null;
    this.m_userinfo = null;
    this.m_host = null;
    this.m_port = -1;
    this.m_path = null;
    this.m_queryString = null;
    this.m_fragment = null;
    if (string === null || javaTrim(string).length === 0) {
      throw URI$MalformedURIException.new$S("Scheme is required!");
    }
    if (string3 === null) {
      if (string2 !== null) {
        throw URI$MalformedURIException.new$S("Userinfo may not be specified if host is not specified!");
      }
      if (n !== -1) {
        throw URI$MalformedURIException.new$S("Port may not be specified if host is not specified!");
      }
    }
    if (string4 !== null) {
      if (string4.indexOf("?") !== -1 && string5 !== null) {
        throw URI$MalformedURIException.new$S("Query string cannot be specified in path and query string!");
      }
      if (string4.indexOf("#") !== -1 && string6 !== null) {
        throw URI$MalformedURIException.new$S("Fragment cannot be specified in both the path and fragment!");
      }
    }
    this.setScheme(string);
    this.setHost(string3);
    this.setPort(n);
    this.setUserinfo(string2);
    this.setPath(string4);
    this.setQueryString(string5);
    this.setFragment(string6);
  }
  static new$SSSISSS(
    string: string | null,
    string2: string | null,
    string3: string | null,
    n: number,
    string4: string | null,
    string5: string | null,
    string6: string | null,
  ): URI {
    const o = new URI();
    o.init$SSSISSS(string, string2, string3, n, string4, string5, string6);
    return o;
  }

  // @port java:org.apache.xerces.util.URI#initialize(Lorg/apache/xerces/util/URI;)V
  private initialize$O(uRI: URI | null): void {
    this.m_scheme = uRI!.getScheme();
    this.m_userinfo = uRI!.getUserinfo();
    this.m_host = uRI!.getHost();
    this.m_port = uRI!.getPort();
    this.m_path = uRI!.getPath$();
    this.m_queryString = uRI!.getQueryString();
    this.m_fragment = uRI!.getFragment();
  }

  // @port java:org.apache.xerces.util.URI#initialize(Lorg/apache/xerces/util/URI;Ljava/lang/String;)V
  private initialize$OS(uRI: URI | null, string: string | null): void {
    if (uRI === null && (string === null || javaTrim(string).length === 0)) {
      throw URI$MalformedURIException.new$S("Cannot initialize URI with empty parameters.");
    }
    if (string === null || javaTrim(string).length === 0) {
      this.initialize$O(uRI);
      return;
    }
    const string2 = javaTrim(string);
    const n = string2.length;
    let n2 = 0;
    const n3 = string2.indexOf(":");
    const n4 = string2.indexOf("/");
    const n5 = string2.indexOf("?");
    const n6 = string2.indexOf("#");
    if (n3 < 2 || (n3 > n4 && n4 !== -1) || (n3 > n5 && n5 !== -1) || (n3 > n6 && n6 !== -1)) {
      if (uRI === null && n6 !== 0) {
        throw URI$MalformedURIException.new$S("No scheme found in URI.");
      }
    } else {
      this.initializeScheme(string2);
      n2 = this.m_scheme!.length + 1;
    }
    if (n2 + 1 < n && javaSubstring(string2, n2).startsWith("//")) {
      n2 += 2;
      const n7 = n2;
      let c = 0;
      while (n2 < n) {
        c = charCode(string2, n2);
        if (c === 47 /* / */ || c === 63 /* ? */ || c === 35 /* # */) break;
        ++n2;
      }
      if (n2 > n7) {
        this.initializeAuthority(javaSubstring(string2, n7, n2));
      } else {
        this.m_host = "";
      }
    }
    this.initializePath(javaSubstring(string2, n2));
    if (uRI !== null) {
      let n8: number;
      if (this.m_path!.length === 0 && this.m_scheme === null && this.m_host === null) {
        this.m_scheme = uRI.getScheme();
        this.m_userinfo = uRI.getUserinfo();
        this.m_host = uRI.getHost();
        this.m_port = uRI.getPort();
        this.m_path = uRI.getPath$();
        if (this.m_queryString === null) {
          this.m_queryString = uRI.getQueryString();
        }
        return;
      }
      if (this.m_scheme !== null) {
        return;
      }
      this.m_scheme = uRI.getScheme();
      if (this.m_host !== null) {
        return;
      }
      this.m_userinfo = uRI.getUserinfo();
      this.m_host = uRI.getHost();
      this.m_port = uRI.getPort();
      if (this.m_path!.length > 0 && this.m_path!.startsWith("/")) {
        return;
      }
      let string3 = "";
      const string4 = uRI.getPath$();
      if (string4 !== null && (n8 = string4.lastIndexOf("/")) !== -1) {
        string3 = javaSubstring(string4, 0, n8 + 1);
      }
      string3 = javaConcat(string3, this.m_path);
      n2 = -1;
      while ((n2 = string3.indexOf("/./")) !== -1) {
        string3 = javaConcat(javaSubstring(string3, 0, n2 + 1), javaSubstring(string3, n2 + 3));
      }
      if (string3.endsWith("/.")) {
        string3 = javaSubstring(string3, 0, string3.length - 1);
      }
      n2 = 1;
      n8 = -1;
      let string5: string;
      while ((n2 = string3.indexOf("/../", n2)) > 0) {
        string5 = javaSubstring(string3, 0, string3.indexOf("/../"));
        n8 = string5.lastIndexOf("/");
        if (n8 !== -1) {
          // Dead in the original: the text from n8 begins with "/", so it is never "..".
          /* node:coverage ignore next */
          if (javaSubstring(string5, n8) === "..") { n2 += 4; continue; }
          string3 = javaConcat(javaSubstring(string3, 0, n8 + 1), javaSubstring(string3, n2 + 4));
          n2 = n8;
          continue;
        }
        n2 += 4;
      }
      if (string3.endsWith("/..") && (n8 = (string5 = javaSubstring(string3, 0, string3.length - 3)).lastIndexOf("/")) !== -1) {
        string3 = javaSubstring(string3, 0, n8 + 1);
      }
      this.m_path = string3;
    }
  }

  // @port java:org.apache.xerces.util.URI#initializeScheme(Ljava/lang/String;)V
  private initializeScheme(string: string | null): void {
    const n = deref(string).length;
    let n2 = 0;
    let string2: string;
    let c = 0;
    while (n2 < n) {
      c = charCode(string!, n2);
      if (c === 58 /* : */ || c === 47 /* / */ || c === 63 /* ? */ || c === 35 /* # */) break;
      ++n2;
    }
    if ((string2 = javaSubstring(string!, 0, n2)).length === 0) {
      throw URI$MalformedURIException.new$S("No scheme found in URI.");
    }
    this.setScheme(string2);
  }

  // @port java:org.apache.xerces.util.URI#initializeAuthority(Ljava/lang/String;)V
  private initializeAuthority(string: string | null): void {
    let n = 0;
    let n2 = 0;
    const n3 = deref(string).length;
    let c = 0;
    let string2: string | null = null;
    if (string!.indexOf("@", n2) !== -1) {
      while (n < n3) {
        c = charCode(string!, n);
        if (c === 64 /* @ */) break;
        ++n;
      }
      string2 = javaSubstring(string!, n2, n);
      ++n;
    }
    let string3: string;
    n2 = n;
    while (n < n3) {
      c = charCode(string!, n);
      if (c === 58 /* : */) break;
      ++n;
    }
    string3 = javaSubstring(string!, n2, n);
    let n4 = -1;
    if (string3.length > 0 && c === 58 /* : */) {
      n2 = ++n;
      while (n < n3) {
        ++n;
      }
      const string4 = javaSubstring(string!, n2, n);
      if (string4.length > 0) {
        let n5 = 0;
        while (n5 < string4.length) {
          if (!URI.isDigit(charCode(string4, n5))) {
            throw URI$MalformedURIException.new$S(string4 + " is invalid. Port should only contain digits!");
          }
          ++n5;
        }
        try {
          n4 = parseJavaInt(string4);
        } catch ($e) {
          caught($e, "NumberFormatException");
        }
      }
    }
    this.setHost(string3);
    this.setPort(n4);
    this.setUserinfo(string2);
  }

  // @port java:org.apache.xerces.util.URI#initializePath(Ljava/lang/String;)V
  private initializePath(string: string | null): void {
    if (string === null) {
      throw URI$MalformedURIException.new$S("Cannot initialize path from null string!");
    }
    let n = 0;
    let n2 = 0;
    const n3 = string.length;
    let c = 0;
    while (n < n3) {
      c = charCode(string, n);
      if (c === 63 /* ? */ || c === 35 /* # */) break;
      if (c === 37 /* % */) {
        if (n + 2 >= n3 || !URI.isHex(charCode(string, n + 1)) || !URI.isHex(charCode(string, n + 2))) {
          throw URI$MalformedURIException.new$S("Path contains invalid escape sequence!");
        }
      } else if (!URI.isReservedCharacter(c) && !URI.isUnreservedCharacter(c)) {
        throw URI$MalformedURIException.new$S("Path contains invalid character: " + charText(c));
      }
      ++n;
    }
    this.m_path = javaSubstring(string, n2, n);
    if (c === 63 /* ? */) {
      n2 = ++n;
      while (n < n3) {
        c = charCode(string, n);
        if (c === 35 /* # */) break;
        if (c === 37 /* % */) {
          if (n + 2 >= n3 || !URI.isHex(charCode(string, n + 1)) || !URI.isHex(charCode(string, n + 2))) {
            throw URI$MalformedURIException.new$S("Query string contains invalid escape sequence!");
          }
        } else if (!URI.isReservedCharacter(c) && !URI.isUnreservedCharacter(c)) {
          throw URI$MalformedURIException.new$S("Query string contains invalid character:" + charText(c));
        }
        ++n;
      }
      this.m_queryString = javaSubstring(string, n2, n);
    }
    if (c === 35 /* # */) {
      n2 = ++n;
      while (n < n3) {
        c = charCode(string, n);
        if (c === 37 /* % */) {
          if (n + 2 >= n3 || !URI.isHex(charCode(string, n + 1)) || !URI.isHex(charCode(string, n + 2))) {
            throw URI$MalformedURIException.new$S("Fragment contains invalid escape sequence!");
          }
        } else if (!URI.isReservedCharacter(c) && !URI.isUnreservedCharacter(c)) {
          throw URI$MalformedURIException.new$S("Fragment contains invalid character:" + charText(c));
        }
        ++n;
      }
      this.m_fragment = javaSubstring(string, n2, n);
    }
  }

  // @port java:org.apache.xerces.util.URI#getScheme()Ljava/lang/String;
  getScheme(): string | null {
    return this.m_scheme;
  }

  // @port java:org.apache.xerces.util.URI#getSchemeSpecificPart()Ljava/lang/String;
  getSchemeSpecificPart(): string {
    let stringBuffer = "";
    if (this.m_userinfo !== null || this.m_host !== null || this.m_port !== -1) {
      stringBuffer += "//";
    }
    if (this.m_userinfo !== null) {
      stringBuffer += this.m_userinfo;
      stringBuffer += "@";
    }
    if (this.m_host !== null) {
      stringBuffer += this.m_host;
    }
    if (this.m_port !== -1) {
      stringBuffer += ":";
      stringBuffer += String(this.m_port);
    }
    if (this.m_path !== null) {
      stringBuffer += this.m_path;
    }
    if (this.m_queryString !== null) {
      stringBuffer += "?";
      stringBuffer += this.m_queryString;
    }
    if (this.m_fragment !== null) {
      stringBuffer += "#";
      stringBuffer += this.m_fragment;
    }
    return stringBuffer;
  }

  // @port java:org.apache.xerces.util.URI#getUserinfo()Ljava/lang/String;
  getUserinfo(): string | null {
    return this.m_userinfo;
  }

  // @port java:org.apache.xerces.util.URI#getHost()Ljava/lang/String;
  getHost(): string | null {
    return this.m_host;
  }

  // @port java:org.apache.xerces.util.URI#getPort()I
  getPort(): number {
    return this.m_port;
  }

  // @port java:org.apache.xerces.util.URI#getPath()Ljava/lang/String;
  getPath$(): string | null {
    return this.m_path;
  }

  // @port java:org.apache.xerces.util.URI#getQueryString()Ljava/lang/String;
  getQueryString(): string | null {
    return this.m_queryString;
  }

  // @port java:org.apache.xerces.util.URI#getFragment()Ljava/lang/String;
  getFragment(): string | null {
    return this.m_fragment;
  }

  // @port java:org.apache.xerces.util.URI#setScheme(Ljava/lang/String;)V
  setScheme(string: string | null): void {
    if (string === null) {
      throw URI$MalformedURIException.new$S("Cannot set scheme from null string!");
    }
    if (!URI.isConformantSchemeName(string)) {
      throw URI$MalformedURIException.new$S("The scheme is not conformant.");
    }
    this.m_scheme = javaToLowerCase(string);
  }

  // @port java:org.apache.xerces.util.URI#setUserinfo(Ljava/lang/String;)V
  setUserinfo(string: string | null): void {
    if (string === null) {
      this.m_userinfo = null;
    } else {
      if (this.m_host === null) {
        throw URI$MalformedURIException.new$S("Userinfo cannot be set when host is null!");
      }
      let n = 0;
      const n2 = string.length;
      let c = 0;
      while (n < n2) {
        c = charCode(string, n);
        if (c === 37 /* % */) {
          if (n + 2 >= n2 || !URI.isHex(charCode(string, n + 1)) || !URI.isHex(charCode(string, n + 2))) {
            throw URI$MalformedURIException.new$S("Userinfo contains invalid escape sequence!");
          }
        } else if (!URI.isUnreservedCharacter(c) && URI.USERINFO_CHARACTERS.indexOf(charText(c)) === -1) {
          throw URI$MalformedURIException.new$S("Userinfo contains invalid character:" + charText(c));
        }
        ++n;
      }
    }
    this.m_userinfo = string;
  }

  // @port java:org.apache.xerces.util.URI#setHost(Ljava/lang/String;)V
  setHost(string: string | null): void {
    if (string === null || javaTrim(string).length === 0) {
      this.m_host = string;
      this.m_userinfo = null;
      this.m_port = -1;
    } else if (!URI.isWellFormedAddress(string)) {
      throw URI$MalformedURIException.new$S("Host is not a well formed address!");
    }
    this.m_host = string;
  }

  // @port java:org.apache.xerces.util.URI#setPort(I)V
  setPort(n: number): void {
    if (n >= 0 && n <= 65535) {
      if (this.m_host === null) {
        throw URI$MalformedURIException.new$S("Port cannot be set when host is null!");
      }
    } else if (n !== -1) {
      throw URI$MalformedURIException.new$S("Invalid port number!");
    }
    this.m_port = n;
  }

  // @port java:org.apache.xerces.util.URI#setPath(Ljava/lang/String;)V
  setPath(string: string | null): void {
    if (string === null) {
      this.m_path = null;
      this.m_queryString = null;
      this.m_fragment = null;
    } else {
      this.initializePath(string);
    }
  }

  // @port java:org.apache.xerces.util.URI#setQueryString(Ljava/lang/String;)V
  setQueryString(string: string | null): void {
    if (string === null) {
      this.m_queryString = null;
    } else {
      if (!this.isGenericURI()) {
        throw URI$MalformedURIException.new$S("Query string can only be set for a generic URI!");
      }
      if (this.getPath$() === null) {
        throw URI$MalformedURIException.new$S("Query string cannot be set when path is null!");
      }
      if (!URI.isURIString(string)) {
        throw URI$MalformedURIException.new$S("Query string contains invalid character!");
      }
      this.m_queryString = string;
    }
  }

  // @port java:org.apache.xerces.util.URI#setFragment(Ljava/lang/String;)V
  setFragment(string: string | null): void {
    if (string === null) {
      this.m_fragment = null;
    } else {
      if (!this.isGenericURI()) {
        throw URI$MalformedURIException.new$S("Fragment can only be set for a generic URI!");
      }
      if (this.getPath$() === null) {
        throw URI$MalformedURIException.new$S("Fragment cannot be set when path is null!");
      }
      if (!URI.isURIString(string)) {
        throw URI$MalformedURIException.new$S("Fragment contains invalid character!");
      }
      this.m_fragment = string;
    }
  }

  // @port java:org.apache.xerces.util.URI#equals(Ljava/lang/Object;)Z
  equals(object: unknown): boolean {
    if (object instanceof URI) {
      const uRI = object;
      if (
        ((this.m_scheme === null && uRI.m_scheme === null) || (this.m_scheme !== null && uRI.m_scheme !== null && this.m_scheme === uRI.m_scheme)) &&
        ((this.m_userinfo === null && uRI.m_userinfo === null) || (this.m_userinfo !== null && uRI.m_userinfo !== null && this.m_userinfo === uRI.m_userinfo)) &&
        ((this.m_host === null && uRI.m_host === null) || (this.m_host !== null && uRI.m_host !== null && this.m_host === uRI.m_host)) &&
        this.m_port === uRI.m_port &&
        ((this.m_path === null && uRI.m_path === null) || (this.m_path !== null && uRI.m_path !== null && this.m_path === uRI.m_path)) &&
        ((this.m_queryString === null && uRI.m_queryString === null) ||
          (this.m_queryString !== null && uRI.m_queryString !== null && this.m_queryString === uRI.m_queryString)) &&
        ((this.m_fragment === null && uRI.m_fragment === null) || (this.m_fragment !== null && uRI.m_fragment !== null && this.m_fragment === uRI.m_fragment))
      ) {
        return true;
      }
    }
    return false;
  }

  // @port java:org.apache.xerces.util.URI#toString()Ljava/lang/String;
  toString(): string {
    let stringBuffer = "";
    if (this.m_scheme !== null) {
      stringBuffer += this.m_scheme;
      stringBuffer += ":";
    }
    stringBuffer += this.getSchemeSpecificPart();
    return stringBuffer;
  }

  // @port java:org.apache.xerces.util.URI#isGenericURI()Z
  isGenericURI(): boolean {
    return this.m_host !== null;
  }

  // @port java:org.apache.xerces.util.URI#isConformantSchemeName(Ljava/lang/String;)Z
  static isConformantSchemeName(string: string | null): boolean {
    if (string === null || javaTrim(string).length === 0) {
      return false;
    }
    if (!URI.isAlpha(charCode(string, 0))) {
      return false;
    }
    let n = 1;
    while (n < string.length) {
      const c = charCode(string, n);
      if (!URI.isAlphanum(c) && URI.SCHEME_CHARACTERS.indexOf(charText(c)) === -1) {
        return false;
      }
      ++n;
    }
    return true;
  }

  // @port java:org.apache.xerces.util.URI#isWellFormedAddress(Ljava/lang/String;)Z
  static isWellFormedAddress(string: string | null): boolean {
    if (string === null) {
      return false;
    }
    const string2 = javaTrim(string);
    const n = string2.length;
    if (n === 0 || n > 255) {
      return false;
    }
    if (string2.startsWith(".") || string2.startsWith("-")) {
      return false;
    }
    let n2 = string2.lastIndexOf(".");
    if (string2.endsWith(".")) {
      n2 = javaSubstring(string2, 0, n2).lastIndexOf(".");
    }
    if (n2 + 1 < n && URI.isDigit(charCode(string, n2 + 1))) {
      let n3 = 0;
      let n4 = 0;
      while (n4 < n) {
        const c = charCode(string2, n4);
        if (c === 46 /* . */) {
          if (!URI.isDigit(charCode(string2, n4 - 1)) || (n4 + 1 < n && !URI.isDigit(charCode(string2, n4 + 1)))) {
            return false;
          }
          ++n3;
        } else if (!URI.isDigit(c)) {
          return false;
        }
        ++n4;
      }
      if (n3 !== 3) {
        return false;
      }
    } else {
      let n5 = 0;
      while (n5 < n) {
        const c = charCode(string2, n5);
        if (c === 46 /* . */) {
          if (!URI.isAlphanum(charCode(string2, n5 - 1))) {
            return false;
          }
          if (n5 + 1 < n && !URI.isAlphanum(charCode(string2, n5 + 1))) {
            return false;
          }
        } else if (!URI.isAlphanum(c) && c !== 45 /* - */) {
          return false;
        }
        ++n5;
      }
    }
    return true;
  }

  // @port java:org.apache.xerces.util.URI#isDigit(C)Z
  private static isDigit(c: number): boolean {
    return c >= 48 /* 0 */ && c <= 57 /* 9 */;
  }

  // @port java:org.apache.xerces.util.URI#isHex(C)Z
  private static isHex(c: number): boolean {
    return URI.isDigit(c) || (c >= 97 /* a */ && c <= 102 /* f */) || (c >= 65 /* A */ && c <= 70 /* F */);
  }

  // @port java:org.apache.xerces.util.URI#isAlpha(C)Z
  private static isAlpha(c: number): boolean {
    return (c >= 97 /* a */ && c <= 122 /* z */) || (c >= 65 /* A */ && c <= 90 /* Z */);
  }

  // @port java:org.apache.xerces.util.URI#isAlphanum(C)Z
  private static isAlphanum(c: number): boolean {
    return URI.isAlpha(c) || URI.isDigit(c);
  }

  // @port java:org.apache.xerces.util.URI#isReservedCharacter(C)Z
  private static isReservedCharacter(c: number): boolean {
    return URI.RESERVED_CHARACTERS.indexOf(charText(c)) !== -1;
  }

  // @port java:org.apache.xerces.util.URI#isUnreservedCharacter(C)Z
  private static isUnreservedCharacter(c: number): boolean {
    return URI.isAlphanum(c) || URI.MARK_CHARACTERS.indexOf(charText(c)) !== -1;
  }

  // @port java:org.apache.xerces.util.URI#isURIString(Ljava/lang/String;)Z
  private static isURIString(string: string | null): boolean {
    if (string === null) {
      return false;
    }
    const n = string.length;
    let c = 0;
    let n2 = 0;
    while (n2 < n) {
      c = charCode(string, n2);
      if (c === 37 /* % */) {
        if (n2 + 2 >= n || !URI.isHex(charCode(string, n2 + 1)) || !URI.isHex(charCode(string, n2 + 2))) {
          return false;
        }
        n2 += 2;
      } else if (!URI.isReservedCharacter(c) && !URI.isUnreservedCharacter(c)) {
        return false;
      }
      ++n2;
    }
    return true;
  }
}

// @port java:org.apache.xerces.util.URI$MalformedURIException
/** Extends java.io.IOException (runtime.ts: superclass IOException, package org.apache.xerces.util). */
export class URI$MalformedURIException extends JavaException {
  static readonly $javaName: string = "org.apache.xerces.util.URI$MalformedURIException";

  /** super(message): IOException(String). */
  private constructor(message: string | null) {
    super("URI$MalformedURIException", message);
  }

  // @port java:org.apache.xerces.util.URI$MalformedURIException#<init>(Ljava/lang/String;)V
  protected init$S(_string: string | null): void {
    // super(string) ran in the constructor, through new$S.
  }
  static new$S(string: string | null): URI$MalformedURIException {
    const o = new URI$MalformedURIException(string);
    o.init$S(string);
    return o;
  }
}
registerClass(URI$MalformedURIException);
registerClass(URI);
