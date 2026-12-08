// @port java:org.adl.datamodels.DMRequest
// Translated from port/decompiled/cfr/cmidatamodel/org/adl/datamodels/DMRequest.java.
//
// Kept as the original has them:
// - parseElement's `string2.length() <= 0` tests can never be true: StringTokenizer never returns an empty
//   token. An element with no token at all ("", ".", "..") throws NoSuchElementException from nextToken(),
//   which the IllegalArgumentException handler does not catch.
// - A negative index ("cmi.interactions.-1.id"): RequestToken(s, false) gets "Negative Index" from the
//   index attempt, retries the text as an element name, and fails with "Element name cannot be an integer";
//   parseElement reports that as "Element improperly specified".
// - An element token that starts with "{" becomes an argument token (type 4). showDotNotation() writes "."
//   and its delimiters; one that parsed no delimiter ("cmi.{a}x") has a null Vector, and the loop throws
//   NullPointerException.
// - The constructors' and parseValue's `catch (X e) { throw e; }` handlers are in the class file
//   (test/handlers.test.ts) and kept; CFR leaves them out.
// - `(RequestToken) this.mTokens.elementAt(i)` and `(RequestDelimiter) vector.elementAt(n)`: mTokens is
//   private and filled only with `new RequestToken(...)`; the Vector comes from RequestToken.getDelimiters()
//   (translation-conventions.md section 4, "Casts", sites C3 and C4).
import { RequestToken } from "./RequestToken.ts";
import { JavaVector, StringTokenizer, caught, deref, throwJava } from "../../../java/runtime.ts";
import type { RequestDelimiter } from "./RequestDelimiter.ts";
import { registerClass } from "../../../java/classes.ts";

export class DMRequest {
  static readonly $javaName: string = "org.adl.datamodels.DMRequest";

  // @port java:org.adl.datamodels.DMRequest#NO_MORE_TOKENS:I
  static readonly NO_MORE_TOKENS: number = -1;

  // @port java:org.adl.datamodels.DMRequest#mAdmin:Z
  private mAdmin: boolean = false;
  // @port java:org.adl.datamodels.DMRequest#mCurToken:I
  private mCurToken: number = 0;
  // @port java:org.adl.datamodels.DMRequest#mDefDelimiters:Z
  private mDefDelimiters: boolean = false;
  // @port java:org.adl.datamodels.DMRequest#mGetValue:Z
  private mGetValue: boolean = false;
  // @port java:org.adl.datamodels.DMRequest#mTokens:Ljava/util/Vector;
  private mTokens: JavaVector<RequestToken> | null = null;

  // @port java:org.adl.datamodels.DMRequest#<init>(Ljava/lang/String;ZZ)V
  private init$SZZ(string: string | null, bl: boolean, bl2: boolean): void {
    // super(): java.lang.Object
    this.mAdmin = false;
    this.mCurToken = -1;
    this.mDefDelimiters = false;
    this.mGetValue = false;
    this.mTokens = null;
    if (string !== null) {
      this.mAdmin = bl;
      this.mDefDelimiters = bl2;
      this.mGetValue = true;
      try {
        this.parseElement(string);
      } catch ($e) {
        throw caught($e, "IllegalArgumentException");
      }
    } else {
      throwJava("NullPointerException", "Element name not specified");
    }
  }
  static new$SZZ(string: string | null, bl: boolean, bl2: boolean): DMRequest {
    const o = new DMRequest();
    o.init$SZZ(string, bl, bl2);
    return o;
  }

  // @port java:org.adl.datamodels.DMRequest#<init>(Ljava/lang/String;)V
  private init$S(string: string | null): void {
    // super(): java.lang.Object
    this.mAdmin = false;
    this.mCurToken = -1;
    this.mDefDelimiters = false;
    this.mGetValue = false;
    this.mTokens = null;
    if (string !== null) {
      this.mGetValue = true;
      try {
        this.parseElement(string);
      } catch ($e) {
        throw caught($e, "NumberFormatException");
      }
    } else {
      throwJava("NullPointerException");
    }
  }
  static new$S(string: string | null): DMRequest {
    const o = new DMRequest();
    o.init$S(string);
    return o;
  }

