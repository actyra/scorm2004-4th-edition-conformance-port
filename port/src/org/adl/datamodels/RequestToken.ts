// @port java:org.adl.datamodels.RequestToken
// Translated from port/decompiled/cfr/cmidatamodel/org/adl/datamodels/RequestToken.java.
//
// Kept as the original has them:
// - RequestToken(String, false) on text starting with '{' makes an argument token (type 4) with a null
//   value: whatever follows the delimiters ("x" in "{a=b}x") is dropped, and "{a}x" (no "=") parses no
//   delimiter at all and leaves mDelimiters null. A delimiter RequestDelimiter refuses ("{=b}x") escapes as
//   an IllegalArgumentException with RequestDelimiter's message. (CFR shows this case falling through to
//   Integer.parseInt; the class file does not. See the constructor.)
// - RequestToken(String, false) dereferences a null string (charAt(0)); an empty string throws
//   StringIndexOutOfBoundsException there.
// - parseDelimiters' empty IllegalArgumentException handler in RequestToken(String, true): a malformed
//   delimiter keeps the ones parsed before it, and the value keeps its text from the start.
// - `(RequestDelimiter) this.mDelimiters.elementAt(i)`: mDelimiters is private and filled only with
//   `new RequestDelimiter(...)` in parseDelimiters (translation-conventions.md section 4, "Casts", site C3).
import { RequestDelimiter } from "./RequestDelimiter.ts";
import { JavaVector, caught, deref, javaCharAt, javaSubstring, parseJavaInt, throwJava } from "../../../java/runtime.ts";
import { registerClass } from "../../../java/classes.ts";

export class RequestToken {
  static readonly $javaName: string = "org.adl.datamodels.RequestToken";

  // @port java:org.adl.datamodels.RequestToken#TOKEN_UNKNOWN:I
  static readonly TOKEN_UNKNOWN: number = -1;
  // @port java:org.adl.datamodels.RequestToken#TOKEN_DATA_MODEL:I
  static readonly TOKEN_DATA_MODEL: number = 0;
  // @port java:org.adl.datamodels.RequestToken#TOKEN_ELEMENT:I
  static readonly TOKEN_ELEMENT: number = 1;
  // @port java:org.adl.datamodels.RequestToken#TOKEN_INDEX:I
  static readonly TOKEN_INDEX: number = 2;
  // @port java:org.adl.datamodels.RequestToken#TOKEN_VALUE:I
  static readonly TOKEN_VALUE: number = 3;
  // @port java:org.adl.datamodels.RequestToken#TOKEN_ARGUMENT:I
  static readonly TOKEN_ARGUMENT: number = 4;

  // @port java:org.adl.datamodels.RequestToken#mType:I
  private mType: number = 0;
  // @port java:org.adl.datamodels.RequestToken#mValue:Ljava/lang/String;
  private mValue: string | null = null;
  // @port java:org.adl.datamodels.RequestToken#mDelimiters:Ljava/util/Vector;
  private mDelimiters: JavaVector<RequestDelimiter> | null = null;

  // @port java:org.adl.datamodels.RequestToken#<init>(Ljava/lang/String;Z)V
  private init$SZ(string: string | null, bl: boolean): void {
    // super(): java.lang.Object
    // Control flow from the bytecode (javap -c), not CFR: CFR drops the `goto 123` after
    // createRequestToken(string, 4) at offset 39 and so lets a "{" token fall through to parseInt; Vineflower
    // and the class file have an else. The three `catch (IllegalArgumentException e) { throw e; }` handlers
    // (targets 42, 59, 75) are in the class file and kept. An NumberFormatException from
    // createRequestToken(string, 2) ("Negative Index") passes handler 59 (NFE is an IAE) and lands in the NFE
    // handler at 65, whose range (45-62) covers it.
    this.mType = -1;
    this.mValue = null;
    this.mDelimiters = null;
    if (!bl) {
      if (javaCharAt(deref(string), 0) === "{") {
        try {
          this.createRequestToken(string, 4);
        } catch ($e) {
          throw caught($e, "IllegalArgumentException");
        }
      } else {
        try {
          parseJavaInt(string); // Integer.parseInt(string): the result is not used
          try {
            this.createRequestToken(string, 2);
          } catch ($e) {
            throw caught($e, "IllegalArgumentException");
          }
        } catch ($e) {
          caught($e, "NumberFormatException");
          try {
            this.createRequestToken(string, 1);
          } catch ($e2) {
            throw caught($e2, "IllegalArgumentException");
          }
        }
      }
    } else {
      if (string !== null) {
        let n = 0;
        try {
          n = this.parseDelimiters(string);
        } catch ($e) {
          caught($e, "IllegalArgumentException");
        }
        if (this.mDelimiters !== null) {
          string = javaSubstring(string, n);
        }
      }
      this.mType = 3;
      this.mValue = string;
    }
  }
  static new$SZ(string: string | null, bl: boolean): RequestToken {
    const o = new RequestToken();
    o.init$SZ(string, bl);
    return o;
  }

  // @port java:org.adl.datamodels.RequestToken#<init>(Ljava/lang/String;I)V
  private init$SI(string: string | null, n: number): void {
    // super(): java.lang.Object
    this.mType = -1;
    this.mValue = null;
    this.mDelimiters = null;
    try {
      this.createRequestToken(string, n);
    } catch ($e) {
      throw caught($e, "IllegalArgumentException");
    }
  }
  static new$SI(string: string | null, n: number): RequestToken {
    const o = new RequestToken();
    o.init$SI(string, n);
    return o;
  }