  // @port java:org.adl.datamodels.DMRequest#<init>(Ljava/lang/String;Ljava/lang/String;Z)V
  private init$SSZ(string: string | null, string2: string | null, bl: boolean): void {
    // super(): java.lang.Object
    this.mAdmin = false;
    this.mCurToken = -1;
    this.mDefDelimiters = false;
    this.mGetValue = false;
    this.mTokens = null;
    if (string !== null) {
      this.mAdmin = bl;
      try {
        this.parseElement(string);
        this.parseValue(string2);
      } catch ($e) {
        throw caught($e, "NumberFormatException");
      }
    } else {
      throwJava("NullPointerException");
    }
  }
  static new$SSZ(string: string | null, string2: string | null, bl: boolean): DMRequest {
    const o = new DMRequest();
    o.init$SSZ(string, string2, bl);
    return o;
  }

  // @port java:org.adl.datamodels.DMRequest#<init>(Ljava/lang/String;Ljava/lang/String;)V
  private init$SS(string: string | null, string2: string | null): void {
    // super(): java.lang.Object
    this.mAdmin = false;
    this.mCurToken = -1;
    this.mDefDelimiters = false;
    this.mGetValue = false;
    this.mTokens = null;
    if (string !== null) {
      try {
        this.parseElement(string);
        this.parseValue(string2);
      } catch ($e) {
        throw caught($e, "NumberFormatException");
      }
    } else {
      throwJava("NullPointerException");
    }
  }
  static new$SS(string: string | null, string2: string | null): DMRequest {
    const o = new DMRequest();
    o.init$SS(string, string2);
    return o;
  }

  // @port java:org.adl.datamodels.DMRequest#getCurToken()Lorg/adl/datamodels/RequestToken;
  getCurToken(): RequestToken | null {
    let requestToken: RequestToken | null = null;
    if (this.mTokens !== null && this.mCurToken < this.mTokens.size()) {
      requestToken = this.mTokens.elementAt(this.mCurToken);
    }
    return requestToken;
  }

  // @port java:org.adl.datamodels.DMRequest#getCurTokenCount()I
  getCurTokenCount(): number {
    let n = -1;
    if (this.mTokens !== null && this.mCurToken < this.mTokens.size()) {
      n = this.mCurToken;
    }
    return n;
  }

  // @port java:org.adl.datamodels.DMRequest#getNextToken()Lorg/adl/datamodels/RequestToken;
  getNextToken(): RequestToken | null {
    let requestToken: RequestToken | null = null;
    if (this.mTokens !== null && this.mCurToken < this.mTokens.size()) {
      requestToken = this.mTokens.elementAt(this.mCurToken);
      ++this.mCurToken;
    }
    return requestToken;
  }

  // @port java:org.adl.datamodels.DMRequest#getToken(I)Lorg/adl/datamodels/RequestToken;
  getToken(n: number): RequestToken | null {
    let requestToken: RequestToken | null = null;
    if (this.mTokens !== null && n >= 0 && n < this.mTokens.size()) {
      requestToken = this.mTokens.elementAt(n);
    }
    return requestToken;
  }

  // @port java:org.adl.datamodels.DMRequest#hasMoreTokens()Z
  hasMoreTokens(): boolean {
    let bl = false;
    if (this.mTokens !== null && this.mCurToken !== -1 && this.mCurToken < this.mTokens.size()) {
      bl = true;
    }
    return bl;
  }

  // @port java:org.adl.datamodels.DMRequest#isAdminRequest()Z
  isAdminRequest(): boolean {
    return this.mAdmin;
  }

  // @port java:org.adl.datamodels.DMRequest#isGetValueRequest()Z
  isGetValueRequest(): boolean {
    return this.mGetValue;
  }

  // @port java:org.adl.datamodels.DMRequest#numTokens()I
  numTokens(): number {
    let n = -1;
    if (this.mTokens !== null) {
      n = this.mTokens.size();
    }
    return n;
  }

  // @port java:org.adl.datamodels.DMRequest#showDotNotation()Ljava/lang/String;
  showDotNotation(): string {
    let string = "";
    let vector: JavaVector<RequestDelimiter> | null = null;
    if (this.mTokens !== null) {
      block6: for (let i = 0; i < this.mTokens.size(); ++i) {
        const requestToken = this.mTokens.elementAt(i);
        switch (requestToken.getType()) {
          case 4: {
            let requestDelimiter: RequestDelimiter;
            let n: number;
            string = string + ".";
            vector = requestToken.getDelimiters();
            for (n = 0; n < deref(vector).size(); ++n) {
              requestDelimiter = vector!.elementAt(n);
              string = string + requestDelimiter.showDotNotation();
            }
            continue block6;
          }
          case 0: {
            string = string + requestToken.getValue();
            continue block6;
          }
          case 1:
          case 2: {
            string = string + "." + requestToken.getValue();
            continue block6;
          }
          case 3: {
            let requestDelimiter: RequestDelimiter;
            let n: number;
            string = string + ",";
            vector = requestToken.getDelimiters();
            if (vector !== null) {
              for (n = 0; n < vector.size(); ++n) {
                requestDelimiter = vector.elementAt(n);
                string = string + requestDelimiter.showDotNotation();
              }
            }
            string = string + requestToken.getValue();
            continue block6;
          }
        }
      }
    }
    return string;
  }

  // @port java:org.adl.datamodels.DMRequest#supplyDefaultDelimiters()Z
  supplyDefaultDelimiters(): boolean {
    return this.mDefDelimiters;
  }

  // @port java:org.adl.datamodels.DMRequest#reset()V
  reset(): void {
    // `mCurToken = mTokens != null ? 0 : -1`, written as if/else so the dead side has a line of its own.
    if (this.mTokens !== null) {
      this.mCurToken = 0;
      // Dead in the original: mTokens is private and never set back to null, and every constructor that returns has run parseElement, which assigns it first.
      /* node:coverage ignore next */
    } else { this.mCurToken = -1; }
  }

  // @port java:org.adl.datamodels.DMRequest#parseElement(Ljava/lang/String;)V
  private parseElement(string: string): void {
    this.mTokens = new JavaVector<RequestToken>();
    this.mCurToken = 0;
    let requestToken: RequestToken | null = null;
    const stringTokenizer = new StringTokenizer(string, ".");
    let string2: string | null = null;
    try {
      string2 = stringTokenizer.nextToken();
      // Dead in the original: StringTokenizer.nextToken() never returns an empty token.
      /* node:coverage ignore next */
      if (string2.length <= 0) throwJava("IllegalArgumentException", "Empty token");
      requestToken = RequestToken.new$SI(string2, 0);
      this.mTokens.add(requestToken);
    } catch ($e) {
      caught($e, "IllegalArgumentException");
      throwJava("IllegalArgumentException", "Data Model improperly specified");
    }
    while (stringTokenizer.hasMoreTokens()) {
      string2 = stringTokenizer.nextToken();
      try {
        // Dead in the original: StringTokenizer.nextToken() never returns an empty token.
        /* node:coverage ignore next */
        if (string2.length <= 0) throwJava("IllegalArgumentException", "Empty token");
        requestToken = RequestToken.new$SZ(string2, false);
      } catch ($e) {
        caught($e, "IllegalArgumentException");
        throwJava("IllegalArgumentException", "Element improperly specified");
      }
      this.mTokens.add(requestToken);
    }
  }

  // @port java:org.adl.datamodels.DMRequest#parseValue(Ljava/lang/String;)V
  private parseValue(string: string | null): void {
    if (this.mTokens !== null) {
      try {
        const requestToken = RequestToken.new$SZ(string, true);
        this.mTokens.add(requestToken);
      // Dead in the original: RequestToken(s, true) catches every IllegalArgumentException (NumberFormatException included) from parseDelimiters, and nothing else in the try throws.
      /* node:coverage ignore next */
      } catch ($e) { throw caught($e, "NumberFormatException"); }
    }
  }
}

registerClass(DMRequest);