  // @port java:org.adl.datamodels.RequestToken#getType()I
  getType(): number {
    return this.mType;
  }

  // @port java:org.adl.datamodels.RequestToken#getDelimiters()Ljava/util/Vector;
  getDelimiters(): JavaVector<RequestDelimiter> | null {
    return this.mDelimiters;
  }

  // @port java:org.adl.datamodels.RequestToken#getDelimiterCount()I
  getDelimiterCount(): number {
    let n = 0;
    if (this.mDelimiters !== null) {
      n = this.mDelimiters.size();
    }
    return n;
  }

  // @port java:org.adl.datamodels.RequestToken#getDelimiterIndex(Ljava/lang/String;)I
  getDelimiterIndex(string: string | null): number {
    let n = -1;
    if (this.mDelimiters !== null) {
      for (let i = 0; i < this.mDelimiters.size(); ++i) {
        const requestDelimiter = this.mDelimiters.elementAt(i);
        if (!(deref(requestDelimiter.getName()) === string)) continue;
        n = i;
        break;
      }
    }
    return n;
  }

  // @port java:org.adl.datamodels.RequestToken#getDelimiterValue(Ljava/lang/String;)Ljava/lang/String;
  getDelimiterValue(string: string | null): string | null {
    let string2: string | null = null;
    if (this.mDelimiters !== null) {
      for (let i = 0; i < this.mDelimiters.size(); ++i) {
        const requestDelimiter = this.mDelimiters.elementAt(i);
        if (!(deref(requestDelimiter.getName()) === string)) continue;
        string2 = requestDelimiter.getValue();
        break;
      }
    }
    return string2;
  }

  // @port java:org.adl.datamodels.RequestToken#getDelimiterValueAt(I)Ljava/lang/String;
  getDelimiterValueAt(n: number): string | null {
    let string: string | null = null;
    if (this.mDelimiters !== null && n < this.mDelimiters.size()) {
      const requestDelimiter = this.mDelimiters.elementAt(n);
      string = requestDelimiter.getValue();
    }
    return string;
  }

  // @port java:org.adl.datamodels.RequestToken#getDelimiterAt(I)Lorg/adl/datamodels/RequestDelimiter;
  getDelimiterAt(n: number): RequestDelimiter | null {
    let requestDelimiter: RequestDelimiter | null = null;
    if (this.mDelimiters !== null && n < this.mDelimiters.size()) {
      requestDelimiter = this.mDelimiters.elementAt(n);
    }
    return requestDelimiter;
  }

  // @port java:org.adl.datamodels.RequestToken#getValue()Ljava/lang/String;
  getValue(): string | null {
    let string: string | null = null;
    if (this.mType !== -1) {
      string = this.mValue;
    }
    return string;
  }

  // @port java:org.adl.datamodels.RequestToken#createRequestToken(Ljava/lang/String;I)V
  private createRequestToken(string: string | null, n: number): void {
    switch (n) {
      case 4: {
        try {
          this.parseDelimiters(string);
        } catch ($e) {
          throw caught($e, "IllegalArgumentException");
        }
        this.mType = n;
        this.mValue = null;
        break;
      }
      case 0:
      case 1: {
        try {
          parseJavaInt(string); // Integer.parseInt(string): the result is not used
          throwJava("IllegalArgumentException", "Element name cannot be an integer");
        } catch ($e) {
          caught($e, "NumberFormatException");
          this.mType = n;
          this.mValue = string;
          break;
        }
      }
      case 2: {
        try {
          const n2 = parseJavaInt(string);
          if (n2 < 0) {
            throwJava("NumberFormatException", "Negative Index");
          }
        } catch ($e) {
          throw caught($e, "NumberFormatException");
        }
        this.mType = n;
        this.mValue = string;
        break;
      }
      default: {
        throwJava("IllegalArgumentException", "Unknown token type");
      }
    }
  }

  // @port java:org.adl.datamodels.RequestToken#parseDelimiters(Ljava/lang/String;)I
  private parseDelimiters(string: string | null): number {
    let string2: string;
    let requestDelimiter: RequestDelimiter | null = null;
    let n = -1;
    let n2 = -1;
    let n3 = -1;
    let n4 = 0;
    while (
      n4 !== -1 &&
      n4 < deref(string).length &&
      javaCharAt(string!, n4) === "{" &&
      (n2 = string!.indexOf("}", (n = n4))) !== -1 &&
      (n3 = (string2 = javaSubstring(string!, n + 1, n2)).indexOf("=")) !== -1
    ) {
      try {
        requestDelimiter = RequestDelimiter.new$SS(javaSubstring(string2, 0, n3), javaSubstring(string2, n3 + 1));
      } catch ($e) {
        const exception = caught($e, "Exception");
        throwJava("IllegalArgumentException", exception.getMessage());
      }
      if (this.mDelimiters === null) {
        this.mDelimiters = new JavaVector<RequestDelimiter>();
      }
      this.mDelimiters.add(requestDelimiter);
      n4 = n2 + 1;
    }
    return n4;
  }
}

registerClass(RequestToken);
